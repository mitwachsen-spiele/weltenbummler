// Wasserwelt hinter dem Muscheltor (Gegend 'wasser') – rein und deterministisch: Derselbe Seed ergibt dieselbe Welt.
// Grundriss (W1 des Plans docs/games/wasserwelt.md, #235): Vom Ende des Gangs führt ein Sandweg zwischen Riff-Felsen an
// den Strand. Gleich rechts der Mündung das Bett im Pfahlhaus (seit W4 mit Trögen aus Treibholz), davor die Bucht, in
// die der lange Steg führt. Dahinter der See bis an die Klippe im Norden, in seiner Mitte die Insel mit dem Sockel des
// Leuchtturms; zu ihr führt vom Strand im Südwesten die Plankenbrücke, an ihrer Ostseite der Inselsteg, an ihrer
// Nordspitze der Tauchsteg; in der Nordostbucht der Steg unter dem Wasserfall. Rund um den See Strand (Sand nah am
// Wasser und im Süden) und Wiese. Stege und Brücke sind zwei Felder breit, begehbar auf der Höhe des Landes; das Wasser
// des Sees liegt eine Stufe tiefer und ist nie begehbar. Ringsum das Riff (`riff`, fest; seit W2 helle, runde Felsen mit
// Höhe im Bild in `note`, mitwachsen-wasser-riff.ts), auch
// in den hinteren Ecken, die abgeschnitten sind, damit kein Feld weiter als 80 Schritte vom Bett liegt. Hinter der
// Klippe liegt die freie Fläche für unter Wasser: Der Grundriss legt dort nichts hin (Test). Lage wie die Wüste: gerade
// hinter dem Gang oder daneben (`Gang.aside`). Seit W4 (Zuhause) das Pfahlhaus ums Bett, Tröge aus Treibholz, vier
// Kokospalmen am Strand und auf der Insel und Seegras im Wasser am Ufer der Bucht (`WASSER.shore`; Pflücken und Füttern in
// mitwachsen-chores.ts, Bild in mitwachsen-wasser-home-look.ts). Seit W7 die Muschelrutsche am Weststrand: Rutschfelsen,
// Treppe aus Felsstufen, Startplatz, Rinne als Spirale um den Felsen und das begehbare Planschbecken
// (mitwachsen-wasser-rutsche-place.ts). Seit W8 der Möwenfelsen im See östlich der Insel, um den das Glasbodenboot
// fährt (mitwachsen-wasser-boot-place.ts). Seit W6 die Gezeitenbecken und die Lagune im Schilf als flaches, begehbares
// Wasser und das Schilf um die Lagune (mitwachsen-wasser-orte-place.ts). Der Grundriss hängt nicht vom Seed ab (`wasserPlan`). Alle Lagen [quer,
// nach Norden] relativ zur Mitte des Raums (`WASSER_ROOM`), wie in src/data/games/worlds/wasser/mitwachsen-wasser.ts.
// Muster: der Grundriss der Wüste (worlds/sand/mitwachsen-sand.ts, #217 Aufgabe 2). Teil des Welt-Pakets (index.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import { REGIONS, roomOf, type Point, type Room } from '../../../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../../../lib/games/front';
import {
  ARCH,
  ARCH_EDGE,
  WASSER,
  RUN_X,
  WASSER_ROOM,
  inWasserwelt,
  type Block,
  type Spot,
  type WasserPlace,
  type WasserSteg,
} from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Cell, Ground } from '../../mitwachsen-cell';
import { placeHome, type Homestead } from '../../mitwachsen-home';
import { straightCentre } from '../../mitwachsen-behind';
import { arrivalOf } from '../../mitwachsen-arrival';
import { reachOf, standable } from '../../mitwachsen-reach';
import type { Beyond, Gang, Kessel, KesselPlace } from '../../mitwachsen-pack-types';
import { spawnsOf } from './mitwachsen-wasser-tiere';
import { riffHeights } from './mitwachsen-wasser-riff';
import { tauchstegDoors } from './mitwachsen-riff-tuer';
import { placeRutsche } from './mitwachsen-wasser-rutsche-place';
import { placeBoot } from './mitwachsen-wasser-boot-place';
import { placeOrte } from './mitwachsen-wasser-orte-place';

const [CX, CY] = WASSER.centre;
const { rx, ry } = WASSER.shape;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const key = (x: number, y: number) => `${x},${y}`;

