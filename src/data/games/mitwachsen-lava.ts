// Die Tiere und Lava-Wesen der Lava-Welt, was der Kern über sie wissen muss (Plan docs/games/lavawelt.md, Aufgabe 3
// „Alle acht Tierarten“, #96; seit #125 Aufgabe 5 „Halb und halb“): Name, Ton und Gangart, ohne Modell. Vier Tiere, die
// Wärme mögen (Wasserschwein und Badeäffchen baden warm, das Gürteltier rollt sich zur Steinkugel, die Glutschnecke),
// und vier freundliche Wesen aus Lava-Stoff (Glutklecks, Dampfpuffchen, Bernsteinkäfer, Bimsschäfchen); Kleiner Panda,
// Glutküken, Kiwi und Langhals-Dino sind weg. Ihre Modelle, Wohnorte und Lieblingsorte bringt das Welt-Paket der
// Lava-Welt mit (src/scripts/games/worlds/lava/, Modelle in src/data/games/worlds/lava/mitwachsen-lava-models.ts,
// eingetragen mit `addModels`), denn ein Lava-Tier zeigt sich erst mit ihm. Alle acht kommen mit der Öffnung
// (Entscheidung 1 „Alles auf einmal“), keins doppelt mit einer anderen Welt, keins rot. Pünktchen, der Bote, steht in
// mitwachsen-punkt.ts und zählt nicht mit.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import type { SpeciesOf } from './mitwachsen-species';

/** Die Arten der Lava-Welt, in der Reihenfolge der Leiste (#125 Aufgabe 5: erst die vier Tiere, dann die vier Wesen) */
export type LavaSpeciesId =
  | 'wasserschwein'
  | 'badeaeffchen'
  | 'guerteltier'
  | 'glutschnecke'
  | 'glutklecks'
  | 'dampfpuffchen'
  | 'bernsteinkaefer'
  | 'bimsschaefchen';

/**
 * Name, Ton und Gangart der acht Arten der Lava-Welt. Alle Töne in der Pentatonik C–D–E–G–A, tief und weich (#125
 * Aufgabe 5: keine hohen Pieptöne mehr, sie gingen mit Panda und Glutküken): die Wesen machen „plopp“, „puff“, „summ“
 * und „mäh“. Wasserschwein und Badeäffchen sitzen im warmen Becken am See (`roost`: Ruhehaltung, bis man sie findet;
 * das Modell bringt das Welt-Paket mit)
 */
export const LAVA_SPECIES: { [K in LavaSpeciesId]: SpeciesOf<K> } = {
  wasserschwein: {
    id: 'wasserschwein',
    greet: 'shake',
    name: 'Wasserschwein',
    scale: 1.35,
    gait: 'watscheln',
    // tiefes, gemütliches „brumm-gurr“: C3, dann noch einmal etwas höher (G3)
    tone: { notes: [130.81, 196], wave: 'triangle', len: 0.26, gap: 0.05, slide: 0.94, gain: 0.2 },
    parts: [], // Modell aus dem Welt-Paket der Lava-Welt (LAVA_MODELS)
    roost: [], // sitzt im warmen Becken (Modell aus dem Welt-Paket, LAVA_BATHING)
  },
  badeaeffchen: {
    id: 'badeaeffchen',
    greet: 'clap',
    name: 'Badeäffchen',
    scale: 1.3,
    gait: 'huepfen',
    // gemütliches „uuh-uuh“: E4, G4, beide gleiten leicht hinauf
    tone: { notes: [329.63, 392], wave: 'sine', len: 0.22, gap: 0.08, slide: 1.06, gain: 0.17 },
    parts: [],
    roost: [],
  },
  guerteltier: {
    id: 'guerteltier',
    greet: 'unroll',
    name: 'Gürteltier',
    scale: 1.3,
    gait: 'huepfen', // halb kullernd, halb hüpfend
    // „klick-klack“ wie Holzperlen: G5 und G4, ganz kurz
    tone: { notes: [783.99, 392], wave: 'triangle', len: 0.04, gap: 0.06, gain: 0.14 },
    parts: [],
  },
  glutschnecke: {
    id: 'glutschnecke',
    greet: 'glow',
    name: 'Glutschnecke',
    scale: 1.3,
    gait: 'robben', // langsam und weich
    // winziges „plopp“ (A4) und ein hoher, langer Ton (A5)
    tone: { notes: [440, 880], wave: 'sine', len: 0.2, gap: 0.04, gain: 0.1 },
    parts: [],
  },
  glutklecks: {
    id: 'glutklecks',
    greet: 'plopp',
    name: 'Glutklecks',
    scale: 1.2,
    gait: 'huepfen', // ein hüpfender Honigtropfen
    // „plopp“: G3 springt weich hinauf zu C4
    tone: { notes: [196, 261.63], wave: 'sine', len: 0.12, gap: 0.03, slide: 1.12, gain: 0.16 },
    parts: [],
  },
  dampfpuffchen: {
    id: 'dampfpuffchen',
    greet: 'drift',
    name: 'Dampfpuffchen',
    scale: 1.2,
    gait: 'flattern', // schwebt
    // „puff“: ein weicher Hauch auf E4, der hinabgleitet, dann D4
    tone: { notes: [329.63, 293.66], wave: 'triangle', len: 0.18, gap: 0.06, slide: 0.85, gain: 0.12 },
    parts: [],
  },
  bernsteinkaefer: {
    id: 'bernsteinkaefer',
    greet: 'wings',
    name: 'Bernsteinkäfer',
    scale: 1.2,
    gait: 'huschen', // trippelt
    // „summ“: ein langes, tiefes D4, dazu A3
    tone: { notes: [293.66, 220], wave: 'triangle', len: 0.3, gap: 0.04, slide: 1.02, gain: 0.12 },
    parts: [],
  },
  bimsschaefchen: {
    id: 'bimsschaefchen',
    greet: 'fluff',
    name: 'Bimsschäfchen',
    scale: 1.3,
    gait: 'watscheln', // ganz leicht, wackelt
    // „mäh“: A3, das ein wenig hinaufgleitet, dann G3
    tone: { notes: [220, 196], wave: 'sine', len: 0.28, gap: 0.05, slide: 1.04, gain: 0.17 },
    parts: [],
  },
};
