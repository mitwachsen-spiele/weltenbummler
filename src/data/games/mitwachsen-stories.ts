// Geschichten von Mitwachsen: Klangsteine am Bett, vor jedem großen Tor, am Schneebett im Gletscherkessel (die zweite
// Fassung der Eis-Geschichte, „Wenn das Tor offen ist“), am Höhlenbett (die zweite Fassung der Höhlen-Geschichte) und
// in der Kristallhalle bei den kleinen Lichtgeistern (`lichtgeister`, setzt die Grotte selbst);
// dazu die Steine der Bahn, die erst mit ihr kommen (Paket der Bahn): am Bahnhof Bär ab Bau 1 und am
// Lokschuppen ab Bau 2 (worlds/bahn/mitwachsen-stones.ts), und der Stein am Grubenhalt, den der Maulwurf mit dem
// Glitzergang bringt (`grube`, Paket der Grubenbahn, worlds/grube/mitwachsen-funkel.ts), und der Stein am Wolkenbett
// der Wolkenwelt (`wolkenbett`, Paket der Wolkenwelt, hinter `WOLKEN_LIVE`) und der Stein am Kachelofen-Bett der
// Lava-Welt (`lavabett`, Paket der Lava-Welt, hinter `LAVA_LIVE`); seit #125 Aufgabe 6 die zweite Fassung der Lava-Geschichte
// (`lava-offen`) am offenen Lavator und an der Mündung in der Lava-Welt; seit #147 Aufgabe 10 die zweite Fassung der
// Wald-Geschichte (`wald-offen`) am offenen Tor im Spechtbaum und an der Ankunft im Baumwald; seit #217 Aufgabe 10 die
// zweite Fassung der Sand-Geschichte (`sand-offen`) am offenen Sandtor und an der Ankunft in der Wüste (hinter
// `SAND_LIVE`); seit #235 W11 die zweite Fassung der Wasser-Geschichte (`wasser-offen`) am offenen Muscheltor und an der
// Ankunft in der Wasserwelt (`WASSER_LIVE`, seit W12 an); seit #298 PZ13 die Reise-Geschichte (`reise`), die der
// Gute-Nacht-Stein nach dem Fest im Pilzwald einmal beim Einschlafen erzählt (hinter `PILZ_LIVE`). Läuft die Figur hinein, erklingt die
// Melodie des Ortes, später danach die eingesprochene Geschichte. Titel und Texte stehen in mitwachsen-story-texts.ts
// (nicht im Spiel, das nur Melodie und Aufnahme spielt).
// Aufnahmen: public/games/mitwachsen/stimme/<id>.m4a ablegen und hier bei `voice` eintragen (ein Test prüft die Datei).

import type { GateId, Point } from './mitwachsen';

export type StoryId =
  | 'bett'
  | GateId
  | 'eis-offen'
  | 'hoehle-offen'
  | 'wolken-offen'
  | 'lava-offen'
  | 'wald-offen'
  | 'sand-offen'
  | 'wasser-offen'
  | 'pilze-offen'
  | 'reise'
  | 'lichtgeister'
  | 'lokschuppen'
  | 'bahnhof'
  | 'grube'
  | 'wolkenbett'
  | 'lavabett';

/** Melodie: Töne [Hz, Länge in s, Lautstärke?] nacheinander, alle aus der Pentatonik C–D–E–G–A */
export type Melody = {
  wave: OscillatorType;
  gap: number; // Pause zwischen zwei Tönen (s)
  notes: readonly (readonly [number, number, number?])[];
};

export type Story = {
  melody: Melody;
  voice?: string; // Adresse der Aufnahme, sobald es sie gibt
};

/** Klangstein am Bett: links vorn, gleich außerhalb des freien Platzes ums Bett (`HOMES.lichtung.clear` in mitwachsen-homes.ts) */
export const BED_STONE: Point = [-3, 1];
/** Klangstein am Schneebett im Gletscherkessel: genauso links vorn, relativ zum Schneebett (`HOMES.eis`) */
export const ICE_STONE: Point = [-3, 1];
/** Klangstein am Höhlenbett in der Kristallgrotte: genauso links vorn, relativ zum Höhlenbett (`HOMES.hoehle`) */
export const CAVE_STONE: Point = [-3, 1];
/**
 * Klangstein am Wolkenbett auf der Kuschelwolke (`wolkenbett`, setzt das Paket der Wolkenwelt): genauso links vorn,
 * relativ zum Wolkenbett (`HOMES.wolken`). Er erzählt seine eigene Geschichte, nicht die zweite Fassung des Wolkentors
 */
