// Rand der Wüstenwelt (#217 Aufgabe 2b „Rand Sandberge“, Plan docs/games/wuestenwelt.md): hohe, runde Sandberge statt
// des Platzhalters. Geprüft: die Regel am Rand (innerste Reihe zwei über jedem begehbaren Nachbarn), Höhe im Süden 3 bis
// 4 und im Norden bis 6, runde Formen ohne Stufen, die Figur vorn nie verdeckt (Dünen vor ihr niedrig und
// durchscheinend), Kontrast 3 : 1 zum begehbaren Sand, kein Weg hinaus (`WALLED`, nichts Fremdes aufgedeckt), die
// Antwort beim Dagegenlaufen (Sandrinnsal, leises „schhh“, höchstens alle 1,5 s) und die Sandfahnen auf einigen Gipfeln
// (wenige Modelle, still bei reduzierter Bewegung). Bis Aufgabe 14 nur mit Schalter (`tryLive('sand')`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEVEL_H, TILE_D } from '../../../../lib/games/front';
import { PAL_PATH, PAL_SAND, type Palette } from '../../../../lib/voxel/textures';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { SAND, SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell } from '../../mitwachsen-cell';
import { BODY, boxRect, overlap, rectOf } from '../../mitwachsen-crowns';
import { EDGE_EVERY, edgeAnswer, edgeOf, type EdgeEvent } from '../../mitwachsen-edge';
import { Fog, REVEAL, WALLED, hideOf } from '../../mitwachsen-fog';
import { GRAINS, GRAIN_COLORS, edgeParticles, fly, sandTrickle } from '../../mitwachsen-glyphs';
import { SAND_MAP, mapColor } from '../../mitwachsen-map';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, step, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { kesselPlace, type World } from '../../mitwachsen-world';
import { SAND_PACK, reachable, worldOf } from '../../test-worlds';
import { SANDBERG, placeSand, sandPlan } from './mitwachsen-sand';
import { bergHeight, standOn } from './mitwachsen-sand-berg';
import {
  BANDS,
  FRONT,
  byPath,
  PLUME,
  duneBoxes,
  inFront,
  needOf,
  plumeBodies,
  plumeFront,
  plumeParts,
  plumePeaks,
} from './mitwachsen-sand-berg-look';
import { pack } from '.';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

const key = (x: number, y: number) => `${x},${y}`;
/** Seeds: gerade hinter dem Gang (1), daneben (2, 7: quer gedreht), ohne Platz in Aufgabe 0 (140, schmaler Steg) */
const SEEDS = [1, 2, 7, 140];
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, SAND_PACK) as ReturnType<typeof placeSand>;

/** Alle Sandberge der Wüste eines Seeds (Grundriss, Sandspur und was beim Bau unerreichbar war) */
function bergsOf(w: World, seed: number): [number, number][] {
  const cells = placeOf(seed).cells;
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const out: [number, number][] = [];
  for (let y = Math.min(...ys) - 200; y <= Math.max(...ys) + 200; y++)
    for (let x = Math.min(...xs) - 200; x <= Math.max(...xs) + 200; x++)
      if (w.cell(x, y).deco === 'sandberg' && w.realm(x, y) === 'sand') out.push([x, y]);
  return out;
}
/** Felder der Wüste, auf denen man steht */
const standsIn = (w: World, x: number, y: number) => standOn(w.cell(x, y)) && w.realm(x, y) === 'sand';
/** Säulen eines Sandbergs (ohne Rippel und Kappe obenauf): Quader, die auf seinem Boden stehen */
const columns = (boxes: readonly Box[], c: Cell) => boxes.filter((b) => b[2] === c.h);

