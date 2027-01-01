// Das Pendel eines Bodenfahrzeugs einer Welt hinter einem Tor (#235 W10b, aus dem Sandsegler der Wüste gezogen, #217
// Aufgabe 9) – rein, ohne DOM, für Pakete: seine Strecke zwischen dem Halt in seiner Welt (`home`, die Plätze sagt sein
// Paket, `PendelSpec.homes`) und dem Halt am Portalstein seines Tors auf der Lichtung (`out`, `stopTries`: wie Glutballon
// und Traktor zuerst auf der Linie vom Portalstein zum Tor, „Stein, Fahrzeug und Pfad in einer Linie“, außerhalb des
// Kreises der Portalsteine, weg von allem, was einem anderen Fahrzeug gehört, `fleetOf`). Es fährt auf dem Boden (nicht
// `air`) über seinen Weg (`groundOf` in mitwachsen-ride-ground.ts) durch den Gang und gerade durch sein Tor neben der
// Torplatte vorbei (`lanesOf`; über die Platte nie) und den Weltpfad entlang; in weiten Bögen wie der Traktor (unter den
// Versuchen der mit den weitesten Kurven, `bestOf`), sanft an- und abfahrend (`RideRoute.ease`), gleichmäßig in den Halt
// bremsend (`RideRoute.even`), in engen Kurven langsamer, hin wie zurück (`RideRoute.both`), ohne feste Dauer.
// Die Fahrzeuge auf der Lichtung kennen einander nicht (Pakete importieren einander nicht). Darum rechnet jedes die
// Plätze nach, die die Fahrzeuge vor ihm in `LICHTUNG_ORDER` für ihren Halt versuchen (`triesOf`, nach derselben Regel),
// und meidet sie alle samt ihrer Linie zum Tor: der Segler den Traktor, das Muschelboot Traktor und Segler, Schnirkel
// (#298 PZ10) alle drei. Ein früheres Fahrzeug weiß nichts von einem späteren, so rückt es nie.
// Was ein Fahrzeug davon unterscheidet, sagt sein Paket in `PendelSpec`; `pendelOf` baut daraus seine Strecke, je Welt
// gemerkt. Der Sandsegler (worlds/sand/mitwachsen-segler.ts) nutzt es, das Muschelboot der Wasserwelt
// (worlds/wasser/mitwachsen-muschelboot.ts) und Schnecke Schnirkel des Pilzwalds (worlds/pilze/mitwachsen-schnirkel.ts)
// ebenso. Die Fahrt der Öffnung von jedem Bett: mitwachsen-ride-tor.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wüstenwelt“, Sandsegler, und „Die Wasserwelt“, Muschelboot)

import { settleBoth } from '../../lib/games/bend-settle';
import { bendFor, boxOf, rememberBend, tightest } from '../../lib/games/bend';
import { speedFrom } from '../../lib/games/ramp';
import type { GateId, Point, RegionId } from '../../data/games/mitwachsen';
import { BESIDE } from './mitwachsen-bay';
import type { Cell } from './mitwachsen-cell';
import { PLATE_ROW } from './mitwachsen-plate';
import { platformCells } from './mitwachsen-portal';
import { gateAt, padOf, paced, sharpAt, type Bent, type Ground, type Road } from './mitwachsen-ride-ground';
import { key } from './mitwachsen-ride-kit';
import { sledOnLichtung } from './mitwachsen-ride-sled';
import { CIRCLE, STANDS, STOP_REACH, portalStand } from './mitwachsen-ride-stand';
import type { RideRoute } from './mitwachsen-rider';
import type { GatePlace, World } from './mitwachsen-world';
import { line } from './mitwachsen-worldpath';

/**
 * Die Bodenfahrzeuge mit Halt am Portalstein ihres Tors auf der Lichtung, in der Reihenfolge ihrer Welten: jedes meidet
 * die Plätze aller vor ihm. `tries`: so viele Plätze versucht es höchstens; `step`: so viele Stufen darf sein Platz
 * höchstens haben (der Traktor hält eben bis auf eine Stufe, `STOP_TRIES` und `stopTries` in
 * worlds/wald/mitwachsen-traktor.ts; Segler und Muschelboot ganz eben)
 */
