// Garten oben von innen – Aussehen (#255 X1, Schritt b „Tür und Zone 1“): Farben, Muster, Licht und Dinge für die
// neutrale Szene drinnen (mitwachsen-inside-3d.ts über der Schulter und von oben, mitwachsen-inside-2d.ts ohne 3D), wie
// das Aussehen der Pyramide. Hub-Seite „Der Garten oben“: die hellste Stelle der dunkelsten Welt, Mint-Moos, Sonnengelb,
// ein runder Fleck Himmelblau, am Rand ein Kranz aus lila Kristall, damit es nach Grotte aussieht und nicht nach
// Lichtung oder Wald; Sonnengelb und Lichtfleck nie wie Aktionsgold.
// Zone 1, der Wurzeltunnel, ist noch fast so dunkel wie die Grotte (mit jeder Zone wird es dünner, Schritte c und d):
// Wände aus lila-grauem Grottenfels, überwachsen von Wurzeln (Muster `rinde`), am Fuß ein Band aus Wurzeln mit
// Leuchtmoos-Punkten (das Band ohne Fries), Boden aus Erde mit Moos (Muster `fell`, Töne je Feld). Statt Laternen hängen
// kleine Leuchtkristalle an den Wänden (dieselben neutralen Lichtinseln). Eine eigene Note je Raum: die Halle an der
// Wurzeltreppe erdig mit Moos, der Tunnel bergauf wurzelig, im Kristallgang lila Kristalladern im Band und Kristall im
// Boden. Dinge: die Wurzeltreppe hinab ans Höhlenbett (die Tür drinnen, Stufen aus Wurzelholz), die Wurzeltreppe hinauf
// (bis Schritt c zu: Wurzelwerk mit einem Vorhang aus Würzelchen), die Tropfquelle am Ende ihres Nebenraums (heller
// Stein, Becken, zwei kleine Kristalle), dazu Moosbüschel und kleine Leuchtpilze an den Wänden. Kein Gold, kein Rot.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Garten oben: Tür und Zone 1 (#255 X1b)“)

import type { Dir, Part } from '../../../../lib/games/front';
import { CLOCK } from '../../mitwachsen-inside-turn';
import {
  STEP,
  cellHash,
  type InsideDark,
  type InsideLook3D,
  type InsideNote,
  type LookGrid,
  type NoteAt,
} from '../../mitwachsen-inside-look';
import { planCells, placeMap } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GARTEN_DOOR, GARTEN_PLACE } from './mitwachsen-garten';
import { GARTEN_BUILT, closedStairs } from './mitwachsen-garten-bau';

/** Farben drinnen: Grottenfels mit Wurzeln, Erde und Moos, Wurzelband mit Leuchtmoos, Leuchtkristall, Wurzelholz */
export const GARTEN_COLORS = {
  wall: '#6b6188',
  wallTop: '#574e74',
  floor: '#5e5068',
  floorTop: '#7a8a5c',
  band: '#7b5b3e',
  bandDot: '#bff0d4',
  lamp: '#e9dcff',
  bracket: '#5b4a6e',
  stair: '#9a7650',
  dark: '#2c2642',
  root: '#7b5b3e',
  rootLight: '#9a7650',
  rootDark: '#5c4430',
  moss: '#86b45a',
  mossLight: '#a9d488',
  mint: '#bff0d4',
  crystal: '#cbacff',
  crystalLight: '#e6d8ff',
  stone: '#d4d0e6',
  stoneTop: '#f1eefb',
  water: '#5fc8d8',
  waterTop: '#8fe0ea',
  shroom: '#cfe8ff',
  stem: '#eef0f8',
  /** das Dunkel von oben: Nachtlila wie die Grotte (`GROTTE_COLORS.dark`), nie Schwarz */
  shade: '#534b7e',
} as const;
const C = GARTEN_COLORS;

/**
 * Das Dunkel des Wurzeltunnels von oben (mit dem gemeinsamen Dunkel aus der Höhle, mitwachsen-dark.ts): Nachtlila wie
 * die Grotte, etwas dünner als in der Pyramide (Stärke 0,74 statt 0,82): Hier beginnt der Weg ins Helle. Mit „Dunkle
 * Orte hell“ 0,3 wie überall; Lichtkreis um die Figur 3,4 Felder, an jedem Leuchtkristall 2,2, an der Wurzeltreppe hinab
 * 3,4 (dort fällt das Licht des Lichtschachts am Höhlenbett herein), darüber ein kühler, heller Schein. Die Tropfis
 * glimmen leise. Mit jeder weiteren Zone wird es dünner (Schritte c und d)
 */
