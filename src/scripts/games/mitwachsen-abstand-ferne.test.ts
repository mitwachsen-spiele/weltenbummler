// Keine Welt kommt der Stelle weit weg für die Geheimorte (#255 K0, `FERNE` in src/data/games/mitwachsen-geheimorte.ts)
// näher als `FAR_CLEAR`, auch mit der Wüste (`SAND_LIVE` nur im Test an): über die Seeds 1–900 jedes Feld der Tore, der
// Welten und ihrer Stege. Mit der Wüste rückt die Grotte in Seed 367 bis x 852 und in 640 bis 837 (148 Felder Luft).
// Ohne Wüste, die Welt des Kindes heute: mitwachsen-welten-ferne.test.ts. Geprüft ohne die Welten zu bauen
// (`kesselPlace`, `stegPlace`, wie mitwachsen-welten-lage.test.ts). Der Name stellt die Datei im tiefen Lauf in den ersten,
// kürzesten Teil (vor `mitwachsen-bogen-guard-segler` in `DEEP_CUTS`, vitest.config.ts; im Container gut 130 s).
// Plan: docs/games/geheimorte.md
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import { FAR_CLEAR } from '../../data/games/mitwachsen-geheimorte';
import {
  EIS_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  farTooNear,
  seedChunks,
  seedRange,
  seedsFor,
} from './test-worlds';

/** Seeds: im tiefen Lauf 1–900 in Abschnitten, sonst die Regressions-Seeds und 367 (die Grotte am weitesten draußen) */
const CHUNKS = seedChunks(seedsFor(seedRange(1, 900), [367]), 100);

describe(`mit der Wüste kommt keine Welt der Stelle weit weg näher als ${FAR_CLEAR} Felder`, () => {
  beforeAll(() => tryLive('sand'));
  afterAll(() => tryLive('sand', false));
  it.each(CHUNKS)('Seeds $label: alle Welten samt Wüste und Pyramide', ({ seeds }) => {
    // TODO(#235): Jedes neue Welt-Paket kommt in diese Liste und die in mitwachsen-welten-ferne.test.ts, zuerst die
    // Wasserwelt (Regel in docs/games/geheimorte.md, Abschnitt „Neue Welten“)
    expect(farTooNear(seeds, [EIS_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, HOEHLE_PACK])).toEqual([]);
  });
});
