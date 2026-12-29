// Welche Sehenswürdigkeit ein Ort der Wasserwelt als gefunden meldet (Ereignis `wasserort`, #235 W6; eigene Datei wie
// die der Wüste, mitwachsen-sandort-sight.ts). Gebraucht von `sightOf` in mitwachsen-sight.ts, das sie weiterreicht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Hinführen“, Die Wasserwelt)

import type { WasserOrt } from './mitwachsen-pack-types';

/**
 * Welche Sehenswürdigkeit ein Ort der Wasserwelt als gefunden meldet (Ereignis `wasserort`, #235 W6), `null` mit Grund:
 * Leuchtturm (angetippt oder angelaufen), der Weg hinter dem Vorhang des Wasserfalls, der Fischschwarm am Ende des
 * langen Stegs, die Gezeitenbecken, das Schilf, die Flaschenpost, Kokospalmen und Seegras (gepflückt)
 */
export const WASSERORT_SIGHT: Record<WasserOrt, string | null> = {
  leuchtturm: 'wasser:leuchtturm',
  vorhang: 'wasser:wasserfall',
  rauschen: null, // das Rauschen beim Herankommen: Gefunden ist der Wasserfall erst, wenn das Kind hinter den Vorhang geht
  fische: 'wasser:fische',
  becken: 'wasser:becken',
  schilf: 'wasser:schilf',
  post: 'wasser:post',
  kokos: 'wasser:kokos',
  seegras: 'wasser:seegras',
  tretboot: 'wasser:tretboot', // #336 R3a: gefunden mit dem ersten Einsteigen
};
