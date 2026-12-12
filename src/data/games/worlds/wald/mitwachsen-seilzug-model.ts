// Modell des Seilzugs am Riesenbaum der Wald-Welt (#161 Aufgabe B3), nur im Welt-Paket der Wald-Welt (Teile wie in
// `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): ein runder Weidenkorb
// mit zwei dunkleren Flechtbändern, innen ein weiches Kissen, darüber ein Bügel aus Holz, an dessen Mitte das Seil
// hinauf bis in die Rolle am Galgen oben auf der Krone läuft (`seilzugParts`). Das Kind steht im Korb, der Rand reicht
// ihm bis zum Bauch; Glitzi sitzt vorn rechts auf dem Korbrand (`SEILZUG_SPARE`). Der Galgen auf der Krone ist ein Ding
// der Welt (`gallowsBoxes`): ein Pfosten aus Rinde neben dem Loch im Blätterdach, ein Arm aus Holz darüber und die Rolle
// mitten über dem Loch. Das Seil ist nur ein Bild. Gold nur am Korbrand und nur bis zur ersten Fahrt. Keine Spitzen,
// keine Haken.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Seilzug und begehbare Krone)

import type { Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { RIDES } from '../../mitwachsen-rides';

const WICKER = [RIDES.find((r) => r.id === 'seilzug')!.color, '#c9a066'] as const;
export const SEILZUG_COLORS = {
  wicker: WICKER, // Weidenkorb: warmes Hellbraun, oben heller
  band: ['#8e6a3e', '#a07a48'], // zwei dunklere Flechtbänder
  cushion: ['#e9cf9a', '#f5e0b4'], // weiches Kissen in Haferbeige (wie in der Eichelgondel)
  bail: ['#7d5836', '#8f6842'], // Bügel aus Holz
  rope: '#5a4026', // Seil, nur als Bild
  post: ['#6b4a2b', '#7d5836'], // Pfosten des Galgens: Rinde wie der Stamm
  arm: ['#8a6a45', '#a77d4f'], // Arm des Galgens: Holz
  wheel: ['#4a3220', '#5a4026'], // Rolle: dunkles Holz
} as const;

/** Feinheit: Korb und Bügel aus Holz, Pfosten aus Rinde, Kissen aus Stoff */
const SEILZUG_DRESS: Dress = {
  [WICKER[0]]: { skin: 'holz' },
  [SEILZUG_COLORS.band[0]]: { skin: 'holz' },
  [SEILZUG_COLORS.bail[0]]: { skin: 'holz' },
  [SEILZUG_COLORS.cushion[0]]: { skin: 'stoff' },
  [SEILZUG_COLORS.post[0]]: { skin: 'rinde' },
  [SEILZUG_COLORS.arm[0]]: { skin: 'holz' },
};

/** Halbe Breite des Korbs (er passt in sein Feld, auch in das Loch im Blätterdach); Boden; Oberkante des Rands */
const HW = 0.4;
const FLOOR = 0.1;
const RIM = 0.58;
/** Dicke der Wand */
const WALL = 0.07;
/** Oberkante des Bügels über dem Boden des Korbs (über dem Kopf des Kinds) */
export const BAIL = 1.45;

/**
 * Höhen am Galgen über der Oberseite der Krone: Unterkante der Rolle (dort beginnt das Seil, wenn der Korb oben ist,
 * `ROPE_MIN` über dem Bügel), ihre Höhe, Oberkante des Pfostens
 */
export const ROPE_MIN = 0.3;
export const WHEEL = { z: BAIL + ROPE_MIN, h: 0.3 } as const;
export const POST_TOP = WHEEL.z + WHEEL.h + 0.1;

/** Der Korb: Boden, vier Wände bis zum Rand, zwei Flechtbänder, das Kissen auf dem Boden; der Rand Gold bis zur ersten Fahrt */
const basket = (gold: boolean): Part[] => {
  const [side, top]: readonly [string, string] = gold ? [GOLD.side, GOLD.top] : WICKER;
  const rim: Part[] = [
    [-HW, -HW, RIM - 0.06, 2 * HW, WALL, 0.06, side, top],
    [-HW, HW - WALL, RIM - 0.06, 2 * HW, WALL, 0.06, side, top],
    [-HW, -HW + WALL, RIM - 0.06, WALL, 2 * HW - 2 * WALL, 0.06, side, top],
    [HW - WALL, -HW + WALL, RIM - 0.06, WALL, 2 * HW - 2 * WALL, 0.06, side, top],
  ];
  const wall = RIM - 0.06 - FLOOR;
  return [
    ...dress(
      [
        [-HW + 0.05, -HW + 0.05, 0, 2 * HW - 0.1, 2 * HW - 0.1, FLOOR, ...WICKER], // Boden, unten etwas schmaler
        [HW - WALL, -HW, FLOOR, WALL, 2 * HW, wall, ...WICKER], // vorn
        [-HW, -HW, FLOOR, WALL, 2 * HW, wall, ...WICKER], // hinten
        [-HW + WALL, -HW, FLOOR, 2 * HW - 2 * WALL, WALL, wall, ...WICKER], // links
        [-HW + WALL, HW - WALL, FLOOR, 2 * HW - 2 * WALL, WALL, wall, ...WICKER], // rechts
        ...[0.2, 0.38].flatMap((z): Part[] => [
          [HW - 0.004, -HW + 0.02, z, 0.012, 2 * HW - 0.04, 0.05, ...SEILZUG_COLORS.band], // Flechtband vorn
          [-HW - 0.008, -HW + 0.02, z, 0.012, 2 * HW - 0.04, 0.05, ...SEILZUG_COLORS.band],
          [-HW + 0.02, -HW - 0.008, z, 2 * HW - 0.04, 0.012, 0.05, ...SEILZUG_COLORS.band],
          [-HW + 0.02, HW - 0.004, z, 2 * HW - 0.04, 0.012, 0.05, ...SEILZUG_COLORS.band],
        ]),
        [-0.26, -0.26, FLOOR, 0.52, 0.52, 0.06, ...SEILZUG_COLORS.cushion], // Kissen
      ],
      SEILZUG_DRESS,
    ),
    ...(gold ? rim : dress(rim, SEILZUG_DRESS)),
  ];
};

/** Bügel: zwei Stangen an den Seiten hinauf, oben quer über den Korb (über dem Kopf des Kinds) */
const BAIL_PARTS: readonly Part[] = dress(
  [
    [-0.03, -HW - 0.05, RIM - 0.1, 0.06, 0.05, BAIL - RIM + 0.1, ...SEILZUG_COLORS.bail],
    [-0.03, HW, RIM - 0.1, 0.06, 0.05, BAIL - RIM + 0.1, ...SEILZUG_COLORS.bail],
    [-0.03, -HW - 0.05, BAIL - 0.06, 0.06, 2 * HW + 0.1, 0.06, ...SEILZUG_COLORS.bail],
  ],
  SEILZUG_DRESS,
);

/** So fein ist das Seil im Modell gestuft (Felder): wenige feste Formen, das Stück zu viel steckt in der Rolle */
export const ROPE_STEP = 0.25;

/**
 * Länge des Seils im Modell in festen Stufen von `ROPE_STEP` (die 3D-Ansicht baut jede Form nur einmal), aufgerundet:
 * Der Korb selbst fährt stufenlos, das Stück zu viel (unter `ROPE_STEP`, kleiner als die Rolle) steckt in der Rolle
 */
export const ropeStep = (len: number) => Math.max(ROPE_MIN, Math.ceil(len / ROPE_STEP - 1e-9) * ROPE_STEP);

/** Das Kind steht im Korb: ganz, der Rand reicht ihm bis zum Bauch */
const FIGURE: readonly Part[] = figureParts(LOOK).map(([f, r, z, ...rest]): Part => [f, r, z + FLOOR + 0.06, ...rest]);

/**
 * Der Korb am Seil, sein Boden bei 0: Korb (goldener Rand bis zur ersten Fahrt, `gold`), das Kind darin (`rider`), Bügel
 * und Seil hinauf bis in die Rolle (`rope` Felder über dem Bügel, `ropeStep`)
 */
export const seilzugParts = (k: { gold?: boolean; rider?: boolean; rope: number }): Part[] => [
  ...basket(!!k.gold),
  ...(k.rider ? FIGURE : []),
  ...BAIL_PARTS,
  [-0.025, -0.025, BAIL, 0.05, 0.05, k.rope, SEILZUG_COLORS.rope, SEILZUG_COLORS.rope],
];

/** Glitzi sitzt vorn rechts auf dem Korbrand neben dem Kind (`RideSpec.perch`, `RideBody.spare`): verkleinert */
export const SEILZUG_SPARE = { f: 0.22, r: 0.24, z: RIM, scale: 0.34 } as const;

/** Maße des Korbs: halbe Breite, Oberkante des Rands, Bügel */
export const SEILZUG_SIZE = { hw: HW, rim: RIM, bail: BAIL } as const;

/** Ein Quader in Lage der Welt: x, y, z, Breite, Tiefe, Höhe, Seite, oben, Art, Feinheit (wie `Box` der Ansichten) */
type Box = [number, number, number, number, number, number, string, string, undefined, { skin: 'rinde' | 'holz' }];
const box = (
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  [s, t]: readonly [string, string],
  skin: 'rinde' | 'holz',
): Box => [x, y, z, w, d, h, s, t, undefined, { skin }];

/**
 * Der Galgen auf der Krone über dem Loch (Ecke des Lochs bei hx, hy; Oberseite der Krone auf `top`), der Pfosten auf dem
 * Nachbarfeld zum Stamm hin (`px`, `py`: dessen Ecke): ein Pfosten aus Rinde bis `POST_TOP`, ein Arm aus Holz von ihm
 * bis über die Mitte des Lochs, darunter die Rolle (`WHEEL`), aus der das Seil zum Korb hinabhängt. Teile stoßen
 * aneinander, statt ineinander zu stecken (2D malt Quader nacheinander)
 */
export function gallowsBoxes(hx: number, hy: number, px: number, py: number, top: number): Box[] {
  const [cx, cy] = [hx + 0.5, hy + 0.5]; // Mitte des Lochs
  const [qx, qy] = [px + 0.5, py + 0.5]; // Mitte des Pfostenfelds
  const P = 0.24; // Dicke des Pfostens
  const A = 0.16; // Dicke des Arms
  const armZ = top + POST_TOP - A;
  const [x0, x1] = [Math.min(cx, qx) - A / 2, Math.max(cx, qx) + A / 2];
  const [y0, y1] = [Math.min(cy, qy) - A / 2, Math.max(cy, qy) + A / 2];
  return [
    box(qx - 0.2, qy - 0.2, top, 0.4, 0.4, 0.12, SEILZUG_COLORS.post, 'rinde'), // Fuß des Pfostens
    box(qx - P / 2, qy - P / 2, top + 0.12, P, P, POST_TOP - A - 0.12, SEILZUG_COLORS.post, 'rinde'),
    box(x0, y0, armZ, x1 - x0, y1 - y0, A, SEILZUG_COLORS.arm, 'holz'), // Arm vom Pfosten über das Loch
    box(
      cx - 0.06,
      cy - 0.06,
      top + WHEEL.z + WHEEL.h,
      0.12,
      0.12,
      armZ - top - WHEEL.z - WHEEL.h,
      SEILZUG_COLORS.arm,
      'holz',
    ),
    box(cx - 0.15, cy - 0.08, top + WHEEL.z, 0.3, 0.16, WHEEL.h, SEILZUG_COLORS.wheel, 'holz'), // Rolle
  ];
}
