// Keine Welt kommt der Stelle weit weg für die Geheimorte (#255 K0, `FERNE` in src/data/games/mitwachsen-geheimorte.ts)
// näher als `FAR_CLEAR`, in der Welt des Kindes mit Wüste (seit #217 Aufgabe 14 an) und Wasserwelt (seit #235 W12 an):
// über die Seeds 1–900 jedes Feld der Tore, der Welten und ihrer Stege. Mit der Wüste rückt die Grotte in Seed 367 bis
// x 852 und in 640 bis 837 (148 Felder Luft). Ohne beide, die Welt vor #217: mitwachsen-welten-ferne.test.ts. Geprüft ohne die Welten zu bauen
// (`kesselPlace`, `stegPlace`, wie mitwachsen-welten-lage.test.ts). Der Name stellt die Datei im tiefen Lauf in den ersten,
// kürzesten Teil (vor `mitwachsen-bogen-guard-segler` in `DEEP_CUTS`, vitest.config.ts; im Container gut 130 s); seit
// #298 PZ0 beginnt sie Teil 2, der Pilzwald steht in mitwachsen-abstand-ferne-pilze.test.ts am Ende von Teil 1.
// #351: Mit Pilzwald und Lichternetz riss „Seeds 1 … 100“ auf dem Runner die Frist von 60 s (63 s, die anderen je gut
// 33 s). Seitdem rechnet der Kern die Lage der Welten schneller (Achsen des Gangs je Gang einmal, Felder des Stegs als
// Zahl, Rahmen je Ausgang in `roomBehind`, mitwachsen-behind.ts; im Container 78 statt 157 s für die Datei), und die
// Seeds liegen in Abschnitten zu 50 (je gut 4 s im Container); alle Seeds und Welten bleiben.
// Plan: docs/games/geheimorte.md
import { describe, expect, it } from 'vitest';
import { FAR_CLEAR } from '../../data/games/mitwachsen-geheimorte';
import {
  EIS_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  farTooNear,
  seedChunks,
  seedRange,
  seedsFor,
} from './test-worlds';

/** Seeds: im tiefen Lauf 1–900 in Abschnitten, sonst die Regressions-Seeds und 367 (die Grotte am weitesten draußen) */
const CHUNKS = seedChunks(seedsFor(seedRange(1, 900), [367]), 50);

describe(`mit Wüste und Wasserwelt kommt keine Welt der Stelle weit weg näher als ${FAR_CLEAR} Felder`, () => {
  it.each(CHUNKS)('Seeds $label: alle Welten samt Wüste und Wasserwelt', ({ seeds }) => {
    // jedes neue Welt-Paket kommt in diese Liste, mit seinem Schalter nur im Test an, bis es freigeschaltet ist (Regel in
    // docs/games/geheimorte.md, Abschnitt „Neue Welten“); die Wasserwelt seit #235 W12
    expect(
      farTooNear(seeds, [EIS_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK, HOEHLE_PACK]),
    ).toEqual([]);
  });
});
