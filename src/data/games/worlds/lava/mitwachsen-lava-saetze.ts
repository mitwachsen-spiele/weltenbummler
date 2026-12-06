// Sätze der Lava-Welt zum Vorlesen und Einsprechen (#96, Aufgabe 10, Entwurf „Zum Aufhören“; seit #125 Aufgabe 6 fünf
// wie in der Wolkenwelt, Gute Nacht C „Nur die Sätze nachziehen“), nicht im Spiel geladen. Wortgleich in
// docs/games/lavawelt.md (Abschnitt „Nachbessern 6“); ein Test hält beide gleich. Wie in der Wolkenwelt: erst der Ton,
// später die Stimme. Spricht der Vater einen Satz ein, kommt die Datei nach
// public/games/mitwachsen/stimme/lava-<id>.m4a (AAC, mono, gut 1 s) und ihre Adresse unter `LAVA_VOICES`; bis dahin
// spricht ihn das Elternteil mit: die beiden der guten Nacht im Kachelofen-Bett nach dem „klapp“ des kleinen Topfs, die
// anderen, wenn das Kind es erlebt.

/** Sätze: zur guten Nacht (`deckel`, `warm`), im Topfboot, am Hebekran, am offenen Lavator */
export type LavaLineId = 'deckel' | 'warm' | 'topf' | 'kran' | 'tor';

export const LAVA_LINES: Record<LavaLineId, string> = {
  deckel: 'Deckel drauf, gute Nacht, Lava-Welt.',
  warm: 'Pünktchen hat es warm, du auch.',
  topf: 'Einsteigen, das Topfboot schwimmt um die Insel.',
  kran: 'Hoch mit dem Kran, runter mit der Rutsche!',
  tor: 'Tock, tock – Pünktchen macht das Tor auf.',
};

/** Aufnahmen, die es schon gibt (Adresse unter public/); noch keine (Platz für die Stimme des Vaters) */
export const LAVA_VOICES: Partial<Record<LavaLineId, string>> = {};
