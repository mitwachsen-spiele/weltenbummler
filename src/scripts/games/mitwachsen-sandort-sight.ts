// Welche Sehenswürdigkeit ein Ort der Wüstenwelt als gefunden meldet (Ereignis `sandort`, #217 Aufgabe 5; seit Aufgabe
// 11b in eigener Datei, mitwachsen-sight.ts wurde zu lang). Gebraucht von `sightOf` in mitwachsen-sight.ts, das sie
// weiterreicht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Hinführen“, Die Wüstenwelt)

import type { SandOrt } from './mitwachsen-pack-types';

/**
 * Welche Sehenswürdigkeit ein Ort der Wüstenwelt als gefunden meldet (Ereignis `sandort`, #217 Aufgabe 5), `null` mit
 * Grund: Brunnen (Schöpfen oder das Rad mit voller Kanne), Dattelpalmen und Kakteen der Oase (gepflückt), Klangkrüge,
 * singende Düne, Sandsteinfelsen, Sandburg, Kakteengarten (gegossen oder angetippt)
 */
export const SANDORT_SIGHT: Record<SandOrt, string | null> = {
  rad: 'sand:brunnen',
  schoepfen: 'sand:brunnen',
  datteln: 'sand:datteln',
  feigen: 'sand:feigen',
  krug: 'sand:kruege',
  duene: 'sand:duene',
  echo: 'sand:felsen',
  burg: 'sand:burg',
  bluete: 'sand:garten',
  garten: 'sand:garten',
  bau: null, // der Erdmännchenbau antwortet, sobald das Kind nah ist; dort wohnt später der Bote (Aufgabe 10), er ruft nicht
  puff: null, // Sand stiebt auf einer Düne: kein Spielzeug, nur eine kleine Antwort
  gipfel: null, // die Glitzerspur vom Gipfel: Dorthin führt später der Halt der Dünenrutsche (Aufgabe 6)
  tuer: null, // die schlafende Tür: Dorthin führen die Feuerschalen (Aufgabe 11, `sand:feuerschalen`)
  halt: null, // Halt der Dattelbahn: Platzhalter, sein Halt lockt mit der Bahn (Aufgabe 8, `haltSight`)
  wasser: null, // Wasserloch mit voller Kanne: Dorthin führt der Brunnen
  palme: null, // gepflückte Palme: Dorthin führte schon ihre erste Frucht
  kaktus: null, // gepflückter Kaktus: ebenso
  trog: null, // Futtertrog mit leeren Händen: gehört zum Zuhause, wie die Tröge der anderen Welten
  becken: null, // Wasserbecken mit leeren Händen: ebenso
  fackel: null, // eine Feuerschale angezündet (#217 Aufgabe 11): Glitzi führt zur nächsten kalten, bis alle sechs brennen (`done`)
  warm: null, // vor einer brennenden Schale: schon angezündet
  wind: null, // die Sturmglocke schiebt zurück: dorthin führen die Feuerschalen
  sturm: null, // der Sturm zieht ab: folgt aus der sechsten Flamme
  buddeln: null, // Buddelstellen (#217 Aufgabe 11b): Glitzi führt zur nächsten, deren Fund noch fehlt, bis alle gefunden sind (`done`)
  fund: null, // der Fund kommt aus dem Loch: gefunden ist er im Spielstand (`done`)
  zu: null, // heute schon gebuddelt: still
};
