// Die Eisgrotte von innen – Aussehen (#255 X3, Schritt b „Tür und Zone 1“): Farben, Muster, Licht und Dinge für die
// neutrale Szene drinnen (mitwachsen-inside-3d.ts über der Schulter und von oben, mitwachsen-inside-2d.ts ohne 3D), wie
// das Aussehen des Gartens oben. Hub-Seite „Die Eisgrotte“, Licht und Stimmung: „Etwas gedämpfter als das helle Tal, aber
// die Eiswände leuchten von innen blau, mit türkisen Adern. Keine Dunkelheit, keine Laterne: Hier gibt es nichts zu
// erhellen, hier gibt es etwas zu sehen. Nie die Lila- und Rosatöne der Höhle.“ Darum kein Dunkel von oben (`top` fehlt)
// und statt Laternen kleine Eiskristalle an den Wänden, die von selbst leuchten (dieselben neutralen Lichtinseln).
// Zone 1, der Eisgang: Wände aus blauem Eis (Muster `eisblock`), am Fuß ein Band aus türkisen Adern mit hellen
// Lichtpunkten (das Band ohne Fries), Boden aus festem Schnee (Muster `schnee`, Töne je Feld), Schneewehen in den Ecken.
// Eine eigene Note je Raum: der Raum am Spalt hell, der Eisgang (2) kühler, die Krümel-Kammer (3) tiefer blau (so sieht
// man die weißen Eiskrümel), die Iglu-Bettkammer weißer und weich, die Spiegel-Nische ein helles Blau. Dinge: der Spalt von innen (Tageslicht
// zwischen zwei Eissäulen), die Eistreppe hinab in die Klingende Halle (bis Schritt c zu: ein gefrorener Vorhang aus
// Eiszapfen vor Stufen aus Eis), das Schneebett unter einer halben Kuppel aus Schneeblöcken (das Iglu, oben offen), die
// beschlagenen Fenster in der Wand (Milchglas mit Eisrahmen, freigepustet werden sie mit der Geschichte, Schritt d), die
// Spiegelwand (glattes, helles Eis; das Spiegelbild der Figur kommt später), das Bild der Schmelzwand in der Bettkammer
// (Milchglas, dort kommt der Geheimweg an, Schritt e). Kein Gold, kein Rot, kein Lila.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Tür und Zone 1 (#255 X3b)“)