type Rgb = readonly [number, number, number];
const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
/** Relative Luminanz wie WCAG */
const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(rgbOf(a)), lum(rgbOf(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** Die drei Töne eines Blocks (Hauptton zuerst), wie 2D und 3D ihn zeichnen */
const tones = (p: Palette) => ['D', 'd', 'e'].map((k) => p[k]![0]![0]);
/** Begehbarer Sand: die drei Töne des Sandblocks (`PAL_SAND`, dieselben in 2D und 3D) */
const SAND_2D = tones(PAL_SAND);
/** Sandspur und Ringweg: die drei Töne des Wegs (`PAL_PATH`) */
const PATH_2D = tones(PAL_PATH);
/** Kleinster Kontrast von `hex` gegen alle Töne eines Bodens */
const least = (hex: string, ground: readonly string[]) => Math.min(...ground.map((g) => contrast(hex, g)));
const notRed = (hex: string) => rgbOf(hex)[0] - Math.max(rgbOf(hex)[1], rgbOf(hex)[2]) < 90;
/** CIELAB (D65) aus sRGB */
const labOf = (hex: string) => {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const [fx, fy, fz] = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047,
    0.2126 * r + 0.7152 * g + 0.0722 * b,
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883,
  ].map(f) as unknown as Rgb;
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)] as const;
};
/** Farbabstand ΔE (CIE 1976) */
const deltaE = (a: string, b: string) => Math.hypot(...labOf(a).map((v, i) => v - labOf(b)[i]!));
/** Das Gold des Spiels: Aktion (`ACTION_GOLD`) und die goldenen Portale (`GOLD`) */
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
/** Deutlich kein Gold: mindestens ΔE 15 von jedem Gold des Spiels (gleich daneben läge Gold schon bei ΔE 5 bis 12) */
const NOT_GOLD = 15;
const notGold = (hex: string) => Math.min(...GOLDS.map((g) => deltaE(hex, g))) >= NOT_GOLD;