export const LICHTUNG_ORDER: readonly { readonly gate: GateId; readonly tries: number; readonly step: number }[] = [
  { gate: 'wald', tries: 6, step: 1 }, // der Traktor der Wald-Welt (sein eigenes Paket rechnet ihn, nach derselben Regel)
  { gate: 'sand', tries: 6, step: 0 }, // der Sandsegler der Wüste
  { gate: 'wasser', tries: 6, step: 0 }, // das Muschelboot der Wasserwelt
  { gate: 'pilze', tries: 6, step: 0 }, // Schnecke Schnirkel mit dem Blattwägelchen des Pilzwalds (#298 PZ10)
];

/** So viele Reihen hinter der Tür beginnt seine Spur durchs Tor höchstens: am Ende des Gangs, wie beim Traktor */
export const LANE_IN = 40;
/** So viele Reihen vor der Torplatte endet sie (höchstens, auf der Lichtung) */
export const LANE_OUT = 2;
/** Feste Warteplätze je Halt für folgende Tiere, höchstens so weit (Schachbrett) vom Sitz */
export const SEATS = 8;
const SEAT_REACH = 6;
/** Richtung des geraden Stücks: zu dem Feld so weit den Weg entlang */
const AIM = 6;

/** Was ein Pendel von einem anderen unterscheidet (sein Paket sagt es) */
export type PendelSpec = {
  /** Sein Weg (`groundOf` in mitwachsen-ride-ground.ts): Tor, Welt, Zierde, Breite, Suchrahmen */
  readonly ground: Ground;
  /** Sein Eintrag in `RIDES` (Fahrzeiten und Tempo `pace` für die Fahr-Engine, `speedFrom`) */
  readonly spec: { readonly ticks: readonly [number, number]; readonly pace?: number };
  /** Über so viele Felder fährt es sanft an und hält sanft (`RideRoute.ease`) */
  readonly ease: number;
  /** Über so viele Felder vor und nach einer engen Stelle wird es weich langsamer (`RideRoute.slow`) */
  readonly soft: number;
  /**
   * So weit (Halbmesser, Felder) sollen seine Kurven mindestens sein; wo es so nicht geht (enger Gang, Felsen vor dem
   * Tor), nimmt es die Strecke mit den weitesten
   */
  readonly wide: number;
  /** So weit (Felder, Luftlinie) vom Bett seiner Welt liegen die Plätze für seinen Halt dort höchstens */
  readonly ring: number;
  /** Plätze für den Halt in seiner Welt, die besten zuerst (sein Paket weiß, wo) */
  readonly homes: (world: World) => Point[];
  /** Liegt neben diesem Feld etwas eines anderen Fahrzeugs seiner Welt (Gleis, Rinne, Halt)? Dort warten keine Tiere */
  readonly busy: (c: Cell) => boolean;
  /**
   * Nachbesserung für enge Kurven (#235 W10b, das Muschelboot): Ist die Strecke zum ersten Platz am Portalstein, zu dem
   * eine geht, enger als so viele Felder (Halbmesser), versucht es auch die weiteren Plätze (`stopTries`) und nimmt die
   * Strecke mit den weitesten Kurven (bei Gleichstand bis auf `WIDER` den früheren Platz). Ohne: der erste Platz, zu
   * dem eine Strecke geht (der Segler, wie bisher)
   */
  readonly widen?: number;
  /**
   * Halt auf der Lichtung frei im Bild (#235 W10b, das Muschelboot, Review: in Seed 1 stand es in 2D unter der Krone
   * eines Kirschbaums): Plätze, vor denen zur Kamera hin ein Baum steht (`underCrown`), versucht es erst nach allen
   * anderen. Ohne: alle Plätze nach der Regel (der Segler, wie bisher)
   */
  readonly open?: true;
  /**
   * Erst Bögen enger als so viele Felder (Halbmesser) fahren mit dem weichen Langsamer (`sharpAt`); weitere hält das
   * Tempo je Feld (`paced`) unter der Drehung je Bild. Ohne: `WIDE` (Segler und Muschelboot, wie bisher). Schnirkel
   * (#352 F1): wie der Schlitten
   */
  readonly sharp?: number;
};

/**
 * So viele Reihen vor einem Halt (zur Kamera hin, Süden) und so weit quer zu seiner Mitte verdeckt die Krone eines Baums
 * ihn in 2D (`PendelSpec.open`): Die Krone steht dort über dem Stamm und reicht im Bild gut drei Reihen nach oben und
 * über die Felder daneben
 */
export const CROWN_ROWS = 2;
export const CROWN_SIDE = 2;