import type { Dir, Fine, Part } from '../../../../lib/games/front';
import {
  STEP,
  cellHash,
  faceBox,
  wallSpots,
  type InsideLook3D,
  type InsideNote,
  type LookGrid,
  type NoteAt,
  type WallSpot,
} from '../../mitwachsen-inside-look';
import { placeCells, placeRooms, placeUp, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { EISGROTTE_DOOR, EISGROTTE_PLACE, EISGROTTE_STAIRS, FENSTER, SCHMELZ, SPIEGEL } from './mitwachsen-eisgrotte';
import { EISGROTTE_BUILT } from './mitwachsen-eisgrotte-bau';

/** Farben drinnen: blaues Eis mit türkisen Adern, Schnee, Eiskristall, Milchglas; kein Gold, kein Rot, kein Lila */
export const EISGROTTE_COLORS = {
  wall: '#8cc8f0',
  wallTop: '#d4eefc',
  floor: '#7e9cb8',
  floorTop: '#c2d6e6',
  band: '#4fc8d0',
  bandDot: '#e8fffc',
  lamp: '#c8fbff',
  bracket: '#8cc8f0',
  stair: '#c4e2f4',
  dark: '#23466e',
  ice: '#9cc8e4',
  iceTop: '#dff1fb',
  deep: '#3f78aa',
  vein: '#6fe0dc',
  snow: '#eef4f8',
  snowShade: '#d4e2ec',
  frost: '#e6f1f8',
  pane: '#cfe4f0',
  paneTop: '#e9f4fa',
  mirror: '#d8f2ff',
  mirrorGlint: '#ffffff',
  day: '#f4fcff',
  blanket: '#9fd0ee',
  sheet: '#f6fafc',
  drift: '#f2f7fb',
} as const;
const C = EISGROTTE_COLORS;
const SHINE: Fine = { halo: true, noShadow: true };

/**
 * Note je Raum des Eisgangs: der Raum am Spalt (1) hell, der Eisgang (2) kühler, die Krümel-Kammer (3) tiefer blau (die
 * weißen Eiskrümel heben sich ab), die Iglu-Bettkammer weiß und weich, die Spiegel-Nische hellblau. Jede Zone hat ihr eigenes Blau (Hub-Seite);
 * die übrigen Zonen kommen mit ihren Schritten
 */
export const EISGROTTE_NOTES = {
  spalt: { band: '#5fd0d4', floor: ['#c4d8e8', '#bed4e6', '#c9dcea'] },
  gang: { band: '#45bcc8', floor: ['#b4cce2', '#aec8e0', '#b9d0e4'] },
  kammer: { band: '#7fe0e2', floor: ['#a8c4de', '#a2c0dc', '#adc8e0'] },
  iglu: { band: '#9fd4ec', floor: ['#d4e2ee', '#d0dfec', '#d8e5f0'] },
  nische: { band: '#7cc4f0', floor: ['#b8d2ea', '#b2cee8', '#bdd6ec'] },
} as const satisfies Record<string, InsideNote>;
export type EisgrotteOrt = keyof typeof EISGROTTE_NOTES;

/**
 * Welcher Raum ist ein Feld im Plan des Eisgangs (Spalte, Zeile wie im Text)? Oben die Krümel-Kammer (bis Zeile 11),
 * darunter der Eisgang (bis Zeile 18), unten rechts hinter der Eiswand die Iglu-Bettkammer (ab Spalte 19), links die
 * Spiegel-Nische (bis Spalte 6), sonst der Raum am Spalt
 */
export function ortOf(c: number, r: number): EisgrotteOrt {
  if (r <= 11) return 'kammer';
  if (r <= 18) return 'gang';
  if (c >= 19) return 'iglu';
  if (c <= 6) return 'nische';
  return 'spalt';
}

/** Raum je Boden-Feld der Karte (neutral `placeRooms`), je Welt einmal */
export const eisgrotteOrte = (world: World, grid: LookGrid): ReadonlyMap<string, EisgrotteOrt> =>
  placeRooms(world, 'eisgrotte', EISGROTTE_PLACE, EISGROTTE_BUILT, (x, y) => grid.cell(x, y).wall, ortOf);

/** Note je Feld für die neutrale Szene (`InsideLook3D.notes`) */
export function eisgrotteNotes(world: World, grid: LookGrid): NoteAt {
  const orte = eisgrotteOrte(world, grid);
  return (x, y) => {
    const o = orte.get(`${x},${y}`);
    return o && EISGROTTE_NOTES[o];
  };
}

/** Felder eines Zeichens in den gebauten Zonen auf der Karte (neutral `placeCells`) */
const cellsOn = (world: World, ch: string, floor?: string) =>
  placeCells(world, 'eisgrotte', EISGROTTE_PLACE, EISGROTTE_BUILT, ch, floor);

const BACK: Readonly<Record<Dir, Dir>> = { n: 's', s: 'n', e: 'w', w: 'e' };

/** Die Nachbarn eines Felds, die im Gitter Boden sind, je mit der Richtung von dort zurück zum Feld */
function floorsBeside(grid: LookGrid, x: number, y: number): { x: number; y: number; to: Dir }[] {
  const out: { x: number; y: number; to: Dir }[] = [];
  for (const d of ['n', 'e', 's', 'w'] as const) {
    const [nx, ny] = [x + STEP[d][0], y + STEP[d][1]];
    if (!grid.cell(nx, ny).wall) out.push({ x: nx, y: ny, to: BACK[d] });
  }
  return out;
}

/**
 * Der Spalt von innen (die Tür `T`): hinter den zwei Feldern der Tür Tageslicht zwischen zwei Säulen aus Eis, oben ein
 * Sturz aus Eis; das Licht leuchtet weich (das neutrale Tageslicht an der Tür liegt darüber)
 */
function spaltInside(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, EISGROTTE_DOOR.ch, EISGROTTE_DOOR.floor);
  const out: Part[] = [];
  const down = BACK[placeUp(world, 'eisgrotte', EISGROTTE_PLACE)];
  for (const [x, y] of cells) {
    const h = grid.cell(x, y).h;
    const [px, py, w, d] = faceBox(x, y, down, 0.05, 0.8);
    out.push([px, py, h, w, d, 1.8, C.day, C.day, undefined, SHINE]);
  }
  if (cells.length) {
    // die Säulen links und rechts und der Sturz, quer über beide Felder
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
    const h = grid.cell(cells[0]![0], cells[0]![1]).h;
    const [dx] = STEP[down];
    const across = !dx; // die Tür liegt quer zu x (Norden oder Süden hinaus)
    const edge = (lo: boolean): Part =>
      across
        ? [lo ? x0 : x1 - 0.18, down === 's' ? y1 - 0.3 : y0, h, 0.18, 0.3, 2, C.ice, C.iceTop]
        : [down === 'e' ? x1 - 0.3 : x0, lo ? y0 : y1 - 0.18, h, 0.3, 0.18, 2, C.ice, C.iceTop];
    out.push(edge(true), edge(false));
    out.push(
      across
        ? [x0, down === 's' ? y1 - 0.3 : y0, h + 1.8, x1 - x0, 0.3, 0.2, C.ice, C.iceTop]
        : [down === 'e' ? x1 - 0.3 : x0, y0, h + 1.8, 0.3, y1 - y0, 0.2, C.ice, C.iceTop],
    );
  }
  return out;
}

