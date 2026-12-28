// Keine Welt kommt der Stelle weit weg für die Geheimorte (#255 K0, `FERNE` in src/data/games/mitwachsen-geheimorte.ts)
// näher als `FAR_CLEAR`, in der Welt ohne Wüste: über die Seeds 1–900 jedes Feld der Tore, der Welten und ihrer Stege
// (gemessen: mindestens 703 Felder Luft, Seed 96). Seit die Wüste an ist (#217 Aufgabe 14), hält `withoutLive` sie hier
// zurück, seit #235 W12 auch die Wasserwelt, seit #298 PZ0 vorsorglich der Pilzwald (sonst läge sie still mit, wie in Aufgabe 14 die Wüste: dieselbe Welt wie
// in mitwachsen-abstand-ferne.test.ts, nur langsamer); die Welt des Kindes mit beiden prüft mitwachsen-abstand-ferne.test.ts.
// Geprüft ohne die Welten zu bauen (`kesselPlace`, `stegPlace`), neben mitwachsen-welten-lage.test.ts im selben Teil
// des tiefen Laufs (im Container gut 40 s). Plan: docs/games/geheimorte.md
import { describe, expect, it } from 'vitest';
import { FAR_CLEAR } from '../../data/games/mitwachsen-geheimorte';
import { withoutLive } from '../../data/games/mitwachsen-live';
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

/** Seeds: im tiefen Lauf 1–900 in Abschnitten, sonst die Regressions-Seeds und 96 (am nächsten an der Stelle) */
const CHUNKS = seedChunks(seedsFor(seedRange(1, 900), [96]), 100);

describe(`ohne Wüste kommt keine Welt der Stelle weit weg näher als ${FAR_CLEAR} Felder`, () => {
  it.each(CHUNKS)('Seeds $label: Gletschertal, Wolkenwelt, Lava-Welt, Wald-Welt und Grotte', ({ seeds }) => {
    // die Welt vor der Wüste: Wüste und Wasserwelt zurückgehalten, dazu der Pilzwald (#298, aus bis PZ15)
    expect(
      withoutLive('pilze', () =>
        withoutLive('wasser', () =>
          withoutLive('sand', () => farTooNear(seeds, [EIS_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, HOEHLE_PACK])),
        ),
      ),
    ).toEqual([]);
  });
});
