// Pilzwald, was der Kern braucht (Plan docs/games/pilzwelt.md, Tracking #298): ihre Gegend in `REGIONS`
// (mitwachsen.ts) und, seit PZ6 „Tiere“, ihre acht Arten (`PILZE_SPECIES`): Name, Ton, Gangart und Trick beim ersten
// Treffen, ohne Modell, wie die Arten der Wasserwelt (mitwachsen-wasser.ts). Kristallschnecke, Spitzmaus, Marienkäfer,
// Rotkehlchen, Kröte, Hirschkäfer und die zwei eigenen Wesen Hütchen und Pustling (Konzept „Tiere: 8 Arten zu je 4“),
// je vier, alle ab dem ersten Besuch, alle an Land. Modelle und Lieblingsorte bringt das Welt-Paket mit
// (src/scripts/games/worlds/pilze/, Modelle in src/data/games/worlds/pilze/mitwachsen-pilze-models.ts, eingetragen mit
// `addModels`). Schnirkel, der Bote (PZ11), ist keine Art der Leiste, wie die Otter der Wasserwelt; sie steht nur in
// `PILZE_BEINGS`.
// Grundriss, Pilzwall und Zuhause kommen mit dem Welt-Paket, Maße und Raum stehen in
// src/data/games/worlds/pilze/mitwachsen-pilze.ts (`PILZE_ROOM`, ein Test hält ihn gleich). Im Code heißt die Gegend
// `pilze` wie ihr Tor, im Spiel „Pilzwald“. Rund, große Augen, keine Zähne, kein Geweih, das zwickt; nichts beißt,
// nichts jagt; Rot nur beim Marienkäfer und auf dem Hut des Hütchens (Fliegenpilzrot), Gold nur für Aktionen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { SpeciesOf } from './mitwachsen-species';

/** Die Arten des Pilzwalds, in der Reihenfolge der Leiste (Konzept „Tiere: 8 Arten zu je 4“) */
export type PilzeSpeciesId =
  | 'kristallschnecke'
  | 'spitzmaus'
  | 'marienkaefer'
  | 'rotkehlchen'
  | 'kroete'
  | 'hirschkaefer'
  | 'huetchen'
  | 'pustling';

/**
 * Name, Ton, Gangart und Trick der acht Arten (Konzept, Teil C, und Teil „Töne“: „je Art ein Ton, keiner über A5 oder
 * unter 220 Hz“). Jeder Ton aus der Pentatonik C–D–E–G–A, kurz und leise, je höher desto leiser: die Kröte ein tiefes,
 * weiches „ung“ (A3, die untere Grenze 220 Hz), der Hirschkäfer ein weiches „knarr“ (C4), der Marienkäfer brummt kurz
 * (D4), das Hütchen ein „hopp“ (E4), die Kristallschnecke ein „blubb“ (G4, leiser und tiefer als Schnirkel, der mit C5
 * bis E5 kommt), das Rotkehlchen zwei weiche Töne (A4, C5), der Pustling kichert (zweimal E5), die Spitzmaus ein zartes
 * „pii“ (A5, die obere Grenze). Tricks wie im Konzept, Spalte „Begrüßung“; nie auf das Kind zu
 */