/**
 * Eine Eistreppe, die noch zu ist (bis Schritt c `U` hinab in die Klingende Halle): Stufen aus Eis gehen hinab, davor
 * hängt ein gefrorener Vorhang aus Eiszapfen, verschieden lang, dahinter Milchglas; fest, man stößt sanft dagegen
 */
function closedStair(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const up = placeUp(world, 'eisgrotte', EISGROTTE_PLACE);
  const [dx, dy] = STEP[up];
  for (const ch of stairsClosed(EISGROTTE_STAIRS, EISGROTTE_BUILT))
    for (const [x, y] of cellsOn(world, ch)) {
      const h = grid.cell(x, y).h;
      // Milchglas hinten im Feld (dort geht es später hinab)
      const [bx, by, bw, bd] = faceBox(x, y, up, 0.12);
      out.push([bx, by, h, bw, bd, 2, C.pane, C.paneTop]);
      // der Vorhang: Eiszapfen vorn am Feld, von oben herab, verschieden lang
      for (let i = 0; i < 6; i++) {
        const q = 0.06 + i * 0.16;
        const long = 1.1 + cellHash(x, y, 60 + i) * 0.7;
        const [px, py] = dx ? [dx > 0 ? x + 0.3 : x + 0.62, y + q] : [x + q, dy > 0 ? y + 0.3 : y + 0.62];
        out.push([px, py, h + 2 - long, 0.08, 0.08, long, C.ice, C.iceTop]);
        out.push([px + 0.02, py + 0.02, h + 2 - long - 0.12, 0.04, 0.04, 0.12, C.iceTop]);
      }
      // davor eine flache Stufe aus Eis, die hinab zeigt
      out.push([x + 0.05, y + 0.05, h, 0.9, 0.9, 0.06, C.ice, C.iceTop]);
    }
  return out;
}

/** Höhe des Schneebetts (Oberkante der Decke über dem Boden) und der halben Kuppel des Iglus darüber */
export const IGLU = { bed: 0.44, dome: 1.3 } as const;

/**
 * Das Schneebett der Iglu-Bettkammer: ein Bett aus Schneeblöcken mit Laken, Kissen und einer hellblauen Decke (das
 * Kopfende im Norden wie jedes Bett, dort liegt der Kopf des Schläfers), dahinter eine halbe Kuppel aus Schneeblöcken
 * in drei Lagen (das Iglu, nach vorn und oben offen: von oben sieht man den Schläfer). Kein Gold, kein Rot
 */