export const GARTEN_TOP: InsideDark = {
  color: C.shade,
  mask: 0.74,
  bright: 0.3,
  hole: 3.4,
  lantern: 2.2,
  door: 3.4,
  most: 32,
  fade: 1000,
  glow: { color: '#dcd4ff', alpha: 0.14 },
  beacon: 1.2,
  companion: 2.2,
  morning: 1.9,
};

/**
 * Note je Raum des Wurzeltunnels: Halle an der Wurzeltreppe (1) erdig mit viel Moos, der Tunnel bergauf (2) wurzelig,
 * der Kristallgang (3) mit lila Kristalladern im Band und lila Funkeln im Boden, die Tropfquelle (A) kühl und feucht.
 * Kein Gold, kein Rot
 */
export const GARTEN_NOTES = {
  halle: { band: '#7b5b3e', floor: ['#74855a', '#6f8056', '#7a8a5e'] },
  tunnel: { band: '#6a4c34', floor: ['#6e6858', '#726b5a', '#6c6a56'] },
  kristall: { band: '#9a7ad8', floor: ['#6e6680', '#766c8c', '#6c6a84'], mosaic: '#9f8ad0' },
  quelle: { band: '#5b7d8a', floor: ['#6a7e76', '#708a80', '#667870'] },
} as const satisfies Record<string, InsideNote>;
export type GartenOrt = keyof typeof GARTEN_NOTES;

/**
 * Welcher Raum ist ein Feld im Plan des Wurzeltunnels (Spalte, Zeile wie im Text)? Nach den Zeilen des Plans: oben der
 * Kristallgang (bis Zeile 8, Höhe 3), darunter der Tunnel bergauf (Zeilen 9 bis 16 rechts), links unten die Tropfquelle
 * (Spalten bis 7, Zeilen 13 bis 17), sonst die Halle
 */
export function ortOf(c: number, r: number): GartenOrt {
  if (r <= 8) return 'kristall';
  if (c <= 7 && r >= 13 && r <= 17) return 'quelle';
  if (r <= 16) return 'tunnel';
  return 'halle';
}

const MAPS = new WeakMap<World, Map<string, GartenOrt>>();
/** Raum je Boden-Feld der Karte (aus dem Plan zurückgerechnet), je Welt einmal */
export function gartenOrte(world: World, grid: LookGrid): Map<string, GartenOrt> {
  const memo = MAPS.get(world);
  if (memo) return memo;
  const out = new Map<string, GartenOrt>();
  const at = placeMap(world, 'garten', GARTEN_PLACE);
  if (at)
    for (const f of GARTEN_BUILT)
      f.rows.forEach((row, r) =>
        [...row].forEach((_, c) => {
          const [x, y] = at(f.id, c, r);
          if (!grid.cell(x, y).wall) out.set(`${x},${y}`, ortOf(c, r));
        }),
      );
  MAPS.set(world, out);
  return out;
}

/** Note je Feld für die neutrale Szene (`InsideLook3D.notes`) */
export function gartenNotes(world: World, grid: LookGrid): NoteAt {
  const orte = gartenOrte(world, grid);
  return (x, y) => {
    const o = orte.get(`${x},${y}`);
    return o && GARTEN_NOTES[o];
  };
}

/** Felder eines Zeichens im Wurzeltunnel auf der Karte */
function cellsOn(world: World, ch: string): (readonly [number, number])[] {
  const at = placeMap(world, 'garten', GARTEN_PLACE);
  if (!at) return [];
  return planCells(GARTEN_PLACE, GARTEN_DOOR.floor, ch).map(([c, r]) => at(GARTEN_DOOR.floor, c, r));
}

/** Richtung auf der Karte, in der im Plan „nach oben“ (Zeile kleiner, nach Norden) liegt */
function upOf(world: World): Dir {
  const at = placeMap(world, 'garten', GARTEN_PLACE);
  if (!at) return 'n';
  const [a, b] = [at(GARTEN_DOOR.floor, 0, 1), at(GARTEN_DOOR.floor, 0, 0)];
  return CLOCK.find((d) => STEP[d][0] === b[0] - a[0] && STEP[d][1] === b[1] - a[1]) ?? 'n';
}

