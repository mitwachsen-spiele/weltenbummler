// Ausschnitt der Karte und Heimweg darauf (#125 Aufgabe 2, Wege D): In der Lava-Welt zeigt die Karte die ganze Welt
// fest (samt Rand), sonst folgt sie der Figur; der Heimweg geht zu Fuß um Hindernisse herum, nicht in Luftlinie.
import { describe, expect, it } from 'vitest';
import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { Cell } from './mitwachsen-cell';
import { FRAME_PAD, WHOLE, homeWay, mapFrame } from './mitwachsen-map-frame';
import { MAP_RADIUS } from './mitwachsen-map';
import { kesselPlace } from './mitwachsen-world';
import { LAVA_PACK, worldOf } from './test-worlds';

/**
 * Eine kleine Welt: rechts von x = 0 die Gegend `lava` (x 1 … 20, y 0 … 30), darin ein See aus Lava (x 6 … 14, y 8 … 22)
 * mit einer Stufe; links die Lichtung
 */
function world() {
  const spots: Point[] = [];
  for (let y = 0; y <= 30; y++) for (let x = 1; x <= 20; x++) spots.push([x, y]);
  const lake = (x: number, y: number) => x >= 6 && x <= 14 && y >= 8 && y <= 22;
  return {
    realm: (x: number): RegionId => (x > 0 ? 'lava' : 'lichtung'),
    spotsOf: (r: RegionId) => (r === 'lava' ? spots : []),
    cell: (x: number, y: number): Cell => ({
      h: x === 3 && y === 2 ? 3 : 1, // eine Stufe zu hoch
      ground: lake(x, y) ? 'lava' : 'basalt',
      deco: null,
      region: 'lava',
      solid: x > 20 || y < 0 || y > 30,
    }),
  };
}

describe('Karte: ganze Welt und Heimweg (Lava-Welt)', () => {
  it('in der Lava-Welt ein fester Ausschnitt um die ganze Welt samt Rand, je Welt einmal gerechnet; sonst keiner', () => {
    expect([...WHOLE]).toEqual(['lava']);
    const w = world();
    const f = mapFrame(w, 5, 5)!;
    expect(f).toEqual({ cx: 10.5, cy: 15, r: 15 + FRAME_PAD });
    expect(mapFrame(w, 18, 29)).toBe(f); // überall in der Welt derselbe, nur einmal gerechnet
    expect(mapFrame(w, -3, 5)).toBeNull(); // auf der Lichtung folgt die Karte der Figur
    expect(f.r).toBeGreaterThan(MAP_RADIUS - 10); // eine ganze Welt passt, die Felder werden kleiner
    expect(mapFrame({ realm: () => 'lava', spotsOf: () => [] }, 0, 0)).toBeNull();
    // außerhalb des Ausschnitts (auf dem Damm vor der Welt): Die Karte folgt der Figur
    expect(mapFrame({ ...w, realm: () => 'lava' }, 10, 45)).toBeNull();
    expect(mapFrame({ ...w, realm: () => 'lava' }, 10, 15 + f.r - 1)).toEqual(f);
  });

  it.each([42, 287])(
    'Seed %i (die Lava-Welt neben ihrem Gang, langer Damm): Figur auf dem Damm liegt auf der Karte oder die Karte folgt ihr',
    (seed) => {
      expect((kesselPlace(seed, LAVA_PACK) as { side?: number }).side).not.toBe(0);
      const w = worldOf(seed, [LAVA_PACK]);
      const bed = w.homes.lava.bed;
      // jedes Feld der Lava-Welt, auf dem man steht, zu Fuß vom Bett aus (samt Damm und zweiter Hälfte des Gangs)
      const seen = new Map<string, number>([[`${bed[0]},${bed[1] + 1}`, 0]]);
      const queue: Point[] = [[bed[0], bed[1] + 1]];
      for (let i = 0; i < queue.length; i++) {
        const [x, y] = queue[i]!;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const q: Point = [x + dx, y + dy];
          const c = w.cell(...q);
          if (seen.has(`${q[0]},${q[1]}`) || w.realm(...q) !== 'lava' || c.solid || c.ground === 'lava') continue;
          if (c.gate || Math.abs(c.h - w.cell(x, y).h) > 1) continue;
          seen.set(`${q[0]},${q[1]}`, seen.get(`${x},${y}`)! + 1);
          queue.push(q);
        }
      }
      const far = queue.reduce((a, b) => (seen.get(`${b[0]},${b[1]}`)! > seen.get(`${a[0]},${a[1]}`)! ? b : a));
      expect(seen.get(`${far[0]},${far[1]}`)).toBeGreaterThan(20); // bis ans Ende des Gangs ist es weit
      let outside = 0;
      for (const p of queue) {
        const f = mapFrame(w, ...p);
        if (!f) {
          outside++;
          continue;
        }
        expect(Math.max(Math.abs(p[0] - f.cx), Math.abs(p[1] - f.cy)), `${p[0]},${p[1]}`).toBeLessThanOrEqual(f.r - 1);
      }
      expect(mapFrame(w, ...bed)).not.toBeNull(); // im Krater die ganze Welt
      expect(outside).toBeLessThan(queue.length / 4);
    },
  );

  it('Heimweg zu Fuß: um den See herum statt quer darüber, Schritt für Schritt, bis neben das Bett', () => {
    const w = world();
    const bed: Point = [10, 28];
    const way = homeWay(w, [10, 2], bed);
    expect(way.length).toBeGreaterThan(26 + 4); // die Luftlinie wären 26 Felder, quer über die Lava
    expect(way.every(([x, y]) => w.cell(x, y).ground !== 'lava')).toBe(true);
    const last = way.at(-1)!;
    expect(Math.abs(last[0] - bed[0]) + Math.abs(last[1] - bed[1])).toBe(1);
    [[10, 2] as Point, ...way].forEach((p, i, all) => {
      const q = all[i + 1];
      if (q) expect(Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])).toBe(1);
    });
    expect(way.some(([x, y]) => x === 3 && y === 2)).toBe(false); // nie eine Stufe zu hoch hinauf
    expect(homeWay(w, [10, 27], bed)).toEqual([]); // schon neben dem Bett
    expect(homeWay(w, [10, 2], [-5, 5])).toEqual([]); // in einer anderen Gegend: keiner
  });
});
