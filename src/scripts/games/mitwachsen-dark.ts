// Gemeinsames Dunkel für Welt-Pakete (#234 P8; Konzeptseite „Die Pyramide von innen“: „Dafür wandert der Kern der
// Höhlen-Dunkelheit in ein gemeinsames Modul, das ist ein reiner Umzug mit Abdruck-Test vorher und nachher“), gezogen
// aus der Dunkelmaske der Kristallgrotte (worlds/hoehle/mitwachsen-mask.ts), damit die Pyramide von innen und später
// jeder Geheimort (Kommentar des Vaters vom 24.12.2026: „das Dunkel mit Stärke als Wert … ohne Kopie“, auch der
// Unterwasser-Teil der Wasserwelt #235) dasselbe Dunkel von oben haben. Neutral: Farbe, Stärke, Zeiten und Löcher bringt
// das Paket als Werte; in den Typen kommt kein Ort vor.
//
// Was hier liegt: Farben als Helligkeit (relative Luminanz, die Grenzen „nie Schwarz“ stehen so fest), der Elternschalter
// „Höhle und Pyramide dunkel“ (an der Spielfläche `data-cave`, sonst einmal aus dem Speicher; aus heißt hell), Ein- und
// Ausblenden und das Gleiten der Stärke nach dem Umlegen (nie ein Sprung, bei reduzierter Bewegung sofort), die Nacht
// nimmt das Dunkel weg (nie doppelt dunkel), der Ausschnitt um die Kamera, die Felder als Reihen und das Zeichnen: in
// einem Viertel der Auflösung eine eigene Zeichenfläche, die Felder deckend als ein Pfad, Löcher weich herausgenommen,
// dann ein einziges drawImage mit der Stärke über das Bild. Nur Welt-Pakete, die Ansicht von oben drinnen
// (mitwachsen-inside-2d.ts) und Tests importieren es (Architektur-Regel `dark-is-for-packs`), so landet es nie im Kern.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Höhle nach dem ersten Spielen“, Dunkelmaske, und „Ansicht von oben
// drinnen (#234 P8)“)

import type { Projection } from '../../lib/games/front';

/** Farbe als drei Anteile 0 … 255 */
export type Rgb = readonly [number, number, number];

/** Farbe aus `#rrggbb` */
export const rgbOf = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** Helligkeit einer Farbe: relative Luminanz (sRGB, 0 schwarz … 1 weiß) */
export const brightness = ([r, g, b]: Rgb) => 0.2126 * lin(r / 255) + 0.7152 * lin(g / 255) + 0.0722 * lin(b / 255);

/** Zwei Farben gemischt: `t` 0 ganz `a`, 1 ganz `b` */
export const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb =>
  [0, 1, 2].map((i) => a[i]! * (1 - t) + b[i]! * t) as unknown as Rgb;

/**
 * Stärke eines Dunkels der Farbe `mask`, bei der `base` gerade die Helligkeit `level` hat (ist `base` schon so dunkel: 0;
 * nie über 1)
 */
export function maskFor(base: Rgb, level: number, mask: Rgb): number {
  if (brightness(base) <= level) return 0;
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 24; i++) {
    const m = (lo + hi) / 2;
    if (brightness(mixRgb(base, mask, m)) >= level) lo = m;
    else hi = m;
  }
  return lo;
}

/**
 * Elternschalter „Höhle und Pyramide dunkel“ im Speicher (bis P8 „Höhle dunkel“): wie `CAVE_KEY` im Menü, das die Pakete
 * nicht mitladen sollen (Test); '1' heißt aus („hell“)
 */
export const DARK_STORE = 'larmic.games.cave';

/**
 * Spielfläche, wie die Elternschalter sie lesen: `data-cave` (und für die Ansichten drinnen `data-walls`) setzt das Menü bei
 * jedem Füllen
 */
export type DarkHost = { dataset: { cave?: string; walls?: string } };

/** Ein- und Ausblenden: von `from` nach `to` seit `at` (ms) */
export type Fade = { from: number; to: number; at: number };

/** Eine Reihe von Feldern unter dem Dunkel: von `x0` bis `x1` in Reihe `y`, höchste Oberkante `h` */
export type Run = { y: number; x0: number; x1: number; h: number };

/** Ausschnitt um ein Feld: so weit zur Seite, nach oben (hinten) und nach unten (vorn) */
export type Window = { cx: number; cy: number; side: number; up: number; down: number };

/** Ein Loch im Dunkel: Mitte (Felder, Mitte eines Felds bei +0,5) und Höhe, Radius in Feldern, wie weit es in der Mitte öffnet (0 … 1) */
export type Hole = { x: number; y: number; z: number; r: number; open: number };

/** Zeichenfläche des Dunkels (im Browser ein Canvas; in Tests eine eigene) */
export type MaskCanvas = HTMLCanvasElement;

