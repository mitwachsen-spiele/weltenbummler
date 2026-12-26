// Wasserwelt, was der Kern braucht (Plan docs/games/wasserwelt.md, Tracking #235): ihre Gegend in `REGIONS`
// (mitwachsen.ts). Seit W0 „Platz und Schalter“ nur Gegend und Platz, noch ohne Arten: Reiher, Pelikan, Krabbe,
// Seestern, Zwergflusspferd, Möwe, Seekuh und Delfin kommen mit W5, die Otter als Bote mit W11 (keine Art der
// Leiste, wie die Erdmännchen der Wüste). Grundriss, Riff und Zuhause kommen mit dem Welt-Paket
// (src/scripts/games/worlds/wasser/), Maße und Raum stehen in src/data/games/worlds/wasser/mitwachsen-wasser.ts
// (`WASSER_ROOM`, Test hält ihn gleich).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

/**
 * Die Gegend der Wasserwelt hinter dem Muscheltor, zwischen Wüste und Höhlenwelt (in der Liste hinter der Pyramide von
 * innen und dem Garten oben; die Gegend mit `bend` bleibt die letzte). Hinter dem Schalter `WASSER_LIVE`, aus bis W12:
 * ohne Platz (`roomOf`), das Muscheltor geht nie auf. Ohne Import von `Region` (mitwachsen.ts importiert diese Datei,
 * `npm run arch` verbietet Kreise); geprüft wird sie dort in `REGIONS`
 */
export const WASSER_REGION = {
  id: 'wasser',
  name: 'Wasserwelt',
  animals: [], // die acht Arten kommen mit W5
  herd: 4, // acht Arten zu je vier (Konzept, „Tiere“), ab W5
  behind: 'wasser',
  // `WASSER_ROOM`: Fläche 36 × 42 samt See, Riff 3 bis 6, freie Fläche 64 × 32 für unter Wasser hinter der Klippe (W0)
  room: { rx: 48, ry: 74, gap: 2 },
  live: 'wasser',
  aside: 5, // rückt neben den Gang, wenn der Weg sonst lang wird (wie die Wüste); Boden 5 Reihen hinter dem Rand
  asideFrom: 4, // schon ab 4 Feldern Weg, wie Wald und Wüste: Das Pfahlhaus liegt 8 bis 10 Schritte hinter dem Gang
  yields: true, // frühere Welten rücken ihretwegen nicht, sie weicht auch Wald und Wüste aus (Konzept, „Größe und Lage“)
  wayClear: true, // ihr Steg samt Abstand bleibt fern der früheren Welten, auch gerade hinter dem Gang (wie die Wüste)
  rescues: true, // findet sie so keine Lage (W0: 209, 745, 851, 660), rückt sie trotzdem, und die Grotte rückt (W1)
} as const;
