// Wegweiser vor jeder Kammer (#234 P8; Issue: „Vor jeder Kammer zeigen sie, was darin wartet … in 2D und 3D gleich“):
// im Plan am Eingang jeder Kammer mit dem, was darin wartet; auf der Karte in jeder Lage der Wüste an der richtigen Wand;
// als Teile flach vor dem Fries, ohne Rot und Gold; über der Schulter und von oben dieselben Teile.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryInside, tryLive } from '../../../../data/games/mitwachsen-live';
import { InsideTop } from '../../mitwachsen-inside-2d';
import { FRIEZE, STEP, insideGrid, type LookGrid } from '../../mitwachsen-inside-look';
import { createWorld, type World } from '../../mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import { FINDS, PYRAMIDE_PLANS, WALK } from './mitwachsen-pyramide';
import { PYRAMIDE_LOOK } from './mitwachsen-pyramide-look';
import {
  SIGNS,
  SIGN_AT,
  SIGN_CH,
  SIGN_COLORS,
  SIGN_FLOOR,
  SIGN_PICTURES,
  planToMap,
  pyramideSigns,
  signFloorParts,
  signParts,
  signSpots,
} from './mitwachsen-pyramide-wegweiser';

const planOf = (id: string) => PYRAMIDE_PLANS.find((p) => p.id === id)!;
const chAt = (id: string, c: number, r: number) => planOf(id).rows[r]?.[c] ?? '#';

/** Rot und Gold wie in den anderen Farbtests der Pyramide */
const red = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return n >> 16 > 180 && ((n >> 8) & 255) < 90;
};
const gold = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return n >> 16 > 200 && ((n >> 8) & 255) > 150 && (n & 255) < 90;
};