export const PILZE_SPECIES: { [K in PilzeSpeciesId]: SpeciesOf<K> } = {
  kristallschnecke: {
    id: 'kristallschnecke',
    greet: 'feel',
    name: 'Kristallschnecke',
    scale: 2.1, // klein: deutlich größer gezeichnet (wie die Krabbe der Wasserwelt)
    gait: 'robben', // kriecht langsam am Ringweg
    // „blubb“: G4, Sinus, kurz und leise (leiser als Schnirkel)
    tone: { notes: [392], wave: 'sine', len: 0.12, gap: 0, gain: 0.06 },
    parts: [], // Modell aus dem Welt-Paket des Pilzwalds (PILZE_MODELS)
  },
  spitzmaus: {
    id: 'spitzmaus',
    greet: 'sniff',
    name: 'Spitzmaus',
    scale: 1.8, // klein, aber lang mit Nase und Schwanz: größer gezeichnet
    gait: 'huschen', // wuselt zwischen den Stielen
    // zartes „pii“: A5, Sinus, ganz kurz, leise (nicht über A5)
    tone: { notes: [880], wave: 'sine', len: 0.07, gap: 0, gain: 0.04 },
    parts: [],
  },
  marienkaefer: {
    id: 'marienkaefer',
    greet: 'buzz',
    name: 'Marienkäfer',
    scale: 1.9, // groß wie ein Huhn
    gait: 'huschen', // trippelt auf sechs Beinchen
    // brummt kurz: D4, Dreieck, weich
    tone: { notes: [293.66], wave: 'triangle', len: 0.2, gap: 0, gain: 0.08 },
    parts: [],
  },
  rotkehlchen: {
    id: 'rotkehlchen',
    greet: 'tilt',
    name: 'Rotkehlchen',
    scale: 1.9,
    gait: 'huepfen', // hüpft auf dem Moos
    // zwei weiche Töne: A4 und C5, Sinus, kurz
    tone: { notes: [440, 523.25], wave: 'sine', len: 0.08, gap: 0.05, gain: 0.06 },
    parts: [],
  },
  kroete: {
    id: 'kroete',
    greet: 'cheeks',
    name: 'Kröte',
    scale: 1.8, // breit und gemütlich
    gait: 'watscheln', // langsam
    // tiefes, weiches „ung“: A3 (nicht unter 220 Hz), Sinus
    tone: { notes: [220], wave: 'sine', len: 0.2, gap: 0, gain: 0.11 },
    parts: [],
  },
  hirschkaefer: {
    id: 'hirschkaefer',
    greet: 'antlers',
    name: 'Hirschkäfer',
    scale: 1.8,
    // ohne Gangart: stapft in ruhigen kleinen Schritten
    // weiches „knarr“: C4, Dreieck, kurz
    tone: { notes: [261.63], wave: 'triangle', len: 0.14, gap: 0, gain: 0.09 },
    parts: [],
  },
  huetchen: {
    id: 'huetchen',
    greet: 'doff',
    name: 'Hütchen',
    scale: 1.8, // ein kleines Pilzkind auf zwei Beinchen
    gait: 'watscheln',
    lies: true, // klappt am Abend den Hut tief und schläft im Stehen (#298 PZ12; Modell `curled` aus dem Welt-Paket)
    // „hopp“: E4, Sinus, kurz
    tone: { notes: [329.63], wave: 'sine', len: 0.1, gap: 0, gain: 0.08 },
    parts: [],
  },
  pustling: {
    id: 'pustling',
    greet: 'pust',
    name: 'Pustling',
    scale: 2.2, // ein kleiner Ball: deutlich größer gezeichnet
    gait: 'robben', // rollt langsam
    // kichert: zweimal E5, Sinus, ganz kurz, leise
    tone: { notes: [659.25, 659.25], wave: 'sine', len: 0.05, gap: 0.06, gain: 0.05 },
    parts: [],
  },
};

/** Die Arten des Pilzwalds und Schnirkel, ihr Bote (PZ11; kein Tier der Leiste, Schlüssel des Pilztors) */
export type PilzeBeingId = PilzeSpeciesId | 'schnirkel';

/**
 * Schnecke Schnirkel (PZ11, Konzept „Öffnen: Schnirkel kommt ans Bett“): die große Kristallschnecke mit rosa Haus, die
 * das Blattwägelchen zieht. Am Morgen der Öffnung wartet sie am Bett, in dem das Kind einschlief (nachts sitzt dort eine
 * kleine Schnecke mit glimmendem Haus auf der Decke), wackelt mit den Fühlern und macht einmal „blubb“; am Pilztor
 * berührt sie die Ranken mit den Fühlern. Sie zählt nie in der Leiste (keine Art in `REGIONS`), ihr Umriss steht in
 * „Noch nicht“ am Pilztor. Ton: ein „blubb“ E5 → D5 hinab (anders als jedes Signal einer Fahrt, auch ihr C5 → D5 → E5), Sinus, leise; Modell aus dem Welt-Paket
 * (`SCHNIRKEL_UP`)
 */
