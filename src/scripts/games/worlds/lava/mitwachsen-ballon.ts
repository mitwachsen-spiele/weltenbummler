// Der Glutballon, das Pendel der Lava-Welt (#96, Aufgabe 6 des Plans docs/games/lavawelt.md) – rein, ohne DOM: seine
// Strecke und was die Fahr-Engine über ihn wissen muss (`ballon`, `WorldRules.vehicle` aus dem Welt-Paket der
// Lava-Welt). Er pendelt zwischen dem Basaltkreis in der Bucht der Lava-Welt (`LAVA.balloon`, Halt `home`) und dem
// Basaltkreis am Portalstein der Lichtung (Halt `out`, Reiseknoten wie der Schlitten: auf der Linie des Weltpfads vom
// Portalstein der Lava zum Tor, das nächste freie Feld am Stein, `ballonStop`). Vom ersten Besuch an steht er an beiden
// Halten (`RideSpec.always`, Entscheidung 1 „Alles auf einmal“), sobald das Lavator offen ist; ohne offenes Tor gibt es
// keine Strecke. Er fliegt (`RideRoute.air`, wie Glitzi): niedrig über die Bucht, durch Gang und Tür neben der Torplatte
// vorbei (Reihe der Platte, `BESIDE`), vor die Bucht des Lavators und quer über die Lichtung zum Basaltkreis; über keine
// Torplatte (sonst sänke sie ein). Die Figur steht in den Regeln auf dem Feld unter ihm, die Höhe kennt nur das Bild
// (mitwachsen-ballon-look.ts). Am Halt in der Bucht sitzt Pünktchens Stein (`shed`, fest wie der Laternenpfahl des
// Schlittens): Dort begrüßt Pünktchen das Kind, wenn der Ballon landet. Glitzi fährt mit (`RideSpec.perch`, Korbrand).
// Nach der ersten Fahrt merkt der Spielstand `gefahren` (`withRiddenAlways`), dann pulsiert der Korbrand nicht mehr golden.
// Seit Aufgabe 19 („Ballon geschmeidig“) fliegt er geschwungen: Die Ecken zwischen den Wegpunkten sind Kreisbögen
// (`BEND`, `roundPath`), die Felder folgen dem Bogen (`cellsAlong`), das Bild liest den Bogen (`bendOf`); er hebt
// sanft ab und landet sanft (`RideRoute.ease`, `EASE`) und fliegt längs des Bogens so schnell wie Schlitten und Zug,
// im Bild gleichmäßig (`pace` 0,8, `RideRoute.seen`).
// Seit Aufgabe 14 („Mit dem Ballon zum Tor“) bringt er das Kind beim Ereignis vom Bett zum Vorfeld des Lavators: Solange
// Pünktchen fällig oder bereit ist (`torOn`), steht er morgens neben dem Bett und fliegt nur hin (`RideRoute.oneway`) zum
// Vorfeld, gelandet von dort nur zurück (`torRoute`; Wegpunkte, Bett und Lockruf in mitwachsen-ballon-tor.ts), mit
// derselben Glättung; schläft Pünktchen seit dem Abend, schläft er mit (`asleep`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Glutballon)

