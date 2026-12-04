// Freigabe der späten Welten: je Welt ein Schalter und der Blick hinein des Entwickler-Schalters. Die Wolkenwelt (Plan
// docs/games/wolkenwelt.md, Lieferungen 1 bis 4): `WOLKEN_LIVE`, seit Lieferung 4 („Freischaltung“, 28.11.2026) an; er
// bleibt, bis eine spätere Aufräumarbeit ihn entfernt (wie `BAHN_LIVE` mit acf81f0). Die Lava-Welt (Plan
// docs/games/lavawelt.md, Tracking #96): `LAVA_LIVE`, seit Aufgabe 12 („Freischalten“, 04.12.2026) an; er bleibt wie
// `WOLKEN_LIVE`, bis eine spätere Aufräumarbeit ihn entfernt. Eigene Datei ohne
// Importe, weil die Daten der Gegenden (mitwachsen.ts, `roomOf`) und die Regeln der Pakete sie brauchen. Muster des
// früheren `BAHN_LIVE` (entfernt mit acf81f0).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Freigabe; Abschnitt „Die Lava-Welt“)

/** Die Welten hinter einem Schalter, in der Reihe, in der sie aufgehen */
export const LIVE_IDS = ['wolken', 'lava'] as const;
export type LiveId = (typeof LIVE_IDS)[number];

/**
 * Freigabe der Wolkenwelt, seit Lieferung 4 an: Ihre Gegend hat ihren Platz (`roomOf` in mitwachsen.ts), Glitzi öffnet
 * das Wolkentor, ihr Paket kommt, sobald ihr Tor eine Rolle spielt. Aus (bis Lieferung 3) hatte ihre Gegend keinen
 * Platz, hinter dem Wolkentor stand nichts, und nur der Entwickler-Schalter (`?entwickler=wolken`) zeigte sie
 */
export const WOLKEN_LIVE: boolean = true;
/**
 * Freigabe der Lava-Welt, seit Aufgabe 12 (#96) an: Ihre Gegend hat ihren Platz (`roomOf` in mitwachsen.ts), Pünktchen
 * öffnet das Lavator nach der Wolkenwelt, ihr Paket kommt, sobald Pünktchen kommen kann oder ihr Tor eine Rolle spielt.
 * Aus (bis Aufgabe 11) hatte ihre Gegend keinen Platz, das Lavator ging nie auf, und nur der Entwickler-Schalter
 * (`?entwickler=lava`) zeigte sie (Abdruck-Test `mitwachsen-lava-live.test.ts`, seitdem mit neuem Abdruck)
 */
export const LAVA_LIVE: boolean = true;
const LIVE: Readonly<Record<LiveId, boolean>> = { wolken: WOLKEN_LIVE, lava: LAVA_LIVE };
const tried = new Set<LiveId>(); // Blick hinein: diese Welten nur für diese Seite an (Entwickler-Schalter)

/**
 * Ist die Welt `id` an? Freigeschaltet (`WOLKEN_LIVE`, `LAVA_LIVE`) oder im Blick hinein (`tryLive`, nur der
 * Entwickler-Schalter `?entwickler=<welt>`, nichts wird gespeichert)
 */
export const liveOn = (id: LiveId): boolean => LIVE[id] || tried.has(id);
/** Welt `id` für diese Seite an- oder ausschalten (Entwickler-Schalter, Tests); nur im Arbeitsspeicher */
export const tryLive = (id: LiveId, on = true) => void (on ? tried.add(id) : tried.delete(id));

/** Ist die Wolkenwelt an? (`liveOn('wolken')`) */
export const wolkenOn = (): boolean => liveOn('wolken');
/** Wolkenwelt für diese Seite an- oder ausschalten (`tryLive('wolken', on)`) */
export const tryWolken = (on = true) => tryLive('wolken', on);
