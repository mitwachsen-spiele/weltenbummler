// Wasserwelt hinter dem Muscheltor (Gegend 'wasser') – rein und deterministisch: Derselbe Seed ergibt dieselbe Welt.
// Grundriss (W1 des Plans docs/games/wasserwelt.md, #235): Vom Ende des Gangs führt ein Sandweg zwischen Riff-Felsen an
// den Strand. Gleich rechts der Mündung das Bett im Pfahlhaus (bis W4 Bett, Wiese und zwei Tröge), davor die Bucht, in
// die der lange Steg führt. Dahinter der See bis an die Klippe im Norden, in seiner Mitte die Insel mit dem Sockel des
// Leuchtturms; zu ihr führt vom Strand im Südwesten die Plankenbrücke, an ihrer Ostseite der Inselsteg, an ihrer
// Nordspitze der Tauchsteg; in der Nordostbucht der Steg unter dem Wasserfall. Rund um den See Strand (Sand nah am
// Wasser und im Süden) und Wiese. Stege und Brücke sind zwei Felder breit, begehbar auf der Höhe des Landes; das Wasser
// des Sees liegt eine Stufe tiefer und ist nie begehbar. Ringsum das Riff (`riff`, fest; bis W2 ein Platzhalter), auch
// in den hinteren Ecken, die abgeschnitten sind, damit kein Feld weiter als 80 Schritte vom Bett liegt. Hinter der
// Klippe liegt die freie Fläche für unter Wasser: Der Grundriss legt dort nichts hin (Test). Lage wie die Wüste: gerade
// hinter dem Gang oder daneben (`Gang.aside`). Der Grundriss hängt nicht vom Seed ab (`wasserPlan`). Alle Lagen [quer,
// nach Norden] relativ zur Mitte des Raums (`WASSER_ROOM`), wie in src/data/games/worlds/wasser/mitwachsen-wasser.ts.
// Muster: der Grundriss der Wüste (worlds/sand/mitwachsen-sand.ts, #217 Aufgabe 2). Teil des Welt-Pakets (index.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import { REGIONS, roomOf, type Point, type Room } from '../../../../data/games/mitwachsen';
import {
  WASSER,
  WASSER_ROOM,
  inWasserwelt,
  type Block,
  type Spot,
  type WasserPlace,
  type WasserSteg,
} from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Cell, Ground } from '../../mitwachsen-cell';
import { placeHome, type Homestead } from '../../mitwachsen-home';
import { stegOf, straightCentre } from '../../mitwachsen-behind';
import { reachOf, standable } from '../../mitwachsen-reach';
import type { Beyond, Gang, Kessel, KesselPlace } from '../../mitwachsen-pack-types';

