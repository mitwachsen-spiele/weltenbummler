// Modell und Farben des Glasbodenboots der Wasserwelt (#235 W8), nur im Welt-Paket der Wasserwelt (Teile wie in
// `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein). Konzept Teil B „Boote:
// die Runde mit dem Glasbodenboot“: ein weißes Boot mit gestreiftem Sonnendach, im Boden eine Scheibe aus Glas, auf der
// Bank das Kind, oben auf dem Sonnendach Glitzi (`BOOT_SPARE`, hoch und gut sichtbar). Bis zur ersten Fahrt hat das Boot
// eine goldene Leiste am Bord (Aktion, wie der Tritt der Dattelbahn). Dazu die Teile des „Fensters unter Wasser“: die
// klare Stelle um das Boot (`windowParts`), was man darin auf dem Grund sieht (Kiesel, Muscheln, Seegras), kleine Fische,
// die Seekuh am Grund und das freundliche, leuchtende Wesen an der Wasserfallbucht. Alles flach und in gedämpften Tönen,
// so liest es sich als „unter der Oberfläche“; kein Rot, kein Gold außer der Leiste, nichts Dunkles.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Glasbodenboot)

import type { Fine, Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';

/** Farben des Boots und des Fensters unter Wasser, je Seite und Oberseite, wo es zwei gibt */
export const BOOT_COLORS = {
  hull: ['#e9eef0', '#f8fbfb'], // weißer Rumpf
  stripe: ['#3f9fb6', '#56b5c9'], // Meertürkis längs am Rumpf (wie die Decke des Betts)
  keel: '#5b8797', // Unterkante, nass
  glass: ['#8fd6e4', '#bdeaf2'], // die Scheibe im Boden
  wood: ['#a88a6a', '#c2a37f'], // Bank und Pfosten: Holz wie das Pfahlhaus
  cream: ['#f6ead0', '#fbf5e4'], // Bahnen des Sonnendachs
  sea: ['#4fb3c9', '#7fd3e0'], // Bahnen des Sonnendachs: Meertürkis, kein Gold
  // ——— Fenster unter Wasser ———
  clear: ['#7fcfd3', '#9adfdf'], // die klare Stelle: helles, klares Wasser (heller und grüner als der See)
  sand: ['#d8cfa9', '#e6dfc0'], // heller Grund mit Rippeln
  pebble: ['#a9b4b0', '#c2ccc8'], // Kiesel
  shell: ['#e7c3c8', '#f3d9dc'], // kleine Muschel
  weed: ['#6fa68a', '#86b99c'], // Seegras am Grund (gedämpft)
  fish: [
    ['#9fb9c9', '#c7d9e3'], // silbrig
    ['#e8b48f', '#f2c9a8'], // Pfirsich
    ['#79c2b4', '#a2d8cd'], // Türkis
  ] as const,
  fin: '#6e8a99',
  cow: ['#8d9aa3', '#a7b2ba'], // die Seekuh am Grund: grau wie ihr Modell, unter Wasser heller
  being: ['#c9f4ef', '#effdfb'], // das leuchtende Wesen: blasses Meerweiß
  beam: '#9fe9e4', // sein Schein
  eye: '#2f4650',
} as const;

const LACK: Fine = { skin: 'lack' };
const HOLZ: Fine = { skin: 'holz' };
const HALO: Fine = { halo: true };

/** Länge und halbe Breite des Rumpfs (Felder) */
export const BOOT_L = 1.5;
const HW = 0.42;
/** So tief liegt der Rumpf im Wasser (unter der Wasserlinie) */
export const BOOT_DRAFT = 0.12;
/** Unterkante des Sonnendachs und seine Dicke */
const ROOF_Z = 0.82;
const ROOF_H = 0.05;
/** Oberkante des Sonnendachs: Dort sitzt Glitzi */
export const BOOT_ROOF_TOP = ROOF_Z + ROOF_H;
/** Glitzi sitzt oben auf dem Sonnendach (`RideSpec.perch`, `RideBody.spare`), mitten darauf, hoch und gut sichtbar */
export const BOOT_SPARE = { f: 0.05, r: 0, z: BOOT_ROOF_TOP, scale: 0.42 } as const;

/** Teil auf beiden Seiten: wie angegeben und quer gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/**
 * Der Rumpf: ein flacher Boden mit Bordwand ringsum, vorn zum Bug hin schmaler (gestuft rund, keine Spitze), hinten
 * gerade; ein Streifen in Meertürkis längs an beiden Seiten; im Boden vor der Bank die Scheibe aus Glas
 */
const HULL: readonly Part[] = [
  [-BOOT_L / 2, -HW + 0.04, 0, BOOT_L - 0.3, 2 * HW - 0.08, 0.06, BOOT_COLORS.keel], // Unterkante
  [-BOOT_L / 2, -HW, 0.04, BOOT_L - 0.3, 2 * HW, 0.3, ...BOOT_COLORS.hull],
  [BOOT_L / 2 - 0.3, -HW + 0.08, 0.06, 0.16, 2 * HW - 0.16, 0.28, ...BOOT_COLORS.hull], // Bug, schmaler
  [BOOT_L / 2 - 0.14, -HW + 0.18, 0.1, 0.12, 2 * HW - 0.36, 0.24, ...BOOT_COLORS.hull], // Spitze, rund
  ...both([-BOOT_L / 2 + 0.04, -HW - 0.006, 0.2, BOOT_L - 0.38, 0.012, 0.06, ...BOOT_COLORS.stripe]),
  [BOOT_L / 2 - 0.3, -HW + 0.074, 0.2, 0.16, 2 * HW - 0.148, 0.06, ...BOOT_COLORS.stripe],
];
/** Innen: der Boden mit der Scheibe aus Glas (vor der Bank), die Bank quer, vier Pfosten an den Ecken */
const INSIDE: readonly Part[] = [
  [-BOOT_L / 2 + 0.08, -HW + 0.08, 0.34, BOOT_L - 0.46, 2 * HW - 0.16, 0.005, ...BOOT_COLORS.hull],
  [0.02, -HW + 0.14, 0.345, 0.42, 2 * HW - 0.28, 0.008, ...BOOT_COLORS.glass],
  [-0.38, -HW + 0.08, 0.34, 0.26, 2 * HW - 0.16, 0.12, ...BOOT_COLORS.wood], // Bank
  ...[-BOOT_L / 2 + 0.04, BOOT_L / 2 - 0.42].flatMap((f) =>
    both([f, -HW + 0.02, 0.34, 0.05, 0.05, ROOF_Z - 0.34, ...BOOT_COLORS.wood]),
  ),
];

/**
 * Gestreiftes Sonnendach über den Pfosten: Bahnen quer zur Fahrtrichtung, abwechselnd Creme und Meertürkis, seitlich mit
 * Überstand
 */
function sunRoof(n = 5): Part[] {
  const [f0, len] = [-BOOT_L / 2 - 0.02, BOOT_L - 0.34];
  const w = len / n;
  return Array.from({ length: n }, (_, i): Part => {
    const [side, top] = i % 2 ? BOOT_COLORS.sea : BOOT_COLORS.cream;
    return [f0 + i * w, -HW - 0.05, ROOF_Z, w, 2 * HW + 0.1, ROOF_H, side, top];
  });
}

/** Die Figur sitzt auf der Bank: ohne Beine, Kopf und Schultern schauen über die Bordwand */
const FIGURE: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f - 0.28, r, z + 0.16, ...rest]);