/** Steht vor dem Platz 3 × 3 um p (zur Kamera hin) ein Baum, dessen Krone ihn in 2D verdeckt (`CROWN_ROWS`, `CROWN_SIDE`)? */
export function underCrown(world: World, [x, y]: Point): boolean {
  for (let dy = 2; dy < 2 + CROWN_ROWS; dy++)
    for (let dx = -CROWN_SIDE; dx <= CROWN_SIDE; dx++) if (world.cell(x + dx, y + dy).deco === 'tree') return true;
  return false;
}

/** So viel weiter (Halbmesser, Felder) muss die Strecke zu einem späteren Platz sein, damit er den früheren schlägt */
export const WIDER = 0.25;

/** Das Pendel eines Fahrzeugs (`pendelOf`): alles je Welt gemerkt */
export type Pendel = {
  /** Die Strecke in dieser Welt (je Welt einmal). Undefined ohne gebaute Welt, Tor, Halt oder Weg */
  readonly route: (world: World) => RideRoute | undefined;
  /** Plätze für den Halt auf der Lichtung, in der Reihenfolge der Regel (je Welt einmal) */
  readonly stopTries: (world: World) => Point[];
  /** Der Halt auf der Lichtung: der seiner Strecke, sonst der erste Versuch; undefined ohne Tor, Portal oder Platz */
  readonly stop: (world: World) => Point | undefined;
  /**
   * Seine Spuren durch das Tor, vom Gang zur Lichtung, je Seite der Torplatte eine: gerade neben ihr vorbei (quer
   * `BESIDE`), vom Ende des Gangs (`LANE_IN`) bis `LANE_OUT` Reihen vor der Platte. Geht es nicht so tief im Gang,
   * beginnt sie weiter vorn; vor der Platte endet sie früher, wo etwas im Weg ist, mindestens eine Reihe vor ihr (geht
   * das auf keiner Seite, neben ihr)
   */
  readonly lanesOf: (world: World, g: GatePlace, road?: Road) => Point[][];
  /**
   * Ist p ein Platz für einen Halt: 3 × 3 befahrbar, ganz eben (Wagen und Halteplatz liegen flach), kein Wasser
   * daneben? `road`, `step`: Weg und erlaubte Stufe eines anderen Fahrzeugs
   */
  readonly padFree: (world: World, p: Point, road?: Road, step?: number) => boolean;
  /** Plätze, die das Fahrzeug des Tors `gate` (vor diesem in `LICHTUNG_ORDER`) für seinen Halt versucht (je Welt) */
  readonly triesOf: (world: World, gate: GateId) => Point[];
  /** Gehört p einem anderen Fahrzeug auf der Lichtung (`fleetOf`)? Dort stehen Halt und Warteplätze nicht */
  readonly otherStands: (world: World, p: Point) => boolean;
};

type Fleet = { near: Set<string>; stops: Point[] };
/** Ein Versuch: Bogen zum Halt `home` in seiner Welt, engster Halbmesser, Kosten des Wegs (die Strecke baut erst der beste) */
type Try = { bend: Bent; home: Point; radius: number; cost: number };
type Memo = {
  readonly p: PendelSpec;
  readonly gate: GateId;
  readonly region: RegionId;
  readonly fleets: WeakMap<World, Map<GateId, Fleet>>;
  readonly tries: WeakMap<World, Map<GateId, Point[]>>;
  readonly routes: WeakMap<World, RideRoute | null>;
};

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Das Pendel nach `spec` (einmal je Fahrzeug anlegen: Es merkt sich alles je Welt) */
export function pendelOf(spec: PendelSpec): Pendel {
  const m: Memo = {
    p: spec,
    gate: spec.ground.gate,
    region: spec.ground.region,
    fleets: new WeakMap(),
    tries: new WeakMap(),
    routes: new WeakMap(),
  };
  const route = (world: World) => {
    if (!m.routes.has(world)) m.routes.set(world, build(m, world));
    return m.routes.get(world) ?? undefined;
  };
  return {
    route,
    stopTries: (world) => triesIn(m, world, m.gate),
    stop: (world) => route(world)?.stops.out ?? triesIn(m, world, m.gate)[0],
    lanesOf: (world, g, road = spec.ground.roadOf(world)) => lanesIn(m, world, g, road),
    padFree: (world, p, road = spec.ground.roadOf(world), step = 0) => padFree(world, p, road, step),
    triesOf: (world, gate) => triesIn(m, world, gate),
    otherStands: (world, [x, y]) => fleetIn(m, world, m.gate).near.has(key(x, y)),
  };
}

function padFree(world: World, p: Point, road: Road, step: number): boolean {
  const h = road.h(...p);
  return padOf(p).every(
    ([x, y]) =>
      road.ok(x, y) &&
      Math.abs(road.h(x, y) - h) <= step &&
      [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => world.cell(x + dx, y + dy).ground !== 'water')),
  );
}

