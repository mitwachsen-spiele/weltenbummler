// Feinere Lava (#96, Aufgabe 16, Plan docs/games/lavawelt.md): Das Honigmuster ist weich, wiederholt sich ohne Naht und
// bleibt in den Farben der Glut (kein Rot, auch abgekühlt nicht); zum Ufer wird es weich Orange; es fließt langsam und
// steht bei reduzierter Bewegung; die Ufer der gebauten Lava-Welt bekommen runde Ecken nur in Lavafeldern, eine Stufe
// unter dem begehbaren Rand. 2D malt Honig, Rand und Bögen je Feld (`paintGlut`), 3D baut die feine Fläche (`glutSheet`)
// und den Honig, der fließt (`GLUT_FLOW`). Ganze Welten: Seeds 1–20 im tiefen Lauf.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import type { Projection } from '../../../../lib/games/front';
import { filletCentre } from '../../../../lib/games/shore';
import { Views3D } from '../../mitwachsen-view-3d';
import type { Cell, World } from '../../mitwachsen-world';
import { anyContext, fakeDocument } from '../../test-canvas';
import { kesselPlace } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lavaPlan, placeLava } from './mitwachsen-lava';
import {
  FLOW,
  HONEY_PER,
  RIM,
  aroundOf,
  flowAt,
  glutShore,
  honeyLevel,
  honeyPixels,
  honeyRgb,
  rgbOf,
  rimOf,
  rimGrid,
  rimPixels,
  rimTint,
  RIM_TINT,
  shoreKey,
  type Rgb,
} from './mitwachsen-lava-honig';
import { RIM_BUILDS, paintGlut } from './mitwachsen-lava-honig-2d';
import { COOL_STEPS, glutPalette } from './mitwachsen-lava-wetter-look';
import { GLUT_FLOW, SHEET_N, glutSheet, view3d } from './view-3d';
import { view } from './view-2d';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const SEEDS = seedsFor(seedRange(1, 20));
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);

/** Rot: viel Rot, wenig Grün (Orange #ff7a1a ist es nicht, Rost #b8380a schon) */
const reddish = ([r, g]: Rgb) => r > 150 && g < 0.45 * r;
/** Liegt die Farbe zwischen den Farben der Glut bei einer Stufe (je Kanal zwischen kleinstem und größtem Wert)? */
function within(c: Rgb, step: number): boolean {
  const pal = Object.values(glutPalette(step / COOL_STEPS)).map(rgbOf);
  return [0, 1, 2].every((i) => {
    const vs = pal.map((p) => p[i]!);
    return c[i]! >= Math.min(...vs) - 0.5 && c[i]! <= Math.max(...vs) + 0.5;
  });
}

/** Kleine Welt aus einer Karte: `~` Lava der Lava-Welt, `#` Basalt (Höhe 1), `^` Basalt (Höhe 2), `w` Wasser */
function mapWorld(rows: readonly string[]): Pick<World, 'cell'> {
  return {
    cell: (x, y) => {
      const ch = rows[y]?.[x] ?? '#';
      const ground = ch === '~' ? 'lava' : ch === 'w' ? 'water' : 'basalt';
      return { ground, region: 'lava', h: ch === '^' ? 2 : ch === '~' || ch === 'w' ? 0 : 1, solid: false } as Cell;
    },
  };
}

