// Das Riff von innen – Aussehen (#255 X2, Schritt b „Tür und Zone 1“): Farben, Muster, Licht und Dinge für die neutrale
// Szene drinnen (mitwachsen-inside-3d.ts über der Schulter und von oben, mitwachsen-inside-2d.ts ohne 3D), wie das
// Aussehen des Lichternetzes. Hub-Seite „Das Riff“, Licht: „Heller als die Pyramide, blauer als der See darüber; oben
// fast weißer Sand, Korallen in Rosa, Mint und Flieder; je tiefer, desto blauer, nie schwarz. Die Dunkelheit der
// Pyramide nur schwach als blauer Rand.“ Darum ein helles, kühles Grundlicht, ein schwaches blaues Dunkel von oben,
// keine Laternen (das Licht kommt von oben durchs Wasser), Lichtinseln nur um Jonas, am Tauchsteg und um die Wesen.
// Zone 1, das Flachriff (Hub-Seite: „Steg (1), Korallen-Allee mit zwei Bögen (2), Lichterfisch-Platz (3)“): Wände aus
// hellem Fels mit Korallen, Boden aus fast weißem Sand (Töne je Feld), am Wandfuß ein Band in Aqua. Eine eigene Note je
// Raum: der Steg (1) hell und sandig, die Korallen-Allee (2) rosa, die Glockenblüten-Nische flieder, der
// Lichterfisch-Platz (3) mint, der Schneckengarten warm. Dinge: der Tauchsteg von innen (eine Leiter hinauf zu einem
// runden Fleck aus Tageslicht in der Wand, so findet Jonas den Weg hinaus), die Korallenrampe hinab in den Seetangwald
// (bis Schritt c zu: ein Vorhang aus hohem Tang davor), die zwei Korallenbögen über der Allee, die erste Perle auf dem
// Platz (eine Muschel mit einer matt glimmenden Perle, die Geschichte kommt mit Schritt d), die Glockenblüte in ihrer
// Nische, drei Schnecken im Schneckengarten, das Ende des Blasenlifts in der Südwand des Platzes (eine runde Öffnung,
// dort kommt mit Schritt d der Geheimweg an) und an den Wänden kleine Korallen, Anemonen und Seesterne. Kein Gold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Riff: Tür und Zone 1 (#255 X2b)“)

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
import { BOGEN, LIFT, PERLE, RIFF_DOOR, RIFF_PLACE, RIFF_STAIRS } from './mitwachsen-riff';
import { RIFF_BUILT } from './mitwachsen-riff-bau';

/**
 * Farben drinnen: heller Fels mit einem Hauch Flieder, fast weißer Sand, Korallen in Rosa, Mint und Flieder, Tang, das
 * Tageslicht von oben, ein Blau, das nie schwarz wird; kein Gold
 */
export const RIFF_COLORS = {
  wall: '#b8abbd',
  wallTop: '#cbbfd0',
  floor: '#ddd3bd',
  floorTop: '#efe8d6',
  band: '#8fc7d0',
  bandDot: '#f4fbfb',
  lamp: '#c8f4ff',
  bracket: '#6a8a9a',
  stair: '#d9cbb2',
  dark: '#2a6288',
  shade: '#2f6f94',
  rosa: '#f29bb5',
  rosaTop: '#f7bccd',
  mint: '#86d9bf',
  mintTop: '#aeeed8',
  flieder: '#b49ce8',
  fliederTop: '#d0c2f4',
  tang: '#5f9a62',
  tangTop: '#7bb87a',
  holz: '#8f6a48',
  holzTop: '#a8805a',
  licht: '#d8f4ff',
  lichtKern: '#ffffff',
  muschel: '#f0ddd2',
  muschelTop: '#fbeee6',
  perle: '#e8eef4',
  perleTop: '#ffffff',
  bluete: '#c8b4f4',
  blueteTop: '#e4d8ff',
  stiel: '#6fa070',
  schnecke: '#e8c48f',
  schneckeTop: '#f4d8a8',
  schneckeHaut: '#c9b8a0',
  loch: '#1f4f6e',
  blase: '#dff6ff',
  stern: '#f2a27a',
  sternTop: '#f7bd9a',
  drift: '#e6dcc6',
} as const;
const C = RIFF_COLORS;
const SHINE: Fine = { halo: true, noShadow: true };

