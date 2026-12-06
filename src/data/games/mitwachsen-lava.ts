// Die acht Feuerwesen der Lava-Welt, was der Kern über sie wissen muss (Plan docs/games/lavawelt.md, Aufgabe 3 „Alle
// acht Tierarten“, #96; seit #137 Aufgabe 5 „Acht Feuerwesen“, zweiter Spieltest des Vaters: „die tiere passen noch
// nicht. was wäre mit Phönix, Feuersalamander und ähnlichem?“): Name, Ton und Gangart, ohne Modell. Phönix,
// Feuersalamander, Lavawal, Glutseepferdchen, Flämmchen, Glutqualle, Glutraupe und Glutdino; Wasserschwein,
// Badeäffchen, Gürteltier, Glutschnecke, Glutklecks, Dampfpuffchen, Bernsteinkäfer und Bimsschäfchen sind weg. Ihre
// Modelle, Wohnorte und Lieblingsorte bringt das Welt-Paket der Lava-Welt mit (src/scripts/games/worlds/lava/, Modelle
// in src/data/games/worlds/lava/mitwachsen-lava-models.ts, eingetragen mit `addModels`), denn ein Lava-Wesen zeigt sich
// erst mit ihm. Alle acht kommen mit der Öffnung (Entscheidung 1 „Alles auf einmal“), keins doppelt mit einer anderen
// Welt. Seit der Entscheidung des Vaters vom 06.12.2026 tragen sie Rot und echte Flammen; freundlich bleiben sie: keine
// Zähne, Krallen oder Stacheln, nichts jagt das Kind. Die beiden Lavaschwimmer (`LAVA_SWIMMERS`: Lavawal im Glutsee,
// Glutseepferdchen in der Glutpfütze) laufen nie an Land: Von ihnen gibt es kein Tier, das umherläuft, ihr Paket
// zeichnet sie in der Lava. Pünktchen, der Bote, steht in mitwachsen-punkt.ts und zählt nicht mit.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import type { SpeciesOf } from './mitwachsen-species';

/** Die Arten der Lava-Welt, in der Reihenfolge der Leiste (#137 Aufgabe 5, Reihe wie in der Auswahl) */
export type LavaSpeciesId =
  | 'phoenix'
  | 'feuersalamander'
  | 'lavawal'
  | 'glutseepferdchen'
  | 'flaemmchen'
  | 'glutqualle'
  | 'glutraupe'
  | 'glutdino';

/**
 * Die beiden Lavaschwimmer: Sie leben in der Lava (Lavawal im Glutsee, Glutseepferdchen in der Glutpfütze am Bett),
 * kommen nie an Land und folgen nicht. Ihre Gegend hat kein Tier von ihnen (`herd` 0), das Welt-Paket zeichnet sie
 * und meldet, wann das Kind sie trifft (vom Topfboot oder vom Ufer aus bzw. am Rand der Pfütze)
 */
export const LAVA_SWIMMERS = ['lavawal', 'glutseepferdchen'] as const satisfies readonly LavaSpeciesId[];

/**
 * Name, Ton und Gangart der acht Feuerwesen. Alle Töne in der Pentatonik C–D–E–G–A, unter C5, weich und einmal beim
 * Treffen: der Phönix flötet „hu-uu“ (A4 gleitet hinab zu E4), der Feuersalamander schnurrt „rrr-lupp“ (A3 hinauf zu
 * C4), der Lavawal pustet tief „fuuuh“ (G2 hinauf zu C3), das Glutseepferdchen macht „plipp-plipp“ (E4, G4), das
 * Flämmchen „wupp“ (D4 hinauf zu G4), die Glutqualle blubbert „blubb-ooo“ (E4 hinab zu C4), die Glutraupe mampft (G3,
 * A3), der Glutdino brummt „mmmuh-hu“ (A3, C4). Gangarten verschieden verteilt: fliegen, huschen, hüpfen, schweben,
 * robben, watscheln; die Lavaschwimmer laufen nie (ohne Gangart)
 */