import { cellsAlong, roundPath, type Curve } from '../../../../lib/games/curve';
import { REGIONS, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { BESIDE, plateRow } from '../../mitwachsen-bay';
import { platformCells } from '../../mitwachsen-portal';
import { key } from '../../mitwachsen-ride-kit';
import { full } from '../../mitwachsen-guide';
import { stageOf, withRiddenAlways } from '../../mitwachsen-ride-save';
import { ballonAtGate, punktBett, withBallonAt, withPunktBett } from './mitwachsen-lava-save';
import { torAsleep, torBed, torOn, torWays } from './mitwachsen-ballon-tor';
import { BEDS } from './mitwachsen-puenktchen';
import type { RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import { line } from '../../mitwachsen-worldpath';
import { GATE_HALF, standHeight, type GatePlace, type World } from '../../mitwachsen-world';

/** Seine Kennung */
export const BALLON: RideId = 'ballon';
/** Sein Eintrag in `RIDES` */
export const BALLON_SPEC = RIDES.find((r) => r.id === BALLON)!;
/** So viele Reihen vor der Bucht des Lavators schwenkt er auf die Lichtung ein (von außen, nie über die Platte) */
export const FRONT = 4;
/** Halbmesser seiner Kurven (Felder): So weit holt er an jeder Ecke aus, wo Platz ist (Aufgabe 19) */
export const BEND = 8;
/** Über so viele Felder hebt er sanft ab und landet sanft (`RideRoute.ease`, Aufgabe 19) */
export const EASE = 10;
/** Halt auf der Lichtung: höchstens so weit (Luftlinie) vom Portalstein der Lava am Bett */
export const STOP_REACH = 12;
/** So viele Felder ringsum (Schachbrett) ist der Basaltkreis eines Halts breit: 3 × 3 */
export const CIRCLE = 1;
/** Feste Warteplätze je Halt für folgende Tiere, höchstens so weit (Schachbrett) vom Sitz */
export const SEATS = 8;
const SEAT_REACH = 6;

const add = (p: Point, d: Point, k: number): Point => [p[0] + d[0] * k, p[1] + d[1] * k];
/** quer zum Tor (wie `plateRow`: u wächst nach [−out.y, out.x]) */
const perp = (g: Pick<GatePlace, 'out'>): Point => [-g.out[1], g.out[0]];
/** Feld des Tors `g` bei Reihe `t` (0: Tür, positiv in den Gang, negativ zur Lichtung) und quer `u` */
const gateAt = (g: Pick<GatePlace, 'mid' | 'out'>, t: number, u: number): Point =>
  add(add(g.mid, g.out, t), perp(g), u);
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Die Felder eines Basaltkreises um `at` (3 × 3) */
export const circleOf = ([x, y]: Point): Point[] => {
  const out: Point[] = [];
  for (let dy = -CIRCLE; dy <= CIRCLE; dy++) for (let dx = -CIRCLE; dx <= CIRCLE; dx++) out.push([x + dx, y + dy]);
  return out;
};

/**
 * Felder der Lava-Welt [quer, vom Tor weg] dieser Welt, aus dem Bett im Dampftal (wie das Raster des Gangs,
 * mitwachsen-world.ts); undefined ohne Lavator oder ohne die gebaute Lava-Welt
 */
export function lavaField(world: World): ((u: number, o: number) => Point) | undefined {
  const g = world.gates.get('lava');
  const bed = world.homes.lava?.bed;
  if (!g || !bed || world.realm(...bed) !== 'lava') return undefined;
  const across: Point = g.out[0] ? [0, 1] : [1, 0];
  const [bu, bo] = LAVA.bed;
  return (u, o) => add(add(bed, across, u - bu), g.out, o - bo);
}

/** Seite neben der Torplatte, an der er vorbeifliegt (`BESIDE`, sonst die andere); null, wenn keine begehbar ist */
function sideOf(world: World, g: GatePlace): number | null {
  const stands = ([x, y]: Point) => standHeight(world, [], x, y) !== null && !world.cell(x, y).plate;
  return [BESIDE, -BESIDE].find((u) => stands(plateRow(g, u))) ?? null;
}

/**
 * Darf auf (x, y) der Basaltkreis auf der Lichtung liegen? Begehbar auf der Lichtung, nichts darauf (Ding, Plattform,
 * Torplatte, Gleis, Halt oder Strecke eines anderen Fahrzeugs, Klangstein samt Nachbarn), kein Wasser daneben, nicht auf
 * der Wiese oder im Kreis der Portalsteine (`portalRing` + 2 ums Bett)
 */
function free(world: World, busy: ReadonlySet<string>, [x, y]: Point): boolean {
  const home = world.homes.lichtung;
  if (Math.hypot(x - home.bed[0], y - home.bed[1]) <= home.portalRing + 2) return false;
  return circleOf([x, y]).every(([cx, cy]) => {
    const c = world.cell(cx, cy);
    return (
      c.region === 'lichtung' &&
      world.realm(cx, cy) === 'lichtung' &&
      standHeight(world, [], cx, cy) !== null &&
      !c.deco &&
      !c.portal &&
      !c.plate &&
      !c.ride &&
      !c.rail &&
      !c.stop &&
      !c.lane &&
      !c.garden &&
      !busy.has(key(cx, cy)) &&
      [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => world.cell(cx + dx, cy + dy).ground !== 'water'))
    );
  });
}

const stops = new WeakMap<World, Point | null>();

/**
 * Halt auf der Lichtung (je Welt einmal): der Basaltkreis am Portalstein der Lava (Reiseknoten, wie der Schlitten am
 * Eis-Portal): zuerst auf der Linie des Weltpfads vom Portalstein zum Tor bis `STOP_REACH` weit, das nächste freie
 * Feld am Stein (Stein, Ballon und Pfad in einer Reihe); ist dort nichts frei, so nah wie möglich am Stein, höchstens
 * `STOP_REACH` weit, sonst doppelt so weit. Undefined ohne Lavator, Portal oder Platz
 */
export function ballonStop(world: World): Point | undefined {
  if (!stops.has(world)) stops.set(world, findStop(world));
  return stops.get(world) ?? undefined;
}

function findStop(world: World): Point | null {
  const portal = world.portals.get('lava');
  if (!portal) return null;
  const plates = [...world.portals.values()].flatMap((p) =>
    [p.gate, p.home].flatMap((c) => platformCells(c).map((f) => key(f.x, f.y))),
  );
  const stones = [...world.stones.values()].flatMap((p) => circleOf(p).map((q) => key(...q)));
  const ok = (p: Point) => free(world, new Set([...plates, ...stones]), p);
  const [hx, hy] = portal.home;
  const far = ([x, y]: Point) => Math.hypot(x - hx, y - hy);
  const row = line(portal.home, portal.gate).filter((p) => far(p) <= STOP_REACH);
  return row.find(ok) ?? nearest(portal.home, STOP_REACH, ok) ?? nearest(portal.home, 2 * STOP_REACH, ok);
}

/** Das nächste Feld um `at` (Luftlinie höchstens `reach`), das `ok` ist; bei Gleichstand nach x, dann y */
function nearest([hx, hy]: Point, reach: number, ok: (p: Point) => boolean): Point | null {
  const near: { p: Point; d: number }[] = [];
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) near.push({ p: [hx + dx, hy + dy], d: Math.hypot(dx, dy) });
  near.sort((a, b) => a.d - b.d || a.p[0] - b.p[0] || a.p[1] - b.p[1]);
  return near.find(({ p, d }) => d <= reach && ok(p))?.p ?? null;
}

