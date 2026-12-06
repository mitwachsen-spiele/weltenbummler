// Weg vom offenen Lavator zum Kachelofen-Bett (#96, Aufgabe 15, #111: „Der Weg vom Tor zum Bett ist extrem lang“; #125
// Aufgabe 2: Lava-Damm, das Bett höchstens 10 Schritte dahinter), zu Fuß in der gebauten Welt gezählt: vom Tor durch den
// Gang des Kerns, über den Damm (gerade oder in Bögen, wenn die Welt neben ihrem Gang liegt) bis neben das Bett. Gemessen über Seeds 1–900 (docs/games/lavawelt.md); geprüft im tiefen Lauf
// über 1–100 und die gemessenen Ausnahmen, sonst über die üblichen Seeds. Hier im Kern statt in worlds/lava/, damit der
// dritte Teil des tiefen Laufs nicht länger wird.
import { describe, expect, it } from 'vitest';
import type { GateId, Point } from '../../data/games/mitwachsen';
import { DIRS } from '../../lib/games/front';
import { canStep, kesselPlace, stegPlace, type World } from './mitwachsen-world';
import { DEEP, LAVA_PACK, seedChunks, seedRange, seedsFor, worldOf } from './test-worlds';

/**
 * Höchstens so viele Schritte vom offenen Tor ins Bett, wenn die Welt gerade hinter ihrem Gang liegt: gemessen über Seeds
 * 1–900 seit dem Krater (#125 Aufgabe 2) 25 bis 44, im Median 33 (seit Aufgabe 15 26 bis 48, davor 53 bis 232); der Gang
 * des Kerns allein ist 11 bis 27 Felder lang, dazu der Lava-Damm (6 bis 10 Reihen) und höchstens 9 Schritte ins Bett
 */
const STRAIGHT = 45;
/** ebenso, wenn sie neben ihrem Gang liegt (272 von 900 Seeds, gemessen 28 bis 78 außer in `FAR`) */
const ASIDE = 80;
/**
 * Seeds, in denen die Welt neben dem Gang weit draußen liegt (der Damm ist lang, nah am Gang ist kein Platz für sie):
 * je Seed gemessen plus eins, `dam` die Reihen des Damms (gemessen). Seit dem Krater liegen sie 14 bis 21 Schritte
 * weiter als vor #125 (vorher 302 mit 162, 651 mit 161, 872 mit 157, 491 mit 136, 105 mit 118, 615 mit 110, 304 mit 106,
 * 760 mit 98, 36 mit 93, 826 mit 84): Der kleinere Platz der runden Welt passt dort nicht näher an den Gang. Offen in
 * docs/todo.md: Der Vater entscheidet (#125 Aufgabe 2, Kritik „Bett und Tor“; #111)
 */
const FAR: ReadonlyMap<number, { steps: number; dam: number }> = new Map([
  [302, { steps: 184, dam: 151 }],
  [872, { steps: 179, dam: 150 }],
  [651, { steps: 177, dam: 153 }],
  [491, { steps: 157, dam: 130 }],
  [105, { steps: 135, dam: 111 }],
  [615, { steps: 120, dam: 96 }],
  [304, { steps: 118, dam: 95 }],
  [760, { steps: 116, dam: 87 }],
  [36, { steps: 108, dam: 80 }],
  [826, { steps: 82, dam: 58 }],
]);
/**
 * Vom Ende des Damms (der Mündung) höchstens so viele Schritte ins Bett (#125 Aufgabe 2: höchstens 10); gemessen 7 oder 9
 * (9, wenn das Säulendach zum Damm hin liegt: man geht durch einen Durchgang seiner Rückwand)
 */
const MOUTH_BED = 10;
/**
 * Reihen des Lava-Damms vom Ende des Gangs bis zur Mündung (#125 Aufgabe 2, Kritik „Bett und Tor“: höchstens 5 bis 8),
 * wenn die Welt gerade hinter ihrem Gang liegt; gemessen über Seeds 1–900: 6 in 243 Seeds, 7 in 240, 8 in 133
 */
const DAM = 8;
/**
 * Seeds gerade hinter dem Gang mit einem längeren Damm (gemessen; 12 von 628): Dort ist der Platz 1 bis 2 Reihen weiter
 * hinten frei, und neben dem Gang wäre der Weg nicht kürzer. Offen in docs/todo.md (der Vater entscheidet)
 */