/** Wo ein Pendel in seiner Welt seinen Halt sucht (`homesIn`); was ein Platz dort braucht, sagt sein Paket */
export type HomeSearch = {
  /** Sein Weg (`groundOf`): Welt des Halts und befahrbar (`padFree`) */
  readonly ground: Ground;
  /** Feld seiner Welt: Punkte des Grundrisses [quer, nach Norden] in Feldern dieser Welt; undefined ohne gebaute Welt */
  readonly field: ((u: number, v: number) => Point) | undefined;
  /** Mitte der Suche im Grundriss (nach dem Abstand dorthin geordnet) und so weit (Felder) quer und längs um sie herum */
  readonly center: readonly [number, number];
  readonly r: number;
  /** Ist [u, v] (Grundriss) ein Platz für den Halt, ohne die Felder der Karte? */
  readonly ok: (u: number, v: number) => boolean;
  /** Taugt dieses Feld des Platzes 3 × 3 als Boden des Halts (Sand, Moos …)? */
  readonly floor: (c: Cell) => boolean;
  /** Liegt auf dem Feld etwas eines anderen Fahrzeugs oder Spielgeräts seiner Welt? Daneben hält es nicht */
  readonly busy: (c: Cell) => boolean;
};

/**
 * Plätze für den Halt eines Pendels in seiner Welt (`PendelSpec.homes`; #298 PZ10 Review, aus dem Muschelboot gezogen),
 * die nächsten an der Mitte zuerst: jeder Punkt des Grundrisses im Quadrat `r` um `center`, der `ok` ist, mit einem
 * Platz 3 × 3 in seiner Welt auf `floor`, eben und befahrbar, kein Wasser daneben (`padFree`), nicht neben etwas, das
 * `busy` ist; bei Gleichstand nach quer, dann nach Norden im Grundriss (so in jeder Lage des Tors gleich)
 */
export function homesIn(world: World, s: HomeSearch): Point[] {
  const at = s.field;
  if (!at) return [];
  const road = s.ground.roadOf(world);
  const found: { p: Point; d: number; u: number; v: number }[] = [];
  for (let dv = -s.r; dv <= s.r; dv++)
    for (let du = -s.r; du <= s.r; du++) {
      const [u, v] = [s.center[0] + du, s.center[1] + dv];
      if (!s.ok(u, v)) continue;
      const p = at(u, v);
      const pad = padOf(p);
      if (!pad.every((q) => world.realm(...q) === s.ground.region && s.floor(world.cell(...q)))) continue;
      if (!padFree(world, p, road, 0)) continue;
      if (pad.some(([x, y]) => padOf([x, y]).some((q) => s.busy(world.cell(...q))))) continue;
      found.push({ p, d: Math.hypot(du, dv), u, v });
    }
  found.sort((a, b) => a.d - b.d || a.u - b.u || a.v - b.v);
  return found.map((f) => f.p);
}

/**
 * Wo die Figur an einem Halt am liebsten aussteigt (`Vehicle.exit`, die besten zuerst; #298 PZ10 Review, aus dem
 * Muschelboot gezogen): quer zum Kurs `yaw`, in dem das Fahrzeug am Halt `at` steht, auf der Seite mehr nach Osten oder
 * Westen in der Karte (bei Gleichstand Osten), dort so viele Felder längs des Kurses versetzt wie `order` sagt (in
 * dieser Reihenfolge, negativ: dahinter); erst dann die andere Seite
 */
export function besideStop([x, y]: Point, yaw: number, order: readonly number[]): Point[] {
  const [fx, fy] = [Math.cos(yaw), Math.sin(yaw)];
  const sides = ([1, -1] as const).map((k): Point => [Math.round(-fy * k), Math.round(fx * k)]);
  sides.sort((a, c) => Math.abs(c[0]) - Math.abs(a[0]) || c[0] - a[0]);
  const [ax, ay]: Point = [Math.round(fx), Math.round(fy)];
  const out: Point[] = [];
  for (const [sx, sy] of sides) {
    if (!sx && !sy) continue;
    for (const k of order) out.push([x + sx + k * ax, y + sy + k * ay]);
  }
  return out;
}