/**
 * Das Dunkel von oben (2D): schwach und blau (Hub-Seite: „nur schwach als blauer Rand“); Lichtinseln um Jonas, am
 * Tauchsteg (Tageslicht) und um die Wesen
 */
export const RIFF_TOP: InsideDark = {
  color: C.shade,
  mask: 0.22,
  bright: 0.08,
  hole: 4.2,
  lantern: 2.2,
  door: 3.8,
  most: 32,
  fade: 2000,
  glow: { color: '#c8f4ff', alpha: 0.08 },
  beacon: 2.2,
  companion: 2.2,
  morning: 1.9,
};

/**
 * Note je Raum des Flachriffs: der Steg (1) hell und sandig, die Korallen-Allee (2) rosa, die Glockenblüten-Nische
 * flieder, der Lichterfisch-Platz (3) mint, der Schneckengarten warm. Die übrigen Zonen kommen mit ihren Schritten
 */
export const RIFF_NOTES = {
  steg: { band: '#8fc7d0', floor: ['#efe8d6', '#e9e1cd', '#f4eee0'] },
  allee: { band: '#f29bb5', floor: ['#eee3d4', '#e8dccc', '#f3e9db'] },
  nische: { band: '#b49ce8', floor: ['#e9e2ee', '#e3dce8', '#eee8f2'] },
  platz: { band: '#86d9bf', floor: ['#e4ece0', '#dee7da', '#e9f0e5'] },
  garten: { band: '#f2c29b', floor: ['#f0e6d2', '#eadfca', '#f4ebd9'] },
} as const satisfies Record<string, InsideNote>;
export type RiffOrt = keyof typeof RIFF_NOTES;

/**
 * Welcher Raum ist ein Feld im Plan des Flachriffs (Spalte, Zeile wie im Text)? Unten (ab Zeile 26) der Steg, darüber
 * (Zeilen 19 bis 25) die Korallen-Allee, links in ihr die Glockenblüten-Nische (bis Spalte 16); oben der
 * Lichterfisch-Platz, rechts an ihm der Schneckengarten (ab Spalte 31, Zeilen 15 bis 18)
 */
export function ortOf(c: number, r: number): RiffOrt {
  if (r >= 26) return 'steg';
  if (r >= 19) return c <= 16 ? 'nische' : 'allee';
  if (r >= 15 && c >= 31) return 'garten';
  return 'platz';
}

/** Raum je Boden-Feld der Karte (neutral `placeRooms`), je Welt einmal */
export const riffOrte = (world: World, grid: LookGrid): ReadonlyMap<string, RiffOrt> =>
  placeRooms(world, 'riff', RIFF_PLACE, RIFF_BUILT, (x, y) => grid.cell(x, y).wall, ortOf);

/** Note je Feld für die neutrale Szene (`InsideLook3D.notes`) */
export function riffNotes(world: World, grid: LookGrid): NoteAt {
  const orte = riffOrte(world, grid);
  return (x, y) => {
    const o = orte.get(`${x},${y}`);
    return o && RIFF_NOTES[o];
  };
}

/** Felder eines Zeichens in den gebauten Zonen auf der Karte (neutral `placeCells`) */
const cellsOn = (world: World, ch: string, floor?: string) =>
  placeCells(world, 'riff', RIFF_PLACE, RIFF_BUILT, ch, floor);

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
 * Der Tauchsteg von innen (die Tür `T`): an der Wand hinter den zwei Feldern der Tür eine Leiter aus Holz hinauf, darüber
 * ein runder Fleck aus Tageslicht (leuchtet weich: oben ist der See und das Pfahlhaus); so findet Jonas den Weg hinaus
 */
