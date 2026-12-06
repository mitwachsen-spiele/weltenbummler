// Modelle der acht Arten der Lava-Welt, nur im Welt-Paket der Lava-Welt (Teile wie in `front.ts`: vorn, rechts, unten,
// Länge, Breite, Höhe, Farbe, oben). Nach dem Entwurf (Teil C, Plan docs/games/lavawelt.md, Aufgabe 3 von #96) und seit
// #125 Aufgabe 5 („Halb und halb“): vier Tiere, die Wärme mögen, Wasserschwein (runder Klotz in Karamell, kleine Ohren,
// schläfrige Augen), Badeäffchen (graubraunes Fell, rundes Gesicht in Apricot, ein Dampfwölkchen auf dem Kopf),
// Gürteltier (Panzer aus runden Bändern in Basaltgrau mit Fugen in Bernstein, rosa Nasenspitze), Glutschnecke
// (hellgrün, Haus aus Basalt mit einer Spirale in Bernstein, die weich glimmt wie ein Nachtlicht; Fühler mit runden
// Knubbeln), und vier freundliche Wesen aus Lava-Stoff: Glutklecks (ein Honigtropfen mit Knopfaugen, unten breit, oben
// eine kleine Spitze, die weich glimmt; ein cremefarbener Glanztropfen statt Funken), Dampfpuffchen (ein weißes
// Wölkchen, das schwebt, mit apricotfarbenen Bäckchen), Bernsteinkäfer (zwei glänzende Flügeldecken wie Bonbons in
// Bernstein, Kopf in Karamell, Fühler mit Knubbeln) und Bimsschäfchen (ein flauschiger, ganz leichter Stein in hellem
// Bimsgrau mit Gesicht, Poren an den Seiten). Alle rund, aus wenigen Quadern, große Augen mit Glanzpunkt; keine Zähne,
// Stacheln oder Zacken, kein Aktionsgold, kein Auge leuchtet (Rot und Feuer sind seit #137 in der Lava-Welt erlaubt). Leuchten dürfen
// nur kompakte Teile: die Spirale im Haus der Schnecke und die Spitze des Glutkleckses. Die Grundform `LAVA_MODELS`
// ist der Umriss von „Noch nicht“ und der Leiste (`WorldPack.outlines`); fein (Muster je Material und ein paar
// Zusatzquader in der Hülle) sind `LAVA_FINE_MODELS`; Wasserschwein und Badeäffchen sitzen im warmen Becken
// (`LAVA_BATHING`, `Species.roost`). Der Kern kennt Name, Ton und Gangart (`LAVA_SPECIES` in
// src/data/games/mitwachsen-lava.ts); die Modelle trägt die Spielseite ein, wenn das Paket ankommt.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import type { LavaSpeciesId } from '../../mitwachsen-lava';

/** Farben der Arten der Lava-Welt (eine Quelle für Modelle und Tests) */
export const LAVA_ANIMAL_COLORS = {
  eye: '#2b2420',
  caramel: '#c98a4e',
  caramelTop: '#d89c62',
  snout: '#a8703e',
  band: '#6b6460',
  bandTop: '#7f7772',
  amber: '#e2a14c',
  skin: '#c9b3a0',
  pink: '#f0b2b0',
  slug: '#a8d88a',
  slugTop: '#bde6a2',
  shell: '#5a4a42',
  shellTop: '#6c5a50',
  glow: '#ffc06a', // die Spirale im Haus der Schnecke (weiches Leuchten)
  monkey: '#9a8a7c',
  monkeyTop: '#ab9b8d',
  monkeyDark: '#7e6f63',
  apricot: '#f5c49a',
  steam: '#ffffff',
  orange: '#f29a3a', // die Orange auf dem Kopf eines Wasserschweins (Orange)
  orangeTop: '#f7b05a',
  leaf: '#6fae4a',
  // Glutklecks: Honig wie die Block-Lava (unten tiefer, oben heller), Spitze in Vanille (glimmt weich), Glanz in Creme
  honeyDeep: '#f7a43a',
  honey: '#ffbf3c',
  honeyTop: '#ffd27a',
  tip: '#ffdf86',
  cream: '#fff3d6',
  smile: '#8a4a1e',
  // Dampfpuffchen: weißer Dampf (nie grau), Schatten wie der Dampf der Welt, Bäckchen in Apricot
  puff: '#ffffff',
  puffShade: '#e8eef4',
  // Bernsteinkäfer: Flügeldecken in Bernstein wie ein Bonbon, dunkle Naht, Kopf und Beine in Karamellbraun
  beetle: '#e8a040',
  beetleTop: '#f2b85a',
  seam: '#6a4426',
  head: '#8a5a34',
  headTop: '#9a6a40',
  // Bimsschäfchen: Wolle aus hellem Bimsstein, Poren etwas dunkler, Gesicht und Beine warmgrau
  pumice: '#e6dccb',
  pumiceTop: '#f1e9da',
  pore: '#cbbda6',
  face: '#9a8a7e',
  faceTop: '#a99a8e',
  leg: '#7a6c62',
} as const;
const C = LAVA_ANIMAL_COLORS;

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Panzer des Gürteltiers: vier runde Bänder hintereinander, die äußeren niedriger, dazwischen Fugen in Bernstein */
const BANDS = [0.16, 0.2, 0.2, 0.16] as const;
/** Die drei Beinpaare des Bernsteinkäfers (vorn) */
const LEGS = [0.08, -0.02, -0.12] as const;

