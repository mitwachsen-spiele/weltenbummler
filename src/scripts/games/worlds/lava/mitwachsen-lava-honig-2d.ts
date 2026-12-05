// Feinere Lava in 2D (#96, Aufgabe 16): Die Lava der Lava-Welt malt das Paket selbst (`View2D.paint`) statt eines
// Blocks je Feld: Honig als weiches Bild, das langsam fließt (Ausschnitt je Feld aus `honeyPixels`, verschoben um
// `flowAt`; bei reduzierter Bewegung steht er), darüber der weiche Rand in Orange zum Ufer
// (`rimPixels`, je Ufer einmal gebaut, nur wo er etwas zeigt) und in den inneren Ecken des Ufers runde Bögen aus Kruste
// in den Farben des Rands daneben. Die Herdplatten-Nacht tönt alles in ihren Stufen (`glutPalette`); je Stufe wird
// jedes Bild einmal gebaut. Gemessen (Plan, Aufgabe 16): ein Ausschnitt je Feld ist schneller als ein Muster (`createPattern`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { Projection } from '../../../../lib/games/front';
import { filletArc, filletCentre, type Fillet } from '../../../../lib/games/shore';
import { GAME_COLORS } from '../../../../data/games/mitwachsen';
import { flatColors } from '../../mitwachsen-ground-2d';
import type { Cell, World } from '../../mitwachsen-world';
import type { GroundAt } from '../../mitwachsen-view';
import {
  HONEY_PER,
  flowAt,
  glutShore,
  honeyPixels,
  rgbOf,
  rimPixels,
  shoreKey,
  type GlutShore,
} from './mitwachsen-lava-honig';
import { COOL_STEPS, coolNow, coolStep, glutPalette } from './mitwachsen-lava-wetter-look';

/** Bildpunkte je Feld im Honig und im Rand */
export const HONEY_PX = 12;
const RIM_PX = 16;
/** Höhe der Lava: eine Stufe unter dem Saum */
const Z = 0.6;
/** Stücke eines Bogens */
const STEPS = 6;

/** Leere Leinwand `w` × `h` mit ihrem Kontext */
function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return [cv, cv.getContext('2d')];
}

/** Bild aus RGBA-Punkten (`size` × `size`) */
function image(data: Uint8ClampedArray, size: number): HTMLCanvasElement {
  const [cv, ctx] = canvas(size, size);
  if (ctx) {
    const img = ctx.createImageData(size, size);
    img.data.set(data);
    ctx.putImageData(img, 0, 0);
  }
  return cv;
}

/** Bild `from` weich auf `w` × `h` Bildpunkte gebracht */
function scaled(from: HTMLCanvasElement, w: number, h: number): HTMLCanvasElement {
  const [cv, ctx] = canvas(w, h);
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(from, 0, 0, w, h);
  }
  return cv;
}

/** Bilder in kleiner Auflösung, einmal je Stufe des Abkühlens bzw. je Ufer und Stufe gebaut (Rand: null ohne Rand) */
const honeys = new Map<number, HTMLCanvasElement>();
const rims = new Map<string, HTMLCanvasElement | null>();

const honeyOf = (step: number) => {
  let cv = honeys.get(step);
  if (!cv)
    honeys.set(step, (cv = image(honeyPixels(glutPalette(step / COOL_STEPS), HONEY_PX, 2), 2 * HONEY_PER * HONEY_PX)));
  return cv;
};

const rimOfShore = (shore: GlutShore, x: number, y: number, step: number) => {
  const k = `${shoreKey(shore)}|${step}`;
  if (rims.has(k)) return rims.get(k) ?? null;
  const orange = rgbOf(glutPalette(step / COOL_STEPS).orange);
  const data = rimPixels(shore, x, y, orange, RIM_PX);
  const cv = data.some((v, i) => i % 4 === 3 && v > 0) ? image(data, RIM_PX) : null; // mitten in der Lava: kein Rand
  rims.set(k, cv);
  return cv;
};

/**
 * Dieselben Bilder in der Größe, in der ein Feld gerade auf dem Bildschirm liegt (Bildpunkte des Geräts je Feld, `sw` ×
 * `sh`): So zeichnet jedes Feld 1 : 1 statt vergrößert, auf einem Tablet ohne Grafikkarte im Canvas gut dreimal so
 * schnell (gemessen, Plan Aufgabe 16). Behalten wird nur die Größe und die Stufe des Abkühlens des letzten Bilds: ein
 * Honig (auf dem Tablet gut 3 MB) und je Ufer ein Rand, nicht je Stufe des Abends neue (Prüfung, Aufgabe 16)
 */
const big = {
  size: '',
  step: -1,
  honey: null as HTMLCanvasElement | null,
  rims: new Map<string, HTMLCanvasElement | null>(),
};
function bigOf(sw: number, sh: number, step: number) {
  const size = `${sw}x${sh}`;
  if (big.size !== size || big.step !== step) Object.assign(big, { size, step, honey: null, rims: new Map() });
  return big;
}
const honeyBig = (step: number, sw: number, sh: number) => {
  const b = bigOf(sw, sh, step);
  return (b.honey ??= scaled(honeyOf(step), 2 * HONEY_PER * sw, 2 * HONEY_PER * sh));
};