const [CX, CY] = WASSER.centre;
const { rx, ry } = WASSER.shape;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const AROUND = [...NEIGHBOURS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const key = (x: number, y: number) => `${x},${y}`;

/**
 * Art eines Felds im Grundriss: Land (Strand oder Wiese, `ground`), Wasser (der See samt Bucht), Steg (`'steg'`, welcher
 * in `steg`), Brücke (Planken), Leuchtturm (Sockel, fest) oder Riff am Rand (fest)
 */
export type PlanKind = 'floor' | 'water' | 'steg' | 'bridge' | 'tower' | 'rim';
/**
 * Ein Feld des Grundrisses [quer, nach Norden]: Art, Höhe, Boden des Landes (Sand am Strand, Gras auf der Wiese); `place`
 * der Ort, in dem es liegt; `steg` welcher Steg; `keep`: bleibt frei (Zuhause, Klangstein)
 */
export type PlanCell = {
  u: number;
  v: number;
  kind: PlanKind;
  h: number;
  ground?: 'sand' | 'grass';
  place?: WasserPlace;
  steg?: WasserSteg;
  keep?: true;
};

/** Reihenfolge der Stege in `Cell.note` (0 lang, 1 Insel, 2 Bucht, 3 Tauchsteg) */
export const STEGS = Object.keys(WASSER.stegs) as WasserSteg[];

/**
 * Liegt [quer, nach Norden] in der Fläche der Wasserwelt (ohne Riff)? Ellipse, hinten die Ecken abgeschnitten
 * (`WASSER.corner`)
 */
export const inShape = (u: number, v: number) =>
  ((u - CX) / rx) ** 2 + ((v - CY) / ry) ** 2 < 1 && Math.abs(u - WASSER.corner.at) + v - CY <= WASSER.corner.k;

const inOval = ({ at, rx: a, ry: b }: { at: Spot; rx: number; ry: number }, u: number, v: number) =>
  ((u - at[0]) / a) ** 2 + ((v - at[1]) / b) ** 2 < 1;

/** Liegt [quer, nach Norden] auf der Insel? */
export const islandAt = (u: number, v: number) =>
  Math.hypot(u - WASSER.island.at[0], v - WASSER.island.at[1]) < WASSER.island.r;

/** Ist [quer, nach Norden] Wasser des Sees (See oder Bucht, nicht die Insel)? */
export const lakeAt = (u: number, v: number) =>
  (inOval(WASSER.lake, u, v) || inOval(WASSER.bay, u, v)) && !islandAt(u, v);

/** Ort an [quer, nach Norden] (der erste, in dessen Kreis es liegt) */
export function placeAt(u: number, v: number): WasserPlace | undefined {
  return (Object.entries(WASSER.places) as [WasserPlace, { at: Spot; r: number }][]).find(
    ([, p]) => Math.hypot(u - p.at[0], v - p.at[1]) < p.r,
  )?.[0];
}

/** Liegt Wasser höchstens `n` Felder weit (auch schräg)? Dort ist Strand */
function nearWater(u: number, v: number, n: number): boolean {
  for (let dv = -n; dv <= n; dv++) for (let du = -n; du <= n; du++) if (lakeAt(u + du, v + dv)) return true;
  return false;
}

/** Feld des Grundrisses vor Stegen, Brücke und Leuchtturm: Riff, Wasser oder Land (Strand oder Wiese) */
function baseCell(u: number, v: number): PlanCell {
  const { floor, island } = WASSER;
  if (!inShape(u, v)) return { u, v, kind: 'rim', h: floor };
  const place = placeAt(u, v);
  const at = { u, v, ...(place && { place }) };
  if (lakeAt(u, v)) return { ...at, kind: 'water', h: 0 };
  const inner = islandAt(u, v) && Math.hypot(u - island.at[0], v - island.at[1]) < island.r - island.beach;
  const beach = !inner && (nearWater(u, v, 3) || v < WASSER.bed[1] + 10);
  return { ...at, kind: 'floor', h: floor, ground: beach ? 'sand' : 'grass' };
}

/** Felder des Rechtecks `b` */
const blockSpots = ({ x0, y0, x1, y1 }: Block): Spot[] =>
  Array.from({ length: (x1 - x0 + 1) * (y1 - y0 + 1) }, (_, i) => [
    x0 + (i % (x1 - x0 + 1)),
    y0 + Math.floor(i / (x1 - x0 + 1)),
  ]);

let plan: Map<string, PlanCell> | undefined;
/**
 * Der Grundriss der Wasserwelt [quer, nach Norden] als "u,v" (einmal gerechnet, hängt nicht vom Seed ab): Strand und
 * Wiese, See und Bucht, Insel mit dem Sockel des Leuchtturms, Plankenbrücke und Stege (nur über dem Wasser), Riff
 * ringsum. Das Zuhause und der Weg vom Gang kommen erst beim Bau dazu (ihr Platz bleibt hier frei: `keep`)
 */
export function wasserPlan(): ReadonlyMap<string, PlanCell> {
  if (plan) return plan;
  const out = new Map<string, PlanCell>();
  const { rim, centre, shape } = WASSER;
  const [u0, u1] = [centre[0] - shape.rx - rim.side, centre[0] + shape.rx + rim.side];
  const [v0, v1] = [centre[1] - shape.ry - rim.south, centre[1] + shape.ry + rim.north];
  for (let v = v0; v <= v1; v++)
    for (let u = u0; u <= u1; u++) if (inWasserwelt(u, v)) out.set(key(u, v), baseCell(u, v));
  /** Planken über dem Wasser: nur auf Feldern des Sees, die Ufer bleiben Land */
  const lay = (b: Block, kind: 'steg' | 'bridge', more: Partial<PlanCell> = {}) => {
    for (const [u, v] of blockSpots(b)) {
      const c = out.get(key(u, v));
      if (c?.kind === 'water') Object.assign(c, { kind, h: WASSER.floor }, more);
    }
  };
  lay(WASSER.bridge, 'bridge');
  for (const steg of STEGS) lay(WASSER.stegs[steg], 'steg', { steg });
  for (const [u, v] of blockSpots(WASSER.tower)) Object.assign(out.get(key(u, v))!, { kind: 'tower' }); // auf der Insel
  const keep = (p: Spot) => {
    const c = out.get(key(...p));
    if (c?.kind === 'floor') c.keep = true;
  };
  for (const c of out.values())
    if (Math.hypot(c.u - WASSER.bed[0], c.v - WASSER.bed[1]) <= WASSER.home) keep([c.u, c.v]);
  keep(WASSER.gateStone);
  // schmale Spitzen zwischen See und Riff werden Riff: keine Sackgasse, in der man umkehren muss
  for (let more = true; more;) {
    more = false;
    for (const c of out.values())
      if (
        c.kind === 'floor' &&
        !c.keep &&
        NEIGHBOURS.filter(([du, dv]) => walkable(out.get(key(c.u + du, c.v + dv)))).length < 2
      ) {
        Object.assign(c, { kind: 'rim' });
        more = true;
      }
  }
  plan = out;
  return out;
}

const WALK = new Set<PlanKind>(['floor', 'steg', 'bridge']);
/** Ist ein Feld des Grundrisses begehbar (Land, Stege, Brücke)? */
export const walkable = (c: PlanCell | undefined): c is PlanCell => !!c && WALK.has(c.kind);

/**
 * Lage der Wasserwelt: Mitte des Raums (t im Raster des Gangs), quer versetzt um `side` (sonst 0), Reihe der Ecke ihres
 * Wegs vom Gang (`turn`), wie weit der Grundriss im Raum nach Norden rückt (`lift`, `liftOf`) und die Abbildung [quer,
 * nach Norden] → Feld
 */
type Place = KesselPlace & {
  centre: number;
  side: number;
  turn: number;
  lift: number;
  at: (across: number, out: number) => Point;
};

/**
 * So viele Reihen rückt der Grundriss nach Norden, wenn die Gegend den Raum ohne freie Fläche hat (`WASSER.plain`, die
 * andere Variante aus W0, `Region.room` 41 × 47): Gezeichnet ist er für den Raum mit ihr (`WASSER_ROOM`); in beiden liegt
 * der Südrand gleich weit vom Rand des Raums, die Mündung `aside` Reihen dahinter (Test des Raums). So trägt jede Variante
 * dieselbe Welt, wenn der Vater nach der Grotten-Liste nur `Region.room` umstellt
 */
export const liftOf = (room: Pick<Room, 'ry'> | undefined = roomOf(REGIONS.find((r) => r.id === 'wasser'))) =>
  WASSER_ROOM.ry - (room?.ry ?? WASSER_ROOM.ry);

/**
 * Wo die Wasserwelt liegt: Bett und alle Felder samt Riff (ohne sie zu bauen); hängt nicht vom Seed ab. Gerade hinter
 * dem Gang oder, wenn der Kern sie gerückt hat (`Gang.aside`, wie die Wüste), neben ihm
 */
export function placeWasser(_seed: number, gang: Gang, beyond: Beyond): Place {
  const room = roomOf(REGIONS.find((r) => r.id === 'wasser')) ?? WASSER_ROOM;
  const { centre, side, turn } = gang.aside ?? { centre: straightCentre(gang, beyond, room), side: 0, turn: 0 };
  const lift = liftOf(room);
  const at = (u: number, v: number) => gang.at(side + u, centre + v + lift);
  const cells = [...wasserPlan().values()].map((c) => at(c.u, c.v));
  return { bed: at(...WASSER.bed), cells, centre, side, turn, lift, at };
}

const base = (h: number, ground: Ground = 'sand'): Cell => ({
  h,
  ground,
  deco: null,
  region: 'wasser',
  solid: false,
  biome: 'wasser',
});
/** Ein Feld des Riffs am Rand: fest, hier endet die Welt (bis W2 ein Platzhalter aus hellen Felsen) */
export const RIFF: Cell = { ...base(WASSER.floor, 'stone'), deco: 'riff', solid: true, region: 'border' };

/** Ein Feld der Wasserwelt aus dem Grundriss */
export function cellOf(c: PlanCell): Cell {
  switch (c.kind) {
    case 'rim':
      return RIFF;
    case 'water':
      return { ...base(0), ground: 'water' };
    case 'steg': // Planken über dem See, auf der Höhe des Landes (`note` welcher Steg)
      return { ...base(c.h), ground: 'path', deco: 'steg', note: STEGS.indexOf(c.steg!) };
    case 'bridge':
      return { ...base(c.h), ground: 'path', deco: 'planke' };
    case 'tower': // Fußfelder des Leuchtturms: nie begehbar; der Leuchtturm kommt mit W6
      return { ...base(c.h, 'stone'), deco: 'leuchtturm', solid: true };
    default:
      return base(c.h, c.ground);
  }
}

/**
 * Die Wasserwelt in die Karte bauen (`map`, dort liegt schon der Gang durch den Felsring): Grundriss, Sandweg vom Gang an
 * den Strand, Zuhause am Pfahlhaus (bis W4 nur Bett, Wiese und zwei Tröge). Liefert Bett, Felder (`realm`), Wohnplätze
 * und den Platz des Klangsteins des Tors; noch ohne Tiere (W5) und ohne Portal
 */
export function buildWasser(
  seed: number,
  gang: Gang,
  beyond: Beyond,
  passage: (x: number, y: number) => Cell,
  map: Map<string, Cell>,
): Kessel {
  const place = placeWasser(seed, gang, beyond);
  const { at, bed } = place;
  const realm = new Set<string>();
  const put = (p: Point, c: Cell) => {
    map.set(key(...p), c);
    realm.add(key(...p));
  };
  for (const c of wasserPlan().values()) put(at(c.u, c.v), cellOf(c));
  const onWay = arrival(gang, place, passage, map, put);
  // Gang ab seiner Mitte gehört zur Wasserwelt (dort wechselt die Tieranzeige), wie bei Wald und Wüste
  for (let t = gang.depth + 1 + Math.floor((gang.end - gang.depth) / 2); t <= gang.end; t++)
    for (let u = -gang.half - gang.wall; u <= gang.half + gang.wall; u++) realm.add(key(...gang.at(u, t)));
  const home = placeHome('wasser', bed);
  homeGround(home, map, onWay, put);
  const reach = reachOf(home.wake, map);
  // was man nicht erreicht, wird Riff: keine Ecke, die man sieht, aber nie betritt
  for (const k of realm) {
    const c = map.get(k)!;
    if (c.region === 'wasser' && standable(c) && !reach.has(k)) map.set(k, RIFF);
  }
  const spots = [...reach].flatMap((k) => {
    const c = map.get(k)!; // nur Felder der Karte sind erreichbar
    const [x, y] = k.split(',').map(Number) as [number, number];
    return c.region === 'wasser' && !c.garden && !c.deco && !onWay.has(k) ? [[x, y] as Point] : [];
  });
  return { bed, realm, spots, spawns: new Map(), stone: at(...WASSER.gateStone) };
}

/**
 * Sandweg vom Ende des Gangs an den Strand: Sand, daneben Riff; gehört zur Wasserwelt. Gerade oder, wenn sie neben dem
 * Gang liegt, mit einer Ecke (`stegOf`): Riff dann ringsum, auch schräg, wo kein Fels steht. Liefert seine Felder und die
 * des Gangs als "x,y" (dort wohnt kein Tier)
 */
function arrival(
  gang: Gang,
  place: Place,
  passage: (x: number, y: number) => Cell,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
): Set<string> {
  const mouth = place.centre + place.lift + CY - ry; // Reihe vor der ersten Reihe der Fläche: Bis hierher reicht der Weg
  const cells = stegOf(gang, place, mouth);
  const on = new Set(cells.map(([u, t]) => key(u, t)));
  for (const [u, t] of cells) {
    const p = gang.at(u, t);
    put(p, { ...passage(...p), ground: 'sand', deco: null, region: 'wasser', biome: 'wasser' });
  }
  // Riff ringsum, auch schräg; neben dem Ende des Gangs nur, wo der Felsring schon endet; die Wasserwelt bleibt
  const wall = (u: number, t: number) =>
    t > gang.end || (Math.abs(u) > gang.half + gang.wall && !map.has(key(...gang.at(u, t))));
  for (const [u, t] of cells)
    for (const [du, dt] of AROUND) {
      const [nu, nt] = [u + du, t + dt];
      const here = map.get(key(...gang.at(nu, nt)));
      const own = here?.region === 'wasser' && here.deco !== 'riff';
      if (!on.has(key(nu, nt)) && !own && wall(nu, nt)) put(gang.at(nu, nt), RIFF);
    }
  const out = new Set<string>();
  for (const [u, t] of cells) out.add(key(...gang.at(u, t)));
  for (let t = gang.depth; t <= gang.end; t++)
    for (let u = -gang.half; u <= gang.half; u++) out.add(key(...gang.at(u, t)));
  return out;
}

/**
 * Zuhause am Pfahlhaus, Platzhalter bis W4 (Pfahlhaus, Tröge aus Treibholz, Kokosnüsse und Seegras kommen dann): eine Wiese
 * aus Sand um das Bett, Futtertrog und Wassertrog aus Holz wie auf der Lichtung. Die Wiese liegt nur auf dem Land: Riff,
 * Wasser, Stege und der Sandweg vom Gang bleiben, wie sie sind
 */
function homeGround(
  h: Homestead,
  map: ReadonlyMap<string, Cell>,
  way: ReadonlySet<string>,
  put: (p: Point, c: Cell) => void,
) {
  const [bx, by] = h.bed;
  const meadow = (): Cell => ({ ...base(WASSER.floor), garden: true });
  for (let dy = -h.meadow; dy <= h.meadow; dy++)
    for (let dx = -h.meadow; dx <= h.meadow; dx++) {
      const k = key(bx + dx, by + dy);
      const c = map.get(k);
      if (
        Math.hypot(dx, dy) <= h.meadow + 0.5 &&
        c?.region === 'wasser' &&
        c.deco === null &&
        c.ground !== 'water' &&
        !way.has(k)
      )
        put([bx + dx, by + dy], meadow());
    }
  put(h.bed, { ...base(WASSER.floor), deco: 'bed', solid: true });
  put(h.food, { ...meadow(), deco: 'trough', solid: true });
  put(h.water, { ...meadow(), deco: 'watertrough', solid: true });
}
