// Wasserwelt, was der Kern braucht (Plan docs/games/wasserwelt.md, Tracking #235): ihre Gegend in `REGIONS`
// (mitwachsen.ts) und, seit W5 „Tiere“, ihre acht Arten (`WASSER_SPECIES`): Name, Ton, Gangart und Trick beim ersten
// Treffen, ohne Modell, wie die Arten der Wüste (mitwachsen-sand.ts). Reiher, Pelikan, Krabbe, Seestern,
// Zwergflusspferd, Möwe, Seekuh und Delfin (Konzept „Tiere: 8 Arten zu je 4“), je vier, alle ab dem ersten Besuch. Die
// beiden Schwimmer (`WASSER_SWIMMERS`: Seekuh und Delfin) gehen nie an Land, wie die Lavaschwimmer der Lava-Welt: Von
// ihnen gibt es kein Tier, das umherläuft (`herd` 0); ihr Paket zeichnet je vier an festen Stellen im See, in Treffweite
// vom Ufer (`WASSER.swimmers`). Modelle und Lieblingsorte bringt das Welt-Paket mit (src/scripts/games/worlds/wasser/,
// Modelle in src/data/games/worlds/wasser/mitwachsen-wasser-models.ts, eingetragen mit `addModels`). Die Otter, der
// Bote (W11), sind keine Art der Leiste, wie die Erdmännchen der Wüste; sie stehen nur in `WASSER_BEINGS`. Grundriss, Riff und Zuhause kommen mit
// dem Welt-Paket, Maße und Raum stehen in src/data/games/worlds/wasser/mitwachsen-wasser.ts (`WASSER_ROOM`, Test hält
// ihn gleich). Rund, große Augen, keine Zähne, keine Zangen, die zwicken; nichts beißt, nichts jagt; kein Rot, Gold nur
// für Aktionen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { SpeciesOf } from './mitwachsen-species';

/** Die Arten der Wasserwelt, in der Reihenfolge der Leiste (Konzept „Tiere: 8 Arten zu je 4“) */
export type WasserSpeciesId =
  'reiher' | 'pelikan' | 'krabbe' | 'seestern' | 'zwergflusspferd' | 'moewe' | 'seekuh' | 'delfin';

/**
 * Die beiden Schwimmer: Seekuh (treibt an festen Stellen neben der Brücke) und Delfin (springt vor der Inselspitze und
 * am Ende des langen Stegs). Sie gehen nie an Land und folgen nicht; ihre Gegend hat kein Tier von ihnen, das umherläuft
 * (`herd` 0), das Welt-Paket zeichnet sie und meldet, wann das Kind sie trifft (vom Ufer, von Steg und Brücke, später
 * vom Glasbodenboot)
 */
export const WASSER_SWIMMERS = ['seekuh', 'delfin'] as const satisfies readonly WasserSpeciesId[];

/**
 * Name, Ton, Gangart und Trick der acht Arten. Jeder Ton aus der Pentatonik C–D–E–G–A, kurz und leise, je höher desto
 * leiser, aufsteigend wie im Konzept (Spalte „Ton“): der Reiher ein weiches, tiefes „krrk“ (C4), der Pelikan ein tiefes
 * „wopp“ (D4), die Krabbe zwei leise „klick“ (E4, einmal), der Seestern ein gläsernes „pling“ (G4), das Zwergflusspferd
 * „blubb“ (A4), die Möwe ein kurzes „kiu“ (C5), die Seekuh ein Summen (E5, leise), der Delfin ein freundlicher Pfiff
 * (G5). Gangarten verschieden verteilt; die Schwimmer laufen nie (ohne Gangart)
 */
export const WASSER_SPECIES: { [K in WasserSpeciesId]: SpeciesOf<K> } = {
  reiher: {
    id: 'reiher',
    greet: 'stilt',
    name: 'Reiher',
    scale: 1.75, // der höchste der acht, auf langen Beinen
    // ohne Gangart: stakst in ruhigen kleinen Schritten
    // weiches, tiefes „krrk“: C4, Dreieck, kurz
    tone: { notes: [261.63], wave: 'triangle', len: 0.16, gap: 0, gain: 0.1 },
    parts: [], // Modell aus dem Welt-Paket der Wasserwelt (WASSER_MODELS)
  },
  pelikan: {
    id: 'pelikan',
    greet: 'pouch',
    name: 'Pelikan',
    scale: 1.7,
    gait: 'watscheln', // watschelt auf den kurzen Beinen
    // tiefes „wopp“: D4, weich
    tone: { notes: [293.66], wave: 'sine', len: 0.18, gap: 0, gain: 0.11 },
    parts: [],
  },
  krabbe: {
    id: 'krabbe',
    greet: 'sidle',
    name: 'Krabbe',
    scale: 2.2, // klein: deutlich größer gezeichnet (wie die Springmaus der Wüste)
    gait: 'huschen', // trippelt flink
    // zwei leise „klick“: E4, kurz, einmal
    tone: { notes: [329.63, 329.63], wave: 'triangle', len: 0.04, gap: 0.07, gain: 0.07 },
    parts: [],
  },
  seestern: {
    id: 'seestern',
    greet: 'twirl',
    name: 'Seestern',
    scale: 2.2, // flach und klein: deutlich größer gezeichnet
    gait: 'robben', // zieht sich langsam in zwei Schüben
    // gläsernes „pling“: G4, Sinus, kurz
    tone: { notes: [392], wave: 'sine', len: 0.12, gap: 0, gain: 0.08 },
    parts: [],
  },
  zwergflusspferd: {
    id: 'zwergflusspferd',
    greet: 'bubble',
    name: 'Zwergflusspferd',
    scale: 1.7,
    gait: 'watscheln', // gemütlich und rund
    // „blubb“: A4, Sinus, kurz
    tone: { notes: [440], wave: 'sine', len: 0.1, gap: 0, gain: 0.08 },
    parts: [],
  },
  moewe: {
    id: 'moewe',
    greet: 'loop',
    name: 'Möwe',
    scale: 1.8,
    gait: 'flattern',
    // kurzes „kiu“: C5, Sinus, ganz kurz
    tone: { notes: [523.25], wave: 'sine', len: 0.08, gap: 0, gain: 0.07 },
    parts: [],
  },
  seekuh: {
    id: 'seekuh',
    name: 'Seekuh',
    scale: 1.6, // die größte der acht, rund wie ein Kissen
    // ohne Gangart: schwimmt nur (`WASSER_SWIMMERS`)
    // Summen: E5, Dreieck, etwas länger, leise
    tone: { notes: [659.25], wave: 'triangle', len: 0.3, gap: 0, gain: 0.05 },
    parts: [],
  },
  delfin: {
    id: 'delfin',
    name: 'Delfin',
    scale: 1.5,
    // freundlicher Pfiff: G5, Sinus, kurz, leise
    tone: { notes: [783.99], wave: 'sine', len: 0.14, gap: 0, gain: 0.05 },
    parts: [],
  },
};

