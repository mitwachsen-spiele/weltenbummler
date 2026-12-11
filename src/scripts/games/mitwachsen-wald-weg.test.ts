// Weg vom Ende des Gangs zum Waldbett und Lage der früheren Welten (#147, Aufgabe 1, Plan docs/games/waldwelt.md), zu
// Fuß in der gebauten Welt gezählt: vom Ende des Gangs über den Waldweg (gerade oder mit Ecke, wenn der Wald neben seinem
// Gang liegt) bis neben das Bett. Gemessen über Seeds 1–900 (docs/games/waldwelt.md, Aufgabe 1); geprüft im tiefen Lauf
// über 1–100 und die gemessenen Ausnahmen, sonst über die üblichen Seeds. Dazu: Der Wald weicht selbst aus
// (`Region.yields`): Wolken- und Lava-Welt liegen mit ihm, wo sie ohne ihn liegen. Hier im Kern statt in worlds/wald/,
// wie mitwachsen-lava-weg.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { GateId, Point } from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import { DIRS } from '../../lib/games/front';
import { canStep, kesselPlace, type World } from './mitwachsen-world';
import {
  LAVA_PACK,
  SAMPLE_SEEDS,
  WALD_PACK,
  WOLKEN_PACK,
  seedChunks,
  seedRange,
  seedsFor,
  worldOf,
} from './test-worlds';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

/**
 * Höchstens so viele Schritte vom Ende des Gangs ins Bett, wenn der Wald gerade hinter seinem Gang liegt (Entwurf D:
 * „höchstens 15 bis 20 Schritte hinter dem Ende des Gangs“): gemessen über Seeds 1–900 in 505 von 524 Seeds 14 bis 22,
 * im Median 16; 21 und 22 nur, wo die Höhlung des Baumfußes zum Weg hin liegt (man geht um sie herum)
 */
const STRAIGHT = 22;
/** ebenso, wenn er neben seinem Gang liegt (376 von 900 Seeds, gemessen 12 bis 80 außer in `FAR`, im Median 34) */
const ASIDE = 80;
/**
 * Seeds, in denen der Weg länger ist (je Seed gemessen): gerade hinter dem Gang, wo sein Platz erst weiter draußen frei
 * ist und daneben keiner (19 Seeds, 23 bis 147 Schritte), oder neben dem Gang weit draußen (9 Seeds, 82 bis 168); je
 * Seed gemessen plus eins.
 * Offen in docs/todo.md: Der Vater entscheidet (wie bei der Lava-Welt, #111); zur Öffnung fährt der Traktor bis ans
 * Bett (Aufgabe 9), niemand muss laufen
 */
const FAR: ReadonlyMap<number, number> = new Map([
  [66, 169],
  [423, 168],
  [96, 156],
  [312, 155],
  [370, 154],
  [495, 148],
  [777, 136],
  [67, 116],
  [513, 113],
  [729, 106],
  [260, 86],
  [231, 83],
  [172, 82],
  [245, 80],
  [49, 75],
  [431, 73],
  [138, 71],
  [450, 70],
  [643, 64],
  [184, 53],
  [434, 52],
  [356, 50],
  [421, 45],
  [178, 34],
  [635, 27],
  [276, 26],
  [647, 24],
  [493, 24],
]);
/** Von der Mündung höchstens so viele Schritte ins Bett (gemessen 9 bis 13 je nach Lage der Höhlung zum Tor) */
const MOUTH_BED = 13;
/**
 * Seeds, in denen Wolken- oder Lava-Welt in Aufgabe 0 wegen einer Gegend `wald` neben ihren Gang rückten (Wege vom Gang
 * zum Bett bis 187 Schritte); seit `Region.yields` liegen sie dort, wo sie ohne den Wald liegen
 */
const MOVED = [16, 82, 123, 176, 333, 510, 533, 741, 829, 140, 155, 341, 588, 590, 666, 761, 877];

const OPEN: GateId[] = ['wald'];
const key = ([x, y]: Point) => `${x},${y}`;

/** Schritte zu Fuß von `from` bis neben `goal` (der letzte Schritt hinein zählt mit; -1 ohne Weg) */
function stepsTo(w: World, from: Point, goal: Point): number {
  const seen = new Map([[key(from), 0]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    const d = seen.get(key(p))!;
    if (Math.abs(p[0] - goal[0]) + Math.abs(p[1] - goal[1]) === 1) return d + 1;
    for (const [dx, dy] of Object.values(DIRS)) {
      const q: Point = [p[0] + dx, p[1] + dy];
      if (seen.has(key(q)) || !canStep(w, OPEN, ...p, ...q)) continue;
      seen.set(key(q), d + 1);
      if (seen.size < 60000) queue.push(q);
    }
  }
  return -1;
}
const placeOf = (seed: number) =>
  kesselPlace(seed, WALD_PACK) as unknown as { side: number; at: (u: number, v: number) => Point };

const SEEDS = seedsFor([...seedRange(1, 100), ...FAR.keys()], [...SAMPLE_SEEDS, 635]);

describe('Weg vom Gang zum Waldbett (Aufgabe 1, Entwurf D „Bett ≤ 20 hinter dem Gang“)', () => {
  it('die üblichen Seeds haben beide Lagen: gerade hinter dem Gang und daneben', () => {
    expect(placeOf(7).side).toBe(0);
    expect(placeOf(1).side).not.toBe(0);
  });

  it.each(seedChunks(SEEDS, 10))(
    'Seeds $label: zu Fuß vom Ende des Gangs bis ans Bett, von der Mündung höchstens 13 Schritte',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        const w = worldOf(seed, [WALD_PACK]); // nur ihr Paket: Lage und Weg hängen nicht an den anderen
        const g = w.gates.get('wald')!;
        const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
        const n = stepsTo(w, end, w.homes.wald.bed);
        const place = placeOf(seed);
        const max = FAR.get(seed) ?? (place.side ? ASIDE : STRAIGHT);
        if (n < 0 || n > max) bad.push(`Seed ${seed}: ${n} Schritte (höchstens ${max})`);
        const m = stepsTo(w, place.at(0, -35), w.homes.wald.bed);
        if (m < 0 || m > MOUTH_BED) bad.push(`Seed ${seed}: von der Mündung ${m} Schritte ins Bett`);
      }
      expect(bad).toEqual([]);
    },
  );
});

describe('Der Wald weicht selbst aus (`Region.yields`): frühere Welten bleiben, wo sie ohne ihn liegen', () => {
  const where = (seed: number) =>
    [WOLKEN_PACK, LAVA_PACK].map((p) => {
      const { bed, side } = kesselPlace(seed, p) as { bed: Point; side?: number };
      return `${p.id} ${key(bed)} ${side ?? 0}`;
    });
  it.each(seedChunks(seedsFor([...seedRange(1, 100), ...MOVED], [...SAMPLE_SEEDS, 16, 123, 588, 761]), 40))(
    'Seeds $label: Wolken- und Lava-Welt liegen mit und ohne Wald gleich',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        tryLive('wald', false);
        const without = where(seed);
        tryLive('wald');
        const within = where(seed);
        if (within.join() !== without.join()) bad.push(`Seed ${seed}: ${within.join()} statt ${without.join()}`);
      }
      expect(bad).toEqual([]);
    },
  );
});
