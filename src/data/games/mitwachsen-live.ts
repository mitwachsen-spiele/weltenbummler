// Freigabe der Wolkenwelt (Plan docs/games/wolkenwelt.md, Lieferungen 1 bis 4): der eine Schalter `WOLKEN_LIVE`, seit
// Lieferung 4 („Freischaltung“, 28.11.2026) an, und der Blick hinein des Entwickler-Schalters. Er bleibt, bis eine
// spätere Aufräumarbeit ihn samt `tryWolken` entfernt (wie `BAHN_LIVE` mit acf81f0). Eigene Datei ohne
// Importe, weil die Daten der Gegenden (mitwachsen.ts, `roomOf`) und die Regeln der Pakete sie brauchen. Muster des
// früheren `BAHN_LIVE` (entfernt mit acf81f0).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Freigabe)

/**
 * Freigabe der Wolkenwelt, seit Lieferung 4 an: Ihre Gegend hat ihren Platz (`roomOf` in mitwachsen.ts), Glitzi öffnet
 * das Wolkentor, ihr Paket kommt, sobald ihr Tor eine Rolle spielt. Aus (bis Lieferung 3) hatte ihre Gegend keinen
 * Platz, hinter dem Wolkentor stand nichts, und nur der Entwickler-Schalter (`?entwickler=wolken`) zeigte sie
 */
export const WOLKEN_LIVE: boolean = true;
let tried = false; // Blick hinein: die Wolkenwelt nur für diese Seite an (Entwickler-Schalter)
/**
 * Ist die Wolkenwelt an? Freigeschaltet (`WOLKEN_LIVE`) oder im Blick hinein (`tryWolken`, nur der Entwickler-Schalter
 * `?entwickler=wolken`, nichts wird gespeichert)
 */
export const wolkenOn = (): boolean => WOLKEN_LIVE || tried;
/** Wolkenwelt für diese Seite an- oder ausschalten (Entwickler-Schalter, Tests); nur im Arbeitsspeicher */
export const tryWolken = (on = true) => void (tried = on);