describe('Honig: Muster und Farben', () => {
  it('der Wert liegt in 0 … 1, wiederholt sich alle `HONEY_PER` Felder ohne Naht und ändert sich weich', () => {
    let jump = 0;
    let lo = 1;
    let hi = 0;
    for (let y = 0; y < HONEY_PER; y += 0.05)
      for (let x = 0; x < HONEY_PER; x += 0.05) {
        const v = honeyLevel(x, y);
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
        expect(honeyLevel(x + HONEY_PER, y)).toBeCloseTo(v, 9);
        expect(honeyLevel(x, y - HONEY_PER)).toBeCloseTo(v, 9);
        jump = Math.max(jump, Math.abs(honeyLevel(x + 0.05, y) - v));
      }
    expect(lo).toBeGreaterThanOrEqual(0);
    expect(hi).toBeLessThanOrEqual(1);
    expect(hi - lo).toBeGreaterThan(0.4); // Adern und Glanz, kein einfarbiger Teppich
    expect(jump).toBeLessThan(0.15); // fein: kein Block, kein Sprung von Feld zu Feld
  });

  it('Honig in Adern aus Orange, meist Gelb, Glanz in Vanille; abgekühlt in den Farben der Herdplatte, nie Rot', () => {
    for (let step = 0; step <= COOL_STEPS; step++) {
      const g = glutPalette(step / COOL_STEPS);
      expect(honeyRgb(0, g)).toEqual(
        rgbOf(g.orange).map((v, i) => rgbOf(g.yellow)[i]! + (v - rgbOf(g.yellow)[i]!) * 0.7),
      );
      expect(honeyRgb(0.45, g)).toEqual(rgbOf(g.yellow));
      expect(honeyRgb(1, g)).toEqual(rgbOf(g.glint));
      for (let l = 0; l <= 1; l += 0.01) {
        const c = honeyRgb(l, g);
        expect(within(c, step), `${step}:${l}`).toBe(true);
        expect(reddish(c)).toBe(false);
      }
    }
    expect(reddish(rgbOf('#b8380a'))).toBe(true); // die Prüfung erkennt Rost
  });

  it('zum Ufer weich in Orange: am Ufer am meisten, ab `RIM` gar nicht, dazwischen stetig', () => {
    expect(rimOf(0)).toBeCloseTo(0.8);
    expect(rimOf(-1)).toBeCloseTo(0.8);
    expect(rimOf(RIM)).toBe(0);
    expect(rimOf(1)).toBe(0);
    for (let d = 0; d < RIM; d += 0.01) expect(rimOf(d + 0.01)).toBeLessThanOrEqual(rimOf(d));
  });

  it('Tönung des Ufers in 3D: Weiß mitten in der Lava, am Ufer `RIM_TINT`; Honig mal Tönung nie Rot', () => {
    expect(rimTint(1)).toEqual([255, 255, 255]);
    expect(rimTint(RIM)).toEqual([255, 255, 255]);
    rimTint(0).forEach((v, i) => expect(v).toBeCloseTo(RIM_TINT[i]!));
    for (let d = 0; d < RIM; d += 0.01) expect(rimTint(d + 0.01)[1]).toBeGreaterThanOrEqual(rimTint(d)[1] - 1e-9);
    // die orangeste Stelle: Ader ganz am Ufer, auch abgekühlt (das Material dunkelt alle Kanäle gleich)
    for (let step = 0; step <= COOL_STEPS; step++)
      for (let l = 0; l <= 1; l += 0.01) {
        const c = honeyRgb(l, glutPalette(step / COOL_STEPS)).map((v, i) => (v * RIM_TINT[i]!) / 255) as unknown as Rgb;
        expect(reddish(c), `${step}:${l}`).toBe(false);
      }
    // am Ufer orangener als mitten in der Lava (weniger Grün im Verhältnis zu Rot)
    const yellow = rgbOf(C.glut.yellow);
    expect((yellow[1] * RIM_TINT[1]) / 255 / yellow[0]).toBeLessThan(yellow[1] / yellow[0]);
  });

  it('fließt langsam und stetig, bei reduzierter Bewegung steht es', () => {
    expect(flowAt(123_456, true)).toEqual([0, 0]);
    expect(flowAt(0, false)).toEqual([0, 0]);
    const [u, v] = flowAt(10_000, false);
    expect(u).toBeCloseTo(10 * FLOW[0]);
    expect(v).toBeCloseTo(10 * FLOW[1]);
    expect(Math.hypot(...FLOW)).toBeLessThan(0.1); // langsam wie Honig: weniger als ein Zehntel Feld je Sekunde
    for (let t = 0; t < 600_000; t += 7_777) {
      const [a, b] = flowAt(t, false);
      expect(a >= 0 && a < HONEY_PER && b >= 0 && b < HONEY_PER).toBe(true);
    }
  });
});

