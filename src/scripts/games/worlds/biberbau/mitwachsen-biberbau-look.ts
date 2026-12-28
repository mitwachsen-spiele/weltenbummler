// Der Biberbau von innen – Aussehen (#255 X6, Schritt b „Tür und Zone 1“): Farben, Muster, Licht und Dinge für die
// neutrale Szene drinnen (mitwachsen-inside-3d.ts über der Schulter und von oben, mitwachsen-inside-2d.ts ohne 3D), wie
// das Aussehen der Glutküche und des Gartens oben. Hub-Seite „Der Biberbau“, Licht und Kamera: „Warm und dämmrig,
// Holzbraun, Moosgrün, Bernsteinlicht, das nie ins Gold kippt. Die Teichfenster bringen kühles Blau. Über die Schulter,
// Gänge 2 Felder breit, keine Decke.“ Darum ein sanftes Dunkel von oben (schwächer als im Garten), warmes, gedämpftes
// Grundlicht und kleine Laternen aus Bernstein an den Wänden (die neutralen Lichtinseln). Skizze 9a: Gänge aus Holz.
// Zone 1, der Dammtunnel: Wände aus Holz (Muster `holz`, Stöcke und Erde), Boden aus weicher Erde mit Laub (Muster
// `blatt`, Töne je Feld), am Fuß der Wände ein Band aus Moos statt Kacheln. Eine eigene Note je Raum: der Raum am
// Eingang (1) erdbraun, die warme Nische mit dem Blätterbett rötlich warm, der Tunnel (2) dunkler, der lange Gang am Damm
// (3) etwas kühler und feucht, die Stockkammer heller. Dinge: der runde Eingang von innen (ein Kranz aus Stöcken, in der
// Mitte grünes Tageslicht des Waldes), die Rampe aus Ästen hinab zu Vorrat und Werkstatt (bis Schritt c zu: ein Gitter
// aus Ästen davor), das Blätterbett (ein Nest aus Zweigen voller Herbstlaub, ein Kissen aus Moos), in der Stockkammer
// ein Stapel Stöcke, das Ende der Röhre in der Wand neben dem Eingang (ein runder Deckel aus Rinde, dort kommt später der
// Geheimweg an), und kleine Dinge an den Wänden (Wurzeln, Moosbüschel, Bündel aus Zweigen). Kein Gold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Tür und Zone 1 (#255 X6b)“)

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
import { BIBERBAU_DOOR, BIBERBAU_PLACE, BIBERBAU_STAIRS, HINTER } from './mitwachsen-biberbau';
import { BIBERBAU_BUILT } from './mitwachsen-biberbau-bau';

/** Farben drinnen: Holzbraun, Erde, Moosgrün, Herbstlaub, Bernstein; kein Gold */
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
} as const;
const C = BIBERBAU_COLORS;
const WOOD: Fine = { skin: 'holz' };
const RINDE: Fine = { skin: 'rinde' };
const MOOS: Fine = { skin: 'fell' };
const SHINE: Fine = { halo: true, noShadow: true };

/**
 * Das Dunkel von oben (2D): sanft, schwächer als im Garten oben (dämmrig, nicht dunkel), warm getönt; Lichtinseln um
 * Jonas, an den Bernstein-Laternen und am Eingang (Tageslicht)
 */
export const BIBERBAU_TOP: InsideDark = {
  color: C.shade,
  mask: 0.5,
  bright: 0.2,
  hole: 3.6,
  lantern: 2.4,
  door: 3.4,
  most: 32,
  fade: 2000,
  glow: { color: '#f2b26a', alpha: 0.12 },
  beacon: 1.2,
  companion: 2.2,
  morning: 1.9,
};

/**
 * Note je Raum des Dammtunnels: der Raum am Eingang (1) erdbraun, die warme Nische rötlich warm, der Tunnel (2) dunkler,
 * der lange Gang am Damm (3) kühler und feucht, die Stockkammer heller. Die übrigen Zonen kommen mit ihren Schritten
 */
export const BIBERBAU_NOTES = {
  eingang: { band: '#5f8a3e', floor: ['#8c6a48', '#866444', '#92704c'] },
  nische: { band: '#6f9446', floor: ['#9a6646', '#946042', '#a06c4a'] },
  tunnel: { band: '#567c38', floor: ['#765a3e', '#70543a', '#7c6042'] },
  damm: { band: '#4f7a44', floor: ['#7a6448', '#745e44', '#80684c'] },
  stockkammer: { band: '#6f9446', floor: ['#9a7a54', '#947450', '#a08058'] },
} as const satisfies Record<string, InsideNote>;
export type BiberbauOrt = keyof typeof BIBERBAU_NOTES;

