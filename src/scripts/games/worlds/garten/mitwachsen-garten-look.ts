// Garten oben von innen – Aussehen (#255 X1, Schritt b „Tür und Zone 1“): Farben, Muster, Licht und Dinge für die
// neutrale Szene drinnen (mitwachsen-inside-3d.ts über der Schulter und von oben, mitwachsen-inside-2d.ts ohne 3D), wie
// das Aussehen der Pyramide. Hub-Seite „Der Garten oben“: die hellste Stelle der dunkelsten Welt, Mint-Moos, Sonnengelb,
// ein runder Fleck Himmelblau, am Rand ein Kranz aus lila Kristall, damit es nach Grotte aussieht und nicht nach
// Lichtung oder Wald; Sonnengelb und Lichtfleck nie wie Aktionsgold.
// Zone 1, der Wurzeltunnel, ist noch fast so dunkel wie die Grotte; mit jeder Zone wird es heller (seit Schritt c
// `GARTEN_LIFT`: das Dunkel von oben dünner, das Grundlicht in 3D heller, gleitend über etwa 1 bis 1,5 s):
// Wände aus lila-grauem Grottenfels, überwachsen von Wurzeln (Muster `rinde`), am Fuß ein Band aus Wurzeln mit
// Leuchtmoos-Punkten (das Band ohne Fries), Boden aus Erde mit Moos (Muster `fell`, Töne je Feld). Statt Laternen hängen
// kleine Leuchtkristalle an den Wänden (dieselben neutralen Lichtinseln). Eine eigene Note je Raum: die Halle an der
// Wurzeltreppe erdig mit Moos, der Tunnel bergauf wurzelig, im Kristallgang lila Kristalladern im Band und Kristall im
// Boden. Dinge: die Wurzeltreppe hinab ans Höhlenbett (die Tür drinnen, Stufen aus Wurzelholz), die Wurzeltreppe hinauf
// (bis Schritt c zu: Wurzelwerk mit einem Vorhang aus Würzelchen), die Tropfquelle am Ende ihres Nebenraums (heller
// Stein, Becken, zwei kleine Kristalle), dazu Moosbüschel und kleine Leuchtpilze an den Wänden. Kein Gold, kein Rot.
// Seit Schritt c (#255 X1c) Zone 2, die Moosstufen (Mint-Moos am Boden, ein Band aus Moos, niedrige Mauern aus Stein
// mit Moos an den Kanten der Stufen, Erdhügel, auf denen die Knospis schlafen, die Pilzecke mit großen Leuchtpilzen),
// und Zone 3, das Kristall-Glashaus (heller Boden aus Kristall mit Rauten im Saal, klare Kristalle an den Wänden, drei
// Lichtfänger aus klarem Kristall auf hellem Sockel, der Tropfi-Teich mit Seerosenblättern). Die Wurzeltreppen zwischen
// den Zonen haben Sprossen aus Wurzelholz wie die Treppe an der Tür.
// Seit Schritt d (#255 X1d) Zone 4, der Garten im Lichtschacht: ganz hell (`GARTEN_LIFT` 1), Boden aus hellem Mint-Moos
// mit kleinen Blumen in den Farben der Knospis, am Rand ein Kranz aus lila Kristall (Hub-Seite: „damit es nach Grotte
// aussieht und nicht nach Lichtung oder Wald“), rechts in der Nische Toks Korb-Aufzug (ein Korb aus Weide an zwei
// Seilen unter einem Querholz aus Wurzel). Die Sonnenblume, die Lichtfänger, die sich drehen, und das Licht unter dem
// Schacht sind Körper (mitwachsen-garten-geschichte-look.ts), weil sie sich mit der Geschichte ändern; hier stehen nur
// ihre festen Sockel.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Garten oben: Tür und Zone 1 (#255 X1b)“, „Garten oben: Zonen
// 2 und 3 (#255 X1c)“ und „Garten oben: Zone 4 und die Geschichte (#255 X1d)“)

