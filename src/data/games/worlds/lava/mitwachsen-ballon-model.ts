// Modelle des Glutballons der Lava-Welt (#96, Aufgabe 6), nur im Welt-Paket der Lava-Welt (Teile wie in `front.ts`:
// vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): eine runde Hülle in Türkis und Weiß
// gestreift, darunter an vier Seilen ein Weidenkorb, zwischen Seilen und Hülle ein glimmender Glutstein statt einer
// Flamme (rund, dunkel, oben weich leuchtend wie eine Laterne: kein Feuer, keine Zungen, kein Rauch). Die Figur steht
// im Korb (ohne Beine, der Korb verdeckt sie), Glitzi sitzt auf dem Korbrand neben ihr (`BALLON_PERCH`, sein Modell
// bringt das Paket der Wolkenwelt als Mitfahrer, `RideBody.spare`). Varianten: goldener Korbrand bis zur ersten Fahrt
// (Aktionsgold: Hier geht es los), Wimpel mit drei Glutkugeln nach der Festfahrt (Aufgabe 10), Glutstein aus nach
// „Gute Nacht“, die Hülle kurz praller beim „Puff“. Dazu der Basaltkreis an beiden Halten und Pünktchen, der am Halt
// in der Bucht auf seinem Stein sitzt und grüßt (fünf Punkte, die nacheinander aufleuchten); beim Ereignis (Aufgabe
// 14) seine fünf Punkte ringsum auf dem Korb. Kein Rot, keine Zähne,
// keine Stacheln, alles rund.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Glutballon)

import type { Fine, Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { LAVA_COLORS } from './mitwachsen-lava';

/** Farben des Glutballons: Türkis und Weiß der Hülle, Weide, Seil, Glutstein (Stein dunkel, oben Honig-Orange) */
export const BALLON_COLORS = {
  teal: ['#3fb8ac', '#5fd0c4'] as const,
  white: ['#e6f4f2', '#f7fcfb'] as const,
  wicker: ['#a8743f', '#c99358'] as const,
  rim: ['#8a5c30', '#b07a45'] as const,
  rope: '#7a5c44',
  stone: LAVA_COLORS.knob,
  ember: ['#ff9a3a', '#ffc46b'] as const, // glimmt wie eine Laterne, Orange und Honig, nie Rot
  dark: ['#5a4438', '#6e5446'] as const, // Glutstein nach „Gute Nacht“
  basalt: ['#4a3a32', '#5c4a40'] as const,
  basaltRim: ['#3e302a', '#52423a'] as const,
};
const C = BALLON_COLORS;
const GOLDEN = [GOLD.side, GOLD.top] as const;

/** Feinheit: Hülle aus Stoff, Korb aus Holz (Weide), Seile aus Stoff, Stein ohne Muster, der Glutstein leuchtet weich */
const DRESS: Dress = {
  [C.teal[0]]: { skin: 'stoff' },
  [C.white[0]]: { skin: 'stoff' },
  [C.wicker[0]]: { skin: 'holz' },
  [C.rim[0]]: { skin: 'holz' },
  [C.rope]: { skin: 'stoff' },
  [C.ember[0]]: { halo: true },
  [C.dark[0]]: {}, // Glutstein nach „Gute Nacht“: Stein ohne Muster
  [GOLD.side]: {}, // Gold bleibt ohne Muster (wie am Schlitten)
};
const STEIN: Fine = {};

/**
 * Die Hülle als Schichten einer runden Birne (Höhe unten, Höhe, Halbbreite): unten schmal über dem Glutstein, in der
 * Mitte am breitesten, oben rund; die Schichten abwechselnd Türkis und Weiß (Streifen ringsum)
 */
const SLICES = [
  [1.15, 0.12, 0.22],
  [1.27, 0.15, 0.4],
  [1.42, 0.16, 0.55],
  [1.58, 0.18, 0.66],
  [1.76, 0.2, 0.72],
  [1.96, 0.2, 0.74],
  [2.16, 0.18, 0.7],
  [2.34, 0.15, 0.6],
  [2.49, 0.12, 0.45],
  [2.61, 0.08, 0.26],
] as const;
/** So weit sind die Ecken jeder Schicht abgeschnitten (Kreuz aus zwei Quadern: von oben fast rund) */
const ROUND = 0.7;

/** Die Hülle, um `k` größer (praller beim „Puff“), unten am Glutstein festgehalten */
function envelope(k: number): Part[] {
  return SLICES.flatMap(([z0, h, w], i): Part[] => {
    const [hw, z] = [w * k, 1.15 + (z0 - 1.15) * k];
    const [side, top] = i % 2 ? C.white : C.teal;
    return [
      [-hw, -hw * ROUND, z, 2 * hw, 2 * hw * ROUND, h * k, side, top],
      [-hw * ROUND, -hw, z, 2 * hw * ROUND, 2 * hw, h * k, side, top],
    ];
  });
}

/** Weidenkorb: Boden und vier Wände (die Figur steht darin), oben der Rand (golden bis zur ersten Fahrt) */
const basket = (gold: boolean): Part[] => {
  const rim = gold ? GOLDEN : C.rim;
  return [
    [-0.32, -0.32, 0, 0.64, 0.64, 0.06, ...C.wicker],
    [0.26, -0.32, 0.06, 0.06, 0.64, 0.38, ...C.wicker],
    [-0.32, -0.32, 0.06, 0.06, 0.64, 0.38, ...C.wicker],
    [-0.26, -0.32, 0.06, 0.52, 0.06, 0.38, ...C.wicker],
    [-0.26, 0.26, 0.06, 0.52, 0.06, 0.38, ...C.wicker],
    [-0.35, -0.35, 0.44, 0.7, 0.07, 0.06, ...rim], // Rand
    [-0.35, 0.28, 0.44, 0.7, 0.07, 0.06, ...rim],
    [-0.35, -0.28, 0.44, 0.07, 0.56, 0.06, ...rim],
    [0.28, -0.28, 0.44, 0.07, 0.56, 0.06, ...rim],
  ];
};

/** Vier Seile von den Ecken des Korbs zur Hülle */
const ROPES: readonly Part[] = [
  [0.27, 0.27, 0.5, 0.03, 0.03, 0.8, C.rope],
  [0.27, -0.3, 0.5, 0.03, 0.03, 0.8, C.rope],
  [-0.3, 0.27, 0.5, 0.03, 0.03, 0.8, C.rope],
  [-0.3, -0.3, 0.5, 0.03, 0.03, 0.8, C.rope],
];

/** Der Glutstein in seinem Halter unter der Öffnung der Hülle: rund, dunkel, oben glimmend (`lit`), sonst nur Stein */
const ember = (lit: boolean): Part[] => [
  [-0.16, -0.16, 0.98, 0.32, 0.32, 0.04, C.rope], // Halter
  [-0.1, -0.1, 1.02, 0.2, 0.2, 0.1, C.stone[0], C.stone[1], undefined, STEIN],
  [-0.07, -0.07, 1.12, 0.14, 0.14, 0.06, ...(lit ? C.ember : C.dark)],
];

/** Wimpel am Korb nach der Festfahrt: drei runde Glutkugeln auf Stoff (Aufgabe 10, Zeichen `glut`) */
const PENNANT: readonly Part[] = [
  [-0.36, 0.3, 0.5, 0.04, 0.04, 0.42, C.rope],
  [-0.34, 0.32, 0.7, 0.24, 0.015, 0.18, ...C.white],
  [-0.3, 0.336, 0.76, 0.06, 0.006, 0.06, ...C.ember],
  [-0.22, 0.336, 0.76, 0.06, 0.006, 0.06, ...C.ember],
  [-0.26, 0.336, 0.82, 0.06, 0.006, 0.06, ...C.ember],
];

/** Die Figur steht im Korb: ohne Beine (der Korb verdeckt sie), etwas nach hinten, damit vorn Platz für Glitzi bleibt */
const RIDER: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f - 0.06, r - 0.08, z - 0.04, ...rest]);

