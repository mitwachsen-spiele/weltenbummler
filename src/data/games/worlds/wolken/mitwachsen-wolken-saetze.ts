// Sätze der Wolkenwelt zum Mitsprechen und Einsprechen (#28), nicht im Spiel geladen (es spielt nur Ton und Aufnahme,
// mitwachsen-wolken-stimmen.ts). Wortgleich in docs/games/wolkenwelt.md (Abschnitt „Abschluss“); ein Test hält beide
// gleich. Dazu zwei Sätze ohne Aufnahme, die das Elternteil mitspricht: am Gieß-Wölkchen nach dem Sonnenregen und am
// Wolkenbett beim Einschlafen.

import type { LineId } from './mitwachsen-wolken-stimmen';

export const LINES: Record<LineId | 'niesen' | 'sterne', string> = {
  festhalten: 'Halt dich gut fest!',
  pusten: 'Der Drache pustet Glitzer – pfffff!',
  hatschi: 'Hatschi! sagt die Wolke.',
  niesen: 'Hatschi! Jetzt kommt der Regenbogen.',
  sterne: 'Gute Nacht, Sterne.',
};
