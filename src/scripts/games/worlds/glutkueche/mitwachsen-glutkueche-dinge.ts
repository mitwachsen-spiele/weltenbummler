// Die Glutküche von innen – Dinge in Backstube und Speisesaal (#255 X4c, Schritt c „Zonen 2 und 3“): die offenen
// Treppen, der Plätzchen-Ofen mit der Trittplatte, die lange Tafel mit den Bänken und den Hängelampen (noch aus), das
// Aschenest der Fünkchen und die kleinen Dinge an den Wänden von Backstube und Saal. Für das Aussehen der Glutküche
// (`glutkuecheThings` in mitwachsen-glutkueche-look.ts), in 2D und 3D dieselben Teile. Seit Schritt d (#255 X4d) ist
// die Trittplatte golden (Backen ist eine Aktion), und die Küchenhalle bekommt ihre Dinge: den goldenen Kochplatz und
// Oma Glimms Ofenbank (`halle`); der Kessel, die Lampen im Licht und die Durchreiche sind Körper der Geschichte
// (mitwachsen-glutkueche-geschichte-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Glutküche: Zonen 2 und 3 (#255 X4c)“ und „Glutküche: Zone 4 und
// die Geschichte (#255 X4d)“)

import type { Dir, Part } from '../../../../lib/games/front';
import { STEP, cellHash, faceBox, type LookGrid } from '../../mitwachsen-inside-look';
import type { World } from '../../mitwachsen-world';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { BANK, KOCHPLATZ, OFEN, OFENBANK, TAFEL, TRITT } from './mitwachsen-glutkueche';
import {
  GLUTKUECHE_COLORS as C,
  METALL,
  SHINE,
  WOOD,
  across,
  cellsOn,
  floorsBeside,
  key,
} from './mitwachsen-glutkueche-teile';

/**
 * Die offenen Treppen (seit Schritt c `U` und `V`): auf jedem Feld zwei Kanten aus Kupfer über den Stufen der neutralen
 * Treppe und, wo neben dem Feld Wand ist, ein Pfosten aus Holz mit einer Kappe aus Kupfer (wie ein Geländer)
 */
export function openStairs(world: World, grid: LookGrid): Part[] {
  const way = world.insides?.get('glutkueche');
  if (!way) return [];
  const out: Part[] = [];
  for (const k of way.stairs.keys()) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    const h = grid.cell(x, y).h;
    for (const q of [0.3, 0.65]) out.push([x + 0.1, y + q - 0.01, h + 0.05, 0.8, 0.08, 0.02, C.copper, C.copper]);
    for (const d of ['n', 'e', 's', 'w'] as const) {
      if (!grid.cell(x + STEP[d][0], y + STEP[d][1]).wall) continue;
      const [px, py] = d === 'n' ? [0.43, 0.04] : d === 's' ? [0.43, 0.82] : d === 'w' ? [0.04, 0.43] : [0.82, 0.43];
      out.push([x + px, y + py, h, 0.14, 0.14, 0.75, C.wood, C.woodTop, undefined, WOOD]);
      out.push([x + px - 0.01, y + py - 0.01, h + 0.75, 0.16, 0.16, 0.06, C.copperDark, C.copper, undefined, METALL]);
    }
  }
  return out;
}

/**
 * Der Plätzchen-Ofen in der Nordwand der Backstube (`O`, 2 Felder), auf die Seite zur Trittplatte gemalt: eine Front aus
 * Cremekacheln, darin über beide Felder ein rundes Fenster aus Ofenglas mit Glut dahinter (leuchtet weich; Glut nur
 * hinter Glas), darüber ein Bogen aus Kupfer und ein Brett mit Backblechen. Die Trittplatte `p` davor: seit Schritt d
 * golden mit einem Rand aus Kupfer, flach im Boden (Backen ist eine Aktion: Gold nur für Aktionen)
 */
