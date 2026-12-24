// Sätze der Wüstenwelt zum Vorlesen und Einsprechen (#217 Aufgabe 12, Entwurf „Gute Nacht, kleine Oase“: ein Bild, ein
// Geräusch, ein Satz), nicht im Spiel geladen. Wortgleich in docs/games/wuestenwelt.md (Abschnitt „Aufgabe 12“); ein
// Test hält beide gleich. Wie in Wald-, Wolken- und Lava-Welt: erst der Ton, später die Stimme. Spricht der Vater den
// Satz ein, kommt die Datei nach public/games/mitwachsen/stimme/sand-<id>.m4a (AAC, mono, gut 1 s) und ihre Adresse
// unter `SAND_VOICES`; bis dahin spricht ihn das Elternteil mit, nach dem Windhauch in den Palmwedeln.

/** Sätze: zur guten Nacht im Zeltbett (`nacht`) */
export type SandLineId = 'nacht';

export const SAND_LINES: Record<SandLineId, string> = {
  nacht: 'Gute Nacht, kleine Oase.',
};

/** Aufnahmen, die es schon gibt (Adresse unter public/); noch keine (Platz für die Stimme des Vaters) */
export const SAND_VOICES: Partial<Record<SandLineId, string>> = {};
