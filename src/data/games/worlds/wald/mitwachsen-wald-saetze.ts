// Sätze der Wald-Welt zum Vorlesen und Einsprechen (#147 Aufgabe 10, Entwurf E „Gute Nacht am Waldbett“: ein Geräusch,
// ein Bild, ein Satz), nicht im Spiel geladen. Wortgleich in docs/games/waldwelt.md (Abschnitt „Aufgabe 10: Texte“);
// ein Test hält beide gleich. Wie in Wolken- und Lava-Welt: erst der Ton, später die Stimme. Spricht der Vater den Satz
// ein, kommt die Datei nach public/games/mitwachsen/stimme/wald-<id>.m4a (AAC, mono, gut 1 s) und ihre Adresse unter
// `WALD_VOICES`; bis dahin spricht ihn das Elternteil mit, nach dem „hu-hu“ des Waldkauzes, wenn das Licht im Baumhaus
// ausgeht.

/** Sätze: zur guten Nacht am Waldbett (`nacht`) */
export type WaldLineId = 'nacht';

export const WALD_LINES: Record<WaldLineId, string> = {
  nacht: 'Gute Nacht, Riesenbaum.',
};

/** Aufnahmen, die es schon gibt (Adresse unter public/); noch keine (Platz für die Stimme des Vaters) */
export const WALD_VOICES: Partial<Record<WaldLineId, string>> = {};