/** Die Arten der Wasserwelt und die Otter, ihr Bote (W11; kein Tier der Leiste, Schlüssel des Muscheltors) */
export type WasserBeingId = WasserSpeciesId | 'otter';

/**
 * Die Otter-Familie (W11, Konzept „Der Bote: die Otter-Familie“): ein großer und zwei kleine Otter, braun mit heller
 * Brust. Am Morgen der Öffnung bringen sie das Muschelboot ans Bett, die Kleinen klatschen mit den Pfoten; am Muscheltor
 * sitzen sie am Becken, während das Kind auf die Wellensteine tritt, und tauchen hinein, wenn die Wasserwand sinkt.
 * Danach wohnen sie am Strand neben dem Pfahlhaus. Sie zählen nie in der Leiste (keine Art in `REGIONS`), ihr Umriss
 * steht in „Noch nicht“ am Muscheltor. Ton: ein sanfter Pfiff G5 → D6, leise (E5 → A5 sind die Trage-Wölkchen); Modell aus dem Welt-Paket (`OTTER_UP`)
 */
export const WASSER_BEINGS: { [K in WasserBeingId]: SpeciesOf<K> } = {
  ...WASSER_SPECIES,
  otter: {
    id: 'otter',
    name: 'Otter',
    scale: 1.2,
    gait: 'huschen',
    tone: { notes: [783.99, 1174.66], wave: 'sine', len: 0.12, gap: 0.04, gain: 0.06 },
    parts: [], // Modell aus dem Welt-Paket der Wasserwelt (`OTTER_UP`)
  },
};

/**
 * Wer was am liebsten frisst (Konzept „Futter und Wasser“, in W4 offen geblieben): Seegras mögen Zwergflusspferd,
 * Seestern und Krabbe, Kokosnüsse Pelikan, Möwe und Reiher. Kommt ihr Futter in den Trog aus Treibholz, schnappen die,
 * die zu Hause wohnen, danach (wie die Datteln- und Feigenfresser der Wüste, mitwachsen-gait.ts). Die Seekuh mag auch
 * Seegras, wohnt als Schwimmer aber nie zu Hause; sie bekommt ihr Seegras später im See (offen, docs/games/wasserwelt.md)
 */
export const SEEGRAS_EATERS: ReadonlySet<string> = new Set<WasserSpeciesId>(['zwergflusspferd', 'seestern', 'krabbe']);
export const KOKOS_EATERS: ReadonlySet<string> = new Set<WasserSpeciesId>(['pelikan', 'moewe', 'reiher']);

/**
 * Die Gegend der Wasserwelt hinter dem Muscheltor, zwischen Wüste und Höhlenwelt (in der Liste hinter der Pyramide von
 * innen und dem Garten oben; die Gegend mit `bend` bleibt die letzte). Hinter dem Schalter `WASSER_LIVE`, seit W12 an
 * (bis dahin ohne Platz, `roomOf`, das Muscheltor ging nie auf). Seit W5 mit ihren acht Arten zu je vier; die Schwimmer laufen nie
 * an Land (`herd` 0, ihr Paket zeichnet je vier). Ohne Import von `Region` (mitwachsen.ts importiert diese Datei,
 * `npm run arch` verbietet Kreise); geprüft wird sie dort in `REGIONS`
 */
export const WASSER_REGION = {
  id: 'wasser',
  name: 'Wasserwelt',
  animals: (Object.keys(WASSER_SPECIES) as WasserSpeciesId[]).map((species) =>
    (WASSER_SWIMMERS as readonly string[]).includes(species) ? { species, herd: 0 } : { species },
  ),
  herd: 4, // acht Arten zu je vier (Konzept, „Tiere“), alle ab dem ersten Besuch (W5)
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