export const PILZE_BEINGS: { [K in PilzeBeingId]: SpeciesOf<K> } = {
  ...PILZE_SPECIES,
  schnirkel: {
    id: 'schnirkel',
    name: 'Schnirkel',
    scale: 1.4,
    gait: 'robben',
    tone: { notes: [659.25, 587.33], wave: 'sine', len: 0.12, gap: 0.03, gain: 0.05 },
    parts: [], // Modell aus dem Welt-Paket des Pilzwalds (`SCHNIRKEL_UP`)
  },
};

/**
 * Wer am liebsten Walderdbeeren nascht (Konzept: „Futter sind Walderdbeeren“, nie Pilze): Kommen Walderdbeeren in den
 * Futtertrog am Pilzbett, schnappen die, die zu Hause wohnen, danach (wie die Kokos- und Seegrasfresser der Wasserwelt,
 * mitwachsen-gait.ts): Kristallschnecke, Spitzmaus, Rotkehlchen und Hütchen. Die anderen freuen sich nur
 */
export const ERDBEER_EATERS: ReadonlySet<string> = new Set<PilzeSpeciesId>([
  'kristallschnecke',
  'spitzmaus',
  'rotkehlchen',
  'huetchen',
]);

/**
 * Die Gegend des Pilzwalds hinter dem Pilztor, die achte und letzte Welt: in der Liste hinter der Wasserwelt und vor der
 * Grotte (die Gegend mit `bend` bleibt die letzte). Hinter dem Schalter `PILZ_LIVE`, seit PZ15 an (bis dahin ohne Platz,
 * `roomOf`, das Pilztor ging nie auf). Seit PZ6 mit ihren acht Arten zu je vier, alle an Land. Ohne Import von `Region` (mitwachsen.ts importiert diese Datei, `npm run arch`
 * verbietet Kreise); geprüft wird sie dort in `REGIONS`
 */
export const PILZE_REGION = {
  id: 'pilze',
  name: 'Pilzwald',
  animals: (Object.keys(PILZE_SPECIES) as PilzeSpeciesId[]).map((species) => ({ species })),
  herd: 4, // acht Arten zu je vier (Konzept, „Tiere“), alle ab dem ersten Besuch (PZ6)
  behind: 'pilze',
  // `PILZE_ROOM`: Fläche 32 × 37 samt Tauteich, Pilzwall mit Moosbank 3 bis 5 (PZ0)
  room: { rx: 37, ry: 42, gap: 2 },
  live: 'pilze',
  aside: 5, // rückt neben den Gang, wenn der Weg sonst lang wird (wie Wüste und Wasserwelt); Boden 5 Reihen hinter dem Rand
  asideFrom: 4, // schon ab 4 Feldern Weg, wie Wald, Wüste und Wasserwelt: Das Pilzbett liegt 8 bis 12 Schritte hinter dem Gang
  yields: true, // frühere Welten rücken ihretwegen nicht, sie weicht Wald, Wüste und Wasserwelt aus
  wayClear: true, // ihr Weg samt Abstand bleibt fern der früheren Welten, auch gerade hinter dem Gang (wie Wüste und Wasserwelt)
  rescues: true, // findet sie so keine Lage, rückt sie trotzdem, und die Grotte rückt (wie die Wasserwelt seit #235 W1)
  // findet sie auch so keine (`Aside.touches`, 4 von 900 Seeds), bleibt das Pilztor in dieser Welt zu (PZ15, Möglichkeit 1)
  staysShut: true,
  ledges: true, // vom Hut und von der Rampe des Weltenpilzes geht niemand mehr als eine Stufe hinab, auch kein Tier (PZ5)
} as const;
