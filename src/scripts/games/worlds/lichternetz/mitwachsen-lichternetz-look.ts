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
// Seit Schritt c (#255 X7c) Knollenkeller und Lamellensaal: Wände je Zone in ihrer Farbe (`walls`: der Keller
// Rosa-Grau, der Saal Creme, die Lamellen heller mit feinen Linien wie unter einem Pilzhut), eine Note je Raum
// (Vorraum, Kammern, Keller, Kammer mit dem Knoten, Knollenlager; Saal, unter den Lamellen, Raum mit dem Knoten,
// Lichtfenster), der Saal etwas heller (`lift`). Die Dinge der beiden Zonen (offene Löcher, Mulden, Knollenlager,
// Lichtfenster, Streifen aus Licht, die Kante des Huts) in mitwachsen-lichternetz-dinge.ts, Farben und Helfer in
// mitwachsen-lichternetz-teile.ts.
// Seit Schritt d (#255 X7d) das Herz des Netzes: Wände in dämmrigem Lila (`walls`), eine Note je Raum (der Gang (8) im
// Block, der runde Schlussraum (9), die Sporenkammer), etwas heller als die Fadengänge (`lift`). Was sich mit der
// Geschichte ändert (Knoten, Fäden, der große Fadenknoten, die Sporen, der Fadenvorhang), zeichnet
// mitwachsen-lichternetz-geschichte-look.ts als Körper, die Schleierdame mitwachsen-lichternetz-dame-look.ts.
// Seit Schritt e (#255 X7e) jede Zone ihr Licht: Helligkeit, Farbe über den Wänden und Licht von unten aus
// mitwachsen-lichternetz-licht.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Lichternetz: Tür und Zone 1 (#255 X7b)“, „Lichternetz:
// Zonen 2 und 3 (#255 X7c)“ und „Lichternetz: Zone 4 und die Geschichte (#255 X7d)“)

import type { Part } from '../../../../lib/games/front';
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
  type WallAt,
  type WallNote,
  type WallSpot,
} from '../../mitwachsen-inside-look';
import { cellGroups, roundOnFloor, roundOnWall, wallFace, wallsBeside } from '../../mitwachsen-inside-stuecke';
import { placeRooms, placeUp, stairsClosed, zoneOf } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import {
  KNOTEN,
  LAMELLE,
  LICHTERNETZ_DOOR,
  LICHTERNETZ_PLACE,
  LICHTERNETZ_STAIRS,
  VORHANG,
} from './mitwachsen-lichternetz';
import { LICHTERNETZ_BUILT } from './mitwachsen-lichternetz-bau';
import { besideLamelle, keptDinge, lichternetzDinge } from './mitwachsen-lichternetz-dinge';
import {
  LICHTERNETZ_BOUNCE,
  LICHTERNETZ_LIFT,
  LICHTERNETZ_OPEN,
  lichternetzHimmel,
  lichternetzLift,
} from './mitwachsen-lichternetz-licht';
import { C, LICHTERNETZ_COLORS, MOOS, RINDE, SHINE, cellsOn } from './mitwachsen-lichternetz-teile';

export { LICHTERNETZ_COLORS };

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
 * Note je Raum: in den Fadengängen der Raum an der Hutklappe (1) erdbraun, die Nische mit dem Moosnest weich lila, der
 * lange Gang (2) dunkler, die Wurzelkammer heller, der Raum mit dem ersten Knoten (3) mit einem Hauch Lila. Seit Schritt
 * c im Knollenkeller Rosa-Grau (der Vorraum erdiger, die Kammern der Knollos wärmer, der Keller (4) in der Mitte, die
 * Kammer mit dem zweiten Knoten (5) mit einem Hauch Lila, das Knollenlager bräunlich) und im Lamellensaal Creme (der
 * breite Saal (6), unter den Lamellen heller, der Raum mit dem dritten Knoten (7) mit einem Hauch Lila, beim
 * Lichtfenster kühler). Wo es eine Stufe hinauf geht (Vorraum, Saal, Lamellen), ist die Kante im Ton des Raums, nicht
 * dunkel wie die Erde der Fadengänge (sonst lag quer durch den Saal ein dunkles Band). Das Herz kommt mit seinem Schritt
 */
