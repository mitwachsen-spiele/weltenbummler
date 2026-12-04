// Modelle der acht Tiere der Lava-Welt, nur im Welt-Paket der Lava-Welt (Teile wie in `front.ts`: vorn, rechts, unten,
// Länge, Breite, Höhe, Farbe, oben). Nach dem Entwurf (Teil C, Plan docs/games/lavawelt.md, Aufgabe 3 von #96):
// Wasserschwein (runder Klotz in Karamell, kleine Ohren, schläfrige Augen), Gürteltier (Panzer aus runden Bändern in
// Basaltgrau mit Fugen in Bernstein, rosa Nasenspitze), Glutschnecke (hellgrün, Haus aus Basalt mit einer Spirale in
// Bernstein, die weich glimmt wie ein Nachtlicht; Fühler mit runden Knubbeln), Kleiner Panda (Bernstein-Orange, kein Rot,
// cremeweißes Gesicht mit runden Wangenflecken, dicker Ringelschwanz in Orange und Braun), Glutküken (Federkugel in Gelb
// und Orange, Schopf aus drei runden Federkugeln, keine Flammenzungen, Schwänzchen aus Bernsteinkügelchen), Badeäffchen
// (graubraunes Fell, rundes Gesicht in Apricot, ein Dampfwölkchen auf dem Kopf), Kiwi (braune Federkugel mit langem,
// dünnem Schnabel, fast ohne Flügel), Langhals-Dino (Baby in Sandbeige mit hellem Bauch und runden braunen Flecken, nie
// Mint oder Türkis wie Glitzi). Alle rund, aus wenigen Quadern, große Augen mit Glanzpunkt; keine Zähne, Stacheln oder
// Zacken, kein Rot, kein Aktionsgold, kein Auge leuchtet. Leuchten darf nur die Spirale im Haus der Schnecke (kompakt).
// Die Grundform `LAVA_MODELS` ist der Umriss von „Noch nicht“ und der Leiste (`WorldPack.outlines`); fein (Muster je
// Material und ein paar Zusatzquader in der Hülle) sind `LAVA_FINE_MODELS`. Der Kern kennt Name, Ton und Gangart
// (`LAVA_SPECIES` in src/data/games/mitwachsen-lava.ts); die Modelle trägt die Spielseite ein, wenn das Paket ankommt.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import type { LavaSpeciesId } from '../../mitwachsen-lava';

/** Farben der Tiere der Lava-Welt (eine Quelle für Modelle und Tests) */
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
  fur: '#d97a30', // Bernstein-Orange des Pandas, kein Rot
  furTop: '#e48c42',
  cream: '#fbf1e0',
  paw: '#5a3826',
  ring: '#7a4a2a',
  chick: '#ffd66b',
  chickTop: '#ffe08a',
  chickOrange: '#ffab4a',
  beak: '#e8b86a',
  leg: '#d9924a',
  monkey: '#9a8a7c',
  monkeyTop: '#ab9b8d',
  monkeyDark: '#7e6f63',
  apricot: '#f5c49a',
  steam: '#ffffff',
  kiwi: '#8a6a4a',
  kiwiTop: '#9a7a58',
  kiwiBeak: '#e6d3a8',
  sand: '#e3cf9e',
  sandTop: '#ecdab0',
  belly: '#f5ead0',
  spot: '#a87a4e',
  orange: '#f29a3a', // die Orange auf dem Kopf eines Wasserschweins (Orange, nie Rot)
  orangeTop: '#f7b05a',
  leaf: '#6fae4a',
} as const;
const C = LAVA_ANIMAL_COLORS;

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Panzer des Gürteltiers: vier runde Bänder hintereinander, die äußeren niedriger, dazwischen Fugen in Bernstein */
const BANDS = [0.16, 0.2, 0.2, 0.16] as const;
/** Schwanz des Pandas: vier dicke Ringe nach hinten, abwechselnd Orange und Braun, leicht ansteigend */
const RINGS = [0, 1, 2, 3] as const;