function stegInside(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, RIFF_DOOR.ch, RIFF_DOOR.floor);
  if (!cells.length) return [];
  const down = BACK[placeUp(world, 'riff', RIFF_PLACE)];
  const h = grid.cell(cells[0]![0], cells[0]![1]).h;
  const face = wallFace(cells, down);
  const { x0, x1, y0, y1, flat } = across(cells, down);
  const [a, b] = flat ? [x0, x1] : [y0, y1];
  const mid = (a + b) / 2;
  const out: Part[] = [];
  // das Licht von oben: ein runder Fleck aus drei Lagen, innen am hellsten
  for (const [r, c, t] of [
    [0.95, C.licht, C.licht],
    [0.65, C.licht, C.lichtKern],
    [0.32, C.lichtKern, C.lichtKern],
  ] as const) {
    const rows = 5;
    for (let i = 0; i < rows; i++) {
      const dz = -r + ((2 * r) / rows) * (i + 0.5);
      const half = Math.sqrt(Math.max(0, r * r - dz * dz));
      out.push(face(mid - half, mid + half, h + 1.15 + dz - r / rows, (2 * r) / rows, 0.06 + r * 0.02, c, t, SHINE));
    }
  }
  // die Leiter: zwei Holme, vier Sprossen, vor dem Licht
  for (const q of [-0.32, 0.32]) out.push(face(mid + q - 0.04, mid + q + 0.04, h, 1.9, 0.14, C.holz, C.holzTop));
  for (const z of [0.35, 0.8, 1.25, 1.7]) out.push(face(mid - 0.32, mid + 0.32, h + z, 0.06, 0.13, C.holz, C.holzTop));
  return out;
}

/**
 * Eine Rampe, die noch zu ist (bis Schritt c `U` hinab in den Seetangwald): ein Vorhang aus hohem Tang über den zwei
 * Feldern, je Feld drei Halme in zwei Grüntönen, oben leicht geneigt; fest, man stößt sanft dagegen
 */
function closedRamp(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const ch of stairsClosed(RIFF_STAIRS, RIFF_BUILT))
    for (const [x, y] of cellsOn(world, ch)) {
      const h = grid.cell(x, y).h;
      for (const [dx, dy, tall] of [
        [0.2, 0.3, 1.6],
        [0.55, 0.6, 1.9],
        [0.8, 0.25, 1.4],
      ] as const) {
        const k = cellHash(x, y, 31) < 0.5;
        out.push([x + dx - 0.07, y + dy - 0.07, h, 0.14, 0.14, tall * 0.6, C.tang, C.tangTop]);
        out.push([
          x + dx - 0.06 + (k ? 0.05 : -0.05),
          y + dy - 0.06,
          h + tall * 0.6,
          0.12,
          0.12,
          tall * 0.4,
          C.tangTop,
          C.tangTop,
        ]);
      }
    }
  return out;
}

/** So hoch über dem Boden spannt sich ein Korallenbogen über die Allee (Unterkante; die Kamera stößt nie an) */
export const BOGEN_Z = 2.2;

/**
 * Die Korallenbögen über der Allee (`a`, je eine Reihe quer über 3 Felder): links und rechts auf der Wand ein Stock aus
 * Korallen, oben quer ein Bogen aus drei Stücken in Rosa, Mint und Flieder, in der Mitte am höchsten; Jonas schwebt
 * darunter durch (jeder Bogen klingt dabei leise, Schritt c)
 */
