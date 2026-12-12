// Modell des Traktors, des Pendels der Wald-Welt (#147 Aufgabe 7, Entwurf B „So sieht er aus“), nur im Welt-Paket der
// Wald-Welt (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein).
// Zwei Körper, damit der Anhänger in der Kurve hinter dem Traktor herläuft:
// - der kleine Traktor in Grasgrün (`#5fae3a`): große dunkle Hinterräder mit runden Kotflügeln, kleine Vorderräder,
//   Motorhaube mit Kühlergrill und zwei Lampen, kurzer Auspuff (stumm, kein Rauch), offene Kabine mit hellem Dach, darauf
//   der alte Specht (mit seiner kleinen roten Kappe, dem einzigen Rot der Wald-Welt), hinten am Dach der Wimpel „Blatt“;
// - der Holzanhänger mit niedriger Bordwand: Die Figur sitzt gut sichtbar darin, Glitzi vorn auf der Bordwand neben ihr
//   (`TRAKTOR_PERCH`), hinten der kleine Korb mit Heidelbeeren (blau, kein Rot), vorn die Deichsel zum Traktor. Gold nur
//   oben auf der Bordwand und nur bis zur ersten Fahrt.
// Dazu am Halt der Strohfleck und auf der Lichtung der Strohballen, und die Beeren im Futtertrog.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Traktor)