const bases = new WeakMap<World, Fleet>();
/**
 * Was auf der Lichtung den Fahrzeugen gehört, die jedes Bodenfahrzeug meidet (je Welt einmal, wie `fleetOf` beim
 * Traktor): `near` die Stellplätze am Portalstein (`portalStand`, `STANDS`: der Glutballon auf seinem Basaltkreis) samt
 * einem Feld Abstand, dazu Strecke, Halt und Warteplätze des Schlittens (`sledOnLichtung`); `stops` die Sitze ihrer Halte
 */
function baseOf(world: World): Fleet {
  let fleet = bases.get(world);
  if (!fleet) {
    fleet = { near: new Set(), stops: [] };
    for (const gate of STANDS) {
      const at = portalStand(world, gate);
      if (!at) continue;
      fleet.stops.push(at);
      for (let dy = -CIRCLE - 1; dy <= CIRCLE + 1; dy++)
        for (let dx = -CIRCLE - 1; dx <= CIRCLE + 1; dx++) fleet.near.add(key(at[0] + dx, at[1] + dy));
    }
    const sled = sledOnLichtung(world);
    if (sled) {
      fleet.stops.push(sled.halt[0]!);
      for (const p of [...sled.path, ...sled.halt, ...sled.seats]) fleet.near.add(key(...p));
    }
    bases.set(world, fleet);
  }
  return fleet;
}

/** Die Fahrzeuge vor dem des Tors `gate` in `LICHTUNG_ORDER` (steht es nicht dort, alle) */
const before = (gate: GateId) => {
  const i = LICHTUNG_ORDER.findIndex((o) => o.gate === gate);
  return i < 0 ? LICHTUNG_ORDER : LICHTUNG_ORDER.slice(0, i);
};

/**
 * Was auf der Lichtung anderen Fahrzeugen gehört als dem des Tors `gate` (je Welt und Tor einmal): die Grundmenge
 * (`baseOf`), dazu für jedes Fahrzeug davor in `LICHTUNG_ORDER` und jeden Platz, den es für seinen Halt versucht
 * (`triesIn`; welcher es wird, weiß nur sein Paket): Halt samt zwei Feldern Abstand und ein Feld zu beiden Seiten der
 * Linie von dort zu seinem Tor (dort fährt es ab). Gleis und Bahnsteige liegen im Feld, die meidet es ohnehin (`drivable`)
 */
function fleetIn(m: Memo, world: World, gate: GateId): Fleet {
  let all = m.fleets.get(world);
  if (!all) m.fleets.set(world, (all = new Map<GateId, Fleet>()));
  let fleet = all.get(gate);
  if (!fleet) {
    const base = baseOf(world);
    fleet = { near: new Set(base.near), stops: [...base.stops] };
    for (const o of before(gate)) {
      const g = world.gates.get(o.gate);
      for (const at of g ? triesIn(m, world, o.gate) : []) claim(fleet, at, g!.mid);
    }
    all.set(gate, fleet);
  }
  return fleet;
}

/** Ein Platz eines anderen Fahrzeugs `at` mit Abfahrt zu seinem Tor bei `mid`: Halt samt Abstand und Linie dorthin */
function claim(fleet: Fleet, at: Point, mid: Point) {
  fleet.stops.push(at);
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) fleet.near.add(key(at[0] + dx, at[1] + dy));
  for (const p of line(at, mid)) for (const q of padOf(p)) fleet.near.add(key(...q));
}

/**
 * Die Plätze, die das Fahrzeug des Tors `gate` für seinen Halt auf der Lichtung versucht (je Welt und Tor einmal), in
 * seiner Reihenfolge (`findStops`): das eigene mit seinem Weg (`roadOf`), ein früheres mit dessen Weg auf der Lichtung
 * (`lichtungRoad` mit offenem Tor `gate`), samt dem, was es meidet (`fleetIn`)
 */
function triesIn(m: Memo, world: World, gate: GateId): Point[] {
  let all = m.tries.get(world);
  if (!all) m.tries.set(world, (all = new Map<GateId, Point[]>()));
  let out = all.get(gate);
  if (!out) {
    const own = gate === m.gate;
    const o = LICHTUNG_ORDER.find((e) => e.gate === gate);
    const road = own ? m.p.ground.roadOf(world) : m.p.ground.lichtungRoad(world, gate);
    const step = own ? 0 : (o?.step ?? 0);
    const fleet = fleetIn(m, world, gate);
    const tries = o?.tries ?? 6;
    const stops = (free: (p: Point) => boolean) =>
      findStops(
        world,
        gate,
        (q) => fleet.near.has(key(...q)),
        tries,
        (p) => padFree(world, p, road, step) && free(p),
      );
    // mit `open` die Plätze frei im Bild zuerst, dann die übrigen (so hat es immer einen, wenn es einen gibt)
    const open = own && m.p.open ? stops((p) => !underCrown(world, p)) : [];
    const rest = stops(() => true).filter((p) => !open.some((q) => key(...q) === key(...p)));
    all.set(gate, (out = [...open, ...rest].slice(0, tries)));
  }
  return out;
}