/**
 * Feste Warteplätze an einem Halt: Wohnplätze der Gegend bis `SEAT_REACH` vom Sitz, nicht im Basaltkreis und nicht auf
 * der Strecke; die nächsten zuerst
 */
function seatsAt(world: World, realm: 'lava' | 'lichtung', at: Point, keep: ReadonlySet<string>): Point[] {
  return world
    .spotsOf(realm)
    .filter((p) => cheb(p, at) <= SEAT_REACH && cheb(p, at) > CIRCLE && !keep.has(key(...p)))
    .sort((a, b) => cheb(a, at) - cheb(b, at) || a[0] - b[0] || a[1] - b[1])
    .slice(0, SEATS);
}

/**
 * Pünktchens Stein am Halt in der Bucht: ein Feld des Basaltkreises neben dem Sitz, quer zur Strecke (dort steht er
 * nicht im Weg), sonst ein anderes Feld des Kreises, das nicht auf der Strecke liegt; undefined, wenn die Strecke
 * jedes Nachbarfeld des Sitzes kreuzt (dann gibt es diese Strecke nicht, `airRoute`)
 */
function stoneAt(home: Point, next: Point, on: ReadonlySet<string>): Point | undefined {
  const [dx, dy] = [Math.sign(next[0] - home[0]), Math.sign(next[1] - home[1])];
  const sides: Point[] = [[home[0] - dy, home[1] + dx], [home[0] + dy, home[1] - dx], ...circleOf(home)];
  return sides.find((p) => !on.has(key(...p)) && cheb(p, home) === 1);
}