export function ofen(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const front = cellsOn(world, OFEN).flatMap(([wx, wy]) => floorsBeside(grid, wx, wy));
  for (const f of front) {
    const h = grid.cell(f.x, f.y).h;
    const [fx, fy, fw, fd] = faceBox(f.x, f.y, f.to, 0.08);
    out.push([fx, fy, h, fw, fd, 1.7, C.tileShade, C.tile]);
    const [bx, by, bw, bd] = faceBox(f.x, f.y, f.to, 0.1);
    out.push([bx, by, h + 1.55, bw, bd, 0.1, C.copperDark, C.copper, undefined, METALL]);
  }
  if (front.length) {
    // das runde Fenster über beide Felder: Reihen, in der Mitte breiter, Glut und ein heller Kern
    const to = front[0]!.to;
    const h = grid.cell(front[0]!.x, front[0]!.y).h;
    const { x0, x1, y0, y1, flat } = across(
      front.map((f) => [f.x, f.y] as const),
      to,
    );
    const [dx, dy] = STEP[to];
    const face = (lo: number, hi: number, z: number, dz: number, depth: number, color: string, top: string): Part =>
      flat
        ? [lo, dy < 0 ? y0 : y1 - depth, z, hi - lo, depth, dz, color, top, undefined, SHINE]
        : [dx < 0 ? x0 : x1 - depth, lo, z, depth, hi - lo, dz, color, top, undefined, SHINE];
    const [a, b] = flat ? [x0, x1] : [y0, y1];
    const mid = (a + b) / 2;
    const r = 0.5;
    for (let i = 0; i < 4; i++) {
      const dz = -r + ((2 * r) / 4) * (i + 0.5);
      const half = Math.sqrt(r * r - dz * dz) * 1.3;
      out.push(face(mid - half, mid + half, h + 0.85 + dz - r / 4, (2 * r) / 4, 0.11, C.ember, C.ember));
    }
    out.push(face(mid - 0.22, mid + 0.22, h + 0.7, 0.3, 0.12, C.emberCore, C.emberCore));
  }
  for (const [x, y] of cellsOn(world, TRITT)) {
    const h = grid.cell(x, y).h;
    out.push([x + 0.06, y + 0.06, h, 0.88, 0.88, 0.03, C.copperDark, C.copper, undefined, METALL]);
    out.push([x + 0.12, y + 0.12, h + 0.03, 0.76, 0.76, 0.02, GOLD.side, GOLD.top]);
  }
  return out;
}

/** Höhe von Oma Glimms Ofenbank (Oberkante des Sitzes über dem Boden) */
export const OFENBANK_Z = 0.45;

/**
 * Die Dinge der Küchenhalle (#255 X4d): der goldene Kochplatz `k` vor dem Kessel (Platten aus Gold in einem Rand aus
 * Kupfer, flach im Boden: Gold ist hier Aktion, Hub-Seite „Gold ist hier auch der Kochplatz“) und Oma Glimms Ofenbank `S`
 * an der Rückwand gleich neben dem Kessel (eine Bank aus Cremekacheln mit einem Kissen in Honig). Der Kessel selbst ist ein Körper der Geschichte, weil seine Suppe die Farbe wechselt
 */
export function halle(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, KOCHPLATZ)) {
    const h = grid.cell(x, y).h;
    out.push([x + 0.02, y + 0.02, h, 0.96, 0.96, 0.03, C.copperDark, C.copper, undefined, METALL]);
    out.push([x + 0.08, y + 0.08, h + 0.03, 0.84, 0.84, 0.02, GOLD.side, GOLD.top]);
  }
  for (const [x, y] of cellsOn(world, OFENBANK)) {
    const h = grid.cell(x, y).h;
    out.push([x + 0.04, y + 0.05, h, 0.92, 0.9, OFENBANK_Z - 0.06, C.tileShade, C.tile]);
    out.push([x + 0.02, y + 0.03, h + OFENBANK_Z - 0.06, 0.96, 0.94, 0.06, C.tile, C.tile]);
    out.push([x + 0.1, y + 0.08, h + OFENBANK_Z, 0.8, 0.6, 0.05, C.bandDot, C.bandDot]); // ein Kissen in Honig
  }
  return out;
}

/** So viele Felder der Backstube tragen einen flachen Fleck Mehl am Boden (fest je Feld) */
export const MEHL = { share: 0.07 } as const;

/**
 * Mehl am Boden der Backstube: hier und da ein flacher, heller Fleck (fest je Feld, ganz flach, man geht darüber), so
 * liest sich die Zone als Backstube, auch wo kein Ding an der Wand steht
 */
export function mehl(world: World, grid: LookGrid): Part[] {
  return cellsOn(world, '.', 'backstube')
    .filter(([x, y]) => cellHash(x, y, 73) < MEHL.share)
    .map(([x, y]): Part => {
      const w = 0.35 + cellHash(x, y, 74) * 0.3;
      const [ox, oy] = [0.1 + cellHash(x, y, 75) * (0.8 - w), 0.1 + cellHash(x, y, 76) * (0.8 - w)];
      return [x + ox, y + oy, grid.cell(x, y).h, w, w * 0.8, 0.01, C.flourShade, C.flourShade];
    });
}

