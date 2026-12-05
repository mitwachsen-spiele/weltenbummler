// Feinere Lava (#96, Aufgabe 16, Plan docs/games/lavawelt.md): Das Honigmuster ist weich, wiederholt sich ohne Naht und
// bleibt in den Farben der Glut (kein Rot, auch abgekühlt nicht); zum Ufer wird es weich Orange; es fließt langsam und
// steht bei reduzierter Bewegung; die Ufer der gebauten Lava-Welt bekommen runde Ecken nur in Lavafeldern, eine Stufe
// unter dem begehbaren Rand. 2D malt Honig, Rand und Bögen je Feld (`paintGlut`), 3D baut die feine Fläche (`glutSheet`)
// und die Wellen (`GLUT_FLOW`). Ganze Welten: Seeds 1–20 im tiefen Lauf.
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
  glutGrid,
  glutRgb,
  glutShore,
  honeyLevel,
  honeyPixels,
  honeyRgb,
  rgbOf,
  rimOf,
  rimPixels,
  ripplePixels,
  shoreKey,
  type Rgb,
} from './mitwachsen-lava-honig';
import { paintGlut } from './mitwachsen-lava-honig-2d';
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
    const g = C.glut;
    expect(glutRgb(1.3, 2.7, 0, g)[1]).toBeLessThan(glutRgb(1.3, 2.7, 1, g)[1] + 1e-9); // am Ufer orangener
    expect(glutRgb(1.3, 2.7, 1, g)).toEqual(honeyRgb(honeyLevel(1.3, 2.7), g));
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

  it('Wellen für 3D: Grau knapp unter Weiß, nie getönt, ohne Naht', () => {
    const size = 16;
    const data = ripplePixels(size);
    expect(data.length).toBe(size * size * 4);
    for (let p = 0; p < data.length; p += 4) {
      expect(data[p]).toBe(data[p + 1]);
      expect(data[p]).toBe(data[p + 2]);
      expect(data[p]!).toBeGreaterThanOrEqual(Math.floor(255 * 0.86));
      expect(data[p + 3]).toBe(255);
    }
    expect(new Set(Array.from(data)).size).toBeGreaterThan(4); // Wellen, keine Fläche
    expect(GLUT_FLOW.pixels).toHaveLength(GLUT_FLOW.size * GLUT_FLOW.size * 4);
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

  it('Gitter der Farben: (n + 1)², zum Ufer orangener, ringsum Lava reiner Honig', () => {
    const w = mapWorld(['#####', '#~~~~', '#~~~~', '#~~~~', '#~~~~']);
    const n = 4;
    const edge = glutGrid(glutShore(w, 1, 1)!, 1, 1, n, C.glut);
    expect(edge).toHaveLength((n + 1) ** 2);
    const free = glutGrid(glutShore(w, 3, 3)!, 3, 3, n, C.glut);
    free.forEach((c, i) => expect(c).toEqual(honeyRgb(honeyLevel(3 + (i % 5) / n, 3 + Math.floor(i / 5) / n), C.glut)));
    const orange = rgbOf(C.glut.orange);
    const dist = (c: Rgb) => Math.hypot(...[0, 1, 2].map((i) => c[i]! - orange[i]!));
    // Ecke links hinten (am Ufer) näher an Orange als die Ecke rechts vorn (mitten in der Lava)
    expect(dist(edge[0]!)).toBeLessThan(dist(edge[(n + 1) ** 2 - 1]!) + 1e-9);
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
