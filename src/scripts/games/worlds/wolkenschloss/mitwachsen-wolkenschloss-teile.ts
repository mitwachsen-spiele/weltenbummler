// Das Wolkenschloss von innen – Farben und kleine Helfer für das Aussehen (#255 X5c), geteilt von
// mitwachsen-wolkenschloss-look.ts (Zone 1, Noten, Wände) und mitwachsen-wolkenschloss-schloss.ts (die Dinge im Schloss)
// – rein, ohne DOM und Three.js. Gold kommt hier nicht vor: Gold ist nur an den Hüpfkanten (Aktion, aus
// mitwachsen-portals.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Wolkenschloss: Tür und Zone 1 (#255 X5b)“ und „Wolkenschloss:
// Zonen 2 und 3 (#255 X5c)“)

import type { Dir, Fine } from '../../../../lib/games/front';
import { STEP, type LookGrid } from '../../mitwachsen-inside-look';
import { placeCells } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { WOLKENSCHLOSS_PLACE } from './mitwachsen-wolkenschloss';
import { WOLKENSCHLOSS_BUILT } from './mitwachsen-wolkenschloss-bau';

/** Farben drinnen: Wolkenweiß, Pastell, Himmelblau, Dunst; Gold nur an den Hüpfkanten (Aktion) */
export const WOLKENSCHLOSS_COLORS = {
  wall: '#e9eef9',
  wallTop: '#fbfcff',
  floor: '#e6ecf8',
  floorTop: '#fbfcff',
  band: '#f7e4ee',
  bandDot: '#d9cdf3',
  lamp: '#fff6e0',
  bracket: '#d9cdf3',
  stair: '#f1ecfa',
  dark: '#9fc6ec',
  sky: '#bfe0fb',
  haze: '#d6ebfc',
  hazeSide: '#c4dcf4',
  stone: '#f4f1fb',
  stoneShade: '#ddd7ef',
  gate: '#e8e1f6',
  gateTop: '#f6f2fd',
  ring: '#d9cdf3',
  ringTop: '#e8dff8',
  pink: '#f7d3e6',
  lilac: '#dccff5',
  mint: '#cdeedd',
  roof: ['#f7c6d9', '#cdbff0', '#bfe0fb'],
  quilt: ['#f7c6d9', '#cdeedd', '#fff0b8', '#d9cdf3'],
  rainbow: ['#f9cfd8', '#fde0c2', '#fff2bc', '#d6f1d6', '#cfe4fb', '#e0d4f7'],
  // seit Schritt c: Wolkenstein im Schloss (Mauern je Raum getönt), Holz der Harfe, Sterne, das Himmelbett
  mauer: '#eceaf6',
  mauerTop: '#fbfaff',
  rosa: '#f4d9e6',
  rosaTop: '#fcecf3',
  lila: '#e1d8f4',
  lilaTop: '#f1ecfc',
  sims: '#f8f4ff',
  simsShade: '#ddd5ee',
  harp: '#cbb6e8',
  harpDark: '#a993cf',
  string: '#f4f0ff',
  star: '#fff4c4',
  starDeep: '#cdd6f6',
  bedFrame: '#f6f3ff',
  sheet: '#ffffff',
  blanket: '#cfe4fb',
  canopy: '#f7c6d9',
  canopyTop: '#fbe0ea',
  post: '#d9cdf3',
  // seit Schritt d: die Mauern des Glockensaals himmelblau
  saal: '#d9e6f8',
  saalTop: '#eef4fd',
} as const;

/** Weich, ohne Schatten (Wolke und Pastell werfen hier keine harten Schatten) */
export const SOFT: Fine = { noShadow: true };
export const QUILT: Fine = { skin: 'quilt', noShadow: true };
export const CLOUD: Fine = { skin: 'schnee', noShadow: true };
/** Leuchtet weich (Sterne, die Saiten der Windharfe, wenn sie klingt) */
export const SHINE: Fine = { halo: true, noShadow: true };

/** Felder eines Zeichens in den gebauten Zonen auf der Karte (neutral `placeCells`) */
export const cellsOn = (world: World, ch: string, floor?: string) =>
  placeCells(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, WOLKENSCHLOSS_BUILT, ch, floor);

/**
 * Auf welcher Seite der Felder `cells` (einer Tür, einer Treppe, eines Tors: nebeneinander am Rand einer Zone) die Wand
 * liegt: die Richtung, in der neben jedem Feld Wand ist und gegenüber Boden. Keine solche Richtung: undefined
 */
export function wallSide(grid: LookGrid, cells: readonly (readonly [number, number])[]): Dir | undefined {
  return (['n', 'e', 's', 'w'] as const).find((d) =>
    cells.every(([x, y]) => {
      const [dx, dy] = STEP[d];
      return grid.cell(x + dx, y + dy).wall && !grid.cell(x - dx, y - dy).wall;
    }),
  );
}
