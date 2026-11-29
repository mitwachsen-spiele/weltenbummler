// Glitzi als Fahrzeug – rein, ohne DOM: was die Fahr-Engine über ihn wissen muss (`drache`, `WorldRules.vehicle` aus
// dem Welt-Paket der Wolkenwelt; Lieferung 4 des Plans docs/games/wolkenwelt.md, Teil A „Der erste Flug“ und „Nach der
// Öffnung“, Spike „Entwurf flight“). Die Figur sitzt im Sattel (Entscheidung des Vaters), gelenkt wird nie.
// Erster Flug (Stufe `bereit`, das Tor zu): Liegt er wach mit Sattel auf seinem Wolkenkissen am Bett (`saddled` in
// mitwachsen-drache.ts entscheidet, ob ihn Fahrzeug oder Bote zeigt), steigt ein neuer Druck oder Antippen ein; 2 s später
// fliegt er vom Kissen zur Bucht des Wolkentors, nur hin (`RideRoute.oneway`), und landet neben der Torplatte (Reihe der
// Platte, `BESIDE`). Die Strecke (`flightRoute`, je Welt und Bett einmal) ist ein Feldweg ohne Höhe (`flightPath`),
// gerechnet aus der Welt: vom Lichtungsbett und vom Höhlenbett erst senkrecht hinauf (`HOVER`, aus der Grotte wie ein
// Aufzug), aus dem Gletschertal zur Mündung seines Gangs, aus Gletschertal und Grotte durch die Tür neben der Platte ihres Tors vorbei, quer
// über die Lichtung vor die Bucht des Wolkentors und hinein. Über keine Torplatte (sonst sänke sie ein): Läge eine auf dem
// Weg, geht er über das Lichtungsbett. Er fliegt (`RideRoute.air`): Die Figur steht in den Regeln auf dem Feld unter ihm,
// auch über Felsring und fremden Gegenden; die Höhe kennt nur das Bild (mitwachsen-flight-look.ts). Nach der Landung
// (`landed`) ist er wieder der Bote, als Wesen neben der Figur (`gefahren` gemerkt: ab dann ohne Goldsaum am Sattel); das
// Glitzerfeuer beginnt wie zu Fuß auf der Torplatte. Ab `offen` (nach dem Glitzerfeuer) ist er Begleiter (#33,
// mitwachsen-drache.ts) und liegt am Bett, in dem zuletzt geschlafen wurde; von dort fliegt er nur hin (`buddyRoute`): von
// der Lichtung wie der erste Flug neben die Platte, dann durch Tür und Gang auf sein Wolkenkissen auf der Ankunftswolke,
// aus Gletschertal und Grotte wie der erste Flug bis neben die Platte, vom Wolkenbett umgekehrt durch Gang und Tür bis
// neben die Platte. Bei reduzierter Bewegung fliegt er in ruhigen Sprüngen; Töne bleiben.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi fliegt)