import type { Dir, Part } from '../../../../lib/games/front';
import {
  STEP,
  cellHash,
  dirOf,
  insideGrid,
  wallSpots,
  type InsideDark,
  type InsideLook3D,
  type InsideNote,
  type LookGrid,
  type NoteAt,
  type WallSpot,
} from '../../mitwachsen-inside-look';
import { planCells, placeMap } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GARTEN_DOOR, GARTEN_PLACE } from './mitwachsen-garten';
import { GARTEN_BUILT, builtStairs, closedStairs } from './mitwachsen-garten-bau';
import { blumenParts, korbParts, kranzCrystal, kranzSpots } from './mitwachsen-garten-oben-look';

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
  /** Zone 2: Stein der niedrigen Mauern, Erde der Hügel, großer Leuchtpilz der Pilzecke */
  ledge: '#8a809e',
  ledgeTop: '#9e95b2',
  earth: '#6e5a48',
  earthTop: '#7c6a52',
  glowCap: '#8fdcff',
  glowCapTop: '#c8f0ff',
  /** Zone 3: klarer Kristall (Lichtfänger, Wände des Saals), heller Sockel, Seerosenblatt */
  clear: '#b9dcff',
  clearTop: '#eef8ff',
  plinth: '#c9c3dc',
  plinthTop: '#e4e0f0',
  pad: '#7fbf6a',
  padTop: '#9ad486',
  /** das Dunkel von oben: Nachtlila wie die Grotte (`GROTTE_COLORS.dark`), nie Schwarz */
  shade: '#534b7e',
} as const;
const C = GARTEN_COLORS;

/**
 * Das Dunkel des Wurzeltunnels von oben (mit dem gemeinsamen Dunkel aus der Höhle, mitwachsen-dark.ts): Nachtlila wie
 * die Grotte, etwas dünner als in der Pyramide (Stärke 0,74 statt 0,82): Hier beginnt der Weg ins Helle. Mit „Dunkle
 * Orte hell“ 0,3 wie überall; Lichtkreis um die Figur 3,4 Felder, an jedem Leuchtkristall 2,2, an der Wurzeltreppe hinab
 * 3,4 (dort fällt das Licht des Lichtschachts am Höhlenbett herein), darüber ein kühler, heller Schein. Die Tropfis
 * glimmen leise. Mit jeder weiteren Zone wird es dünner (seit Schritt c `GARTEN_LIFT`: auf den Moosstufen 0,31, im
 * Glashaus 0,22); damit das sanft geschieht, gleitet es in 2 s über den ganzen Weg vom Dunkel zu „hell“ (von Zone zu
 * Zone 0,8 bis 1,5 s, Hub-Seite: „über 1 bis 2 Sekunden, damit nichts blendet“)
 */
export const GARTEN_TOP: InsideDark = {
  color: C.shade,
  mask: 0.74,
  bright: 0.3,
  hole: 3.4,
  lantern: 2.2,
  door: 3.4,
  most: 32,
  fade: 2000,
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
  /**
   * Zone 2: die drei Moosstufen in Mint-Moos, die Kanten der Stufen in Erde mit Moos statt Nachtlila (seit #255 X1e:
   * über der Schulter lag sonst ein dunkles Band quer durchs Bild), die Pilzecke kühl und blau
   */
  moos: { band: '#6f9a5c', floor: ['#8cb872', '#93be7a', '#86b06e'], side: '#7c8a62' },
  pilzecke: { band: '#4f6a8a', floor: ['#5e6a80', '#64708a', '#5a667c'] },
  /** Zone 3: der Aufgang lila, der Saal aus hellem Kristall mit Rauten, am Teich kühl */
  aufgang: { band: '#9a7ad8', floor: ['#8a86a6', '#908caa', '#86829f'] },
  saal: { band: '#cbacff', floor: ['#bcb4d8', '#c4bddf', '#b6aed2'], mosaic: '#e6dcff' },
  teich: { band: '#5b7d8a', floor: ['#6e8e8a', '#749490', '#6a8a86'] },
  /** Zone 4: der Garten im Lichtschacht, helles Mint-Moos, ein Band aus Moos mit lila Kristall */
  garten: { band: '#7fb06a', floor: ['#a6d68c', '#addc92', '#9fce86'] },
} as const satisfies Record<string, InsideNote>;
export type GartenOrt = keyof typeof GARTEN_NOTES;

