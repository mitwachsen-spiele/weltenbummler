// Wasserbild der Wasserwelt (#235 W3, Plan docs/games/wasserwelt.md, Konzept „Wasserbild“): In 2D wechseln je Feld drei
// Glanzbilder (eines ohne Glanz) nur etwa alle halbe Sekunde, nie alle Felder zugleich; am Ufer ein heller Schaumstreifen,
// der langsam aufläuft und sich zurückzieht; in 3D schimmert das Wasser im Shader, der Schaum liegt fest. Still bei
// reduzierter Bewegung, alles im eigenen Feld, kein Gold. Nur das Wasser der Wasserwelt; das Wasser draußen bleibt, wie es
// war. Bis W12 nur mit Schalter (`tryLive('wasser')`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { WASSER_COLORS } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { Views3D } from '../../mitwachsen-view-3d';
import type { WaterMark } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { EIS_PACK, WASSER_PACK, worldOf } from '../../test-worlds';
import {
  BILD,
  BILD_COLORS,
  FRONT_HIDE,
  darkFrame,
  glanzMarks,
  schaumMarks,
  shimmerMarks,
  shoreOf,
  stageAt,
  waves,
} from './mitwachsen-wasser-bild';
import { pack } from '.';

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));

/** Felder des Sees der Wasserwelt (Seed 1): ihr Wasser, mit und ohne Ufer */
function lakeOf(w: World) {
  const [bx, by] = w.homes.wasser.bed;
  const out: [number, number][] = [];
  for (let y = by - 80; y <= by + 80; y++)
    for (let x = bx - 80; x <= bx + 80; x++)
      if (w.cell(x, y).ground === 'water' && w.cell(x, y).biome === 'wasser') out.push([x, y]);
  return out;
}
const inCell = ([u, v, w, d]: WaterMark) =>
  u >= 0 && v >= 0 && w > 0 && d > 0 && u + w <= 1 + 1e-9 && v + d <= 1 + 1e-9;
const ALL = Array.from({ length: 400 }, (_, i) => [(i % 20) - 7, Math.floor(i / 20) + 3] as const);

describe('Wasserbild: Glanz in 2D', () => {
  it('je Feld drei Glanzbilder, eines davon ohne Glanz, jedes mit Strich und hellem Kern im eigenen Feld', () => {
    const bad: string[] = [];
    for (const [x, y] of ALL) {
      const frames = [0, 1, 2].map((f) => glanzMarks(x, y, f));
      if (frames.filter((m) => m.length === 0).length !== 1) bad.push(`${x},${y}: leere Bilder`);
      if (frames[darkFrame(x, y)]!.length) bad.push(`${x},${y}: Bild ohne Glanz`);
      for (const m of frames.flat()) if (!inCell(m)) bad.push(`${x},${y}: ${m.join(' ')}`);
      if (frames.some((m) => m.length && m.length !== 2)) bad.push(`${x},${y}: Strich und Kern`);
    }
    expect(bad).toEqual([]);
    // die zwei Bilder mit Glanz zeigen ihn an verschiedenen Stellen (sonst sähe man keinen Wechsel)
    const moved = ALL.filter(([x, y]) => {
      const [a, b] = [0, 1, 2].filter((f) => f !== darkFrame(x, y)).map((f) => glanzMarks(x, y, f)[0]!);
      return a![0] !== b![0] || a![1] !== b![1];
    });
    expect(moved.length).toBeGreaterThan(ALL.length * 0.9);
  });

  it('wechselt je Feld nur etwa alle halbe Sekunde (0,44 bis 0,6 s), in festem Takt je Feld', () => {
    const bad: string[] = [];
    for (const [x, y] of ALL) {
      let last = stageAt(x, y, 0, false, BILD.bilder, BILD.stepMs, BILD.spreadMs, 47);
      const changes: number[] = [];
      for (let t = 10; t <= 10_000; t += 10) {
        const f = stageAt(x, y, t, false, BILD.bilder, BILD.stepMs, BILD.spreadMs, 47);
        if (f !== last) changes.push(t);
        last = f;
      }
      const gaps = changes.slice(1).map((t, i) => t - changes[i]!);
      if (Math.min(...gaps) < 440 || Math.max(...gaps) > 610)
        bad.push(`${x},${y}: ${Math.min(...gaps)}–${Math.max(...gaps)}`);
      if (new Set(gaps).size > 2) bad.push(`${x},${y}: Takt schwankt`); // 10 ms Raster: höchstens zwei Werte
    }
    expect(bad).toEqual([]);
  });

  it('nichts im Gleichschritt: nie wechseln mehr als 5 % der Felder im selben Augenblick', () => {
    const changed = new Map<number, number>();
    for (const [x, y] of ALL) {
      let last = stageAt(x, y, 0, false, BILD.bilder, BILD.stepMs, BILD.spreadMs, 47);
      for (let t = 10; t <= 5_000; t += 10) {
        const f = stageAt(x, y, t, false, BILD.bilder, BILD.stepMs, BILD.spreadMs, 47);
        if (f !== last) changed.set(t, (changed.get(t) ?? 0) + 1);
        last = f;
      }
    }
    expect(Math.max(...changed.values())).toBeLessThanOrEqual(ALL.length * 0.05);
  });

  it('steht bei reduzierter Bewegung und „Kamera bewegen: aus“: immer das erste Bild, der Schaum in Ruhe', () => {
    const w = { cell: (x: number) => ({ ground: x === 0 ? 'sand' : 'water' }) } as unknown as World;
    const first = waves(w, 1, 5, 0, true);
    for (const t of [123, 777, 5_000, 60_000]) expect(waves(w, 1, 5, t, true)).toEqual(first);
    expect(
      new Set([0, 300, 600, 900, 1_200].map((t) => JSON.stringify(waves(w, 1, 5, t, false)))).size,
    ).toBeGreaterThan(1);
  });

  it('nur Weiß, kein Gold: Glanz weiß, Schaum im Weiß des Riffs', () => {
    expect(Object.values(BILD_COLORS).every((c) => /^rgba\((255,255,255|244,251,251),\.\d+\)$/.test(c))).toBe(true);
    expect(WASSER_COLORS.schaum).toBe('#f4fbfb');
  });
});