function boegen(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, BOGEN);
  if (!cells.length) return [];
  // je Reihe ein Bogen: Felder mit derselben Zeile (in der Karte gleiche y oder gleiche x, je nach Lage)
  const rows = new Map<string, (readonly [number, number])[]>();
  const up = placeUp(world, 'riff', RIFF_PLACE);
  const alongX = !STEP[up][0]; // der Weg läuft nach Norden oder Süden: die Reihe quer liegt längs x
  for (const p of cells) {
    const k = alongX ? `y${p[1]}` : `x${p[0]}`;
    rows.set(k, [...(rows.get(k) ?? []), p]);
  }
  const out: Part[] = [];
  let n = 0;
  for (const row of rows.values()) {
    const h = grid.cell(row[0]![0], row[0]![1]).h;
    const { x0, x1, y0, y1 } = across(row, alongX ? 'n' : 'e');
    const tones = [
      [C.rosa, C.rosaTop],
      [C.mint, C.mintTop],
      [C.flieder, C.fliederTop],
    ] as const;
    const [c0, t0] = tones[n % 3]!;
    const [c1, t1] = tones[(n + 1) % 3]!;
    n++;
    if (alongX) {
      const yc = (y0 + y1) / 2;
      out.push([x0 - 0.55, yc - 0.3, h, 0.55, 0.6, BOGEN_Z + 0.2, c0, t0]); // Stock links auf der Wand
      out.push([x1, yc - 0.3, h, 0.55, 0.6, BOGEN_Z + 0.2, c1, t1]); // Stock rechts
      out.push([x0 - 0.3, yc - 0.25, h + BOGEN_Z, 1.2, 0.5, 0.35, c0, t0]);
      out.push([x0 + 0.9, yc - 0.25, h + BOGEN_Z + 0.2, x1 - x0 - 1.8, 0.5, 0.35, c1, t1]);
      out.push([x1 - 0.9, yc - 0.25, h + BOGEN_Z, 1.2, 0.5, 0.35, c1, t1]);
      out.push([
        (x0 + x1) / 2 - 0.12,
        yc - 0.12,
        h + BOGEN_Z + 0.55,
        0.24,
        0.24,
        0.12,
        C.lichtKern,
        C.licht,
        undefined,
        SHINE,
      ]);
    } else {
      const xc = (x0 + x1) / 2;
      out.push([xc - 0.3, y0 - 0.55, h, 0.6, 0.55, BOGEN_Z + 0.2, c0, t0]);
      out.push([xc - 0.3, y1, h, 0.6, 0.55, BOGEN_Z + 0.2, c1, t1]);
      out.push([xc - 0.25, y0 - 0.3, h + BOGEN_Z, 0.5, 1.2, 0.35, c0, t0]);
      out.push([xc - 0.25, y0 + 0.9, h + BOGEN_Z + 0.2, 0.5, y1 - y0 - 1.8, 0.35, c1, t1]);
      out.push([xc - 0.25, y1 - 0.9, h + BOGEN_Z, 0.5, 1.2, 0.35, c1, t1]);
      out.push([
        xc - 0.12,
        (y0 + y1) / 2 - 0.12,
        h + BOGEN_Z + 0.55,
        0.24,
        0.24,
        0.12,
        C.lichtKern,
        C.licht,
        undefined,
        SHINE,
      ]);
    }
  }
  return out;
}

/**
 * Die Perle auf dem Lichterfisch-Platz (`p`): eine offene Muschel am Boden, darin eine runde, matt glimmende Perle; bis
 * zur Geschichte (Schritt d) nur zum Anschauen
 */
export function perleParts(x: number, y: number, h: number): Part[] {
  const [cx, cy] = [x + 0.5, y + 0.5];
  return [
    [cx - 0.36, cy - 0.3, h, 0.72, 0.6, 0.08, C.muschel, C.muschelTop],
    [cx - 0.3, cy + 0.12, h + 0.08, 0.6, 0.16, 0.22, C.muschel, C.muschelTop], // die obere Schale, halb offen
    [cx - 0.13, cy - 0.16, h + 0.08, 0.26, 0.26, 0.2, C.perle, C.perleTop, undefined, SHINE],
  ];
}

/** Die Perlen der gebauten Zonen */
function perlen(world: World, grid: LookGrid): Part[] {
  return cellsOn(world, PERLE).flatMap(([x, y]) => perleParts(x, y, grid.cell(x, y).h));
}

/** Richtungen von einem Boden-Feld zu Wänden neben ihm (für Dinge an der Rückwand eines Nebenraums) */
function wallsBeside(grid: LookGrid, x: number, y: number): Dir[] {
  return (['w', 'e', 'n', 's'] as const).filter((d) => grid.cell(x + STEP[d][0], y + STEP[d][1]).wall);
}

/**
 * Der Fund in der Glockenblüten-Nische `A`: eine große Glockenblüte an einem gebogenen Stiel vor der Rückwand, die Glocke
 * nach unten offen, innen ein weicher Schein (bis Schritt c nur zum Anschauen; dann klingt sie leise)
 */
function glockenbluete(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'A'))
    for (const w of wallsBeside(grid, x, y).slice(0, 1)) {
      const h = grid.cell(x, y).h;
      const [dx, dy] = STEP[w];
      const [mx, my] = [x + 0.5 + dx * 0.2, y + 0.5 + dy * 0.2];
      out.push([mx - 0.05, my - 0.05, h, 0.1, 0.1, 1.1, C.stiel, C.stiel]);
      out.push([mx - 0.3, my - 0.3, h + 1.05, 0.6, 0.6, 0.35, C.bluete, C.blueteTop]);
      out.push([mx - 0.22, my - 0.22, h + 1.4, 0.44, 0.44, 0.12, C.bluete, C.blueteTop]);
      out.push([mx - 0.14, my - 0.14, h + 0.95, 0.28, 0.28, 0.1, C.licht, C.lichtKern, undefined, SHINE]);
    }
  return out;
}

