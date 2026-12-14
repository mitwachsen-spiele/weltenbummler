// Neben der Runde der Schneeraupe weichen Tannen samt ihren Schneewehen (#188 F1, `clearBeside`): Dort holt ihr Bogen aus
import { describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import { EIS_PACK, SAMPLE_SEEDS, worldOf } from '../../test-worlds';
import { key } from './mitwachsen-flood';
import { BAND, clearBeside, loopOf } from './mitwachsen-loop';

const SNOW: Cell = { h: 1, ground: 'snow', deco: null, region: 'eis', solid: false };
const PINE: Cell = { ...SNOW, deco: 'tree', solid: true, tree: 'snowpine' };
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

describe('Neben der Runde der Schneeraupe (#188 F1)', () => {
  it('clearBeside: Tannen bis BAND Felder weit weichen samt Wehen im Lee; fern, verboten oder steil bleiben sie, Eis und Kristall auch', () => {
    const map = new Map<string, Cell>();
    for (let y = 0; y < 12; y++) for (let x = 0; x < 20; x++) map.set(key(x, y), SNOW);
    const put = (x: number, y: number, c: Partial<Cell>) => map.set(key(x, y), { ...map.get(key(x, y))!, ...c });
    const path: Point[] = Array.from({ length: 14 }, (_, i) => [2 + i, 5]);
    put(5, 4, PINE); // ein Feld daneben: weicht
    put(6, 4, { deco: 'snowdrift' }); // Wehen im Lee: weichen mit
    put(7, 4, { deco: 'snowdrift' });
    put(8, 7, PINE); // zwei Felder daneben: weicht
    put(9, 8, PINE); // drei Felder daneben: bleibt
    put(11, 3, PINE); // zwei daneben, aber dahinter zwei Stufen höher: bliebe sonst eine Stufe über eins, bleibt
    put(11, 2, { h: 3 });
    put(13, 6, PINE); // daneben, aber dort darf nichts weichen (`may`)
    put(3, 6, { ground: 'ice', h: 2 }); // Eisblock: bleibt
    put(7, 6, { deco: 'crystal', solid: true }); // Kristall: bleibt
    put(4, 3, { deco: 'snowheap', solid: true }); // Schneehaufen: bleibt
    const before = new Map(map);
    clearBeside(path, map, (k) => k !== key(13, 6));
    const at = (x: number, y: number) => map.get(key(x, y))!;
    for (const [x, y] of [
      [5, 4],
      [8, 7],
    ] as const) {
      expect(at(x, y).tree, `${x},${y}`).toBeUndefined();
      expect(at(x, y).solid).toBe(false);
      expect(at(x, y).deco).toBeNull();
      expect(at(x, y).h).toBe(1);
    }
    expect(at(6, 4).deco).toBeNull();
    expect(at(7, 4).deco).toBeNull();
    for (const [x, y] of [
      [9, 8],
      [11, 3],
      [13, 6],
      [3, 6],
      [7, 6],
      [4, 3],
      [11, 2],
    ] as const)
      expect(at(x, y), `${x},${y}`).toBe(before.get(key(x, y)));
    // sonst ändert sich nichts
    const changed = [...map.keys()].filter((k) => map.get(k) !== before.get(k)).sort();
    expect(changed).toEqual([key(5, 4), key(6, 4), key(7, 4), key(8, 7)].sort());
  });

  it.each(SAMPLE_SEEDS)(
    'Seed %i: keine Tanne bis BAND Felder neben der Runde, außer wo sonst eine Stufe über eins frei läge; keine solche Stufe',
    (seed) => {
      const w = worldOf(seed, [EIS_PACK]);
      const loop = loopOf(w);
      if (!loop.length) return;
      const on = new Set(loop.map((p) => key(...p)));
      const near = new Set<string>();
      for (const [x, y] of loop)
        for (let dy = -BAND; dy <= BAND; dy++) for (let dx = -BAND; dx <= BAND; dx++) near.add(key(x + dx, y + dy));
      const left: string[] = [];
      let steps = 0;
      for (const k of near) {
        if (on.has(k)) continue;
        const [x, y] = k.split(',').map(Number) as [number, number];
        const c = w.cell(x, y);
        const steep = (p: Cell) =>
          SIDES.some(([dx, dy]) => {
            const n = w.cell(x + dx, y + dy);
            return !n.solid && n.ground !== 'water' && Math.abs(n.h - p.h) > 1;
          });
        if (c.tree === 'snowpine' && c.region === 'eis' && !steep(c)) left.push(k);
        if (!c.solid && c.ground === 'snow' && c.region === 'eis' && steep(c)) steps++;
      }
      expect(left, `Seed ${seed}`).toEqual([]);
      // und kein freies Schneefeld dort hat eine Stufe über eins zu einem Nachbarn (gemessen: keines)
      expect(steps, `Seed ${seed}`).toBe(0);
    },
  );
});
