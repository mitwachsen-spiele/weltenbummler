// Eingesprochene Sätze der Wolkenwelt (#28, Plan docs/games/wolkenwelt.md, Teil E „Kleine Szenen zum Mitsprechen“) –
// wie bei den Klangsteinen: erst der Ton, später die Stimme. Spricht der Vater einen Satz ein, kommt die Datei nach
// public/games/mitwachsen/stimme/wolken-<id>.m4a (AAC, mono, gut 1 s, auf die Lautstärke der Geschichten gebracht) und
// ihre Adresse hier unter `VOICES`; ein Test prüft, dass sie da ist. Ohne Eintrag bleibt es beim Ton der Szene. Die Sätze
// selbst stehen in mitwachsen-wolken-saetze.ts (das Spiel lädt sie nicht) und wortgleich in der Doku.

/** Sätze: beim ersten Einsteigen in die Glitzerblase, wenn Glitzi Glitzerfeuer pustet, wenn die Riesenwolke niest */
export type LineId = 'festhalten' | 'pusten' | 'hatschi';

/** Aufnahmen, die es schon gibt (Adresse unter public/); noch keine */
export const VOICES: Partial<Record<LineId, string>> = {};