/** Grundform je Art der Lava-Welt (wie es läuft, hüpft oder schwebt; vorn ist +x) */
export const LAVA_MODELS: Record<LavaSpeciesId, readonly Part[]> = {
  wasserschwein: [
    ...both([0.1, -0.16, 0, 0.09, 0.08, 0.1, C.snout]), // vier kurze Beine
    ...both([-0.22, -0.16, 0, 0.09, 0.08, 0.1, C.snout]),
    [-0.3, -0.2, 0.08, 0.52, 0.4, 0.3, C.caramel, C.caramelTop], // großer, runder Klotz
    [0.14, -0.14, 0.18, 0.24, 0.28, 0.24, C.caramel, C.caramelTop], // Kopf
    [0.38, -0.1, 0.2, 0.06, 0.2, 0.12, C.snout], // breite Schnauze
    ...both([0.18, -0.13, 0.42, 0.06, 0.04, 0.05, C.snout]), // kleine Ohren
    ...eyes(0.38, 0.14, 0.33, 0.04, 0.03, 0.05, C.eye), // schläfrig: flach
  ],
  badeaeffchen: [
    ...both([0.04, -0.1, 0, 0.07, 0.07, 0.1, C.monkeyDark]), // Beine
    [-0.14, -0.13, 0.1, 0.28, 0.26, 0.24, C.monkey, C.monkeyTop], // Wollknäuel
    ...both([0, -0.17, 0.14, 0.07, 0.04, 0.16, C.monkeyDark]), // Arme
    [-0.02, -0.13, 0.34, 0.24, 0.26, 0.22, C.monkey, C.monkeyTop], // Kopf
    [0.22, -0.09, 0.36, 0.03, 0.18, 0.16, C.apricot], // rundes Gesicht in Apricot
    ...both([0.04, -0.16, 0.44, 0.06, 0.03, 0.06, C.apricot]), // Ohren
    [0.02, -0.07, 0.56, 0.14, 0.14, 0.06, C.steam], // Dampfwölkchen auf dem Kopf
    [0.05, -0.04, 0.62, 0.08, 0.08, 0.04, C.steam],
    [-0.22, -0.03, 0.14, 0.08, 0.06, 0.06, C.monkeyDark], // Stummelschwanz
    ...eyes(0.25, 0.09, 0.46, 0.04, 0.04, 0.05, C.eye),
  ],
  guerteltier: [
    ...both([0.06, -0.1, 0, 0.06, 0.06, 0.07, C.skin]), // Beinchen
    ...both([-0.14, -0.1, 0, 0.06, 0.06, 0.07, C.skin]),
    ...BANDS.map((h, i): Part => [-0.22 + i * 0.1, -0.14, 0.06, 0.08, 0.28, h, C.band, C.bandTop]), // Panzer
    ...[0, 1, 2].map((i): Part => [-0.14 + i * 0.1, -0.13, 0.08, 0.02, 0.26, 0.17, C.amber]), // Fugen dazwischen
    [0.16, -0.07, 0.08, 0.12, 0.14, 0.12, C.skin], // Kopf
    [0.28, -0.035, 0.09, 0.06, 0.07, 0.06, C.skin], // Schnäuzchen
    [0.34, -0.025, 0.1, 0.02, 0.05, 0.04, C.pink], // rosa Nasenspitze, rund
    ...both([0.18, -0.07, 0.2, 0.04, 0.03, 0.05, C.skin]), // Öhrchen
    [-0.34, -0.03, 0.06, 0.12, 0.06, 0.05, C.band], // kurzer Schwanz
    ...eyes(0.28, 0.07, 0.15, 0.03, 0.03, 0.025, C.eye),
  ],
  glutschnecke: [
    [-0.22, -0.08, 0, 0.5, 0.16, 0.08, C.slug, C.slugTop], // weicher Fuß
    [0.16, -0.07, 0.08, 0.12, 0.14, 0.16, C.slug, C.slugTop], // Kopf
    ...both([0.2, -0.05, 0.24, 0.02, 0.02, 0.1, C.slug]), // Fühler
    ...both([0.19, -0.06, 0.34, 0.04, 0.04, 0.04, C.slugTop]), // runde Knubbel daran
    [-0.2, -0.12, 0.08, 0.3, 0.24, 0.24, C.shell, C.shellTop], // Haus aus Basalt
    [-0.15, -0.09, 0.32, 0.2, 0.18, 0.06, C.shell, C.shellTop], // oben rund
    ...both([-0.13, -0.13, 0.14, 0.14, 0.01, 0.12, C.glow]), // Spirale in Bernstein an beiden Seiten
    ...eyes(0.28, 0.07, 0.17, 0.03, 0.03, 0.025, C.eye),
  ],
  glutklecks: [
    [-0.2, -0.2, 0, 0.4, 0.4, 0.16, C.honeyDeep, C.honey], // unten breit wie ein Tropfen, der aufsitzt
    [-0.16, -0.16, 0.16, 0.32, 0.32, 0.14, C.honey, C.honeyTop],
    [-0.1, -0.1, 0.3, 0.2, 0.2, 0.1, C.honey, C.honeyTop],
    [-0.05, -0.05, 0.4, 0.1, 0.1, 0.06, C.tip], // kleine runde Spitze, glimmt weich
    [0.16, -0.04, 0.165, 0.012, 0.08, 0.015, C.smile], // kleines Lächeln, ohne Zähne
    ...eyes(0.16, 0.16, 0.19, 0.05, 0.06, 0.035, C.eye), // Knopfaugen
  ],
  dampfpuffchen: [
    [-0.2, -0.2, 0.12, 0.4, 0.4, 0.24, C.puff, C.puff], // runder Bausch, schwebt über dem Boden
    ...both([-0.12, -0.28, 0.16, 0.24, 0.08, 0.16, C.puffShade, C.puff]), // Bäusche an den Seiten
    [-0.28, -0.12, 0.16, 0.08, 0.24, 0.14, C.puffShade, C.puff], // Bausch hinten
    [-0.12, -0.12, 0.36, 0.24, 0.24, 0.08, C.puff], // Bausch oben
    ...both([0.2, -0.17, 0.2, 0.01, 0.05, 0.03, C.apricot]), // Bäckchen
    ...eyes(0.2, 0.2, 0.24, 0.05, 0.06, 0.06, C.eye),
  ],
  bernsteinkaefer: [
    ...LEGS.flatMap((f) => both([f, -0.17, 0, 0.04, 0.04, 0.06, C.head])), // sechs Beinchen
    ...both([-0.22, -0.17, 0.06, 0.36, 0.16, 0.16, C.beetle, C.beetleTop]), // zwei Flügeldecken wie Bonbons
    [-0.22, -0.01, 0.06, 0.36, 0.02, 0.15, C.seam], // Naht dazwischen
    [0.14, -0.1, 0.06, 0.12, 0.2, 0.12, C.head, C.headTop], // Kopf
    ...both([0.24, -0.07, 0.18, 0.02, 0.02, 0.08, C.head]), // Fühler
    ...both([0.23, -0.08, 0.26, 0.04, 0.04, 0.04, C.beetleTop]), // runde Knubbel daran
    ...eyes(0.26, 0.1, 0.1, 0.035, 0.04, 0.03, C.eye),
  ],
  bimsschaefchen: [
    ...both([0.1, -0.12, 0, 0.06, 0.06, 0.1, C.leg]), // vier Beinchen
    ...both([-0.16, -0.12, 0, 0.06, 0.06, 0.1, C.leg]),
    [-0.24, -0.18, 0.1, 0.44, 0.36, 0.26, C.pumice, C.pumiceTop], // flauschiger, leichter Stein
    [-0.16, -0.12, 0.36, 0.28, 0.24, 0.06, C.pumiceTop], // Wolle obenauf
    [0.16, -0.1, 0.16, 0.16, 0.2, 0.18, C.face, C.faceTop], // Kopf
    ...both([0.2, -0.16, 0.26, 0.06, 0.06, 0.03, C.face]), // Öhrchen
    [0.16, -0.08, 0.34, 0.1, 0.16, 0.04, C.pumiceTop], // Wollkäppchen
    [-0.3, -0.04, 0.24, 0.06, 0.08, 0.08, C.pumiceTop], // Stummelschwanz
    ...eyes(0.32, 0.1, 0.24, 0.04, 0.04, 0.03, C.eye),
  ],
};

