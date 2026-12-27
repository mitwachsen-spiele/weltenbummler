// Die Glutküche von innen – Aussehen (#255 X4, Schritt b „Tür und Zone 1“): Farben, Muster, Licht und Dinge für die
// neutrale Szene drinnen (mitwachsen-inside-3d.ts über der Schulter und von oben, mitwachsen-inside-2d.ts ohne 3D), wie
// das Aussehen des Gartens oben und der Eisgrotte. Hub-Seite „Die Glutküche“, Licht und Stimmung: „Heller und wärmer als
// der Krater, wie ein Bauernhaus am Abend. Honig, Cremekacheln, Terrakotta, Kupfer, im Gang warme Lichtinseln. Glut nur
// hinter Ofenglas und unter dem Kessel, Jonas fasst nie Feuer an.“ Darum kein Dunkel von oben (`top` fehlt), warmes
// Grundlicht und Lampen hinter Glas an den Wänden (die neutralen Lichtinseln). Skizze 7a: „ein warmer Gang aus dunklem
// Basalt mit Terrakotta-Boden. Rechts hängen sieben Kupfertöpfe an einer Stange, links leuchten Lampen hinter Glas, links
// öffnet sich die Vorratskammer mit Beeren.“
// Zone 1, der warme Gang: Wände aus dunklem, warmem Basalt (Muster `sandstein`, gemauert), am Fuß ein Band aus
// Cremekacheln mit honigfarbenen Punkten (ohne Fries), Boden aus Terrakotta-Platten (Muster `platte`, Töne je Feld). Eine
// eigene Note je Raum: der Raum an der Klappe in Honig, der Gang (2) Terrakotta, der Gang mit der Topf-Orgel (3) etwas
// dunkler mit Kupfer, die Gästestube rosig warm, die Vorratskammer und die Gewürzstube heller. Dinge: die Ofenklappe von
// innen (rund, halb offen, dahinter der Schein des Kraters), die Treppe hinab in die Backstube (bis Schritt c zu: eine
// kleine Holztür mit Kupferbeschlag vor Stufen), Oma Glimms Ofenbett (ein gekachelter Ofen als Bank, rot bezogen, unten
// ein kleines Fenster aus Ofenglas mit Glut dahinter), die Stange der Topf-Orgel über der Ostseite des Gangs (die Töpfe
// selbst sind Wesen, mitwachsen-glutkueche-wesen-look.ts), das Bild der Durchreiche (eine Holzklappe in der Wand, dort
// kommt später der Geheimweg an), Regale mit Beeren und Glutpilzen in der Vorratskammer, bunte Gläser in der
// Gewürzstube, und kleine Dinge an den Wänden (Kochlöffel, Kupferschalen, Kräuterbündel). Kein Gold (Gold ist hier erst
// der Kochplatz, Schritt d).
// Seit Schritt c (#255 X4c) die Backstube und der Speisesaal, jede Zone mit ihrem Ton: die Backstube mehlig hell (der
// Mehlgang wie bestäubt, die Mühlenkammer holzig, das Aschenest grau), der Speisesaal in Honig und Holz (der Aufgang
// Terrakotta, die Teestube rosig). Dinge: die offenen Treppen (Kupferkanten und Pfosten aus Holz mit Kupferkappe), der
// Plätzchen-Ofen in der Nordwand der Backstube (gekachelt, ein rundes Fenster aus Ofenglas mit Glut dahinter) mit der
// Trittplatte davor (Kacheln mit Kupferrand, kein Gold: Backen kommt mit der Geschichte, Schritt d), das Aschenest der
// Fünkchen, die lange Tafel mit Tischtuch, Tellern und Bechern, die Bänke, darüber Hängelampen (noch aus: Sie gehen am
// Ende der Geschichte an, Schritt d), in der Teestube ein Regal mit bunten Teegläsern und einer Kupferkanne, an den
// Wänden Mehlsäcke und Backbleche in der Backstube, Krüge und Tellerborde im Saal. Die Mühle der Mühlenkammer ist ein
// Wesen (sie antwortet, mitwachsen-glutkueche-wesen-look.ts). Die Dinge der Zonen 2 und 3 liegen in
// mitwachsen-glutkueche-dinge.ts, Farben und kleine Helfer in mitwachsen-glutkueche-teile.ts.
// Seit Schritt d (#255 X4d) die Küchenhalle, der große Schlussraum: am hellsten und wärmsten, Honig und Kupfer, der Gang
// (8) aus dem Block Terrakotta, die Blasebalgkammer holzig. Dinge: der goldene Kochplatz und Oma Glimms Ofenbank
// (`halle` in -dinge.ts); der Kessel, die Durchreiche und die leuchtenden Lampen im Saal sind Körper der Geschichte
// (mitwachsen-glutkueche-geschichte-look.ts), weil sie sich mit dem Spielstand ändern.
// Seit Schritt e (#255 X4e) hat jede Zone ihr warmes Licht über der Schulter (Hintergrund und Dunst vom warmen Braun
// zum Honig, Licht vom Boden, Dunst weiter weg; mitwachsen-glutkueche-licht.ts). Von oben ändert sich nichts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Glutküche: Tür und Zone 1 (#255 X4b)“, „Glutküche: Zonen 2
// und 3 (#255 X4c)“, „Glutküche: Zone 4 und die Geschichte (#255 X4d)“ und „Glutküche: Feinschliff (#255 X4e)“)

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
import { placeRooms, placeUp, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import {
  BANK,
  DURCH,
  GLUTKUECHE_DOOR,
  KESSEL,
  KOCHPLATZ,
  OFENBANK,
  GLUTKUECHE_PLACE,
  GLUTKUECHE_STAIRS,
  OFEN,
  TAFEL,
  TOPF,
  TRITT,
} from './mitwachsen-glutkueche';
import { GLUTKUECHE_BUILT } from './mitwachsen-glutkueche-bau';
import {
  BACK,
  GLUTKUECHE_COLORS,
  METALL,
  SHINE,
  WOOD,
  across,
  cellsOn,
  floorsBeside,
} from './mitwachsen-glutkueche-teile';
import {
  aschenest,
  backClutter,
  halle,
  mehl,
  ofen,
  openStairs,
  saalClutter,
  tafel,
} from './mitwachsen-glutkueche-dinge';
import { GLUTKUECHE_BOUNCE, GLUTKUECHE_FOG, GLUTKUECHE_OPEN, glutkuecheLift } from './mitwachsen-glutkueche-licht';

export { GLUTKUECHE_COLORS };
const C = GLUTKUECHE_COLORS;

/**
 * Note je Raum des warmen Gangs: der Raum an der Klappe in Honig, der Gang (2) Terrakotta, der Gang mit der Topf-Orgel
 * (3) etwas dunkler, die Gästestube rosig warm, Vorratskammer und Gewürzstube heller. Jede Zone hat ihren Ton; die
 * übrigen Zonen kommen mit ihren Schritten
 */
export const GLUTKUECHE_NOTES = {
  klappe: { band: '#f3dcc0', floor: ['#dc9460', '#d68c58', '#e09a66'] },
  gang: { band: '#ecd0b0', floor: ['#d4844e', '#ce7e4a', '#d88a54'] },
  orgel: { band: '#e8c8a4', floor: ['#c27448', '#bc6e44', '#c87a4c'] },
  stube: { band: '#f8e2c8', floor: ['#e0a070', '#da9a6a', '#e4a676'] },
  vorrat: { band: '#f3dcc0', floor: ['#e2a676', '#dca070', '#e6ac7c'] },
  gewuerz: { band: '#f3dcc0', floor: ['#e2a676', '#dca070', '#e6ac7c'] },
  // Zone 2, die Backstube (#255 X4c): mehlig hell, der Mehlgang wie bestäubt, die Mühlenkammer holzig, das Aschenest grau
  mehlgang: { band: '#fbe8d0', floor: ['#e4b08a', '#deaa84', '#e8b690'] },
  backstube: { band: '#fff0dc', floor: ['#ecbc94', '#e6b68e', '#f0c29a'] },
  muehle: { band: '#f0d4b0', floor: ['#d4a070', '#ce9a6a', '#d8a676'] },
  aschenest: { band: '#e8d8c8', floor: ['#bca48e', '#b69e88', '#c2aa94'] },
  // Zone 3, der Speisesaal (#255 X4c): Honig und Holz, der Aufgang Terrakotta, die Teestube rosig
  aufgang: { band: '#f3dcc0', floor: ['#cc7c4c', '#c67648', '#d28252'] },
  saal: { band: '#ffe4b0', floor: ['#dc9e62', '#d6985c', '#e0a468'] },
  teestube: { band: '#fadcd0', floor: ['#e4a684', '#dea07e', '#e8ac8a'] },
  // Zone 4, die Küchenhalle (#255 X4d): am hellsten und wärmsten, Honig und Kupfer; der Gang (8) Terrakotta, die
  // Blasebalgkammer holzig
  hallgang: { band: '#f3dcc0', floor: ['#d08250', '#ca7c4c', '#d68856'] },
  halle: { band: '#ffe8c0', floor: ['#e8ae78', '#e2a872', '#ecb47e'] },
  balg: { band: '#f0d4b0', floor: ['#d4a070', '#ce9a6a', '#d8a676'] },
} as const satisfies Record<string, InsideNote>;
export type GlutkuecheOrt = keyof typeof GLUTKUECHE_NOTES;

/**
 * Welcher Raum ist ein Feld im Plan der Backstube (#255 X4c)? Oben bis Zeile 23 die runde Backstube, rechts unten das
 * Aschenest (ab Spalte 27), links die Mühlenkammer (Zeilen 27 und 28, bis Spalte 17), sonst der Mehlgang
 */
function backOrt(c: number, r: number): GlutkuecheOrt {
  if (r <= 23) return 'backstube';
  if (c >= 27) return 'aschenest';
  if (r >= 27 && r <= 28 && c <= 17) return 'muehle';
  return 'mehlgang';
}

/**
 * Welcher Raum ist ein Feld im Plan des Speisesaals (#255 X4c)? Der Aufgang im Block unter der Mitte (Spalten 19 bis 21
 * ab Zeile 22), rechts die Teestube (Zeilen 20 und 21, ab Spalte 37), sonst der Saal rings um den Block
 */
function saalOrt(c: number, r: number): GlutkuecheOrt {
  if (r >= 22 && c >= 19 && c <= 21) return 'aufgang';
  if (r >= 20 && r <= 21 && c >= 37) return 'teestube';
  return 'saal';
}

/**
 * Welcher Raum ist ein Feld im Plan der Küchenhalle (#255 X4d)? Der Gang (8) im Block unter der Mitte (Spalten 19 bis 24
 * ab Zeile 20), links unten die Blasebalgkammer (bis Spalte 4, ab Zeile 18), sonst die Halle
 */
function halleOrt(c: number, r: number): GlutkuecheOrt {
  if (r >= 20 && c >= 19 && c <= 24) return 'hallgang';
  if (r >= 18 && c <= 4) return 'balg';
  return 'halle';
}

/**
 * Welcher Raum ist ein Feld im Plan (Spalte, Zeile wie im Text, Zone)? Im warmen Gang unten (ab Zeile 20) rechts hinter
 * der Wand die Gästestube (ab Spalte 19), ganz links die Vorratskammer (bis Spalte 3), sonst der Raum an der Klappe;
 * darüber die Gewürzstube rechts vom Gang (Zeilen 13 und 14, ab Spalte 18), der Gang (2) bis Zeile 12 hinauf, oben der
 * Gang mit der Topf-Orgel; seit Schritt c die Räume von Backstube und Speisesaal, seit Schritt d die der Küchenhalle
 */
export function ortOf(c: number, r: number, floor = 'warmgang'): GlutkuecheOrt {
  if (floor === 'backstube') return backOrt(c, r);
  if (floor === 'speisesaal') return saalOrt(c, r);
  if (floor === 'kuechenhalle') return halleOrt(c, r);
  if (r >= 20) return c >= 19 ? 'stube' : c <= 3 ? 'vorrat' : 'klappe';
  if (r >= 13 && r <= 14 && c >= 18) return 'gewuerz';
  if (r >= 12) return 'gang';
  return 'orgel';
}

/** Raum je Boden-Feld der Karte (neutral `placeRooms`), je Welt einmal */
export const glutkuecheOrte = (world: World, grid: LookGrid): ReadonlyMap<string, GlutkuecheOrt> =>
  placeRooms(world, 'glutkueche', GLUTKUECHE_PLACE, GLUTKUECHE_BUILT, (x, y) => grid.cell(x, y).wall, ortOf);

/** Note je Feld für die neutrale Szene (`InsideLook3D.notes`) */
export function glutkuecheNotes(world: World, grid: LookGrid): NoteAt {
  const orte = glutkuecheOrte(world, grid);
  return (x, y) => {
    const o = orte.get(`${x},${y}`);
    return o && GLUTKUECHE_NOTES[o];
  };
}

/**
 * Die Ofenklappe von innen (die Tür `T`): in der Wand hinter den zwei Feldern der Tür eine runde Öffnung, durch die der
 * warme Schein des Kraters fällt (leuchtet weich), daneben die Klappe aus Kupfer halb offen, ringsum ein Bogen aus
 * Cremekacheln; so findet Jonas den Weg hinaus
 */
function klappeInside(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, GLUTKUECHE_DOOR.ch, GLUTKUECHE_DOOR.floor);
  if (!cells.length) return [];
  const out: Part[] = [];
  const down = BACK[placeUp(world, 'glutkueche', GLUTKUECHE_PLACE)];
  const h = grid.cell(cells[0]![0], cells[0]![1]).h;
  const { x0, x1, y0, y1, flat } = across(cells, down);
  const [dx, dy] = STEP[down];
  // an der Wand hinter der Tür: Kacheln als Bogen, darin der Schein draußen in runden Reihen
  const face = (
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
  const [a, b] = flat ? [x0, x1] : [y0, y1];
  const mid = (a + b) / 2;
  out.push(face(a, b, h, 2, 0.08, C.tileShade, C.tile));
  const r = 0.75;
  for (let i = 0; i < 6; i++) {
    const dz = -r + ((2 * r) / 6) * (i + 0.5);
    const half = Math.sqrt(r * r - dz * dz);
    out.push(face(mid - half, mid + half, h + 0.95 + dz - r / 6, (2 * r) / 6, 0.1, C.outside, C.outsideCore, SHINE));
  }
  out.push(face(mid - 0.25, mid + 0.25, h + 0.7, 0.5, 0.11, C.outsideCore, C.outsideCore, SHINE));
  // die Klappe halb offen an der Seite (an der Wand, nach innen geschwenkt): eine schmale Scheibe aus Kupfer
  const side = flat ? x0 : y0;
  out.push(
    flat
      ? [side + 0.05, dy > 0 ? y1 - 0.7 : y0 + 0.1, h + 0.3, 0.1, 0.6, 1.3, C.copper, C.copperDark, undefined, METALL]
      : [dx > 0 ? x1 - 0.7 : x0 + 0.1, side + 0.05, h + 0.3, 0.6, 0.1, 1.3, C.copper, C.copperDark, undefined, METALL],
  );
  return out;
}

/**
 * Eine Treppe, die noch zu ist (bis Schritt c `U` hinab in die Backstube): Stufen gehen hinab, davor eine kleine Holztür
 * mit Kupferbeschlag und einem runden Fensterchen, durch das warmes Licht von unten fällt; fest, man stößt sanft dagegen
 */
function closedStair(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const up = placeUp(world, 'glutkueche', GLUTKUECHE_PLACE);
  for (const ch of stairsClosed(GLUTKUECHE_STAIRS, GLUTKUECHE_BUILT)) {
    const cells = cellsOn(world, ch);
    if (!cells.length) continue;
    const h = grid.cell(cells[0]![0], cells[0]![1]).h;
    for (const [x, y] of cells) {
      // eine flache Stufe vorn, die hinab zeigt
      out.push([x + 0.05, y + 0.05, h, 0.9, 0.9, 0.06, C.stair, C.stair]);
      // die Tür über die Breite des Felds, ein Stück hinter seiner Mitte
      const [bx, by, bw, bd] = faceBox(x, y, up, 0.14);
      out.push([bx, by, h, bw, bd, 1.8, C.wood, C.woodTop, undefined, WOOD]);
      // zwei Beschläge aus Kupfer quer über die Tür
      const [sx, sy, sw, sd] = faceBox(x, y, up, 0.16);
      out.push([sx, sy, h + 0.35, sw, sd, 0.08, C.copperDark, C.copper, undefined, METALL]);
      out.push([sx, sy, h + 1.35, sw, sd, 0.08, C.copperDark, C.copper, undefined, METALL]);
    }
    // ein rundes Fensterchen mitten in der Tür (über beide Felder): warmes Licht von unten
    const { x0, x1, y0, y1, flat } = across(cells, up);
    const [dx, dy] = STEP[up];
    const mx = (x0 + x1) / 2;
    const my = (y0 + y1) / 2;
    out.push(
      flat
        ? [mx - 0.18, dy < 0 ? y0 + 0.13 : y1 - 0.17, h + 0.9, 0.36, 0.04, 0.36, C.glass, C.glass, undefined, SHINE]
        : [dx < 0 ? x0 + 0.13 : x1 - 0.17, my - 0.18, h + 0.9, 0.04, 0.36, 0.36, C.glass, C.glass, undefined, SHINE],
    );
  }
  return out;
}

/** Höhe des Ofenbetts (Oberkante der Decke über dem Boden) und des Ofens am Kopfende */
export const OFENBETT = { bed: 0.5, oven: 1.35 } as const;

/**
 * Oma Glimms Ofenbett in der Gästestube: eine Bank aus Cremekacheln mit Laken, Kissen und einer roten Decke (das
 * Kopfende im Norden wie jedes Bett), am Kopfende der gekachelte Ofen mit einem kleinen Fenster aus Ofenglas, hinter dem
 * Glut glimmt (Glut nur hinter Glas), oben eine Kupferschale. Warm und rot bezogen, wie die Hub-Seite sagt
 */
export function ofenbettParts(x: number, y: number, h: number): Part[] {
  const out: Part[] = [
    [x + 0.04, y + 0.06, h, 0.92, 0.9, 0.34, C.tileShade, C.tile],
    [x + 0.08, y + 0.1, h + 0.34, 0.84, 0.84, 0.07, C.sheet],
    [x + 0.22, y + 0.13, h + 0.41, 0.56, 0.2, 0.08, C.sheet],
    [x + 0.08, y + 0.42, h + 0.4, 0.84, 0.52, 0.1, C.quilt, C.quiltTop],
    // der Ofen am Kopfende: Kacheln in zwei Tönen, oben etwas schmaler
    [x - 0.02, y - 0.06, h, 1.04, 0.2, 0.9, C.tileShade, C.tile],
    [x + 0.06, y - 0.06, h + 0.9, 0.88, 0.18, 0.45, C.tile, C.tileShade],
    // das Fenster aus Ofenglas mit der Glut dahinter (leuchtet weich), vorn am Ofen über dem Kissen
    [x + 0.3, y + 0.14, h + 0.55, 0.4, 0.02, 0.22, C.ember, C.ember, undefined, SHINE],
    [x + 0.4, y + 0.15, h + 0.59, 0.2, 0.02, 0.12, C.emberCore, C.emberCore, undefined, SHINE],
    // die Kupferschale oben auf dem Ofen
    [x + 0.38, y - 0.02, h + OFENBETT.oven, 0.24, 0.12, 0.08, C.copperDark, C.copper, undefined, METALL],
  ];
  return out;
}

/** Das Bett: Dinge auf Feldern der Gegend */
function bedParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of grid.floors) {
    const c = world.cell(x, y);
    if (c.deco === 'bed') out.push(...ofenbettParts(x, y, c.h));
  }
  return out;
}