import type { Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, fine, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { RIDES } from '../../mitwachsen-rides';
import { WALD_FINE_MODELS } from './mitwachsen-wald-models';

const GREEN = RIDES.find((r) => r.id === 'traktor')!.color;
export const TRAKTOR_COLORS = {
  green: [GREEN, '#78c450'], // Lack des Traktors
  greenDark: ['#4a8c2c', '#5a9e38'], // Rahmen und Kabine unten
  tire: ['#2b2b2b', '#3a3a3a'], // Reifen
  hub: ['#d9c27a', '#e8d699'], // Felgen in hellem Ocker
  grill: ['#3f4a3a', '#4c5846'],
  lamp: '#fff2a8', // Lampen in warmem Licht, wie die Laterne am Waldbett
  metal: ['#6d7378', '#858b90'], // Auspuff, Deichsel, Lenkrad
  roof: ['#e9e4cf', '#f4f0de'], // helles Kabinendach
  leaf: ['#7fbf4a', '#98d062'], // Wimpel „Blatt“
  wood: ['#b08a5a', '#c49c68'], // Anhänger
  woodDark: ['#8a6a45', '#9a7650'],
  basket: ['#a77d4f', '#b88d5a'], // Beerenkorb aus Weide
  berry: ['#3f5fa8', '#5574c4'], // Heidelbeeren
  straw: ['#d9b65a', '#ead07a'], // Strohballen und Strohfleck
  twine: '#9a7c3e',
} as const;
const C = TRAKTOR_COLORS;

/** Feinheit: Lack, Metall, Holz, Weide und Stroh mit Muster; Reifen, Grill und Lampe ausdrücklich ohne */
const TRAKTOR_DRESS: Dress = {
  [C.green[0]]: { skin: 'lack' },
  [C.greenDark[0]]: { skin: 'lack' },
  [C.hub[0]]: { skin: 'metall' },
  [C.metal[0]]: { skin: 'metall' },
  [C.roof[0]]: { skin: 'lack' },
  [C.leaf[0]]: { skin: 'blatt' },
  [C.wood[0]]: { skin: 'holz' },
  [C.woodDark[0]]: { skin: 'holz' },
  [C.basket[0]]: { skin: 'holz' },
  [C.straw[0]]: { skin: 'haar' },
  [C.tire[0]]: {},
  [C.grill[0]]: {},
  [C.berry[0]]: {},
  [C.twine]: {},
  [C.lamp]: { halo: true },
  [GOLD.side]: {}, // Aktionsgold auf der Bordwand: glatt
};

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Teile `parts` um `k` vergrößert und um (vorn, rechts, unten) verschoben */
const placed = (parts: readonly Part[], k: number, [df, dr, dz]: readonly [number, number, number]): Part[] =>
  parts.map(([f, r, z, l, w, h, ...rest]): Part => [f * k + df, r * k + dr, z * k + dz, l * k, w * k, h * k, ...rest]);

/** Oberkante des Kabinendachs */
export const ROOF_TOP = 0.97;
/** Der alte Specht sitzt auf dem Kabinendach und schaut nach vorn (das Modell der jungen Spechte, etwas größer) */
const SPECHT: readonly Part[] = placed(WALD_FINE_MODELS.jungspecht, 1.2, [-0.12, 0, ROOF_TOP]).map((p) =>
  p[8] || p[9] ? p : fine(p, {}),
); // was am jungen Specht kein Muster hat (Schnabel, Wangen, Kappe), bleibt ausdrücklich glatt

/**
 * Der alte Specht schläft auf dem Dach (#147 Aufgabe 9, zur „ins Bett“-Zeit): geduckt, den Kopf im Gefieder (flacher und
 * etwas tiefer)
 */
const SPECHT_NAP: readonly Part[] = SPECHT.map(([f, r, z, l, w, h, ...rest]): Part => [
  f,
  r,
  ROOF_TOP + (z - ROOF_TOP) * 0.6,
  l,
  w,
  h * 0.6,
  ...rest,
]);

/** Der Traktor ohne den Specht (vorn ist +f): Räder, Rahmen, Haube, Kabine, Dach und Wimpel */
const BODY: readonly Part[] = [
  ...dress(
    [
      ...both([-0.4, -0.38, 0, 0.42, 0.12, 0.42, ...C.tire]), // große Hinterräder
      ...both([-0.25, -0.39, 0.14, 0.12, 0.01, 0.14, ...C.hub]),
      ...both([0.22, -0.32, 0, 0.22, 0.08, 0.22, ...C.tire]), // kleine Vorderräder
      ...both([0.29, -0.325, 0.07, 0.08, 0.005, 0.08, ...C.hub]),
      [-0.42, -0.2, 0.14, 0.92, 0.4, 0.14, ...C.greenDark], // Rahmen
      [0.0, -0.18, 0.28, 0.5, 0.36, 0.22, ...C.green], // Motorhaube
      [0.49, -0.14, 0.3, 0.02, 0.28, 0.16, ...C.grill], // Kühlergrill
      ...both([0.5, -0.17, 0.43, 0.015, 0.06, 0.05, C.lamp, C.lamp]), // zwei Lampen
      [0.32, 0.08, 0.5, 0.05, 0.05, 0.16, ...C.metal], // kurzer Auspuff, stumm
      ...both([-0.44, -0.41, 0.42, 0.5, 0.15, 0.05, ...C.green]), // runde Kotflügel: oben
      ...both([-0.48, -0.41, 0.3, 0.06, 0.15, 0.12, ...C.green]), // hinten herab
      ...both([0.04, -0.41, 0.3, 0.06, 0.15, 0.12, ...C.green]), // vorn herab
      [-0.42, -0.22, 0.28, 0.42, 0.44, 0.2, ...C.greenDark], // Kabine unten mit Sitz
      ...both([-0.42, -0.24, 0.48, 0.05, 0.05, 0.44, ...C.metal]), // Pfosten hinten
      ...both([-0.04, -0.24, 0.48, 0.05, 0.05, 0.44, ...C.metal]), // Pfosten vorn
      [-0.06, -0.07, 0.6, 0.03, 0.14, 0.1, ...C.metal], // Lenkrad
      [-0.46, -0.28, ROOF_TOP - 0.05, 0.5, 0.56, 0.05, ...C.roof], // Dach
      [-0.45, -0.27, ROOF_TOP, 0.02, 0.02, 0.24, ...C.metal], // Stab des Wimpels
      [-0.455, -0.25, ROOF_TOP + 0.12, 0.012, 0.15, 0.1, ...C.leaf], // Wimpel „Blatt“
      [-0.46, -0.21, ROOF_TOP + 0.165, 0.004, 0.09, 0.012, ...C.greenDark], // seine Ader
    ],
    TRAKTOR_DRESS,
  ),
];
const TRACTOR: readonly Part[] = [...BODY, ...SPECHT];
const TRACTOR_NAP: readonly Part[] = [...BODY, ...SPECHT_NAP];

/** Boden des Anhängers, Oberkante der Bordwand */
const BED = 0.24;
const BOARD_TOP = 0.4;
/** Halbe Länge und halbe Breite des Anhängers */
const HL = 0.42;
const HW = 0.34;
const WALL = 0.06;

/** Der Anhänger: Räder, Boden, niedrige Bordwand (oben Gold bis zur ersten Fahrt), Deichsel, Beerenkorb */
const trailer = (gold: boolean): Part[] => [
  ...dress(
    [
      ...both([-0.12, -0.42, 0, 0.24, 0.08, 0.22, ...C.tire]), // zwei kleine Räder
      ...both([-0.04, -0.425, 0.07, 0.08, 0.005, 0.08, ...C.hub]),
      [-HL, -HW, 0.16, 2 * HL, 2 * HW, BED - 0.16, ...C.woodDark], // Boden
      [HL - WALL, -HW, BED, WALL, 2 * HW, BOARD_TOP - BED, ...C.wood], // Bordwand vorn
      [-HL, -HW, BED, WALL, 2 * HW, BOARD_TOP - BED, ...C.wood], // hinten
      ...both([-HL + WALL, -HW, BED, 2 * (HL - WALL), WALL, BOARD_TOP - BED, ...C.wood]), // Seiten
      [HL, -0.03, 0.14, 0.24, 0.06, 0.04, ...C.metal], // Deichsel zum Traktor
      [-0.36, 0.06, BED, 0.2, 0.22, 0.14, ...C.basket], // Beerenkorb hinten
      [-0.33, 0.09, BED + 0.14, 0.06, 0.06, 0.05, ...C.berry],
      [-0.26, 0.11, BED + 0.14, 0.06, 0.06, 0.06, ...C.berry],
      [-0.32, 0.18, BED + 0.14, 0.06, 0.06, 0.04, ...C.berry],
      [-0.25, 0.19, BED + 0.14, 0.05, 0.05, 0.05, ...C.berry],
      [-0.3, 0.14, BED + 0.18, 0.08, 0.03, 0.01, ...C.leaf], // ein Blatt obenauf
    ],
    TRAKTOR_DRESS,
  ),
  ...(gold
    ? dress(
        [
          [HL - WALL, -HW, BOARD_TOP, WALL, 2 * HW, 0.03, GOLD.side, GOLD.top],
          [-HL, -HW, BOARD_TOP, WALL, 2 * HW, 0.03, GOLD.side, GOLD.top],
          ...both([-HL + WALL, -HW, BOARD_TOP, 2 * (HL - WALL), WALL, 0.03, GOLD.side, GOLD.top]),
        ],
        TRAKTOR_DRESS,
      )
    : []),
];

/** Die Figur sitzt im Anhänger: ohne Beine, die Bordwand reicht ihr bis zum Bauch; etwas nach hinten, vorn ist Glitzis Platz */
const FIGURE: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f - 0.06, r, z - 0.08, ...rest]);