export const LICHTERNETZ_NOTES = {
  eingang: { band: '#5a4a6e', floor: ['#6a5040', '#644c3c', '#705444'] },
  nische: { band: '#6a5a8e', floor: ['#6e5a7a', '#685474', '#745e80'] },
  gang: { band: '#4e4060', floor: ['#5a4434', '#544030', '#604838'] },
  wurzelkammer: { band: '#5a4a6e', floor: ['#7a5e48', '#745844', '#80644c'] },
  knotenraum: { band: '#5e4e78', floor: ['#665046', '#604a42', '#6c564a'] },
  vorraum: { band: '#6a5468', floor: ['#725a58', '#6c5454', '#785e5c'], side: '#685052' },
  kammer: { band: '#7a5a6e', floor: ['#7e6266', '#785c60', '#84686a'] },
  keller: { band: '#6e5a72', floor: ['#7a6468', '#745e62', '#806a6c'] },
  knotenkammer: { band: '#6e5a86', floor: ['#766274', '#705c6e', '#7c6878'] },
  lager: { band: '#6a5460', floor: ['#7a604e', '#745a4a', '#806652'] },
  saal: { band: '#8a7a6a', floor: ['#a89878', '#a29272', '#ae9e7e'], side: '#b4a484' },
  lamellen: { band: '#8e7e6e', floor: ['#b4a484', '#ae9e7e', '#baaa8a'], side: '#b4a484' },
  hutraum: { band: '#86768e', floor: ['#a8988a', '#a29284', '#ae9e90'] },
  fenster: { band: '#6e7890', floor: ['#8e9498', '#888e92', '#949a9e'] },
  // seit Schritt d (#255 X7d): das Herz in dämmrigem Lila, der Gang (8) dunkler, die Sporenkammer blasser
  herzgang: { band: '#5a4a7e', floor: ['#5e4a5e', '#584458', '#644e64'] },
  herz: { band: '#7a5e9e', floor: ['#6e5878', '#685272', '#745e7e'], side: '#62506e' },
  sporen: { band: '#7a6a9a', floor: ['#7a6a84', '#74647e', '#80708a'] },
} as const satisfies Record<string, InsideNote>;
export type LichternetzOrt = keyof typeof LICHTERNETZ_NOTES;

/**
 * Welcher Raum ist ein Feld im Plan einer Zone (Spalte, Zeile wie im Text)? In den Fadengängen: unten (ab Zeile 21) der
 * Raum an der Hutklappe, darin rechts die Nische mit dem Moosnest (Spalten 14 bis 18 ab Zeile 26); darüber der lange Gang
 * (Zeilen 11 bis 20), links in ihm die Wurzelkammer (Zeilen 14 und 15, bis Spalte 10); oben der Raum mit dem ersten
 * Knoten. Im Knollenkeller: unten (ab Zeile 23) der Vorraum, rechts in ihm das Knollenlager (Zeilen 25 und 26 ab Spalte
 * 25); darüber links und rechts die Kammern der Knollos (bis Spalte 12, ab Spalte 27), dazwischen der Keller (4); oben
 * (bis Zeile 10) die Kammer mit dem zweiten Knoten. Im Lamellensaal: unten (ab Zeile 22) der Saal, links in ihm der Gang
 * zum Lichtfenster (Zeilen 25 und 26 bis Spalte 5, mit dem Erker in Zeile 24); darüber die Lamellen (Zeilen 13 bis 21); oben der Raum mit dem
 * dritten Knoten. Im Herz (seit Schritt d): unten im Block (ab Zeile 19, Spalten 15 bis 20) der Gang (8), rechts hinter
 * dem kurzen Gang (Zeilen 20 und 21 ab Spalte 32) die Sporenkammer, sonst der runde Schlussraum (9)
 */