describe('Pyramide: Wegweiser vor jeder Kammer (P8)', () => {
  beforeAll(() => {
    tryLive('sand');
    tryInside('pyramide');
  });
  afterAll(() => {
    tryLive('sand', false);
    tryInside('pyramide', false);
  });

  it('im Plan: auf Boden vor einer Wand, gleich am Eingang der Kammer mit dem, was darin wartet; jeder Fund hat einen', () => {
    for (const s of SIGNS) {
      const name = `${s.floor} ${s.at.join(',')} ${s.what}`;
      expect(WALK.has(chAt(s.floor, ...s.at)), name).toBe(true);
      expect(chAt(s.floor, ...s.wall), name).toBe('#');
      expect(Math.abs(s.at[0] - s.wall[0]) + Math.abs(s.at[1] - s.wall[1]), name).toBe(1);
      // das Gezeigte liegt nah: Funde und Bett gleich hinter dem Eingang, der Sarkophag oben am Ende des Wegs
      const ch = SIGN_CH[s.what];
      const rows = planOf(s.floor).rows;
      const near = Math.min(
        ...rows.flatMap((row, r) =>
          [...row].map((x, c) => (x === ch ? Math.max(Math.abs(c - s.at[0]), Math.abs(r - s.at[1])) : Infinity)),
        ),
      );
      expect(near, name).toBeLessThanOrEqual(s.what === 'sarkophag' ? 12 : 5);
    }
    // jeder Fund am Ende einer Sackgasse hat seinen Wegweiser (Bett und Sarkophag auch)
    for (const f of PYRAMIDE_PLANS)
      for (const [r, row] of f.rows.entries())
        for (const [c, ch] of [...row].entries()) {
          if (!(ch in FINDS) || f.rows[r + 1]?.[c] === ch || row[c - 1] === ch) continue; // je Fund das erste Feld
          const what = (Object.keys(SIGN_CH) as (keyof typeof SIGN_CH)[]).find((k) => SIGN_CH[k] === ch);
          expect(
            SIGNS.some(
              (s) => s.floor === f.id && s.what === what && Math.max(Math.abs(s.at[0] - c), Math.abs(s.at[1] - r)) <= 5,
            ),
            `${f.id} ${c},${r} ${ch}`,
          ).toBe(true);
        }
    expect(new Set(SIGNS.map((s) => s.what))).toEqual(new Set(Object.keys(SIGN_CH)));
  });

  for (const seed of [1, 2, 28, 140]) {
    it(`Seed ${seed}: vom Plan auf die Karte stimmt (Wände, Boden, Treppen), jeder Wegweiser an seiner Wand`, () => {
      const world: World = createWorld(seed, [SAND_PACK, PYRAMIDE_PACK]);
      const way = world.insides!.get('pyramide')!;
      const map = planToMap(way)!;
      expect(map).not.toBeNull();
      const grid: LookGrid = insideGrid(world, way);
      for (const f of PYRAMIDE_PLANS)
        for (const [r, row] of f.rows.entries())
          for (const [c, ch] of [...row].entries()) {
            const [x, y] = map(f.id, c, r);
            expect(world.realm(x, y), `${f.id} ${c},${r}`).toBe('pyramide');
            if (WALK.has(ch) && ch !== 'B') expect(grid.cell(x, y).wall, `${f.id} ${c},${r}`).toBe(false);
            if (ch === '#') expect(grid.cell(x, y).wall, `${f.id} ${c},${r}`).toBe(true);
            if (ch === 'S' || ch === 'G') expect(way.stairs.has(`${x},${y}`)).toBe(true);
          }
      const spots = signSpots(world);
      expect(spots).toHaveLength(SIGNS.length);
      for (const s of spots) {
        expect(grid.cell(s.x, s.y).wall).toBe(false);
        expect(grid.cell(s.x, s.y).ramp ?? null).toBeNull(); // die Platte im Boden liegt überall flach
        expect(grid.cell(s.x + STEP[s.to][0], s.y + STEP[s.to][1]).wall).toBe(true);
      }
    });
  }

  it('ohne gebaute Pyramide keine Wegweiser', () => {
    expect(signSpots(createWorld(1, [SAND_PACK]))).toEqual([]);
    expect(planToMap({ inner: [], landing: [] })).toBeNull();
  });

  it('Teile: im Feld, flach vor dem Fries an der Wand, quer wie man davor steht; kein Rot, kein Gold', () => {
    const colors = [...Object.values(SIGN_COLORS), ...Object.values(SIGN_PICTURES).flatMap((p) => p.map((s) => s[4]))];
    expect(colors.filter(red)).toEqual([]);
    expect(colors.filter(gold)).toEqual([]);
    for (const to of ['n', 'e', 's', 'w'] as const)
      for (const what of Object.keys(SIGN_PICTURES) as (keyof typeof SIGN_PICTURES)[]) {
        const parts = signParts(10, 20, 1, to, what);
        expect(parts.length).toBeGreaterThan(3);
        for (const [x, y, z, w, d, h] of parts) {
          expect(x).toBeGreaterThanOrEqual(10);
          expect(x + w).toBeLessThanOrEqual(11 + 1e-9);
          expect(y).toBeGreaterThanOrEqual(20);
          expect(y + d).toBeLessThanOrEqual(21 + 1e-9);
          // flach an der Wand, vor dem Fries (0,03), höchstens so weit wie die Schicht des Bilds
          const depth = to === 'n' || to === 's' ? d : w;
          expect(depth).toBeGreaterThan(0.03);
          expect(depth).toBeLessThanOrEqual(SIGN_AT.ink + 1e-9);
          // um den Fries herum, unter den Laternen
          expect(z).toBeGreaterThanOrEqual(1 + FRIEZE.z - 0.1);
          expect(z + h).toBeLessThan(1 + 1.15);
        }
      }
    // links bleibt links: der Kopf der Mumie zeigt nach oben, das Kissen des Betts liegt links, wie man davor steht
    const pillow = (to: 'n' | 's' | 'e' | 'w') => signParts(0, 0, 0, to, 'bett')[5]!;
    expect(pillow('n')[0]).toBeLessThan(0.5); // nach Norden geschaut: links ist Westen
    expect(pillow('s')[0]).toBeGreaterThan(0.5); // nach Süden: links ist Osten
    expect(pillow('e')[1]).toBeLessThan(0.5); // nach Osten: links ist Norden
    expect(pillow('w')[1]).toBeGreaterThan(0.5); // nach Westen: links ist Süden
  });

  it('Platte im Boden: flach im Feld, Norden oben (wie die Karte); kein kleines Ding darauf', () => {
    for (const what of Object.keys(SIGN_PICTURES) as (keyof typeof SIGN_PICTURES)[]) {
      const parts = signFloorParts(10, 20, 1, what);
      for (const [x, y, z, w, d, h] of parts) {
        expect(x).toBeGreaterThanOrEqual(10 + SIGN_FLOOR.margin - 1e-9);
        expect(x + w).toBeLessThanOrEqual(11 - SIGN_FLOOR.margin + 1e-9);
        expect(y).toBeGreaterThanOrEqual(20 + SIGN_FLOOR.margin - 1e-9);
        expect(y + d).toBeLessThanOrEqual(21 - SIGN_FLOOR.margin + 1e-9);
        expect(z).toBe(1);
        expect(h).toBeLessThanOrEqual(SIGN_FLOOR.ink);
      }
    }
    // die Augen der Mumie liegen nördlich (kleineres y) ihrer Füße
    const mumie = signFloorParts(0, 0, 0, 'mumie');
    const eyes = mumie.at(-1)!;
    const body = mumie[2]!;
    expect(eyes[1]).toBeLessThan(body[1] + body[4] / 2);
    const world = createWorld(1, [SAND_PACK, PYRAMIDE_PACK]);
    const grid = insideGrid(world, world.insides!.get('pyramide')!);
    const signed = new Set(signSpots(world).map((s) => `${s.x},${s.y}`));
    const things = PYRAMIDE_LOOK.things!(world, grid);
    // auf einem Feld mit Wegweiser liegt nichts außer ihm (und dem Bett, das in der Halle nicht dort steht)
    for (const k of signed) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      const own = new Set(
        pyramideSigns(world, grid).filter(
          (p) => Math.floor(p[0] + p[3] / 2) === x && Math.floor(p[1] + p[4] / 2) === y,
        ),
      );
      const other = things.filter(
        (p) =>
          Math.floor(p[0] + p[3] / 2) === x &&
          Math.floor(p[1] + p[4] / 2) === y &&
          ![...own].some((o) => o === p || JSON.stringify(o) === JSON.stringify(p)),
      );
      expect(other, k).toEqual([]);
    }
  });

  it('über der Schulter und von oben dieselben Teile (Dinge des Pakets)', () => {
    const world = createWorld(1, [SAND_PACK, PYRAMIDE_PACK]);
    const grid = insideGrid(world, world.insides!.get('pyramide')!);
    const signs = pyramideSigns(world, grid);
    expect(signs.length).toBeGreaterThan(SIGNS.length * 5);
    const things = PYRAMIDE_LOOK.things!(world, grid);
    for (const p of signs) expect(things).toContainEqual(p);
    const top = new InsideTop(PYRAMIDE_LOOK);
    for (const s of signSpots(world)) {
      const boxes = top.cell(world, s.x, s.y);
      for (const p of signParts(s.x, s.y, grid.cell(s.x, s.y).h, s.to, s.what))
        expect(boxes).toContainEqual([p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[6], undefined, undefined, undefined]);
    }
  });
});