/**
 * Welcher Raum ist ein Feld im Plan des Dammtunnels (Spalte, Zeile wie im Text)? Unten (ab Zeile 21) der Raum am Eingang,
 * darin rechts die warme Nische (Spalten 15 bis 19 ab Zeile 27); darüber der Tunnel (Zeilen 17 bis 20), links die
 * Stockkammer (Zeilen 12 bis 14, bis Spalte 10), sonst der lange Gang am Damm
 */
export function ortOf(c: number, r: number): BiberbauOrt {
  if (r >= 27 && c >= 15 && c <= 19) return 'nische';
  if (r >= 21) return 'eingang';
  if (r >= 17) return 'tunnel';
  if (r >= 12 && r <= 14 && c <= 10) return 'stockkammer';
  return 'damm';
}

/** Raum je Boden-Feld der Karte (neutral `placeRooms`), je Welt einmal */
export const biberbauOrte = (world: World, grid: LookGrid): ReadonlyMap<string, BiberbauOrt> =>
  placeRooms(world, 'biberbau', BIBERBAU_PLACE, BIBERBAU_BUILT, (x, y) => grid.cell(x, y).wall, ortOf);

/** Note je Feld für die neutrale Szene (`InsideLook3D.notes`) */
export function biberbauNotes(world: World, grid: LookGrid): NoteAt {
  const orte = biberbauOrte(world, grid);
  return (x, y) => {
    const o = orte.get(`${x},${y}`);
    return o && BIBERBAU_NOTES[o];
  };
}

/** Felder eines Zeichens in den gebauten Zonen auf der Karte (neutral `placeCells`) */
const cellsOn = (world: World, ch: string, floor?: string) =>
  placeCells(world, 'biberbau', BIBERBAU_PLACE, BIBERBAU_BUILT, ch, floor);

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

/**
 * Der runde Eingang von innen (die Tür `T`): in der Wand hinter den zwei Feldern der Tür ein Kranz aus Stöcken, in der
 * Mitte rund das grüne Tageslicht des Waldes (leuchtet weich); so findet Jonas den Weg hinaus
 */
function eingangInside(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, BIBERBAU_DOOR.ch, BIBERBAU_DOOR.floor);
  if (!cells.length) return [];
  const down = BACK[placeUp(world, 'biberbau', BIBERBAU_PLACE)];
  const h = grid.cell(cells[0]![0], cells[0]![1]).h;
  const face = wallFace(cells, down);
  const { x0, x1, y0, y1, flat } = across(cells, down);
  const [a, b] = flat ? [x0, x1] : [y0, y1];
  const mid = (a + b) / 2;
  const out: Part[] = [];
  // der Kranz aus Stöcken: ein Ring in sieben Reihen, außen breiter als das Licht
  const R = 0.95;
  const r = 0.72;
  for (let i = 0; i < 7; i++) {
    const dz = -R + ((2 * R) / 7) * (i + 0.5);
    const outer = Math.sqrt(Math.max(0, R * R - dz * dz));
    const tone = i % 2 ? C.stick : C.stickDark;
    out.push(face(mid - outer, mid + outer, h + 1.0 + dz - R / 7, (2 * R) / 7, 0.08, tone, C.stickTop, WOOD));
  }
  // das Tageslicht in der Mitte, rund
  for (let i = 0; i < 6; i++) {
    const dz = -r + ((2 * r) / 6) * (i + 0.5);
    const half = Math.sqrt(r * r - dz * dz);
    out.push(face(mid - half, mid + half, h + 1.0 + dz - r / 6, (2 * r) / 6, 0.1, C.daylight, C.daylightCore, SHINE));
  }
  out.push(face(mid - 0.22, mid + 0.22, h + 0.8, 0.4, 0.11, C.daylightCore, C.daylightCore, SHINE));
  return out;
}

/**
 * Eine Rampe, die noch zu ist (bis Schritt c `U` hinab zu Vorrat und Werkstatt): Äste liegen schräg hinab, davor ein
 * Gitter aus Ästen (drei hoch, zwei quer), durch das man ins Dämmerlicht unten sieht; fest, man stößt sanft dagegen
 */
function closedRamp(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const up = placeUp(world, 'biberbau', BIBERBAU_PLACE);
  for (const ch of stairsClosed(BIBERBAU_STAIRS, BIBERBAU_BUILT)) {
    const cells = cellsOn(world, ch);
    if (!cells.length) continue;
    const h = grid.cell(cells[0]![0], cells[0]![1]).h;
    for (const [x, y] of cells) out.push([x + 0.05, y + 0.05, h, 0.9, 0.9, 0.06, C.stair, C.stickTop, undefined, WOOD]);
    const face = wallFace(cells, up);
    const { x0, x1, y0, y1, flat } = across(cells, up);
    const [a, b] = flat ? [x0, x1] : [y0, y1];
    // drei Äste hoch, zwei quer, ein Stück vor der Wand
    for (const k of [0.2, 0.5, 0.8]) {
      const m = a + (b - a) * k;
      out.push(face(m - 0.06, m + 0.06, h, 1.7, 0.22, C.stick, C.stickTop, WOOD));
    }
    for (const z of [0.55, 1.25]) out.push(face(a + 0.05, b - 0.05, h + z, 0.1, 0.24, C.stickDark, C.stickLight, WOOD));
  }
  return out;
}