export function ortOf(c: number, r: number, floor = 'fadengaenge'): LichternetzOrt {
  if (floor === 'knollenkeller') return kellerOrt(c, r);
  if (floor === 'lamellensaal') return saalOrt(c, r);
  if (floor === 'herz')
    return r >= 20 && r <= 21 && c >= 32 ? 'sporen' : r >= 19 && c >= 15 && c <= 20 ? 'herzgang' : 'herz';
  if (r >= 26 && c >= 14 && c <= 18) return 'nische';
  if (r >= 21) return 'eingang';
  if (r >= 14 && r <= 15 && c <= 10) return 'wurzelkammer';
  if (r >= 11) return 'gang';
  return 'knotenraum';
}

/** Raum im Knollenkeller (siehe `ortOf`) */
function kellerOrt(c: number, r: number): LichternetzOrt {
  if (r >= 25 && r <= 26 && c >= 25) return 'lager';
  if (r >= 23) return 'vorraum';
  if (r <= 10) return 'knotenkammer';
  return c <= 12 || c >= 27 ? 'kammer' : 'keller';
}

/** Raum im Lamellensaal (siehe `ortOf`) */
function saalOrt(c: number, r: number): LichternetzOrt {
  if (r >= 24 && r <= 26 && c <= 5) return 'fenster';
  if (r >= 22) return 'saal';
  return r >= 13 ? 'lamellen' : 'hutraum';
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
 * Ein Loch, das noch zu ist (bis Schritt c `U` hinab in den Knollenkeller, bis Schritt d `W` ins Herz): eine dunkle
 * runde Öffnung im Boden, darüber ein Netz aus matten Fäden (drei längs, drei quer); fest, man stößt sanft dagegen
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
    out.push(...roundOnFloor(cx, cy, (x1 - x0) / 2 - 0.1, (y1 - y0) / 2 - 0.1, h, 0.02, 6, C.hole, C.hole));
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
  const r = 0.75;
  const out = roundOnFloor(cx, cy, r, r, h, 0.06, 6, C.knot, C.knotTop);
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

/** Die schlafenden Knoten der gebauten Zonen (je vier Felder `k` ein Knoten; seit Schritt c drei, einer je Zone) */
function knoten(world: World, grid: LookGrid): Part[] {
  return cellGroups(cellsOn(world, KNOTEN)).flatMap((cells) => {
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const [cx, cy] = [(Math.min(...xs) + Math.max(...xs) + 1) / 2, (Math.min(...ys) + Math.max(...ys) + 1) / 2];
    return knotenParts(cx, cy, grid.cell(cells[0]![0], cells[0]![1]).h);
  });
}

/** Kleine Dinge an den Wänden: dunkle Fäden, Wurzeln und Knäuel, fest je Feld */
export const LICHTERNETZ_CLUTTER = { share: 0.18, gap: 3 } as const;

/**
 * Felder, an die nichts an die Wand kommt: Tür, Löcher, Fund, Bett, Röhre, Knoten, Ankunft; seit Schritt c die Mulden,
 * das Knollenlager und das Lichtfenster; seit Schritt d die Sporenkammer und der Fadenvorhang
 */
function keptCells(world: World): (readonly [number, number])[] {
  const way = world.insides?.get('lichternetz');
  return [
    ...['T', 'U', 'V', 'W', 'S', 'B', 'E', KNOTEN, VORHANG.back, VORHANG.wall].flatMap((ch) => cellsOn(world, ch)),
    ...keptDinge(world),
    ...(way?.landing ?? []),
  ];
}

/**
 * Wo die kleinen Dinge an den Wänden stehen: an geraden Wänden (neutral, `wallSpots`), nie an Tür, Löchern, Fund; seit
 * Schritt c nie an einer Lamelle (sie bleibt glatt wie unter einem Pilzhut)
 */
export function lichternetzClutterSpots(world: World, grid: LookGrid): WallSpot[] {
  return wallSpots(grid, world, {
    share: LICHTERNETZ_CLUTTER.share,
    salt: 77,
    gap: LICHTERNETZ_CLUTTER.gap,
    keep: keptCells(world),
    near: 1,
    skip: besideLamelle(world),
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
  ...lichternetzDinge(world, grid),
  ...lichternetzClutter(world, grid),
];

/**
 * Die Wände je Zone (Hub-Seite: „Wandfarbe Rosa-Grau“ im Knollenkeller, „Wandfarbe Creme“ im Lamellensaal): in den
 * Fadengängen das warme Erdbraun des Aussehens, im Knollenkeller Rosa-Grau, im Lamellensaal Creme, seit Schritt d im
 * Herz ein dämmriges Lila (die Hub-Seite nennt keine Farbe; Lila ist die Farbe der Fäden); die Lamellen heller, mit
 * feinen Linien (Muster `holz`) wie die Lamellen unter einem Pilzhut
 */
export const LICHTERNETZ_WALLS = {
  knollenkeller: { color: C.rose, top: C.roseTop },
  lamellensaal: { color: C.cream, top: C.creamTop },
  herz: { color: C.herzWall, top: C.herzWallTop },
  lamelle: { color: C.gill, top: C.gillTop, skin: 'holz' },
} as const satisfies Record<string, WallNote>;

/** Note je Wand-Feld für die neutrale Szene (`InsideLook3D.walls`) */
export function lichternetzWalls(world: World): WallAt {
  const lam = new Set(cellsOn(world, LAMELLE).map(([x, y]) => `${x},${y}`));
  return (x, y) => {
    if (lam.has(`${x},${y}`)) return LICHTERNETZ_WALLS.lamelle;
    const zone = zoneOf(world, 'lichternetz', LICHTERNETZ_PLACE, [x, y]);
    return zone === 'knollenkeller' || zone === 'lamellensaal' || zone === 'herz' ? LICHTERNETZ_WALLS[zone] : undefined;
  };
}

/**
 * Wie hell es je Zone schon ist (`InsideLook3D.lift`, 0 … 1) und welche Farbe über den Wänden liegt: seit Schritt e
 * (#255 X7e) in mitwachsen-lichternetz-licht.ts. Mit jedem geweckten Knoten wird es heller durch das Licht der Fäden
 * selbst (Körper mit Schein und Lichtinseln, mitwachsen-lichternetz-geschichte-look.ts): Die Helligkeit je Zone hängt
 * nicht vom Spielstand ab
 */
export { LICHTERNETZ_LIFT };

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
  light: {
    ...{ sky: '#eadcf8', ground: '#40302a', hemi: 0.75, bright: 1.25, near: 2.0, lantern: 1.2 },
    bounce: LICHTERNETZ_BOUNCE, // #255 X7e: wo es heller ist, warmes Licht vom Erdboden zurück
  },
  lanternGap: 6,
  wallReach: 2,
  things: lichternetzThings,
  notes: lichternetzNotes,
  walls: lichternetzWalls,
  // #255 X7e: jede Zone ihr Licht (Hintergrund und Dunst vom Dunkel zu Erdbraun, Rosa-Grau, Creme, Lila), dämmrig
  lift: lichternetzLift,
  open: LICHTERNETZ_OPEN,
  openAt: lichternetzHimmel,
  top: LICHTERNETZ_TOP,
};

/** Für Tests: die Felder eines Zeichens in den gebauten Zonen auf der Karte */
export const lichternetzCells = cellsOn;
/** Für Tests: der Raum je Feld */
export const lichternetzOrtAt = (world: World, grid: LookGrid, p: readonly [number, number]) =>
  lichternetzOrte(world, grid).get(`${p[0]},${p[1]}`);