export function iglubettParts(x: number, y: number, h: number): Part[] {
  const out: Part[] = [
    [x + 0.06, y + 0.08, h, 0.88, 0.86, 0.3, C.snowShade, C.snow],
    [x + 0.09, y + 0.12, h + 0.3, 0.82, 0.8, 0.07, C.sheet],
    [x + 0.22, y + 0.15, h + 0.37, 0.56, 0.2, 0.07, C.sheet],
    [x + 0.1, y + 0.44, h + 0.36, 0.8, 0.48, 0.08, C.blanket],
  ];
  // die halbe Kuppel hinter dem Kopfende: drei Lagen Schneeblöcke, jede etwas weiter hinten und schmaler
  for (let k = 0; k < 3; k++) {
    const inset = k * 0.08;
    out.push([
      x - 0.02 + inset,
      y - 0.02 + inset * 0.5,
      h + k * 0.42,
      1.04 - 2 * inset,
      0.14,
      0.42,
      C.snowShade,
      C.snow,
    ]);
    out.push([x - 0.02 + inset, y + 0.1 + inset * 0.5, h + k * 0.42, 0.1, 0.4 - k * 0.1, 0.42, C.snowShade, C.snow]);
    out.push([x + 0.92 - inset, y + 0.1 + inset * 0.5, h + k * 0.42, 0.1, 0.4 - k * 0.1, 0.42, C.snowShade, C.snow]);
  }
  out.push([x + 0.3, y + 0.04, h + IGLU.dome - 0.04, 0.4, 0.14, 0.08, C.snow]); // Schlussstein oben
  return out;
}

/** Das Bett und die feste Flocke: Dinge auf Feldern der Gegend */
function bedParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of grid.floors) {
    const c = world.cell(x, y);
    if (c.deco === 'bed') out.push(...iglubettParts(x, y, c.h));
  }
  return out;
}

/**
 * Was in der Wand steckt, auf die Seite zum Gang gemalt: die beschlagenen Fenster `F` (Milchglas in einem Rahmen aus
 * Eis, mit Eisblumen), die Spiegelwand `Y` (glattes, helles Eis mit Glanzlichtern) und das Bild der Schmelzwand `g`
 * (Milchglas ohne Rahmen, wie die Wand im Flockensaal). Nur auf Feldern einer Wand neben Boden
 */
function wallFaces(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const at = (ch: string) => cellsOn(world, ch);
  for (const [wx, wy] of at(FENSTER))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [fx, fy, fw, fd] = faceBox(f.x, f.y, f.to, 0.06);
      const [px, py, pw, pd] = faceBox(f.x, f.y, f.to, 0.08, 0.8);
      out.push([fx, fy, h + 0.3, fw, fd, 1.4, C.ice, C.iceTop]); // Rahmen
      out.push([px, py, h + 0.4, pw, pd, 1.2, C.pane, C.paneTop, undefined, SHINE]); // beschlagenes Glas
      const [sx, sy, sw, sd] = faceBox(f.x, f.y, f.to, 0.09, 0.18);
      out.push([sx, sy, h + 0.7 + cellHash(wx, wy, 70) * 0.5, sw, sd, 0.18, C.frost]); // Eisblume
    }
  for (const [wx, wy] of at(SPIEGEL))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [px, py, pw, pd] = faceBox(f.x, f.y, f.to, 0.06);
      out.push([px, py, h, pw, pd, 1.9, C.mirror, C.mirrorGlint]);
      const [gx, gy, gw, gd] = faceBox(f.x, f.y, f.to, 0.07, 0.08);
      out.push([gx, gy, h + 0.5 + cellHash(wx, wy, 71) * 0.6, gw, gd, 0.5, C.mirrorGlint]); // Glanzlicht
    }
  for (const [wx, wy] of at(SCHMELZ.back))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [px, py, pw, pd] = faceBox(f.x, f.y, f.to, 0.06, 0.92);
      out.push([px, py, h, pw, pd, 1.8, C.pane, C.paneTop]);
    }
  return out;
}

