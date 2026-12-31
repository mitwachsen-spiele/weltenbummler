// Das Lichternetz von innen – Aussehen (#255 X7, Schritt b „Tür und Zone 1“): Farben, Muster, Licht und Dinge für die
// neutrale Szene drinnen (mitwachsen-inside-3d.ts über der Schulter und von oben, mitwachsen-inside-2d.ts ohne 3D), wie
// das Aussehen des Biberbaus. Hub-Seite „Pilzwelt öffnen“, Teil H, Licht und Kamera: „Dämmrig, aber nie dunkel um Jonas.
// Die Fäden geben Licht, mehr mit jedem geweckten Knoten. Über die Schulter wie alle Orte, keine Decke, Wände vorn
// durchsichtig.“ Darum ein sanftes Dunkel von oben, gedämpftes Grundlicht und als Lichtinseln kleine Knäuel aus Fäden an
// den Wänden, die lila glimmen (die neutralen Laternen). Skizze 9: weiche Erdwände, an ihnen lila Fäden.
// Zone 1, die Fadengänge (Hub-Seite: „Treppe hinab (1), lange Gänge zwischen Erdwänden mit Wurzeln und dunklen Fäden
// (2), der erste schlafende Knoten (3). Wandfarbe warmes Erdbraun“): Wände aus warmer Erde (Muster `rinde`: Fasern und
// Wurzeln), Boden aus Erde (Muster `fell`, Töne je Feld), am Wandfuß ein Band aus dunklen Fäden. Eine eigene Note je
// Raum: der Raum an der Hutklappe (1) mit der Treppe hinab erdbraun, die Nische mit dem Moosnest weich lila wie das Moos
// oben, der lange Gang (2) dunkler, die Wurzelkammer heller und wurzelig, der Raum mit dem ersten Knoten (3) ein wenig
// lila. Dinge: die Hutklappe von innen (ein Kranz aus Pilzhut, in der Mitte rund das lila Licht des Pilzwalds), das Loch
// hinab in den Knollenkeller (bis Schritt c zu: ein Netz aus Fäden darüber), das Moosnest (ein runder Wulst aus lila
// Moos, darin weiches Moos und ein Kissen), das Ende der Fadenröhre in der Wand links neben der Klappe (ein Knäuel aus
// Fäden, dort kommt später der Geheimweg an), in der Wurzelkammer das Schneckenhaus, im Raum (3) der erste schlafende
// Knoten (ein flaches Knäuel aus matten Fäden am Boden, Jonas läuft hinein) und an den Wänden dunkle Fäden und Wurzeln.
// Kein Gold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Tür und Zone 1 (#255 X7b)“)

