// Weg vom offenen Lavator zum Kachelofen-Bett (#96, Aufgabe 15, #111: „Der Weg vom Tor zum Bett ist extrem lang“), zu
// Fuß in der gebauten Welt gezählt: vom Tor durch den Gang des Kerns, über den Steg (gerade oder mit Ecke, wenn die Welt
// neben ihrem Gang liegt) bis neben das Bett. Gemessen über Seeds 1–900 (docs/games/lavawelt.md); geprüft im tiefen Lauf
// über 1–100 und die gemessenen Ausnahmen, sonst über die üblichen Seeds. Hier im Kern statt in worlds/lava/, damit der
// dritte Teil des tiefen Laufs nicht länger wird.
import { describe, expect, it } from 'vitest';
import type { GateId, Point } from '../../data/games/mitwachsen';
import { DIRS } from '../../lib/games/front';
import { canStep, kesselPlace, type World } from './mitwachsen-world';
import { DEEP, LAVA_PACK, seedChunks, seedRange, seedsFor, worldOf } from './test-worlds';

/**
 * Höchstens so viele Schritte vom offenen Tor ins Bett, wenn die Welt gerade hinter ihrem Gang liegt: gemessen über Seeds
 * 1–900 26 bis 48, im Median 34,5 (vor Aufgabe 15 53 bis 232); der Gang des Kerns allein ist 11 bis 27 Felder lang, ab
 * seinem Ende sind es mindestens 15 (Steg, sieben Schritte von der Mündung, Säulendach und Wiese im Weg)
 */
const STRAIGHT = 49;
/** ebenso, wenn sie neben ihrem Gang liegt (246 von 900 Seeds, gemessen 32 bis 78 außer in `FAR`) */
const ASIDE = 80;
/**
 * Seeds, in denen die Welt neben dem Gang weit draußen liegt (der Steg ist lang, nah am Gang ist kein Platz für sie):
 * je Seed gemessen plus eins. Offen in docs/todo.md (der Vater entscheidet, #111)
 */
const FAR: ReadonlyMap<number, number> = new Map([
  [302, 163],
  [651, 162],
  [872, 158],
  [491, 137],
  [105, 119],
  [615, 111],
  [304, 107],
  [760, 99],
  [36, 94],
  [597, 85],
  [826, 85],
  [153, 84],
  [56, 83],
  [588, 82],
]);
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
const side = (seed: number) => (kesselPlace(seed, LAVA_PACK) as { side?: number }).side ?? 0;

describe('Weg vom Lavator zum Kachelofen-Bett (Aufgabe 15)', () => {
  it('die üblichen Seeds haben beide Lagen: gerade hinter dem Gang und daneben', () => {
    for (const seed of ASIDE_SEEDS) expect(side(seed), `Seed ${seed}`).not.toBe(0);
    expect(side(1)).toBe(0);
    if (DEEP) for (const seed of FAR.keys()) expect(side(seed), `Seed ${seed}`).not.toBe(0);
  });

  it.each(seedChunks(SEEDS, 10))('Seeds $label: zu Fuß vom offenen Tor bis ans Bett', ({ seeds }) => {
    const bad: string[] = [];
    for (const seed of seeds) {
      const w = worldOf(seed, [LAVA_PACK]); // nur ihr Paket: Lage und Weg hängen nicht an den anderen
      const n = gateToBed(w);
      const max = FAR.get(seed) ?? (side(seed) ? ASIDE : STRAIGHT);
      if (n < 0 || n > max) bad.push(`Seed ${seed}: ${n} Schritte (höchstens ${max})`);
    }
    expect(bad).toEqual([]);
  });
});