/**
 * So viele Ränder in Bildschirmgröße entstehen höchstens je Bild; die übrigen zeichnet das Bild klein und vergrößert
 * (etwas langsamer, sieht gleich aus) und baut sie in den nächsten Bildern. So bringt ein neuer Schritt des Abends oder
 * ein Zoom kein langes Bild (Prüfung, Aufgabe 16)
 */
export const RIM_BUILDS = 8;
/** Ränder, die im laufenden Bild schon gebaut wurden; ein Bild zeichnet am Stück, danach (Mikroaufgabe) wieder 0 */
let built = 0;

/** Rand des Ufers zum Zeichnen: in Bildschirmgröße, wenn er schon gebaut ist oder das Bild es noch erlaubt, sonst klein */
const rimBig = (shore: GlutShore, x: number, y: number, step: number, sw: number, sh: number) => {
  const b = bigOf(sw, sh, step);
  const k = shoreKey(shore);
  if (b.rims.has(k)) return b.rims.get(k) ?? null;
  const small = rimOfShore(shore, x, y, step);
  if (!small) {
    b.rims.set(k, null);
    return null;
  }
  if (built >= RIM_BUILDS) return small;
  if (built++ === 0) queueMicrotask(() => (built = 0));
  const cv = scaled(small, sw + 1, sh + 1);
  b.rims.set(k, cv);
  return cv;
};

const wrap = (v: number, n: number) => ((v % n) + n) % n;

/** Runder Bogen aus Kruste in der Ecke `f`: die Wand zum Betrachter hin, oben die Fläche, an der Kante der Schatten */
function fillet(
  ctx: CanvasRenderingContext2D,
  P: Projection,
  f: Fillet,
  top: number,
  colors: readonly [string, string],
) {
  const arc = filletArc(f, STEPS);
  const [, oy] = filletCentre(f);
  const line = Math.max(1.5, Math.abs(P(1, 0, top)[0] - P(0, 0, top)[0]) / 36);
  ctx.fillStyle = colors[0];
  for (let i = 0; i < arc.length - 1; i++) {
    const [a, b] = [arc[i]!, arc[i + 1]!];
    if (oy - (a[1] + b[1]) / 2 <= 0) continue; // nur Wände, die nach vorn schauen
    ctx.beginPath();
    for (const [px, py, pz] of [
      [a[0], a[1], Z],
      [b[0], b[1], Z],
      [b[0], b[1], top],
      [a[0], a[1], top],
    ] as const)
      ctx.lineTo(...P(px, py, pz));
    ctx.fill();
  }
  ctx.fillStyle = colors[1];
  ctx.beginPath();
  ctx.moveTo(...P(f.k[0], f.k[1], top));
  for (const [px, py] of arc) ctx.lineTo(...P(px, py, top));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = GAME_COLORS.ledge;
  ctx.lineWidth = line;
  ctx.beginPath();
  arc.forEach(([px, py], i) => (i ? ctx.lineTo(...P(px, py, top)) : ctx.moveTo(...P(px, py, top))));
  ctx.stroke();
}

/**
 * Lava der Lava-Welt fein malen (Haken `View2D.paint`): Honig, der fließt, weicher Rand, runde Ufer. false, wenn das
 * Feld keine Lava der Lava-Welt ist (dann zeichnet der Kern)
 */
export function paintGlut(
  ctx: CanvasRenderingContext2D,
  P: Projection,
  world: Pick<World, 'cell'>,
  _c: Cell,
  x: number,
  y: number,
  at: GroundAt,
): boolean {
  const shore = glutShore(world, x, y);
  if (!shore) return false;
  const step = coolStep(coolNow(at));
  const [ax, ay] = P(x, y, Z);
  const [bx, by] = P(x + 1, y + 1, Z);
  const [fu, fv] = flowAt(at.now, at.reduced);
  // in Bildpunkten des Geräts (`k` je Punkt des Kontexts), auf ganze Punkte gelegt: 1 : 1, und ein Punkt Überlapp zum
  // Nachbarn, damit keine Fuge bleibt
  const k = ctx.getTransform().a || 1;
  const px = (v: number) => Math.max(1, Math.round(v * k + 1e-6)); // fest, auch wenn die Rechnung um ein Haar schwankt
  const [sw, sh] = [px(bx - ax), px(by - ay)];
  const [dx, dy, dw, dh] = [Math.round(ax * k) / k, Math.round(ay * k) / k, (sw + 1) / k, (sh + 1) / k];
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = true;
  // Ausschnitt eines Felds aus dem Honig (zwei Wiederholungen je Richtung: der Ausschnitt läuft nie über den Rand)
  const sx = Math.round(wrap(x - fu, HONEY_PER) * sw);
  const sy = Math.round(wrap(y - fv, HONEY_PER) * sh);
  ctx.drawImage(honeyBig(step, sw, sh), sx, sy, sw + 1, sh + 1, dx, dy, dw, dh);
  const rim = rimBig(shore, x, y, step, sw, sh);
  if (rim) ctx.drawImage(rim, dx, dy, dw, dh);
  ctx.imageSmoothingEnabled = smooth;
  for (const f of shore.fillets) {
    const n = world.cell(x + f.s[0], y);
    const colors = flatColors(n);
    if (colors) fillet(ctx, P, f, n.h, colors);
  }
  return true;
}