export const CLOUD_STONE: Point = [-3, 1];
/**
 * Klangstein am Kachelofen-Bett im Dampftal der Lava-Welt (`lavabett`, setzt das Paket der Lava-Welt, #96 Aufgabe 2):
 * genauso links vorn, relativ zum Lava-Bett (`HOMES.lava`)
 */
export const LAVA_STONE: Point = [-3, 1];

// Töne der Pentatonik
const C3 = 130.81,
  G3 = 196,
  A3 = 220,
  C4 = 261.63,
  D4 = 293.66,
  E4 = 329.63,
  G4 = 392,
  A4 = 440,
  C5 = 523.25,
  D5 = 587.33,
  E5 = 659.25,
  G5 = 783.99,
  A5 = 880,
  C6 = 1046.5,
  E6 = 1318.51;

/** Melodie der Eis-Geschichte: hell und klirrend wie Eiszapfen (beide Fassungen) */
const ICE_MELODY: Melody = {
  wave: 'triangle',
  gap: 0.04,
  notes: [
    [C6, 0.14],
    [A5, 0.14],
    [G5, 0.14],
    [E5, 0.14],
    [G5, 0.14],
    [A5, 0.14],
    [C6, 0.2],
    [E6, 0.5, 0.06],
  ],
};

/** Melodie der Höhlen-Geschichte: Jeder Ton kommt leise als Echo zurück (beide Fassungen) */
const CAVE_MELODY: Melody = {
  wave: 'sine',
  gap: 0.05,
  notes: [
    [A4, 0.3],
    [A4, 0.3, 0.04],
    [E4, 0.3],
    [E4, 0.3, 0.04],
    [C5, 0.3],
    [C5, 0.3, 0.04],
    [A4, 0.6],
    [A4, 0.6, 0.03],
  ],
};

/** Melodie der Wolken-Geschichte, beide Fassungen: langsam nach oben schwebend */
const CLOUD_MELODY: Melody = {
  wave: 'sine',
  gap: 0.04,
  notes: [
    [C5, 0.4],
    [D5, 0.4],
    [E5, 0.4],
    [G5, 0.4],
    [A5, 0.4],
    [C6, 0.9],
  ],
};

/** Melodie der Lava-Geschichte, beide Fassungen: tief und gemütlich brummend */
const LAVA_MELODY: Melody = {
  wave: 'triangle',
  gap: 0.06,
  notes: [
    [C3, 0.32, 0.2],
    [G3, 0.32, 0.2],
    [C4, 0.4],
    [G3, 0.32, 0.2],
    [A3, 0.32, 0.2],
    [G3, 0.32, 0.2],
    [C3, 0.8, 0.2],
  ],
};

/**
 * Melodie der Sand-Geschichte, beide Fassungen: gemächlich schaukelnd wie ein Kamel (sie spielt auch, wenn das Sandtor
 * im Ritual aufgeht, #217 Aufgabe 10)
 */
export const SAND_MELODY: Melody = {
  wave: 'triangle',
  gap: 0.08,
  notes: [
    [D4, 0.3],
    [E4, 0.3],
    [G4, 0.45],
    [E4, 0.3],
    [D4, 0.3],
    [C4, 0.45],
    [D4, 0.3],
    [E4, 0.7],
  ],
};

/**
 * Melodie der Wasser-Geschichte, beide Fassungen: auf und ab wie Wellen, aus den Tönen der vier Wellensteine C5, E5, G5,
 * A5 (sie spielt auch, wenn alle vier im Ritual am Muscheltor leuchten, #235 W11)
 */
export const WASSER_MELODY: Melody = {
  wave: 'sine',
  gap: 0.02,
  notes: [
    [C5, 0.2],
    [E5, 0.2],
    [G5, 0.2],
    [E5, 0.2],
    [C5, 0.2],
    [E5, 0.2],
    [G5, 0.2],
    [A5, 0.3],
    [G5, 0.6],
  ],
};

/**
 * Melodie der Pilz-Geschichte, beide Fassungen: hüpfend und verspielt (sie spielt auch, wenn Schnirkel am Pilztor die
 * Ranken aufrollt, #298 PZ11)
 */