/** Der Bogen einer Strecke und je Feld die Stelle darauf (`cellsAlong`); das Bild liest ihn (`bendOf`) */
export type Bend = { curve: Curve; arcs: readonly number[] };
const bends = new WeakMap<RideRoute, Bend>();
/** Der Bogen, dem die Strecke `r` folgt (undefined: keine Strecke des Glutballons) */
export const bendOf = (r: RideRoute): Bend | undefined => bends.get(r);

/**
 * Strecke aus Wegpunkten: geschwungen (Ecken als Bögen mit Halbmesser `radius`, sonst `BEND`), die Felder darunter ohne
 * Höhe, Halte an beiden Enden, fliegt, hebt sanft ab und landet sanft (`EASE`); null, wenn sie über eine Torplatte führt
 * oder neben dem Sitz in der Bucht kein Feld für Pünktchens Stein frei lässt. `tor`: die Fahrt des Ereignisses (Aufgabe
 * 14), nur hin, ohne Stein und ohne Warteplätze
 */
function airRoute(world: World, points: readonly Point[], radius = BEND, tor = false): RideRoute | null {
  const curve = roundPath(points, radius);
  const { path, arcs } = cellsAlong(curve);
  if (path.length < 2 || path.some(([x, y]) => world.cell(x, y).plate)) return null;
  const on = new Set(path.map((p) => key(...p)));
  const [home, out] = [path[0]!, path.at(-1)!];
  const stone = tor ? undefined : stoneAt(home, path[1]!, on);
  if (!tor && !stone) return null;
  const shed = stone ? [stone] : [];
  const keep = new Set([...circleOf(home), ...circleOf(out), ...path].map((p) => key(...p)));
  const r: RideRoute = {
    path,
    stops: { home, out },
    shed,
    seats: tor
      ? { home: [], out: [] }
      : { home: seatsAt(world, 'lava', home, keep), out: seatsAt(world, 'lichtung', out, keep) },
    on,
    solo: true, // ohne Zugtier: Am Halt belegt er nur sein Feld (dazu Pünktchens Stein in der Bucht)
    air: true,
    ease: EASE,
    seen: arcs, // Dauer und Tempo je Feld aus dem Bogen: im Bild gleichmäßig und so schnell, wie er aussieht
    ...(tor && { oneway: true as const }),
  };
  bends.set(r, { curve, arcs });
  return r;
}

const routes = new WeakMap<World, RideRoute | null>();

/**
 * Die Strecke des Glutballons in dieser Welt (je Welt einmal): vom Basaltkreis in der Bucht der Lava-Welt (`home`)
 * hinüber an den Rand der Bucht vor dem Steg, durch Steg, Gang und Tür neben der Torplatte vorbei, `FRONT` Reihen vor
 * die Bucht des Lavators und zum Basaltkreis am Portalstein der Lichtung (`out`). Undefined ohne gebaute Lava-Welt,
 * Lavator, Halt auf der Lichtung oder wenn sie über eine Torplatte führte
 */
export function ballonRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) routes.set(world, build(world));
  return routes.get(world) ?? undefined;
}