/** Höhe der Stange der Topf-Orgel über dem Boden (die Töpfe hängen an Haken darunter) */
export const STANGE_Z = 2.3;

/**
 * Die Stange der Topf-Orgel: ein Holzstab längs über allen Feldern `o` (Ostseite des Gangs 3), von Wand zu Wand gehalten
 * von zwei Haltern aus Kupfer; die Töpfe hängen an ihr (als Wesen gezeichnet)
 */
function stange(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, TOPF, 'warmgang');
  if (!cells.length) return [];
  const h = grid.cell(cells[0]![0], cells[0]![1]).h;
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
  const along = x1 - x0 < y1 - y0; // die Töpfe liegen in einer Spalte: die Stange läuft längs y
  const out: Part[] = along
    ? [[x0 + 0.46, y0 - 0.5, h + STANGE_Z, 0.08, y1 - y0 + 1, 0.08, C.wood, C.woodTop, undefined, WOOD]]
    : [[x0 - 0.5, y0 + 0.46, h + STANGE_Z, x1 - x0 + 1, 0.08, 0.08, C.wood, C.woodTop, undefined, WOOD]];
  for (const end of [0, 1]) {
    const [hx, hy] = along ? [x0 + 0.44, end ? y1 + 0.38 : y0 - 0.5] : [end ? x1 + 0.38 : x0 - 0.5, y0 + 0.44];
    out.push([hx, hy, h + STANGE_Z - 0.3, 0.12, 0.12, 0.42, C.copperDark, C.copper, undefined, METALL]);
  }
  return out;
}

