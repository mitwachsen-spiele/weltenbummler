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
// mitwachsen-drache.ts) und liegt am Bett, an dem er zuletzt war (`packs.wolken.bett`); von dort fliegt er nur hin
// (`buddyRoute`), seit #47 von Bett zu Bett: von der Lichtung wie der erste Flug vor die Bucht, neben die Platte, durch
// Tür und Gang bis auf sein Kissen neben dem Wolkenbett, vom Wolkenbett umgekehrt durch Gang und Tür, vor die Bucht und
// auf sein Kissen am Lichtungsbett (so wie Zug und Schlitten bis in die Lichtung fahren); seit #52 aus Gletschertal und
// Grotte ebenso bis auf sein Kissen am Wolkenbett (gerade über die Felsen, wo alles erkundet und offen ist, sonst durch
// die Tür seiner Welt, mitwachsen-flight-way.ts; Rückfall: Lichtungsbett, dort fliegt er gleich weiter). Nach der Landung an einem Kissen übernimmt er dieses Bett (`withBett`); die
// Figur steigt zur Seite des Betts ab (`exit`), und er liegt sofort wieder mit Sattel auf dem Kissen (#73: gleich wieder
// losfliegen; ein gehaltener Pfeil steigt nie ein, Antippen erst 3 s nach dem Aussteigen (`tapCalm`), wer aus Versehen
// aufsitzt, steigt in den ersten 2 s mit einem Pfeil wieder ab). Bei reduzierter Bewegung fliegt er in ruhigen Sprüngen; Töne bleiben.
// Seit #96 (Lava-Welt, Aufgabe 5): Hat Pünktchen „Komm mit“ gesagt und ist das Lavator noch zu (`lavaTrip`, liest nur
// `packs.lava.punkt` des Pakets der Lava-Welt), fliegt er von jedem Bett Kind und Pünktchen (vorn auf seinem Hals, Bild in
// mitwachsen-flight-look.ts) zum Vorfeld des Lavators (`lavaRoute`: wie seine Flüge von Bett zu Bett hinaus auf die
// Lichtung, dann vor die Plattenreihe) und steht nach der Landung als Wesen neben der Figur. Dieser Flug ist nie sein
// Fest: Ist es zugleich fällig, bleibt es für einen späteren Heimflug vom Wolkenbett.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi fliegt)