/**
 * Wegpunkte seiner Strecke: vom Basaltkreis in der Bucht quer bis vor den Gang (in der Reihe des Halts, so liegt die
 * Kurve in die Bucht ganz in der Bucht), durch Steg, Gang und Tür neben der Torplatte vorbei gerade bis zur Reihe der
 * Platte, `FRONT` Reihen vor die Bucht des Lavators und zum Basaltkreis am Portalstein (der letzte Punkt); null ohne
 * Lava-Welt, Halt oder Seite neben der Platte
 */
function wayOf(world: World): { way: Point[]; g: GatePlace } | null {
  const g = world.gates.get('lava');
  const field = lavaField(world);
  const stop = ballonStop(world);
  const u = g && sideOf(world, g);
  if (!g || !field || !stop || u === null || u === undefined) return null;
  const home = field(...LAVA.balloon.at);
  // erste Reihe der Bucht (`o` 1) auf der Seite, auf der er durch den Gang fliegt: so viele Reihen hinter der Tür
  const [m0, m1] = [field(0, 1), field(0, 2)];
  const depth = (m0[0] - g.mid[0]) * g.out[0] + (m0[1] - g.mid[1]) * g.out[1];
  // liegt die Welt neben dem Gang (Aufgabe 15, `Gang.aside`), um die Ecke ihres Stegs: so weit quer versetzt
  const side = (m0[0] - g.mid[0]) * perp(g)[0] + (m0[1] - g.mid[1]) * perp(g)[1];
  const bay = gateAt(g, depth, side + u);
  const row = (m1[0] - m0[0]) * g.out[0] + (m1[1] - m0[1]) * g.out[1]; // eine Reihe weiter in die Bucht
  const turn = add(bay, g.out, row * (LAVA.balloon.at[1] - 1)); // in der Reihe des Halts
  const land = plateRow(g, u);
  const front = add(land, g.out, -FRONT);
  // um die Ecke ohne `bay`: Er liegt auf der Geraden von `turn` zur Ecke, teilte sie aber, und der Bogen dort fände
  // nur das kurze Stück von der Mündung bis zum Querstück
  const corner = cornerOf(world, g, depth, side, u);
  return { way: [home, turn, ...(corner.length ? corner : [bay]), land, front, stop], g };
}

/**
 * Wegpunkte um die Ecke des Stegs einer gerückten Lava-Welt (quer um `side` neben dem Gang, Mündung in Reihe `depth`):
 * schräg über das Querstück des Stegs, von seinem Rand auf der Seite der Welt zum anderen Rand auf der des Gangs; leer
 * ohne Versatz. Das Querstück liegt dort, wo der Steg von der Mündung zurück endet (sein letztes Feld ist der Rand des
 * Querstücks, `GATE_HALF` vor dessen Mitte). Schräg, nicht über zwei rechte Winkel: Das Querstück ist oft nur 5 bis 8
 * Felder lang, zwei rechte Winkel darauf hätten nur Bögen mit Halbmesser 2,5 bis 4 (Knick je Bild über 6°); schräg
 * bleiben es über 6
 */
function cornerOf(world: World, g: GatePlace, depth: number, side: number, u: number): Point[] {
  if (!side) return [];
  let t = depth - 1;
  while (
    t > 0 &&
    world.cell(...gateAt(g, t - 1, side)).region === 'lava' &&
    !world.cell(...gateAt(g, t - 1, side)).solid
  )
    t--;
  const turn = t + GATE_HALF;
  return [gateAt(g, turn + GATE_HALF, side + u), gateAt(g, turn - GATE_HALF, u)];
}

function build(world: World): RideRoute | null {
  const w = wayOf(world);
  if (!w) return null;
  const { way } = w;
  return airRoute(world, way) ?? airRoute(world, [...way.slice(0, -1), world.homes.lichtung.bed, way.at(-1)!]); // um eine fremde Platte herum
}

/** Halbmesser, mit denen die Fahrt des Ereignisses versucht wird: erst wie sonst, dann enger (nie über eine Torplatte) */
const TOR_BENDS = [BEND, BEND / 2, 2] as const;
const tors = new WeakMap<World, Map<string, RideRoute | null>>();