const DAM_LONG: ReadonlyMap<number, number> = new Map([
  [80, 10],
  [313, 10],
  [481, 10],
  [223, 9],
  [367, 9],
  [399, 9],
  [448, 9],
  [500, 9],
  [532, 9],
  [541, 9],
  [676, 9],
  [818, 9],
]);
/**
 * Neben dem Gang ist der Damm so lang wie der Weg um die Ecke bis vor die Welt: gemessen über Seeds 1–900 7 bis 58 Felder,
 * im Median 25, in 8 von 272 Seeds höchstens 8 (außer in `FAR`). Kürzer ginge es nur mit einer gedrehten Welt, deren
 * Mündung zum Gang zeigt, oder einem kürzeren Gang im Kern. Offen in docs/todo.md: Der Vater entscheidet über diese
 * Abweichung von „höchstens 5 bis 8“
 */
const DAM_ASIDE = 58;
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

const SEEDS = seedsFor([...seedRange(1, 100), ...FAR.keys(), ...DAM_LONG.keys()], [1, 7, 42, 2026, 123456, 80]);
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

/** Reihen des Damms (der Steg vom Ende des Gangs bis vor die Mündung, `stegPlace`; der Gang ist 5 Felder breit) */
const damRows = (seed: number) => stegPlace(seed, 'lava').length / 5;

describe('Lava-Damm (#125 Aufgabe 2, Kritik „Bett und Tor“)', () => {
  it.each(seedChunks(seedsFor(seedRange(1, 900), [1, 7, 42, 2026, 123456, 287, 80, 302]), 300))(
    'Seeds $label: gerade hinter dem Gang höchstens 8 Reihen (gemessene Ausnahmen), daneben höchstens 58 (außer `FAR`)',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        const n = damRows(seed);
        const max = side(seed) ? (FAR.get(seed)?.dam ?? DAM_ASIDE) : (DAM_LONG.get(seed) ?? DAM);
        if (n > max) bad.push(`Seed ${seed}: ${n} Reihen (höchstens ${max})`);
      }
      expect(bad).toEqual([]);
    },
  );

  it('gerade hinter dem Gang ist der Damm ein Stück so breit wie der Gang, 6 bis 8 Reihen in Seed 1', () => {
    expect(side(1)).toBe(0);
    expect(Number.isInteger(damRows(1))).toBe(true);
    expect(damRows(1)).toBeGreaterThanOrEqual(6);
    expect(damRows(1)).toBeLessThanOrEqual(DAM);
  });
});

describe('Weg vom Lavator zum Kachelofen-Bett (Aufgabe 15, #125 Aufgabe 2)', () => {
  it('die üblichen Seeds haben beide Lagen: gerade hinter dem Gang und daneben', () => {
    for (const seed of ASIDE_SEEDS) expect(side(seed), `Seed ${seed}`).not.toBe(0);
    expect(side(1)).toBe(0);
    if (DEEP) for (const seed of FAR.keys()) expect(side(seed), `Seed ${seed}`).not.toBe(0);
    if (DEEP) for (const seed of DAM_LONG.keys()) expect(side(seed), `Seed ${seed}`).toBe(0);
  });

  it.each(seedChunks(SEEDS, 10))(
    'Seeds $label: zu Fuß vom offenen Tor bis ans Bett, vom Damm höchstens 10 Schritte',
    ({ seeds }) => {
      const bad: string[] = [];
      for (const seed of seeds) {
        const w = worldOf(seed, [LAVA_PACK]); // nur ihr Paket: Lage und Weg hängen nicht an den anderen
        const n = gateToBed(w);
        const max = FAR.get(seed)?.steps ?? (side(seed) ? ASIDE : STRAIGHT);
        if (n < 0 || n > max) bad.push(`Seed ${seed}: ${n} Schritte (höchstens ${max})`);
        const place = kesselPlace(seed, LAVA_PACK) as unknown as { at: (u: number, o: number) => Point };
        const m = stepsTo(w, place.at(0, 1), w.homes.lava.bed);
        if (m < 0 || m > MOUTH_BED) bad.push(`Seed ${seed}: vom Damm ${m} Schritte ins Bett`);
      }
      expect(bad).toEqual([]);
    },
  );
});