type LavaFine = { readonly by: Dress; readonly extra: readonly Part[] };
const FELL = { skin: 'fell' } as const;
const LACK = { skin: 'lack' } as const;
const all = (colors: readonly string[], how: Dress[string]): Dress => Object.fromEntries(colors.map((c) => [c, how]));

/**
 * Feinheit je Art der Lava-Welt: Fell (Wasserschwein, Badeäffchen, Gürteltier an Kopf und Beinen, die Wolle des
 * Bimsschäfchens), Panzer, Schneckenhaus, Flügeldecken und der Glutklecks glänzen (Lack), das Dampfpuffchen ist weich
 * wie Schnee; leuchten dürfen nur die Spirale im Haus der Schnecke und die Spitze des Glutkleckses (`halo`, kompakt);
 * dazu kleine Zusatzquader in der Hülle (Nasenlöcher, Ohren innen, Glanz, Poren), die ihr Teil berühren und in nichts
 * stecken
 */
export const LAVA_ANIMAL_FINE: Readonly<Record<LavaSpeciesId, LavaFine>> = {
  wasserschwein: {
    by: all([C.caramel, C.caramelTop, C.snout], FELL),
    extra: both([0.44, -0.07, 0.27, 0.005, 0.03, 0.02, C.eye, null, 'f']), // Nasenlöcher
  },
  badeaeffchen: {
    by: all([C.monkey, C.monkeyTop, C.monkeyDark], FELL),
    extra: both([0.25, -0.03, 0.4, 0.005, 0.02, 0.02, C.monkeyDark, null, 'f']), // Nasenlöcher
  },
  guerteltier: {
    by: { ...all([C.band, C.bandTop], LACK), [C.skin]: FELL },
    extra: both([0.2, -0.075, 0.21, 0.02, 0.005, 0.03, C.pink, null, 'r']), // Öhrchen innen rosa
  },
  glutschnecke: {
    by: { ...all([C.shell, C.shellTop], LACK), ...all([C.slug, C.slugTop], LACK), [C.glow]: { halo: true } },
    extra: both([-0.09, -0.135, 0.18, 0.06, 0.005, 0.04, C.shell]), // Mitte der Spirale, dunkel
  },
  glutklecks: {
    by: { ...all([C.honeyDeep, C.honey, C.honeyTop], LACK), [C.tip]: { halo: true } },
    extra: [[0.06, -0.16, 0.3, 0.06, 0.05, 0.005, C.cream]], // cremefarbener Glanztropfen (keine Funken)
  },
  dampfpuffchen: {
    by: all([C.puff, C.puffShade], { skin: 'schnee' }),
    extra: [[-0.05, -0.05, 0.44, 0.1, 0.1, 0.04, C.puff]], // ein Hauch obenauf
  },
  bernsteinkaefer: {
    by: { ...all([C.beetle, C.beetleTop], LACK), ...all([C.head, C.headTop], LACK) },
    extra: both([-0.06, -0.13, 0.22, 0.06, 0.04, 0.005, C.cream]), // Glanz auf den Flügeldecken
  },
  bimsschaefchen: {
    by: { ...all([C.pumice, C.pumiceTop], FELL), ...all([C.face, C.faceTop], FELL) },
    extra: both([-0.1, -0.185, 0.2, 0.06, 0.005, 0.04, C.pore]), // Poren an den Seiten
  },
};