/**
 * Was in der Wand steckt, auf die Seite zum Gang gemalt: das Bild der Durchreiche `h` (eine Holzklappe mit Kupferband in
 * einem Rahmen aus Kacheln; dort kommt der Geheimweg später an). Nur auf Feldern einer Wand neben Boden
 */
function wallFaces(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [wx, wy] of cellsOn(world, DURCH.back))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [fx, fy, fw, fd] = faceBox(f.x, f.y, f.to, 0.06);
      const [px, py, pw, pd] = faceBox(f.x, f.y, f.to, 0.09, 0.84);
      const [bx, by, bw, bd] = faceBox(f.x, f.y, f.to, 0.1, 0.84);
      out.push([fx, fy, h + 0.55, fw, fd, 1.05, C.tileShade, C.tile]); // Rahmen aus Kacheln
      out.push([px, py, h + 0.62, pw, pd, 0.9, C.wood, C.woodTop, undefined, WOOD]); // die Holzklappe
      out.push([bx, by, h + 1.02, bw, bd, 0.08, C.copperDark, C.copper, undefined, METALL]); // Kupferband
    }
  return out;
}

/**
 * Die Funde am Ende der Nebenräume: in der Vorratskammer `R` ein Regal mit Körben voller Beeren und Glutpilzen, in der
 * Gewürzstube `C` ein Regal mit bunten Gläsern; seit Schritt d nimmt Jonas dort, was er für die Suppe trägt
 */