/** Glitzi sitzt vorn auf der Bordwand neben der Figur (`RideSpec.perch`, `RideBody.spare`): verkleinert */
export const TRAKTOR_PERCH = { f: HL - WALL / 2, r: -0.18, z: BOARD_TOP, scale: 0.34 } as const;

/** Abstand (Felder) von der Mitte des Anhängers zur Mitte des Traktors: so weit fährt der Traktor vor ihm */
export const HITCH = 1.05;

/**
 * Der Traktor; auf dem Dach der alte Specht (`wach`), geduckt schlafend (`schlaeft`, #147 Aufgabe 9) oder nicht
 * (`weg`: Im Ritual fliegt er ins Spechtloch und bleibt im Nest)
 */
export const tractorParts = (specht: 'wach' | 'schlaeft' | 'weg' = 'wach'): readonly Part[] =>
  specht === 'weg' ? BODY : specht === 'schlaeft' ? TRACTOR_NAP : TRACTOR;
/** Der alte Specht allein (#147 Aufgabe 9: sein Flug vom Dach ins Spechtloch), wie er auf dem Dach sitzt, ab Höhe 0 */
export const SPECHT_FLY: readonly Part[] = SPECHT.map(([f, r, z, ...rest]): Part => [
  f + 0.12,
  r,
  z - ROOF_TOP,
  ...rest,
]);
/** Der Anhänger: Gold oben auf der Bordwand bis zur ersten Fahrt (`gold`), die Figur darin (`rider`) */
export const trailerParts = (k: { gold?: boolean; rider?: boolean }): Part[] => [
  ...trailer(!!k.gold),
  ...(k.rider ? FIGURE : []),
];

/** Strohfleck am Halt: flach unter dem Anhänger */
export const STRAW_PAD: readonly Part[] = dress([[-0.5, -0.45, 0, 1, 0.9, 0.025, ...C.straw]], TRAKTOR_DRESS);

/** Strohballen am Halt auf der Lichtung (der „Hofplatz“): ein Quader mit zwei Schnüren */
export const STRAW_BALE: readonly Part[] = dress(
  [
    [-0.36, -0.28, 0, 0.72, 0.56, 0.42, ...C.straw],
    [-0.365, -0.285, 0.12, 0.73, 0.57, 0.02, C.twine, C.twine],
    [-0.365, -0.285, 0.28, 0.73, 0.57, 0.02, C.twine, C.twine],
  ],
  TRAKTOR_DRESS,
);

/** Ein Häufchen Heidelbeeren im Futtertrog am Waldbett (nach der ersten Fahrt, der Korb ist ausgekippt) */
export const BERRY_PILE: readonly Part[] = dress(
  [
    [-0.16, -0.14, 0, 0.12, 0.12, 0.08, ...C.berry],
    [0.02, -0.1, 0, 0.12, 0.12, 0.09, ...C.berry],
    [-0.08, 0.04, 0, 0.12, 0.12, 0.08, ...C.berry],
    [0.06, 0.06, 0, 0.1, 0.1, 0.07, ...C.berry],
    [-0.04, -0.04, 0.08, 0.1, 0.1, 0.07, ...C.berry],
  ],
  TRAKTOR_DRESS,
);

/** Eine einzelne Beere, die beim Auskippen in den Trog fliegt */
export const BERRY: readonly Part[] = dress([[-0.05, -0.05, 0, 0.1, 0.1, 0.1, ...C.berry]], TRAKTOR_DRESS);