/**
 * Plätze für einen Halt am Portalstein des Tors `gate` auf der Lichtung, höchstens `tries`: zuerst auf der Linie vom
 * Portalstein zum Tor bis `STOP_REACH` weit, sonst so nah wie möglich am Stein, höchstens `STOP_REACH` weit, sonst
 * doppelt so weit. Frei: ein Platz 3 × 3 auf der Lichtung, außerhalb der Wiese und des Kreises der Portalsteine
 * (`portalRing` + 2 ums Bett), keine Plattform, nichts, was einem anderen Fahrzeug gehört (`taken`), `free`
 */
function findStops(
  world: World,
  gate: GateId,
  taken: (q: Point) => boolean,
  tries: number,
  free: (p: Point) => boolean,
): Point[] {
  const portal = world.portals.get(gate);
  if (!portal || !world.gates.has(gate)) return [];
  const home = world.homes.lichtung;
  const plates = new Set(
    [...world.portals.values()].flatMap((p) =>
      [p.gate, p.home].flatMap((c) => platformCells(c).map((f) => key(f.x, f.y))),
    ),
  );
  const ok = (p: Point) =>
    Math.hypot(p[0] - home.bed[0], p[1] - home.bed[1]) > home.portalRing + 2 &&
    padOf(p).every((q) => world.realm(...q) === 'lichtung' && !plates.has(key(...q)) && !taken(q)) &&
    free(p);
  const [hx, hy] = portal.home;
  const row = line(portal.home, portal.gate).filter(([x, y]) => Math.hypot(x - hx, y - hy) <= STOP_REACH);
  const out = new Map<string, Point>();
  for (const p of [...row, ...around(portal.home, STOP_REACH), ...around(portal.home, 2 * STOP_REACH)]) {
    if (out.size >= tries) break;
    if (!out.has(key(...p)) && ok(p)) out.set(key(...p), p);
  }
  return [...out.values()];
}

/** Felder um `at` bis `reach` (Luftlinie), die nächsten zuerst, bei Gleichstand nach x, dann y */
function around([hx, hy]: Point, reach: number): Point[] {
  const near: { p: Point; d: number }[] = [];
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) near.push({ p: [hx + dx, hy + dy], d: Math.hypot(dx, dy) });
  return near
    .filter(({ d }) => d <= reach)
    .sort((a, b) => a.d - b.d || a.p[0] - b.p[0] || a.p[1] - b.p[1])
    .map(({ p }) => p);
}

/** Liegt neben dem Feld etwas eines anderen Fahrzeugs seiner Welt (`PendelSpec.busy`)? */
function besideRide(m: Memo, world: World, [x, y]: Point): boolean {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) if (m.p.busy(world.cell(x + dx, y + dy))) return true;
  return false;
}

/**
 * Feste Warteplätze an einem Halt: Wohnplätze der Gegend bis `SEAT_REACH` vom Sitz, nicht auf `keep` und auf nichts, was
 * einem anderen Fahrzeug gehört (`fleetIn`); auf der Lichtung nur, die seinem Sitz näher liegen als dem Halt jedes
 * anderen Fahrzeugs (dort warten dessen Tiere); die nächsten zuerst
 */
function seatsAt(m: Memo, world: World, realm: RegionId, at: Point, keep: ReadonlySet<string>): Point[] {
  const fleet = fleetIn(m, world, m.gate);
  const theirs = realm === 'lichtung' ? [...fleet.stops, ...railStops(world, at, 2 * SEAT_REACH + 2)] : [];
  const near = (reach: number) =>
    world
      .spotsOf(realm)
      .filter(
        (p) =>
          cheb(p, at) <= reach &&
          cheb(p, at) > 1 &&
          !keep.has(key(...p)) &&
          !fleet.near.has(key(...p)) &&
          !besideRide(m, world, p) &&
          theirs.every((o) => cheb(p, at) < cheb(p, o)),
      )
      .sort((a, b) => cheb(a, at) - cheb(b, at) || a[0] - b[0] || a[1] - b[1])
      .slice(0, SEATS);
  const first = near(SEAT_REACH);
  return first.length >= SEATS / 2 ? first : near(2 * SEAT_REACH); // am Weltpfad wohnt oft niemand: weiter suchen
}