/**
 * Was ein Dunkel sich fürs Bild merkt: Zeichenfläche (`canvas`, gebaut von `make`), Ein- und Ausblenden (`fade`), die
 * Reihen im Ausschnitt (`cover`, je Ausschnitt), „hell“ (`bright`: im letzten Bild, aus dem Schalter für Eltern,
 * `brightOf`; `brightAt`: der Schalter im Speicher, beim ersten Bild gelesen; `level`: Gleiten der Grundstärke nach dem
 * Umlegen, `levelOf`), was zuletzt gezeichnet wurde (`drawn`: Stärke und Löcher in Pixeln, für Tests und Messung) und was
 * es kostet (`cost`: Bilder und ms)
 */
export type DarkFx = {
  canvas?: MaskCanvas | null;
  make?: () => MaskCanvas | null;
  fade: Partial<Fade>;
  cover?: { key: string; world: object; runs: Run[] };
  bright?: boolean;
  brightAt?: boolean;
  level?: Partial<Fade>;
  drawn?: { strength: number; spots: { cx: number; cy: number; r: number }[] } | null;
  cost?: { n: number; ms: number };
};

/**
 * „Hell“ in diesem Bild? An der Spielfläche (`data-cave`, vom Menü gesetzt, auch wenn der Speicher gesperrt ist), sonst
 * aus dem Speicher, einmal gelesen und gemerkt (`m.brightAt`); geht das nicht: dunkel, wie ohne Eintrag
 */
export function brightOf(m: DarkFx, host: DarkHost | null | undefined, stored: () => string | null): boolean {
  const cave = host?.dataset.cave;
  if (cave !== undefined) return cave === '1';
  if (m.brightAt === undefined)
    try {
      m.brightAt = stored() === '1';
    } catch {
      m.brightAt = false; // gesperrt: dunkel
    }
  return m.brightAt;
}

/** Spielfläche zur Zeichenfläche der Ansicht (im Browser die `.mw` um das Canvas; in Tests ohne DOM keine) */
export const hostOf = (ctx: CanvasRenderingContext2D): DarkHost | null =>
  (ctx.canvas as Partial<HTMLCanvasElement> | undefined)?.closest?.<HTMLElement>('.mw') ?? null;
/** Der Schalter im Speicher (ohne DOM, in Tests: keiner, also dunkel) */
export const storedDark = () => (typeof document === 'undefined' ? null : localStorage.getItem(DARK_STORE));

/**
 * Stärke im Bild: Grundstärke, Ein- und Ausblenden (`fade` 0 … 1), weg mit der Nacht (bei `full` ganz; so stapeln sich
 * Dunkel und Nacht nie)
 */
export const maskNow = (base: number, fade: number, night: number, full: number) =>
  Math.max(0, base * Math.max(0, Math.min(1, fade)) * (1 - Math.min(1, Math.max(0, night) / full)));

/**
 * Wie weit das Dunkel mit der Zeit da ist (0 … 1): Ist `inside`, blendet es ein, sonst aus, ganz in `ms`, immer vom
 * Wert aus, den es gerade hat (nie ein Sprung). Beim ersten Bild gleich, wie es ist
 */
export function fadeOf(f: Partial<Fade>, inside: boolean, now: number, ms: number): number {
  const to = inside ? 1 : 0;
  const value = () => {
    if (f.to === undefined || f.from === undefined || f.at === undefined) return to;
    const step = (now - f.at) / ms;
    return f.to > f.from ? Math.min(f.to, f.from + step) : Math.max(f.to, f.from - step);
  };
  if (f.to !== to) Object.assign(f, { from: value(), to, at: now });
  return value();
}

/**
 * Grundstärke mit der Zeit (`l`): Legen Eltern den Schalter um, gleitet sie von der Stärke, die sie gerade hat, zur
 * neuen (`target`), über die ganze Spanne `span` (dunkel − hell) in `ms`, nie ein Sprung; bei reduzierter Bewegung und
 * beim ersten Bild gleich, wie es ist
 */
export function levelOf(
  l: Partial<Fade>,
  target: number,
  now: number,
  reduced: boolean,
  ms: number,
  span: number,
): number {
  const value = () => {
    if (reduced || l.to === undefined || l.from === undefined || l.at === undefined) return target;
    const part = Math.abs(l.to - l.from);
    const p = part > 0 ? Math.max(0, Math.min(1, (now - l.at) / (ms * (part / span)))) : 1;
    return p >= 1 ? l.to : l.from + (l.to - l.from) * p;
  };
  if (l.to !== target || reduced) Object.assign(l, { from: value(), to: target, at: now });
  return value();
}

/**
 * Felder im Ausschnitt als Reihen: zusammenhängend, solange `on` gilt; `h` die Oberkante eines Felds (die Reihe hat die
 * höchste)
 */