/**
 * Platz für Glitzi auf dem Korbrand neben der Figur (`RideBody.spare`, wie `PILLION` im Zug): rechts auf dem Rand,
 * Flügel angelegt, klein
 */
export const BALLON_PERCH = { f: 0.04, r: 0.3, z: 0.5, scale: 0.36 } as const;

/**
 * Pünktchens fünf Punkte ringsum auf dem Korb (#96 Aufgabe 14: Der Ballon des Ereignisses gehört zu ihm): je Seite fünf
 * kleine runde Punkte in Orange und Honig auf halber Höhe der Wand, leicht versetzt, sie leuchten weich wie seine
 */
const DOT = 0.07;
const SIDE_DOTS: readonly Part[] = [-0.2, -0.1, 0, 0.1, 0.2].flatMap((r, i): Part[] => {
  const z = 0.2 + (i % 2 ? 0.05 : 0);
  return [
    [0.32, r - DOT / 2, z, 0.02, DOT, DOT, ...C.ember], // vorn
    [-0.34, r - DOT / 2, z, 0.02, DOT, DOT, ...C.ember], // hinten
    [r - DOT / 2, 0.32, z, DOT, 0.02, DOT, ...C.ember], // rechts
    [r - DOT / 2, -0.34, z, DOT, 0.02, DOT, ...C.ember], // links
  ];
});

/** Variante des Glutballons */
export type BallonLook = {
  gold: boolean;
  pennant: boolean;
  lit: boolean;
  seated: boolean;
  puff: boolean;
  dots?: boolean;
};
/** Teile des Glutballons in seiner Variante (Mitte auf dem Feld des Sitzes, vorn in Fahrtrichtung) */
export const ballonParts = (k: BallonLook): Part[] => [
  ...dress(
    [
      ...basket(k.gold),
      ...ROPES,
      ...ember(k.lit),
      ...envelope(k.puff ? 1.06 : 1),
      ...(k.pennant ? PENNANT : []),
      ...(k.dots ? SIDE_DOTS : []),
    ],
    DRESS,
  ),
  ...(k.seated ? RIDER : []), // die Figur ist schon fein
];