/**
 * Welcher Raum ist ein Feld im Plan einer Zone (Spalte, Zeile wie im Text)? Wurzeltunnel (Vorgabe), nach den Zeilen des
 * Plans: oben der Kristallgang (bis Zeile 8, Höhe 3), darunter der Tunnel bergauf (Zeilen 9 bis 16 rechts), links unten
 * die Tropfquelle (Spalten bis 7, Zeilen 13 bis 17), sonst die Halle. Moosstufen: rechts unten hinter dem kurzen Gang die
 * Pilzecke (ab Spalte 37, Zeilen 21 bis 24), sonst Moos. Glashaus: oben der Saal (bis Zeile 11), links unten der Teich
 * (bis Spalte 13, ab Zeile 15), sonst der Aufgang. Seit Schritt d der Garten im Lichtschacht: ein Raum
 */
export function ortOf(c: number, r: number, floor = 'wurzeltunnel'): GartenOrt {
  if (floor === 'garten') return 'garten';
  if (floor === 'moosstufen') return c >= 37 && r >= 21 && r <= 24 ? 'pilzecke' : 'moos';
  if (floor === 'glashaus') return r <= 11 ? 'saal' : c <= 13 && r >= 15 ? 'teich' : 'aufgang';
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
          if (!grid.cell(x, y).wall) out.set(`${x},${y}`, ortOf(c, r, f.id));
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

/**
 * #255 X1c: Zone je Raum und wie hell es dort schon ist (`InsideLook3D.lift`, 0 … 1): Der Wurzeltunnel bleibt so dunkel
 * wie in Schritt b, auf den Moosstufen ist es gut auf halbem Weg zu ganz hell (seit #255 X1e 0,58 statt 0,45: über der
 * Schulter lag dort ein grauer Dunst), im Glashaus gut zwei Drittel des Wegs
 * (Hub-Seite: „mit jeder Zone wird die Dunkelheit der Grotte dünner“); der Garten im Lichtschacht (Schritt d) ist ganz
 * hell, oben offen
 */
export const GARTEN_LIFT = { wurzeltunnel: 0, moosstufen: 0.58, glashaus: 0.7, garten: 1 } as const;
const ZONE_OF: Readonly<Record<GartenOrt, keyof typeof GARTEN_LIFT>> = {
  halle: 'wurzeltunnel',
  tunnel: 'wurzeltunnel',
  kristall: 'wurzeltunnel',
  quelle: 'wurzeltunnel',
  moos: 'moosstufen',
  pilzecke: 'moosstufen',
  aufgang: 'glashaus',
  saal: 'glashaus',
  teich: 'glashaus',
  garten: 'garten',
};

/** Wie hell es an einem Feld des Gartens schon ist (außerhalb der gebauten Zonen 0) */
export function gartenLift(world: World, x: number, y: number): number {
  const way = world.insides?.get('garten');
  if (!way) return 0;
  const o = gartenOrte(world, insideGrid(world, way)).get(`${x},${y}`);
  return o ? GARTEN_LIFT[ZONE_OF[o]] : 0;
}

/** Felder eines Zeichens in den gebauten Zonen auf der Karte (mit `floor` nur in dieser Zone) */
function cellsOn(world: World, ch: string, floor?: string): (readonly [number, number])[] {
  const at = placeMap(world, 'garten', GARTEN_PLACE);
  if (!at) return [];
  return GARTEN_BUILT.filter((f) => !floor || f.id === floor).flatMap((f) =>
    planCells(GARTEN_PLACE, f.id, ch).map(([c, r]) => at(f.id, c, r)),
  );
}

/** Richtung auf der Karte, in der im Plan „nach oben“ (Zeile kleiner, nach Norden) liegt */
function upOf(world: World): Dir {
  const at = placeMap(world, 'garten', GARTEN_PLACE);
  if (!at) return 'n';
  return dirOf(at(GARTEN_DOOR.floor, 0, 1), at(GARTEN_DOOR.floor, 0, 0)) ?? 'n';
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
 * Eine offene Wurzeltreppe (die Tür drinnen `T` hinab ans Höhlenbett, seit Schritt c auch `U` und `V` zwischen den
 * Zonen): drei flache Sprossen aus Wurzelholz quer im Boden (wie die Stufenkanten einer Treppe der Pyramide), links und
 * rechts eine dicke Wurzel als Geländer
 */
function rungParts(world: World, grid: LookGrid, cells: readonly (readonly [number, number])[]): Part[] {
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

/** Die Tür drinnen und jede offene Wurzeltreppe, je in ihrer Zone (beide Enden), mit Sprossen und Geländer */
function doorParts(world: World, grid: LookGrid): Part[] {
  const out = rungParts(world, grid, cellsOn(world, GARTEN_DOOR.ch, GARTEN_DOOR.floor));
  for (const st of builtStairs(GARTEN_BUILT))
    for (const floor of st.floors) out.push(...rungParts(world, grid, cellsOn(world, st.ch, floor)));
  return out;
}

/**
 * Die Wurzeltreppe hinauf, solange ihre Zone noch nicht gebaut ist (seit Schritt c nur noch die in den Garten, `W`): dicke Wurzeln steigen in Stufen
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

/** Höhe der Erdhügel, auf denen die Knospis schlafen (Felder über dem Boden); die Knospi sitzt obenauf */
export const HILL = 0.24;
/** Höhe der niedrigen Mauer an den Kanten der Moosstufen über der oberen Stufe: so niedrig, dass man über sie sieht */
export const LEDGE = 0.4;

/** Richtung quer zum Plan (in der Zeile, „rechts“): an den niedrigen Mauern entlang */
const acrossOf = (up: Dir): Dir => ({ n: 'e', e: 's', s: 'w', w: 'n' })[up] as Dir;

/**
 * Die niedrige Mauer an den Kanten der Moosstufen (`m`): ein schmaler Streifen Stein auf der Kante der oberen Stufe, quer
 * über das ganze Feld, mit Moos obenauf und hier und da einem Moospolster; fest, aber niedrig (`LEDGE`)
 */
function ledgeParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  const [ax] = STEP[acrossOf(upOf(world))];
  for (const [x, y] of cellsOn(world, 'm')) {
    const h = grid.cell(x, y).h;
    out.push(
      ax
        ? [x, y + 0.22, h, 1, 0.56, LEDGE, C.ledge, C.ledgeTop]
        : [x + 0.22, y, h, 0.56, 1, LEDGE, C.ledge, C.ledgeTop],
      ax
        ? [x, y + 0.26, h + LEDGE, 1, 0.48, 0.04, C.moss, C.mossLight]
        : [x + 0.26, y, h + LEDGE, 0.48, 1, 0.04, C.moss, C.mossLight],
    );
    if (cellHash(x, y, 41) < 0.35) out.push([x + 0.3, y + 0.3, h + LEDGE + 0.04, 0.4, 0.4, 0.08, C.mossLight, C.mint]);
  }
  return out;
}

/** Die Erdhügel der Moosstufen (`h`): ein runder Hügel aus Erde in zwei Lagen, oben Moos; darauf schläft eine Knospi */
function hillParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'h')) {
    const h = grid.cell(x, y).h;
    out.push(
      [x + 0.08, y + 0.08, h, 0.84, 0.84, 0.12, C.earth, C.earthTop],
      [x + 0.18, y + 0.18, h + 0.12, 0.64, 0.64, 0.08, C.earth, C.earthTop],
      [x + 0.28, y + 0.28, h + 0.2, 0.44, 0.44, HILL - 0.2, C.moss, C.mossLight],
    );
  }
  return out;
}