/** Grundform je Tier der Lava-Welt (wie es läuft oder hüpft; vorn ist +x) */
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
  panda: [
    ...both([0.1, -0.12, 0, 0.07, 0.07, 0.12, C.paw]), // dunkle Beine
    ...both([-0.16, -0.12, 0, 0.07, 0.07, 0.12, C.paw]),
    [-0.22, -0.13, 0.1, 0.4, 0.26, 0.22, C.fur, C.furTop], // Körper
    [0.1, -0.13, 0.22, 0.24, 0.26, 0.22, C.fur, C.furTop], // Kopf
    [0.34, -0.08, 0.24, 0.03, 0.16, 0.08, C.cream], // weiße Schnauze
    ...both([0.34, -0.12, 0.25, 0.03, 0.03, 0.04, C.cream]), // runde Wangenflecken
    ...both([0.34, -0.11, 0.39, 0.03, 0.05, 0.03, C.cream]), // helle Brauen
    ...both([0.14, -0.13, 0.44, 0.07, 0.06, 0.07, C.fur]), // runde Ohren
    // dicker Ringelschwanz, abwechselnd Orange und Braun
    ...RINGS.map((i): Part => [-0.3 - i * 0.08, -0.06, 0.2 + i * 0.015, 0.08, 0.12, 0.12, i % 2 ? C.ring : C.fur]),
    ...eyes(0.34, 0.13, 0.32, 0.045, 0.05, 0.05, C.eye),
  ],
  glutkueken: [
    ...both([0, -0.06, 0, 0.04, 0.03, 0.06, C.leg]), // Beinchen
    [-0.14, -0.13, 0.06, 0.28, 0.26, 0.26, C.chick, C.chickTop], // Federkugel
    ...both([-0.08, -0.15, 0.12, 0.14, 0.02, 0.12, C.chickOrange]), // Flügelchen
    [0.02, -0.1, 0.32, 0.18, 0.2, 0.16, C.chick, C.chickTop], // Kopf
    [0.2, -0.03, 0.38, 0.05, 0.06, 0.04, C.beak], // Schnäbelchen
    // Schopf aus drei runden Federkugeln (keine Flammenzungen)
    [0.04, -0.03, 0.48, 0.05, 0.06, 0.05, C.chickOrange],
    [0.09, -0.03, 0.48, 0.05, 0.06, 0.08, C.chickTop],
    [0.14, -0.03, 0.48, 0.04, 0.06, 0.05, C.chickOrange],
    [-0.2, -0.03, 0.2, 0.06, 0.06, 0.06, C.amber], // Schwänzchen aus Bernsteinkügelchen
    [-0.25, -0.025, 0.25, 0.05, 0.05, 0.05, C.amber],
    ...eyes(0.2, 0.1, 0.42, 0.035, 0.035, 0.03, C.eye),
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
  kiwi: [
    ...both([0.02, -0.06, 0, 0.04, 0.03, 0.07, C.kiwiBeak]), // kleine Füße
    [-0.18, -0.14, 0.07, 0.32, 0.28, 0.26, C.kiwi, C.kiwiTop], // braune Kugel
    [0.08, -0.09, 0.22, 0.14, 0.18, 0.14, C.kiwi, C.kiwiTop], // Kopf
    [0.22, -0.015, 0.24, 0.2, 0.03, 0.03, C.kiwiBeak], // langer, dünner Schnabel (vorn stumpf)
    ...eyes(0.22, 0.09, 0.3, 0.03, 0.03, 0.025, C.eye),
  ],
  dino: [
    ...both([0.08, -0.14, 0, 0.1, 0.09, 0.16, C.sand]), // Stampfbeinchen
    ...both([-0.24, -0.14, 0, 0.1, 0.09, 0.16, C.sand]),
    [-0.3, -0.17, 0.14, 0.5, 0.34, 0.28, C.sand, C.sandTop], // dicker Bauch
    [0.2, -0.12, 0.16, 0.02, 0.24, 0.18, C.belly], // heller Bauch vorn
    [0.12, -0.07, 0.42, 0.12, 0.14, 0.18, C.sand], // langer Hals
    [0.16, -0.07, 0.6, 0.12, 0.14, 0.16, C.sand],
    [0.18, -0.09, 0.76, 0.22, 0.18, 0.14, C.sand, C.sandTop], // kleiner Kopf
    [-0.44, -0.07, 0.22, 0.14, 0.14, 0.12, C.sand], // Schwanz
    [-0.54, -0.05, 0.2, 0.1, 0.1, 0.08, C.sand],
    // runde braune Flecken oben und an den Seiten
    [-0.18, -0.1, 0.42, 0.08, 0.08, 0.015, C.spot],
    [0, 0.02, 0.42, 0.08, 0.07, 0.015, C.spot],
    ...both([-0.14, -0.175, 0.26, 0.08, 0.005, 0.07, C.spot]),
    ...eyes(0.4, 0.09, 0.82, 0.04, 0.04, 0.04, C.eye),
  ],
};

type LavaFine = { readonly by: Dress; readonly extra: readonly Part[] };
const FELL = { skin: 'fell' } as const;
const LACK = { skin: 'lack' } as const;
const all = (colors: readonly string[], how: Dress[string]): Dress => Object.fromEntries(colors.map((c) => [c, how]));