/** Kleine Dinge an den Wänden: Eiskristalle, die von selbst leuchten, und Schneebüschel, fest je Feld */
export const EISGROTTE_CLUTTER = { share: 0.14, gap: 3 } as const;

/** Felder, an die nichts an die Wand kommt: Tür, Treppen, Funde, Bett, Ankunft */
function keptCells(world: World): (readonly [number, number])[] {
  const way = world.insides?.get('eisgrotte');
  return [...['T', 'U', 'V', 'W', 'S', 'B'].flatMap((ch) => cellsOn(world, ch)), ...(way?.landing ?? [])];
}

/** Wo Eiskristalle und Schneebüschel stehen: an geraden Wänden (neutral, `wallSpots`), nie an Tür, Treppen, Funden */
export function eisgrotteClutterSpots(world: World, grid: LookGrid): WallSpot[] {
  return wallSpots(grid, world, {
    share: EISGROTTE_CLUTTER.share,
    salt: 53,
    gap: EISGROTTE_CLUTTER.gap,
    keep: keptCells(world),
    near: 1,
  });
}

/** Eiskristalle (klar, mit hellem Kern) und Schneebüschel dicht an geraden Wänden */
export function eisgrotteClutter(world: World, grid: LookGrid): Part[] {
  return eisgrotteClutterSpots(world, grid).flatMap(({ x, y, to }): Part[] => {
    const h = grid.cell(x, y).h;
    const [dx, dy] = STEP[to];
    const mx = x + 0.5 + dx * 0.4;
    const my = y + 0.5 + dy * 0.4;
    if (cellHash(x, y, 57) < 0.6) {
      const tall = 0.4 + cellHash(x, y, 58) * 0.5;
      return [
        [mx - 0.08, my - 0.08, h, 0.16, 0.16, tall, C.ice, C.iceTop],
        [mx - 0.04, my - 0.04, h + tall, 0.08, 0.08, 0.08, C.lamp, C.lamp, undefined, SHINE],
        [mx + 0.06, my - 0.14, h, 0.1, 0.1, tall * 0.5, C.vein, C.iceTop],
      ];
    }
    return [
      [mx - 0.14, my - 0.14, h, 0.28, 0.28, 0.08, C.snowShade, C.snow],
      [mx - 0.08, my - 0.08, h + 0.08, 0.16, 0.16, 0.06, C.snow],
    ];
  });
}

/** Alle Dinge der gebauten Eisgrotte */
export const eisgrotteThings = (world: World, grid: LookGrid): Part[] => [
  ...spaltInside(world, grid),
  ...closedStair(world, grid),
  ...bedParts(world, grid),
  ...wallFaces(world, grid),
  ...eisgrotteClutter(world, grid),
];

/** Aussehen der Eisgrotte drinnen für die neutrale Szene */
export const EISGROTTE_LOOK: InsideLook3D = {
  realm: 'eisgrotte',
  colors: C,
  skins: { wall: 'eisblock', floor: 'schnee' },
  floorTones: EISGROTTE_NOTES.spalt.floor,
  drift: C.drift,
  bottom: 0.6,
  dark: C.dark,
  stair: C.stair,
  // kühles, helles Licht von oben, von unten tiefes Blau (vom Eis zurückgeworfen), etwas gedämpfter als das Tal;
  // Eiskristalle an den Wänden statt Laternen (dieselben Lichtinseln), keine Dunkelheit von oben
  light: { sky: '#eaf8ff', ground: '#5a90bc', hemi: 1.15, bright: 1.35, near: 1.4, lantern: 0.9, nearColor: '#d8f4ff' },
  lanternGap: 6,
  wallReach: 2,
  things: eisgrotteThings,
  notes: eisgrotteNotes,
};

/** Für Tests: die Felder eines Zeichens in den gebauten Zonen auf der Karte */
export const eisgrotteCells = cellsOn;
/** Für Tests: der Raum je Feld */
export const eisgrotteOrtAt = (world: World, grid: LookGrid, p: readonly [number, number]) =>
  eisgrotteOrte(world, grid).get(`${p[0]},${p[1]}`);