/**
 * Die Pilzecke (B) am Ende ihres Nebenraums (`P`): drei große Leuchtpilze in Hellblau an den Wänden um das Feld, ein
 * großer und zwei kleinere, dazu Moos am Fuß. Das Feld selbst bleibt frei (man kann hineinlaufen)
 */
function pilzParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'P')) {
    const h = grid.cell(x, y).h;
    const big: [number, number, number][] = [
      [0.06, 0.06, 0.7],
      [0.7, 0.08, 0.5],
      [0.1, 0.72, 0.42],
    ];
    for (const [px, py, tall] of big) {
      const cap = 0.18 + tall * 0.2;
      out.push(
        [x + px + cap / 2 - 0.04, y + py + cap / 2 - 0.04, h, 0.08, 0.08, tall, C.stem, C.stem],
        [x + px, y + py, h + tall, cap, cap, 0.08, C.glowCap, C.glowCapTop],
        [x + px + 0.04, y + py + 0.04, h + tall + 0.08, cap - 0.08, cap - 0.08, 0.04, C.glowCapTop, C.glowCapTop],
      );
    }
    out.push([x + 0.62, y + 0.66, h, 0.24, 0.24, 0.05, C.moss, C.mossLight]);
  }
  return out;
}

/** Höhe des hellen Sockels unter einem Lichtfänger; der Kristall darauf ist ein Körper (er dreht sich, Schritt d) */
export const PLINTH = 0.18;

