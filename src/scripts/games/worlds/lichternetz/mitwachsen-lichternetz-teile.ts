// Das Lichternetz von innen – gemeinsame Teile des Aussehens (#255 X7c, wie die Teile des Biberbaus): Farben, Feinheiten
// und kleine Helfer, die das Aussehen der Zonen (mitwachsen-lichternetz-look.ts) und die Dinge in Knollenkeller und
// Lamellensaal (mitwachsen-lichternetz-dinge.ts) teilen. Rein, ohne DOM und Three.js. Fläche an der Wand, Wände neben
// einem Feld und zusammenhängende Stücke sind neutral (mitwachsen-inside-stuecke.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Lichternetz: Tür und Zone 1 (#255 X7b)“ und „Lichternetz:
// Zonen 2 und 3 (#255 X7c)“)

import type { Fine, Part } from '../../../../lib/games/front';
import type { wallFace } from '../../mitwachsen-inside-stuecke';
import { placeCells } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { LICHTERNETZ_PLACE } from './mitwachsen-lichternetz';
import { LICHTERNETZ_BUILT } from './mitwachsen-lichternetz-bau';

/**
 * Farben drinnen: warmes Erdbraun (Skizze 9: Wände #7a5c48 und #6e5242, Boden #6a5040), Wurzeln, das lila Moos des
 * Pilzwalds, matte und leuchtende Fäden, das Licht von oben durch die Klappe; seit Schritt c das Rosa-Grau des
 * Knollenkellers, das Creme des Lamellensaals (Hub-Seite: „Wandfarbe Rosa-Grau“, „Wandfarbe Creme“), die Knollen im
 * Lager, der Tauteich hinter dem Lichtfenster und das Braun des Huts am Rand des Saals. Kein Gold
 */
export const LICHTERNETZ_COLORS = {
  wall: '#6e5242',
  wallTop: '#7a5c48',
  floor: '#5e4636',
  floorTop: '#6a5040',
  band: '#5a4a6e',
  bandDot: '#8a7aa8',
  lamp: '#d8b0ff',
  bracket: '#4a3a5a',
  stair: '#7a5c48',
  dark: '#221a2a',
  shade: '#2a2030',
  root: '#8a6a50',
  rootDark: '#6a4e3a',
  moss: '#7462b4',
  mossTop: '#8a76cc',
  mossLight: '#a594e3',
  thread: '#8a7aa8',
  threadTop: '#9c8cb8',
  threadLit: '#e08cff',
  knot: '#7a6a96',
  knotTop: '#8a7aa8',
  cap: '#8e5e40',
  capTop: '#ad7a52',
  daylight: '#d8ccf2',
  daylightCore: '#f4eeff',
  hole: '#1e1626',
  shell: '#e6d6b8',
  shellTop: '#f3e8d0',
  shellDark: '#b89a72',
  drift: '#6a5040',
  // seit Schritt c (#255 X7c)
  rose: '#8a7278',
  roseTop: '#9c8489',
  cream: '#cbbc9c',
  creamTop: '#ddd0b4',
  gill: '#e2d6bc',
  gillTop: '#f0e6d2',
  gillLine: '#c8b894',
  knolle: '#8a6444',
  knolleTop: '#a47a54',
  knolleDark: '#6e4e34',
  nook: '#3a2c34',
  water: '#6a94b8',
  waterDeep: '#4e7aa0',
  waterLight: '#cfe4f4',
  pad: '#3e5e46',
  padTop: '#557a5a',
  stripe: '#f2e8cc',
} as const;
export const C = LICHTERNETZ_COLORS;
export const RINDE: Fine = { skin: 'rinde' };
export const MOOS: Fine = { skin: 'fell' };
export const SHINE: Fine = { halo: true, noShadow: true };

/** Felder eines Zeichens in den gebauten Zonen auf der Karte (neutral `placeCells`), mit `floor` nur in dieser Zone */
export const cellsOn = (world: World, ch: string, floor?: string) =>
  placeCells(world, 'lichternetz', LICHTERNETZ_PLACE, LICHTERNETZ_BUILT, ch, floor);

/** Ein runder Fleck an einer Wand: in `rows` Reihen, Mitte `mid` entlang und `zm` hoch, Halbmesser `r` */
export function roundOnWall(
  face: ReturnType<typeof wallFace>,
  mid: number,
  zm: number,
  r: number,
  rows: number,
  depth: number,
  color: string,
  top: string,
  fine?: Fine,
): Part[] {
  const out: Part[] = [];
  for (let i = 0; i < rows; i++) {
    const dz = -r + ((2 * r) / rows) * (i + 0.5);
    const half = Math.sqrt(Math.max(0, r * r - dz * dz));
    out.push(face(mid - half, mid + half, zm + dz - r / rows, (2 * r) / rows, depth, color, top, fine));
  }
  return out;
}

/** Eine runde, flache Scheibe am Boden um (cx, cy) mit Halbmessern `rx`, `ry`, in `rows` Streifen, auf Höhe `z` */
export function roundOnFloor(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  z: number,
  dz: number,
  rows: number,
  color: string,
  top: string,
  fine?: Fine,
): Part[] {
  const out: Part[] = [];
  for (let i = 0; i < rows; i++) {
    const dy = -ry + ((2 * ry) / rows) * (i + 0.5);
    const half = rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2));
    out.push([cx - half, cy + dy - ry / rows, z, 2 * half, (2 * ry) / rows, dz, color, top, undefined, fine]);
  }
  return out;
}
