// Wüstenwelt „Sandwelt“, was der Kern braucht (Plan docs/games/wuestenwelt.md, Tracking #217): ihre Gegend in `REGIONS`
// (mitwachsen.ts) und, seit Aufgabe 4 „Tiere“, ihre acht Arten (`SAND_SPECIES`, `SAND_BEINGS`): Name, Ton, Gangart und
// Trick beim ersten Treffen, ohne Modell, wie die Arten der Wald-Welt (mitwachsen-wald.ts). Kamel, Fennek, Springmaus,
// Strauß, Sandflughuhn, Oryx, Klippschliefer und Chamäleon (Entwurf Teil C „Tiere: 8 Arten zu je 4“), je vier, alle ab
// dem ersten Besuch. Ihre Modelle und Lieblingsorte bringt das Welt-Paket der Wüste mit (src/scripts/games/worlds/sand/,
// Modelle in src/data/games/worlds/sand/mitwachsen-sand-models.ts, eingetragen mit `addModels`), denn ein Tier der Wüste
// zeigt sich erst mit ihm. Grundriss, Gelände und Zuhause kommen ebenfalls mit dem Welt-Paket, Maße und Raum stehen in
// src/data/games/worlds/sand/mitwachsen-sand.ts (`SAND_ROOM`, Test hält ihn gleich). Rund, große Augen, keine Zähne,
// keine Zangen; nichts beißt, nichts jagt; kein Rot, Gold nur für Aktionen. Die Erdmännchen, der Bote (Aufgabe 10),
// sind keine Art der Leiste; sie stehen nur in `SAND_BEINGS`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { SpeciesOf } from './mitwachsen-species';

/** Die Arten der Wüste, in der Reihenfolge der Leiste (Entwurf Teil C, „Tiere: 8 Arten zu je 4“) */
export type SandSpeciesId =
  'kamel' | 'fennek' | 'springmaus' | 'strauss' | 'sandflughuhn' | 'oryx' | 'klippschliefer' | 'chamaeleon';

/**
 * Name, Ton, Gangart und Trick der acht Arten. Jeder Ton aus der Pentatonik C–D–E–G–A, kurz und leise, je höher desto
 * leiser (Entwurf Teil C, Spalte „Ton“): das Kamel ein tiefes Brummen (G3, Dreieck, lang), der Fennek ein leises Fiepen
 * (E5), die Springmaus „pip“ (C5), der Strauß ein tiefes „Umm“ (A3), das Sandflughuhn ein Gurren (D4), der Oryx ein
 * weiches „Mmh“ (G3 wie das Kamel, aber Sinus und kürzer), der Klippschliefer ein weiches Quieken (A4), das Chamäleon
 * nur ein ganz leises „plopp“ (E4; im Entwurf stumm, seine Antwort ist die Farbe: Es wechselt langsam den Ton, siehe
 * `Species.tints`, aber jedes Treffen klingt einmal, wie überall). Gangarten verschieden verteilt
 */
export const SAND_SPECIES: { [K in SandSpeciesId]: SpeciesOf<K> } = {
  kamel: {
    id: 'kamel',
    greet: 'drink',
    name: 'Kamel',
    scale: 1.6, // das größte der acht
    gait: 'watscheln', // gemächlich schaukelnd
    // tiefes Brummen: G3, einmal, lang und weich
    tone: { notes: [196], wave: 'triangle', len: 0.34, gap: 0, gain: 0.12 },
    parts: [], // Modell aus dem Welt-Paket der Wüste (SAND_MODELS)
  },
  fennek: {
    id: 'fennek',
    greet: 'perk',
    name: 'Fennek',
    scale: 1.95, // klein, aber mit riesigen Ohren gut zu sehen; seit dem Review der Wüste (#217) 1,5-mal so groß (vorher 1,3)
    gait: 'huschen', // trippelt flink
    // leises Fiepen: E5, kurz
    tone: { notes: [659.25], wave: 'sine', len: 0.1, gap: 0, gain: 0.06 },
    parts: [],
  },
  springmaus: {
    id: 'springmaus',
    greet: 'hops',
    name: 'Springmaus',
    scale: 2, // winzig: deutlich größer gezeichnet; seit dem Review (#217) aufrecht und so 1,5-mal so groß im Bild (vorher 1,5)
    gait: 'huepfen', // springt auf den großen Hinterfüßen
    // „pip“: C5, ganz kurz
    tone: { notes: [523.25], wave: 'sine', len: 0.06, gap: 0, gain: 0.07 },
    parts: [],
  },
  strauss: {
    id: 'strauss',
    greet: 'fluff',
    name: 'Strauß',
    scale: 1.5,
    gait: 'huschen', // tippelt auf den langen Beinen
    // tiefes „Umm“: A3, weich
    tone: { notes: [220], wave: 'sine', len: 0.26, gap: 0, gain: 0.12 },
    parts: [],
  },
  sandflughuhn: {
    id: 'sandflughuhn',
    greet: 'soak',
    name: 'Sandflughuhn',
    scale: 1.85, // seit dem Review der Wüste (#217) 1,5-mal so groß (vorher 1,25)
    gait: 'flattern',
    // Gurren: D4, weich
    tone: { notes: [293.66], wave: 'triangle', len: 0.18, gap: 0, gain: 0.1 },
    parts: [],
  },
  oryx: {
    id: 'oryx',
    greet: 'bow',
    name: 'Oryx',
    scale: 1.8, // seit dem Review der Wüste (#217) größer (vorher 1,45), so groß, wie es unter 1,4 Feldern Höhe geht
    // ohne Gangart: ruhige kleine Schritte
    // weiches „Mmh“: G3, Sinus, kürzer als das Brummen des Kamels
    tone: { notes: [196], wave: 'sine', len: 0.22, gap: 0, gain: 0.11 },
    parts: [],
  },
  klippschliefer: {
    id: 'klippschliefer',
    greet: 'bask',
    name: 'Klippschliefer',
    scale: 1.95, // seit dem Review der Wüste (#217) 1,5-mal so groß (vorher 1,3)
    gait: 'watscheln', // ein rundes Pelzknäuel
    // weiches Quieken: A4, kurz
    tone: { notes: [440], wave: 'sine', len: 0.1, gap: 0, gain: 0.08 },
    parts: [],
  },
  chamaeleon: {
    id: 'chamaeleon',
    greet: 'sway',
    name: 'Chamäleon',
    scale: 2, // seit dem Review der Wüste (#217) 1,5-mal so groß (vorher 1,35)
    gait: 'robben', // flach und langsam, in zwei Schüben
    // ganz leises „plopp“: E4, das leiseste der acht (im Entwurf ist seine Antwort die Farbe)
    tone: { notes: [329.63], wave: 'sine', len: 0.08, gap: 0, gain: 0.05 },
    parts: [],
  },
};