describe('Wüstenwelt, Rand: Sandberge in der gebauten Welt', () => {
  it.each(SEEDS)(
    'Seed %i: Regel am Rand: die innerste Reihe liegt im Bild zwei über jedem begehbaren Nachbarn',
    (seed) => {
      const w = sandWorld(seed);
      const bergs = bergsOf(w, seed);
      expect(bergs.length).toBeGreaterThan(1200);
      const bad: string[] = [];
      let inner = 0;
      for (const [x, y] of bergs) {
        const c = w.cell(x, y);
        const need = needOf(w, c, x, y);
        if (!need) continue;
        inner++;
        const low = Math.min(...columns(duneBoxes(w, c, x, y), c).map((b) => b[5]));
        if (low < need - 1e-9 || need < SAND.berg.foot) bad.push(`${x},${y}: ${low.toFixed(2)} statt ${need}`);
      }
      expect(inner).toBeGreaterThan(200);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: im Süden 3 bis 4 Blöcke, im Norden hinter der Pyramide bis 6; runde Formen ohne Stufen',
    (seed) => {
      const w = sandWorld(seed);
      const { at } = placeOf(seed);
      const [, cy] = SAND.centre;
      const south: number[] = [];
      const north: number[] = [];
      for (const c of sandPlan().values()) {
        const cell = w.cell(...at(c.u, c.v));
        if (cell.deco !== 'sandberg') continue;
        if (c.v < cy - SAND.shape.ry) south.push(bergHeight(cell));
        if (c.v > cy + SAND.shape.ry) north.push(bergHeight(cell));
      }
      expect(Math.max(...south), `Seed ${seed} Süden`).toBeGreaterThanOrEqual(3);
      expect(Math.max(...south), `Seed ${seed} Süden`).toBeLessThanOrEqual(4);
      expect(Math.max(...north), `Seed ${seed} Norden`).toBeGreaterThanOrEqual(5.5);
      expect(Math.max(...north), `Seed ${seed} Norden`).toBeLessThanOrEqual(6);
      // keine Stufe: Nachbarn höchstens `step` auseinander (schräg 1,4-mal; gespeichert in Zehnteln), nur die Regel am
      // Rand hebt einzelne Felder an einer Düne der Wüste um eins; die Viertel eines Felds höchstens einen halben Block
      const bad: string[] = [];
      for (const [x, y] of bergsOf(w, seed)) {
        const c = w.cell(x, y);
        const h = c.h + bergHeight(c);
        for (const [dx, dy] of [
          [1, 0],
          [0, 1],
          [1, 1],
          [1, -1],
        ] as const) {
          const n = w.cell(x + dx, y + dy);
          if (n.deco !== 'sandberg' || w.realm(x + dx, y + dy) !== 'sand') continue;
          const most = SAND.berg.step * (dx && dy ? 1.4 : 1) + 0.1;
          const forced = Math.max(needOf(w, c, x, y), needOf(w, n, x + dx, y + dy)) > SAND.berg.foot;
          const d = Math.abs(n.h + bergHeight(n) - h);
          if (d > most && !(forced && d <= 1.05)) bad.push(`${x},${y} → ${dx},${dy}: ${d.toFixed(2)}`);
        }
        const tops = columns(duneBoxes(w, c, x, y), c).map((b) => b[5]);
        if (Math.max(...tops) - Math.min(...tops) > 0.5) bad.push(`${x},${y} Viertel`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('die Pyramide steht halb in den Sandbergen: hinter ihr und an ihren hinteren Seiten Sandberge, dahinter bis 6 hoch', () => {
    const w = sandWorld(1);
    const { at } = placeOf(1);
    const plan = sandPlan();
    const pyramid = [...plan.values()].filter((c) => c.kind === 'pyramid');
    const back = Math.max(...pyramid.map((c) => c.v)) - 10; // die hinteren gut 10 Reihen
    let beside = 0;
    for (const c of pyramid)
      for (const [du, dv] of [
        [1, 0],
        [-1, 0],
        [0, 1],
      ] as const) {
        const n = plan.get(key(c.u + du, c.v + dv));
        if (c.v < back || !n || n.kind === 'pyramid') continue;
        beside++;
        expect(w.cell(...at(n.u, n.v)).deco, `${n.u},${n.v}`).toBe('sandberg');
      }
    expect(beside).toBeGreaterThan(40);
    const behind = [...plan.values()].filter((c) => c.kind === 'rim' && c.v > Math.max(...pyramid.map((p) => p.v)));
    expect(Math.max(...behind.map((c) => bergHeight(w.cell(...at(c.u, c.v)))))).toBeGreaterThanOrEqual(5.5);
  });
});

/** Felder der Wüste, auf denen man steht, bis `FRONT` Reihen hinter (x, y) (nach Norden, auch die Spalten daneben) */
const figuresBehind = (w: World, x: number, y: number) =>
  Array.from({ length: FRONT }, (_, i) => [-1, 0, 1].map((dx) => [x + dx, y - 1 - i] as const))
    .flat()
    .filter(([fx, fy]) => standsIn(w, fx, fy));
/** Rechteck der Figur in 2D auf dem Feld (x, y) (`BODY` wie beim Laub der Wald-Welt) */
function figureRect(w: World, x: number, y: number) {
  const h = w.cell(x, y).h;
  return rectOf(x + 0.5 - BODY.r, y + 0.5 - BODY.r, h, x + 0.5 + BODY.r, y + 0.5 + BODY.r, h + BODY.h);
}

describe('Wüstenwelt, Rand: die Figur vorn nie verdeckt', () => {
  it.each(SEEDS)(
    'Seed %i: vor jedem Feld, auf dem man steht, sind die Sandberge niedrig wie andere Ränder und durchscheinend, wo sie die Figur decken',
    (seed) => {
      const w = sandWorld(seed);
      const bergs = bergsOf(w, seed);
      const { foot, slope } = SAND.berg;
      const bad: string[] = [];
      let covering = 0;
      for (const [x, y] of bergs) {
        const c = w.cell(x, y);
        const boxes = duneBoxes(w, c, x, y);
        // so hoch wie die anderen Ränder vorn: zur Kamera hin nur so steil wie die Sichtlinie in 2D
        for (let s = 1; s <= FRONT; s++)
          if (standsIn(w, x, y - s)) {
            const most = Math.max(foot + slope * (s - 1), needOf(w, c, x, y)) + 0.05;
            if (bergHeight(c) > most) bad.push(`${x},${y}: ${bergHeight(c)} vor ${s}`);
            break;
          }
        // was im Bild über der Figur auf einem Feld dahinter liegt (2D, `covers` wie bei Laub), ist durchscheinend
        for (const [fx, fy] of figuresBehind(w, x, y))
          for (const b of boxes.filter((q) => overlap(boxRect(q), figureRect(w, fx, fy)))) {
            covering++;
            if (b[8] !== 'see') bad.push(`${x},${y} deckt ${fx},${fy}`);
          }
        // durchscheinend nur, was vor einem Feld der Wüste liegt (hinten bleibt der Wall fest)
        expect(boxes.every((b) => (b[8] === 'see') === inFront(w, x, y))).toBe(true);
      }
      expect(covering).toBeGreaterThan(100);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('die Wüste lässt Durchscheinendes über Körpern zu (`crowns`, 2D und 3D), 2D und 3D zeichnen dieselben Quader', async () => {
    expect(pack.view!.crowns).toBe(true);
    const w = sandWorld(1);
    const v3 = await pack.view3d!();
    expect(v3.crowns).toBe(true); // auch vor Tieren und Fahrzeugen durchscheinend, wie in 2D
    const at = { now: 0, reduced: false, picked: {}, packs: {} };
    for (const [x, y] of bergsOf(w, 1).filter((_, i) => i % 7 === 0)) {
      const c = w.cell(x, y);
      expect(pack.view!.decos.sandberg!(w, c, x, y, at)).toEqual(v3.decos.sandberg!(w, c, x, y, at));
    }
  });
});

/**
 * Böden, auf denen man ringsum (auch schräg) neben dem Sandberg bei (x, y) steht: in der Wüste und auf Wegen (die
 * Sandspur liegt bis zum Sandtor in der Lichtung); hinter dem Wall liegt fremdes Land
 */
function groundsBeside(w: World, x: number, y: number): Set<string> {
  const out = new Set<string>();
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const n = w.cell(x + dx, y + dy);
      if ((dx || dy) && standOn(n) && (w.realm(x + dx, y + dy) === 'sand' || n.ground === 'path')) out.add(n.ground);
    }
  return out;
}

describe('Wüstenwelt, Rand: Farben', () => {
  it('der Prüfstein selbst: Gold erkennt er, Kontrast rechnet er wie WCAG', () => {
    for (const g of ['#e0b23c', '#ffd98a', '#f2d14b', ...GOLDS]) expect(notGold(g), g).toBe(false);
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(SAND_2D).toHaveLength(3);
    expect(PATH_2D).toHaveLength(3);
  });

  it('Kontrast mindestens 3 : 1 zwischen jedem Ton des begehbaren Sands und jedem Sandberg (oben und Seite), am Weg auch gegen jeden Ton des Wegs; Sand-Töne, nie rot, nie Gold', () => {
    const tops = [C.berg[1], C.bergLow, C.bergShade[1], C.rippel];
    const sides = [C.berg[0], C.bergShade[0]];
    for (const dark of [...tops, ...sides, ...C.bergPfad]) {
      expect(notRed(dark), dark).toBe(true);
      expect(notGold(dark), dark).toBe(true);
      // Bernstein: Rot vor Grün vor Blau
      const [r, g, b] = rgbOf(dark);
      expect(r > g && g > b, dark).toBe(true);
      expect(least(dark, SAND_2D), `${dark} gegen Sand`).toBeGreaterThanOrEqual(3);
    }
    // am Weg (Sandspur, Ringweg) der dunkle Fuß: 3 : 1 gegen jeden Ton des Wegs
    for (const dark of C.bergPfad) expect(least(dark, PATH_2D), `${dark} gegen Weg`).toBeGreaterThanOrEqual(3);
    // Farbe nach Höhe: am Fuß dunkler, der Kamm heller
    expect(lum(rgbOf(C.bergLow))).toBeLessThan(lum(rgbOf(C.berg[1])));
    expect(lum(rgbOf(C.rippel))).toBeGreaterThan(lum(rgbOf(C.berg[1])));
    expect(BANDS.low).toBeLessThan(BANDS.high);
    // Schattenseite rosiger: mehr Blau als die Sonnenseite
    expect(rgbOf(C.bergShade[1])[2]).toBeGreaterThan(rgbOf(C.berg[1])[2]);
    // die Fahne in Ocker, die Körnchen in Vanille und hellem Bernstein: Schmuck, nie Gold
    for (const c of [...C.fahne, ...GRAIN_COLORS]) {
      expect(notRed(c), c).toBe(true);
      expect(notGold(c), c).toBe(true);
    }
  });

  it.each(SEEDS)(
    'Seed %i: jeder Quader eines Sandbergs hat 3 : 1 gegen jeden Ton des Bodens, auf dem man daneben steht (Sand, Weg)',
    (seed) => {
      const w = sandWorld(seed);
      const bad = new Set<string>();
      let byWay = 0;
      for (const [x, y] of bergsOf(w, seed)) {
        const grounds = groundsBeside(w, x, y);
        if (grounds.has('path')) byWay++;
        expect(byPath(w, x, y)).toBe(grounds.has('path'));
        const colors = duneBoxes(w, w.cell(x, y), x, y).flatMap((b) => [b[6], b[7]]);
        for (const g of grounds) {
          const pal = g === 'sand' ? SAND_2D : PATH_2D;
          for (const col of colors) if (least(col, pal) < 3) bad.add(`${col} gegen ${g}`);
        }
        expect(
          [...grounds].every((g) => g === 'sand' || g === 'path'),
          `${x},${y}: ${[...grounds].join()}`,
        ).toBe(true);
      }
      expect(byWay, `Seed ${seed}`).toBeGreaterThan(10); // die Sandspur entlang (in Seed 1 kurz: 20 Felder)
      expect([...bad]).toEqual([]);
    },
  );

  it('jedes Feld Sandberg ist von oben ganz in den dunklen Tönen; auf der Karte wie oben im Bild', () => {
    const w = sandWorld(1);
    const tops = new Set<string>();
    for (const [x, y] of bergsOf(w, 1)) for (const b of duneBoxes(w, w.cell(x, y), x, y)) tops.add(b[7]);
    for (const t of tops) expect(least(t, SAND_2D), t).toBeGreaterThanOrEqual(3);
    expect(tops.size).toBeGreaterThanOrEqual(3); // nach Höhe und Seite verschieden, nicht eine Fläche
    expect(mapColor(SANDBERG)).toBe(SAND_MAP.berg);
    expect(SAND_MAP.berg).toBe(C.berg[1]);
  });
});

describe('Wüstenwelt, Rand: kein Weg hinaus, nichts Fremdes sichtbar (`WALLED`)', () => {
  it.each(SEEDS)(
    'Seed %i: vom Zeltbett aus nur die Wüste und ihr Gang bis zum Sandtor; die Sandberge schließen sie ringsum',
    (seed) => {
      const w = sandWorld(seed);
      expect(WALLED.has('sand')).toBe(true);
      const reach = reachable(w, [], w.homes.sand.wake[0]!);
      expect(reach.length).toBeGreaterThan(3000);
      // außer der Wüste nur die vordere Hälfte ihres Gangs hinter dem geschlossenen Sandtor (sie gehört zur Lichtung)
      const out = reach.filter(([x, y]) => w.realm(x, y) !== 'sand');
      expect(out.every(([x, y]) => w.realm(x, y) === 'lichtung')).toBe(true);
      expect(out.length, `Seed ${seed}`).toBeLessThan(100);
      expect(reach.some(([x, y]) => x === w.homes.lichtung.bed[0] && y === w.homes.lichtung.bed[1])).toBe(false);
    },
  );

  it('hinter den Sandbergen wird nichts Fremdes aufgedeckt: an jedem Feld am Rand nur Felder der Wüste', () => {
    const w = sandWorld(1);
    const edge = new Set<string>();
    for (const [x, y] of bergsOf(w, 1))
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        if (standsIn(w, x + dx, y + dy)) edge.add(key(x + dx, y + dy));
    expect(edge.size).toBeGreaterThan(150);
    let outside = 0;
    for (const k of [...edge].filter((_, i) => i % 4 === 0)) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      const fog = new Fog();
      fog.reveal(x, y, REVEAL, hideOf(w, x, y));
      for (let dy = -REVEAL; dy <= REVEAL; dy++)
        for (let dx = -REVEAL; dx <= REVEAL; dx++)
          if (fog.has(x + dx, y + dy) && w.realm(x + dx, y + dy) !== 'sand') outside++;
      expect(fog.has(x, y)).toBe(true);
    }
    expect(outside).toBe(0);
  });
});

const DIRS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] } as const;
type Dir = keyof typeof DIRS;

/** Ein freies Feld der Wüste am Sandberg (nicht auf der Wiese), nah am Zeltbett gesucht, mit dem Schritt dagegen */
function besideBerg(w: World, [fx, fy]: readonly [number, number]) {
  for (let d = 1; d < 40; d++)
    for (let y = fy - d; y <= fy + d; y++)
      for (let x = fx - d; x <= fx + d; x++) {
        if (!standsIn(w, x, y) || w.cell(x, y).garden) continue;
        const hit = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
          ([, [dx, dy]]) => w.cell(x + dx, y + dy).deco === 'sandberg',
        );
        if (hit) return { x, y, dir: hit[0], tx: x + hit[1][0], ty: y + hit[1][1] };
      }
  throw new Error('kein Sandberg');
}

describe('Wüstenwelt, Rand: Sand rieselt beim Dagegenlaufen', () => {
  const edges = (events: readonly GameEvent[]) => events.filter((e): e is EdgeEvent => e.type === 'edge');

  it('der Sandberg ist ein Rand (`duene`): leises „schhh“ statt des Rand-Tons, ein Sandrinnsal, auch bei reduzierter Bewegung (still)', () => {
    expect(edgeOf(SANDBERG)).toBe('duene');
    expect(edgeOf({ ...SANDBERG, deco: 'pyramide' })).toBeNull(); // die Pyramide und die Feuerschalen sind kein Rand
    expect(edgeOf({ ...SANDBERG, deco: 'sandfels', region: 'sand' })).toBeNull();
    expect(edgeAnswer('duene', SANDBERG, false)).toEqual({ sound: 'rieseln', warm: false, show: 'sand' });
    expect(edgeAnswer('duene', SANDBERG, true)).toEqual({ sound: 'rieseln', warm: false, show: 'sand' });
  });

  it('im Spiel: `edge` statt Anstoßen, die Figur bleibt stehen, höchstens alle 1,5 s', () => {
    const w = sandWorld(1);
    const b = besideBerg(w, w.homes.sand.bed);
    const s0 = initialState(w, {});
    const s: State = { ...s0, sleeping: false, wokeAt: -100, player: { x: b.x, y: b.y, dir: b.dir }, animals: [] };
    const first = step(s, w, { type: 'move', dir: b.dir, fresh: true });
    expect(edges(first.events)).toEqual([{ type: 'edge', kind: 'duene', x: b.tx, y: b.ty }]);
    expect(first.events.some((e) => e.type === 'bump')).toBe(false);
    expect(first.state.player).toMatchObject({ x: b.x, y: b.y });
    const again = step(first.state, w, { type: 'move', dir: b.dir, fresh: true });
    expect(again.events.filter((e) => e.type === 'edge' || e.type === 'bump')).toEqual([]);
    let t = first.state;
    for (let i = 0; i < EDGE_EVERY; i++) t = step(t, w, { type: 'tick' }).state;
    expect(edges(step(t, w, { type: 'move', dir: b.dir, fresh: true }).events)).toHaveLength(1);
  });

  it('das Sandrinnsal: 3 bis 5 Körnchen rieseln langsam und gleichmäßig von der Flanke vor die Füße und verblassen', () => {
    expect(GRAINS).toBeGreaterThanOrEqual(3);
    expect(GRAINS).toBeLessThanOrEqual(5);
    const [top, foot] = [[100, 20] as const, [100, 96] as const];
    const grains = sandTrickle(top, foot, 1, false);
    expect(grains).toHaveLength(GRAINS);
    for (const g0 of grains) {
      const g = { ...g0, leaf: { ...g0.leaf! } };
      let y = g.y;
      let last = g.y;
      for (let i = 0; i < 400 && fly([g], 1 / 60).length; i++) {
        expect(g.y).toBeGreaterThan(y); // fällt
        expect(g.vy).toBe(g0.vy); // gleichmäßig, ohne Schwerkraft
        expect(Math.abs(g.x - g0.x)).toBeLessThan(4); // eine schmale Spur, kaum pendelnd
        y = g.y;
        last = g.y;
      }
      expect(last).toBeLessThanOrEqual(foot[1] + 2); // verblasst, wenn es unten ankommt
      expect(last).toBeGreaterThan(foot[1] - 4);
      expect(g0.vy).toBeLessThan(1); // langsam
    }
    // am Rand: von der Flanke (fast zwei Blöcke hoch) bis knapp über den Boden
    const at = (dz: number) => [10, 100 - dz * 40] as const;
    expect(edgeParticles('sand', at, 1, false)).toEqual(sandTrickle(at(1.9), at(0.1), 1, false));
    // reduzierte Bewegung: still an der Flanke, kurz
    const still = sandTrickle(top, foot, 1, true);
    expect(still).toHaveLength(GRAINS);
    const moved = fly(
      still.map((p) => ({ ...p })),
      1 / 60,
    );
    expect(moved.map((p) => [p.x, p.y])).toEqual(still.map((p) => [p.x, p.y]));
  });
});

describe('Wüstenwelt, Rand: Sandfahnen auf einigen Gipfeln', () => {
  const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
  /** Alle Gipfel mit Fahne der Wüste eines Seeds */
  const peaksOf = (w: World, seed: number) => {
    const blocks = new Set(
      bergsOf(w, seed).map(([x, y]) => key(Math.floor(x / PLUME.block), Math.floor(y / PLUME.block))),
    );
    return [...blocks].flatMap((k) => {
      const [bx, by] = k.split(',').map(Number) as [number, number];
      return plumePeaks(w, bx, by);
    });
  };

  /** Ist der Sandberg bei (x, y) mindestens so hoch wie jeder in 3 Feldern ringsum? */
  const highestAround = (w: World, x: number, y: number) => {
    const top = w.cell(x, y).h + bergHeight(w.cell(x, y));
    for (let dy = -3; dy <= 3; dy++)
      for (let dx = -3; dx <= 3; dx++) {
        const n = w.cell(x + dx, y + dy);
        if (n.deco === 'sandberg' && n.h + bergHeight(n) > top) return false;
      }
    return true;
  };

  /** Querformat wie beim Messen (960 × 540): Zoom und Lage der Figur auf dem Bild (wie `frame` und `drawScene`) */
  const LAND = { w: 960, h: 540, zoom: 960 / (18 * 64) } as const;
  /** Bildzeile (Pixel von oben) eines Punkts in Höhe z, Reihe y, wenn die Figur in Reihe fy steht (Kamera auf ihr) */
  const rowOnScreen = (y: number, z: number, fy: number) =>
    LAND.h / 2 + 30 * LAND.zoom + ((y - fy) * TILE_D - z * LEVEL_H) * LAND.zoom;

  /**
   * Höchstens so viele Fahnen je Welt: gemessen in den Seeds 1–20 13 bis 16 Gipfel tief im Wall und 1 bis 5 Buckel vorn,
   * zusammen 15 bis 21 (eine auf gut 75 Feldern Sandberg)
   */
  const PEAKS_MOST = 22;

  it.each([1, 2, 7, 140])(
    'Seed %i: nur auf einigen Gipfeln tief im Wall (höher als alles ringsum) und Buckeln vorn am Wall, weit auseinander',
    (seed) => {
      const w = sandWorld(seed);
      const peaks = peaksOf(w, seed);
      expect(peaks.length).toBeGreaterThanOrEqual(3);
      expect(peaks.length).toBeLessThanOrEqual(PEAKS_MOST);
      for (const [x, y] of peaks) {
        const c = w.cell(x, y);
        expect(c.deco).toBe('sandberg');
        const front = plumeFront(w, x, y);
        expect(bergHeight(c)).toBeGreaterThanOrEqual(front ? PLUME.front : PLUME.min);
        if (!front) expect(highestAround(w, x, y), `${x},${y}`).toBe(true);
        for (const [px, py] of peaks) if (px !== x || py !== y) expect(Math.hypot(px - x, py - y)).toBeGreaterThan(3);
      }
    },
  );

  it.each([1, 2, 7, 140])(
    'Seed %i: im Querformat (960 × 540) vor den Sandbergen im Bild: wer vor dem Wall darunter steht, sieht die Fahne',
    (seed) => {
      const w = sandWorld(seed);
      const front = peaksOf(w, seed).filter(([x, y]) => plumeFront(w, x, y));
      expect(front.length, `Seed ${seed}`).toBeGreaterThanOrEqual(2);
      const low = Math.min(...plumeParts(0).map((q) => q[2]));
      for (const [x, y] of front) {
        // die Figur auf dem ersten Feld davor (zur Kamera hin), der Fuß der Fahne liegt im Bild
        const fy = Array.from({ length: PLUME.rows }, (_, i) => y + 1 + i).find((r) => standsIn(w, x, r))!;
        const c = w.cell(x, y);
        const row = rowOnScreen(y, c.h + bergHeight(c) - 0.1 + low, fy);
        expect(row, `${x},${y}`).toBeGreaterThan(0);
        expect(row, `${x},${y}`).toBeLessThan(LAND.h / 2);
      }
    },
  );

  it('klein: wenige Bänder, knapp zwei Felder lang und höchstens anderthalb Blöcke über dem Gipfel; je Stufe ein Modell', () => {
    for (let s = 0; s < PLUME.stages; s++) {
      const parts = plumeParts(s);
      expect(parts).toHaveLength(PLUME.bands);
      for (const [f, r, z, l, wd, h] of parts) {
        expect(Math.min(f, f + l)).toBeGreaterThanOrEqual(-0.5);
        expect(Math.max(f, f + l)).toBeLessThanOrEqual(1.7);
        expect(Math.abs(r) + wd).toBeLessThan(0.5);
        expect(z).toBeGreaterThanOrEqual(0);
        expect(z + h).toBeLessThanOrEqual(1.5);
      }
    }
    expect(PLUME.bands).toBeGreaterThanOrEqual(6);
    expect(PLUME.bands).toBeLessThanOrEqual(10);
  });

  it('als Körper halb durchsichtig, nur nah um die Figur, oben auf dem Gipfel; wenige Modelle, nie alle im Gleichschritt, still bei reduzierter Bewegung', () => {
    const w = sandWorld(1);
    const peaks = peaksOf(w, 1);
    const [px, py] = peaks[0]!;
    const near = (now: number, o: Partial<RideAt> = {}) => plumeBodies(w, px, py + 3, { ...AT, now, ...o });
    const bodies = near(0);
    expect(bodies.length).toBeGreaterThanOrEqual(1);
    for (const b of bodies) {
      expect(Math.hypot(b.x - px, b.y - py - 3)).toBeLessThanOrEqual(PLUME.near);
      const c = w.cell(b.x, b.y);
      expect(b.z).toBeCloseTo(c.h + bergHeight(c) - 0.1, 5);
      expect(b.foot).toBe(0);
      expect(b.sheer).toBe(true); // halb durchsichtig, ein Schleier wie im Entwurf
    }
    expect(plumeBodies(w, w.homes.sand.bed[0], w.homes.sand.bed[1] + 200, AT)).toEqual([]); // weit weg keine
    const keys = new Set<string>();
    for (let now = 0; now < 20_000; now += 37) for (const b of near(now)) keys.add(b.key);
    expect(keys.size).toBeLessThanOrEqual(PLUME.stages);
    expect(near(5000, { reduced: true }).map((b) => b.key)).toEqual(near(0, { reduced: true }).map((b) => b.key));
    expect(near(5000, { calm: true }).map((b) => b.key)).toEqual(near(0, { calm: true }).map((b) => b.key));
    expect(near(5000).map((b) => b.key)).not.toEqual(near(0).map((b) => b.key));
    // die Probe der Sandfahnen aus Aufgabe 0 gibt es nicht mehr: das Paket zeichnet die echten (`bodies`)
    const s = { ...initialState(w, {}), player: { x: px, y: py + 3, dir: 's' as const } };
    expect(pack.view!.bodies!(s, w, AT).map((b) => b.id)).toEqual(bodies.map((b) => b.id));
  });
});