/** Ein Basaltkreis am Halt: runde Platte aus dunklem Basalt über 3 × 3 Felder (flach, mit dunklerem Rand) */
export const CIRCLE_PARTS: readonly Part[] = [
  [-1.3, -0.9, 0, 2.6, 1.8, 0.03, C.basaltRim[0], C.basaltRim[1], undefined, STEIN],
  [-0.9, -1.3, 0, 1.8, 2.6, 0.03, C.basaltRim[0], C.basaltRim[1], undefined, STEIN],
  [-1.15, -0.8, 0.03, 2.3, 1.6, 0.02, C.basalt[0], C.basalt[1], undefined, STEIN],
  [-0.8, -1.15, 0.03, 1.6, 2.3, 0.02, C.basalt[0], C.basalt[1], undefined, STEIN],
];

/** Pünktchens Stein am Halt in der Bucht: rund und warm, dunkler Basalt (er leuchtet nicht, man tritt nicht darauf) */
export const STONE_PARTS: readonly Part[] = [
  [-0.3, -0.3, 0, 0.6, 0.6, 0.1, C.basaltRim[0], C.basaltRim[1], undefined, STEIN],
  [-0.24, -0.24, 0.1, 0.48, 0.48, 0.1, C.basalt[0], C.basalt[1], undefined, STEIN],
];

/**
 * Farben von Pünktchen: dunkel schokobraun, heller Bauch in Creme (#125, auf schokobraunem Boden gut zu sehen), fünf
 * runde Punkte in Orange, die leuchten; Augen mit Glanzpunkt
 */
export const PUENKTCHEN_COLORS = {
  body: ['#4e3222', '#634030'] as const,
  belly: ['#f0d6a4', '#f5e2bc'] as const,
  dot: ['#ff9a3a', '#ffc46b'] as const,
  dim: ['#8a5a36', '#9a6a44'] as const,
  eye: '#ffffff',
  pupil: '#241812',
};
const P = PUENKTCHEN_COLORS;
const SKIN: Dress = {
  [P.body[0]]: { skin: 'lack' },
  [P.belly[0]]: { skin: 'lack' },
  [P.dot[0]]: { halo: true },
  [P.dim[0]]: STEIN,
};

/**
 * Pünktchen, sitzend (Mitte auf seinem Feld, vorn der Kopf): rundlich wie eine Bohne, kurzer dicker Schwanz, vier
 * Stummelbeine, große Augen mit Glanzpunkt, ein Lächeln ohne Zähne; `lit` seiner fünf Punkte leuchten (vom Schwanz zum
 * Kopf), die übrigen glimmen kaum
 */
export function puenktchenParts(lit: number): Part[] {
  const dots = [-0.18, -0.1, -0.02, 0.06, 0.14].map((f, i): Part => [
    f,
    -0.035,
    0.26,
    0.07,
    0.07,
    0.035,
    ...(i < lit ? P.dot : P.dim),
  ]);
  return dress(
    [
      [-0.12, -0.12, 0.02, 0.06, 0.06, 0.06, ...P.body], // Beine
      [-0.12, 0.06, 0.02, 0.06, 0.06, 0.06, ...P.body],
      [0.1, -0.12, 0.02, 0.06, 0.06, 0.06, ...P.body],
      [0.1, 0.06, 0.02, 0.06, 0.06, 0.06, ...P.body],
      [-0.22, -0.13, 0.06, 0.42, 0.26, 0.2, ...P.body], // Bauch und Rücken
      [-0.2, -0.14, 0.05, 0.38, 0.28, 0.06, ...P.belly], // heller Bauch, seitlich unter dem Körper zu sehen
      [-0.36, -0.05, 0.08, 0.16, 0.1, 0.1, ...P.body], // Schwanz, kurz und dick
      [0.16, -0.12, 0.1, 0.16, 0.24, 0.18, ...P.body], // Kopf
      [0.315, -0.1, 0.18, 0.01, 0.07, 0.07, P.eye, null, 'f'], // Augen
      [0.315, 0.03, 0.18, 0.01, 0.07, 0.07, P.eye, null, 'f'],
      [0.32, -0.08, 0.19, 0.01, 0.04, 0.045, P.pupil, null, 'f'],
      [0.32, 0.05, 0.19, 0.01, 0.04, 0.045, P.pupil, null, 'f'],
      [0.325, -0.065, 0.215, 0.005, 0.015, 0.015, P.eye, null, 'f'], // Glanzpunkte
      [0.325, 0.065, 0.215, 0.005, 0.015, 0.015, P.eye, null, 'f'],
      [0.315, -0.04, 0.13, 0.01, 0.08, 0.015, P.pupil, null, 'f'], // Lächeln
      [0.315, -0.08, 0.1, 0.01, 0.16, 0.025, P.belly[0], null, 'f'], // heller Kinnfleck
      ...dots,
    ],
    SKIN,
  );
}