describe('Honig: Bilder', () => {
  it('Honig als Bild: zweimal das Muster je Richtung, ohne Naht, in den Farben der Glut', () => {
    const px = 4;
    const data = honeyPixels(C.glut, px, 2);
    const n = 2 * HONEY_PER * px;
    expect(data.length).toBe(n * n * 4);
    const at = (i: number, j: number) => Array.from(data.slice((j * n + i) * 4, (j * n + i) * 4 + 4));
    const half = HONEY_PER * px;
    for (const [i, j] of [
      [0, 0],
      [3, 7],
      [half - 1, 2],
    ] as const) {
      expect(at(i + half, j)).toEqual(at(i, j));
      expect(at(i, j + half)).toEqual(at(i, j));
      expect(at(i, j)[3]).toBe(255);
      expect(within(at(i, j) as unknown as Rgb, 0)).toBe(true);
    }
    // einmal (ohne Angabe): das Muster selbst, wie die linke obere Ecke des doppelten
    const one = honeyPixels(C.glut, px);
    expect(one.length).toBe(half * half * 4);
    expect(Array.from(one.slice(0, 4))).toEqual(at(0, 0));
    expect(Array.from(one.slice(((half - 1) * half + 5) * 4, ((half - 1) * half + 5) * 4 + 4))).toEqual(
      at(5, half - 1),
    );
  });

  it('fließender Honig für 3D: dasselbe Muster wie in 2D in den Farben des Tags, über `HONEY_PER` Felder', () => {
    const data = GLUT_FLOW.pixels;
    expect(data).toHaveLength(GLUT_FLOW.size * GLUT_FLOW.size * 4);
    expect(GLUT_FLOW.size % HONEY_PER).toBe(0);
    const px = GLUT_FLOW.size / HONEY_PER;
    expect(Array.from(data)).toEqual(Array.from(honeyPixels(C.glut, px)));
    const colors = new Set<string>();
    for (let p = 0; p < data.length; p += 4) {
      expect(within([data[p]!, data[p + 1]!, data[p + 2]!], 0)).toBe(true);
      expect(reddish([data[p]!, data[p + 1]!, data[p + 2]!])).toBe(false);
      colors.add(`${data[p]! >> 3},${data[p + 1]! >> 3},${data[p + 2]! >> 3}`);
    }
    expect(colors.size).toBeGreaterThan(12); // Adern und Glanz, keine Fläche
    expect(GLUT_FLOW.per).toBe(HONEY_PER);
    expect(GLUT_FLOW.at(10_000, false)).toEqual(flowAt(10_000, false));
  });

  it('weicher Rand als Bild: deckend an der Kante zu Rand, durchsichtig in der Mitte', () => {
    const w = mapWorld(['#####', '#~~~~', '#~~~~', '#~~~~']);
    const shore = glutShore(w, 2, 2)!; // ringsum Lava
    const open = rimPixels(shore, 2, 2, [255, 122, 26], 8);
    expect(Array.from(open.filter((_, i) => i % 4 === 3))).toEqual(new Array(64).fill(0));
    const edge = rimPixels(glutShore(w, 1, 1)!, 1, 1, [255, 122, 26], 8);
    const alpha = (i: number, j: number) => edge[(j * 8 + i) * 4 + 3]!;
    expect(alpha(0, 4)).toBeGreaterThan(150); // links Rand
    expect(alpha(4, 0)).toBeGreaterThan(150); // hinten Rand
    expect(alpha(7, 7)).toBe(0); // vorn rechts Lava
    expect(Array.from(edge.slice(0, 3))).toEqual([255, 122, 26]);
  });
});

