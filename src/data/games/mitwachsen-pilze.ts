// Pilzwald, was der Kern braucht (Plan docs/games/pilzwelt.md, Tracking #298): ihre Gegend in `REGIONS`
// (mitwachsen.ts). Seit PZ0 („Platz und Schalter“) nur Gegend und Platz, noch ohne Arten: Kristallschnecke, Spitzmaus,
// Marienkäfer, Rotkehlchen, Kröte, Hirschkäfer, Hütchen und Pustling kommen mit PZ6 (je vier), Schnirkel, der Bote, mit
// PZ10 und PZ11 (keine Art der Leiste). Grundriss, Pilzwall und Zuhause kommen mit dem Welt-Paket
// (src/scripts/games/worlds/pilze/), Maße und Raum stehen in src/data/games/worlds/pilze/mitwachsen-pilze.ts
// (`PILZE_ROOM`, ein Test hält ihn gleich). Im Code heißt die Gegend `pilze` wie ihr Tor, im Spiel „Pilzwald“.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

/**
 * Die Gegend des Pilzwalds hinter dem Pilztor, die achte und letzte Welt: in der Liste hinter der Wasserwelt und vor der
 * Grotte (die Gegend mit `bend` bleibt die letzte). Hinter dem Schalter `PILZ_LIVE` (aus bis PZ15): bis dahin ohne Platz
 * (`roomOf`), das Pilztor geht nie auf. Ohne Import von `Region` (mitwachsen.ts importiert diese Datei, `npm run arch`
 * verbietet Kreise); geprüft wird sie dort in `REGIONS`
 */
export const PILZE_REGION = {
  id: 'pilze',
  name: 'Pilzwald',
  animals: [], // die acht Arten zu je vier kommen mit PZ6
  herd: 4,
  behind: 'pilze',
  // `PILZE_ROOM`: Fläche 32 × 37 samt Tauteich, Pilzwall mit Moosbank 3 bis 5 (PZ0)
  room: { rx: 37, ry: 42, gap: 2 },
  live: 'pilze',
  aside: 5, // rückt neben den Gang, wenn der Weg sonst lang wird (wie Wüste und Wasserwelt); Boden 5 Reihen hinter dem Rand
  asideFrom: 4, // schon ab 4 Feldern Weg, wie Wald, Wüste und Wasserwelt: Das Pilzbett liegt 8 bis 12 Schritte hinter dem Gang
  yields: true, // frühere Welten rücken ihretwegen nicht, sie weicht Wald, Wüste und Wasserwelt aus
  wayClear: true, // ihr Weg samt Abstand bleibt fern der früheren Welten, auch gerade hinter dem Gang (wie Wüste und Wasserwelt)
  rescues: true, // findet sie so keine Lage, rückt sie trotzdem, und die Grotte rückt (wie die Wasserwelt seit #235 W1)
} as const;
