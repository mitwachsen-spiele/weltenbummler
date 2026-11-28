// Modelle der Tiere der Wolkenwelt, nur im Welt-Paket der Wolkenwelt (Teile wie in `front.ts`: vorn, rechts, unten,
// Länge, Breite, Höhe, Farbe, oben). Nach dem Plan docs/games/wolkenwelt.md (Teil C), erster Teil: Wolkenalpaka,
// Flamingo, Ara, Einhornfohlen. Rund, aus wenigen Quadern, pastellig, kein Rot und kein Aktionsgold, das Hörnchen des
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
};

/** Die Modelle der Tiere der Wolkenwelt fein (Grundform, Zusatzteile, Muster); die Grundform allein bleibt `WOLKEN_MODELS` */
export const WOLKEN_FINE_MODELS = {} as Record<WolkenSpeciesId, readonly Part[]>;
for (const id of Object.keys(WOLKEN_MODELS) as WolkenSpeciesId[]) {
  const { by, extra } = WOLKEN_ANIMAL_FINE[id];
  WOLKEN_FINE_MODELS[id] = dress([...WOLKEN_MODELS[id], ...extra], by);
}