describe('Ufer der Lava', () => {
  it('Nachbarn: Lava ist offen; Rand ist fester Boden mit Höhe, gleich bei gleichem Boden und gleicher Höhe', () => {
    const w = mapWorld(['#^#', 'w~~', '~~~']);
    const a = aroundOf(w, 1, 1);
    expect([a.open(1, 0), a.open(0, 1), a.open(-1, 0), a.open(0, -1)]).toEqual([true, true, false, false]);
    expect(a.rim(-1, 0)).toBeNull(); // Wasser
    expect(a.rim(0, 1)).toBeNull(); // Lava
    expect(a.rim(0, -1)).toBe('basalt:2');
    expect(a.rim(-1, -1)).toBe('basalt:1');
    expect(glutShore(w, 0, 1)).toBeNull(); // Wasser ist keine Lava
    expect(glutShore({ cell: () => ({ ground: 'lava', region: 'wild', h: 0 }) as Cell }, 0, 0)).toBeNull(); // draußen
  });

  it('runde Ecken in inneren Ecken, Schlüssel je Ufer verschieden', () => {
    const w = mapWorld(['####', '#~~#', '#~~#', '####']);
    const corners = [
      [1, 1],
      [2, 1],
      [1, 2],
      [2, 2],
    ].map(([x, y]) => glutShore(w, x!, y!)!);
    expect(corners.map((s) => s.fillets.length)).toEqual([1, 1, 1, 1]);
    expect(new Set(corners.map(shoreKey)).size).toBe(4);
    // ein Eck zwischen zwei verschieden hohen Rändern bleibt eckig (eine Stufe, kein Bogen)
    expect(glutShore(mapWorld(['#^#', '#~~', '#~~']), 1, 1)!.fillets).toEqual([]);
  });

  it('Gitter der Tönung: (n + 1)², zum Ufer `RIM_TINT`, ringsum Lava Weiß', () => {
    const w = mapWorld(['#####', '#~~~~', '#~~~~', '#~~~~', '#~~~~']);
    const n = 4;
    const edge = rimGrid(glutShore(w, 1, 1)!, 1, 1, n);
    expect(edge).toHaveLength((n + 1) ** 2);
    const free = rimGrid(glutShore(w, 3, 3)!, 3, 3, n);
    for (const c of free) expect(c).toEqual([255, 255, 255]);
    // Ecke links hinten (am Ufer) getönt, Ecke rechts vorn (mitten in der Lava) weiß
    edge[0]!.forEach((v, i) => expect(v).toBeCloseTo(RIM_TINT[i]!));
    expect(edge[(n + 1) ** 2 - 1]).toEqual([255, 255, 255]);
  });

  it.each(SEEDS)(
    'Seed %i: jedes Lavafeld der Lava-Welt eine feine Fläche eine Stufe unter dem Rand, Bögen nur im Feld',
    (seed) => {
      const w = lavaWorld(seed);
      const bad: string[] = [];
      let lava = 0;
      let round = 0;
      const { at } = kesselPlace(seed, LAVA_PACK) as ReturnType<typeof placeLava>;
      for (const p of lavaPlan().values()) {
        const [x, y] = at(p.u, p.o);
        const c = w.cell(x, y);
        const s = view3d.sheet!(w, c, x, y);
        if (c.ground !== 'lava') {
          if (s) bad.push(`Fläche auf ${c.ground} ${x},${y}`);
          continue;
        }
        lava++;
        if (!s) {
          bad.push(`keine Fläche ${x},${y}`);
          continue;
        }
        if (s.n !== SHEET_N || s.colors.length !== (SHEET_N + 1) ** 2) bad.push(`Gitter ${x},${y}`);
        for (const k of s.colors) if (reddish(k)) bad.push(`Rot ${x},${y}`);
        for (const f of s.fillets) {
          round++;
          // der Bogen liegt im Lavafeld, sein Eck ist ein Eck des Felds; die beiden Ränder daneben sind höher als die Lava
          const [ox, oy] = filletCentre(f);
          if (ox <= x || ox >= x + 1 || oy <= y || oy >= y + 1) bad.push(`Bogen außerhalb ${x},${y}`);
          for (const [dx, dy] of [
            [f.s[0], 0],
            [0, f.s[1]],
          ] as const) {
            const n = w.cell(x + dx, y + dy);
            if (n.ground === 'lava' || n.h < 1 || n.h <= s.z) bad.push(`Rand ${x + dx},${y + dy}`);
          }
        }
      }
      expect(bad.slice(0, 5), `Seed ${seed}`).toEqual([]);
      expect(lava).toBeGreaterThan(100);
      expect(round).toBeGreaterThan(4); // das Ufer hat runde Ecken
    },
  );
});