/** Die Arten der Wüste und die Erdmännchen, ihr Bote (Aufgabe 10; kein Tier der Leiste, Schlüssel des Sandtors) */
export type SandBeingId = SandSpeciesId | 'erdmaennchen';

/**
 * Die Erdmännchen-Familie (Aufgabe 10, Entwurf „Der Bote: die Erdmännchen-Familie“): drei Erdmännchen, groß, mittel und
 * klein, sandfarben mit dunklen Augenflecken. Am Morgen der Öffnung graben sie neben dem Bett den Sandsegler aus, am
 * Sandsteinbogen zeigen sie auf die trockene Mulde. Sie zählen nie in der Leiste (keine Art in `REGIONS`), ihr Umriss
 * steht in „Noch nicht“ am Sandtor. Ton: ein sanfter Pfiff G4 → C5, leise; Modell aus dem Welt-Paket (`ERD_UP`)
 */
export const SAND_BEINGS: { [K in SandBeingId]: SpeciesOf<K> } = {
  ...SAND_SPECIES,
  erdmaennchen: {
    id: 'erdmaennchen',
    name: 'Erdmännchen',
    scale: 1.2,
    gait: 'huschen',
    tone: { notes: [392, 523.25], wave: 'sine', len: 0.12, gap: 0.04, gain: 0.06 },
    parts: [], // Modell aus dem Welt-Paket der Wüste (`ERD_UP`)
  },
};

/**
 * Wer was am liebsten frisst (Entwurf Teil C, „Futter und Wasser“): Datteln mögen Kamel, Strauß, Springmaus und
 * Klippschliefer, Kaktusfeigen Sandflughuhn, Chamäleon, Fennek und Oryx. Kommt ihr Futter in den Trog der Oase,
 * schnappen sie danach (wie die Fischfresser der Eis-Welt, mitwachsen-gait.ts); die anderen freuen sich wie alle
 */
export const DATE_EATERS: ReadonlySet<string> = new Set<SandSpeciesId>([
  'kamel',
  'strauss',
  'springmaus',
  'klippschliefer',
]);
export const FIG_EATERS: ReadonlySet<string> = new Set<SandSpeciesId>(['sandflughuhn', 'chamaeleon', 'fennek', 'oryx']);
/**
 * Wer trinkt, wenn Wasser ins Becken der Oase kommt: das Kamel (es sucht in der Tor-Geschichte seine Wasserstelle) und
 * das Sandflughuhn (es tränkt seine Brustfedern); sie schnappen danach wie die Moosfresser der Grotte am Steintrog
 */
export const DRINKERS: ReadonlySet<string> = new Set<SandSpeciesId>(['kamel', 'sandflughuhn']);

/**
 * Die Gegend der Wüste hinter dem Sandtor, vor der Höhlenwelt (die Gegend mit `bend` bleibt die letzte). Hinter dem
 * Schalter `SAND_LIVE`, aus bis Aufgabe 14: bis dahin ohne Platz (`roomOf`), das Sandtor geht nie auf. Seit Aufgabe 4
 * mit ihren acht Arten zu je vier. Ohne Import von `Region` (mitwachsen.ts importiert diese Datei, `npm run arch`
 * verbietet Kreise); geprüft wird sie dort in `REGIONS`
 */
export const SAND_REGION = {
  id: 'sand',
  name: 'Sandwelt',
  animals: (Object.keys(SAND_SPECIES) as SandSpeciesId[]).map((species) => ({ species })),
  herd: 4, // acht Arten zu je vier, alle ab dem ersten Besuch (Aufgabe 4)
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
