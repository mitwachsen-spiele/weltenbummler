// Das Zuhause im Dampftal der Lava-Welt (#96, Aufgabe 2 „Zuhause“, Plan docs/games/lavawelt.md): Kachelofen-Bett,
// Wiese, Glutpfütze (#125 Aufgabe 2 statt des Kürbisbeets), zwei Kürbisse und Futterkrippe, Warmquelle und Steinschale,
// Säulendach, Klangstein, Pünktchens warmer Stein; wie
// die Tests des Zuhauses der Wolkenwelt. Gebaut nur mit dem Schalter (`tryLive('lava')`); ohne ihn bleibt die Welt des
// Kindes, wie sie ist (mitwachsen-lava-live.test.ts). Ganze Welten: im tiefen Lauf Seeds 1–20.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GAME_COLORS, type Point } from '../../../../data/games/mitwachsen';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { LAVA_STONE } from '../../../../data/games/mitwachsen-stories';
import { LAVA, LAVA_BED } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { Realms } from '../../mitwachsen-home';
import { standHeight, type World } from '../../mitwachsen-world';
import { WOOD_BED, bedBoxes, sleeperBoxes } from '../../mitwachsen-yard-look';
import { EIS_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { PASS, yardOf } from './mitwachsen-lava';
import { ROOF_H, homeBoxes } from './mitwachsen-lava-home-look';
import { pack } from '.';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const SEEDS = seedsFor(seedRange(1, 20));
/** Glitzis Kissen am Bett (`GUEST` der Wolkenwelt, rechts hinten; Pakete importieren einander nicht) */
const GUEST: Point = [3, -1];
const key = (x: number, y: number) => `${x},${y}`;
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
const N4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
/** Rot im Sinn des Plans („kein Rot“): kräftiger Rotanteil ohne Grün und Blau */
const red = (c: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
  return r > 150 && g < 90 && b < 90;
};

/** Unter dem Säulendach Steinboden (#125: kein Sand), die Wiese aus Ockergras, Kürbisse und Quelle nicht auf der Wiese */
function groundFaults(w: World): string[] {
  const home = w.homes.lava;
  const [bx, by] = home.bed;
  const yard = yardOf(home.bed);
  const bad: string[] = [];
  const { x0, y0, x1, y1 } = home.shelter;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const c = w.cell(x, y);
      if (c.ground !== 'basalt' || !c.roof || !c.garden || c.solid) bad.push(`Unterstand ${x},${y}`); // Steinboden (#125)
    }
  // die Rückwand aus Säulen, neben ihrer Mitte je ein Durchgang (#125 Aufgabe 2: zum Damm hin geht man hindurch)
  for (let x = x0; x <= x1; x++) {
    const pass = Math.abs(x - home.shelterStem[0]) === PASS;
    const c = w.cell(x, y0 - 1);
    if (pass ? c.solid : c.deco !== 'pillarroof') bad.push(`Rückwand ${x}`);
  }
  if (w.cell(bx + 2, by + 2).ground !== 'ochre' || !w.cell(bx + 2, by + 2).garden) bad.push('Wiese');
  for (const p of [...yard.patch, yard.spring]) if (w.cell(...p).garden) bad.push(`auf der Wiese ${p.join(',')}`);
  return [...bad, ...puddleFaults(w)];
}

/** Die Glutpfütze: Lava eine Stufe tiefer, ringsum begehbarer Krustensaum auf Höhe des Bodens (#125 Aufgabe 2) */
function puddleFaults(w: World): string[] {
  const yard = yardOf(w.homes.lava.bed);
  const bad: string[] = [];
  for (const p of yard.puddle) {
    const c = w.cell(...p);
    if (c.ground !== 'lava' || c.h !== 0 || c.region !== 'lava') bad.push(`Pfütze ${p.join(',')}`);
  }
  for (const p of yard.rim) {
    const c = w.cell(...p);
    if (!c.crust || c.solid || c.h !== 1 || c.ground === 'lava') bad.push(`Saum der Pfütze ${p.join(',')}`);
  }
  return bad;
}