describe('Feine Lava in 2D', () => {
  let restore: (() => void) | null = null;
  afterEach(() => {
    restore?.();
    restore = null;
  });
  const P: Projection = (x, y, z) => [x * 32, y * 24 - z * 16];

  /** Was `paintGlut` auf einem Feld malt: Bilder mit Ausschnitt und gefüllte Flächen */
  function painted(w: Pick<World, 'cell'>, x: number, y: number, at: Parameters<typeof paintGlut>[6]) {
    restore ??= fakeDocument();
    const log: string[] = [];
    const ctx = anyContext((what) => log.push(what));
    const images: number[][] = [];
    (ctx as unknown as { drawImage: (...a: unknown[]) => void }).drawImage = (_img, ...a) => {
      images.push(a as number[]);
      log.push('drawImage');
    };
    const ok = paintGlut(ctx, P, w, w.cell(x, y), x, y, at);
    return { ok, log, images };
  }

  it('malt Honig und weichen Rand je Feld, runde Ecken aus Kruste; anderes malt der Kern', () => {
    const w = mapWorld(['####', '#~~#', '#~~#', '####']);
    const one = painted(w, 1, 1, { now: 0, reduced: false });
    expect(one.ok).toBe(true);
    expect(one.images).toHaveLength(2); // Honig, Rand
    // Ausschnitt eines Felds 1 : 1 in der Größe auf dem Bildschirm (32 × 24) mit einem Punkt Überlapp
    expect(one.images[0]!.slice(2, 8)).toEqual([33, 25, 32, 14, 33, 25]); // ganze Punkte: 14,4 wird 14
    expect(one.log.filter((l) => l === 'fill').length).toBeGreaterThan(1); // Bogen: Wand und Fläche
    expect(painted(w, 0, 0, { now: 0, reduced: false }).ok).toBe(false); // Basalt
    expect(view.paint?.(anyContext(), P, w as World, w.cell(1, 1), 1, 1, { now: 0, reduced: false })).toBe(true);
  });

  it('fließt mit der Zeit; bei reduzierter Bewegung steht der Ausschnitt; abends andere Farben, je Stufe ein Bild', () => {
    const w = mapWorld(['#####', '#~~~~', '#~~~~', '#~~~~']);
    const src = (now: number, reduced: boolean) => painted(w, 2, 2, { now, reduced }).images[0]!.slice(0, 2);
    expect(src(0, false)).not.toEqual(src(20_000, false));
    expect(src(0, true)).toEqual(src(20_000, true));
    // gleiche Stelle, gleiche Zeit: derselbe Ausschnitt, auch am Abend (nur das Bild ist ein anderes)
    expect(src(5_000, false)).toEqual(
      painted(w, 2, 2, { now: 5_000, reduced: false, evening: 1 }).images[0]!.slice(0, 2),
    );
  });
});