/** Goldene Leiste oben auf der Bordwand an beiden Seiten bis zur ersten Fahrt: Hier steigt man ein */
const GOLD_RAIL: readonly Part[] = both([-0.36, -HW - 0.01, 0.34, 0.6, 0.06, 0.04, GOLD.side, GOLD.top]);

/** Lack auf Rumpf und Streifen, Holz auf Bank, Pfosten und Sonnendach */
const BOOT_DRESS: Dress = {
  ...Object.fromEntries([...BOOT_COLORS.hull, ...BOOT_COLORS.stripe].map((c) => [c, LACK])),
  ...Object.fromEntries([...BOOT_COLORS.wood, ...BOOT_COLORS.cream, ...BOOT_COLORS.sea].map((c) => [c, HOLZ])),
};

const FINE_BOAT = dress([...HULL, ...INSIDE], BOOT_DRESS);
const ROOF = dress(sunRoof(), BOOT_DRESS);

/**
 * Das Glasbodenboot: Rumpf, Scheibe, Bank, Pfosten; `rider`: das Kind sitzt auf der Bank; `gold`: goldene Leiste bis zur
 * ersten Fahrt; `roofless`: ohne Sonnendach (das Bild zeichnet es während der Fahrt des Kinds als eigenen,
 * durchscheinenden Körper, `bootRoof`, wie die Dattelbahn: sonst verdeckten die Streifen in 3D von schräg oben das Kind)
 */