/**
 * Die Sockel der Lichtfänger im Saal des Glashauses (`L`): hell, flach. Der hohe, klare Kristall darauf (mit lila Kern
 * und zwei kleinen daneben) ist seit Schritt d ein Körper, weil er sich mit der Geschichte ein Viertel dreht
 * (`lichtBodies` in mitwachsen-garten-geschichte-look.ts). Klar, Hellblau und Lila, nie Gold
 */
function catcherParts(world: World, grid: LookGrid): Part[] {
  return cellsOn(world, 'L').map(([x, y]): Part => {
    const h = grid.cell(x, y).h;
    return [x + 0.14, y + 0.14, h, 0.72, 0.72, PLINTH, C.plinth, C.plinthTop];
  });
}

/**
 * Der Tropfi-Teich im Glashaus (`~`): Wasser bis an den Rand, etwas tiefer als der Boden, darauf hier und da ein
 * Seerosenblatt (fest je Feld); auf den Blättern hüpfen die Tropfis
 */
function pondParts(world: World, grid: LookGrid): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, '~')) {
    const h = grid.cell(x, y).h;
    out.push([x, y, h - 0.06, 1, 1, 0.08, C.water, C.waterTop]);
    if (cellHash(x, y, 43) < 0.6) {
      const ox = 0.16 + cellHash(x, y, 44) * 0.3;
      const oy = 0.16 + cellHash(x, y, 45) * 0.3;
      out.push([x + ox, y + oy, h + 0.02, 0.38, 0.38, 0.02, C.pad, C.padTop]);
    }
  }
  return out;
}

/** Kleine Dinge an den Wänden: Moosbüschel und Leuchtpilze, fest je Feld, nie an Tür, Treppen und Quelle */
export const GARTEN_CLUTTER = { share: 0.12, gap: 3 } as const;

/** Felder, an die nichts an die Wand kommt: Tür, Treppen, Funde der Nebenräume, Korb-Aufzug, Ankunft */
function keptCells(world: World): (readonly [number, number])[] {
  const way = world.insides?.get('garten');
  return [...['T', 'U', 'V', 'W', 'Q', 'P', 'C', 'K'].flatMap((ch) => cellsOn(world, ch)), ...(way?.landing ?? [])];
}

/**
 * Wo Moosbüschel und Leuchtpilze stehen: an geraden Wänden (neutral, `wallSpots`), nie an Tür, Treppen, Funden und
 * Ankunft; im Saal des Glashauses stehen dort klare Kristalle
 */
export function gartenClutterSpots(world: World, grid: LookGrid): WallSpot[] {
  const keep = keptCells(world);
  return wallSpots(grid, world, { share: GARTEN_CLUTTER.share, salt: 31, gap: GARTEN_CLUTTER.gap, keep, near: 1 });
}

/** Die klaren Kristalle an den Wänden des Saals: dichter als das Moos (Anteil `share`, `gap` Felder auseinander) */
export const SAAL_CRYSTALS = { share: 0.3, gap: 2 } as const;

/** Wo im Saal klare Kristalle an der Wand stehen (zusätzlich zu den Plätzen von `gartenClutterSpots`) */
export function saalCrystalSpots(world: World, grid: LookGrid): WallSpot[] {
  const orte = gartenOrte(world, grid);
  const taken = new Set(gartenClutterSpots(world, grid).map((p) => `${p.x},${p.y}`));
  return wallSpots(grid, world, {
    share: SAAL_CRYSTALS.share,
    salt: 47,
    gap: SAAL_CRYSTALS.gap,
    keep: keptCells(world),
    near: 1,
    skip: (x, y) => orte.get(`${x},${y}`) !== 'saal' || taken.has(`${x},${y}`),
  });
}

