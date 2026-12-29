// Welche Sehenswürdigkeit ein Ort als gefunden meldet, für alle Welten mit Orten (eine Tafel je Ereignis): Wüste
// (`sandort`, mitwachsen-sandort-sight.ts), Wasserwelt (`wasserort`, mitwachsen-wasserort-sight.ts), Pilzwald
// (`pilzort`, mitwachsen-pilzort-sight.ts). Neutral, damit die nächste Welt nur hier ihre Tafel einträgt und keine
// Datei einer anderen Welt anfasst. Gebraucht von `sightOf` in mitwachsen-sight.ts, das die Tafeln weiterreicht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Hinführen“)

import { PILZORT_SIGHT } from './mitwachsen-pilzort-sight';
import { SANDORT_SIGHT } from './mitwachsen-sandort-sight';
import { WASSERORT_SIGHT } from './mitwachsen-wasserort-sight';

/**
 * Die Orte, die je Ort gefunden werden, nach Ereignis: Wüste (#217 Aufgabe 5), Wasserwelt (#235 W6), Pilzwald (#298 PZ7);
 * `sightOf` in mitwachsen-sight.ts schlägt hier nach
 */
export const ORT_SIGHT: Readonly<Record<string, Readonly<Record<string, string | null>> | undefined>> = {
  sandort: SANDORT_SIGHT,
  wasserort: WASSERORT_SIGHT,
  pilzort: PILZORT_SIGHT,
};
export { PILZORT_SIGHT, SANDORT_SIGHT, WASSERORT_SIGHT };