/**
 * Die Fahrt des Ereignisses (Aufgabe 14, je Welt, Bett und Richtung einmal): vom Platz neben dem Bett der Gegend `bett`
 * zum Landeplatz am Vorfeld des Lavators, nur hin; `back`: gelandet von dort zurück an dieses Bett. Der erste Weg aus
 * `torWays`, der mit einem der Halbmesser `TOR_BENDS` über keine Torplatte führt; undefined ohne Weg
 */
export function torRoute(world: World, bett: RegionId, back = false): RideRoute | undefined {
  let all = tors.get(world);
  if (!all) tors.set(world, (all = new Map<string, RideRoute | null>()));
  const k = `${bett}/${back ? 'heim' : 'hin'}`;
  if (!all.has(k)) {
    let r: RideRoute | null = null;
    for (const way of torWays(world, bett))
      for (const radius of TOR_BENDS) r ??= airRoute(world, back ? [...way].reverse() : way, radius, true);
    all.set(k, r);
  }
  return all.get(k) ?? undefined;
}

/** Ist `r` eine Fahrt des Ereignisses (Aufgabe 14)? */
export const isTor = (r: RideRoute): boolean => !!r.oneway;

/** Halbmesser der Runde über der Lichtung auf der Festfahrt (Felder) */
export const LOOP_R = 5;
/** Wegpunkte der Runde je Vollkreis (alle 30°; gerundet mit `BEND` wird daraus fast ein Kreis) */
const LOOP_POINTS = 12;
/** So viele Wegpunkte der Spirale nach der Runde, enger werdend bis auf den Halt */
const SPIRAL_POINTS = 8;

/**
 * Wegpunkte der Runde um den Halt `stop`, von `from` her: tangential hinein (am Berührpunkt des Kreises mit Halbmesser
 * `LOOP_R` + 0,3, so liegt er auf den Feldern genau `LOOP_R` weit), einmal ganz herum in dieselbe Richtung, dann in
 * einer engen werdenden Spirale bis auf den Halt (der letzte Punkt)
 */
export function loopAround(from: Point, stop: Point): Point[] {
  const rad = LOOP_R + 0.3;
  const [dx, dy] = [from[0] - stop[0], from[1] - stop[1]];
  const d = Math.hypot(dx, dy);
  const toward = Math.atan2(dy, dx);
  const touch = d > rad + 1 ? Math.acos(rad / d) : 0;
  const at = (a: number, k = rad): Point => [stop[0] + k * Math.cos(a), stop[1] + k * Math.sin(a)];
  // Berührpunkt und Drehsinn: so, dass der Flug von `from` dort ohne Knick in den Kreis übergeht
  const a0 = toward + touch;
  const [tx, ty] = at(a0);
  const turn = Math.sign((tx - from[0]) * -Math.sin(a0) + (ty - from[1]) * Math.cos(a0)) || 1;
  const step = (2 * Math.PI * turn) / LOOP_POINTS;
  const ring = Array.from({ length: LOOP_POINTS + 1 }, (_, k) => at(a0 + k * step));
  const spiral = Array.from({ length: SPIRAL_POINTS - 1 }, (_, k) =>
    at(a0 + (LOOP_POINTS + k + 1) * step, (rad * (SPIRAL_POINTS - k - 1)) / SPIRAL_POINTS),
  );
  return [...ring, ...spiral, stop];
}

const feasts = new WeakMap<World, RideRoute | null>();
/**
 * Strecke der Festfahrt (Aufgabe 10, je Welt einmal): wie die Heimfahrt, nur dreht er vor dem Basaltkreis am Portalstein
 * eine Runde über der Lichtung (um den Kreis, Halbmesser `LOOP_R`, `loopAround`) und schwebt in einer Spirale ein;
 * dieselben Halte. Undefined, wenn die Runde über eine Torplatte führte: Dann fliegt er wie sonst
 */
