// Modelle der Tiere der Wolkenwelt, nur im Welt-Paket der Wolkenwelt (Teile wie in `front.ts`: vorn, rechts, unten,
// Länge, Breite, Höhe, Farbe, oben). Nach dem Plan docs/games/wolkenwelt.md (Teil C), erster Teil: Wolkenalpaka,
// Flamingo, Ara, Einhornfohlen; zweiter Teil (Lieferung 5): Pfau mit Rad in den Bändern des Regenbogens,
// Regenbogenfalter mit Flügeln in Pastellstreifen, Wolkenkätzchen mit Wolkenbausch als Schwanz, Sternkäfer mit
// lavendelfarbenem Panzer und fünf Punkten in Vanille. Rund, aus wenigen Quadern, pastellig, kein Rot und kein Aktionsgold, das Hörnchen des
// Fohlens rund (keine Spitze). Die Grundform `WOLKEN_MODELS` ist der Umriss von „Noch nicht“ und der Leiste
// (`WorldPack.outlines`); fein (Muster je Material und ein paar Zusatzquader in der Hülle) sind `WOLKEN_FINE_MODELS`.
// Der Kern kennt Name, Ton und Gangart (`WOLKEN_SPECIES` in mitwachsen-wolken.ts); die Modelle trägt die Spielseite ein,
// wenn das Paket ankommt (`addModels`).
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import { RAINBOW_SOFT, type WolkenSpeciesId } from '../../mitwachsen-wolken';