export type BootLook = { rider?: boolean; gold?: boolean; roofless?: boolean };
export const bootParts = (k: BootLook): Part[] => [
  ...FINE_BOAT,
  ...(k.roofless ? [] : ROOF),
  ...(k.rider ? FIGURE : []),
  ...(k.gold ? GOLD_RAIL : []),
];
/** Das Sonnendach allein (zum Boot ohne Dach, `roofless`) */
export const bootRoof = (): readonly Part[] => ROOF;

// ---------- Fenster unter Wasser ----------

/** So dick ist alles im Fenster (flach knapp über der Wasserlinie: man schaut von oben hinein) */
const FLAT = 0.012;

/**
 * Ein Feld des Fensters unter Wasser (Mitte bei 0, ein Feld groß): klares, helles Wasser über dem Sand des Grunds, darauf,
 * was dort liegt (`floorParts`, ohne: nur Sand und klares Wasser)
 */
export function tileParts(kind: 'pebble' | 'shell' | 'weed' | 'ripple' | null): Part[] {
  const [side, top] = BOOT_COLORS.clear;
  return [
    [-0.5, -0.5, 0, 1, 1, FLAT, side, top],
    ...(kind ? floorParts(kind).map(([f, r, z, ...rest]): Part => [f, r, z + FLAT, ...rest]) : []),
  ];
}

/**
 * Ein Viertel eines Felds des Fensters (Mitte bei 0, ein halbes Feld groß): nur klares Wasser über dem Sand, für den
 * runden Rand des Kreises
 */
export function quarterParts(): Part[] {
  const [side, top] = BOOT_COLORS.clear;
  return [[-0.25, -0.25, 0, 0.5, 0.5, FLAT, side, top]];
}

/** Etwas auf dem Grund im Fenster: Kiesel, Muschel oder Seegras (flach, Mitte bei 0) */
export function floorParts(kind: 'pebble' | 'shell' | 'weed' | 'ripple'): Part[] {
  const [side, top] = BOOT_COLORS[kind === 'ripple' ? 'sand' : kind];
  switch (kind) {
    case 'pebble':
      return [
        [-0.1, -0.07, 0, 0.2, 0.14, FLAT * 2, side, top],
        [-0.07, -0.1, 0, 0.14, 0.2, FLAT * 2, side, top],
      ];
    case 'shell':
      return [
        [-0.06, -0.08, 0, 0.12, 0.16, FLAT * 2, side, top],
        [-0.09, -0.04, 0, 0.04, 0.08, FLAT * 2, side, top],
      ];
    case 'weed':
      return [-0.12, 0, 0.12].map((r, i): Part => [
        -0.18 + i * 0.05,
        r - 0.02,
        0,
        0.3 - i * 0.04,
        0.04,
        FLAT * 2,
        side,
        top,
      ]);
    default: // Rippel im Sand: zwei helle, schmale Wellen quer
      return [
        [-0.04, -0.3, 0, 0.04, 0.6, FLAT, BOOT_COLORS.clear[1], BOOT_COLORS.clear[1]],
        [0.16, -0.26, 0, 0.04, 0.52, FLAT, BOOT_COLORS.clear[1], BOOT_COLORS.clear[1]],
      ];
  }
}