export const LAVA_SPECIES: { [K in LavaSpeciesId]: SpeciesOf<K> } = {
  phoenix: {
    id: 'phoenix',
    greet: 'wings',
    name: 'Phönix',
    scale: 1.2,
    gait: 'flattern', // flattert tief und langsam
    // weiches, fallendes Flöten „hu-uu“: A4 gleitet hinab zu E4
    tone: { notes: [440], wave: 'sine', len: 0.42, gap: 0, slide: 0.75, gain: 0.12 },
    parts: [], // Modell aus dem Welt-Paket der Lava-Welt (LAVA_MODELS)
  },
  feuersalamander: {
    id: 'feuersalamander',
    greet: 'stretch',
    name: 'Feuersalamander',
    scale: 1.25,
    gait: 'huschen', // flach und gemächlich
    // liegt eingerollt auf dem Glutstern (`Cell.perch`), bis man ihn trifft; Modell dazu aus dem Welt-Paket
    roost: [],
    // leises Schnurren „rrr-lupp“: A3, dann hinauf zu C4
    tone: { notes: [220, 261.63], wave: 'triangle', len: 0.18, gap: 0.04, slide: 1.04, gain: 0.1 },
    parts: [],
  },
  lavawal: {
    id: 'lavawal',
    name: 'Lavawal',
    scale: 1.6, // das größte der acht, ein rundes Walkalb
    // tiefes, weiches Pusten „fuuuh“: G2 gleitet hinauf zu C3
    tone: { notes: [98], wave: 'sine', len: 0.6, gap: 0, slide: 1.335, gain: 0.18 },
    parts: [],
  },
  glutseepferdchen: {
    id: 'glutseepferdchen',
    name: 'Glutseepferdchen',
    scale: 1.1,
    // helles, aber weiches „plipp-plipp“: E4 und G4, kurz
    tone: { notes: [329.63, 392], wave: 'sine', len: 0.09, gap: 0.08, gain: 0.12 },
    parts: [],
  },
  flaemmchen: {
    id: 'flaemmchen',
    greet: 'blaze',
    name: 'Flämmchen',
    scale: 1.1,
    gait: 'huepfen', // von Glutblume zu Glutblume
    // aufsteigendes „wupp“: D4 gleitet hinauf zu G4
    tone: { notes: [293.66], wave: 'sine', len: 0.26, gap: 0, slide: 1.335, gain: 0.13 },
    parts: [],
  },
  glutqualle: {
    id: 'glutqualle',
    greet: 'drift',
    name: 'Glutqualle',
    scale: 1.2,
    gait: 'flattern', // schwebt sehr langsam und tief
    // weiches Blubbern „blubb-ooo“: E4 gleitet hinab zu C4
    tone: { notes: [329.63], wave: 'sine', len: 0.36, gap: 0, slide: 0.794, gain: 0.12 },
    parts: [],
  },
  glutraupe: {
    id: 'glutraupe',
    greet: 'unroll',
    name: 'Glutraupe',
    scale: 1.2,
    gait: 'robben', // kriecht gemütlich und wellig
    // leises Mampfen „mampf-mampf“: G3 und A3, kurz
    tone: { notes: [196, 220], wave: 'triangle', len: 0.1, gap: 0.08, gain: 0.14 },
    parts: [],
  },
  glutdino: {
    id: 'glutdino',
    greet: 'sit',
    name: 'Glutdino',
    scale: 1.35,
    gait: 'watscheln', // stapft schwerfällig und fröhlich
    // tiefes, freundliches „mmmuh-hu“: A3, dann C4
    tone: { notes: [220, 261.63], wave: 'triangle', len: 0.24, gap: 0.06, slide: 0.98, gain: 0.16 },
    parts: [],
  },
};
