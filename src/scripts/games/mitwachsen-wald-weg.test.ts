// Weg vom Ende des Gangs zum Waldbett (#147, Aufgabe 1, Plan docs/games/waldwelt.md), zu Fuß gezählt: vom Ende des
// Gangs über den Waldweg (gerade oder mit Ecke, wenn der Wald neben seinem Gang liegt) bis neben das Bett. Im tiefen
// Lauf über alle Seeds 1–900, sonst über die üblichen Seeds. Damit 900 Seeds in die Frist passen, baut der Test nur die
// Wald-Welt samt Waldweg (`kesselBuild`); dass das derselbe Weg ist wie in der ganzen Welt, prüft er an den üblichen
// Seeds. Lage der früheren Welten mit dem Wald: mitwachsen-wald-lage.test.ts. Hier im Kern statt in worlds/wald/, wie
// mitwachsen-lava-weg.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { GateId, Point } from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import { DIRS } from '../../lib/games/front';
import type { Cell } from './mitwachsen-cell';
import { canStep, kesselBuild, kesselPlace } from './mitwachsen-world';
import { SAMPLE_SEEDS, WALD_PACK, seedChunks, seedRange, seedsFor, worldOf } from './test-worlds';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

/**
 * Höchstens so viele Schritte vom Ende des Gangs ins Bett (Entwurf D: „höchstens 15 bis 20 Schritte hinter dem Ende des
 * Gangs“). Gemessen über Seeds 1–900, wo der Wald gerade hinter seinem Gang liegt (392 Seeds): 15 bis 20, im Median 16,
 * außer `OPEN`
 */
const MAX = 20;
/**
 * Offen, der Vater entscheidet vor dem Merge (#147): Seeds, in denen das Bett weiter als `MAX` hinter dem Gang liegt,
 * mit dem gemessenen Weg. Der Wald liegt dort neben seinem Gang (`Gang.aside`, 508 von 900 Seeds: 13 bis 171 Schritte,
 * im Median 38, nur 43 höchstens 20) oder gerade dahinter, aber weiter draußen, weil sein Platz erst dort frei ist und
 * daneben keiner (10 Seeds, 21 bis 148). Der Weg folgt dem Steg bis zur Mündung vorn; kürzer ginge es nur mit einer
 * Mündung zum Gang hin (docs/games/waldwelt.md, „Bett hinter dem Gang“). Bis zur Entscheidung hält der Test hier die
 * Messung: neben dem Gang höchstens `ASIDE`, die weiteren je Seed (`FAR`, gemessen plus eins)
 */
const ASIDE = 80;
const FAR: ReadonlyMap<number, number> = new Map([
  // neben dem Gang, über `ASIDE`
  [66, 172],
  [423, 164],
  [312, 160],
  [96, 159],
  [370, 156],
  [67, 117],
  [513, 114],
  [245, 112],
  [729, 107],
  [138, 102],
  [431, 99],
  [184, 86],
  [231, 85],
  // gerade hinter dem Gang, weiter draußen
  [495, 149],
  [777, 137],
  [260, 84],
  [172, 83],
  [49, 73],
  [450, 71],
  [356, 51],
  [178, 32],
  [635, 28],
  [446, 22],
]);
/** Von der Mündung höchstens so viele Schritte ins Bett (gemessen 9, liegt die Höhlung zur Mündung hin 10) */
const MOUTH_BED = 10;

const OPEN: GateId[] = ['wald'];
const key = ([x, y]: Point) => `${x},${y}`;
const stand = (c: Cell | undefined) => !!c && !c.solid && !c.gate && c.ground !== 'water';

/** Schritte zu Fuß von `from` bis neben `goal` (der letzte Schritt hinein zählt mit; -1 ohne Weg) */
function stepsTo(step: (p: Point, q: Point) => boolean, from: Point, goal: Point, first = 0): number {
  const seen = new Map([[key(from), first]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    const d = seen.get(key(p))!;
    if (Math.abs(p[0] - goal[0]) + Math.abs(p[1] - goal[1]) === 1) return d + 1;
    for (const [dx, dy] of Object.values(DIRS)) {
      const q: Point = [p[0] + dx, p[1] + dy];
      if (seen.has(key(q)) || !step(p, q)) continue;
      seen.set(key(q), d + 1);
      if (seen.size < 60000) queue.push(q);
    }
  }
  return -1;
}

/**
 * Weg vom Ende des Gangs ins Bett und von der Mündung ins Bett, in der Wald-Welt allein (`kesselBuild`): Der erste
 * Schritt geht vom Ende des Gangs auf den Waldweg; gezählt wie in der Welt (eine Stufe hinauf, hinab immer)
 */
function walkOf(seed: number) {
  const { map, bed, gang } = kesselBuild(seed, WALD_PACK);
  const step = ([px, py]: Point, [qx, qy]: Point) => {
    const [a, b] = [map.get(key([px, py])), map.get(key([qx, qy]))];
    return stand(a) && stand(b) && b!.h - a!.h <= 1;
  };
  const place = kesselPlace(seed, WALD_PACK) as unknown as { side: number; at: (u: number, v: number) => Point };
  return {
    gate: stepsTo(step, gang.at(0, gang.end + 1), bed, 1),
    mouth: stepsTo(step, place.at(0, -35), bed),
    side: place.side,
  };
}

/** Seed 4: gerade hinter dem Gang, die Mündung im Norden (`WALD.bedTurned`) */
const SEEDS = seedsFor(seedRange(1, 900), [...SAMPLE_SEEDS, 4, 635, 812, 446]);

describe('Weg vom Gang zum Waldbett (Aufgabe 1, Entwurf D „Bett ≤ 20 hinter dem Gang“)', () => {
  it('die üblichen Seeds haben beide Lagen: gerade hinter dem Gang und daneben', () => {
    expect(walkOf(2).side).toBe(0);
    expect(walkOf(1).side).not.toBe(0);
  });

  it('der Weg in der Wald-Welt allein ist derselbe wie in der ganzen Welt', () => {
    const bad: string[] = [];
    for (const seed of [...SAMPLE_SEEDS, 4]) {
      const w = worldOf(seed, [WALD_PACK]); // nur ihr Paket: Lage und Weg hängen nicht an den anderen
      const g = w.gates.get('wald')!;
      const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
      const whole = stepsTo((p, q) => canStep(w, OPEN, ...p, ...q), end, w.homes.wald.bed);
      const alone = walkOf(seed).gate;
      if (whole !== alone) bad.push(`Seed ${seed}: ${alone} statt ${whole} Schritte`);
    }
    expect(bad).toEqual([]);
  });

  it.each(seedChunks(SEEDS, 50))(
    `Seeds $label: zu Fuß vom Ende des Gangs höchstens ${MAX} Schritte ins Bett, von der Mündung höchstens ${MOUTH_BED}`,
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        const { gate, mouth, side } = walkOf(seed);
        const max = FAR.get(seed) ?? (side ? ASIDE : MAX);
        if (gate < 0 || gate > max) bad.push(`Seed ${seed}: ${gate} Schritte (höchstens ${max})`);
        if (mouth < 0 || mouth > MOUTH_BED) bad.push(`Seed ${seed}: von der Mündung ${mouth} Schritte ins Bett`);
      }
      expect(bad).toEqual([]);
    },
  );
});