/** Höhe des Blätterbetts (Oberkante des Laubs über dem Boden) */
export const BLAETTERBETT = { rim: 0.32, leaves: 0.4 } as const;

/**
 * Das Blätterbett in der warmen Nische: ein runder Rand aus Zweigen, darin dicht Herbstlaub in drei warmen Tönen (kein
 * Gold), am Kopfende im Norden ein Kissen aus Moos, darüber ein großes Blatt als Decke
 */
export function blaetterbettParts(x: number, y: number, h: number): Part[] {
  const out: Part[] = [
    // der Rand aus Zweigen, rundum
    [x + 0.02, y + 0.06, h, 0.96, 0.14, BLAETTERBETT.rim, C.stick, C.stickTop, undefined, WOOD],
    [x + 0.02, y + 0.82, h, 0.96, 0.14, BLAETTERBETT.rim, C.stickDark, C.stickTop, undefined, WOOD],
    [x + 0.02, y + 0.2, h, 0.14, 0.62, BLAETTERBETT.rim, C.stickDark, C.stickLight, undefined, WOOD],
    [x + 0.84, y + 0.2, h, 0.14, 0.62, BLAETTERBETT.rim, C.stick, C.stickLight, undefined, WOOD],
    // das Laub darin
    [x + 0.14, y + 0.18, h, 0.72, 0.66, BLAETTERBETT.leaves - 0.04, C.leaf2, C.leaf1],
    // das Kissen aus Moos am Kopfende
    [x + 0.24, y + 0.12, h + BLAETTERBETT.leaves - 0.04, 0.52, 0.22, 0.1, C.moss, C.mossTop, undefined, MOOS],
    // die Decke: ein großes Blatt, dazu ein paar Blätter obenauf
    [x + 0.14, y + 0.4, h + BLAETTERBETT.leaves - 0.04, 0.72, 0.42, 0.06, C.leaf3, C.leafTop],
    [x + 0.46, y + 0.42, h + BLAETTERBETT.leaves + 0.02, 0.06, 0.38, 0.02, C.leaf2, C.leaf2],
  ];
  return out;
}

/** Das Bett: Dinge auf Feldern der Gegend */
function bedParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of grid.floors) {
    const c = world.cell(x, y);
    if (c.deco === 'bed') out.push(...blaetterbettParts(x, y, c.h));
  }
  return out;
}

/**
 * Was in der Wand steckt, auf die Seite zum Gang gemalt: das Ende der Röhre `h` (ein runder Deckel aus Rinde in einem
 * Kranz aus Stöcken; dort kommt der Geheimweg später an). Nur auf Feldern einer Wand neben Boden
 */
function roehre(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [wx, wy] of cellsOn(world, HINTER.back))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [fx, fy, fw, fd] = faceBox(f.x, f.y, f.to, 0.06);
      const [px, py, pw, pd] = faceBox(f.x, f.y, f.to, 0.1, 0.8);
      out.push([fx, fy, h + 0.2, fw, fd, 1.0, C.stickDark, C.stickTop, undefined, WOOD]); // der Kranz
      out.push([px, py, h + 0.3, pw, pd, 0.8, C.bark, C.barkTop, undefined, RINDE]); // der Deckel aus Rinde
    }
  return out;
}

/** Richtungen von einem Boden-Feld zu Wänden neben ihm (für Dinge an der Rückwand eines Nebenraums) */
function wallsBeside(grid: LookGrid, x: number, y: number): Dir[] {
  return (['w', 'e', 'n', 's'] as const).filter((d) => grid.cell(x + STEP[d][0], y + STEP[d][1]).wall);
}

/**
 * Der Fund am Ende der Stockkammer `S`, bis zur Geschichte nur zum Anschauen: ein Stapel Stöcke an der Rückwand, längs
 * gelegt in vier Lagen, abwechselnd hell und dunkel
 */
function stockkammer(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'S'))
    for (const w of wallsBeside(grid, x, y).slice(0, 1)) {
      const h = grid.cell(x, y).h;
      for (let i = 0; i < 4; i++) {
        const [bx, by, bw, bd] = faceBox(x, y, w, 0.42 - i * 0.04, 0.9 - i * 0.08);
        out.push([bx, by, h + i * 0.16, bw, bd, 0.15, i % 2 ? C.stickLight : C.stick, C.stickTop, undefined, WOOD]);
      }
    }
  return out;
}