import type { Dir, Fine, Part } from '../../../../lib/games/front';
import {
  BACK,
  STEP,
  across,
  cellHash,
  faceBox,
  floorsBeside,
  wallSpots,
  type InsideDark,
  type InsideLook3D,
  type InsideNote,
  type LookGrid,
  type NoteAt,
  type WallSpot,
} from '../../mitwachsen-inside-look';
import { placeCells, placeRooms, placeUp, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { KNOTEN, LICHTERNETZ_DOOR, LICHTERNETZ_PLACE, LICHTERNETZ_STAIRS, VORHANG } from './mitwachsen-lichternetz';
import { LICHTERNETZ_BUILT } from './mitwachsen-lichternetz-bau';

/**
 * Farben drinnen: warmes Erdbraun (Skizze 9: Wände #7a5c48 und #6e5242, Boden #6a5040), Wurzeln, das lila Moos des
 * Pilzwalds, matte und leuchtende Fäden, das Licht von oben durch die Klappe; kein Gold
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
} as const;
const C = LICHTERNETZ_COLORS;
const RINDE: Fine = { skin: 'rinde' };
const MOOS: Fine = { skin: 'fell' };
const SHINE: Fine = { halo: true, noShadow: true };

/**
 * Das Dunkel von oben (2D): sanft (dämmrig, nie dunkel um Jonas), lila getönt; Lichtinseln um Jonas, an den Knäueln
 * aus Fäden an den Wänden, an der Hutklappe (das Licht von oben) und um Glimmer
 */
export const LICHTERNETZ_TOP: InsideDark = {
  color: C.shade,
  mask: 0.5,
  bright: 0.2,
  hole: 3.6,
  lantern: 2.2,
  door: 3.4,
  most: 32,
  fade: 2000,
  glow: { color: '#d8b0ff', alpha: 0.1 },
  beacon: 1.6,
  companion: 2.2,
  morning: 1.9,
};

/**
 * Note je Raum der Fadengänge: der Raum an der Hutklappe (1) erdbraun, die Nische mit dem Moosnest weich lila, der lange
 * Gang (2) dunkler, die Wurzelkammer heller, der Raum mit dem ersten Knoten (3) mit einem Hauch Lila. Die übrigen Zonen
 * kommen mit ihren Schritten
 */
export const LICHTERNETZ_NOTES = {
  eingang: { band: '#5a4a6e', floor: ['#6a5040', '#644c3c', '#705444'] },
  nische: { band: '#6a5a8e', floor: ['#6e5a7a', '#685474', '#745e80'] },
  gang: { band: '#4e4060', floor: ['#5a4434', '#544030', '#604838'] },
  wurzelkammer: { band: '#5a4a6e', floor: ['#7a5e48', '#745844', '#80644c'] },
  knotenraum: { band: '#5e4e78', floor: ['#665046', '#604a42', '#6c564a'] },
} as const satisfies Record<string, InsideNote>;
export type LichternetzOrt = keyof typeof LICHTERNETZ_NOTES;

/**
 * Welcher Raum ist ein Feld im Plan der Fadengänge (Spalte, Zeile wie im Text)? Unten (ab Zeile 21) der Raum an der
 * Hutklappe, darin rechts die Nische mit dem Moosnest (Spalten 14 bis 18 ab Zeile 26); darüber der lange Gang (Zeilen 11
 * bis 20), links in ihm die Wurzelkammer (Zeilen 14 und 15, bis Spalte 10); oben der Raum mit dem ersten Knoten
 */
export function ortOf(c: number, r: number): LichternetzOrt {
  if (r >= 26 && c >= 14 && c <= 18) return 'nische';
  if (r >= 21) return 'eingang';
  if (r >= 14 && r <= 15 && c <= 10) return 'wurzelkammer';
  if (r >= 11) return 'gang';
  return 'knotenraum';
}

/** Raum je Boden-Feld der Karte (neutral `placeRooms`), je Welt einmal */
export const lichternetzOrte = (world: World, grid: LookGrid): ReadonlyMap<string, LichternetzOrt> =>
  placeRooms(world, 'lichternetz', LICHTERNETZ_PLACE, LICHTERNETZ_BUILT, (x, y) => grid.cell(x, y).wall, ortOf);

/** Note je Feld für die neutrale Szene (`InsideLook3D.notes`) */
export function lichternetzNotes(world: World, grid: LookGrid): NoteAt {
  const orte = lichternetzOrte(world, grid);
  return (x, y) => {
    const o = orte.get(`${x},${y}`);
    return o && LICHTERNETZ_NOTES[o];
  };
}

/** Felder eines Zeichens in den gebauten Zonen auf der Karte (neutral `placeCells`) */
const cellsOn = (world: World, ch: string, floor?: string) =>
  placeCells(world, 'lichternetz', LICHTERNETZ_PLACE, LICHTERNETZ_BUILT, ch, floor);

/** Eine Fläche an der Wand quer über `cells` (Richtung `to` in die Wand), von `lo` bis `hi` entlang, auf Höhe `z` */
function wallFace(cells: readonly (readonly [number, number])[], to: Dir) {
  const { x0, x1, y0, y1, flat } = across(cells, to);
  const [dx, dy] = STEP[to];
  return (
    lo: number,
    hi: number,
    z: number,
    dz: number,
    depth: number,
    color: string,
    top: string,
    fine?: Fine,
  ): Part =>
    flat
      ? [lo, dy > 0 ? y1 - depth : y0, z, hi - lo, depth, dz, color, top, undefined, fine]
      : [dx > 0 ? x1 - depth : x0, lo, z, depth, hi - lo, dz, color, top, undefined, fine];
}

/** Ein runder Fleck an einer Wand: in `rows` Reihen, Mitte `mid` entlang und `zm` hoch, Halbmesser `r` */
function roundOnWall(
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

/**
 * Die Hutklappe von innen (die Tür `T`): in der Wand hinter den zwei Feldern der Tür ein Kranz aus Pilzhut (warmes Braun
 * wie die Klappe draußen), in der Mitte rund das lila Licht des Pilzwalds, das durch die Klappe fällt (leuchtet weich); so
 * findet Jonas den Weg hinaus
 */
function klappeInside(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, LICHTERNETZ_DOOR.ch, LICHTERNETZ_DOOR.floor);
  if (!cells.length) return [];
  const down = BACK[placeUp(world, 'lichternetz', LICHTERNETZ_PLACE)];
  const h = grid.cell(cells[0]![0], cells[0]![1]).h;
  const face = wallFace(cells, down);
  const { x0, x1, y0, y1, flat } = across(cells, down);
  const [a, b] = flat ? [x0, x1] : [y0, y1];
  const mid = (a + b) / 2;
  return [
    ...roundOnWall(face, mid, h + 1.0, 0.95, 7, 0.08, C.cap, C.capTop),
    ...roundOnWall(face, mid, h + 1.0, 0.72, 6, 0.1, C.daylight, C.daylightCore, SHINE),
    face(mid - 0.22, mid + 0.22, h + 0.8, 0.4, 0.11, C.daylightCore, C.daylightCore, SHINE),
  ];
}

/**
 * Ein Loch, das noch zu ist (bis Schritt c `U` hinab in den Knollenkeller): eine dunkle runde Öffnung im Boden, darüber
 * ein Netz aus matten Fäden (drei längs, drei quer); fest, man stößt sanft dagegen
 */
function closedHole(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const ch of stairsClosed(LICHTERNETZ_STAIRS, LICHTERNETZ_BUILT)) {
    const cells = cellsOn(world, ch);
    if (!cells.length) continue;
    const h = grid.cell(cells[0]![0], cells[0]![1]).h;
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const [rx, ry] = [(x1 - x0) / 2 - 0.1, (y1 - y0) / 2 - 0.1];
    for (let i = 0; i < 6; i++) {
      const dy = -ry + ((2 * ry) / 6) * (i + 0.5);
      const half = rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2));
      out.push([cx - half, cy + dy - ry / 6, h, 2 * half, (2 * ry) / 6, 0.02, C.hole, C.hole]);
    }
    for (const k of [0.25, 0.5, 0.75]) {
      out.push([x0 + 0.1, y0 + (y1 - y0) * k - 0.025, h + 0.03, x1 - x0 - 0.2, 0.05, 0.03, C.thread, C.threadTop]);
      out.push([x0 + (x1 - x0) * k - 0.025, y0 + 0.1, h + 0.03, 0.05, y1 - y0 - 0.2, 0.03, C.thread, C.threadTop]);
    }
  }
  return out;
}