/** Eine kleine Schnecke: Fuß und Haus (zwei Lagen, oben kleiner), die Fühler vorn */
function schnecke(x: number, y: number, h: number, d: Dir): Part[] {
  const [dx, dy] = STEP[d];
  return [
    [x - 0.14 + dx * 0.05, y - 0.14 + dy * 0.05, h, 0.28, 0.28, 0.05, C.schneckeHaut, C.schneckeHaut],
    [x - 0.11, y - 0.11, h + 0.05, 0.22, 0.22, 0.14, C.schnecke, C.schneckeTop],
    [x - 0.06, y - 0.06, h + 0.19, 0.12, 0.12, 0.06, C.schneckeTop, C.schneckeTop],
    [x + dx * 0.15 - 0.02, y + dy * 0.15 - 0.02, h + 0.05, 0.04, 0.04, 0.1, C.schneckeHaut, C.schneckeHaut],
  ];
}

/** Der Fund im Schneckengarten `S`: drei kleine Schnecken auf flachen Steinen vor der Rückwand (Kulisse, still) */
function schneckengarten(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'S'))
    for (const w of wallsBeside(grid, x, y).slice(0, 1)) {
      const h = grid.cell(x, y).h;
      const [dx, dy] = STEP[w];
      for (const [a, b, d] of [
        [0.3, 0.3, 'n'],
        [0.7, 0.45, 'e'],
        [0.45, 0.75, 'w'],
      ] as const) {
        const [px, py] = [x + a + dx * 0.1, y + b + dy * 0.1];
        out.push([px - 0.18, py - 0.16, h, 0.36, 0.32, 0.06, C.wall, C.wallTop]);
        out.push(...schnecke(px, py, h + 0.06, d));
      }
    }
  return out;
}

/**
 * Was in der Wand steckt, auf die Seite zum Platz gemalt: das Ende des Blasenlifts `L` (eine runde, dunkelblaue Öffnung,
 * davor drei ruhende Blasen; dort kommt mit Schritt d der Geheimweg an). Nur auf Feldern einer Wand neben Boden
 */
function liftEnde(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [wx, wy] of cellsOn(world, LIFT.back))
    for (const f of floorsBeside(grid, wx, wy)) {
      const h = grid.cell(f.x, f.y).h;
      const [hx, hy, hw, hd] = faceBox(f.x, f.y, f.to, 0.04, 0.8);
      out.push([hx, hy, h + 0.25, hw, hd, 0.95, C.loch, C.loch]);
      for (const [k, z] of [
        [0.35, 0.45],
        [0.6, 0.8],
        [0.45, 1.05],
      ] as const) {
        const [bx, by, bw, bd] = faceBox(f.x, f.y, f.to, 0.1, 0.12);
        const [dx, dy] = STEP[f.to];
        const off = k - 0.5;
        out.push([bx + (dy ? off : 0), by + (dx ? off : 0), h + z, bw, bd, 0.12, C.blase, C.blase]);
      }
    }
  return out;
}

/** Kleine Dinge an den Wänden: Korallen, Anemonen und Seesterne, fest je Feld */
export const RIFF_CLUTTER = { share: 0.22, gap: 3 } as const;

/** Felder, an die nichts an die Wand kommt: Tür, Rampen, Funde, Bögen, Perle, Lift, Ankunft */
function keptCells(world: World): (readonly [number, number])[] {
  const way = world.insides?.get('riff');
  return [
    ...['T', 'U', 'V', 'W', 'A', 'S', BOGEN, PERLE, LIFT.back].flatMap((ch) => cellsOn(world, ch)),
    ...(way?.landing ?? []),
  ];
}

