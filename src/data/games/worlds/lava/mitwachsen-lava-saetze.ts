// Sätze der Lava-Welt zum Vorlesen und Einsprechen (#96, Aufgabe 10, Entwurf „Zum Aufhören“), nicht im Spiel geladen.
// Wortgleich in docs/games/lavawelt.md (Abschnitt „Aufgabe 10“); ein Test hält beide gleich. Wie in der Wolkenwelt: erst
// der Ton, später die Stimme. Spricht der Vater den Satz ein, kommt die Datei nach
// public/games/mitwachsen/stimme/lava-<id>.m4a (AAC, mono, gut 1 s) und ihre Adresse unter `LAVA_VOICES`; bis dahin
// spricht ihn das Elternteil zur guten Nacht im Kachelofen-Bett mit (nach dem „klapp“ des Stapftopfs).

/** Sätze: zur guten Nacht im Kachelofen-Bett */
export type LavaLineId = 'deckel';

export const LAVA_LINES: Record<LavaLineId, string> = {
  deckel: 'Deckel drauf, gute Nacht, Lava-Welt.',
};

/** Aufnahmen, die es schon gibt (Adresse unter public/); noch keine (Platz für die Stimme des Vaters) */
export const LAVA_VOICES: Partial<Record<LavaLineId, string>> = {};