import { flightPath } from '../../../../lib/games/flight';
import { REGIONS, keyInPlay, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WOLKEN } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { BESIDE, plateRow, rowOf } from '../../mitwachsen-bay';
import { freeNear } from '../../mitwachsen-free';
import { full } from '../../mitwachsen-guide';
import { stageOf, withRidden } from '../../mitwachsen-ride-save';
import type { RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import type { GatePlace, World } from '../../mitwachsen-world';
import { RIDE, SHUTTLE, buddy, cushionOf, dracheAt, dracheOf, saddled } from './mitwachsen-drache';
import { AFAR, add, gateAt, glides, perp, sideOf } from './mitwachsen-flight-way';
import { bettOf, withBett } from './mitwachsen-wolken-save';
import { key } from '../../mitwachsen-ride-kit';

/** Sein Eintrag in `RIDES` */
export const WOLKEN_SPEC = RIDES.find((r) => r.id === RIDE)!;
/** So viele Felder lang steigt er am Lichtungsbett und am Höhlenbett senkrecht auf (etwa 2 s) */
export const HOVER = 8;
/** So viele Felder vor der Bucht des Wolkentors schwenkt er auf die Landung ein (von außen, nie über die Platte) */
export const FRONT = 4;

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

const buddies = new WeakMap<World, Map<string, RideRoute | null>>();

/**
 * Der Flug als Begleiter (#33, ab `offen`, je Welt, Bett und Weg einmal), nur hin, vom Kissen am Bett, an dem er liegt
 * (`home`), seit #47 von Bett zu Bett: von der Lichtung wie der erste Flug vor die Bucht und neben die Torplatte, dann
 * durch Tür und Gang bis auf sein Kissen neben dem Wolkenbett (`out`); vom Wolkenbett umgekehrt durch Gang und Tür, neben
 * der Platte vorbei und vor der Bucht hinaus auf sein Kissen am Lichtungsbett (`land`, `front`, Kissen; der Ersatzweg um
 * eine fremde Torplatte herum über das Lichtungsbett, wie hin). Seit #52 aus Gletschertal und Grotte ebenso bis aufs
 * Kissen am Wolkenbett: mit `straight` gerade über die Felsen an die Tür des Wolkentors (mitwachsen-flight-way.ts, nur
 * über Erkundetes und offene Gegenden), sonst wie der erste Flug durch die Tür seiner Welt vor die Bucht, dann durch
 * Tür und Gang; geht beides nicht (eine Torplatte im Weg), als Rückfall aufs Kissen am Lichtungsbett. Undefined ohne
 * Wolkenwelt, Kissen oder Platz
 */
export function buddyRoute(world: World, bett: RegionId, straight = false): RideRoute | undefined {
  let all = buddies.get(world);
  if (!all) buddies.set(world, (all = new Map<string, RideRoute | null>()));
  const k = straight && AFAR.includes(bett) ? `${bett}/gerade` : bett;
  if (!all.has(k)) all.set(k, buildBuddy(world, bett, straight));
  return all.get(k) ?? undefined;
}

function buildBuddy(world: World, bett: RegionId, straight: boolean): RideRoute | null {
  const w = world.gates.get('wolken');
  const u = w && sideOf(world, w);
  const [home, cloud] = [cushionOf(world, 'lichtung'), cushionOf(world, 'wolken')];
  if (!w || u === null || u === undefined || !home || !cloud) return null;
  const land = plateRow(w, u);
  const front = add(land, w.out, -FRONT);
  const gang = [gateAt(w, 0, u), gateAt(w, w.deep, u)];
  const bed = world.homes.lichtung.bed;
  if (bett === 'wolken') {
    const back = [cloud, ...gang.reverse(), land, front];
    return airRoute(world, [...back, home], 0, true) ?? airRoute(world, [...back, bed, home], 0, true);
  }
  if (!AFAR.includes(bett))
    return (
      airRoute(world, [home, front, land, ...gang, cloud], HOVER, true) ??
      airRoute(world, [home, bed, front, land, ...gang, cloud], HOVER, true)
    );
  // aus Gletschertal und Grotte (#52): gerade über die Felsen, sonst durch die Tür seiner Welt, sonst zur Lichtung
  const way = wayOf(world, bett);
  if (!way) return null;
  const { points, hover } = way;
  const out = points.slice(0, -2); // bis vor die Bucht seiner Welt
  return (
    (straight ? airRoute(world, [points[0]!, ...gang, cloud], hover, true) : null) ??
    airRoute(world, [...points, ...gang, cloud], hover, true) ??
    airRoute(world, [...out, bed, front, land, ...gang, cloud], hover, true) ??
    airRoute(world, [...out, home], hover, true)
  );
}

/**
 * Fliegt er gerade Kind und Pünktchen zum Vorfeld des Lavators (#96, Lava-Welt Aufgabe 5)? Pünktchen hat „Komm mit“
 * gesagt (`packs.lava.punkt`, Stufe `bereit`, nicht seit dem Abend schlafend; Format in
 * worlds/lava/mitwachsen-lava-save.ts, hier nur gelesen, die Pakete importieren einander nicht), sein Schlüssel ist im
 * Spiel (nur mit dem Schalter `LAVA_LIVE`) und das Lavator zu
 */
export function lavaTrip(s: { packs: Readonly<Record<string, unknown>>; openGates: readonly string[] }): boolean {
  const lava = s.packs.lava as { punkt?: { stage?: unknown; schlaeft?: unknown } } | undefined;
  const p = typeof lava === 'object' && lava !== null ? lava.punkt : undefined;
  const open = s.openGates as Parameters<typeof keyInPlay>[1];
  return p?.stage === 'bereit' && p.schlaeft !== true && !open.includes('lava') && keyInPlay('lava', open);
}

/** So viele Felder hinter dem Ende der Plattenreihe landet er (Pünktchen klopft am Feld davor) */
export const LAVA_LAND = 2;
const lavaFlights = new WeakMap<World, Map<string, RideRoute | null>>();

/**
 * Der Flug zum Vorfeld des Lavators (#96, je Welt, Bett und Weg einmal), nur hin, vom Kissen am Bett, an dem er liegt:
 * von der Lichtung senkrecht hinauf und vor die Plattenreihe; vom Wolkenbett durch Gang und Tür des Wolkentors hinaus;
 * aus Gletschertal und Grotte durch die Tür ihrer Welt (wie der erste Flug), dann quer über die Lichtung vor die Reihe.
 * Er landet auf dem nächsten freien Feld der Lichtung `LAVA_LAND` Felder hinter ihrem Ende (nie auf einer Torplatte),
 * von der Lichtung her (`FRONT`). Ersatzweg um eine fremde Torplatte herum über das Lichtungsbett. Undefined ohne
 * Lavator, Kissen oder Platz
 */
export function lavaRoute(world: World, bett: RegionId): RideRoute | undefined {
  let all = lavaFlights.get(world);
  if (!all) lavaFlights.set(world, (all = new Map<string, RideRoute | null>()));
  if (!all.has(bett)) all.set(bett, buildLavaFlight(world, bett));
  return all.get(bett) ?? undefined;
}

function buildLavaFlight(world: World, bett: RegionId): RideRoute | null {
  const g = world.gates.get('lava');
  const start = cushionOf(world, bett);
  if (!g || !start) return null;
  const nobody = { sleeping: true, player: { x: NaN, y: NaN }, animals: [], openGates: [] };
  const ok = (x: number, y: number) => {
    const c = world.cell(x, y);
    return world.realm(x, y) === 'lichtung' && !c.plate && !c.rail && !c.portal;
  };
  const land = freeNear(nobody, world, rowOf(g, LAVA_LAND + 1).at(-1)!, ok);
  if (!land) return null;
  const tail = [add(land, g.out, -FRONT), land];
  const bed = world.homes.lichtung.bed;
  if (bett === 'lichtung')
    return airRoute(world, [start, ...tail], HOVER, true) ?? airRoute(world, [start, bed, ...tail], HOVER, true);
  if (bett === 'wolken') {
    const w = world.gates.get('wolken');
    const u = w && sideOf(world, w);
    if (!w || u === null || u === undefined) return null;
    const out = [start, gateAt(w, w.deep, u), gateAt(w, 0, u), plateRow(w, u), add(plateRow(w, u), w.out, -FRONT)];
    return airRoute(world, [...out, ...tail], 0, true) ?? airRoute(world, [...out, bed, ...tail], 0, true);
  }
  const way = wayOf(world, bett);
  if (!way) return null;
  const out = way.points.slice(0, -2); // bis vor die Bucht seiner Welt
  return (
    airRoute(world, [...out, ...tail], way.hover, true) ?? airRoute(world, [...out, bed, ...tail], way.hover, true)
  );
}

/**
 * Das Bett, an dessen Kissen eine Strecke endet (#47: Lichtung oder Wolkenwelt; seit #52 Wolkenwelt auch aus Gletschertal
 * und Grotte); undefined, wenn sie neben der Torplatte endet (der erste Flug)
 */
export function bedOfStop(world: World, r: RideRoute): RegionId | undefined {
  const [x, y] = r.stops.out;
  return SHUTTLE.find((b) => {
    const c = cushionOf(world, b);
    return !!c && c[0] === x && c[1] === y;
  });
}

/**
 * Wohin die Figur am Kissen absteigt (`Vehicle.exit`, #47): auf die Seite zum Bett, weg vom Kissen (Glitzi steht dann
 * nie zwischen ihr und dem Bett, und ein Pfeil weiter in Flugrichtung fliegt nicht zurück); die Felder um das Kissen,
 * die näher am Bett liegen als das Kissen selbst, das nächste zuerst. Leer, wenn die Strecke nicht an einem Kissen endet
 */
export function exitsAt(world: World, r: RideRoute): Point[] {
  const goal = bedOfStop(world, r);
  if (!goal) return [];
  const [sx, sy] = r.stops.out;
  const bed = world.homes[goal].bed;
  const far = (x: number, y: number) => Math.hypot(x - bed[0], y - bed[1]);
  const ring: Point[] = [];
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (dx || dy) ring.push([sx + dx, sy + dy]);
  return ring
    .filter(([x, y]) => far(x, y) < far(sx, sy) && world.cell(x, y).deco !== 'bed')
    .sort(
      (a, b) =>
        Math.max(Math.abs(a[0] - sx), Math.abs(a[1] - sy)) - Math.max(Math.abs(b[0] - sx), Math.abs(b[1] - sy)) ||
        far(...a) - far(...b),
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
 * Schleife über die Lichtung vor der Bucht des Wolkentors (Mitte `LOOP_AT` Felder davor, Halbmesser `LOOP_R`) und, wie
 * der Heimflug seit #47, auf sein Kissen am Lichtungsbett (Ersatzweg über das Lichtungsbett); undefined, wenn sie nicht
 * passt (über eine Torplatte): dann fliegt er wie sonst
 */
export function feastRoute(world: World): RideRoute | undefined {
  if (!feasts.has(world)) {
    const w = world.gates.get('wolken');
    const u = w && sideOf(world, w);
    const start = cushionOf(world, 'wolken');
    const home = cushionOf(world, 'lichtung');
    let r: RideRoute | null = null;
    if (w && start && home && u !== null && u !== undefined) {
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
      const way = [start, gateAt(w, w.deep, u), gateAt(w, 0, u), ...loop];
      const bed = world.homes.lichtung.bed;
      r = airRoute(world, [...way, home], 0, true) ?? airRoute(world, [...way, bed, home], 0, true);
    }
    feasts.set(world, r);
  }
  return feasts.get(world) ?? undefined;
}

/**
 * Glitzi für die Fahr-Engine (`pack.rules.vehicle`), nur solange ihn das Fahrzeug zeigt (`saddled`: wach und bereit mit
 * Sattel auf dem Kissen am Bett, an dem er liegt, `packs.wolken.bett`, nicht als Wesen unterwegs): vor dem Glitzerfeuer
 * der erste Flug zum Wolkentor, als Begleiter (ab `offen`, Tor offen) der Flug von Bett zu Bett (`buddyRoute`). Der
 * erste Heimflug vom Wolkenbett mit voller Wolken-Leiste ist sein Fest (`feastDue`, mit Schleife über die Lichtung,
 * `feastRoute`). Nach dem ersten Flug steht er als Wesen neben der Figur (`gefahren` gemerkt); als Begleiter an einem
 * Kissen übernimmt er dieses Bett, erst nachdem die Strecke gerechnet ist (sonst gäbe `route` schon die Strecke vom
 * neuen Bett), und liegt sofort wieder mit Sattel dort (#73)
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
    if (buddy(dracheOf(s.packs))) {
      if (!open) return undefined;
      // Pünktchen hat „Komm mit“ gesagt: von jedem Bett zum Vorfeld des Lavators (#96), nie als Fest (das bleibt für
      // einen späteren Heimflug fällig); gibt es den Flug nicht, wie immer von Bett zu Bett, ebenfalls ohne Fest
      if (lavaTrip(s)) return lavaRoute(world, bett) ?? buddyRoute(world, bett, glides(world, bett));
      return (fest && feastRoute(world)) || buddyRoute(world, bett, glides(world, bett));
    }
    return open ? undefined : flightRoute(world, bett);
  },
  // Fest und Flug zum Lavator schließen einander aus: Erst fliegt er mit Pünktchen zum Vorfeld (#96)
  feast: (s) => !lavaTrip(s) && feastDue(s),
  exit(s, world, end) {
    const r = end === 'out' && buddy(dracheOf(s.packs)) ? drache.route(world, s) : undefined;
    return r ? exitsAt(world, r) : [];
  },
  landed(s, world, end) {
    const r = drache.route(world, s);
    if (!r?.oneway || end !== 'out') return;
    const pal = buddy(dracheOf(s.packs));
    s.packs = withRidden(s.packs, RIDE);
    const w = world.gates.get('wolken')!; // ohne Wolkentor gibt es keinen Flug
    const goal = pal ? bedOfStop(world, r) : undefined; // erst die Strecke, dann das neue Bett
    // wieder als Wesen, neben der Figur (in der Bucht des Wolkentors, am Vorfeld des Lavators zum Lavator gewandt)
    const toward = world.gates.get('lava') && lavaTrip(s) ? world.gates.get('lava')!.mid : w.mid;
    if (!goal) return void s.animals.push(dracheAt(r.stops.out, toward));
    // am Kissen des neuen Betts (auch der Rückfall aus Gletschertal und Grotte, #52): Er liegt gleich wieder mit Sattel
    // dort, die Figur steht mit ihm am Bett und kann sofort weiterfliegen (#73)
    s.packs = withBett(s.packs, goal);
  },
};
