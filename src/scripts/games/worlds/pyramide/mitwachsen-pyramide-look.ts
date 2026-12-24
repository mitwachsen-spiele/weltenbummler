// Pyramide von innen – Aussehen der eigenen Ansicht (#234 P6): Farben, Muster, Licht und Dinge für die neutrale Szene
// drinnen (mitwachsen-inside-3d.ts, `InsideLook3D` aus mitwachsen-inside-look.ts). Sandstein in warmen Tönen, kein Rot, Gold nur für Aktionen (der
// Raus-Knopf). Die Wände tragen bis P7 das vorhandene Muster großer Steinblöcke, der Boden das ruhige Gewebe wie
// festgetretener Sand (wie im Test-Gang); Sandstein, Platte und Band mit Hieroglyphen kommen mit P7. Dunkel ist es
// warm-bräunlich, nie schwarz; das Dunkel der Ansicht von oben kommt mit P8.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramiden-Ansicht (#234 P6)“)

import type { Part } from '../../../../lib/games/front';
import type { InsideLook3D, LookGrid } from '../../mitwachsen-inside-look';
import type { World } from '../../mitwachsen-world';

/** Farben drinnen: Sandstein, Boden, gemaltes Band, Laterne, Treppe, das warme Dunkel, Bett und Sarkophag */
export const PYRAMIDE_COLORS = {
  wall: '#cfa66c',
  wallTop: '#a98656',
  floor: '#a9824f',
  floorTop: '#b99263',
  band: '#b97f45',
  bandDot: '#ecd08a',
  lamp: '#ffd98a',
  bracket: '#6b4a30',
  stair: '#e2c793',
  dark: '#2e2218',
  bed: '#8a5a36',
  sheet: '#f1e6cf',
  blanket: '#7fa6c9',
  stone: '#a8916c',
  stoneTop: '#bfa882',
} as const;

/** Holzbett der Bettkammer (das Himmelbett kommt mit P10): Rahmen, Laken, Decke, Kissen */
export function bedParts(x: number, y: number, h: number): Part[] {
  const c = PYRAMIDE_COLORS;
  return [
    [x + 0.06, y + 0.08, h, 0.88, 0.84, 0.32, c.bed],
    [x + 0.1, y + 0.12, h + 0.32, 0.8, 0.76, 0.08, c.sheet],
    [x + 0.32, y + 0.12, h + 0.38, 0.58, 0.76, 0.06, c.blanket],
    [x + 0.12, y + 0.22, h + 0.4, 0.18, 0.56, 0.08, c.sheet],
  ];
}

/** Dinge auf Feldern der Gegend: das Bett, der Sarkophag als Steinblock mit hellem Deckel (Form mit P9) */
export function pyramideThings(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of grid.floors) {
    const c = world.cell(x, y);
    if (c.deco === 'bed') out.push(...bedParts(x, y, c.h));
    else if (c.solid && c.ground === 'stone')
      out.push([x - 0.01, y - 0.01, c.h - 1, 1.02, 1.02, 1.03, PYRAMIDE_COLORS.stone, PYRAMIDE_COLORS.stoneTop]);
  }
  return out;
}

/** Aussehen der Pyramide drinnen für die neutrale Szene */
export const PYRAMIDE_LOOK: InsideLook3D = {
  realm: 'pyramide',
  colors: PYRAMIDE_COLORS,
  skins: { wall: 'eisblock', floor: 'stoff' },
  bottom: 0.6,
  dark: PYRAMIDE_COLORS.dark,
  stair: PYRAMIDE_COLORS.stair,
  light: { sky: '#ffdcae', ground: '#3a2a1d', hemi: 0.5, bright: 1.2, near: 2.4, lantern: 1.5 },
  lanternGap: 6,
  wallReach: 2,
  things: pyramideThings,
};