/** Die Modelle der Arten der Lava-Welt fein (Grundform, Zusatzteile, Muster); die Grundform allein bleibt `LAVA_MODELS` */
export const LAVA_FINE_MODELS = {} as Record<LavaSpeciesId, readonly Part[]>;
for (const id of Object.keys(LAVA_MODELS) as LavaSpeciesId[]) {
  const { by, extra } = LAVA_ANIMAL_FINE[id];
  LAVA_FINE_MODELS[id] = dress([...LAVA_MODELS[id], ...extra], by);
}

/**
 * Im warmen Becken sitzen (#125 Aufgabe 5, Tierleben A, `Species.roost`): das feine Modell ohne Beine (Teile, die am
 * Boden beginnen), so weit gesenkt, dass der Bauch auf dem Sitzplatz aufliegt; den Rest verdeckt das Wasser
 */
export const bathe = (parts: readonly Part[]): Part[] => {
  const body = parts.filter((p) => p[2] > 1e-6);
  const low = Math.min(...body.map((p) => p[2]));
  return body.map(([f, r, z, ...rest]): Part => [f, r, z - low, ...rest]);
};

/** Das zweite Wasserschwein mit der Orange: das feine Modell, obenauf rund die Orange mit einem Blättchen */
const ORANGE_PIG: readonly Part[] = [
  ...LAVA_FINE_MODELS.wasserschwein,
  ...dress(
    [
      [0.2, -0.06, 0.42, 0.12, 0.12, 0.1, C.orange, C.orangeTop],
      [0.22, -0.04, 0.52, 0.08, 0.08, 0.02, C.orangeTop],
      [0.25, -0.015, 0.54, 0.03, 0.03, 0.03, C.leaf],
    ],
    all([C.orange, C.orangeTop], LACK),
  ),
];