const EYE = '#2b3a52';
const PINK = '#f6c1d1';
const FLEECE = '#f7f4ee';
const WHITE = '#fbfbff';
const FLAMINGO = '#f5a3c0';
const BLUE = '#3fa7e0';
const VANILLA = '#ffe9a8';
const BEAK = '#e8e2d0';
const PEACOCK = '#3f7fd0';
const PEACOCK_TOP = '#5b94dc';
const STAR = '#fff6c2';
const MOTH = '#2b3a52';
const KITTEN = '#eef1f6';
const SHELL = '#cdb8f0';
const SHELL_TOP = '#dccbf5';
const BUG = '#9f8bd0';
/** Rad des Pfaus: sieben flache Fächer nebeneinander, die mittleren höher (Höhe je Fächer) */
const FANS = [0.3, 0.42, 0.52, 0.56, 0.52, 0.42, 0.3] as const;
const FAN = { back: -0.24, deep: 0.03, wide: 0.08, foot: 0.14 } as const;
const fanY = (i: number) => -0.28 + i * FAN.wide;

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Grundform je Tier der Wolkenwelt (wie es läuft oder hüpft; vorn ist +x) */
export const WOLKEN_MODELS: Record<WolkenSpeciesId, readonly Part[]> = {
  wolkenalpaka: [
    ...both([0.12, -0.15, 0, 0.09, 0.08, 0.15, '#e9e4da']), // vier kurze Beine
    ...both([-0.2, -0.15, 0, 0.09, 0.08, 0.15, '#e9e4da']),
    [-0.26, -0.17, 0.14, 0.48, 0.34, 0.3, FLEECE, '#ffffff'], // Kastenkörper, Fell
    [-0.34, -0.06, 0.32, 0.08, 0.12, 0.1, FLEECE], // Schwanzbausch
    [0.12, -0.09, 0.42, 0.18, 0.18, 0.26, FLEECE], // langer Hals
    [0.14, -0.12, 0.64, 0.26, 0.24, 0.22, FLEECE, '#ffffff'], // Kopf
    [0.4, -0.07, 0.65, 0.06, 0.14, 0.09, '#f1e2d8'], // Schnauze
    [0.2, -0.1, 0.86, 0.16, 0.2, 0.07, '#ffffff'], // Ponybausch
    ...both([0.18, -0.13, 0.86, 0.05, 0.05, 0.11, FLEECE]), // spitze Ohren
    ...eyes(0.4, 0.12, 0.75, 0.045, 0.05, 0.04, EYE),
  ],
  flamingo: [
    ...both([-0.02, -0.06, 0, 0.04, 0.03, 0.3, '#e88aab']), // zwei dünne Beine
    [-0.2, -0.12, 0.3, 0.32, 0.24, 0.22, FLAMINGO, '#f8b8cf'], // Tropfenkörper
    [-0.28, -0.07, 0.4, 0.08, 0.14, 0.1, FLAMINGO], // Schwanzfedern
    [0.08, -0.04, 0.52, 0.08, 0.08, 0.14, FLAMINGO], // S-Hals aus drei Quadern
    [0.02, -0.04, 0.66, 0.08, 0.08, 0.12, FLAMINGO],
    [0.06, -0.04, 0.78, 0.08, 0.08, 0.06, FLAMINGO],
    [0.04, -0.06, 0.84, 0.16, 0.12, 0.12, FLAMINGO, '#f8b8cf'], // Kopf
    [0.2, -0.03, 0.85, 0.06, 0.06, 0.07, '#fbe3ea'], // gebogener Schnabel, hell
    [0.26, -0.025, 0.82, 0.03, 0.05, 0.06, EYE], // dunkle Schnabelspitze
    ...eyes(0.2, 0.06, 0.9, 0.035, 0.035, 0.025, EYE),
  ],
  ara: [
    ...both([0.0, -0.08, 0, 0.06, 0.05, 0.05, '#8a8f96']), // Füßchen
    [-0.12, -0.12, 0.05, 0.24, 0.24, 0.32, BLUE, '#5bb8ea'], // runder Körper
    [-0.08, -0.14, 0.12, 0.18, 0.02, 0.2, '#2f8fc8'], // Flügel an den Seiten
    [-0.08, 0.12, 0.12, 0.18, 0.02, 0.2, '#2f8fc8'],
    [-0.38, -0.03, 0.08, 0.26, 0.06, 0.06, '#2f8fc8'], // langer Schwanz
    [-0.08, -0.1, 0.37, 0.22, 0.2, 0.2, BLUE, '#5bb8ea'], // Kopf
    [0.14, -0.04, 0.42, 0.07, 0.08, 0.1, BEAK], // Hakenschnabel
    [0.17, -0.03, 0.38, 0.04, 0.06, 0.04, '#b9b2a0'],
    ...eyes(0.14, 0.1, 0.48, 0.035, 0.035, 0.04, EYE),
  ],
  einhornfohlen: [
    ...both([0.1, -0.13, 0.04, 0.08, 0.08, 0.16, WHITE]), // Beine
    ...both([-0.18, -0.13, 0.04, 0.08, 0.08, 0.16, WHITE]),
    ...both([0.1, -0.13, 0, 0.08, 0.08, 0.04, PINK]), // rosa Hufe
    ...both([-0.18, -0.13, 0, 0.08, 0.08, 0.04, PINK]),
    [-0.24, -0.14, 0.2, 0.44, 0.28, 0.24, WHITE, '#ffffff'], // Pony-Körper
    [0.12, -0.08, 0.42, 0.14, 0.16, 0.24, WHITE], // Hals
    [0.14, -0.11, 0.56, 0.26, 0.22, 0.22, WHITE, '#ffffff'], // Kopf
    [0.4, -0.08, 0.57, 0.05, 0.16, 0.1, '#f6e9ef'], // Schnauze
    ...both([0.18, -0.1, 0.78, 0.05, 0.04, 0.07, WHITE]), // Ohren
    [0.28, -0.035, 0.78, 0.07, 0.07, 0.06, VANILLA], // rundes Hörnchen, zwei Stufen, keine Spitze
    [0.29, -0.025, 0.84, 0.05, 0.05, 0.05, VANILLA],
    [0.16, -0.04, 0.78, 0.08, 0.08, 0.05, RAINBOW_SOFT[0]], // Mähne in den sechs Bändern
    [0.08, -0.04, 0.7, 0.06, 0.08, 0.08, RAINBOW_SOFT[1]],
    [0.06, -0.04, 0.6, 0.06, 0.08, 0.08, RAINBOW_SOFT[2]],
    [0.06, -0.04, 0.5, 0.06, 0.08, 0.08, RAINBOW_SOFT[3]],
    [0.06, -0.04, 0.44, 0.06, 0.08, 0.06, RAINBOW_SOFT[4]],
    [-0.3, -0.04, 0.26, 0.06, 0.08, 0.14, RAINBOW_SOFT[5]], // Schweif
    ...eyes(0.4, 0.11, 0.68, 0.045, 0.05, 0.05, EYE),
  ],
  pfau: [
    ...both([0.0, -0.06, 0, 0.04, 0.03, 0.14, '#8a8f96']), // zwei Beine
    [-0.16, -0.12, 0.14, 0.3, 0.24, 0.26, PEACOCK, PEACOCK_TOP], // Körper
    [0.08, -0.05, 0.4, 0.08, 0.1, 0.12, PEACOCK], // Hals
    [0.06, -0.07, 0.52, 0.14, 0.14, 0.12, PEACOCK, PEACOCK_TOP], // kleiner Kopf
    [0.2, -0.025, 0.55, 0.05, 0.05, 0.04, BEAK], // Schnabel
    ...[0, 1, 2].map((i): Part => [0.08 + i * 0.04, -0.015, 0.64, 0.02, 0.03, 0.06, PEACOCK_TOP]), // Krönchen: drei Punkte
    ...eyes(0.2, 0.07, 0.58, 0.03, 0.03, 0.02, EYE),
    // hinten das Rad aus sieben flachen Fächern in den Bändern des Regenbogens
    ...FANS.map((h, i): Part => [FAN.back, fanY(i), FAN.foot, FAN.deep, FAN.wide, h, RAINBOW_SOFT[i % 6]!]),
  ],
  regenbogenfalter: [
    [-0.12, -0.03, 0.3, 0.24, 0.06, 0.06, MOTH], // schmaler Körper, er schwebt tief über den Blüten
    [0.12, -0.035, 0.3, 0.06, 0.07, 0.07, MOTH], // Kopf
    ...both([0.16, -0.03, 0.37, 0.02, 0.01, 0.08, MOTH]), // Fühler
    // vier flache Flügel, je in drei Pastellstreifen: vorn Rosa, Pfirsich, Gelb; hinten Grün, Blau, Lila
    ...[0, 1, 2].flatMap((i) => both([-0.02, -0.25 + i * 0.075, 0.33, 0.16, 0.075, 0.02, RAINBOW_SOFT[i]!])),
    ...[0, 1, 2].flatMap((i) => both([-0.16, -0.21 + i * 0.06, 0.33, 0.14, 0.06, 0.02, RAINBOW_SOFT[3 + i]!])),
    ...eyes(0.18, 0.035, 0.32, 0.02, 0.02, 0.01, EYE),
  ],
  wolkenkaetzchen: [
    ...both([0.08, -0.12, 0, 0.07, 0.07, 0.08, KITTEN]), // vier Stummelbeine
    ...both([-0.16, -0.12, 0, 0.07, 0.07, 0.08, KITTEN]),
    [-0.2, -0.14, 0.08, 0.36, 0.28, 0.22, KITTEN, '#ffffff'], // runder Körper
    [0.1, -0.13, 0.22, 0.24, 0.26, 0.22, KITTEN, '#ffffff'], // Kopf
    ...both([0.16, -0.12, 0.44, 0.08, 0.07, 0.06, KITTEN]), // zwei runde Ohren
    [0.34, -0.02, 0.3, 0.02, 0.04, 0.03, PINK], // Näschen
    [-0.32, -0.08, 0.18, 0.12, 0.16, 0.14, '#ffffff'], // Wolkenbausch als Schwanz
    [-0.36, -0.05, 0.32, 0.08, 0.1, 0.08, '#ffffff'],
    ...eyes(0.34, 0.13, 0.34, 0.045, 0.05, 0.04, EYE),
  ],
  sternkaefer: [
    ...[0.06, -0.04, -0.14].flatMap((x) => both([x, -0.12, 0, 0.04, 0.03, 0.05, '#6b5b8a'])), // sechs Stummelbeine
    [-0.16, -0.12, 0.04, 0.3, 0.24, 0.12, SHELL, SHELL_TOP], // Panzer als halbe Kugel: unten breit
    [-0.12, -0.09, 0.16, 0.22, 0.18, 0.06, SHELL, SHELL_TOP], // oben die Kuppel
    [0.14, -0.06, 0.06, 0.08, 0.12, 0.08, BUG], // kleiner Kopf
    ...both([0.2, -0.04, 0.14, 0.02, 0.01, 0.06, BUG]), // Fühler
    ...eyes(0.22, 0.06, 0.1, 0.03, 0.03, 0.015, EYE),
  ],
};

