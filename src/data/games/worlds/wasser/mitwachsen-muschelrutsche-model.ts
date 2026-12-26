// Modell und Farben der Muschelrutsche der Wasserwelt (#235 W7), nur im Welt-Paket der Wasserwelt (Teile wie in
// `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): die rosa
// Muschelschale, in der das Kind hinabrutscht (eine Jakobsmuschel: flacher, runder Boden, hinten die aufgestellte
// obere Schale wie ein Fächer mit hellen Rippen als Lehne, vorn ein niedriger Rand), das Kind darin sitzend und Glitzi
// auf seinem Schoß (`SCHALE_SPARE`, größer als in der Dünenrutsche: Konzept „Glitzi fährt auf seinem Schoß in der
// Muschelschale mit, und zwar größer als in der Dünenrutsche. Dort fanden wir sie beim Ansehen zu klein“). Bis zur
// ersten Fahrt hat die Schale einen goldenen Rand (Aktion, wie bei allen Rutschen). Farben der Rinne aus Muschelplatten
// (rosa und hell im Wechsel, Ränder rosa), des Felsens darunter, des Startplatzes, der Felsstufen, des Planschbeckens
// (hell türkis, knöcheltief, ein Saum aus nassem Sand) und der Spritzringe und Blasen. Kein Rot, keine Spitzen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelrutsche)

import type { Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';

export const MUSCHEL_COLORS = {
  shell: ['#e9a0b4', '#f6c3d0'], // Muschelschale: Rosa (Seite, oben)
  rib: ['#fbe3e9', '#fff1f4'], // helle Rippen der Schale
  plate: ['#e7a2b5', '#f4bccb'], // Muschelplatte der Rinne: Rosa
  plateLight: ['#efdccd', '#fbefe4'], // Muschelplatte der Rinne: hell wie Perlmutt
  lip: ['#d98aa1', '#eeb0c1'], // die beiden Ränder der Rinne
  ledge: ['#a49d90', '#c2bcae'], // Fels unter der Rinne: warmgrau wie das Riff
  slab: ['#c9c3b5', '#e4dfd3'], // Startplatz: helle Felsplatte
  stair: ['#6f675c', '#857c70'], // Felsstufen: dunkler Fels, mindestens 3 : 1 gegen den Sand
  pool: ['#7fd6db', '#a9e9ea'], // Planschbecken: knöcheltief, hell türkis
  poolRim: ['#c7ae82', '#dcc59b'], // nasser Sand am Rand des Beckens
  splash: ['#ffffff', '#e3f8f8'], // Spritzringe um die Füße und Blasen nach dem Platsch
} as const;

/** Feinheit: glatte, glänzende Schale wie Perlmutt (Lack) */
export const MUSCHEL_DRESS: Dress = {
  [MUSCHEL_COLORS.shell[0]]: { skin: 'lack' },
};

/** Höhe des Bodens der Schale: Das Kind sitzt darauf */
export const SCHALE_H = 0.06;

/**
 * Die Muschelschale, ihre Unterseite bei 0, vorn in Fahrtrichtung: ein runder Boden aus zwei gekreuzten flachen Stücken,
 * ringsum ein niedriger Rand (bis zur ersten Fahrt golden, `gold`), hinten die obere Schale aufgestellt wie ein Fächer
 * (drei Stufen, die mittlere am höchsten) mit hellen Rippen; mit dem Kind darin (`rider`, sitzend: ohne Beine)
 */
export function schaleParts(k: { gold?: boolean; rider?: boolean }): Part[] {
  const { shell, rib } = MUSCHEL_COLORS;
  const [rs, rt]: readonly [string, string] = k.gold ? [GOLD.side, GOLD.top] : shell;
  const floor: Part[] = [
    [-0.36, -0.28, 0, 0.72, 0.56, SCHALE_H, ...shell],
    [-0.28, -0.36, 0, 0.56, 0.72, SCHALE_H, ...shell],
  ];
  const rim: Part[] = [
    [-0.3, -0.4, SCHALE_H, 0.6, 0.08, 0.09, rs, rt], // links
    [-0.3, 0.32, SCHALE_H, 0.6, 0.08, 0.09, rs, rt], // rechts
    [0.32, -0.28, SCHALE_H, 0.08, 0.56, 0.07, rs, rt], // vorn niedrig
  ];
  // die obere Schale hinten, aufgestellt wie ein Fächer: in der Mitte am höchsten
  const fan: Part[] = [
    [-0.46, -0.34, SCHALE_H, 0.1, 0.2, 0.36, ...shell],
    [-0.46, -0.14, SCHALE_H, 0.1, 0.28, 0.52, ...shell],
    [-0.46, 0.14, SCHALE_H, 0.1, 0.2, 0.36, ...shell],
  ];
  const ribs: Part[] = [
    [-0.37, -0.25, SCHALE_H + 0.02, 0.012, 0.03, 0.26, ...rib],
    [-0.37, -0.02, SCHALE_H + 0.02, 0.012, 0.04, 0.38, ...rib],
    [-0.37, 0.21, SCHALE_H + 0.02, 0.012, 0.03, 0.26, ...rib],
  ];
  return [
    ...dress(floor, MUSCHEL_DRESS),
    ...(k.gold ? rim : dress(rim, MUSCHEL_DRESS)),
    ...dress(fan, MUSCHEL_DRESS),
    ...ribs,
    ...(k.rider
      ? figureParts(LOOK)
          .slice(FIGURE_LEGS)
          .map(([f, r, z, ...rest]): Part => [f - 0.04, r, z - 0.12 + SCHALE_H, ...rest])
      : []),
  ];
}

/**
 * Glitzi sitzt auf dem Schoß des Kinds (`RideSpec.perch`, `RideBody.spare`): vorn vor seinem Bauch, ein Stück rechts,
 * höher als der Rand der Schale und größer als in der Dünenrutsche (dort 0,48; Konzept: „größer als in der
 * Dünenrutsche“). So ragt er von vorn, von der Seite und von hinten aus dem Umriss des Kinds heraus (Test in
 * mitwachsen-ride-pillion.test.ts)
 */
export const SCHALE_SPARE = { f: 0.24, r: 0.18, z: SCHALE_H + 0.16, scale: 0.6 } as const;

/** Ein Ring aus Spritzern oder eine Blase (Teile um ihre Mitte, unten bei 0) */
export const dropParts = (color: string, size: number): Part[] => [
  [-size / 2, -size / 2, 0, size, size, size, color, color],
];