export const PILZE_MELODY: Melody = {
  wave: 'triangle',
  gap: 0.05,
  notes: [
    [E5, 0.18],
    [C5, 0.18],
    [E5, 0.18],
    [G5, 0.3],
    [E5, 0.18],
    [C5, 0.18],
    [D5, 0.18],
    [G4, 0.5],
  ],
};

/** Melodie der Wald-Geschichte, beide Fassungen: dreimal klopft der Specht, dann singt ein Vogel */
const WALD_MELODY: Melody = {
  wave: 'triangle',
  gap: 0.1,
  notes: [
    [G3, 0.06, 0.2],
    [G3, 0.06, 0.2],
    [G3, 0.06, 0.2],
    [E5, 0.18],
    [G5, 0.18],
    [A5, 0.18],
    [G5, 0.18],
    [E5, 0.5],
  ],
};

export const STORIES: Record<StoryId, Story> = {
  bett: {
    // Schlaflied: langsam und weich
    melody: {
      wave: 'sine',
      gap: 0.06,
      notes: [
        [G4, 0.42],
        [E4, 0.42],
        [G4, 0.42],
        [A4, 0.6],
        [G4, 0.42],
        [E4, 0.42],
        [D4, 0.42],
        [C4, 0.9],
      ],
    },
  },
  eis: {
    melody: ICE_MELODY,
  },
  // Zweite Fassung der Eis-Geschichte, am Schneebett im Gletscherkessel
  'eis-offen': {
    melody: ICE_MELODY,
  },
  sand: {
    melody: SAND_MELODY,
  },
  // Zweite Fassung der Sand-Geschichte (das Kamel hat seine Wasserstelle gefunden, #217 Aufgabe 10), an der Ankunft in
  // der Wüste
  'sand-offen': {
    melody: SAND_MELODY,
  },
  wasser: {
    melody: WASSER_MELODY,
  },
  // Zweite Fassung der Wasser-Geschichte (die Otter wohnen am Pfahlhaus, #235 W11), an der Ankunft in der Wasserwelt
  'wasser-offen': {
    melody: WASSER_MELODY,
  },
  lava: {
    melody: LAVA_MELODY,
  },
  // Zweite Fassung der Lava-Geschichte (Pünktchen hat das Tor geöffnet, #125 Aufgabe 6), an der Mündung in der Lava-Welt
  'lava-offen': {
    melody: LAVA_MELODY,
  },
  hoehle: {
    melody: CAVE_MELODY,
  },
  // Zweite Fassung der Höhlen-Geschichte, am Höhlenbett in der Kristallgrotte
  'hoehle-offen': {
    melody: CAVE_MELODY,
  },
  lichtgeister: {
    // leise und verspielt hinauf, dann kichern die Geister zweimal: hi-hi
    melody: {
      wave: 'sine',
      gap: 0.05,
      notes: [
        [E5, 0.2],
        [G5, 0.2],
        [A5, 0.3],
        [G5, 0.2],
        [C6, 0.08, 0.1],
        [C6, 0.08, 0.1],
        [A5, 0.2],
        [G5, 0.6],
      ],
    },
  },
  lokschuppen: {
    // dreimal klopft Tok die Nägel ein (pink, pink, pink), dann schaukelt die kleine Bahn an den Bahnhof
    melody: {
      wave: 'triangle',
      gap: 0.08,
      notes: [
        [E6, 0.06, 0.12],
        [E6, 0.06, 0.12],
        [E6, 0.06, 0.12],
        [G4, 0.3],
        [E4, 0.3],
        [G4, 0.3],
        [D4, 0.3],
        [C4, 0.7],
      ],
    },
  },
  bahnhof: {
    // zweimal pfeift die Bahn, dann rattert sie los
    melody: {
      wave: 'triangle',
      gap: 0.05,
      notes: [
        [G5, 0.3],
        [A5, 0.45],
        [G5, 0.3],
        [A5, 0.45],
        [C4, 0.12, 0.2],
        [E4, 0.12, 0.2],
        [C4, 0.12, 0.2],
        [E4, 0.12, 0.2],
        [G4, 0.5],
      ],
    },
  },
  grube: {
    // dreimal klopft der Maulwurf leise, dann singt das Klingeltor hinauf wie beim Durchfahren
    melody: {
      wave: 'triangle',
      gap: 0.06,
      notes: [
        [A5, 0.06, 0.1],
        [A5, 0.06, 0.1],
        [A5, 0.06, 0.1],
        [D5, 0.2],
        [E5, 0.2],
        [G5, 0.2],
        [A5, 0.2],
        [C6, 0.6],
      ],
    },
  },
  wolkenbett: {
    // ein Wiegenlied, das langsam nach oben schwebt und sanft zurücksinkt: Gute Nacht, Sterne
    melody: {
      wave: 'sine',
      gap: 0.06,
      notes: [
        [E5, 0.4],
        [G5, 0.4],
        [A5, 0.5],
        [G5, 0.4],
        [E5, 0.4],
        [D5, 0.4],
        [C5, 0.9],
      ],
    },
  },
  lavabett: {
    // ein tiefes, warmes Wiegenlied wie Blubbern im Topf: langsam hinunter, zum Schluss ganz ruhig
    melody: {
      wave: 'sine',
      gap: 0.08,
      notes: [
        [G4, 0.4],
        [E4, 0.4],
        [D4, 0.4],
        [E4, 0.3],
        [C4, 0.5],
        [G3, 0.4],
        [C4, 0.9],
      ],
    },
  },
  wald: {
    melody: WALD_MELODY,
  },
  // Zweite Fassung der Wald-Geschichte (der alte Specht hat das Tor aufgeklopft, #147 Aufgabe 10), an der Ankunft im Baumwald
  'wald-offen': {
    melody: WALD_MELODY,
  },
  wolken: {
    // langsam nach oben schwebend
    melody: CLOUD_MELODY,
  },
  // Zweite Fassung der Wolken-Geschichte (Glitzi hat das Kind hinaufgetragen), auf der Ankunftswolke
  'wolken-offen': {
    melody: CLOUD_MELODY,
  },

  pilze: {
    melody: PILZE_MELODY,
  },
  // Zweite Fassung der Pilz-Geschichte (Schnirkel hat die Ranken aufgerollt, #298 PZ11), an der Ankunft im Pilzwald
  'pilze-offen': {
    melody: PILZE_MELODY,
  },
  // Die Reise-Geschichte (#298 PZ13): Nach dem Fest auf der Lichtung erzählt sie der Gute-Nacht-Stein einmal beim
  // Einschlafen im Bett der Lichtung (Paket des Pilzwalds, worlds/pilze/mitwachsen-pilze-fest.ts), die acht Wimpel der
  // Kette leuchten dazu einer nach dem anderen: je Welt ein Ton, hinauf und wieder heim
  reise: {
    melody: {
      wave: 'sine',
      gap: 0.08,
      notes: [
        [C5, 0.3],
        [D5, 0.3],
        [E5, 0.3],
        [G5, 0.3],
        [A5, 0.3],
        [G5, 0.3],
        [E5, 0.3],
        [C5, 0.5],
      ],
    },
  },
};