/** Kleine Dinge an den Wänden: Wurzeln, Moosbüschel und Bündel aus Zweigen, fest je Feld */
export const BIBERBAU_CLUTTER = { share: 0.14, gap: 3 } as const;

/** Felder, an die nichts an die Wand kommt: Tür, Rampen, Fund, Bett, Röhre, Ankunft */
function keptCells(world: World): (readonly [number, number])[] {
  const way = world.insides?.get('biberbau');
  return [...['T', 'U', 'V', 'W', 'S', 'B', HINTER.back].flatMap((ch) => cellsOn(world, ch)), ...(way?.landing ?? [])];
}

/** Wo die kleinen Dinge an den Wänden stehen: an geraden Wänden (neutral, `wallSpots`), nie an Tür, Rampen, Fund */
export function biberbauClutterSpots(world: World, grid: LookGrid): WallSpot[] {
  return wallSpots(grid, world, {
    share: BIBERBAU_CLUTTER.share,
    salt: 71,
    gap: BIBERBAU_CLUTTER.gap,
    keep: keptCells(world),
    near: 1,
  });
}

/** Wurzeln, die aus der Wand ragen, Moosbüschel und Bündel aus Zweigen dicht an geraden Wänden */
export function biberbauClutter(world: World, grid: LookGrid): Part[] {
  return biberbauClutterSpots(world, grid).flatMap(({ x, y, to }): Part[] => {
    const h = grid.cell(x, y).h;
    const [dx, dy] = STEP[to];
    const mx = x + 0.5 + dx * 0.42;
    const my = y + 0.5 + dy * 0.42;
    const k = cellHash(x, y, 73);
    if (k < 0.4)
      // eine Wurzel, die oben aus der Wand kommt und nach unten hängt
      return [
        [mx - 0.05, my - 0.05, h + 1.2, 0.1, 0.1, 0.5, C.root, C.root],
        [mx - 0.04 - dx * 0.08, my - 0.04 - dy * 0.08, h + 0.95, 0.08, 0.08, 0.3, C.root, C.root],
      ];
    if (k < 0.75)
      // ein Moosbüschel am Fuß der Wand
      return [[mx - 0.18, my - 0.18, h, 0.36, 0.36, 0.14, C.moss, C.mossTop, undefined, MOOS]];
    // ein Bündel aus Zweigen, an die Wand gelehnt
    return [
      [mx - 0.05, my - 0.05, h, 0.1, 0.1, 0.8, C.stick, C.stickTop, undefined, WOOD],
      [mx - 0.12, my - 0.04, h, 0.08, 0.08, 0.7, C.stickLight, C.stickTop, undefined, WOOD],
      [mx + 0.04, my - 0.1, h, 0.08, 0.08, 0.65, C.stickDark, C.stickTop, undefined, WOOD],
    ];
  });
}

/** Alle Dinge des gebauten Biberbaus */
export const biberbauThings = (world: World, grid: LookGrid): Part[] => [
  ...eingangInside(world, grid),
  ...closedRamp(world, grid),
  ...bedParts(world, grid),
  ...roehre(world, grid),
  ...stockkammer(world, grid),
  ...biberbauClutter(world, grid),
];

/** Aussehen des Biberbaus drinnen für die neutrale Szene */
export const BIBERBAU_LOOK: InsideLook3D = {
  realm: 'biberbau',
  colors: C,
  skins: { wall: 'holz', floor: 'blatt' },
  floorTones: BIBERBAU_NOTES.eingang.floor,
  drift: C.drift,
  bottom: 0.6,
  dark: C.dark,
  stair: C.stair,
  // warm und dämmrig: von oben ein warmes Creme, von unten Erdbraun, gedämpft; Bernstein-Laternen an den Wänden (die
  // neutralen Lichtinseln), das Licht um die Figur warm (Vorgabe)
  light: { sky: '#ffe8c8', ground: '#4a3424', hemi: 0.75, bright: 1.25, near: 2.0, lantern: 1.3 },
  lanternGap: 6,
  wallReach: 2,
  things: biberbauThings,
  notes: biberbauNotes,
  top: BIBERBAU_TOP,
};

/** Für Tests: die Felder eines Zeichens in den gebauten Zonen auf der Karte */
export const biberbauCells = cellsOn;
/** Für Tests: der Raum je Feld */
export const biberbauOrtAt = (world: World, grid: LookGrid, p: readonly [number, number]) =>
  biberbauOrte(world, grid).get(`${p[0]},${p[1]}`);
