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
// Glitzerfeuer beginnt wie zu Fuß auf der Torplatte. Ab `offen` (nach dem Glitzerfeuer) ist er das Pendel (`pendelRoute`):
// zwischen seinem Wolkenkissen auf der Ankunftswolke (`home`) und dem auf der Lichtung am Wolken-Portalstein, in einer
// Linie mit Pfad und Tor (`out`), niedrig über die Lichtung, durch Tür und Gang hinauf. Die Halte an Schneebett und
// Grottenbett gibt es dann nicht mehr. Bei reduzierter Bewegung fliegt er in ruhigen Sprüngen; Töne bleiben.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi fliegt)

import { flightPath } from '../../../../lib/games/flight';
import { REGIONS, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WOLKEN } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { BESIDE, plateRow } from '../../mitwachsen-bay';
import { rank, withRidden } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import { standHeight, type GatePlace, type World } from '../../mitwachsen-world';
import { RIDE, cushionOf, dracheAt, dracheOf, saddled } from './mitwachsen-drache';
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
  const hover = bett === 'eis' ? 0 : HOVER;
  return (
    airRoute(world, [start, ...out, front, land], hover, true) ??
    airRoute(world, [start, ...out, world.homes.lichtung.bed, front, land], hover, true) // um eine fremde Platte herum
  );
}

/**
 * Halt des Pendels auf der Lichtung: sein Wolkenkissen am Wolken-Portalstein (`Portal.home`), in einer Linie mit Pfad
 * und Tor: das nächste begehbare Feld der Linie zur Plattform am Tor ab dem dritten (näher liegen Plattform und
 * Portalring), nie auf Plattform, Torplatte, Gleis oder Bahnsteig
 */
export function lichtungStop(world: World): Point | undefined {
  const portal = world.portals.get('wolken');
  if (!portal) return undefined;
  return flightPath([portal.home, portal.gate])
    .slice(3)
    .find(([x, y]) => {
      const c = world.cell(x, y);
      return stands(world, [x, y]) && world.realm(x, y) === 'lichtung' && !c.portal && !c.rail && !c.stop;
    });
}

/** Feld der Wolkenwelt [quer, vom Tor weg] ab der Mündung, aus dem Wolkenbett (es liegt an der Mitte der Kuschelwolke) */
export function wolkenAt(world: World, g: Pick<GatePlace, 'out'>): (u: number, o: number) => Point {
  const across: Point = g.out[0] ? [0, 1] : [1, 0]; // wie das Raster des Gangs (mitwachsen-world.ts)
  const bed = world.homes.wolken.bed;
  const [ku, ko] = WOLKEN.isles.kuschel.at;
  return (u, o) => add(add(bed, across, u - ku), g.out, o - ko);
}

const pendels = new WeakMap<World, RideRoute | null>();

/**
 * Das Pendel (ab `offen`, je Welt einmal): von seinem Kissen auf der Ankunftswolke (`home`) über den Wolkensteg, durch
 * Gang und Tür neben der Platte vorbei auf die Lichtung zu seinem Kissen am Wolken-Portalstein (`out`); undefined ohne
 * Wolkenwelt oder Platz
 */
export function pendelRoute(world: World): RideRoute | undefined {
  if (!pendels.has(world)) pendels.set(world, buildPendel(world));
  return pendels.get(world) ?? undefined;
}

function buildPendel(world: World): RideRoute | null {
  const w = world.gates.get('wolken');
  const stop = lichtungStop(world);
  const u = w && sideOf(world, w);
  if (!w || !stop || u === null || u === undefined) return null;
  const home = wolkenAt(world, w)(...CUSHION);
  if (world.realm(...home) !== 'wolken' || !stands(world, home)) return null;
  const points = [home, gateAt(w, w.deep, u), gateAt(w, 0, u), plateRow(w, u), add(plateRow(w, u), w.out, -3), stop];
  return (
    airRoute(world, points, 0, false) ??
    airRoute(world, [...points.slice(0, -1), world.homes.lichtung.bed, stop], 0, false)
  );
}

/**
 * Glitzi für die Fahr-Engine (`pack.rules.vehicle`): ab `offen` das Pendel, davor der erste Flug vom Bett, an dem er
 * liegt (`packs.wolken.bett`), solange ihn das Fahrzeug zeigt (`saddled`: wach und bereit mit Sattel auf dem Kissen, nicht
 * als Wesen unterwegs). Kein Fest (die Festfahrt kommt mit Lieferung 6). Nach der Landung des ersten Flugs steht er als
 * Bote neben der Figur, `gefahren` ist gemerkt
 */
export const drache: Vehicle = {
  spec: WOLKEN_SPEC,
  route(world, s) {
    const e = dracheOf(s.packs);
    if (e && rank(e.stage) >= rank('offen')) return pendelRoute(world);
    return saddled(s) && !s.openGates.includes('wolken')
      ? flightRoute(world, bettOf(s.packs) ?? 'lichtung')
      : undefined;
  },
  feast: () => false,
  landed(s, world, end) {
    const r = drache.route(world, s);
    if (!r?.oneway || end !== 'out') return;
    s.packs = withRidden(s.packs, RIDE);
    const w = world.gates.get('wolken')!; // ohne Wolkentor gibt es keinen Flug
    s.animals.push(dracheAt(r.stops.out, w.mid)); // wieder der Bote, neben der Figur in der Bucht
  },
};
