// Keine Welt kommt der Stelle weit weg für die Geheimorte (#255 K0, `FERNE` in src/data/games/mitwachsen-geheimorte.ts)
// näher als `FAR_CLEAR`, in der Welt des Kindes heute (ohne Wüste): über die Seeds 1–900 jedes Feld der Tore, der Welten
// und ihrer Stege (gemessen: mindestens 703 Felder Luft, Seed 96). Mit der Wüste: mitwachsen-abstand-ferne.test.ts.
// Geprüft ohne die Welten zu bauen (`kesselPlace`, `stegPlace`), neben mitwachsen-welten-lage.test.ts im selben Teil
// des tiefen Laufs (im Container gut 40 s). Plan: docs/games/geheimorte.md
import { describe, expect, it } from 'vitest';
import { FAR_CLEAR } from '../../data/games/mitwachsen-geheimorte';
import {
  EIS_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  farTooNear,
  seedChunks,
  seedRange,
  seedsFor,
} from './test-worlds';

/**
 * Seeds: im tiefen Lauf 1–900 in Abschnitten, sonst die Regressions-Seeds und 96 (am nächsten an der Stelle). Abschnitte
 * zu 50, seit die Wüste an ist (#217 Aufgabe 14): Damit brauchten 100 Seeds auf dem Runner bis 65 s, über der Frist
 */
const CHUNKS = seedChunks(seedsFor(seedRange(1, 900), [96]), 50);

describe(`ohne Wüste kommt keine Welt der Stelle weit weg näher als ${FAR_CLEAR} Felder`, () => {
  it.each(CHUNKS)('Seeds $label: Gletschertal, Wolkenwelt, Lava-Welt, Wald-Welt und Grotte', ({ seeds }) => {
    // jedes neue Welt-Paket kommt hierher, sobald es in die Welt des Kindes kommt, und in mitwachsen-abstand-ferne.test.ts
    expect(farTooNear(seeds, [EIS_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, HOEHLE_PACK])).toEqual([]);
  });
});