/** Ein klarer Kristall dicht an der Wand (Mitte `mx`, `my`): hoch, mit einem kleinen daneben, fest je Feld */
function clearCrystal(x: number, y: number, h: number, mx: number, my: number): Part[] {
  const tall = 0.6 + cellHash(x, y, 49) * 0.6;
  return [
    [mx - 0.1, my - 0.1, h, 0.2, 0.2, tall, C.clear, C.clearTop],
    [mx - 0.05, my - 0.05, h + tall, 0.1, 0.1, 0.1, C.clearTop, C.clearTop],
    [mx + 0.06, my - 0.16, h, 0.12, 0.12, tall * 0.5, C.crystalLight, C.clearTop],
  ];
}

/**
 * Moosbüschel und kleine Leuchtpilze dicht an geraden Wänden (Anteil `share`, mindestens `gap` Felder auseinander), im
 * Saal klare Kristalle (dort auch an den Plätzen aus `saalCrystalSpots`)
 */
export function gartenClutter(world: World, grid: LookGrid): Part[] {
  const orte = gartenOrte(world, grid);
  const taken = gartenClutterSpots(world, grid);
  const kranz = kranzSpots(world, grid, keptCells(world), new Set(taken.map((p) => `${p.x},${p.y}`)));
  const spots = [...taken, ...saalCrystalSpots(world, grid), ...kranz];
  return spots.flatMap(({ x, y, to }): Part[] => {
    const h = grid.cell(x, y).h;
    const [dx, dy] = STEP[to];
    // dicht an der Wand, außerhalb der Figur (wie die Dinge der Pyramide: 0,4 vor der Mitte)
    const mx = x + 0.5 + dx * 0.4;
    const my = y + 0.5 + dy * 0.4;
    if (orte.get(`${x},${y}`) === 'saal') return clearCrystal(x, y, h, mx, my);
    if (orte.get(`${x},${y}`) === 'garten') return kranzCrystal(x, y, h, mx, my);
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
  ...ledgeParts(world, grid),
  ...hillParts(world, grid),
  ...pilzParts(world, grid),
  ...catcherParts(world, grid),
  ...pondParts(world, grid),
  ...korbParts(world, grid),
  ...blumenParts(world, grid),
  ...gartenClutter(world, grid),
];

/** Der Himmel über dem Garten im Lichtschacht: helles Himmelblau, ein wenig Lila wie die Grotte (Hub-Seite) */
export const GARTEN_SKY = '#b8dcf2';

/** Aussehen des Gartens drinnen für die neutrale Szene */
export const GARTEN_LOOK: InsideLook3D = {
  realm: 'garten',
  colors: C,
  skins: { wall: 'rinde', floor: 'fell' },
  floorTones: GARTEN_NOTES.halle.floor,
  bottom: 0.6,
  dark: C.dark,
  stair: C.stair,
  // kühles, helles Licht von oben (der Lichtschacht ist nah), unten Nachtlila; Leuchtkristalle statt Laternen. Seit
  // #255 X1e wirft in den hellen Zonen das Moos Licht zurück (`bounce`, mit der Helligkeit): Knospis, Sonnenblume und
  // die Kanten der Stufen bleiben über der Schulter lesbar, statt im Nachtlila von unten dunkel zu werden
  light: { sky: '#e4e0ff', ground: '#2e2848', hemi: 0.55, bright: 1.25, near: 2.4, lantern: 1.4, bounce: '#a4c48e' },
  lanternGap: 6,
  wallReach: 2,
  things: gartenThings,
  notes: gartenNotes,
  top: GARTEN_TOP,
  lift: gartenLift,
  // seit Schritt d: oben offen (Hub-Seite: „ein runder Fleck Himmelblau“), mit jeder Zone kommt der Himmel näher
  open: GARTEN_SKY,
};

/** Für Tests: die Felder eines Zeichens in den gebauten Zonen auf der Karte (mit `floor` nur in dieser Zone) */
export const gartenCells = cellsOn;
/** Für Tests: der Raum je Feld */
export const gartenOrtAt = (world: World, grid: LookGrid, p: readonly [number, number]) =>
  gartenOrte(world, grid).get(`${p[0]},${p[1]}`);
