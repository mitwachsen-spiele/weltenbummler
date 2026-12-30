// Welche Sehenswürdigkeit ein Ort des Pilzwalds als gefunden meldet (Ereignis `pilzort`, #298 PZ7; eigene Datei wie
// die der Wüste und der Wasserwelt, mitwachsen-sandort-sight.ts, mitwachsen-wasserort-sight.ts). Gebraucht von
// `sightOf` in mitwachsen-sight.ts über die Tafel aller Welten (`ORT_SIGHT` in mitwachsen-ort-sight.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Hinführen“, Der Pilzwald)

import type { PilzOrt } from './mitwachsen-pack-types';

/**
 * Welche Sehenswürdigkeit ein Ort des Pilzwalds als gefunden meldet (Ereignis `pilzort`, #298 PZ7), `null` mit Grund:
 * Hüpfhüte, Pustepilze, Tanzkreis, Tauteich (geschöpft) und Krötenstein; seit PZ13 der Rückblick auf dem Weltenpilz
 */
export const PILZORT_SIGHT: Record<PilzOrt, string | null> = {
  hut: 'pilze:huepfhuete',
  puste: 'pilze:pustepilze',
  glocke: 'pilze:tanzkreis',
  teich: 'pilze:tauteich',
  stein: 'pilze:kroetenstein',
  spur: null, // Schnirkels Glitzerspur: zu ihr führt später sein Halt (PZ10)
  fleck: 'pilze:weltenpilz', // der Rückblick auf dem Weltenpilz (PZ13): gefunden mit dem ersten Fleck
  oben: 'pilze:weltenpilz',
  kette: null, // die Wimpelkette auf der Lichtung (PZ13): einmal, kein Ort, zu dem Glitzi führt
  bote: null, // ein Bote winkt am Tag des Festes (PZ13): einmal, kein Ort
};
