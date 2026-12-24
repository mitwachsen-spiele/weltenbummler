// Spielstufe einer Welt (#234 P2, entschieden am 23.12.2026: „alles wie empfohlen“) – reine Daten. Die Eltern stellen
// je Welt, also je Kind, eine Stufe ein, kein Geburtsdatum: große Felder „ab 3“, „ab 4“, „ab 5 (später)“ im Menü für
// Eltern. Hochstellen nur mit Sperre (3 s halten, rechnen, bestätigen; src/scripts/games/mitwachsen-stage-lock.ts),
// herunterstellen frei. Das Spiel stellt die Stufe nie selbst um. Unter der Stufe schläft die Tür eines Orts (kein Rot,
// kein Schloss); nach dem Hochstellen wacht sie erst über Schlaf auf (src/scripts/games/mitwachsen-stage-door.ts).
// Stufe 4 öffnet vorerst nur die Pyramide von innen; jede Erweiterung kommt als eigener Vorschlag.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Spielstufe (#234 P2)“)

import type { GateId } from './mitwachsen';
import type { InsideId, LiveId } from './mitwachsen-live';

/** Spielstufen, die es gibt (gespeichert je Welt als `age`); ältere Stände und Unbekanntes gelten als 3 */
export const AGES = [3, 4] as const;
export type Age = (typeof AGES)[number];

/** Ist `x` eine Spielstufe, die es gibt? */
export const isAge = (x: unknown): x is Age => (AGES as readonly unknown[]).includes(x);

/** Erlaubt die Stufe `age` einen Ort, der `need` braucht? */
export const stageAllows = (age: Age, need: Age): boolean => age >= need;

/** Ein Feld im Menü für Eltern: Stufe, Aufschrift, in einem Satz, was sie öffnet; `later`: gibt es noch nicht */
export type StageField = { age: number; label: string; opens: string; later?: true };

/** Die Felder im Menü, in dieser Reihe (große Felder statt eines Schiebers, den ein Kind verschiebt) */
export const STAGE_FIELDS: readonly StageField[] = [
  { age: 3, label: 'ab 3', opens: 'laufen, treffen, fahren' },
  { age: 4, label: 'ab 4', opens: 'Pyramide von innen' },
  { age: 5, label: 'ab 5', opens: 'später', later: true },
];

/**
 * Was eine Welt draußen vor der Tür eines Orts erst geschafft haben muss, bevor die Tür über Schlaf aufwachen kann
 * (#217 Aufgabe 11): Im Spielstand der Pakete liegt unter `packs[pack][key]` eine Liste, die jeden Eintrag aus `ids`
 * enthält (die Pyramide: die Nummern 0 … 5 der sechs Feuerschalen der Wüste, alle brennen, der Sturm ist fort). Nur
 * diese Einträge zählen, andere nicht: So sagt `placeReady` dasselbe wie die Regel der Welt. Neutral, ohne einen
 * bestimmten Ort: auch für den späteren Unterwasser-Teil der Wasserwelt (#235)
 */
export type StageReady = { pack: string; key: string; ids: readonly (number | string)[] };

/**
 * Ein Ort, der eine Stufe braucht: Innenraum `id` mit eigenem Schalter (`insideOn`), in der Welt `world` (ihr Schalter
 * `liveOn`) hinter deren Tor `gate`; `ready`: was draußen vorher geschafft sein muss (ohne: nichts); `name` und `text`
 * für die Liste im Menü, `wakes` der Satz beim Hochstellen
 */
export type StagePlace = {
  id: InsideId;
  minAge: Age;
  world: LiveId;
  gate: GateId;
  ready?: StageReady;
  name: string;
  text: string;
  wakes: string;
};

/** Orte je Stufe (Liste im Menü für Eltern); im Bild des Kindes ist nichts davon als Stufe zu erkennen */
export const STAGE_PLACES: readonly StagePlace[] = [
  {
    id: 'pyramide',
    minAge: 4,
    world: 'sand',
    gate: 'sand',
    // die Tür liegt erst frei, wenn alle sechs Feuerschalen brennen und der Sturm fort ist (#217 Aufgabe 11)
    ready: { pack: 'sand', key: 'fackeln', ids: [0, 1, 2, 3, 4, 5] },
    name: 'Die Pyramide von innen',
    text: 'Ihr Kind läuft selbst durch Gänge, trifft dösende Mumien und Skarabäen. Ein wenig gruselig, jederzeit „raus“.',
    wakes: 'Ab Stufe 4 kann Ihr Kind die Pyramide betreten. Die Tür wacht nach dem nächsten Schlafen auf.',
  },
];

/** Die Orte, die genau die Stufe `age` öffnet */
export const placesOf = (age: Age): StagePlace[] => STAGE_PLACES.filter((p) => p.minAge === age);
