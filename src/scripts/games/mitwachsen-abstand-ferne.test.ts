// Keine Welt kommt der Stelle weit weg für die Geheimorte (#255 K0, `FERNE` in src/data/games/mitwachsen-geheimorte.ts)
// näher als `FAR_CLEAR`, auch mit der Wüste (`SAND_LIVE` nur im Test an): über die Seeds 1–900 jedes Feld der Tore, der
// Welten und ihrer Stege. Mit der Wüste rückt die Grotte in Seed 367 bis x 852 und in 640 bis 837 (148 Felder Luft).
// Ohne Wüste, die Welt des Kindes heute: mitwachsen-welten-ferne.test.ts. Geprüft ohne die Welten zu bauen
// (`kesselPlace`, `stegPlace`, wie mitwachsen-welten-lage.test.ts). Der Name stellt die Datei im tiefen Lauf in den ersten,
// kürzesten Teil (vor `mitwachsen-bogen-guard-segler` in `DEEP_CUTS`, vitest.config.ts; im Container gut 130 s).
// Plan: docs/games/geheimorte.md
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import { FAR_CLEAR, ferneGap } from '../../data/games/mitwachsen-geheimorte';
import { gatePlaces, kesselPlace, stegPlace } from './mitwachsen-world';
import type { WorldPack } from './mitwachsen-pack-types';
import {
  EIS_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  SAND_PACK,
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

/** Seeds: im tiefen Lauf 1–900 in Abschnitten, sonst die Regressions-Seeds und 367 (die Grotte am weitesten draußen) */
const CHUNKS = seedChunks(seedsFor(seedRange(1, 900), [367]), 100);

describe(`mit der Wüste kommt keine Welt der Stelle weit weg näher als ${FAR_CLEAR} Felder`, () => {
  beforeAll(() => tryLive('sand'));
  afterAll(() => tryLive('sand', false));
  it.each(CHUNKS)('Seeds $label: alle Welten samt Wüste und Pyramide', ({ seeds }) => {
    expect(tooNear(seeds, [EIS_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, HOEHLE_PACK])).toEqual([]);
  });
});