export function feastRoute(world: World): RideRoute | undefined {
  if (!feasts.has(world)) {
    const w = wayOf(world);
    const way = w?.way.slice(0, -1);
    const stop = w?.way.at(-1);
    feasts.set(world, way && stop ? airRoute(world, [...way, ...loopAround(way.at(-1)!, stop)]) : null);
  }
  return feasts.get(world) ?? undefined;
}

const LAVA_REGION = REGIONS.find((r) => r.id === 'lava');
/**
 * Festfahrt (Aufgabe 10, wie Glitzis): die erste Heimfahrt aus der Bucht auf die Lichtung, nachdem die Lava-Leiste voll
 * ist (von jeder Art der Lava-Welt wohnt eines zu Hause, `full`); danach Stufe `fest` (gespeichert, Wimpel `glut`).
 * Zierde, nie Bedingung
 */
export const feastDue = (s: Pick<Rider, 'packs' | 'garden'>): boolean =>
  stageOf(s.packs, BALLON) !== 'fest' && !!LAVA_REGION?.animals.length && full(s, LAVA_REGION);

/**
 * Der Glutballon für die Fahr-Engine (`pack.rules.vehicle`): Strecke nur bei offenem Lavator; vom ersten Besuch an da
 * (`always`), nach der ersten Fahrt gemerkt (`gefahren`, `withRiddenAlways`): Der goldene Korbrand lockt dann nicht mehr.
 * Die erste Heimfahrt mit voller Lava-Leiste ist sein Fest (`feastDue`, mit Runde über der Lichtung, `feastRoute`)
 */
export const ballon: Vehicle = {
  spec: BALLON_SPEC,
  route(world, s) {
    if (torOn(s)) {
      // das Ereignis (Aufgabe 14): am Bett hin zum Vorfeld, gelandet zurück; nachts nicht am Bett (dort leuchten dann
      // Pünktchens fünf Punkte, morgens steht er da)
      const r = s as Partial<Rider> & Pick<Rider, 'packs'>;
      const bett = torBed(world, r);
      if (!bett || (r.sleeping && r.ride?.id !== BALLON)) return undefined;
      return torRoute(world, bett, ballonAtGate(s.packs));
    }
    if (!s.openGates.includes(BALLON_SPEC.gate)) return undefined;
    // die Festfahrt: solange sie läuft, sonst wenn sie fällig ist und die Figur in der Lava-Welt ist (von dort geht die
    // Heimfahrt los); die Fahr-Engine reicht den ganzen Zustand herein
    const { ride, garden, player } = s as Partial<Rider>;
    const fest =
      ride?.id === BALLON
        ? ride.feast
        : !!garden && !!player && world.realm(player.x, player.y) === 'lava' && feastDue({ packs: s.packs, garden });
    return (fest && feastRoute(world)) || ballonRoute(world);
  },
  feast: (s, world) => world.realm(s.player.x, s.player.y) === 'lava' && feastDue(s),
  // beim Ereignis: Beim Abheben merkt er sich das Bett, von dem er kommt (dorthin fliegt er gelandet zurück)
  depart(s, world) {
    const realm = world.realm(s.player.x, s.player.y); // noch am Sitz neben dem Bett
    if (torOn(s) && !ballonAtGate(s.packs) && BEDS.includes(realm) && realm !== punktBett(s.packs))
      s.packs = withPunktBett(s.packs, realm);
    return false;
  },
  asleep: (s) => torAsleep(s),
  landed(s) {
    // beim Ereignis steht er danach am Vorfeld bzw. wieder am Bett; seine erste Fahrt als Pendel kommt erst noch
    if (torOn(s)) s.packs = withBallonAt(s.packs, !ballonAtGate(s.packs));
    else s.packs = withRiddenAlways(s.packs, BALLON);
  },
};
