// Modell des Blatts der Hutrutsche des Pilzwalds (#298 PZ8), nur im Welt-Paket des Pilzwalds (Teile wie in `front.ts`:
// vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): ein großes, rundes Waldblatt, zur
// Schale gebogen (Konzept: „Jonas setzt sich in ein großes Blatt, wie die Palmblatt-Schale der Wüste“): breiter, runder
// Boden mit Adern, die vom Stiel aus fächern, ringsum ein niedriger Rand aus Blatt, vorn die Spitze leicht hochgebogen,
// hinten der kurze Stiel. Das Kind sitzt darin (`blattParts`), Glitzi vorn im Blatt (`BLATT_SPARE`, Konzept: „Glitzi
// sitzt vorn im Blatt, groß genug, dass man sie sieht“). Bis zur ersten Fahrt hat das Blatt einen goldenen Rand (Aktion,
// wie bei allen Rutschen). Kein Rot, keine Spitzen. Die Farben der Rinne und des Moospolsters stehen in `PILZE_COLORS`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Hutrutsche)

import type { Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';

export const BLATT_COLORS = {
  leaf: ['#4f8a4a', '#64a35c'], // das Blatt: Waldgrün wie die Blätter der Seerosen-Pilze
  vein: ['#86bd6c', '#9fd083'], // helle Adern
  stalk: ['#5e7a3e', '#74924c'], // kurzer Stiel
} as const;

/** Feinheit: Blatt am Boden und am Rand */
export const BLATT_DRESS: Dress = {
  [BLATT_COLORS.leaf[0]]: { skin: 'blatt' },
};

/** Höhe des Bodens des Blatts: Das Kind sitzt darauf */
export const BLATT_H = 0.06;

/**
 * Das Blatt, seine Unterseite bei 0, die Spitze vorn (in Fahrtrichtung): ein runder Boden aus drei gekreuzten flachen
 * Stücken (breiter als lang, rund wie ein Huflattich), Adern vom Stiel aus nach vorn und zu den Seiten, ringsum ein
 * niedriger Rand (bis zur ersten Fahrt golden, `gold`), hinten etwas höher als Lehne, vorn die Spitze leicht hochgebogen,
 * hinten der Stiel; mit dem Kind darin (`rider`, sitzend: ohne Beine, etwas tiefer)
 */
export function blattParts(k: { gold?: boolean; rider?: boolean }): Part[] {
  const { leaf, vein, stalk } = BLATT_COLORS;
  const [rs, rt]: readonly [string, string] = k.gold ? [GOLD.side, GOLD.top] : leaf;
  const floor: Part[] = [
    [-0.38, -0.3, 0, 0.76, 0.6, BLATT_H, ...leaf],
    [-0.3, -0.4, 0, 0.6, 0.8, BLATT_H, ...leaf],
    [-0.22, -0.46, 0, 0.44, 0.92, BLATT_H, ...leaf],
  ];
  const rim: Part[] = [
    [-0.3, -0.46, BLATT_H, 0.56, 0.08, 0.09, rs, rt], // links
    [-0.3, 0.38, BLATT_H, 0.56, 0.08, 0.09, rs, rt], // rechts
    [-0.44, -0.3, BLATT_H, 0.08, 0.6, 0.15, rs, rt], // hinten, etwas höher (Lehne)
    [0.32, -0.3, BLATT_H, 0.08, 0.6, 0.06, rs, rt], // vorn niedrig
    [0.38, -0.09, BLATT_H, 0.1, 0.18, 0.12, rs, rt], // die Spitze, leicht hochgebogen
  ];
  const veins: Part[] = [
    [-0.36, -0.012, BLATT_H, 0.72, 0.024, 0.008, ...vein], // Mittelader
    [-0.1, -0.34, BLATT_H, 0.024, 0.32, 0.008, ...vein], // zur linken Seite
    [-0.1, 0.02, BLATT_H, 0.024, 0.32, 0.008, ...vein], // zur rechten Seite
    [0.12, -0.26, BLATT_H, 0.024, 0.24, 0.008, ...vein],
    [0.12, 0.02, BLATT_H, 0.024, 0.24, 0.008, ...vein],
  ];
  const stem: Part[] = [[-0.58, -0.04, 0.03, 0.16, 0.08, 0.05, ...stalk]];
  return [
    ...dress(floor, BLATT_DRESS),
    ...(k.gold ? rim : dress(rim, BLATT_DRESS)),
    ...veins,
    ...stem,
    ...(k.rider
      ? figureParts(LOOK)
          .slice(FIGURE_LEGS)
          .map(([f, r, z, ...rest]): Part => [f - 0.06, r, z - 0.12 + BLATT_H, ...rest])
      : []),
  ];
}

/**
 * Glitzi sitzt vorn im Blatt (`RideSpec.perch`, `RideBody.spare`), rechts neben der hochgebogenen Spitze auf dem
 * vorderen Rand, ganz vorn vor dem Kind: größer als in der Palmblatt-Schale der Wüste (dort 0,48; Konzept: „groß genug,
 * dass man sie sieht“). So ragt er von vorn, von der Seite und von hinten aus dem Umriss des Kinds heraus und über den
 * Rand des Blatts (Test in mitwachsen-ride-pillion.test.ts)
 */
export const BLATT_SPARE = { f: 0.32, r: 0.24, z: BLATT_H + 0.07, scale: 0.54 } as const;

/** Ein Bausch Moos, der beim „pluff“ aufstiebt (Teile um seine Mitte, unten bei 0) */
export const flockeParts = (color: string, size: number): Part[] => [
  [-size / 2, -size / 2, 0, size, size, size, color, color],
];