/**
 * Zweite Fassung der Geschichte eines Tors, „Wenn das Tor offen ist“ (`<tor>-offen`: Eis, Höhle, Wolken, Lava, Wald, Sand,
 * seit #235 W11 Wasser und seit #298 PZ11 Pilze);
 * undefined, wenn es keine gibt. Sie erzählen der Stein vor dem offenen Tor und der Stein am Bett der Welt dahinter.
 */
export function openStory(gate: GateId): StoryId | undefined {
  const id = `${gate}-offen`;
  return Object.hasOwn(STORIES, id) ? (id as StoryId) : undefined;
}

/**
 * Was ein Klangstein erzählt, je Tor: Ist sein Tor offen und hat es eine zweite Fassung, erzählt der Stein davor diese
 * (Eistor `eis-offen`, Höhlentor `hoehle-offen`; das Höhlentor geht erst mit der Bahn-Phase auf, bis dahin bleibt es bei
 * `hoehle`). Alle anderen Steine erzählen immer ihre eigene Geschichte
 */
export const told = (id: StoryId, open: readonly GateId[]): StoryId =>
  (open.includes(id as GateId) && openStory(id as GateId)) || id;

/** Wie lange eine Melodie dauert (s) */
export const melodyLength = (m: Melody) => m.notes.reduce((t, [, len]) => t + len + m.gap, 0);