/** Bahnsteige anderer Fahrzeuge im Feld (`Cell.stop`, die Höhlenbahn) bis `reach` (Schachbrett) um `at` */
function railStops(world: World, [x, y]: Point, reach: number): Point[] {
  const out: Point[] = [];
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) if (world.cell(x + dx, y + dy).stop) out.push([x + dx, y + dy]);
  return out;
}

/**
 * Die Spuren durchs Tor (`Pendel.lanesOf`): zuerst an der Platte vorbei, mindestens eine Reihe vor ihr. Geht das auf
 * keiner Seite (#235 W10b, Seed 9 des Muschelboots: ein Teich zu beiden Seiten vor der Platte, man kommt nur von der
 * Seite an das Tor), endet die Spur in der Reihe der Platte neben ihr, und der Weg biegt dort zur Seite ab
 */
function lanesIn(m: Memo, world: World, g: GatePlace, road: Road, past?: 0 | 1): Point[][] {
  for (const p of past === undefined ? ([1, 0] as const) : [past]) {
    const out = [BESIDE, -BESIDE].flatMap((u) => {
      const lane = laneOf(m, world, g, road, u, p);
      return lane ? [lane] : [];
    });
    if (out.length) return out;
  }
  return [];
}

/**
 * Die Spur quer `u` durchs Tor, so tief im Gang wie es geht; `past` Reihen über die Reihe der Platte hinaus muss sie
 * reichen (1: an ihr vorbei, 0: neben ihr). Undefined, wenn es so nicht geht
 */
function laneOf(m: Memo, world: World, g: GatePlace, road: Road, u: number, past: number): Point[] | undefined {
  for (let a = Math.min(LANE_IN, g.deep - 1); a >= 1; a--) {
    const cells: Point[] = [];
    for (let t = a; t >= -(PLATE_ROW + LANE_OUT); t--) {
      const p = gateAt(g, t, u);
      if (cells.length ? !m.p.ground.steps(world, cells.at(-1)!, p, road) : !road.ok(...p)) break;
      cells.push(p);
    }
    if (cells.length >= a + PLATE_ROW + 1 + past) return cells; // sonst nicht an der Platte vorbei: weniger tief
  }
  return undefined;
}

/**
 * Die beste Strecke unter den Versuchen: unter denen mit weiten Kurven (`PendelSpec.wide`) die kürzeste, sonst die mit
 * den weitesten Kurven (bei Gleichstand die kürzere)
 */
function bestOf(m: Memo, all: readonly Try[]): Try | undefined {
  const wide = all.filter((t) => t.radius >= m.p.wide);
  if (wide.length) return [...wide].sort((a, b) => a.cost - b.cost)[0];
  return [...all].sort((a, b) => b.radius - a.radius || a.cost - b.cost)[0];
}

/** So viele Plätze in seiner Welt versucht es je Spur durchs Tor (die mit dem kürzesten Weg zuerst) */
const TRIES = 6;

function build(m: Memo, world: World): RideRoute | null {
  const g = world.gates.get(m.gate);
  const home = world.homes[m.region];
  if (!g || !home?.bed || world.realm(...home.bed) !== m.region) return null;
  // zur Not auch über Schilf (`reedRoad`), erst wenn zu keinem Halt eine Strecke ohne geht; und erst wenn es auch so
  // keine Spur an der Platte vorbei gibt, die Spuren, die neben ihr enden (#235 W10b, Seed 9 des Muschelboots)
  for (const past of [1, 0] as const)
    for (const road of [m.p.ground.roadOf(world), m.p.ground.reedRoad(world)]) {
      const lanes = lanesIn(m, world, g, road, past);
      if (!lanes.length) continue;
      const r = toStops(m, world, road, lanes);
      if (r) return r;
    }
  return null;
}

/**
 * Die Strecke über die Spuren `lanes` zum ersten Platz am Portalstein, zu dem eine geht; mit `PendelSpec.widen` und
 * enger als das auch zu den weiteren, die mit den weitesten Kurven (null, wenn keine geht)
 */
function toStops(m: Memo, world: World, road: Road, lanes: Point[][]): RideRoute | null {
  let best: { r: RideRoute; radius: number } | undefined;
  for (const out of triesIn(m, world, m.gate)) {
    const r = buildTo(m, world, out, road, lanes);
    if (!r) continue;
    if (m.p.widen === undefined) return r;
    const radius = tightest(bendFor(r)!.curve);
    if (!best || radius > best.radius + WIDER) best = { r, radius };
    if (best.radius >= m.p.widen) break;
  }
  return best?.r ?? null;
}

