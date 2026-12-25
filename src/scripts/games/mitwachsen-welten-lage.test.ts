// Lage der Welten hinter den Toren ohne Überlappung (#96, Aufgabe 15, Nachtrag aus dem Review): Seit zwei Welten neben
// ihren Gang rücken dürfen (Wolkenwelt und Lava-Welt, `Region.aside`), muss die spätere das Land der früheren dort meiden,
// wo diese wirklich liegt (`roomOf` mit `moved` in mitwachsen-world.ts); vorher lagen sie in Seed 61 (135 gemeinsame
// Felder) und 295 (349) übereinander. Geprüft ohne die Welten zu bauen (`kesselPlace`, `stegPlace`, schnell): Keine
// zwei Welten teilen ein Feld, auch nicht mit ihren Stegen. Seit #147 Aufgabe 1 mit der Wald-Welt (mit ihrem Schalter;
// sie rückt selbst und weicht den früheren aus, `Region.yields`). Hier im Kern statt in worlds/, damit der dritte Teil
// des tiefen Laufs nicht länger wird.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import { kesselPlace, stegPlace } from './mitwachsen-world';
import {
  EIS_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  seedChunks,
  seedRange,
  seedsFor,
} from './test-worlds';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

/** Seeds, in denen Wolken- und Lava-Welt vor dem Nachtrag übereinander lagen (beide gerückt) */
const CLASHED = [61, 295];
/**
 * Seeds, in denen heute beide Welten neben ihren Gang rücken (seit dem Krater der Lava-Welt, #125 Aufgabe 2, gemessen über
 * Seeds 1–900: 5, 295, 474, 715, 836; vorher 61, 295, 474, 715)
 */
const BOTH = [295, 715];
/**
 * Im tiefen Lauf alle Seeds 1–900 in Abschnitten, sonst die üblichen und die beiden von früher. Abschnitte zu 50, seit
 * die Wüste an ist (#217 Aufgabe 14): Damit brauchten 100 Seeds auf dem Runner bis 79 s, über der Frist
 */
const CHUNKS = seedChunks(seedsFor(seedRange(1, 900), [1, 7, 42, 2026, 123456, ...CLASHED, ...BOTH]), 50);

const PACKS = { eis: EIS_PACK, wolken: WOLKEN_PACK, lava: LAVA_PACK, wald: WALD_PACK, hoehle: HOEHLE_PACK } as const;
type Id = keyof typeof PACKS;
const IDS = Object.keys(PACKS) as Id[];

/** Felder, die zwei Welten samt ihren Stegen teilen, je Paar gezählt */
function clashes(seed: number): string[] {
  const cells = new Map(
    IDS.map((id) => [
      id,
      new Set([...kesselPlace(seed, PACKS[id]).cells, ...stegPlace(seed, id)].map(([x, y]) => `${x},${y}`)),
    ]),
  );
  const out: string[] = [];
  IDS.forEach((a, i) =>
    IDS.slice(i + 1).forEach((b) => {
      const theirs = cells.get(b)!;
      const n = [...cells.get(a)!].filter((k) => theirs.has(k)).length;
      if (n) out.push(`Seed ${seed}: ${n} Felder von ${a} und ${b}`);
    }),
  );
  return out;
}

describe('Welten hinter den Toren liegen nie übereinander (auch wenn zwei neben ihren Gang rücken)', () => {
  it('in Seed 295 und 715 rücken beide Welten, die Wolkenwelt und die Lava-Welt', () => {
    for (const seed of BOTH) {
      expect((kesselPlace(seed, WOLKEN_PACK) as { side?: number }).side, `Seed ${seed}`).not.toBe(0);
      expect((kesselPlace(seed, LAVA_PACK) as { side?: number }).side, `Seed ${seed}`).not.toBe(0);
    }
  });

  it.each(CHUNKS)(
    'Seeds $label: Gletschertal, Wolkenwelt, Lava-Welt, Wald-Welt und Grotte samt Stegen getrennt',
    ({ seeds }) => {
      expect(seeds.flatMap(clashes)).toEqual([]);
    },
  );
});
