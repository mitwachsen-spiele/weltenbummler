// Freigabe der Wolkenwelt (Plan docs/games/wolkenwelt.md, Lieferungen 1 bis 4): der eine Schalter `WOLKEN_LIVE`, den
// Lieferung 4 („Freischaltung“) auf true setzt, und der Blick hinein des Entwickler-Schalters. Eigene Datei ohne
// Importe, weil die Daten der Gegenden (mitwachsen.ts, `roomOf`) und die Regeln der Pakete sie brauchen. Muster des
// früheren `BAHN_LIVE` (entfernt mit acf81f0).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Freigabe)

/**
 * Freigabe der Wolkenwelt: Solange false, hat ihre Gegend für das Spiel keinen Platz (`roomOf` in mitwachsen.ts liefert
 * nichts, sie fehlt in der Hüllenrechnung), hinter dem Wolkentor steht wie bisher nichts, und ihr Paket wird nie von
 * selbst geladen; das Kind sieht nichts davon. Nur der Entwickler-Schalter (`?entwickler=wolken`, mitwachsen-dev.ts)
 * zeigt sie. Lieferung 4 setzt ihn auf true
 */
export const WOLKEN_LIVE: boolean = false;
let tried = false; // Blick hinein: die Wolkenwelt nur für diese Seite an (Entwickler-Schalter)
/**
 * Ist die Wolkenwelt an? Freigeschaltet (`WOLKEN_LIVE`) oder im Blick hinein (`tryWolken`, nur der Entwickler-Schalter
 * `?entwickler=wolken`, nichts wird gespeichert)
 */
export const wolkenOn = (): boolean => WOLKEN_LIVE || tried;
/** Wolkenwelt für diese Seite an- oder ausschalten (Entwickler-Schalter, Tests); nur im Arbeitsspeicher */
export const tryWolken = (on = true) => void (tried = on);