/**
 * Das zweite Wasserschwein trägt eine kleine Orange auf dem Kopf (Entwurf Teil C; `Species.dressed`): rund, mit einem
 * Blättchen obenauf, fein wie die Art. Auch im warmen Becken (`roost`, #125 Aufgabe 5): Es badet mit der Orange, so
 * erkennt man es, bevor man es findet
 */
export const LAVA_DRESSED = {
  wasserschwein: { n: 2, parts: ORANGE_PIG, roost: bathe(ORANGE_PIG) },
} as const satisfies Partial<Record<LavaSpeciesId, { n: number; parts: readonly Part[]; roost?: readonly Part[] }>>;

const SHINE = '#ffffff';
/**
 * Ein Tier eingerollt im Schlaf (Aufgabe 10, `Species.curled`): flach und rund geduckt, der Kopf nah am Bauch (halb so
 * hoch, vorn eingezogen), die Augen zu (schmale Striche, kein Glanzpunkt). Aus dem feinen Modell der Art
 */
export const curl = (parts: readonly Part[]): Part[] =>
  parts
    .filter((p) => !(p[6] === SHINE && p[8] && p[3] * p[4] * p[5] < 0.001)) // kein Glanzpunkt in geschlossenen Augen
    .map(([f, r, z, w, d, h, ...rest]): Part => {
      const eye = rest[0] === C.eye && !!rest[2];
      return [f * 0.7, r, z * 0.5 + (eye ? h * 0.25 : 0), w * 0.8, d, eye ? Math.min(h, 0.015) : h * 0.6, ...rest];
    });

/** Wasserschwein und Badeäffchen im warmen Becken am Glutsee */
export const LAVA_BATHING = {
  wasserschwein: bathe(LAVA_FINE_MODELS.wasserschwein),
  badeaeffchen: bathe(LAVA_FINE_MODELS.badeaeffchen),
} as const satisfies Partial<Record<LavaSpeciesId, readonly Part[]>>;

/** Die acht Arten eingerollt im Schlaf (zur guten Nacht auf dem warmen Stein, mitwachsen-lava-nacht-look.ts) */
export const LAVA_CURLED = {} as Record<LavaSpeciesId, readonly Part[]>;
for (const id of Object.keys(LAVA_FINE_MODELS) as LavaSpeciesId[]) LAVA_CURLED[id] = curl(LAVA_FINE_MODELS[id]);