import { flightPath } from '../../../../lib/games/flight';
import { REGIONS, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WOLKEN } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { BESIDE, plateRow } from '../../mitwachsen-bay';
import { full } from '../../mitwachsen-guide';
import { stageOf, withRidden } from '../../mitwachsen-ride-save';
import type { RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import { standHeight, type GatePlace, type World } from '../../mitwachsen-world';
import { RIDE, buddy, cushionOf, dracheAt, dracheOf, saddled } from './mitwachsen-drache';
import { bettOf } from './mitwachsen-wolken-save';

/** Sein Eintrag in `RIDES` */
export const WOLKEN_SPEC = RIDES.find((r) => r.id === RIDE)!;
/** So viele Felder lang steigt er am Lichtungsbett und am Höhlenbett senkrecht auf (etwa 2 s) */
export const HOVER = 8;
/** So viele Felder vor der Bucht des Wolkentors schwenkt er auf die Landung ein (von außen, nie über die Platte) */
export const FRONT = 4;
/** Sein Wolkenkissen auf der Ankunftswolke [quer, vom Tor weg] (Halt des Pendels in der Wolkenwelt, gegenüber dem Klangstein) */
export const CUSHION = [-3, 4] as const;

const key = (x: number, y: number) => `${x},${y}`;
const add = (p: Point, d: Point, k: number): Point => [p[0] + d[0] * k, p[1] + d[1] * k];
/** quer zum Tor (wie `plateRow`: u wächst nach [−out.y, out.x]) */
const perp = (g: Pick<GatePlace, 'out'>): Point => [-g.out[1], g.out[0]];
/** Feld des Tors `g` bei Reihe `t` (0: Tür, positiv in den Gang, negativ zur Lichtung) und quer `u` */
const gateAt = (g: Pick<GatePlace, 'mid' | 'out'>, t: number, u: number): Point =>
  add(add(g.mid, g.out, t), perp(g), u);
const stands = (world: World, [x, y]: Point) => standHeight(world, [], x, y) !== null && !world.cell(x, y).plate;

/** Seite neben der Torplatte, auf der er landet (`BESIDE`, sonst die andere); null, wenn keine begehbar ist */
function sideOf(world: World, g: GatePlace): number | null {
  return [BESIDE, -BESIDE].find((u) => stands(world, plateRow(g, u))) ?? null;
}

/** Eine Strecke aus Wegpunkten: Feldweg ohne Höhe, Halte an beiden Enden, fliegt; null, wenn sie über eine Torplatte führt */
function airRoute(world: World, points: readonly Point[], hover: number, oneway: boolean): RideRoute | null {
  const path = flightPath(points, hover);
  if (path.length < 2 || path.some(([x, y]) => world.cell(x, y).plate)) return null;
  return {
    path,
    stops: { home: path[0]!, out: path.at(-1)! },
    shed: [],
    seats: { home: [], out: [] },
    on: new Set(path.map((p) => key(...p))),
    solo: true, // ohne Zugtier: Am Halt belegt er nur sein Feld
    air: true,
    ...(oneway && { oneway: true as const }),
  };
}

const flights = new WeakMap<World, Map<RegionId, RideRoute | null>>();

/**
 * Der erste Flug vom Wolkenkissen am Bett der Gegend `bett` zur Bucht des Wolkentors (je Welt und Bett einmal); undefined
 * ohne Wolkentor, Kissen oder Platz neben der Platte
 */
export function flightRoute(world: World, bett: RegionId): RideRoute | undefined {
  let all = flights.get(world);
  if (!all) flights.set(world, (all = new Map<RegionId, RideRoute | null>()));
  if (!all.has(bett)) all.set(bett, buildFlight(world, bett));
  return all.get(bett) ?? undefined;
}

function buildFlight(world: World, bett: RegionId): RideRoute | null {
  const way = wayOf(world, bett);
  if (!way) return null;
  const { points, hover } = way;
  return (
    airRoute(world, points, hover, true) ??
    airRoute(world, [...points.slice(0, -2), world.homes.lichtung.bed, ...points.slice(-2)], hover, true) // um eine fremde Platte herum
  );
}

/**
 * Wegpunkte des Flugs vom Kissen am Bett der Gegend `bett` bis neben die Torplatte des Wolkentors (die letzten zwei:
 * vor der Bucht, Landung), dazu wie lange er senkrecht steigt; null ohne Wolkentor, Kissen oder Platz neben der Platte
 */
function wayOf(world: World, bett: RegionId): { points: Point[]; hover: number; u: number; w: GatePlace } | null {
  const w = world.gates.get('wolken');
  const start = cushionOf(world, bett);
  const u = w && sideOf(world, w);
  if (!w || !start || u === null || u === undefined) return null;
  const land = plateRow(w, u);
  const front = add(land, w.out, -FRONT);
  // aus einer Welt hinter einem Tor: zur Mündung ihres Gangs, durch die Tür neben ihrer Platte, ein Stück auf die Lichtung
  const gate = REGIONS.find((r) => r.id === bett)?.behind;
  const g = gate && world.gates.get(gate);
  const side = g ? (sideOf(world, g) ?? BESIDE) : 0;
  // (aus der Grotte gleich zur Tür: senkrecht hinauf und über die Felsen, ihr Gang kann lang sein und biegen)
  const mouth = g && bett === 'eis' ? [gateAt(g, g.deep, 0)] : [];
  const out: Point[] = g ? [...mouth, gateAt(g, 0, side), plateRow(g, side), add(plateRow(g, side), g.out, -3)] : [];
  return { points: [start, ...out, front, land], hover: bett === 'eis' ? 0 : HOVER, u, w };
}

/** Feld der Wolkenwelt [quer, vom Tor weg] ab der Mündung, aus dem Wolkenbett (es liegt an der Mitte der Kuschelwolke) */
export function wolkenAt(world: World, g: Pick<GatePlace, 'out'>): (u: number, o: number) => Point {
  const across: Point = g.out[0] ? [0, 1] : [1, 0]; // wie das Raster des Gangs (mitwachsen-world.ts)
  const bed = world.homes.wolken.bed;
  const [ku, ko] = WOLKEN.isles.kuschel.at;
  return (u, o) => add(add(bed, across, u - ku), g.out, o - ko);
}

const buddies = new WeakMap<World, Map<RegionId, RideRoute | null>>();

/**
 * Der Flug als Begleiter (#33, ab `offen`, je Welt und Bett einmal), nur hin, vom Kissen am Bett, an dem er liegt
 * (`home`): von der Lichtung wie der erste Flug bis neben die Torplatte, dann durch Tür und Gang über den Wolkensteg zu
 * seinem Kissen auf der Ankunftswolke (`out`); aus Gletschertal und Grotte der erste Flug selbst, bis neben die Torplatte
 * (bis zur Ankunftswolke wären es bis 500 Felder, gut 45 s); vom Wolkenbett umgekehrt durch Gang und Tür bis neben die
 * Platte. Undefined ohne Wolkenwelt, Kissen oder Platz
 */
export function buddyRoute(world: World, bett: RegionId): RideRoute | undefined {
  let all = buddies.get(world);
  if (!all) buddies.set(world, (all = new Map<RegionId, RideRoute | null>()));
  if (!all.has(bett)) all.set(bett, buildBuddy(world, bett));
  return all.get(bett) ?? undefined;
}

function buildBuddy(world: World, bett: RegionId): RideRoute | null {
  const w = world.gates.get('wolken');
  const u = w && sideOf(world, w);
  if (!w || u === null || u === undefined) return null;
  const cloud = wolkenAt(world, w)(...CUSHION);
  if (world.realm(...cloud) !== 'wolken' || !stands(world, cloud)) return null;
  const land = plateRow(w, u);
  const gang = [gateAt(w, 0, u), gateAt(w, w.deep, u)];
  const bed = world.homes.lichtung.bed;
  if (bett === 'wolken') {
    const start = cushionOf(world, bett);
    return start ? airRoute(world, [start, ...gang.reverse(), land], 0, true) : null;
  }
  if (bett !== 'lichtung') return flightRoute(world, bett) ?? null;
  const way = wayOf(world, bett);
  if (!way) return null;
  const { points, hover } = way;
  return (
    airRoute(world, [...points, ...gang, cloud], hover, true) ??
    airRoute(world, [...points.slice(0, -2), bed, ...points.slice(-2), ...gang, cloud], hover, true)
  );
}

/** So viele Felder vor der Bucht des Wolkentors liegt die Mitte der Schleife der Festfahrt, so groß ist ihr Halbmesser */
export const LOOP_AT = 12;
export const LOOP_R = 6;

const WOLKEN_REGION = REGIONS.find((r) => r.id === 'wolken');
/**
 * Festfahrt (Lieferung 6, Plan Teil A „Nach der Öffnung“): der erste Heimflug vom Wolkenbett auf die Lichtung, nachdem
 * die Wolken-Leiste voll ist (von jeder Art der Wolkenwelt wohnt eines zu Hause, `full`), bei Stufe `offen`; danach
 * Stufe `fest` (gespeichert, für den Begleiter dasselbe wie `offen`). Zierde, nie Bedingung
 */
export const feastDue = (s: Pick<Rider, 'packs' | 'garden'>): boolean =>
  bettOf(s.packs) === 'wolken' && stageOf(s.packs, RIDE) === 'offen' && !!WOLKEN_REGION && full(s, WOLKEN_REGION);

const feasts = new WeakMap<World, RideRoute | null>();
/**
 * Strecke der Festfahrt (je Welt einmal): vom Kissen am Wolkenbett durch Gang und Tür wie der Heimflug, dann eine
 * Schleife über die Lichtung vor der Bucht des Wolkentors (Mitte `LOOP_AT` Felder davor, Halbmesser `LOOP_R`) und von
 * außen neben die Torplatte; undefined, wenn sie nicht passt (über eine Torplatte): dann fliegt er wie sonst
 */
export function feastRoute(world: World): RideRoute | undefined {
  if (!feasts.has(world)) {
    const w = world.gates.get('wolken');
    const u = w && sideOf(world, w);
    const start = cushionOf(world, 'wolken');
    let r: RideRoute | null = null;
    if (w && start && u !== null && u !== undefined) {
      const land = plateRow(w, u);
      const mid = add(land, w.out, -LOOP_AT);
      const [a, b] = [w.out, perp(w)];
      const loop = [
        add(mid, a, LOOP_R),
        add(mid, b, LOOP_R),
        add(mid, a, -LOOP_R),
        add(mid, b, -LOOP_R),
        add(mid, a, LOOP_R),
      ];
      const front = add(land, w.out, -FRONT);
      r = airRoute(world, [start, gateAt(w, w.deep, u), gateAt(w, 0, u), ...loop, front, land], 0, true);
    }
    feasts.set(world, r);
  }
  return feasts.get(world) ?? undefined;
}

/**
 * Glitzi für die Fahr-Engine (`pack.rules.vehicle`), nur solange ihn das Fahrzeug zeigt (`saddled`: wach und bereit mit
 * Sattel auf dem Kissen am Bett, an dem er liegt, `packs.wolken.bett`, nicht als Wesen unterwegs): vor dem Glitzerfeuer
 * der erste Flug zum Wolkentor, als Begleiter (ab `offen`, Tor offen) der Flug zur Wolkenwelt bzw. vom Wolkenbett auf
 * die Lichtung (`buddyRoute`). Der erste Heimflug vom Wolkenbett mit voller Wolken-Leiste ist sein Fest (`feastDue`,
 * mit Schleife über die Lichtung, `feastRoute`). Nach der Landung steht er als Wesen neben der Figur (beim ersten Flug
 * ist `gefahren` gemerkt)
 */
export const drache: Vehicle = {
  spec: WOLKEN_SPEC,
  route(world, s) {
    if (!saddled(s)) return undefined;
    const open = s.openGates.includes('wolken');
    const bett = bettOf(s.packs) ?? 'lichtung';
    // die Festfahrt: solange sie läuft, sonst wenn sie fällig ist (die Fahr-Engine reicht den ganzen Zustand herein)
    const { ride, garden } = s as Partial<Rider>;
    const fest =
      bett === 'wolken' && (ride?.id === RIDE ? ride.feast : !!garden && feastDue({ packs: s.packs, garden }));
    if (buddy(dracheOf(s.packs))) return open ? (fest && feastRoute(world)) || buddyRoute(world, bett) : undefined;
    return open ? undefined : flightRoute(world, bett);
  },
  feast: (s) => feastDue(s),
  landed(s, world, end) {
    const r = drache.route(world, s);
    if (!r?.oneway || end !== 'out') return;
    s.packs = withRidden(s.packs, RIDE);
    const w = world.gates.get('wolken')!; // ohne Wolkentor gibt es keinen Flug
    s.animals.push(dracheAt(r.stops.out, w.mid)); // wieder als Wesen, neben der Figur (in der Bucht bzw. am Ziel)
  },
};