describe('Feine Lava in 2D: Bilder in Bildschirmgröße', () => {
  let restore: (() => void) | null = null;
  afterEach(() => {
    restore?.();
    restore = null;
  });

  /** Bilder, die `paintGlut` je Feld zeichnet (Honig, Rand), mit ihrer Breite */
  function draws(w: Pick<World, 'cell'>, cells: readonly (readonly [number, number])[], P: Projection, evening = 0) {
    restore ??= fakeDocument();
    const out: { img: { width: number }; at: string }[] = [];
    const ctx = anyContext();
    for (const [x, y] of cells) {
      (ctx as unknown as { drawImage: (...a: unknown[]) => void }).drawImage = (img) =>
        out.push({ img: img as { width: number }, at: `${x},${y}` });
      paintGlut(ctx, P, w, w.cell(x, y), x, y, { now: 0, reduced: false, evening });
    }
    return out;
  }

  it('je Bild höchstens `RIM_BUILDS` neue Ränder in Bildschirmgröße, die übrigen klein; im nächsten Bild weiter', async () => {
    // viele verschiedene Ufer: Lava mit Inseln aus Basalt
    const rows = Array.from({ length: 14 }, (_, y) =>
      Array.from({ length: 14 }, (_, x) =>
        x === 0 || y === 0 || x === 13 || y === 13 || (x * 7 + y * 11) % 5 === 0 ? '#' : '~',
      ).join(''),
    );
    const w = mapWorld(rows);
    const cells: [number, number][] = [];
    for (let y = 1; y < 13; y++) for (let x = 1; x < 13; x++) if (rows[y]![x] === '~') cells.push([x, y]);
    const P: Projection = (x, y, z) => [x * 37, y * 29 - z * 16]; // eigene Größe: leerer Speicher
    const rimsOf = (d: ReturnType<typeof draws>) => {
      const seen = new Set<string>();
      return d.filter((e) => (seen.has(e.at) ? true : (seen.add(e.at), false))); // je Feld das zweite Bild
    };
    const first = rimsOf(draws(w, cells, P));
    // gleiche Ufer teilen sich ein Bild: gezählt werden verschiedene Bilder
    const bigOnes = [...new Set(first.filter((r) => r.img.width === 38).map((r) => r.img))];
    expect(bigOnes.length).toBeGreaterThan(0);
    expect(bigOnes.length).toBeLessThanOrEqual(RIM_BUILDS);
    expect(first.some((r) => r.img.width === 16)).toBe(true); // klein vergrößert
    expect(first.every((r) => r.img.width === 38 || r.img.width === 16)).toBe(true);
    await Promise.resolve(); // nächstes Bild
    const second = rimsOf(draws(w, cells, P));
    expect(new Set(second.filter((r) => r.img.width === 38).map((r) => r.img)).size).toBeGreaterThan(bigOnes.length);
  });

  it('behält nur die Stufe des Abkühlens des letzten Bilds: zurück am Tag ein neuer Honig', () => {
    const w = mapWorld(['#####', '#~~~~', '#~~~~', '#~~~~']);
    const P: Projection = (x, y, z) => [x * 41, y * 31 - z * 16];
    const honey = (evening: number) => draws(w, [[2, 2]], P, evening)[0]!.img;
    const day = honey(0);
    expect(honey(0)).toBe(day); // gleiche Stufe: dasselbe Bild
    expect(honey(1)).not.toBe(day); // Abend: ein anderes
    expect(honey(0)).not.toBe(day); // der Tag wurde nicht behalten
  });
});

describe('Feine Lava in 3D', () => {
  it('feine Fläche nur auf Lava der Lava-Welt; die Ansicht findet Fläche und Fließen', async () => {
    const w = mapWorld(['###', '#~~', '#~~']);
    const s = glutSheet(w, 1, 1)!;
    expect([s.n, s.z, s.colors.length]).toEqual([SHEET_N, 0.6, (SHEET_N + 1) ** 2]);
    expect(s.fillets).toHaveLength(1);
    expect(glutSheet(w, 0, 0)).toBeNull();
    const views = new Views3D();
    await views.use({ id: 'lava', view3d: () => Promise.resolve(view3d) }, () => {});
    expect(views.sheet(w as World, w.cell(1, 1), 1, 1)).toEqual(s);
    expect(views.sheet(w as World, w.cell(0, 0), 0, 0)).toBeNull();
    expect(views.flow()).toBe(GLUT_FLOW);
    expect(new Views3D().flow()).toBeUndefined();
  });
});