/**
 * Art eines Felds im Grundriss: Land (Strand oder Wiese, `ground`), Wasser (der See samt Bucht), Steg (`'steg'`, welcher
 * in `steg`), Brücke (Planken), Leuchtturm (Sockel, fest), Riff am Rand (fest); seit W4 Kokospalme (fest); seit #336 R3a
 * der Steg des Tretboots (`'jetty'`, Planken wie die Brücke)
 */
export type PlanKind = 'floor' | 'water' | 'steg' | 'bridge' | 'jetty' | 'tower' | 'rim' | 'palm';
/**
 * Ein Feld des Grundrisses [quer, nach Norden]: Art, Höhe, Boden des Landes (Sand am Strand, Gras auf der Wiese); `place`
 * der Ort, in dem es liegt; `steg` welcher Steg; `keep`: bleibt frei (Zuhause, Klangstein); `grass`: Seegras im Wasser
 * (W4)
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
  grass?: true;
  arch?: true; // #336 R3a: Bogen der Brücke, eine Stufe höher, darunter Wasser (`WASSER.tretboot.arch`)
};

/** Reihenfolge der Stege in `Cell.note` (0 lang, 1 Insel, 2 Bucht, 3 Tauchsteg; dazu `RUN_X`, wenn man längs x läuft) */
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
  layPlanks(out);
  for (const [u, v] of blockSpots(WASSER.tower)) Object.assign(out.get(key(u, v))!, { kind: 'tower' }); // auf der Insel
  // Futter am Strand (W4): Kokospalmen nur auf dem Land, Seegras nur im Wasser am Ufer
  for (const p of WASSER.shore.palms) {
    const c = out.get(key(...p));
    if (c?.kind === 'floor') c.kind = 'palm';
  }
  for (const p of WASSER.shore.seegras) {
    const c = out.get(key(...p));
    if (c?.kind === 'water') c.grass = true;
  }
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

/** Planken über dem Wasser: nur auf Feldern des Sees, die Ufer bleiben Land */
function lay(out: Map<string, PlanCell>, b: Block, kind: 'steg' | 'bridge' | 'jetty', more: Partial<PlanCell> = {}) {
  for (const [u, v] of blockSpots(b)) {
    const c = out.get(key(u, v));
    if (c?.kind === 'water') Object.assign(c, { kind, h: WASSER.floor }, more);
  }
}

/** Brücke samt Bogen, Steg des Tretboots und die Stege in den Grundriss legen */
function layPlanks(out: Map<string, PlanCell>) {
  lay(out, WASSER.bridge, 'bridge');
  // der Bogen der Brücke (#336 R3a): eine Stufe höher, darunter fährt das Tretboot hindurch
  const { y0, y1 } = WASSER.tretboot.arch;
  for (const c of out.values())
    if (c.kind === 'bridge' && c.v >= y0 && c.v <= y1) Object.assign(c, { h: WASSER.floor + 1, arch: true });
  lay(out, WASSER.tretboot.steg, 'jetty'); // der Steg des Tretboots am Weststrand (#336 R3a)
  for (const steg of STEGS) lay(out, WASSER.stegs[steg], 'steg', { steg });
}

const WALK = new Set<PlanKind>(['floor', 'steg', 'bridge', 'jetty']);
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
/**
 * Ein Feld des Riffs am Rand: fest, hier endet die Welt. Seit W2 helle, runde Felsen (Höhe im Bild beim Bau in `note`,
 * mitwachsen-wasser-riff.ts; Bild in mitwachsen-wasser-riff-look.ts)
 */
export const RIFF: Cell = { ...base(WASSER.floor, 'stone'), deco: 'riff', solid: true, region: 'border' };

/** Ein Feld der Wasserwelt aus dem Grundriss */
export function cellOf(c: PlanCell): Cell {
  switch (c.kind) {
    case 'rim':
      return RIFF;
    case 'water': // Seegras im Wasser am Ufer (W4): Hineinlaufen pflückt es; gepflückt ist dort nur Wasser
      return { ...base(0), ground: 'water', ...(c.grass && { deco: 'seegras' as const }) };
    case 'palm': // Kokospalme (W4): Hineinlaufen pflückt Kokosnüsse (mitwachsen-chores.ts)
      return { ...base(c.h, c.ground), deco: 'kokospalme', solid: true };
    case 'steg': // Planken über dem See, auf der Höhe des Landes (`note` welcher Steg)
      return { ...base(c.h), ground: 'path', deco: 'steg', note: STEGS.indexOf(c.steg!) };
    case 'bridge': // im Bogen (#336 R3a) eine Stufe höher; die Säule zeichnen die Ansichten nicht (`swell` 0), darunter Wasser
      return {
        ...base(c.h),
        ground: 'path',
        deco: 'planke',
        ...(c.arch && { swell: 0, note: ARCH }),
      };
    case 'jetty': // der Steg des Tretboots (#336 R3a): Planken wie die Brücke
      return { ...base(c.h), ground: 'path', deco: 'planke' };
    case 'tower': // Fußfelder des Leuchtturms: nie begehbar; den Leuchtturm zeichnet sein Paket als Körper (W6)
      return { ...base(c.h, 'stone'), deco: 'leuchtturm', solid: true };
    default:
      return base(c.h, c.ground);
  }
}