function finds(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const shelf = (
    x: number,
    y: number,
    to: Dir,
    h: number,
    fill: (k: number, sx: number, sy: number, z: number) => Part[],
  ) => {
    const [px, py, pw, pd] = faceBox(x, y, to, 0.34);
    out.push([px, py, h, pw, pd, 1.5, C.wood, C.woodTop, undefined, WOOD]);
    for (const [k, z] of [0.5, 1.0].entries()) {
      const [sx, sy, sw, sd] = faceBox(x, y, to, 0.4);
      out.push([sx, sy, h + z, sw, sd, 0.05, C.woodTop, C.woodTop, undefined, WOOD]);
      out.push(...fill(k, sx + sw / 2, sy + sd / 2, h + z + 0.05));
    }
  };
  for (const [x, y] of cellsOn(world, 'R'))
    for (const w of wallsBeside(grid, x, y).slice(0, 1))
      shelf(x, y, w, grid.cell(x, y).h, (k, sx, sy, z) =>
        k
          ? [
              [sx - 0.25, sy - 0.08, z, 0.16, 0.16, 0.1, C.berry, C.berry],
              [sx + 0.05, sy - 0.08, z, 0.16, 0.16, 0.1, C.berry2, C.berry2],
            ]
          : [
              [sx - 0.2, sy - 0.06, z, 0.06, 0.06, 0.12, C.mushroomStem],
              [sx - 0.25, sy - 0.11, z + 0.12, 0.16, 0.16, 0.06, C.mushroom, C.mushroom, undefined, SHINE],
              [sx + 0.12, sy - 0.06, z, 0.06, 0.06, 0.1, C.mushroomStem],
              [sx + 0.07, sy - 0.11, z + 0.1, 0.16, 0.16, 0.06, C.mushroom, C.mushroom, undefined, SHINE],
            ],
      );
  for (const [x, y] of cellsOn(world, 'C'))
    for (const w of wallsBeside(grid, x, y).slice(0, 1))
      shelf(x, y, w, grid.cell(x, y).h, (k, sx, sy, z) =>
        [0, 1, 2].map((i): Part => {
          const color = C.jar[(i + k * 2) % C.jar.length]!;
          return [sx - 0.3 + i * 0.22, sy - 0.06, z, 0.12, 0.12, 0.18, color, C.sheet];
        }),
      );
  // seit Schritt c: in der Teestube `F` ein Regal mit bunten Teegläsern, oben eine Kanne aus Kupfer
  for (const [x, y] of cellsOn(world, 'F'))
    for (const w of wallsBeside(grid, x, y).slice(0, 1))
      shelf(x, y, w, grid.cell(x, y).h, (k, sx, sy, z) =>
        k
          ? [
              [sx - 0.16, sy - 0.12, z, 0.26, 0.24, 0.2, C.copper, C.copperDark, undefined, METALL],
              [sx + 0.1, sy - 0.04, z + 0.08, 0.12, 0.06, 0.05, C.copperDark],
            ]
          : [0, 1, 2, 3].map((i): Part => {
              const color = C.jar[(i + 1) % C.jar.length]!;
              return [sx - 0.34 + i * 0.18, sy - 0.07, z, 0.13, 0.13, 0.17, color, C.sheet];
            }),
      );
  return out;
}

