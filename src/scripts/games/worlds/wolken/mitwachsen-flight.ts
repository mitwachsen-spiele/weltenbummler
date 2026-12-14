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
// Seit #96 Aufgabe 14 fliegt er Kind und Pünktchen nicht mehr zum Lavator (das macht der Glutballon der Lava-Welt);
// den Weg aus Gletschertal und Grotte hinaus teilt er mit ihm (`wayOut` in mitwachsen-way-out.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi fliegt)

import { SLOW_WIDTH, capsOf, flyLine, nearestOf, rememberBend, type Faults } from '../../../../lib/games/bend';
import { flightPath } from '../../../../lib/games/flight';
import { REGIONS, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WOLKEN } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { plateRow } from '../../mitwachsen-bay';
import { full } from '../../mitwachsen-guide';
import { stageOf, withRidden } from '../../mitwachsen-ride-save';
import type { RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import type { GatePlace, World } from '../../mitwachsen-world';
import { RIDE, SHUTTLE, buddy, cushionOf, dracheAt, dracheOf, saddled } from './mitwachsen-drache';
import { AFAR, add, gateAt, glides, sideOf } from './mitwachsen-flight-way';
import { wayOut } from '../../mitwachsen-way-out';
import { bettOf, withBett } from './mitwachsen-wolken-save';
import { spechtWaits } from '../../mitwachsen-specht-save';
import { key } from '../../mitwachsen-ride-kit';

/** Sein Eintrag in `RIDES` */
export const WOLKEN_SPEC = RIDES.find((r) => r.id === RIDE)!;
/** So viele Felder lang steigt er am Lichtungsbett und am Höhlenbett senkrecht auf (etwa 2 s) */
export const HOVER = 8;
/** So viele Felder vor der Bucht des Wolkentors schwenkt er auf die Landung ein (von außen, nie über die Platte) */
export const FRONT = 4;

/** So weit (Felder je Bild) fliegt er bei vollem Tempo (`RideSpec.pace` je Takt, zwei Bilder je Takt), für `paced` */
const STEP = (WOLKEN_SPEC.pace ?? 1) / 2;
/** Über so viele Felder fliegt er sanft an und landet sanft (`RideRoute.ease`, #175 D6) */
export const EASE = 3;

/**
 * Wo ein Flug über die Treppe `stair` auf dem Bogen nicht passt (für `bendLine`, #175 D6): ein Feld unter dem Bogen ist
 * eine Torplatte (sie sänke ein) oder fest (Fels, Wand), ohne dass die Treppe selbst darüber führt (so bleibt er im Gang
 * und schneidet keine Ecke über die Felsen; gerade über die Felsen fliegt er nur, wo die Treppe es tut)
 */
export function airFaults(world: World, stair: readonly Point[]): Faults {
  const own = new Set(stair.map((p) => key(...p)));
  return (pts, _curve, path) =>
    path.flatMap(([x, y]) => {
      const c = world.cell(x, y);
      return c.plate || (c.solid && !own.has(key(x, y))) ? [nearestOf(pts, x, y)] : [];
    });
}

/**
 * Eine Strecke aus Wegpunkten (#175 D6: auf dem gemeinsamen Bogen-Modul, `flyLine`): die Treppe durch die Wegpunkte
 * (`flightPath`) geschwungen wie beim Traktor, die Felder darunter ohne Höhe, `hover` Felder senkrechter Aufstieg am
 * Anfang, Halte an beiden Enden, sanft an und ab, in engen Kurven langsamer, fliegt; null, wenn sie über eine Torplatte
 * führt
 */
function airRoute(
  world: World,
  points: readonly Point[],
  hover: number,
  oneway: boolean,
  narrow?: readonly [number, number],
): RideRoute | null {
  const stair = flightPath(points);
  if (stair.length < 2 || stair.some(([x, y]) => world.cell(x, y).plate)) return null;
  // `narrow`: zwischen diesen Wegpunkten (die Schleife der Festfahrt) schmal geglättet, sonst würde sie viel kleiner
  const at = (k: number) => flightPath(points.slice(0, k + 1)).length - 1;
  const span = narrow && ([at(narrow[0]), at(narrow[1])] as const);
  const cap = span && capsOf(stair.length, (i) => i >= span[0] && i <= span[1]).map((c) => Math.max(LOOP_WIN, c));
  const f = flyLine(stair, airFaults(world, stair), { hover, step: STEP, ...(cap && { cap }) });
  if (!f) return null;
  const { path } = f;
  const r: RideRoute = {
    path,
    stops: { home: path[0]!, out: path.at(-1)! },
    shed: [],
    seats: { home: [], out: [] },
    on: new Set(path.map((p) => key(...p))),
    solo: true, // ohne Zugtier: Am Halt belegt er nur sein Feld
    air: true,
    ease: EASE,
    seen: f.seen, // Dauer und Tempo je Feld aus dem Bogen: im Bild gleichmäßig, in engen Kurven langsamer
    ...(f.slow.length && { slow: { at: f.slow, width: SLOW_WIDTH, low: f.low } }),
    ...(oneway && { oneway: true as const }),
  };
  return rememberBend(r, { curve: f.curve, arcs: f.arcs }); // auf dem gemeinsamen Bogen-Modul (#175 D6)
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
  // (aus der Grotte gleich zur Tür: senkrecht hinauf und über die Felsen, ihr Gang kann lang sein und biegen)
  const out = wayOut(world, bett);
  if (!out) return null;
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

const feet = new WeakMap<World, RideRoute | null>();
/**
 * Zum Fuß der Treppe (#147 Aufgabe 9, Sonderfall Wolkenbett): Wartet morgens der Traktor mit dem alten Specht der
 * Wald-Welt (`spechtWaits`), fliegt Glitzi das Kind vom Kissen am Wolkenbett wie heim durch Gang und Tür, neben der
 * Platte vorbei, aber nur bis vor die Bucht des Wolkentors (das Ende des Wegs hinaus, `wayOut`): Dort wartet der
 * Traktor, und Glitzi steht als Wesen neben dem Kind (wie nach dem ersten Flug) und fährt mit. Je Welt einmal;
 * undefined ohne Wolkentor, Kissen oder Weg
 */
export function footRoute(world: World): RideRoute | undefined {
  if (!feet.has(world)) {
    const w = world.gates.get('wolken');
    const u = w && sideOf(world, w);
    const cloud = cushionOf(world, 'wolken');
    const foot = wayOut(world, 'wolken')?.at(-1);
    feet.set(
      world,
      w && u !== null && u !== undefined && cloud && foot
        ? airRoute(world, [cloud, gateAt(w, w.deep, u), gateAt(w, 0, u), plateRow(w, u), foot], 0, true)
        : null,
    );
  }
  return feet.get(world) ?? undefined;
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
/** So breit (Felder je Seite) glättet das Bogen-Modul die Schleife höchstens (`bendLine`, sonst `WINDOW` 8) */
const LOOP_WIN = 3;
/** So weit (Bogenmaß) liegen die Wegpunkte auf der Schleife höchstens auseinander */
const LOOP_STEP = Math.PI / 6;

/**
 * Wegpunkte der Schleife um `mid` (Halbmesser `r`, auf Felder gerundet) zwischen `from` und `to` (#175 D6, statt der
 * Raute bis dahin): von `from` her tangential hinein, einmal ganz herum und weiter, bis die Tangente zu `to` zeigt, dort
 * hinaus; der Drehsinn, mit dem es kürzer ist. So fliegt er ohne Haken hinein und hinaus
 */
export function loopWay(from: Point, mid: Point, r: number, to: Point): Point[] {
  const on = (a: number): [number, number] => [mid[0] + r * Math.cos(a), mid[1] + r * Math.sin(a)];
  /** Berührpunkt der Tangente durch `p` (Winkel), an dem er im Drehsinn `turn` von `p` weg (`away`) oder zu `p` hin fliegt */
  const touch = (p: Point, turn: number, away: boolean) => {
    const [dx, dy] = [p[0] - mid[0], p[1] - mid[1]];
    const d = Math.hypot(dx, dy);
    const phi = Math.atan2(dy, dx);
    const c = d > r ? Math.acos(r / d) : Math.PI / 2;
    const fits = (a: number) => {
      const [tx, ty] = on(a);
      const dot = -Math.sin(a) * turn * (tx - p[0]) + Math.cos(a) * turn * (ty - p[1]);
      return away ? dot > 0 : dot < 0;
    };
    return [phi + c, phi - c].find(fits) ?? phi + c;
  };
  const ways = [1, -1].map((turn) => {
    const a0 = touch(from, turn, true);
    const a1 = touch(to, turn, false);
    const extra = ((((a1 - a0) * turn) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return { turn, a0, total: 2 * Math.PI + extra };
  });
  const { turn, a0, total } = ways[0]!.total <= ways[1]!.total ? ways[0]! : ways[1]!;
  const n = Math.ceil(total / LOOP_STEP);
  const out: Point[] = [];
  for (let k = 0; k <= n; k++) {
    const [x, y] = on(a0 + (turn * total * k) / n);
    const p: Point = [Math.round(x), Math.round(y)];
    if (!out.length || p[0] !== out.at(-1)![0] || p[1] !== out.at(-1)![1]) out.push(p);
  }
  return out;
}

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
 * Schleife über die Lichtung vor der Bucht des Wolkentors (Mitte `LOOP_AT` Felder davor, Halbmesser `LOOP_R`, seit #175
 * D6 ein Kreis, tangential hinein und hinaus, `loopWay`) und, wie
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
      const front = add(land, w.out, -FRONT);
      const bed = world.homes.lichtung.bed;
      // wie heim neben der Platte vorbei bis vor die Bucht, dann die Schleife tangential hinein und hinaus, zum Kissen
      // (Ersatzweg: zum Lichtungsbett, dann zum Kissen)
      for (const tail of [[home], [bed, home]]) {
        const loop = loopWay(front, mid, LOOP_R, tail[0]!);
        const way = [start, gateAt(w, w.deep, u), gateAt(w, 0, u), land, front, ...loop, ...tail];
        r ??= airRoute(world, way, 0, true, [5, 4 + loop.length]);
      }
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
      // vom Wolkenbett zum Traktor am Fuß der Treppe, solange der alte Specht wartet (#147 Aufgabe 9)
      if (bett === 'wolken' && spechtWaits(s.packs, s.openGates)) return footRoute(world);
      return (fest && feastRoute(world)) || buddyRoute(world, bett, glides(world, bett));
    }
    return open ? undefined : flightRoute(world, bett);
  },
  feast: (s) => feastDue(s),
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
    // wieder als Wesen, neben der Figur in der Bucht des Wolkentors, zum Tor gewandt; als Begleiter am Fuß der Treppe
    // (#147 Aufgabe 9, `footRoute`): Er bleibt Begleiter und steigt mit in den Traktor
    if (!goal) return void s.animals.push({ ...dracheAt(r.stops.out, w.mid), ...(pal && { buddy: true as const }) });
    // am Kissen des neuen Betts (auch der Rückfall aus Gletschertal und Grotte, #52): Er liegt gleich wieder mit Sattel
    // dort, die Figur steht mit ihm am Bett und kann sofort weiterfliegen (#73)
    s.packs = withBett(s.packs, goal);
  },
};