/** Wo die Hängelampen über der Tafel hängen (Unterkante des Glases über dem Boden), über Jonas' Kopf */
export const LAMPE = { z: 1.75 } as const;

/** Wie hoch Tafel und Bänke im Saal sind (Oberkante über dem Boden): Darauf sitzen die Fünkchen */
export const SAAL_MOEBEL = { table: 0.72, bench: 0.42 } as const;

/**
 * Die lange Tafel `L` und die Bänke `n` im Speisesaal: die Tafel aus Holz mit einem cremefarbenen Tischtuch in der
 * Mitte, je Feld ein Teller und manchmal ein Becher; Beine an den Ecken. Die Bänke niedriger, aus Holz, Beine an den
 * Enden. Darüber an einer Stange drei Hängelampen, noch aus (sie gehen am Ende der Geschichte an, Schritt d)
 */
export function tafel(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const tafelCells = cellsOn(world, TAFEL);
  const isOf = (cells: readonly (readonly [number, number])[]) => {
    const keys = new Set(cells.map(key));
    return (x: number, y: number) => keys.has(`${x},${y}`);
  };
  const isTafel = isOf(tafelCells);
  const legs = (x: number, y: number, h: number, top: number, is: (x: number, y: number) => boolean) => {
    for (const [ax, ay] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const)
      if (!is(x + ax, y) && !is(x, y + ay))
        out.push([x + (ax < 0 ? 0.08 : 0.8), y + (ay < 0 ? 0.08 : 0.8), h, 0.12, 0.12, top, C.wood, C.wood]);
  };
  for (const [x, y] of tafelCells) {
    const h = grid.cell(x, y).h;
    const z = h + SAAL_MOEBEL.table;
    out.push([x, y, z - 0.08, 1, 1, 0.08, C.wood, C.woodTop, undefined, WOOD]);
    legs(x, y, h, SAAL_MOEBEL.table - 0.08, isTafel);
    // das Tischtuch: quer zur Länge in der Mitte der Tafel (die Seite zur anderen Hälfte)
    const along = isTafel(x, y - 1) || isTafel(x, y + 1);
    const inner = along ? (isTafel(x - 1, y) ? 'w' : 'e') : isTafel(x, y - 1) ? 'n' : 's';
    const [cx, cy, cw, cd] = faceBox(x, y, inner, 0.4);
    out.push([cx, cy, z, cw, cd, 0.02, C.sheet, C.sheet]);
    // ein Teller außen, manchmal ein Becher daneben
    const [ox, oy] = [x + 0.5 - STEP[inner][0] * 0.2, y + 0.5 - STEP[inner][1] * 0.2];
    out.push([ox - 0.17, oy - 0.17, z, 0.34, 0.34, 0.03, C.tileShade, C.plate]);
    if (cellHash(x, y, 71) < 0.5) out.push([ox + 0.16, oy - 0.3, z, 0.12, 0.12, 0.16, C.cup, C.sheet]);
  }
  const bankCells = cellsOn(world, BANK);
  const isBank = isOf(bankCells);
  for (const [x, y] of bankCells) {
    const h = grid.cell(x, y).h;
    const z = h + SAAL_MOEBEL.bench;
    out.push([x + 0.1, y, z - 0.07, 0.8, 1, 0.07, C.wood, C.woodTop, undefined, WOOD]);
    const ends = (['n', 's'] as const).filter((d) => !isBank(x + STEP[d][0], y + STEP[d][1]));
    for (const d of ends)
      out.push([x + 0.2, d === 'n' ? y + 0.06 : y + 0.82, h, 0.6, 0.12, SAAL_MOEBEL.bench - 0.07, C.wood, C.wood]);
  }
  // drei Hängelampen über der Tafel, gleichmäßig über ihre Länge (aus: Glas in Creme, ohne Schein; am Ende der
  // Geschichte leuchten sie, ein Körper der Geschichte legt dann leuchtendes Glas darüber)
  for (const { x: mx, y: my, h } of lampSpots(world, (x, y) => grid.cell(x, y).h)) {
    out.push([mx - 0.02, my - 0.02, h + LAMPE.z + 0.36, 0.04, 0.04, 0.6, C.copperDark]);
    out.push([mx - 0.24, my - 0.24, h + LAMPE.z + 0.2, 0.48, 0.48, 0.16, C.copperDark, C.copper, undefined, METALL]);
    out.push([mx - 0.16, my - 0.16, h + LAMPE.z, 0.32, 0.32, 0.2, C.lampOff, C.lampOff]);
  }
  return out;
}