/** Richtungen von einem Boden-Feld zu Wänden neben ihm (für Regale an der Rückwand eines Nebenraums) */
function wallsBeside(grid: LookGrid, x: number, y: number): Dir[] {
  return (['w', 'e', 'n', 's'] as const).filter((d) => grid.cell(x + STEP[d][0], y + STEP[d][1]).wall);
}

/** Kleine Dinge an den Wänden: Kochlöffel, Kupferschalen und Kräuterbündel, fest je Feld */
export const GLUTKUECHE_CLUTTER = { share: 0.12, gap: 3 } as const;

/**
 * Felder, an die nichts an die Wand kommt: Tür, Treppen, Funde, Töpfe, Bett, Ankunft; seit Schritt c auch nicht an
 * Mühle, Nest, Teestube, Ofen und Trittplatte, Tafel und Bänke; seit Schritt d nicht an Kessel, Ofenbank, Kochplatz,
 * Blasebalg und Durchreiche (dort steht der Wegweiser)
 */
function keptCells(world: World): (readonly [number, number])[] {
  const way = world.insides?.get('glutkueche');
  const chars = ['T', 'U', 'V', 'W', 'R', 'C', 'B', TOPF, 'D', 'E', 'F', 'G', TRITT, OFEN, TAFEL, BANK];
  return [
    ...[...chars, KESSEL, OFENBANK, KOCHPLATZ, DURCH.wall].flatMap((ch) => cellsOn(world, ch)),
    ...(way?.landing ?? []),
  ];
}

