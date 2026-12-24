// Aussehen drinnen – rein, ohne DOM und Three.js, nur für Welt-Pakete und den Test-Gang (#234 P6, Architektur-Regel
// `inside-is-for-packs`): Boden, Wände, gemaltes Band, Laternen und Lichtflecken als Teile (`Part`, wie die Modelle der
// Wesen); daraus baut die Ansicht ihre Geometrie mit dem Zeichner des Spiels (`modelGeometry`, mitwachsen-3d.ts). Aus dem
// Test-Gang (P0, gang/gang-look.ts nutzt es von hier) gezogen, damit die Pyramide und später der Unterwasser-Teil der
// Wasserwelt (#235) dieselben Teile haben. Wände und Böden sind Dinge mit feinen Mustern (Skins aus
// src/lib/games/skins.ts, wie Jonas, Glitzi und die Tiere), keine Geländekacheln: Das Gelände draußen bleibt aus Blöcken.
// Farben und Muster bringt das Paket (`InsideLook`); in den Typen kommt kein bestimmter Ort vor. Eine Decke gibt es hier
// nicht (Spieltest vom 24.12.2026: nach oben ein Übergang ins Dunkle).
// Koordinaten der Teile: vorn = x des Feldes (Osten), rechts = y (Süden), unten = Höhe; ein Feld reicht von x bis x + 1.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramiden-Ansicht (#234 P6)“)

import type { Dir, Fine, Part } from '../../lib/games/front';
import type { RegionId } from '../../data/games/mitwachsen';
import type { Skin } from '../../lib/games/skins';
import { CLOCK } from './mitwachsen-inside-turn';
import type { InsideWay } from './mitwachsen-pack-types';
import type { World } from './mitwachsen-world';

/** Schritt je Richtung (x, y) */
export const STEP: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

/**
 * Ein Feld für das Aussehen: Wand (mit Oberkante `h`) oder Boden (Höhe `h`; eine Rampe hat ihre Mitte bei `h` und steigt
 * um 1 in Richtung `ramp`)
 */
export type LookCell = { readonly wall: boolean; readonly h: number; readonly ramp?: Dir | null };
/** Felder des Innenraums: Boden-Felder (in der Reihenfolge des Bauens) und das Feld an jeder Stelle (außerhalb Wand) */
export type LookGrid = {
  readonly floors: readonly (readonly [number, number])[];
  readonly cell: (x: number, y: number) => LookCell;
};

/** Eine Laterne an der Wand: Feld davor (Boden) und Richtung zur Wand */
export type Lantern = { readonly x: number; readonly y: number; readonly to: Dir };

/** Farben und Muster eines Innenraums (aus seinem Paket); `bottom`: Unterkante von Boden und Wänden */
export type InsideLook = {
  readonly colors: {
    readonly wall: string;
    readonly wallTop: string;
    readonly floor: string;
    readonly floorTop: string;
    readonly band: string;
    readonly bandDot: string;
    readonly lamp: string;
    readonly bracket: string;
  };
  readonly skins: { readonly wall: Skin; readonly floor: Skin };
  readonly bottom: number;
};

/**
 * Was ein Paket für seine Ansicht drinnen bringt: Farben und Muster (`InsideLook`, dazu Treppe, Tür und das Dunkel),
 * Licht (Grundlicht, mit „hell“, Licht um die Figur, Laternen), Abstand der Laternen, und Dinge auf Feldern (Bett, Sarg)
 */
export type InsideLook3D = InsideLook & {
  readonly realm: RegionId;
  readonly dark: string;
  readonly stair: string;
  readonly light: {
    readonly sky: string;
    readonly ground: string;
    readonly hemi: number;
    readonly bright: number;
    readonly near: number;
    readonly lantern: number;
  };
  readonly lanternGap: number;
  /** so viele Felder Mauerwerk neben den Gängen werden gezeichnet (steil von oben kein Blick ins Leere) */
  readonly wallReach: number;
  things?(world: World, grid: LookGrid): Part[];
};

/** Höhe der Laternen und des gemalten Bands über dem Boden */
export const LAMP_Z = 1.25;
export const BAND_Z = 1.2;

const fineOf = (fine: boolean, skin: Skin): Fine | undefined => (fine ? { skin } : undefined);