/**
 * Planken (Stege und Brücke), auf denen man in der Karte längs x läuft, bekommen `RUN_X` in `note`: Ihre Bretter liegen
 * quer zur Laufrichtung. Die Laufrichtung ist die lange Seite ihres Rechtecks im Grundriss, in der Karte gedreht wie der
 * Gang der Welt (`at`)
 */
function runs(cell: Cell, c: PlanCell, at: Place['at']): Cell {
  const block =
    c.kind === 'steg'
      ? WASSER.stegs[c.steg!]
      : c.kind === 'bridge'
        ? WASSER.bridge
        : c.kind === 'jetty'
          ? WASSER.tretboot.steg
          : undefined;
  if (!block) return cell;
  const [o, run] = [at(0, 0), block.y1 - block.y0 > block.x1 - block.x0 ? at(0, 1) : at(1, 0)];
  const note = (cell.note ?? 0) | (run[0] === o[0] ? 0 : RUN_X) | archEdges(c, at);
  return note === (cell.note ?? 0) ? cell : { ...cell, note };
}

/**
 * Seiten eines Felds des Bogens, an denen die tiefere Brücke liegt (`ARCH_EDGE` in `note`, Richtung in der Karte, gedreht
 * wie der Gang der Welt); 0 sonst
 */
function archEdges(c: PlanCell, at: Place['at']): number {
  if (!c.arch) return 0;
  const [x, y] = at(c.u, c.v);
  let out = 0;
  for (const dv of [-1, 1]) {
    const v = c.v + dv;
    if (v >= WASSER.tretboot.arch.y0 && v <= WASSER.tretboot.arch.y1) continue; // dort geht der Bogen weiter
    const [nx, ny] = at(c.u, v);
    const d = (Object.keys(DIRS) as Dir[]).find((k) => DIRS[k][0] === nx - x && DIRS[k][1] === ny - y);
    if (d) out |= ARCH_EDGE[d];
  }
  return out;
}

