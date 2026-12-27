// Die Glutküche von innen – gemeinsame Teile des Aussehens (#255 X4c): Farben, Feinheiten und kleine Helfer, die das
// Aussehen der Zonen (mitwachsen-glutkueche-look.ts) und die Dinge in Backstube und Saal (mitwachsen-glutkueche-dinge.ts)
// teilen. Rein, ohne DOM und Three.js.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Glutküche: Tür und Zone 1 (#255 X4b)“ und „Glutküche: Zonen 2
// und 3 (#255 X4c)“)

import type { Dir, Fine } from '../../../../lib/games/front';
import { STEP, type LookGrid } from '../../mitwachsen-inside-look';
import { placeCells } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GLUTKUECHE_PLACE } from './mitwachsen-glutkueche';
import { GLUTKUECHE_BUILT } from './mitwachsen-glutkueche-bau';

/** Farben drinnen: Basalt, Terrakotta, Creme, Honig, Kupfer, Holz; kein Gold */
export const GLUTKUECHE_COLORS = {
  wall: '#5e4a40',
  wallTop: '#7a6252',
  floor: '#a85e3a',
  floorTop: '#d98a5a',
  band: '#f3dcc0',
  bandDot: '#ffc070',
  lamp: '#ffd9a0',
  bracket: '#9a5a2a',
  stair: '#c98a5a',
  dark: '#3a241c',
  tile: '#f3dcc0',
  tileShade: '#e8c8a4',
  copper: '#c47a3a',
  copperDark: '#9a5a2a',
  wood: '#8a5a34',
  woodTop: '#a87444',
  quilt: '#d8564a',
  quiltTop: '#e86a6a',
  sheet: '#fff6ea',
  ember: '#ffb04a',
  emberCore: '#ffe2a0',
  glass: '#ffc070',
  outside: '#ff9a50',
  outsideCore: '#ffd27a',
  berry: '#c8406a',
  berry2: '#7a52b8',
  mushroom: '#ffb85a',
  mushroomStem: '#f3dcc0',
  herb: '#7a9a4a',
  jar: ['#f7b6c8', '#9fd8c8', '#ffd27a', '#b8a8f0', '#ffffff'],
  drift: '#e8c8a4',
  // seit Schritt c: Mehl, Asche, Tischtuch und Geschirr, die Hängelampen (aus)
  flour: '#fff4e2',
  flourShade: '#ecd8bc',
  ash: '#8a7a70',
  ashTop: '#a69688',
  plate: '#fffaf2',
  cup: '#9fd8c8',
  lampOff: '#e8d4b4',
} as const;
export const SHINE: Fine = { halo: true, noShadow: true };
export const WOOD: Fine = { skin: 'holz' };
export const METALL: Fine = { skin: 'metall' };

/** Felder eines Zeichens in den gebauten Zonen auf der Karte (neutral `placeCells`) */
export const cellsOn = (world: World, ch: string, floor?: string) =>
  placeCells(world, 'glutkueche', GLUTKUECHE_PLACE, GLUTKUECHE_BUILT, ch, floor);

export const BACK: Readonly<Record<Dir, Dir>> = { n: 's', s: 'n', e: 'w', w: 'e' };
export const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;

/** Die Nachbarn eines Felds, die im Gitter Boden sind, je mit der Richtung von dort zurück zum Feld */
export function floorsBeside(grid: LookGrid, x: number, y: number): { x: number; y: number; to: Dir }[] {
  const out: { x: number; y: number; to: Dir }[] = [];
  for (const d of ['n', 'e', 's', 'w'] as const) {
    const [nx, ny] = [x + STEP[d][0], y + STEP[d][1]];
    if (!grid.cell(nx, ny).wall) out.push({ x: nx, y: ny, to: BACK[d] });
  }
  return out;
}

/** Ein Quader quer über die Felder `cells` an ihrer Seite `to` (Richtung von den Feldern in die Wand) */
export function across(cells: readonly (readonly [number, number])[], to: Dir) {
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  return {
    x0: Math.min(...xs),
    x1: Math.max(...xs) + 1,
    y0: Math.min(...ys),
    y1: Math.max(...ys) + 1,
    flat: !STEP[to][0],
  };
}
