// Wüstenwelt „Sandwelt“, was der Kern braucht (Plan docs/games/wuestenwelt.md, Tracking #217): ihre Gegend in `REGIONS`
// (mitwachsen.ts). Grundriss, Gelände und Zuhause kommen mit ihrem Welt-Paket (src/scripts/games/worlds/sand/, ab
// Aufgabe 2), Maße und Raum stehen in src/data/games/worlds/sand/mitwachsen-sand.ts (`SAND_ROOM`, Test hält ihn gleich).
// Ihre acht Arten (`SAND_BEINGS`) kommen mit Aufgabe 4 hierher.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

/**
 * Die Gegend der Wüste hinter dem Sandtor, vor der Höhlenwelt (die Gegend mit `bend` bleibt die letzte). Hinter dem
 * Schalter `SAND_LIVE`, aus bis Aufgabe 14: bis dahin ohne Platz (`roomOf`), das Sandtor geht nie auf. Bis Aufgabe 4
 * ohne Tiere. Ohne Import von `Region` (mitwachsen.ts importiert diese Datei, `npm run arch` verbietet Kreise); geprüft
 * wird sie dort in `REGIONS`
 */
export const SAND_REGION = {
  id: 'sand',
  name: 'Sandwelt',
  animals: [],
  herd: 4, // acht Arten zu je vier (Aufgabe 4)
  behind: 'sand',
  // `SAND_ROOM`: Fläche 32 × 40, Sandberge 4 bis 6, Pyramide im Norden, freie Stelle für ihr Inneres (Aufgabe 0)
  room: { rx: 51, ry: 95, gap: 2 },
  live: 'sand',
  aside: 6, // rückt neben den Gang, wenn der Weg sonst lang wird (wie der Wald); Boden 6 Reihen hinter dem Rand
  // Rückt schon ab 4 Feldern Weg, wie der Wald. Das hält die Regel „Zuhause höchstens 20 Schritte hinter dem Gang“ nicht:
  // Gemessen (Aufgabe 0) ist schon der Steg bis zur Mündung in 600 von 900 Seeds länger als 20 Reihen (ohne die freie
  // Stelle für das Innere 547), im Median 34,5, bis 162. Offen, der Vater entscheidet (#217); den Weg bis zum Zeltbett
  // misst und prüft Aufgabe 2
  asideFrom: 4,
  yields: true, // frühere Welten rücken ihretwegen nicht, sie weicht auch der Wald-Welt aus (wie der Wald, Aufgabe 0)
  wayClear: true, // ihr Steg samt Abstand bleibt fern der früheren Welten, auch gerade hinter dem Gang (Aufgabe 2)
} as const;