export function runsOf(on: (x: number, y: number) => boolean, h: (x: number, y: number) => number, w: Window): Run[] {
  const runs: Run[] = [];
  for (let y = w.cy - w.up; y <= w.cy + w.down; y++) {
    let run: Run | null = null;
    for (let x = w.cx - w.side; x <= w.cx + w.side; x++) {
      if (!on(x, y)) {
        run = null;
        continue;
      }
      const top = h(x, y);
      if (run) [run.x1, run.h] = [x, Math.max(run.h, top)];
      else runs.push((run = { y, x0: x, x1: x, h: top }));
    }
  }
  return runs;
}

/**
 * Ausschnitt um die Kamera (Felder) für ein Bild der Größe `width` × `height`, dazu Pixel je Feld quer (`ppc`): so weit,
 * dass Felder bis zum Rand und hohe Felder von hinten unter dem Dunkel liegen, höchstens 40 Felder je Richtung
 */
export function windowOf(P: Projection, sc: { width: number; height: number; cam: { x: number; y: number } }) {
  const [camX, camY] = [Math.round(sc.cam.x), Math.round(sc.cam.y)];
  const ppc = Math.max(1, Math.abs(P(camX + 1, camY, 1)[0] - P(camX, camY, 1)[0]));
  const row = Math.max(1, Math.abs(P(camX, camY + 1, 1)[1] - P(camX, camY, 1)[1]));
  const win: Window = {
    cx: camX,
    cy: camY,
    side: Math.min(40, Math.ceil(sc.width / 2 / ppc) + 3),
    up: Math.min(40, Math.ceil(sc.height / row) + 8),
    down: Math.min(40, Math.ceil(sc.height / 2 / row) + 4),
  };
  return { win, ppc, key: Object.values(win).join(',') };
}

/** Zeichenfläche im Browser (ohne DOM, in Tests: keine) */
export const browserCanvas = (): MaskCanvas | null =>
  typeof document === 'undefined' ? null : document.createElement('canvas');

/** Auflösung des Dunkels: ein Viertel */
export const MASK_SCALE = 4;
const px = (P: Projection, h: { x: number; y: number; z: number }, r: number) => {
  const [cx, cy] = P(h.x, h.y, h.z);
  const [ex, ey] = P(h.x + r, h.y, h.z);
  return { cx, cy, r: Math.hypot(ex - cx, ey - cy) };
};

/**
 * Das Dunkel zeichnen (in `ctx`, in Pixeln der Ansicht): in einem Viertel der Auflösung die Felder `runs` deckend in der
 * Farbe `color` (ein Pfad), herausgenommen (`destination-out`), was das Paket dazugibt (`between`, die Grotte: ihre Wege
 * als Bänder), dann die Löcher weich, dann ein drawImage mit der Stärke `strength`. Liefert die Löcher in Pixeln
 */
export function drawDark(
  ctx: CanvasRenderingContext2D,
  P: Projection,
  canvas: MaskCanvas,
  size: { width: number; height: number },
  runs: readonly Run[],
  holes: readonly Hole[],
  strength: number,
  color: string,
  between?: (m: CanvasRenderingContext2D) => void,
): { cx: number; cy: number; r: number }[] {
  const [w, h] = [Math.ceil(size.width / MASK_SCALE), Math.ceil(size.height / MASK_SCALE)];
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const m = canvas.getContext('2d');
  if (!m) return [];
  m.setTransform(1, 0, 0, 1, 0, 0);
  m.globalCompositeOperation = 'source-over';
  m.clearRect(0, 0, w, h);
  m.setTransform(1 / MASK_SCALE, 0, 0, 1 / MASK_SCALE, 0, 0);
  m.fillStyle = color;
  m.beginPath();
  for (const r of runs) {
    const pts = [P(r.x0, r.y, r.h), P(r.x1 + 1, r.y, r.h), P(r.x1 + 1, r.y + 1, 0), P(r.x0, r.y + 1, 0)];
    m.moveTo(...pts[0]!);
    for (const p of pts.slice(1)) m.lineTo(...p);
    m.closePath();
  }
  m.fill();
  m.globalCompositeOperation = 'destination-out';
  between?.(m);
  const spots = holes.map((hole) => ({ ...px(P, hole, hole.r), open: hole.open }));
  for (const { cx, cy, r, open: o } of spots) {
    if (!(r > 1) || o <= 0) continue;
    const g = m.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(0, 0, 0, ${o})`);
    g.addColorStop(0.6, `rgba(0, 0, 0, ${0.6 * o})`); // bei 0,6 des Radius bleiben 40 % des Dunkels
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    m.fillStyle = g;
    m.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  }
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(canvas, 0, 0, w, h, 0, 0, w * MASK_SCALE, h * MASK_SCALE);
  ctx.restore();
  return spots.map(({ cx, cy, r }) => ({ cx, cy, r }));
}