/** Ein kleiner Fisch im Fenster, vorn der Kopf (Farbe `k` aus `BOOT_COLORS.fish`) */
export function fishParts(k: number): Part[] {
  const [side, top] = BOOT_COLORS.fish[k % BOOT_COLORS.fish.length]!;
  return [
    [-0.12, -0.05, 0, 0.24, 0.1, FLAT * 2, side, top],
    [-0.08, -0.07, 0, 0.14, 0.14, FLAT * 2, side, top],
    [-0.2, -0.06, 0, 0.08, 0.12, FLAT * 2, BOOT_COLORS.fin, BOOT_COLORS.fin], // Schwanzflosse
  ];
}

/**
 * Die Seekuh am Grund, von oben gesehen (Konzept: „Man sieht … die Seekuh“): ein rundes, graues Kissen mit
 * Paddelschwanz, zwei Flossen und runder Schnauze, flach wie alles im Fenster, vor ihr ein Büschel Seegras
 */
export function cowParts(): Part[] {
  const [side, top] = BOOT_COLORS.cow;
  return [
    [-0.42, -0.2, 0, 0.74, 0.4, FLAT * 3, side, top],
    [-0.3, -0.26, 0, 0.5, 0.52, FLAT * 3, side, top],
    [0.32, -0.15, 0, 0.18, 0.3, FLAT * 3, side, top], // Schnauze
    [-0.66, -0.17, 0, 0.24, 0.34, FLAT * 2, side, top], // Paddelschwanz
    ...both([0.08, -0.4, 0, 0.16, 0.14, FLAT * 2, side, top]), // Flossen
    ...both([0.4, -0.1, FLAT * 3, 0.04, 0.04, FLAT, BOOT_COLORS.eye, BOOT_COLORS.eye]), // Augen
    ...floorParts('weed').map(([f, r, ...rest]): Part => [f + 0.8, r, ...rest]),
  ];
}

/**
 * Das freundliche, leuchtende Wesen an der Wasserfallbucht (Konzept: „ein freundliches, leuchtendes Wesen“; nichts
 * Dunkles oder Unbekanntes): ein rundes Kügelchen in blassem Meerweiß mit zwei kleinen Flossen, zwei dunklen Punkten als
 * Augen und einem Lächeln, rundherum ein sanfter Schein (`HALO`, leuchtet in 2D und 3D)
 */
export function beingParts(): Part[] {
  const [side, top] = BOOT_COLORS.being;
  const round = (r: number, z: number, h: number, [cs, ct]: readonly [string, string], fine?: Fine): Part[] => {
    const box = (f: number, rr: number, l: number, w: number): Part =>
      fine ? [f, rr, z, l, w, h, cs, ct, undefined, fine] : [f, rr, z, l, w, h, cs, ct];
    return [
      box(-r, -r * 0.6, 2 * r, 1.2 * r),
      box(-r * 0.6, -r, 1.2 * r, 2 * r),
      box(-r * 0.85, -r * 0.85, 1.7 * r, 1.7 * r),
    ];
  };
  return [
    ...round(0.36, 0, FLAT, [BOOT_COLORS.beam, BOOT_COLORS.beam], HALO), // Schein
    ...round(0.2, FLAT, FLAT * 3, [side, top], HALO),
    ...both([-0.04, -0.3, FLAT, 0.12, 0.1, FLAT * 2, side, top]), // Flossen
    ...both([0.02, -0.08, FLAT * 4, 0.04, 0.04, FLAT, BOOT_COLORS.eye, BOOT_COLORS.eye]), // Augen
    [0.12, -0.05, FLAT * 4, 0.03, 0.1, FLAT, BOOT_COLORS.eye, BOOT_COLORS.eye], // Lächeln vor den Augen (zur Kamera)
  ];
}