/** Höhe des Moosnests (Oberkante des Wulsts und des Mooses darin über dem Boden) */
export const MOOSNEST = { rim: 0.3, moss: 0.24 } as const;

/**
 * Das Moosnest in der Nische: ein runder Wulst aus lila Moos, darin weiches, helleres Moos, am Kopfende im Norden ein
 * Kissen aus Moos, darüber zwei feine Fäden, die leise glimmen (kein Gold)
 */
export function moosnestParts(x: number, y: number, h: number): Part[] {
  return [
    // der Wulst rundum
    [x + 0.08, y + 0.04, h, 0.84, 0.16, MOOSNEST.rim, C.moss, C.mossTop, undefined, MOOS],
    [x + 0.08, y + 0.8, h, 0.84, 0.16, MOOSNEST.rim, C.moss, C.mossTop, undefined, MOOS],
    [x + 0.02, y + 0.16, h, 0.16, 0.68, MOOSNEST.rim, C.moss, C.mossTop, undefined, MOOS],
    [x + 0.82, y + 0.16, h, 0.16, 0.68, MOOSNEST.rim, C.moss, C.mossTop, undefined, MOOS],
    // das weiche Moos darin
    [x + 0.16, y + 0.18, h, 0.68, 0.64, MOOSNEST.moss, C.mossTop, C.mossLight, undefined, MOOS],
    // das Kissen am Kopfende
    [x + 0.26, y + 0.18, h + MOOSNEST.moss, 0.48, 0.2, 0.08, C.mossLight, C.mossLight, undefined, MOOS],
    // zwei feine Fäden über der Decke
    [x + 0.2, y + 0.52, h + MOOSNEST.moss, 0.6, 0.03, 0.02, C.threadTop, C.threadTop, undefined, SHINE],
    [x + 0.3, y + 0.66, h + MOOSNEST.moss, 0.4, 0.03, 0.02, C.threadTop, C.threadTop, undefined, SHINE],
  ];
}

/** Das Moosnest: Dinge auf Feldern der Gegend */
function nestParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of grid.floors) {
    const c = world.cell(x, y);
    if (c.deco === 'bed') out.push(...moosnestParts(x, y, c.h));
  }
  return out;
}

/**
 * Was in der Wand steckt, auf die Seite zum Gang gemalt: das Ende der Fadenröhre `f` (ein Knäuel aus matten Fäden vor
 * einer runden Öffnung; dort kommt der Geheimweg später an). Nur auf Feldern einer Wand neben Boden
 */