describe('Wasserbild: Schaum am Ufer', () => {
  it('ein Streifen an jeder Seite ohne Wasser, der in vier Stufen aufläuft und sich zurückzieht, mit Bläschen beim Auflaufen', () => {
    const shore = { n: true, e: false, s: false, w: true };
    const widths = [0, 1, 2, 3].map((s) => schaumMarks(3, 4, shore, s).filter((m) => m[4] === BILD_COLORS.schaum));
    expect(widths.map((m) => m.length)).toEqual([2, 2, 2, 2]);
    expect(widths.map((m) => m[0]![3])).toEqual([...BILD.foam]); // Norden: so tief, wie die Stufe sagt
    expect(widths.map((m) => m[1]![2])).toEqual([...BILD.foam]); // Westen: so breit
    const bubbles = [0, 1, 2, 3].map(
      (s) => schaumMarks(3, 4, shore, s).filter((m) => m[4] === BILD_COLORS.blase).length,
    );
    expect(bubbles).toEqual([0, 2, 2, 0]);
    for (const s of [0, 1, 2, 3]) expect(schaumMarks(3, 4, shore, s).every(inCell)).toBe(true);
    expect(schaumMarks(3, 4, { n: false, e: false, s: false, w: false }, 2)).toEqual([]); // mitten im See kein Schaum
    // im Süden reicht er vom Rand bis über den Teil, den in 2D das Land davor deckt (0,2 Ebenen über dem Wasser)
    expect(FRONT_HIDE).toBeCloseTo((0.2 * 40) / 44, 6);
    const south = schaumMarks(3, 4, { n: false, e: false, s: true, w: false }, 2);
    expect(south).toEqual([[0, 1 - BILD.foam[2] - FRONT_HIDE, 1, BILD.foam[2] + FRONT_HIDE, BILD_COLORS.schaum]]);
  });

  it('Seed 1: Schaum genau an den Ufern des Sees, in 2D und 3D an denselben Seiten; in 3D fest und in Ruhe', () => {
    const w = worldOf(1, [WASSER_PACK]);
    const lake = lakeOf(w);
    expect(lake.length).toBeGreaterThan(1_000);
    const bad: string[] = [];
    let shores = 0;
    for (const [x, y] of lake) {
      const shore = shoreOf(w, x, y);
      const sides = Object.values(shore).filter(Boolean).length;
      shores += sides ? 1 : 0;
      const three = shimmerMarks(w, x, y);
      if (three.length !== sides) bad.push(`${x},${y}: 3D ${three.length} statt ${sides}`);
      if (three.some((m) => m[4] !== WASSER_COLORS.schaum || !inCell(m))) bad.push(`${x},${y}: 3D Farbe oder Lage`);
      const wide = (m: WaterMark) => Math.min(m[2], m[3]) - (m[1] > 0.5 ? FRONT_HIDE : 0); // im Süden breiter
      if (three.some((m) => Math.abs(wide(m) - BILD.rest) > 1e-9)) bad.push(`${x},${y}: 3D Breite`);
      const two = waves(w, x, y, 1_234, false).filter((m) => m[4] === BILD_COLORS.schaum);
      if (two.length !== sides) bad.push(`${x},${y}: 2D ${two.length} statt ${sides}`);
      for (const [dx, dy, k] of [
        [0, -1, 'n'],
        [1, 0, 'e'],
        [0, 1, 's'],
        [-1, 0, 'w'],
      ] as const)
        if (shore[k] !== (w.cell(x + dx, y + dy).ground !== 'water')) bad.push(`${x},${y}: Ufer ${k}`);
    }
    expect(bad.slice(0, 10)).toEqual([]);
    expect(shores).toBeGreaterThan(150); // ringsum am Ufer, an Stegen, Brücke und Insel
    expect(shores).toBeLessThan(lake.length / 2); // mitten im See kein Schaum
  });
});

describe('Wasserbild: nur in der Wasserwelt', () => {
  it('das Paket der Wasserwelt bringt Glanz und Schaum in 2D und das Schimmern in 3D', async () => {
    const w = worldOf(1, [WASSER_PACK]);
    const [x, y] = lakeOf(w)[0]!;
    expect(pack.view!.waves!(w, x, y, 777, false)).toEqual(waves(w, x, y, 777, false));
    expect((await pack.view3d!()).shimmer!(w, x, y)).toEqual(shimmerMarks(w, x, y));
  });

  it('3D: nur Wasser mit der Welt `wasser` schimmert; anderes Wasser (Lichtung, Grotte, Eis) bleibt, wie es war', async () => {
    const v = new Views3D();
    await v.use(EIS_PACK, () => {});
    await v.use(WASSER_PACK, () => {});
    const w = { cell: () => ({ ground: 'sand' }) } as unknown as World;
    const water = { h: 0, ground: 'water', deco: null, solid: false } as const;
    expect(v.shimmer(w, { ...water, biome: 'wasser' } as never, 0, 0)).toHaveLength(4);
    expect(v.shimmer(w, water as never, 0, 0)).toBeNull(); // Teich der Lichtung
    expect(v.shimmer(w, { ...water, biome: 'eis' } as never, 0, 0)).toBeNull();
    v.stop();
  });
});