/** Wo die kleinen Dinge an den Wänden stehen: an geraden Wänden (neutral, `wallSpots`), nie an Tür, Rampe, Fund */
export function riffClutterSpots(world: World, grid: LookGrid): WallSpot[] {
  return wallSpots(grid, world, {
    share: RIFF_CLUTTER.share,
    salt: 83,
    gap: RIFF_CLUTTER.gap,
    keep: keptCells(world),
    near: 1,
  });
}

/** Kleine Korallen (Finger in drei Farben), Anemonen (ein Kelch mit weichem Schein) und Seesterne an der Wand */
export function riffClutter(world: World, grid: LookGrid): Part[] {
  return riffClutterSpots(world, grid).flatMap(({ x, y, to }): Part[] => {
    const h = grid.cell(x, y).h;
    const k = cellHash(x, y, 89);
    const [dx, dy] = STEP[to];
    const mx = x + 0.5 + dx * 0.36;
    const my = y + 0.5 + dy * 0.36;
    if (k < 0.5) {
      // eine kleine Koralle: drei Finger, der mittlere am höchsten
      const [c, t] = k < 0.17 ? [C.rosa, C.rosaTop] : k < 0.34 ? [C.mint, C.mintTop] : [C.flieder, C.fliederTop];
      const [qx, qy] = [dy ? 0.18 : 0, dx ? 0.18 : 0];
      return [
        [mx - 0.08 - qx, my - 0.08 - qy, h, 0.16, 0.16, 0.45, c, t],
        [mx - 0.09, my - 0.09, h, 0.18, 0.18, 0.7, c, t],
        [mx - 0.08 + qx, my - 0.08 + qy, h, 0.16, 0.16, 0.38, c, t],
      ];
    }
    if (k < 0.8)
      // eine Anemone: ein Kelch, oben ein Kranz mit weichem Schein
      return [
        [mx - 0.12, my - 0.12, h, 0.24, 0.24, 0.22, C.rosa, C.rosaTop],
        [mx - 0.2, my - 0.2, h + 0.22, 0.4, 0.4, 0.08, C.rosaTop, C.licht, undefined, SHINE],
      ];
    // ein Seestern flach an der Wand: ein Kreuz aus zwei Balken
    const [sx, sy, sw, sd] = faceBox(x, y, to, 0.05, 0.5);
    const [tx, ty, tw, td] = faceBox(x, y, to, 0.06, 0.16);
    return [
      [sx, sy, h + 0.75, sw, sd, 0.14, C.stern, C.sternTop],
      [tx, ty, h + 0.57, tw, td, 0.5, C.stern, C.sternTop],
    ];
  });
}

/** Alle Dinge des gebauten Riffs */
export const riffThings = (world: World, grid: LookGrid): Part[] => [
  ...stegInside(world, grid),
  ...closedRamp(world, grid),
  ...boegen(world, grid),
  ...perlen(world, grid),
  ...glockenbluete(world, grid),
  ...schneckengarten(world, grid),
  ...liftEnde(world, grid),
  ...riffClutter(world, grid),
];

/** Aussehen des Riffs drinnen für die neutrale Szene */
export const RIFF_LOOK: InsideLook3D = {
  realm: 'riff',
  colors: C,
  skins: { wall: 'fell', floor: 'schnee' },
  floorTones: RIFF_NOTES.steg.floor,
  drift: C.drift,
  bottom: 0.6,
  dark: C.dark,
  stair: C.stair,
  // hell und kühl: von oben Wasserlicht, von unten der helle Sand zurück, keine Laternen (das Licht kommt von oben), das
  // Licht um die Figur kühl (kein warmer Fleck unter Wasser)
  light: {
    sky: '#e2f6ff',
    ground: '#7fa8bc',
    hemi: 1.35,
    bright: 1.7,
    near: 1.2,
    lantern: 0,
    bounce: '#d8e4dc',
    nearColor: '#e6f8ff',
  },
  lanternGap: 0,
  wallReach: 2,
  fog: { from: 6, far: 15 },
  things: riffThings,
  notes: riffNotes,
  top: RIFF_TOP,
};

/** Für Tests: die Felder eines Zeichens in den gebauten Zonen auf der Karte */
export const riffCells = cellsOn;
/** Für Tests: der Raum je Feld */
export const riffOrtAt = (world: World, grid: LookGrid, p: readonly [number, number]) =>
  riffOrte(world, grid).get(`${p[0]},${p[1]}`);