describe('Lava-Welt, Zuhause im Dampftal', () => {
  it('Lagen wie im Plan: Krippe, Schale und Säulendach aus `HOMES`, Klangstein links vorn, warmer Stein, Pfütze, Kürbisse und Quelle', () => {
    expect(HOMES.lava.food).toEqual([-4, 3]);
    expect(HOMES.lava.water).toEqual([4, 3]);
    expect(LAVA_STONE).toEqual([-3, 1]);
    // der warme Stein links neben dem Bett, Glitzis Kissen rechts: Sie kommen einander nie in die Quere
    expect(LAVA.yard.warm).toEqual([-GUEST[0], GUEST[1]]);
    const home = HOMES.lava;
    const taken = [home.food, home.water, LAVA_STONE, GUEST, ...home.wake].map((p) => key(...p));
    const mine = [...LAVA.yard.puddle, ...LAVA.yard.patch, LAVA.yard.spring, LAVA.yard.warm];
    for (const p of mine) {
      expect(taken, p.join(',')).not.toContain(key(...p));
      expect(Math.hypot(...p), p.join(',')).toBeGreaterThan(home.clear); // um das Bett bleibt es frei
      expect(Math.hypot(...p), p.join(',')).toBeLessThan(LAVA.home); // im ebenen, freien Platz des Grundrisses
      const { x0, y0, x1, y1 } = home.shelter;
      expect(p[0] >= x0 && p[0] <= x1 && p[1] >= y0 - 1 && p[1] <= y1, p.join(',')).toBe(false);
    }
    expect(LAVA.yard.patch).toHaveLength(2);
    expect(LAVA.yard.puddle).toHaveLength(4); // 2 × 2
    // der Saum der Pfütze trifft nichts anderes des Zuhauses
    const rim = yardOf([0, 0]).rim.map((p) => key(...p));
    expect(rim).toHaveLength(12);
    for (const p of [...taken, ...[...LAVA.yard.patch, LAVA.yard.spring, LAVA.yard.warm].map((q) => key(...q))])
      expect(rim, p).not.toContain(p);
  });

  it.each(SEEDS)(
    'Seed %i: Kachelofen-Bett, Futterkrippe, Steinschale, Säulendach, Klangstein, warmer Stein, Glutpfütze, Kürbisse, Warmquelle',
    (seed) => {
      const w = lavaWorld(seed);
      const home = w.homes.lava;
      const [bx, by] = home.bed;
      const yard = yardOf(home.bed);
      const bad: string[] = [];
      const want = (p: Point, deco: Cell['deco'], what: string) => {
        const c = w.cell(...p);
        if (c.deco !== deco || !c.solid || w.realm(...p) !== 'lava' || c.biome !== 'lava')
          bad.push(`${what} ${p.join(',')}: ${c.deco}`);
      };
      want(home.bed, 'bed', 'Bett');
      want(home.food, 'basaltcrib', 'Futterkrippe');
      want(home.water, 'stonebowl', 'Steinschale');
      want(home.shelterStem, 'pillarroof', 'Säulendach');
      want([bx + LAVA_STONE[0], by + LAVA_STONE[1]], 'klangstein', 'Klangstein');
      want(yard.warm, 'warmstone', 'warmer Stein');
      want(yard.spring, 'warmspring', 'Warmquelle');
      for (const p of yard.patch) want(p, 'pumpkin', 'Kürbis');
      expect(w.cell(bx + LAVA_STONE[0], by + LAVA_STONE[1]).story).toBe('lavabett');
      expect(w.stones.get('lavabett')).toEqual([bx + LAVA_STONE[0], by + LAVA_STONE[1]]);
      bad.push(...groundFaults(w));
      // aufwachen, Glitzis Kissen frei; Kürbisse, Krippe, Quelle, Schale und Klangstein sind vom Bett aus zu Fuß erreichbar
      for (const [x, y] of home.wake) if (standHeight(w, [], x, y) === null) bad.push(`Aufwachen ${x},${y}`);
      if (w.cell(bx + GUEST[0], by + GUEST[1]).solid) bad.push('Glitzis Kissen');
      const reach = new Set(reachable(w, [], home.wake[0]!).map(([x, y]) => key(x, y)));
      for (const p of [...yard.patch, yard.spring, home.food, home.water, yard.warm])
        if (!N4.some(([dx, dy]) => reach.has(key(p[0] + dx, p[1] + dy)))) bad.push(`nicht erreichbar ${p.join(',')}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
      // nur zwei Kürbisse und eine Warmquelle in der Welt
      const all = { pumpkin: 0, warmspring: 0, warmstone: 0 } as Record<string, number>;
      for (let y = by - 12; y <= by + 12; y++)
        for (let x = bx - 12; x <= bx + 12; x++) {
          const d = w.cell(x, y).deco;
          if (d && d in all) all[d]!++;
        }
      expect(all, `Seed ${seed}`).toEqual({ pumpkin: 2, warmspring: 1, warmstone: 1 });
    },
  );

  it.each(SEEDS)(
    'Seed %i: Klangstein des Lavators rechts der Mündung (lava-offen, #125 Aufgabe 6): fest, in Höhe des Bodens, zu Fuß erreichbar, fern vom Zuhause',
    (seed) => {
      const w = lavaWorld(seed);
      const p = w.stones.get('lava-offen');
      expect(p, `Seed ${seed}`).toBeDefined();
      const [sx, sy] = p!;
      const c = w.cell(sx, sy);
      expect([c.deco, c.story, c.solid, c.h, w.realm(sx, sy)], `Seed ${seed}`).toEqual([
        'klangstein',
        'lava-offen',
        true,
        LAVA.floor,
        'lava',
      ]);
      const home = w.homes.lava;
      const reach = new Set(reachable(w, ['lava'], home.wake[0]!).map(([x, y]) => key(x, y)));
      expect(
        N4.some(([dx, dy]) => reach.has(key(sx + dx, sy + dy))),
        `Seed ${seed}`,
      ).toBe(true);
      expect(Math.hypot(sx - home.bed[0], sy - home.bed[1]), `Seed ${seed}`).toBeGreaterThan(home.meadow + 1);
      // kein Nachbar ist Lava (der Stein steht nicht am Glutsaum)
      expect(
        N4.filter(([dx, dy]) => w.cell(sx + dx, sy + dy).ground === 'lava'),
        `Seed ${seed}`,
      ).toEqual([]);
    },
  );
});

describe('Lava-Welt, Zuhause: Aussehen in 2D und 3D', () => {
  const world = {
    homes: { lava: { shelterStem: [0, -6], shelter: { x0: -3, y0: -5, x1: 3, y1: -3 } } },
  } as unknown as Realms;
  const cell = (deco: Cell['deco']): Cell => ({
    h: 1,
    ground: 'ochre',
    deco,
    region: 'lava',
    solid: true,
    biome: 'lava',
  });
  const DECOS = ['pumpkin', 'basaltcrib', 'warmspring', 'stonebowl', 'pillarroof', 'warmstone'] as const;

  it('jedes Ding des Zuhauses bleibt in seinem Feld (± 0,05), ohne Rot, ohne Leuchten, in 2D und 3D gleich', async () => {
    const v3 = await pack.view3d!();
    for (const deco of DECOS)
      for (const marked of [false, true]) {
        const [x, y] = deco === 'pillarroof' ? [2, -6] : [3, 4]; // eine Säule der Rückwand, nicht ihre Mitte
        const c = cell(deco);
        const boxes = homeBoxes(world, c, x, y, marked)!;
        expect(boxes.length, deco).toBeGreaterThan(0);
        const out = boxes.filter(
          ([bx, by, z, wd, d]) => bx < x - 0.05 || by < y - 0.05 || bx + wd > x + 1.05 || by + d > y + 1.05 || z < 1,
        );
        expect(out, deco).toEqual([]);
        for (const b of boxes) {
          expect(
            [b[6], b[7]].filter((col) => !!col && red(col)),
            deco,
          ).toEqual([]);
          expect(b[9]?.halo, deco).toBeUndefined(); // nichts glüht offen
        }
        const at = { picked: marked ? { [key(x, y)]: 0 } : {} } as never;
        expect(pack.view?.decos[deco]?.(world as World, c, x, y, at), deco).toEqual(boxes);
        expect(v3.decos[deco]?.(world as World, c, x, y, at), deco).toEqual(boxes);
      }
  });

  it('Kürbis gepflückt nur Knospe, Krippe gefüllt mit Kürbissen, Schale gefüllt mit Wasser; Fleck unter Krippe, Schale, Quelle', () => {
    const [full, picked] = [homeBoxes(world, cell('pumpkin'), 0, 0)!, homeBoxes(world, cell('pumpkin'), 0, 0, true)!];
    expect(full.length).toBeGreaterThan(picked.length); // gepflückt fehlt der Kürbis
    expect(Math.max(...full.map((b) => b[2] + b[5]))).toBeGreaterThan(Math.max(...picked.map((b) => b[2] + b[5])));
    expect(homeBoxes(world, cell('basaltcrib'), 0, 0, true)!.length).toBeGreaterThan(
      homeBoxes(world, cell('basaltcrib'), 0, 0)!.length,
    );
    expect(homeBoxes(world, cell('stonebowl'), 0, 0, true)).not.toEqual(homeBoxes(world, cell('stonebowl'), 0, 0));
    expect(homeBoxes(world, cell('rock'), 0, 0)).toBeNull();
    for (const deco of ['basaltcrib', 'stonebowl', 'warmspring'] as const)
      expect(pack.view?.foot?.({} as World, cell(deco), 3, 4), deco).toEqual([3.5, 4.5, 1, 0.42, 0.32]);
    expect(pack.view?.foot?.({} as World, cell('warmstone'), 3, 4)).toBeNull();
  });

  it('Säulendach: Säulen an jedem Feld der Rückwand, die Mitte trägt das schräge Vordach (durchsichtig) über dem Unterstand', () => {
    const stem = homeBoxes(world, cell('pillarroof'), 0, -6)!;
    const wall = homeBoxes(world, cell('pillarroof'), 2, -6)!;
    expect(wall).toHaveLength(2);
    const roof = stem.filter((b) => b[8] === 'see');
    expect(roof).toHaveLength(4);
    expect(Math.min(...roof.map((b) => b[0]))).toBeLessThan(-3); // über die ganze Breite (x −3 … 3)
    expect(Math.max(...roof.map((b) => b[0] + b[3]))).toBeGreaterThan(4);
    expect(Math.max(...roof.map((b) => b[1] + b[4]))).toBeCloseTo(-2, 5); // bis zur vorderen Reihe (y −3)
    const tops = roof.map((b) => b[2]);
    expect(tops[0]).toBeCloseTo(1 + ROOF_H, 5);
    expect([...tops].sort((a, b) => b - a)).toEqual(tops); // schräg: nach vorn tiefer
  });

  it('Kachelofen-Bett: warme Steinbank statt Bettgestell (ohne Pfosten), Decke in Bernstein, nur in der Lava-Welt', async () => {
    const lava = { ...cell('bed'), biome: 'lava' as const };
    expect(pack.view?.bedFrame?.(lava)).toEqual(LAVA_BED);
    expect(pack.view?.bedFrame?.({ ...lava, biome: 'eis' })).toBeNull();
    const v3 = await pack.view3d!();
    expect(v3.bedFrame?.(lava)).toEqual(LAVA_BED);
    const [bench, wood] = [bedBoxes(3, 5, 1, LAVA_BED), bedBoxes(3, 5, 1, WOOD_BED)];
    expect(bench.length).toBeLessThan(wood.length); // ohne die vier Pfosten samt Knäufen
    expect(bench.filter((b) => b[7] === LAVA_BED[3] || b[6] === LAVA_BED[3])).toHaveLength(1); // Decke in Bernstein
    expect(wood.some((b) => b[6] === LAVA_BED[3])).toBe(false);
    expect(wood.some((b) => b[6] === GAME_COLORS.bed.blanket)).toBe(true);
    for (const [x, y, z, wd, d] of bench) {
      expect(x >= 3 && y >= 5 && x + wd <= 4 && y + d <= 6 && z >= 1).toBe(true);
    }
    // der Schläfer trägt dieselbe Decke, sein Kopf steckt nicht in der Kachelrückwand
    const sleeper = sleeperBoxes(3, 5, 1, { skin: '#f2c9a0', hair: '#6b4226' }, LAVA_BED[3]);
    expect(sleeper.at(-1)![6]).toBe(LAVA_BED[3]);
    const back = bench[0]!;
    expect(sleeper[0]![1]).toBeGreaterThanOrEqual(back[1] + back[4]);
    for (const c of [LAVA_BED[0], LAVA_BED[1], LAVA_BED[3]]) expect(red(c), c).toBe(false);
  });
});
