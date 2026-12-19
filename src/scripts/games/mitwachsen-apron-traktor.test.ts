// Hofplatz des Traktors vor dem Tor im Spechtbaum (#199 I1, `clearTraktorLane`): frei und eben, flache Zierde, Tor,
// Turm und Felsring bleiben. Wie mitwachsen-apron-sled.test.ts für den Platz des Schlittens vor dem Eistor
import { afterAll, describe, expect, it } from 'vitest';
import type { Point } from '../../data/games/mitwachsen';
import { TRAKTOR_LANE, clearTraktorLane, type Place } from './mitwachsen-apron';
import type { Cell } from './mitwachsen-cell';
import {
  LAVA_PACK,
  PACKS,
  SAMPLE_SEEDS,
  TRAKTOR_SEEDS,
  WALD_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  worldOf,
} from './test-worlds';

const GRASS: Cell = { h: 1, ground: 'grass', deco: null, region: 'lichtung', solid: false };
const DEPTH = 20;
/** Tor nach +y, quer +x */
const PLACE: Place = { id: 'wald', at: (u, t): Point => [u, t], depth: DEPTH };
const { rows: ROWS, wide: WIDE } = TRAKTOR_LANE;

afterAll(() => forgetWorlds());

describe('Hofplatz des Traktors vor dem Tor im Spechtbaum (#199 I1)', () => {
  it('clearTraktorLane: Teich, Busch, Hügel und Fels des Rands im Platz werden ebenes Gras; flache Zierde, Tor, Turm, anderes Land und alles daneben bleiben', () => {
    const map = new Map<string, Cell>();
    const put = (u: number, t: number, c: Partial<Cell>) => map.set(`${u},${t}`, { ...GRASS, ...c });
    for (let t = DEPTH - 12; t <= DEPTH; t++) for (let u = -10; u <= 10; u++) put(u, t, {});
    put(2, DEPTH - 3, { ground: 'water', h: 0 }); // Teich: weg
    put(-2, DEPTH - 2, { deco: 'bush', solid: true }); // Busch: weg
    put(3, DEPTH - 5, { deco: 'tree', solid: true, h: 1 }); // Baum: weg
    put(-3, DEPTH - 6, { h: 2 }); // Hügel: eben
    put(4, DEPTH - 8, { region: 'border', deco: 'rock', solid: true, h: 3 }); // Fels des Rands im Platz: weg
    put(1, DEPTH - 2, { deco: 'flower' }); // flache Zierde: bleibt
    put(-1, DEPTH - 4, { deco: 'fern' }); // flache Zierde: bleibt
    put(0, DEPTH - 7, { deco: 'mushroom' }); // flache Zierde: bleibt
    put(0, DEPTH - 1, { gate: 'wald' }); // Tor: bleibt
    put(-4, DEPTH - 1, { part: { id: 'wald' } }); // Turm: bleibt
    put(2, DEPTH - 6, { region: 'wald', ground: 'path' }); // anderes Land, kein Fels: bleibt
    put(-4, DEPTH - 3, { region: 'border', ground: 'water', h: 0 }); // Wasser des Rands, kein Fels: bleibt
    put(5, DEPTH - 2, { region: 'border', deco: 'rock', solid: true, h: 3 }); // Fels neben dem Platz: bleibt
    put(0, DEPTH - ROWS - 1, { deco: 'bush', solid: true }); // eine Reihe hinter dem Platz: bleibt
    put(-5, DEPTH - 4, { ground: 'water', h: 0 }); // Teich neben dem Platz: bleibt
    put(0, DEPTH, { deco: 'bush', solid: true }); // in der Torreihe: bleibt
    const before = new Map(map);
    clearTraktorLane(map, PLACE);
    const at = (u: number, t: number) => map.get(`${u},${t}`)!;
    for (const [u, t] of [
      [2, DEPTH - 3],
      [-2, DEPTH - 2],
      [3, DEPTH - 5],
      [-3, DEPTH - 6],
      [4, DEPTH - 8],
    ] as const)
      expect(at(u, t), `${u},${t}`).toEqual(GRASS);
    for (const [u, t] of [
      [1, DEPTH - 2],
      [-1, DEPTH - 4],
      [0, DEPTH - 7],
      [0, DEPTH - 1],
      [-4, DEPTH - 1],
      [2, DEPTH - 6],
      [-4, DEPTH - 3],
      [5, DEPTH - 2],
      [0, DEPTH - ROWS - 1],
      [-5, DEPTH - 4],
      [0, DEPTH],
    ] as const)
      expect(at(u, t), `${u},${t}`).toBe(before.get(`${u},${t}`));
    // ebenes Gras ohne Zierde bleibt dasselbe Feld (nicht neu gelegt)
    expect(at(0, DEPTH - 3)).toBe(before.get(`0,${DEPTH - 3}`));
    // nichts außerhalb des Platzes ändert sich
    const changed = [...map.keys()].filter((k) => map.get(k) !== before.get(k));
    expect(changed).toHaveLength(5);
    for (const k of changed) {
      const [u, t] = k.split(',').map(Number) as [number, number];
      expect(t, k).toBeGreaterThanOrEqual(DEPTH - ROWS);
      expect(t, k).toBeLessThan(DEPTH);
      expect(Math.abs(u), k).toBeLessThanOrEqual(WIDE);
    }
  });

  const SEEDS = [...SAMPLE_SEEDS, ...TRAKTOR_SEEDS];
  const look = (c: Cell) => JSON.stringify([c.h, c.ground, c.deco ?? null, c.region, !!c.solid]);

  it.each(SEEDS)(
    'Seed %i: die Lichtung um das Tor im Spechtbaum ist mit und ohne Paket der Wald-Welt dieselbe',
    (seed) => {
      const bare = worldOf(seed, [...PACKS, WOLKEN_PACK, LAVA_PACK]);
      const full = worldOf(seed, [...PACKS, WOLKEN_PACK, LAVA_PACK, WALD_PACK]);
      const g = full.gates.get('wald')!;
      const diff: string[] = [];
      for (let dy = -14; dy <= 14; dy++)
        for (let dx = -14; dx <= 14; dx++) {
          const [x, y] = [g.mid[0] + dx, g.mid[1] + dy];
          const [a, b] = [bare.cell(x, y), full.cell(x, y)];
          if (a.region !== 'lichtung' && b.region !== 'lichtung') continue;
          if (look(a) !== look(b)) diff.push(`${dx},${dy}`);
        }
      expect(diff).toEqual([]);
      forgetWorlds();
    },
  );

  it.each(SEEDS)(
    'Seed %i: der Felsring um den Hofplatz bleibt zu (kein begehbares Feld neben fremdem Land)',
    (seed) => {
      const w = worldOf(seed, [...PACKS, WOLKEN_PACK, LAVA_PACK, WALD_PACK]);
      const g = w.gates.get('wald')!;
      const [ox, oy] = g.out;
      expect(Math.abs(ox) + Math.abs(oy), 'Tor in einer der vier Richtungen').toBe(1);
      const walk = (c: Cell) => c.region === 'lichtung' && !c.solid && c.ground !== 'water' && !c.gate && !c.part;
      // begehbare Felder des Platzes und ihre acht Nachbarn
      const yard: Point[] = [];
      for (let r = 1; r <= ROWS; r++)
        for (let u = -WIDE; u <= WIDE; u++) yard.push([g.mid[0] - r * ox + u * -oy, g.mid[1] - r * oy + u * ox]);
      const around = yard
        .filter(([x, y]) => walk(w.cell(x, y)))
        .flatMap(([x, y]) => [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx): Point => [x + dx, y + dy])));
      const leaks: string[] = [];
      const ring = new Set<string>();
      for (const [x, y] of around) {
        const n = w.cell(x, y);
        const closed = n.region === 'lichtung' || n.region === 'border' || n.solid || n.gate || n.part;
        if (!closed) leaks.push(`${x},${y} (${n.region})`);
        if (n.region === 'border') ring.add(`${x},${y}`);
      }
      // der Platz reicht an den Felsring (gemessen 10 bis 15 Felder des Rands daneben): Die Prüfung sieht ihn wirklich
      expect(ring.size).toBeGreaterThan(0);
      expect(leaks).toEqual([]);
      forgetWorlds();
    },
  );
});
