// Weg vom offenen Lavator zum Kachelofen-Bett (#96, Aufgabe 15, #111: „Der Weg vom Tor zum Bett ist extrem lang“; #125
// Aufgabe 2: Lava-Damm, das Bett höchstens 10 Schritte dahinter), zu Fuß in der gebauten Welt gezählt: vom Tor durch den
// Gang des Kerns, über den Damm (gerade oder in Bögen, wenn die Welt neben ihrem Gang liegt) bis neben das Bett. Gemessen über Seeds 1–900 (docs/games/lavawelt.md); geprüft im tiefen Lauf
// über 1–100 und die gemessenen Ausnahmen, sonst über die üblichen Seeds. Hier im Kern statt in worlds/lava/, damit der
// dritte Teil des tiefen Laufs nicht länger wird.
import { describe, expect, it } from 'vitest';
import type { GateId, Point } from '../../data/games/mitwachsen';
import { DIRS } from '../../lib/games/front';
import { canStep, kesselPlace, type World } from './mitwachsen-world';
import { DEEP, LAVA_PACK, seedChunks, seedRange, seedsFor, worldOf } from './test-worlds';

/**
 * Höchstens so viele Schritte vom offenen Tor ins Bett, wenn die Welt gerade hinter ihrem Gang liegt: gemessen über Seeds
 * 1–900 seit dem Krater (#125 Aufgabe 2) 25 bis 43, im Median 33 (seit Aufgabe 15 26 bis 48, davor 53 bis 232); der Gang
 * des Kerns allein ist 11 bis 27 Felder lang, dazu der Lava-Damm (6 bis 10 Reihen) und höchstens 9 Schritte ins Bett
 */
const STRAIGHT = 44;
/** ebenso, wenn sie neben ihrem Gang liegt (259 von 900 Seeds, gemessen 29 bis 80 außer in `FAR`) */
const ASIDE = 80;
/**
 * Seeds, in denen die Welt neben dem Gang weit draußen liegt (der Damm ist lang, nah am Gang ist kein Platz für sie):
 * je Seed gemessen plus eins. Seit dem Krater liegen sie 10 bis 15 Schritte weiter (die runde Welt ist vorn breiter als
 * die schmale, lange und rückt darum weiter hinaus). Offen in docs/todo.md (der Vater entscheidet, #111)
 */
const FAR: ReadonlyMap<number, number> = new Map([
  [302, 178],
  [651, 173],
  [872, 173],
  [491, 150],
  [105, 130],
  [615, 118],
  [304, 116],
  [760, 111],
  [36, 104],
  [826, 83],
]);
/**
 * Vom Ende des Damms (der Mündung) höchstens so viele Schritte ins Bett (#125 Aufgabe 2: höchstens 10); gemessen 7 oder 9
 * (9, wenn das Säulendach zum Damm hin liegt: man geht durch einen Durchgang seiner Rückwand)
 */
const MOUTH_BED = 10;
/** Seeds mit der Welt neben dem Gang in den üblichen Seeds (`SAMPLE_SEEDS` und `REGRESSION_SEEDS`) */
const ASIDE_SEEDS = [42, 287];

const OPEN: GateId[] = ['lava'];
const key = ([x, y]: Point) => `${x},${y}`;

/** Schritte zu Fuß vom Tor ins Bett (der letzte Schritt von einem Nachbarfeld hinein zählt mit; -1 ohne Weg) */
function gateToBed(w: World): number {
  const g = w.gates.get('lava')!;
  const bed = w.homes.lava.bed;
  const seen = new Map([[key(g.mid), 0]]);
  const queue: Point[] = [g.mid];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    const d = seen.get(key(p))!;
    if (Math.abs(p[0] - bed[0]) + Math.abs(p[1] - bed[1]) === 1) return d + 1;
    for (const [dx, dy] of Object.values(DIRS)) {
      const q: Point = [p[0] + dx, p[1] + dy];
      if (seen.has(key(q)) || !canStep(w, OPEN, ...p, ...q)) continue;
      seen.set(key(q), d + 1);
      if (seen.size < 60000) queue.push(q);
    }
  }
  return -1;
}

const SEEDS = seedsFor([...seedRange(1, 100), ...FAR.keys()], [1, 7, 42, 2026, 123456]);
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
      queue.push(q);
    }
  }
  return -1;
}
const side = (seed: number) => (kesselPlace(seed, LAVA_PACK) as { side?: number }).side ?? 0;

describe('Weg vom Lavator zum Kachelofen-Bett (Aufgabe 15, #125 Aufgabe 2)', () => {
  it('die üblichen Seeds haben beide Lagen: gerade hinter dem Gang und daneben', () => {
    for (const seed of ASIDE_SEEDS) expect(side(seed), `Seed ${seed}`).not.toBe(0);
    expect(side(1)).toBe(0);
    if (DEEP) for (const seed of FAR.keys()) expect(side(seed), `Seed ${seed}`).not.toBe(0);
  });

  it.each(seedChunks(SEEDS, 10))(
    'Seeds $label: zu Fuß vom offenen Tor bis ans Bett, vom Damm höchstens 10 Schritte',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        const w = worldOf(seed, [LAVA_PACK]); // nur ihr Paket: Lage und Weg hängen nicht an den anderen
        const n = gateToBed(w);
        const max = FAR.get(seed) ?? (side(seed) ? ASIDE : STRAIGHT);
        if (n < 0 || n > max) bad.push(`Seed ${seed}: ${n} Schritte (höchstens ${max})`);
        const place = kesselPlace(seed, LAVA_PACK) as unknown as { at: (u: number, o: number) => Point };
        const m = stepsTo(w, place.at(0, 1), w.homes.lava.bed);
        if (m < 0 || m > MOUTH_BED) bad.push(`Seed ${seed}: vom Damm ${m} Schritte ins Bett`);
      }
      expect(bad).toEqual([]);
    },
  );
});
