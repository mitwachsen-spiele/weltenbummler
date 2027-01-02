// Der Biberbau von innen – gemeinsame Teile des Aussehens (#255 X6c, wie die Teile der Glutküche): Farben, Feinheiten
// und kleine Helfer, die das Aussehen der Zonen (mitwachsen-biberbau-look.ts) und die Dinge in Vorrat, Werkstatt und
// Teichfenster-Gang (mitwachsen-biberbau-dinge.ts) teilen. Rein, ohne DOM und Three.js.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Biberbau: Tür und Zone 1 (#255 X6b)“ und „Biberbau: Zonen 2
// und 3 (#255 X6c)“)

import type { Fine } from '../../../../lib/games/front';
import { placeCells } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { BIBERBAU_PLACE } from './mitwachsen-biberbau';
import { BIBERBAU_BUILT } from './mitwachsen-biberbau-bau';

/**
 * Farben drinnen: Holzbraun, Erde, Moosgrün, Herbstlaub, Bernstein; seit Schritt c dazu das kühle Blau der Teichfenster
 * (Hub-Seite: „Die Teichfenster bringen kühles Blau“), Seerosen, Rinde und helle Nagespäne. Kein Gold
 */
export const BIBERBAU_COLORS = {
  wall: '#6a4a30',
  wallTop: '#86603e',
  floor: '#6e5238',
  floorTop: '#8c6a48',
  band: '#5f8a3e',
  bandDot: '#88ad58',
  lamp: '#f2b26a',
  bracket: '#5e3c22',
  stair: '#8a6038',
  dark: '#24180f',
  shade: '#2e2016',
  stick: '#7a5030',
  stickTop: '#9a6a40',
  stickDark: '#5e3c22',
  stickLight: '#b0804e',
  moss: '#5f8a3e',
  mossTop: '#7aa64e',
  leaf1: '#c4703a',
  leaf2: '#a8502e',
  leaf3: '#b88a44',
  leafTop: '#d48a4a',
  root: '#8a6a4a',
  daylight: '#bfe0a0',
  daylightCore: '#e8f4cc',
  bark: '#6e4a2c',
  barkTop: '#8c6440',
  drift: '#8c6a48',
  // seit Schritt c (#255 X6c)
  shelf: '#7e5634',
  shelfTop: '#9c7048',
  chips: '#d8c09a',
  chipsDark: '#c0a47c',
  water: '#3f7896',
  waterDeep: '#2c5a78',
  waterLight: '#8cc4dc',
  glass: '#b4dcec',
  stem: '#4f7f4a',
  pad: '#3f6a3a',
  padTop: '#5a8a4c',
  boat: '#3a2818',
  hole: '#1a120c',
} as const;
export const C = BIBERBAU_COLORS;
export const WOOD: Fine = { skin: 'holz' };
export const RINDE: Fine = { skin: 'rinde' };
export const MOOS: Fine = { skin: 'fell' };
export const SHINE: Fine = { halo: true, noShadow: true };

/** Felder eines Zeichens in den gebauten Zonen auf der Karte (neutral `placeCells`) */
export const cellsOn = (world: World, ch: string, floor?: string) =>
  placeCells(world, 'biberbau', BIBERBAU_PLACE, BIBERBAU_BUILT, ch, floor);

// Fläche an der Wand, Wände neben einem Feld und zusammenhängende Stücke sind seit #255 X7c neutral
// (mitwachsen-inside-stuecke.ts), hier weitergereicht für die Nutzer im Biberbau
export { wallFace, wallsBeside, cellGroups as groupsOf } from '../../mitwachsen-inside-stuecke';
