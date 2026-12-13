// Modell der Eichelgondel, der Rundfahrt der Wald-Welt (#147 Aufgabe 6, Entwurf E), nur im Welt-Paket der Wald-Welt
// (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): eine große
// Eichel. Unten der runde hellbraune Körper (Holz, `#c99a62`) mit der kleinen Spitze, rundum geschlossen bis zur Brust
// der Figur, darüber ringsum ein großes rundes Fenster (an den Ecken gerundet), durch das man das Kind von jeder Seite
// sieht; obenauf der dunkle Eichelhut (`#6b4a2b`) mit Schuppen und dem Stiel. Glitzi sitzt vorn oben auf dem Hut
// (`GONDEL_SPARE`). Sie hängt immer am Seil (#168 Aufgabe C2): Vom Stiel geht ein Bügel hinauf zu einer Klemme um das
// durchgehende Seil der Runde (worlds/wald/mitwachsen-gondel-seil-look.ts). Gold nur am Rand des Huts und nur bis zur ersten Fahrt. Kein Rot, keine
// Spitzen, keine Zähne.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Eichelgondel)

import type { Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { RIDES } from '../../mitwachsen-rides';

const BODY = [RIDES.find((r) => r.id === 'krone')!.color, '#dcb27a'] as const;
export const GONDEL_COLORS = {
  body: BODY, // Eichel: hellbraun, oben heller
  band: ['#b08550', '#c4975e'], // schmales Band unter dem Fenster
  frame: ['#8a6a45', '#a77d4f'], // Rahmen des Fensters
  cap: ['#6b4a2b', '#7d5836'], // Eichelhut, dunkel
  scale: ['#8a6342', '#9a7448'], // Schuppen auf dem Hut
  stem: ['#4a3220', '#5a4026'], // Stiel
  cushion: ['#e9cf9a', '#f5e0b4'], // weiches Kissen in Haferbeige
  rope: '#5a4026', // Seil und Bügel
} as const;

/** Feinheit: Körper und Rahmen aus Holz, Hut und Stiel aus Rinde, Kissen aus Stoff */
const GONDEL_DRESS: Dress = {
  [BODY[0]]: { skin: 'holz' },
  [GONDEL_COLORS.band[0]]: { skin: 'holz' },
  [GONDEL_COLORS.frame[0]]: { skin: 'holz' },
  [GONDEL_COLORS.cap[0]]: { skin: 'rinde' },
  [GONDEL_COLORS.stem[0]]: { skin: 'rinde' },
  [GONDEL_COLORS.cushion[0]]: { skin: 'stoff' },
};

/** Halbe Breite des Körpers; Boden des Innenraums; Oberkante der Wand; Unterkante des Huts */
const HW = 0.42;
const FLOOR = 0.34;
const WALL_TOP = 0.74;
const CAP = 1.3;
/** Dicke der Wand */
const WALL = 0.07;
/** Halbe Breite des Fensters je Seite (zwischen den Ecken) */
const WIN = 0.27;

/** Der Körper: Spitze unten, runder Bauch, Wände rings um die Figur, ein Band, das Kissen drin */
const BODY_PARTS: readonly Part[] = dress(
  [
    [-0.1, -0.1, 0, 0.2, 0.2, 0.08, ...BODY], // die Spitze der Eichel
    [-0.28, -0.28, 0.08, 0.56, 0.56, 0.1, ...BODY],
    [-HW + 0.06, -HW + 0.06, 0.18, 2 * HW - 0.12, 2 * HW - 0.12, 0.06, ...BODY],
    [-HW, -HW, 0.24, 2 * HW, 2 * HW, FLOOR - 0.24, ...BODY], // Boden des Innenraums
    [HW - WALL, -HW, FLOOR, WALL, 2 * HW, WALL_TOP - FLOOR, ...BODY], // vorn
    [-HW, -HW, FLOOR, WALL, 2 * HW, WALL_TOP - FLOOR, ...BODY], // hinten
    [-HW + WALL, -HW, FLOOR, 2 * HW - 2 * WALL, WALL, WALL_TOP - FLOOR, ...BODY], // links
    [-HW + WALL, HW - WALL, FLOOR, 2 * HW - 2 * WALL, WALL, WALL_TOP - FLOOR, ...BODY], // rechts
    [HW - 0.004, -HW + 0.02, 0.56, 0.012, 2 * HW - 0.04, 0.05, ...GONDEL_COLORS.band], // Band vorn
    [-HW - 0.008, -HW + 0.02, 0.56, 0.012, 2 * HW - 0.04, 0.05, ...GONDEL_COLORS.band],
    [-HW + 0.02, -HW - 0.008, 0.56, 2 * HW - 0.04, 0.012, 0.05, ...GONDEL_COLORS.band],
    [-HW + 0.02, HW - 0.004, 0.56, 2 * HW - 0.04, 0.012, 0.05, ...GONDEL_COLORS.band],
    [-0.28, -0.28, FLOOR, 0.56, 0.56, 0.08, ...GONDEL_COLORS.cushion], // Kissen drin
  ],
  GONDEL_DRESS,
);

/**
 * Das Fensterband zwischen Wand und Hut: an jeder Ecke ein Pfosten (dort hält der Hut), an jeder Seite oben und unten
 * in den Ecken des Fensters ein kleines Eck, so liest sich das Fenster rund; ringsum ein schmaler Rahmen
 */
const WINDOWS: readonly Part[] = dress(
  [
    ...[-1, 1].flatMap((f) =>
      [-1, 1].map((r): Part => [
        f < 0 ? -HW : HW - WALL,
        r < 0 ? -HW : HW - WALL,
        WALL_TOP,
        WALL,
        WALL,
        CAP - WALL_TOP,
        ...GONDEL_COLORS.frame,
      ]),
    ),
    // runde Ecken des Fensters je Seite: unten auf der Wand und oben unter dem Hut
    ...[-1, 1].flatMap((side): Part[] => {
      const o = side < 0 ? -HW : HW - WALL; // vorn bzw. hinten
      const q = side < 0 ? -HW : HW - WALL; // links bzw. rechts
      const c = HW - WIN - WALL; // Breite eines Ecks
      return [
        [o, -HW + WALL, WALL_TOP, WALL, c, 0.07, ...GONDEL_COLORS.frame],
        [o, HW - WALL - c, WALL_TOP, WALL, c, 0.07, ...GONDEL_COLORS.frame],
        [o, -HW + WALL, CAP - 0.07, WALL, c, 0.07, ...GONDEL_COLORS.frame],
        [o, HW - WALL - c, CAP - 0.07, WALL, c, 0.07, ...GONDEL_COLORS.frame],
        [-HW + WALL, q, WALL_TOP, c, WALL, 0.07, ...GONDEL_COLORS.frame],
        [HW - WALL - c, q, WALL_TOP, c, WALL, 0.07, ...GONDEL_COLORS.frame],
        [-HW + WALL, q, CAP - 0.07, c, WALL, 0.07, ...GONDEL_COLORS.frame],
        [HW - WALL - c, q, CAP - 0.07, c, WALL, 0.07, ...GONDEL_COLORS.frame],
      ];
    }),
  ],
  GONDEL_DRESS,
);

/** Unterkante und Oberkante des Huts, Oberkante des Stiels */
const CAP_TOP = CAP + 0.32;
const STEM_TOP = CAP_TOP + 0.14;

/** Schuppen an den Seiten des Huts: zwei Reihen kleiner, hellerer Plättchen, versetzt */
const SCALES: readonly Part[] = [0, 1].flatMap((row) => {
  const z = CAP + 0.02 + row * 0.13;
  const w = row ? 0.4 : 0.48; // die obere Reihe sitzt auf der schmaleren Stufe
  const cols = row ? [-0.24, 0, 0.24] : [-0.34, -0.12, 0.12, 0.34];
  return cols.flatMap((c): Part[] => [
    [w, c - 0.05, z, 0.012, 0.1, 0.07, ...GONDEL_COLORS.scale],
    [-w - 0.012, c - 0.05, z, 0.012, 0.1, 0.07, ...GONDEL_COLORS.scale],
    [c - 0.05, w, z, 0.1, 0.012, 0.07, ...GONDEL_COLORS.scale],
    [c - 0.05, -w - 0.012, z, 0.1, 0.012, 0.07, ...GONDEL_COLORS.scale],
  ]);
});

/** Der Eichelhut in drei Stufen, darauf der Stiel; der Rand der untersten Stufe ist Gold bis zur ersten Fahrt */
const cap = (gold: boolean): Part[] => {
  const rim: Part = gold
    ? [-0.48, -0.48, CAP, 0.96, 0.96, 0.12, GOLD.side, GOLD.top]
    : [-0.48, -0.48, CAP, 0.96, 0.96, 0.12, ...GONDEL_COLORS.cap];
  return [
    ...(gold ? [rim] : dress([rim], GONDEL_DRESS)),
    ...dress(
      [
        [-0.4, -0.4, CAP + 0.12, 0.8, 0.8, 0.12, ...GONDEL_COLORS.cap],
        [-0.26, -0.26, CAP + 0.24, 0.52, 0.52, CAP_TOP - CAP - 0.24, ...GONDEL_COLORS.cap],
        [-0.05, -0.05, CAP_TOP, 0.1, 0.1, STEM_TOP - CAP_TOP, ...GONDEL_COLORS.stem], // der Stiel
      ],
      GONDEL_DRESS,
    ),
    ...SCALES,
  ];
};

/**
 * So hoch über der Unterkante der Gondel läuft das Seil (#168 Aufgabe C2: ein durchgehendes Seil rund um die Runde,
 * worlds/wald/mitwachsen-gondel-seil-look.ts); `clamp`: Kantenlänge der Klemme, mit der der Bügel das Seil greift (größer
 * als das Raster des Seils, so liegt das Seil in jedem Bild in ihr)
 */
export const ROPE = { z: STEM_TOP + 0.5, clamp: 0.2 } as const;
/** Der Bügel: vom Stiel hinauf an die Klemme um das Seil (immer, auch auf der Station: Sie hängt immer am Seil) */
const HANGER: Part = [-0.02, -0.02, STEM_TOP, 0.04, 0.04, ROPE.z - STEM_TOP, GONDEL_COLORS.rope, GONDEL_COLORS.rope];
/** Die Klemme um das Seil, um ihre Mitte (so sitzt sie auch allein am Seil, wenn die Gondel hinabsinkt) */
export const CLAMP: readonly Part[] = [
  [-ROPE.clamp / 2, -ROPE.clamp / 2, -ROPE.clamp / 2, ROPE.clamp, ROPE.clamp, ROPE.clamp, ...GONDEL_COLORS.stem],
];
/**
 * Ein Stück Seil, an dem die Gondel zum Aussteigen per Antippen (#168 Aufgabe C5) von der Klemme hinabsinkt: so dünn wie
 * der Bügel, `DROP` hoch; so viele übereinander, wie die Gondel tiefer hängt
 */
export const DROP = 0.5;
export const DROP_PARTS: readonly Part[] = [
  [-0.02, -0.02, 0, 0.04, 0.04, DROP, GONDEL_COLORS.rope, GONDEL_COLORS.rope],
];

/** Glitzi sitzt vorn oben auf dem Eichelhut (`RideSpec.perch`, `RideBody.spare`): verkleinert, vor dem Stiel */
export const GONDEL_SPARE = { f: 0.15, r: 0, z: CAP_TOP, scale: 0.36 } as const;

/** Die Figur sitzt in der Gondel: ohne Beine, die Wand reicht ihr bis zur Brust, der Kopf bleibt unter dem Hut */
const FIGURE: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f, r, z + 0.06, ...rest]);

/**
 * Die Eichelgondel: goldener Rand am Hut bis zur ersten Fahrt (`gold`), die Figur darin (`rider`), immer der Bügel, und
 * die Klemme am Seil, außer sie sinkt gerade hinab (`low`, Aussteigen per Antippen: Die Klemme bleibt oben am Seil)
 */
export const gondelParts = (k: { gold?: boolean; rider?: boolean; low?: boolean }): Part[] => [
  ...BODY_PARTS,
  ...WINDOWS,
  ...cap(!!k.gold),
  ...(k.rider ? FIGURE : []),
  HANGER,
  ...(k.low ? [] : CLAMP.map(([f, r, z, ...rest]): Part => [f, r, z + ROPE.z, ...rest])),
];

/** Maße der Gondel: halbe Breite (samt Hut), Oberkante der Wand, Unterkante und Oberkante des Huts, Stiel */
export const GONDEL_SIZE = { hw: 0.48, wall: WALL_TOP, cap: CAP, top: CAP_TOP, stem: STEM_TOP } as const;