/**
 * Stufen aus Wurzelholz auf einem Feld (x, y) ab Höhe `h`: `n` Stufen, die in Richtung `up` steigen (je `rise` hoch),
 * jede liegt auf der vorigen und reicht bis zum hinteren Rand, mit dunkler Kante vorn; quer über das ganze Feld
 */
function rootSteps(x: number, y: number, h: number, up: Dir, n: number, rise: number): Part[] {
  const [dx, dy] = STEP[up];
  const out: Part[] = [];
  for (let i = 0; i < n; i++) {
    const s = i / n; // Anfang der Stufe entlang der Steigung (0 … 1)
    const z = h + i * rise;
    const [px, py, w, d] =
      dx > 0 ? [x + s, y, 1 - s, 1] : dx < 0 ? [x, y, 1 - s, 1] : dy > 0 ? [x, y + s, 1, 1 - s] : [x, y, 1, 1 - s];
    out.push([px, py, z, w, d, rise, C.root, C.rootLight]);
    const [ex, ey, ew, ed] =
      dx > 0
        ? [x + s, y, 0.05, 1]
        : dx < 0
          ? [x + 1 - s - 0.05, y, 0.05, 1]
          : dy > 0
            ? [x, y + s, 1, 0.05]
            : [x, y + 1 - s - 0.05, 1, 0.05];
    out.push([ex, ey, z + rise - 0.02, ew, ed, 0.03, C.rootDark]);
  }
  return out;
}

/**
 * Die Wurzeltreppe hinab ans Höhlenbett (die Tür drinnen, `T`): drei flache Sprossen aus Wurzelholz quer im Boden (wie
 * die Stufenkanten einer Treppe der Pyramide), links und rechts eine dicke Wurzel als Geländer
 */
function doorParts(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, GARTEN_DOOR.ch);
  const [dx] = STEP[upOf(world)];
  const out: Part[] = [];
  for (const [x, y] of cells) {
    const h = grid.cell(x, y).h;
    for (const q of [0.12, 0.45, 0.78])
      out.push(
        dx
          ? [x + q, y + 0.04, h, 0.14, 0.92, 0.05, C.root, C.rootLight]
          : [x + 0.04, y + q, h, 0.92, 0.14, 0.05, C.root, C.rootLight],
      );
  }
  if (cells.length) {
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
    const h = grid.cell(cells[0]![0], cells[0]![1]).h;
    for (const s of [0, 1]) {
      const part: Part = dx
        ? [x0, s ? y1 - 0.16 : y0, h, x1 - x0, 0.16, 0.4, C.rootDark, C.root]
        : [s ? x1 - 0.16 : x0, y0, h, 0.16, y1 - y0, 0.4, C.rootDark, C.root];
      out.push(part);
    }
  }
  return out;
}

/**
 * Die Wurzeltreppe hinauf, solange ihre Zone noch nicht gebaut ist (bis Schritt c): dicke Wurzeln steigen in Stufen
 * zur Wand hinauf, davor hängt ein Vorhang aus feinen Würzelchen mit Moos; fest, man stößt sanft dagegen
 */
function closedParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const up = upOf(world);
  const [dx, dy] = STEP[up];
  for (const ch of closedStairs(GARTEN_BUILT))
    for (const [x, y] of cellsOn(world, ch)) {
      const h = grid.cell(x, y).h;
      out.push(...rootSteps(x, y, h, up, 4, 0.3));
      // der Vorhang: senkrechte Würzelchen vorn am Feld, verschieden lang, manche mit Moos
      for (let i = 0; i < 5; i++) {
        const q = 0.1 + i * 0.2;
        const long = 0.9 + cellHash(x, y, 20 + i) * 0.6;
        const [px, py] = dx ? [dx > 0 ? x : x + 0.94, y + q - 0.03] : [x + q - 0.03, dy > 0 ? y : y + 0.94];
        out.push([px, py, h + 2 - long, 0.06, 0.06, long, i % 2 ? C.rootLight : C.root]);
        if (i % 2 === 0) out.push([px - 0.03, py - 0.03, h + 2 - long - 0.08, 0.12, 0.12, 0.1, C.moss, C.mossLight]);
      }
    }
  return out;
}