/** Die beste Strecke zum Halt `out` auf der Lichtung (null, wenn keine geht) */
function buildTo(m: Memo, world: World, out: Point, road: Road, lanes: Point[][]): RideRoute | null {
  const { ground } = m.p;
  const bed = world.homes[m.region].bed;
  const spots = m.p.homes(world);
  const tries: Try[] = [];
  for (const lane of lanes) {
    // Lichtung: von der Spur zum Halt am Portalstein, das gerade Stück dort in die Richtung, aus der der Weg kommt
    const lichtung = ground.treeFrom(world, lane.at(-1)!, boxOf([lane.at(-1)!, out], ground.box), undefined, road);
    const toOut = lichtung.to(out);
    if (!toOut.length) continue;
    const outStub = ground.stubOf(world, out, toOut[Math.max(0, toOut.length - 1 - AIM)]!, road);
    const tail = lichtung.to(outStub.at(-1)!);
    if (!tail.length) continue;
    // seine Welt: von der Spur (im Gang) zu den Plätzen für den Halt dort; die nächsten zuerst
    const own = ground.treeFrom(
      world,
      lane[0]!,
      boxOf([lane[0]!, bed], Math.ceil(m.p.ring) + ground.box),
      undefined,
      road,
    );
    const near = spots.filter((p) => own.cost(p) < Infinity).sort((a, b) => own.cost(a) - own.cost(b));
    for (const home of near.slice(0, TRIES)) {
      const fromHome = own.to(home).reverse();
      const homeStub = ground.stubOf(world, home, fromHome[Math.min(fromHome.length - 1, AIM)]!, road);
      const head = own.to(homeStub.at(-1)!).reverse();
      if (!head.length) continue;
      const grid = [
        ...homeStub,
        ...head.slice(1),
        ...lane.slice(1),
        ...tail.slice(1),
        ...outStub.slice(0, -1).reverse(),
      ];
      if (new Set(grid.map((p) => key(...p))).size !== grid.length) continue; // es kreuzt seinen eigenen Weg nie
      const bend = ground.bendOf(world, grid, road);
      // die Strecke (Tempo, Warteplätze) baut erst der beste Versuch (`routeOf`): Sie ändert an der Wahl nichts
      if (bend && bend.path.length >= 2)
        tries.push({ bend, home, radius: tightest(bend.curve), cost: own.cost(home) + lichtung.cost(out) });
    }
  }
  const best = bestOf(m, tries);
  return best ? (routeOf(m, world, best.home, out, best.bend) ?? null) : null;
}

/** Die Strecke aus dem Bogen `bend` zwischen den Halten `home` und `out` */
function routeOf(m: Memo, world: World, home: Point, out: Point, { curve, path, arcs }: Bent): RideRoute | undefined {
  if (path.length < 2) return undefined;
  const on = new Set(path.map((p) => key(...p)));
  const keep = new Set([...padOf(home), ...padOf(out), ...path].map((p) => key(...p)));
  const slow = sharpAt(curve, arcs, m.p.sharp);
  const seen = paced(curve, arcs, slow, m.p.ease);
  // dreht es sich trotz `paced` und dem Langsamer an den engen Stellen hin oder heim je Bild mehr als `TURN` (eine
  // Treppe im engen Gang), dort langsamer, Bild für Bild abgetastet wie der Traktor (`settleBoth`)
  const settled = settleBoth(curve, arcs, slow, {
    speed: speedFrom(m.p.spec, path.length - 1, seen),
    ease: m.p.ease,
    seen,
    width: m.p.soft,
  });
  const r: RideRoute = {
    path,
    stops: { home, out },
    shed: [],
    seats: { home: seatsAt(m, world, m.region, home, keep), out: seatsAt(m, world, 'lichtung', out, keep) },
    on,
    ease: m.p.ease,
    even: true, // bremst gleichmäßig in den Halt wie der Zug, ohne Kriechen am Ende (#217 Aufgabe 1, aus #210 J1)
    seen, // Dauer und Tempo je Feld aus dem Bogen: im Bild gleichmäßig, in engen Kurven langsamer (`paced`)
    ...((slow.length || settled) && { slow: { at: slow, width: m.p.soft, ...settled } }),
    both: true, // langsam in jeder engen Kurve, hin wie zurück
  };
  rememberBend(r, { curve, arcs });
  return r;
}