/**
 * Die Wasserwelt in die Karte bauen (`map`, dort liegt schon der Gang durch den Felsring): Grundriss, Sandweg vom Gang an
 * den Strand, Zuhause im Pfahlhaus (W4). Liefert Bett, Felder (`realm`), Wohnplätze, Wohnorte der sechs Arten an Land
 * (W5, `spawnsOf`; Stege und Brücke sind keine Wohnplätze) und den Platz des Klangsteins des Tors; noch ohne Portal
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
  const plans = new Map<string, readonly [number, number]>(); // Lage im Grundriss je Feld der Karte (Höhe des Riffs)
  for (const c of wasserPlan().values()) {
    put(at(c.u, c.v), runs(cellOf(c), c, at));
    plans.set(key(...at(c.u, c.v)), [c.u, c.v]);
  }
  // Sandweg vom Ende des Gangs an den Strand, daneben Riff (`arrivalOf`, wie Wald und Wüste)
  const mouth = place.centre + place.lift + CY - ry; // Reihe vor der ersten Reihe der Fläche: Bis hierher reicht der Weg
  const onWay = arrivalOf(gang, place, mouth, passage, map, put, {
    region: 'wasser',
    way: { ground: 'sand' },
    wall: RIFF,
  });
  // Gang ab seiner Mitte gehört zur Wasserwelt (dort wechselt die Tieranzeige), wie bei Wald und Wüste
  for (let t = gang.depth + 1 + Math.floor((gang.end - gang.depth) / 2); t <= gang.end; t++)
    for (let u = -gang.half - gang.wall; u <= gang.half + gang.wall; u++) realm.add(key(...gang.at(u, t)));
  // die Muschelrutsche am Weststrand (W7): Rutschfelsen, Treppe, Startplatz, Rinne und Planschbecken
  placeRutsche(at, map, put);
  // der Möwenfelsen im See, um ihn fährt das Glasbodenboot (W8)
  placeBoot(at, map, put);
  // die Orte, die antworten (W6): Gezeitenbecken und Lagune als flaches Wasser, Schilf darum
  placeOrte(at, map, put);
  const home = placeHome('wasser', bed);
  homeGround(home, map, onWay, put);
  const reach = reachOf(home.wake, map);
  // was man nicht erreicht, wird Riff: keine Ecke, die man sieht, aber nie betritt
  for (const k of realm) {
    const c = map.get(k)!;
    if (c.region === 'wasser' && standable(c) && !reach.has(k)) map.set(k, RIFF);
  }
  // das Riff bekommt seine Höhe im Bild (W2): runde Felsen, die innerste Reihe zwei über dem Boden davor
  riffHeights(map, realm, (x, y) => plans.get(key(x, y)));
  const spots = [...reach].flatMap((k) => {
    const c = map.get(k)!; // nur Felder der Karte sind erreichbar
    const [x, y] = k.split(',').map(Number) as [number, number];
    return c.region === 'wasser' && !c.garden && !c.deco && !onWay.has(k) ? [[x, y] as Point] : [];
  });
  const spawns = spawnsOf(seed, at, bed, spots); // die sechs Arten an Land (W5): Lieblingsorte, die anderen verteilt
  // der Tauchsteg zum Riff am Südufer der Bucht (#255 X2b), seit der Regel des Vaters (#327) immer, verschlossen ohne
  // `RIFF_LIVE`; ganz zuletzt, so ändert sich sonst kein Feld und nichts, was gewürfelt ist; nur die Felder davor sind
  // dann keine Wohnplätze
  const door = tauchstegDoors(at, map, spots);
  return { bed, realm, spawns, stone: at(...WASSER.gateStone), ...door };
}

/**
 * Zuhause im Pfahlhaus (W4, wie das Zeltbett der Wüste): eine Wiese aus Sand um das Bett, links der Futtertrog aus
 * Treibholz (`treibholztrog`: Seegras oder Kokosnüsse), rechts der Wassertrog aus Treibholz (`treibholzwanne`), ums Bett das
 * Pfahlhaus: sein Boden aus Dielen (`diele`, begehbar, Wiese wie ringsum) von der Rückwand bis in die Reihe des Betts, der
 * Unterstand (`roof`, die Tiere stehen dort bei Regen) unter dem Schilfdach über der hinteren Hälfte, und hinten in der
 * Mitte die Rückwand (`pfahlhaus`, fest, `shelterStem`; sie trägt im Bild Pfähle, Dach und Stufen,
 * mitwachsen-wasser-home-look.ts). Zur Kamera und zu den Seiten ist das Haus offen: So muss niemand um eine Wand herum,
 * wenn die Mündung hinter dem Bett liegt. Alles im Raster der Karte ans Bett gelegt (`HOMES.wasser`); Kokospalmen und
 * Seegras liegen im Grundriss außerhalb dieses Kreises (`WASSER.shore`). Die Wiese liegt nur auf dem Land: Riff, Wasser,
 * Stege und der Sandweg vom Gang bleiben, wie sie sind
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
  const fixed = (deco: Cell['deco']): Cell => ({ ...meadow(), deco, solid: true });
  put(h.bed, { ...base(WASSER.floor, 'path'), deco: 'bed', solid: true }); // unter dem Bett Holz (2D: Weg, 3D: Bretter)
  put(h.food, fixed('treibholztrog'));
  put(h.water, fixed('treibholzwanne'));
  // der Boden des Pfahlhauses: Dielen von der Rückwand bis in die Reihe des Betts, unter dem Dach der Unterstand
  for (const [x, y] of houseOf(h)) {
    const roof = inRect(h.shelter, x, y);
    put([x, y], { ...meadow(), deco: 'diele', ...(roof && { roof: true as const }) });
  }
  put(h.shelterStem, fixed('pfahlhaus'));
}

const inRect = (r: Homestead['shelter'], x: number, y: number) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;

/**
 * Die Dielen des Pfahlhauses (W4): so breit wie der Unterstand, von der Reihe der Rückwand (`shelterStem`) bis in die
 * Reihe des Betts, ohne Bett und Rückwand
 */
export function houseOf(h: Pick<Homestead, 'bed' | 'shelter' | 'shelterStem'>): [number, number][] {
  const out: [number, number][] = [];
  const skip = new Set([key(...h.bed), key(...h.shelterStem)]);
  for (let y = h.shelterStem[1]; y <= h.bed[1]; y++)
    for (let x = h.shelter.x0; x <= h.shelter.x1; x++) if (!skip.has(key(x, y))) out.push([x, y]);
  return out;
}