type WolkenFine = { readonly by: Dress; readonly extra: readonly Part[] };
const FELL = { skin: 'fell' } as const;
const HAAR = { skin: 'haar' } as const;
const LACK = { skin: 'lack' } as const;
const all = (colors: readonly string[], how: Dress[string]): Dress => Object.fromEntries(colors.map((c) => [c, how]));

/**
 * Feinheit je Tier der Wolkenwelt: Fell (Alpaka, Fohlen), weiche Federn als Fell (Flamingo, Ara), die Mähne als Haar,
 * das Hörnchen leuchtet weich (`halo`, Vanille, kompakt); dazu kleine Zusatzquader in der Hülle (Zehen, Nasenlöcher,
 * Bauchfedern), die ihr Teil berühren und in nichts stecken
 */
export const WOLKEN_ANIMAL_FINE: Readonly<Record<WolkenSpeciesId, WolkenFine>> = {
  wolkenalpaka: {
    by: all([FLEECE, '#ffffff', '#e9e4da'], FELL),
    extra: [
      ...both([0.46, -0.04, 0.69, 0.005, 0.02, 0.02, '#c9a9a0', null, 'f']), // Nasenlöcher
      ...both([0.23, -0.12, 0.88, 0.005, 0.02, 0.06, PINK, null, 'f']), // Ohren innen rosa
    ],
  },
  flamingo: {
    by: all([FLAMINGO, '#f8b8cf'], FELL),
    extra: both([0.02, -0.06, 0, 0.04, 0.03, 0.012, '#e88aab']), // Zehen nach vorn
  },
  ara: {
    by: { ...all([BLUE, '#5bb8ea', '#2f8fc8'], FELL), [BEAK]: LACK },
    extra: [[0.12, -0.08, 0.1, 0.005, 0.16, 0.2, VANILLA, null, 'f']], // Bauch in Vanille
  },
  einhornfohlen: {
    by: { ...all([WHITE, '#ffffff'], FELL), ...all(RAINBOW_SOFT, HAAR), [VANILLA]: { halo: true } },
    extra: both([0.45, -0.05, 0.6, 0.005, 0.02, 0.02, '#d9b9c6', null, 'f']), // Nüstern
  },
  pfau: {
    by: { ...all([PEACOCK, PEACOCK_TOP], FELL), ...all(RAINBOW_SOFT, FELL), [STAR]: { halo: true } },
    // je Fächer vorn oben ein Auge in Hellgelb, es leuchtet weich (kompakt)
    extra: FANS.map((h, i): Part => [
      FAN.back + FAN.deep,
      fanY(i) + 0.02,
      FAN.foot + h - 0.08,
      0.005,
      0.04,
      0.04,
      STAR,
    ]),
  },
  regenbogenfalter: {
    by: { [MOTH]: FELL, ...all(RAINBOW_SOFT, LACK) },
    extra: [[-0.04, -0.03, 0.36, 0.02, 0.06, 0.005, '#3d4e68']], // heller Streif auf dem Rücken
  },
  wolkenkaetzchen: {
    by: all([KITTEN, '#ffffff'], FELL),
    extra: both([0.24, -0.11, 0.45, 0.005, 0.03, 0.04, PINK, null, 'f']), // Ohren innen rosa
  },
  sternkaefer: {
    by: { ...all([SHELL, SHELL_TOP], LACK), [BUG]: FELL },
    // fünf Punkte in Vanille oben auf der Kuppel (wie Sterne, ohne Leuchten)
    extra: (
      [
        [-0.09, -0.07],
        [-0.09, 0.03],
        [-0.03, -0.02],
        [0.03, -0.07],
        [0.03, 0.03],
      ] as const
    ).map(([x, y]): Part => [x, y, 0.22, 0.04, 0.04, 0.005, VANILLA]),
  },
};

/** Die Modelle der Tiere der Wolkenwelt fein (Grundform, Zusatzteile, Muster); die Grundform allein bleibt `WOLKEN_MODELS` */
export const WOLKEN_FINE_MODELS = {} as Record<WolkenSpeciesId, readonly Part[]>;
for (const id of Object.keys(WOLKEN_MODELS) as WolkenSpeciesId[]) {
  const { by, extra } = WOLKEN_ANIMAL_FINE[id];
  WOLKEN_FINE_MODELS[id] = dress([...WOLKEN_MODELS[id], ...extra], by);
}
