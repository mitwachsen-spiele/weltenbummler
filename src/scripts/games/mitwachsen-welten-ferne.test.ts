// Keine Welt kommt der Stelle weit weg für die Geheimorte (#255 K0, `FERNE` in src/data/games/mitwachsen-geheimorte.ts)
// näher als `FAR_CLEAR`, in der Welt des Kindes heute (ohne Wüste): über die Seeds 1–900 jedes Feld der Tore, der Welten
// und ihrer Stege (gemessen: mindestens 703 Felder Luft, Seed 96). Mit der Wüste: mitwachsen-abstand-ferne.test.ts.
// Geprüft ohne die Welten zu bauen (`kesselPlace`, `stegPlace`), neben mitwachsen-welten-lage.test.ts im selben Teil
// des tiefen Laufs (im Container gut 40 s). Plan: docs/games/geheimorte.md
import { describe, expect, it } from 'vitest';
import { FAR_CLEAR, ferneGap } from '../../data/games/mitwachsen-geheimorte';
import { gatePlaces, kesselPlace, stegPlace } from './mitwachsen-world';
import type { WorldPack } from './mitwachsen-pack-types';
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

/** Felder der Tore, Welten und Stege näher als `FAR_CLEAR` an der Stelle weit weg, je Seed eine Meldung */
function tooNear(seeds: readonly number[], packs: readonly WorldPack[]): string[] {
  const out: string[] = [];
  for (const seed of seeds) {
    const cells = [
      ...[...gatePlaces(seed).values()].flatMap((g) => g.cells),
      ...packs.flatMap((p) => [...kesselPlace(seed, p).cells, ...stegPlace(seed, p.gate!)]),
    ];
    const near = cells.reduce((m, [x, y]) => Math.min(m, ferneGap(x, y)), Infinity);
    if (near < FAR_CLEAR) out.push(`Seed ${seed}: ein Feld nur ${near} von der Stelle weit weg`);
  }
  return out;
}

/** Seeds: im tiefen Lauf 1–900 in Abschnitten, sonst die Regressions-Seeds und 96 (am nächsten an der Stelle) */
const CHUNKS = seedChunks(seedsFor(seedRange(1, 900), [96]), 100);

describe(`ohne Wüste kommt keine Welt der Stelle weit weg näher als ${FAR_CLEAR} Felder`, () => {
  it.each(CHUNKS)('Seeds $label: Gletschertal, Wolkenwelt, Lava-Welt, Wald-Welt und Grotte', ({ seeds }) => {
    expect(tooNear(seeds, [EIS_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, HOEHLE_PACK])).toEqual([]);
  });
});