/**
 * Feinheit je Tier der Lava-Welt: Fell (Wasserschwein, Panda, Badeäffchen, Dino als weiche Haut), Federn als Fell
 * (Glutküken, Kiwi), Panzer und Schneckenhaus glänzen (Lack), die Spirale im Haus leuchtet weich (`halo`, kompakt); dazu
 * kleine Zusatzquader in der Hülle (Nasenlöcher, Nasen, Ohren innen), die ihr Teil berühren und in nichts stecken
 */
export const LAVA_ANIMAL_FINE: Readonly<Record<LavaSpeciesId, LavaFine>> = {
  wasserschwein: {
    by: all([C.caramel, C.caramelTop, C.snout], FELL),
    extra: both([0.44, -0.07, 0.27, 0.005, 0.03, 0.02, C.eye, null, 'f']), // Nasenlöcher
  },
  guerteltier: {
    by: { ...all([C.band, C.bandTop], LACK), [C.skin]: FELL },
    extra: both([0.2, -0.075, 0.21, 0.02, 0.005, 0.03, C.pink, null, 'r']), // Öhrchen innen rosa
  },
  glutschnecke: {
    by: { ...all([C.shell, C.shellTop], LACK), ...all([C.slug, C.slugTop], LACK), [C.glow]: { halo: true } },
    extra: both([-0.09, -0.135, 0.18, 0.06, 0.005, 0.04, C.shell]), // Mitte der Spirale, dunkel
  },
  panda: {
    by: { ...all([C.fur, C.furTop, C.ring], FELL), [C.cream]: FELL },
    extra: [[0.37, -0.025, 0.29, 0.005, 0.05, 0.03, C.eye, null, 'f']], // dunkles Näschen
  },
  glutkueken: {
    by: { ...all([C.chick, C.chickTop, C.chickOrange], FELL), [C.beak]: LACK },
    extra: [[0.14, -0.06, 0.12, 0.005, 0.12, 0.12, C.chickTop, null, 'f']], // helles Bäuchlein
  },
  badeaeffchen: {
    by: all([C.monkey, C.monkeyTop, C.monkeyDark], FELL),
    extra: both([0.25, -0.03, 0.4, 0.005, 0.02, 0.02, C.monkeyDark, null, 'f']), // Nasenlöcher
  },
  kiwi: {
    by: { ...all([C.kiwi, C.kiwiTop], FELL), [C.kiwiBeak]: LACK },
    extra: both([0.0, -0.145, 0.16, 0.1, 0.005, 0.08, C.kiwiTop, null, 'r']), // Flügelstummel, kaum zu sehen
  },
  dino: {
    by: all([C.sand, C.sandTop, C.belly], FELL),
    extra: both([0.4, -0.05, 0.78, 0.005, 0.02, 0.02, C.spot, null, 'f']), // Nasenlöcher
  },
};

/** Die Modelle der Tiere der Lava-Welt fein (Grundform, Zusatzteile, Muster); die Grundform allein bleibt `LAVA_MODELS` */
export const LAVA_FINE_MODELS = {} as Record<LavaSpeciesId, readonly Part[]>;
for (const id of Object.keys(LAVA_MODELS) as LavaSpeciesId[]) {
  const { by, extra } = LAVA_ANIMAL_FINE[id];
  LAVA_FINE_MODELS[id] = dress([...LAVA_MODELS[id], ...extra], by);
}

/**
 * Das zweite Wasserschwein trägt eine kleine Orange auf dem Kopf (Entwurf Teil C; `Species.dressed`): rund, mit einem
 * Blättchen obenauf, fein wie die Art
 */
export const LAVA_DRESSED = {
  wasserschwein: {
    n: 2,
    parts: [
      ...LAVA_FINE_MODELS.wasserschwein,
      ...dress(
        [
          [0.2, -0.06, 0.42, 0.12, 0.12, 0.1, C.orange, C.orangeTop],
          [0.22, -0.04, 0.52, 0.08, 0.08, 0.02, C.orangeTop],
          [0.25, -0.015, 0.54, 0.03, 0.03, 0.03, C.leaf],
        ],
        all([C.orange, C.orangeTop], LACK),
      ),
    ],
  },
} as const satisfies Partial<Record<LavaSpeciesId, { n: number; parts: readonly Part[] }>>;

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

/** Die acht Arten eingerollt im Schlaf (zur guten Nacht auf dem warmen Stein, mitwachsen-lava-nacht-look.ts) */
export const LAVA_CURLED = {} as Record<LavaSpeciesId, readonly Part[]>;
for (const id of Object.keys(LAVA_FINE_MODELS) as LavaSpeciesId[]) LAVA_CURLED[id] = curl(LAVA_FINE_MODELS[id]);