/** Die Tropfquelle (A) am Ende ihres Nebenraums: ein heller Stein mit flachem Becken, Wasser darin, am Rand zwei Kristalle */
function springParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'Q')) {
    const h = grid.cell(x, y).h;
    out.push(
      [x + 0.12, y + 0.12, h, 0.76, 0.76, 0.16, C.stone, C.stoneTop],
      [x + 0.2, y + 0.2, h + 0.16, 0.6, 0.6, 0.02, C.water, C.waterTop],
      // zwei kleine Kristalle am Rand des Beckens, an denen das Wasser herabläuft
      [x + 0.16, y + 0.14, h + 0.16, 0.14, 0.14, 0.28, C.crystal, C.crystalLight],
      [x + 0.32, y + 0.12, h + 0.16, 0.1, 0.1, 0.18, C.crystal, C.crystalLight],
    );
  }
  return out;
}

/** Kleine Dinge an den Wänden: Moosbüschel und Leuchtpilze, fest je Feld, nie an Tür, Treppen und Quelle */
export const GARTEN_CLUTTER = { share: 0.12, gap: 3 } as const;

/** Moosbüschel und kleine Leuchtpilze dicht an geraden Wänden (Anteil `share`, mindestens `gap` Felder auseinander) */
export function gartenClutter(world: World, grid: LookGrid): Part[] {
  const keep = [...cellsOn(world, 'T'), ...cellsOn(world, 'Q'), ...cellsOn(world, 'U')];
  const way = world.insides?.get('garten');
  const busy = [...keep, ...(way?.landing ?? [])];
  const spots: { x: number; y: number; to: Dir }[] = [];
  for (const [x, y] of grid.floors) {
    const c = grid.cell(x, y);
    const w = world.cell(x, y);
    if (c.ramp || w.solid || cellHash(x, y, 31) >= GARTEN_CLUTTER.share) continue;
    if (busy.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) <= 1)) continue;
    const walls = CLOCK.filter((d) => grid.cell(x + STEP[d][0], y + STEP[d][1]).wall);
    if (walls.length !== 1) continue;
    if (spots.some((s) => Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) < GARTEN_CLUTTER.gap)) continue;
    spots.push({ x, y, to: walls[0]! });
  }
  return spots.flatMap(({ x, y, to }): Part[] => {
    const h = grid.cell(x, y).h;
    const [dx, dy] = STEP[to];
    // dicht an der Wand, außerhalb der Figur (wie die Dinge der Pyramide: 0,4 vor der Mitte)
    const mx = x + 0.5 + dx * 0.4;
    const my = y + 0.5 + dy * 0.4;
    if (cellHash(x, y, 37) < 0.5)
      return [
        [mx - 0.08, my - 0.08, h, 0.16, 0.16, 0.06, C.moss, C.mossLight],
        [mx - 0.05, my - 0.05, h + 0.06, 0.1, 0.1, 0.05, C.mossLight, C.mossLight],
      ];
    return [
      [mx - 0.02, my - 0.02, h, 0.04, 0.04, 0.12, C.stem, C.stem],
      [mx - 0.07, my - 0.07, h + 0.12, 0.14, 0.14, 0.05, C.shroom, C.shroom],
    ];
  });
}

/** Alle Dinge des gebauten Gartens */
export const gartenThings = (world: World, grid: LookGrid): Part[] => [
  ...doorParts(world, grid),
  ...closedParts(world, grid),
  ...springParts(world, grid),
  ...gartenClutter(world, grid),
];

/** Aussehen des Gartens drinnen für die neutrale Szene */
export const GARTEN_LOOK: InsideLook3D = {
  realm: 'garten',
  colors: C,
  skins: { wall: 'rinde', floor: 'fell' },
  floorTones: GARTEN_NOTES.halle.floor,
  bottom: 0.6,
  dark: C.dark,
  stair: C.stair,
  // kühles, helles Licht von oben (der Lichtschacht ist nah), unten Nachtlila; Leuchtkristalle statt Laternen
  light: { sky: '#e4e0ff', ground: '#2e2848', hemi: 0.55, bright: 1.25, near: 2.4, lantern: 1.4 },
  lanternGap: 6,
  wallReach: 2,
  things: gartenThings,
  notes: gartenNotes,
  top: GARTEN_TOP,
};

/** Für Tests: die Felder eines Zeichens im gebauten Wurzeltunnel auf der Karte */
export const gartenCells = cellsOn;
/** Für Tests: der Raum je Feld */
export const gartenOrtAt = (world: World, grid: LookGrid, p: readonly [number, number]) =>
  gartenOrte(world, grid).get(`${p[0]},${p[1]}`);