/** Rampe als glattes, geneigtes Band (`Ribbon`) von ihrem tiefen Rand (0) zum hohen (1), ab Höhe `z` */
function rampPart(x: number, y: number, z: number, up: Dir, color: string, fine: Fine | undefined): Part {
  const [dx, dy] = STEP[up];
  // Anfang und Ende entlang der Steigung, je links und rechts quer dazu (in Feld-Koordinaten relativ zu x, y)
  const at = (s: number, side: number): [number, number, number] => {
    const cx = 0.5 + dx * (s - 0.5) + -dy * (side - 0.5);
    const cy = 0.5 + dy * (s - 0.5) + dx * (side - 0.5);
    return [cx, cy, s];
  };
  const pts = [...at(0, 0), ...at(0, 1), ...at(1, 0), ...at(1, 1)];
  return [x, y, z, 1, 1, 1, color, null, undefined, fine, { pts, h: 0.02 }];
}

/**
 * Boden: ein Block je Boden-Feld von der Unterkante bis zu seiner Höhe, die Rampe als Schräge. Ohne die helle Oberkante
 * der feinen Dinge (`plain`), sonst läge ein helles Gitter über dem ganzen Boden
 */
export function floorParts(grid: LookGrid, look: InsideLook, fine: boolean): Part[] {
  const out: Part[] = [];
  const f: Fine | undefined = fine ? { skin: look.skins.floor, plain: true } : undefined;
  const { floor, floorTop } = look.colors;
  for (const [x, y] of grid.floors) {
    const c = grid.cell(x, y);
    if (c.ramp) {
      const low = c.h - 0.5;
      out.push([x, y, look.bottom, 1, 1, low - look.bottom, floor, floorTop, undefined, f]);
      out.push(rampPart(x, y, low, c.ramp, floorTop, f));
    } else out.push([x, y, look.bottom, 1, 1, c.h - look.bottom, floor, floorTop, undefined, f]);
  }
  return out;
}

/**
 * Wand-Felder bis `reach` Felder (auch schräg) neben einem Boden, je einmal, in der Reihenfolge der Böden: Mit 1 nur die
 * Wände am Gang; mehr füllt das Mauerwerk dahinter, damit eine Kamera steil von oben nicht ins Leere schaut
 */
export function wallsNear(grid: LookGrid, reach = 1): [number, number][] {
  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (const [x, y] of grid.floors)
    for (let dy = -reach; dy <= reach; dy++)
      for (let dx = -reach; dx <= reach; dx++) {
        const [wx, wy] = [x + dx, y + dy];
        const k = `${wx},${wy}`;
        if (seen.has(k) || !grid.cell(wx, wy).wall) continue;
        seen.add(k);
        out.push([wx, wy]);
      }
  return out;
}

/** Wände: ein Block je Wand-Feld neben dem Gang (bis `reach`, `wallsNear`), von der Unterkante bis zu seiner Oberkante */
export function wallParts(grid: LookGrid, look: InsideLook, fine: boolean, reach = 1): Part[] {
  const f = fineOf(fine, look.skins.wall);
  const { wall, wallTop } = look.colors;
  return wallsNear(grid, reach).map(([x, y]): Part => {
    const h = grid.cell(x, y).h;
    return [x, y, look.bottom, 1, 1, h - look.bottom, wall, wallTop, undefined, f];
  });
}

/**
 * Quader flach an der Wand in Richtung `d` vom Feld (x, y) aus: `depth` tief in den Gang, über die ganze Breite des
 * Feldes oder (mit `width`) nur so breit in der Mitte. Liefert vorn, rechts, Länge, Breite
 */
export function faceBox(x: number, y: number, d: Dir, depth: number, width = 1): [number, number, number, number] {
  const m = (1 - width) / 2;
  if (d === 'n') return [x + m, y, width, depth];
  if (d === 's') return [x + m, y + 1 - depth, width, depth];
  if (d === 'w') return [x, y + m, depth, width];
  return [x + 1 - depth, y + m, depth, width];
}

/** Gemaltes Band an den Wänden zum Gang: ein warmer Streifen mit hellen Punkten (eigene Bilder, keine Hieroglyphen) */
export function bandParts(grid: LookGrid, look: InsideLook): Part[] {
  const out: Part[] = [];
  for (const [x, y] of grid.floors) {
    const z = grid.cell(x, y).h + BAND_Z;
    for (const d of CLOCK) {
      if (!grid.cell(x + STEP[d][0], y + STEP[d][1]).wall) continue;
      const [bx, by, bw, bd] = faceBox(x, y, d, 0.03);
      out.push([bx, by, z, bw, bd, 0.14, look.colors.band]);
      const [px, py, pw, pd] = faceBox(x, y, d, 0.045, 0.1);
      out.push([px, py, z + 0.045, pw, pd, 0.05, look.colors.bandDot]);
    }
  }
  return out;
}