/** Wo die kleinen Dinge an den Wänden stehen: an geraden Wänden (neutral, `wallSpots`), nie an Tür, Treppen, Funden */
export function glutkuecheClutterSpots(world: World, grid: LookGrid): WallSpot[] {
  return wallSpots(grid, world, {
    share: GLUTKUECHE_CLUTTER.share,
    salt: 61,
    gap: GLUTKUECHE_CLUTTER.gap,
    keep: keptCells(world),
    near: 1,
  });
}

/** In welcher Zone ein Ding an der Wand steht (für die Dinge je Zone): Backstube, Saal oder sonst der warme Gang */
const BACK_ORTE: ReadonlySet<GlutkuecheOrt> = new Set(['mehlgang', 'backstube', 'muehle', 'aschenest']);
const SAAL_ORTE: ReadonlySet<GlutkuecheOrt> = new Set(['aufgang', 'saal', 'teestube']);

/**
 * Kleine Dinge an den Wänden: im warmen Gang Kochlöffel an Haken, Kupferschalen auf einem Brett und Kräuterbündel; seit
 * Schritt c in der Backstube Mehlsäcke und Backbleche, im Saal Krüge und Tellerborde
 */
export function glutkuecheClutter(world: World, grid: LookGrid): Part[] {
  const orte = glutkuecheOrte(world, grid);
  return glutkuecheClutterSpots(world, grid).flatMap(({ x, y, to }): Part[] => {
    const h = grid.cell(x, y).h;
    const [dx, dy] = STEP[to];
    const mx = x + 0.5 + dx * 0.42;
    const my = y + 0.5 + dy * 0.42;
    const k = cellHash(x, y, 63);
    const ort = orte.get(`${x},${y}`);
    if (ort && BACK_ORTE.has(ort)) return backClutter(x, y, h, to, k);
    if (ort && SAAL_ORTE.has(ort)) return saalClutter(mx, my, h, k);
    if (k < 0.4)
      // ein Kochlöffel aus Holz, Stiel nach oben
      return [
        [mx - 0.03, my - 0.03, h + 0.9, 0.06, 0.06, 0.55, C.wood, C.woodTop],
        [mx - 0.07, my - 0.07, h + 0.72, 0.14, 0.14, 0.18, C.woodTop, C.woodTop],
      ];
    if (k < 0.75)
      // eine Kupferschale auf einem kleinen Brett
      return [
        [mx - 0.16, my - 0.16, h + 0.95, 0.32, 0.32, 0.04, C.wood, C.woodTop],
        [mx - 0.12, my - 0.12, h + 0.99, 0.24, 0.24, 0.1, C.copperDark, C.copper, undefined, METALL],
      ];
    // ein Kräuterbündel, kopfüber aufgehängt
    return [
      [mx - 0.05, my - 0.05, h + 1.35, 0.1, 0.1, 0.12, C.wood],
      [mx - 0.1, my - 0.1, h + 1.0, 0.2, 0.2, 0.35, C.herb, C.herb],
    ];
  });
}

