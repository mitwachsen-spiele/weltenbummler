// Welche Sehenswürdigkeit ein Ort des Pilzwalds als gefunden meldet (Ereignis `pilzort`, #298 PZ7; eigene Datei wie
// die der Wüste und der Wasserwelt, mitwachsen-sandort-sight.ts, mitwachsen-wasserort-sight.ts). Gebraucht von
// `sightOf` in mitwachsen-sight.ts, das sie weiterreicht; dazu die Tafel aller Orte je Ort (`ORT_SIGHT`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Hinführen“, Der Pilzwald)

import type { PilzOrt } from './mitwachsen-pack-types';
import { SANDORT_SIGHT } from './mitwachsen-sandort-sight';
import { WASSERORT_SIGHT } from './mitwachsen-wasserort-sight';

/**
 * Welche Sehenswürdigkeit ein Ort des Pilzwalds als gefunden meldet (Ereignis `pilzort`, #298 PZ7), `null` mit Grund:
 * Hüpfhüte, Pustepilze, Tanzkreis, Tauteich (geschöpft) und Krötenstein
 */
export const PILZORT_SIGHT: Record<PilzOrt, string | null> = {
  hut: 'pilze:huepfhuete',
  puste: 'pilze:pustepilze',
  glocke: 'pilze:tanzkreis',
  teich: 'pilze:tauteich',
  stein: 'pilze:kroetenstein',
  spur: null, // Schnirkels Glitzerspur: zu ihr führt später sein Halt (PZ10)
};

/**
 * Die Orte, die je Ort gefunden werden, nach Ereignis: Wüste (#217 Aufgabe 5), Wasserwelt (#235 W6), Pilzwald (#298 PZ7);
 * `sightOf` in mitwachsen-sight.ts schlägt hier nach
 */
export const ORT_SIGHT: Readonly<Record<string, Readonly<Record<string, string | null>> | undefined>> = {
  sandort: SANDORT_SIGHT,
  wasserort: WASSERORT_SIGHT,
  pilzort: PILZORT_SIGHT,
};
export { SANDORT_SIGHT, WASSERORT_SIGHT };
