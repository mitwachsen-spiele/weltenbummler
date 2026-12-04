// Die Tiere der Lava-Welt, was der Kern über sie wissen muss (Plan docs/games/lavawelt.md, Aufgabe 3 „Alle acht
// Tierarten“, #96; Entwurf Teil C): Name, Ton und Gangart, ohne Modell. Ihre Modelle, Wohnorte und Lieblingsorte bringt
// das Welt-Paket der Lava-Welt mit (src/scripts/games/worlds/lava/, Modelle in src/data/games/worlds/lava/
// mitwachsen-lava-models.ts, eingetragen mit `addModels`), denn ein Lava-Tier zeigt sich erst mit ihm. Alle acht kommen
// mit der Öffnung (Entscheidung 1 „Alles auf einmal“), keins doppelt mit einer anderen Welt, keins rot. Pünktchen, der
// Bote, steht in mitwachsen-punkt.ts und zählt nicht mit.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import type { SpeciesOf } from './mitwachsen-species';

/** Die Arten der Lava-Welt, in der Reihenfolge der Leiste (Entwurf Teil C: erst die vier des ersten Teils, dann die anderen) */
export type LavaSpeciesId =
  'wasserschwein' | 'guerteltier' | 'glutschnecke' | 'panda' | 'glutkueken' | 'badeaeffchen' | 'kiwi' | 'dino';

/**
 * Name, Ton und Gangart der acht Tiere der Lava-Welt wie im Entwurf (Teil C, „Klang“). Alle Töne in der Pentatonik
 * C–D–E–G–A; tief und gemütlich nur die großen (Wasserschwein, Dino), hell die kleinen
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
  panda: {
    id: 'panda',
    greet: 'peek',
    name: 'Kleiner Panda',
    scale: 1.3,
    gait: 'huschen',
    // zwei helle Pfeiftöne aufwärts: D6, E6
    tone: { notes: [1174.66, 1318.51], wave: 'sine', len: 0.09, gap: 0.04, slide: 1.03, gain: 0.06 },
    parts: [],
  },
  glutkueken: {
    id: 'glutkueken',
    greet: 'flutter',
    name: 'Glutküken',
    scale: 1.3,
    gait: 'huepfen',
    // „piep-piep-pieep“: hohes C, E, G, das G doppelt (das lange „pieep“; C–E–G allein ist schon ein Fahrzeug abwärts)
    tone: { notes: [1046.5, 1318.51, 1567.98, 1567.98], wave: 'sine', len: 0.07, gap: 0.02, gain: 0.05 },
    parts: [],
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
  },
  kiwi: {
    id: 'kiwi',
    greet: 'peck',
    name: 'Kiwi',
    scale: 1.3,
    gait: 'huschen', // trippelt
    // „Ki-wi!“: G5 abwärts zu E5
    tone: { notes: [783.99, 659.25], wave: 'triangle', len: 0.11, gap: 0.05, gain: 0.1 },
    parts: [],
  },
  dino: {
    id: 'dino',
    greet: 'bow',
    name: 'Langhals-Dino',
    scale: 1.5, // das größte Tier der Welt
    gait: 'watscheln', // stapft
    // tiefes, freundliches „mmmuh-hu“: A3, dann C4
    tone: { notes: [220, 261.63], wave: 'sine', len: 0.32, gap: 0.06, slide: 1.04, gain: 0.21 },
    parts: [],
  },
};