/** Alle Dinge der gebauten Glutküche */
export const glutkuecheThings = (world: World, grid: LookGrid): Part[] => [
  ...klappeInside(world, grid),
  ...closedStair(world, grid),
  ...openStairs(world, grid),
  ...ofen(world, grid),
  ...tafel(world, grid),
  ...halle(world, grid),
  ...aschenest(world, grid),
  ...mehl(world, grid),
  ...bedParts(world, grid),
  ...stange(world, grid),
  ...wallFaces(world, grid),
  ...finds(world, grid),
  ...glutkuecheClutter(world, grid),
];

/** Aussehen der Glutküche drinnen für die neutrale Szene */
export const GLUTKUECHE_LOOK: InsideLook3D = {
  realm: 'glutkueche',
  colors: C,
  skins: { wall: 'sandstein', floor: 'platte', floorMore: ['platte2', 'platte3'] },
  floorTones: GLUTKUECHE_NOTES.klappe.floor,
  drift: C.drift,
  bottom: 0.6,
  dark: C.dark,
  stair: C.stair,
  // warmes, helles Licht wie in einem Bauernhaus am Abend: von oben Creme, von unten Terrakotta; Lampen hinter Glas an
  // den Wänden (die neutralen Lichtinseln), keine Dunkelheit von oben; das Licht um die Figur bleibt warm (Vorgabe)
  light: {
    ...{ sky: '#fff0dc', ground: '#a8603c', hemi: 1.2, bright: 1.4, near: 1.3, lantern: 1.1 },
    bounce: GLUTKUECHE_BOUNCE, // #255 X4e: in hellen Zonen warmes Licht vom Boden zurück
  },
  // #255 X4e: jede Zone ihr Licht (Hintergrund und Dunst vom warmen Braun zum Honig), der Dunst weiter weg
  lift: glutkuecheLift,
  open: GLUTKUECHE_OPEN,
  fog: GLUTKUECHE_FOG,
  lanternGap: 5,
  wallReach: 2,
  things: glutkuecheThings,
  notes: glutkuecheNotes,
};

/** Für Tests: die Felder eines Zeichens in den gebauten Zonen auf der Karte */
export const glutkuecheCells = cellsOn;
/** Für Tests: der Raum je Feld */
export const glutkuecheOrtAt = (world: World, grid: LookGrid, p: readonly [number, number]) =>
  glutkuecheOrte(world, grid).get(`${p[0]},${p[1]}`);