function roehre(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [wx, wy] of cellsOn(world, VORHANG.back))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [hx, hy, hw, hd] = faceBox(f.x, f.y, f.to, 0.04, 0.8);
      out.push([hx, hy, h + 0.25, hw, hd, 0.9, C.hole, C.hole]); // die Öffnung
      for (const [k, z] of [
        [0.5, 0.35],
        [0.65, 0.6],
        [0.4, 0.85],
      ] as const) {
        const [tx, ty, tw, td] = faceBox(f.x, f.y, f.to, 0.08, k);
        out.push([tx, ty, h + z, tw, td, 0.05, C.thread, C.threadTop]); // Fäden quer davor
      }
    }
  return out;
}

/** Richtungen von einem Boden-Feld zu Wänden neben ihm (für Dinge an der Rückwand eines Nebenraums) */
function wallsBeside(grid: LookGrid, x: number, y: number): Dir[] {
  return (['w', 'e', 'n', 's'] as const).filter((d) => grid.cell(x + STEP[d][0], y + STEP[d][1]).wall);
}

/**
 * Der Fund am Ende der Wurzelkammer `S`, bis zur Geschichte nur zum Anschauen: ein leeres Schneckenhaus an der Rückwand
 * (eine Spirale aus drei Lagen, nach oben kleiner, hell wie das Haus einer Schnecke), darüber eine Wurzel
 */
function schneckenhaus(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'S'))
    for (const w of wallsBeside(grid, x, y).slice(0, 1)) {
      const h = grid.cell(x, y).h;
      const [dx, dy] = STEP[w];
      const [mx, my] = [x + 0.5 + dx * 0.2, y + 0.5 + dy * 0.2];
      out.push([mx - 0.3, my - 0.3, h, 0.6, 0.6, 0.22, C.shellDark, C.shell]);
      out.push([mx - 0.22, my - 0.22, h + 0.22, 0.44, 0.44, 0.16, C.shell, C.shellTop]);
      out.push([mx - 0.12, my - 0.12, h + 0.38, 0.24, 0.24, 0.12, C.shellTop, C.shellTop]);
      out.push([mx - 0.04, my - 0.04, h + 0.5, 0.08, 0.08, 0.05, C.shellDark, C.shellDark]);
      const [rx, ry, rw, rd] = faceBox(x, y, w, 0.1, 0.12);
      out.push([rx, ry, h + 1.0, rw, rd, 0.7, C.root, C.root]);
    }
  return out;
}

/**
 * Der erste schlafende Knoten `k` (2 × 2 Boden im Raum 3): ein flaches, rundes Knäuel aus matten Fäden am Boden mit einer
 * dunkleren Mitte, nach außen laufen vier Fäden; man läuft hinein (geweckt wird er mit Schritt d)
 */
export function knotenParts(cx: number, cy: number, h: number): Part[] {
  const out: Part[] = [];
  const r = 0.75;
  for (let i = 0; i < 6; i++) {
    const dy = -r + ((2 * r) / 6) * (i + 0.5);
    const half = Math.sqrt(Math.max(0, r * r - dy * dy));
    out.push([cx - half, cy + dy - r / 6, h, 2 * half, (2 * r) / 6, 0.06, C.knot, C.knotTop]);
  }
  out.push([cx - 0.3, cy - 0.3, h + 0.06, 0.6, 0.6, 0.08, C.thread, C.threadTop]);
  out.push([cx - 0.12, cy - 0.12, h + 0.14, 0.24, 0.24, 0.05, C.knot, C.knot]);
  for (const [dx, dy] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const) {
    const [len, w] = [0.55, 0.05];
    out.push(
      dx
        ? [dx > 0 ? cx + r - 0.1 : cx - r - len + 0.1, cy - w / 2, h, len, w, 0.03, C.thread, C.threadTop]
        : [cx - w / 2, dy > 0 ? cy + r - 0.1 : cy - r - len + 0.1, h, w, len, 0.03, C.thread, C.threadTop],
    );
  }
  return out;
}

/** Die schlafenden Knoten der gebauten Zonen (je vier Felder `k` ein Knoten) */
function knoten(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, KNOTEN);
  if (!cells.length) return [];
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const [cx, cy] = [(Math.min(...xs) + Math.max(...xs) + 1) / 2, (Math.min(...ys) + Math.max(...ys) + 1) / 2];
  return knotenParts(cx, cy, grid.cell(cells[0]![0], cells[0]![1]).h);
}