/**
 * Wo die drei Hängelampen über der Tafel hängen: Mitte (Felder) und die Höhe des Bodens darunter (`h` je Feld), gleich
 * verteilt über die Länge der Tafel; ohne Tafel keine
 */
export function lampSpots(world: World, hOf: (x: number, y: number) => number): { x: number; y: number; h: number }[] {
  const tafelCells = cellsOn(world, TAFEL);
  if (!tafelCells.length) return [];
  const xs = tafelCells.map(([x]) => x);
  const ys = tafelCells.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
  const h = hOf(tafelCells[0]![0], tafelCells[0]![1]);
  const long = y1 - y0 >= x1 - x0;
  return [1 / 6, 1 / 2, 5 / 6].map((q) => {
    const [x, y] = long ? [(x0 + x1) / 2, y0 + (y1 - y0) * q] : [x0 + (x1 - x0) * q, (y0 + y1) / 2];
    return { x, y, h };
  });
}

/**
 * Das Aschenest der Fünkchen (`E`): eine flache Mulde aus grauer Asche über die Felder am Ende des Nests, mit einem
 * niedrigen Rand; die Fünkchen darin sind Wesen
 */
export function aschenest(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, 'E');
  if (!cells.length) return [];
  const h = grid.cell(cells[0]![0], cells[0]![1]).h;
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
  return [
    [x0 + 0.06, y0 + 0.06, h, x1 - x0 - 0.12, y1 - y0 - 0.12, 0.04, C.ash, C.ashTop],
    [x0 + 0.02, y0 + 0.02, h, x1 - x0 - 0.04, 0.12, 0.12, C.ash, C.ashTop],
    [x0 + 0.02, y1 - 0.14, h, x1 - x0 - 0.04, 0.12, 0.12, C.ash, C.ashTop],
    [x0 + 0.02, y0 + 0.14, h, 0.12, y1 - y0 - 0.28, 0.12, C.ash, C.ashTop],
    [x1 - 0.14, y0 + 0.14, h, 0.12, y1 - y0 - 0.28, 0.12, C.ash, C.ashTop],
  ];
}

/** In der Backstube: ein Mehlsack am Boden an der Wand oder Backbleche aus Kupfer auf einem Brett */
export function backClutter(x: number, y: number, h: number, to: Dir, k: number): Part[] {
  const [dx, dy] = STEP[to];
  const mx = x + 0.5 + dx * 0.3;
  const my = y + 0.5 + dy * 0.3;
  if (k < 0.55)
    return [
      [mx - 0.2, my - 0.2, h, 0.4, 0.4, 0.42, C.flourShade, C.flour],
      [mx - 0.12, my - 0.12, h + 0.42, 0.24, 0.24, 0.1, C.flour, C.flour],
      [mx - 0.06, my - 0.06, h + 0.52, 0.12, 0.12, 0.05, C.wood],
    ];
  const [bx, by, bw, bd] = faceBox(x, y, to, 0.3, 0.8);
  return [
    [bx, by, h + 0.95, bw, bd, 0.05, C.wood, C.woodTop],
    [bx + 0.04, by + 0.04, h + 1.0, bw - 0.08, bd - 0.08, 0.03, C.copperDark, C.copper, undefined, METALL],
    [bx + 0.06, by + 0.06, h + 1.03, bw - 0.12, bd - 0.12, 0.03, C.copper, C.copper, undefined, METALL],
  ];
}

/** Im Saal: ein Krug aus Ton am Boden oder ein Brett mit einem Stapel Teller */
export function saalClutter(mx: number, my: number, h: number, k: number): Part[] {
  if (k < 0.5)
    return [
      [mx - 0.14, my - 0.14, h, 0.28, 0.28, 0.34, C.floor, C.floorTop],
      [mx - 0.09, my - 0.09, h + 0.34, 0.18, 0.18, 0.1, C.floorTop, C.floor],
    ];
  return [
    [mx - 0.18, my - 0.18, h + 1.0, 0.36, 0.36, 0.04, C.wood, C.woodTop],
    [mx - 0.14, my - 0.14, h + 1.04, 0.28, 0.28, 0.1, C.tileShade, C.plate],
  ];
}