/** Laterne an der Wand: Arm und Dach (dunkel), Leuchtkörper darunter (leuchtet aus sich selbst) */
export function lanternParts(grid: LookGrid, look: InsideLook, l: Lantern): { bracket: Part[]; lamp: Part[] } {
  const z = grid.cell(l.x, l.y).h + LAMP_Z;
  const [ax, ay, aw, ad] = faceBox(l.x, l.y, l.to, 0.36, 0.08);
  const [cx, cy, cw, cd] = faceBox(l.x, l.y, l.to, 0.3, 0.28);
  const [lx, ly, lw, ld] = faceBox(l.x, l.y, l.to, 0.26, 0.22);
  const { bracket, lamp } = look.colors;
  return {
    bracket: [
      [ax, ay, z + 0.27, aw, ad, 0.05, bracket],
      [cx, cy, z + 0.2, cw, cd, 0.07, bracket],
    ],
    lamp: [[lx, ly, z - 0.1, lw, ld, 0.3, lamp]],
  };
}

/** Lichtfleck vor einer Laterne auf dem Boden (Mitte x, y in Feldern, Höhe, Radius) */
export type Pool = { x: number; y: number; z: number; r: number };

export function poolOf(grid: LookGrid, l: Lantern, r = 1.5): Pool {
  const [ox, oy] = STEP[l.to];
  return { x: l.x + 0.5 + ox * 0.25, y: l.y + 0.5 + oy * 0.25, z: grid.cell(l.x, l.y).h + 0.015, r };
}

/**
 * Wo Laternen hängen (warme Lichtinseln, Spieltest vom 24.12.2026: dunkler, Licht in Inseln, dazwischen dämmrig): zuerst
 * an den Feldern `first` (Ankunft hinter der Tür, Absätze der Treppen), dann an Boden-Feldern mit einer Wand daneben, je
 * mindestens `gap` Felder (Schachbrett) von jeder anderen. Jede hängt an der ersten Wand im Uhrzeigersinn ab Norden.
 * Bestimmt nur durch die Felder, in jeder Welt gleich
 */
export function lanternSpots(
  grid: LookGrid,
  gap: number,
  first: readonly (readonly [number, number])[] = [],
): Lantern[] {
  const out: Lantern[] = [];
  const free = (x: number, y: number) => out.every((l) => Math.max(Math.abs(l.x - x), Math.abs(l.y - y)) >= gap);
  const wallOf = (x: number, y: number) => CLOCK.find((d) => grid.cell(x + STEP[d][0], y + STEP[d][1]).wall);
  for (const [x, y] of [...first, ...grid.floors]) {
    const c = grid.cell(x, y);
    if (c.wall || c.ramp) continue;
    const to = wallOf(x, y);
    if (to && free(x, y)) out.push({ x, y, to });
  }
  return out;
}

const GRIDS = new WeakMap<object, Map<string, LookGrid>>();

/**
 * Ein gebauter Innenraum als Gitter für Aussehen und Kamera: Boden ist jedes Feld seiner Gegend (`InsideWay.region`;
 * auch Bett und feste Dinge, über denen das Paket zeichnet), erreicht von der Ankunft hinter der Tür und den Absätzen der
 * Treppen aus (so jede Etage), in der Reihenfolge des Suchens; Wand ist alles andere mit seiner Oberkante (das Mauerwerk
 * der freien Stelle). Je Welt und Gegend einmal gebaut
 */
export function insideGrid(world: Pick<World, 'cell'>, way: InsideWay): LookGrid {
  let byRegion = GRIDS.get(world);
  if (!byRegion) GRIDS.set(world, (byRegion = new Map<string, LookGrid>()));
  const known = byRegion.get(way.region);
  if (known) return known;
  const own = (x: number, y: number) => world.cell(x, y).region === way.region;
  const seen = new Set<string>();
  const floors: [number, number][] = [];
  const queue = [...way.landing, ...[...way.stairs.values()].map((s) => s.to)].filter(([x, y]) => own(x, y));
  for (const [x, y] of queue) seen.add(`${x},${y}`);
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    floors.push([x, y]);
    for (const d of CLOCK) {
      const [nx, ny] = [x + STEP[d][0], y + STEP[d][1]];
      const k = `${nx},${ny}`;
      if (seen.has(k) || !own(nx, ny)) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  const cells = new Map<string, LookCell>();
  const grid: LookGrid = {
    floors,
    cell: (x, y) => {
      const k = `${x},${y}`;
      let c = cells.get(k);
      if (!c) {
        const w = world.cell(x, y);
        c = { wall: !seen.has(k), h: w.h };
        cells.set(k, c);
      }
      return c;
    },
  };
  byRegion.set(way.region, grid);
  return grid;
}