/** Kleine Dinge an den Wänden: dunkle Fäden, Wurzeln und Knäuel, fest je Feld */
export const LICHTERNETZ_CLUTTER = { share: 0.18, gap: 3 } as const;

/** Felder, an die nichts an die Wand kommt: Tür, Löcher, Fund, Bett, Röhre, Knoten, Ankunft */
function keptCells(world: World): (readonly [number, number])[] {
  const way = world.insides?.get('lichternetz');
  return [
    ...['T', 'U', 'V', 'W', 'S', 'B', KNOTEN, VORHANG.back].flatMap((ch) => cellsOn(world, ch)),
    ...(way?.landing ?? []),
  ];
}

/** Wo die kleinen Dinge an den Wänden stehen: an geraden Wänden (neutral, `wallSpots`), nie an Tür, Löchern, Fund */
export function lichternetzClutterSpots(world: World, grid: LookGrid): WallSpot[] {
  return wallSpots(grid, world, {
    share: LICHTERNETZ_CLUTTER.share,
    salt: 77,
    gap: LICHTERNETZ_CLUTTER.gap,
    keep: keptCells(world),
    near: 1,
  });
}

/** Dunkle Fäden quer über die Wand, Wurzeln, die oben aus der Erde hängen, und kleine Knäuel aus Fäden */
export function lichternetzClutter(world: World, grid: LookGrid): Part[] {
  return lichternetzClutterSpots(world, grid).flatMap(({ x, y, to }): Part[] => {
    const h = grid.cell(x, y).h;
    const k = cellHash(x, y, 79);
    if (k < 0.45) {
      // zwei dunkle Fäden quer über die Wand, leicht schräg (zwei Stücke je Faden)
      const [ax, ay, aw, ad] = faceBox(x, y, to, 0.06, 1);
      const [bx, by, bw, bd] = faceBox(x, y, to, 0.06, 0.7);
      return [
        [ax, ay, h + 0.9, aw, ad, 0.04, C.thread, C.threadTop],
        [bx, by, h + 0.6, bw, bd, 0.04, C.thread, C.threadTop],
      ];
    }
    const [dx, dy] = STEP[to];
    const mx = x + 0.5 + dx * 0.42;
    const my = y + 0.5 + dy * 0.42;
    if (k < 0.8)
      // eine Wurzel, die oben aus der Erde kommt und nach unten hängt
      return [
        [mx - 0.05, my - 0.05, h + 1.15, 0.1, 0.1, 0.55, C.root, C.root, undefined, RINDE],
        [mx - 0.04 - dx * 0.08, my - 0.04 - dy * 0.08, h + 0.85, 0.08, 0.08, 0.32, C.rootDark, C.root],
      ];
    // ein kleines Knäuel aus matten Fäden am Fuß der Wand
    return [[mx - 0.14, my - 0.14, h, 0.28, 0.28, 0.12, C.knot, C.threadTop]];
  });
}

/** Alle Dinge des gebauten Lichternetzes */
export const lichternetzThings = (world: World, grid: LookGrid): Part[] => [
  ...klappeInside(world, grid),
  ...closedHole(world, grid),
  ...nestParts(world, grid),
  ...roehre(world, grid),
  ...schneckenhaus(world, grid),
  ...knoten(world, grid),
  ...lichternetzClutter(world, grid),
];

/** Aussehen des Lichternetzes drinnen für die neutrale Szene */
export const LICHTERNETZ_LOOK: InsideLook3D = {
  realm: 'lichternetz',
  colors: C,
  skins: { wall: 'rinde', floor: 'fell' },
  floorTones: LICHTERNETZ_NOTES.eingang.floor,
  drift: C.drift,
  bottom: 0.6,
  dark: C.dark,
  stair: C.stair,
  // dämmrig, nie dunkel: von oben ein helles Lila, von unten Erdbraun, gedämpft; Knäuel aus Fäden an den Wänden glimmen
  // lila (die neutralen Lichtinseln), das Licht um die Figur warm (Vorgabe)
  light: { sky: '#eadcf8', ground: '#40302a', hemi: 0.75, bright: 1.25, near: 2.0, lantern: 1.2 },
  lanternGap: 6,
  wallReach: 2,
  things: lichternetzThings,
  notes: lichternetzNotes,
  top: LICHTERNETZ_TOP,
};

/** Für Tests: die Felder eines Zeichens in den gebauten Zonen auf der Karte */
export const lichternetzCells = cellsOn;
/** Für Tests: der Raum je Feld */
export const lichternetzOrtAt = (world: World, grid: LookGrid, p: readonly [number, number]) =>
  lichternetzOrte(world, grid).get(`${p[0]},${p[1]}`);
