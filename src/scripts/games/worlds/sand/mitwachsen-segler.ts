// Der Sandsegler, das Pendel der Wüstenwelt (#217 Aufgabe 9, Entwurf „Das Fahrzeug: der Sandsegler“) – rein, ohne DOM:
// seine Halte, seine Strecke und was die Fahr-Engine über ihn wissen muss (`segler`, `WorldRules.vehicle` aus dem
// Welt-Paket der Wüste). Ein flacher Holzwagen auf drei Ballonrädern mit gestreiftem Segel pendelt zwischen seinem Halt
// in der Oase (`home`, `haltSpots`: im Kreis der Portale ums Zeltbett, außerhalb der Wiese, nicht auf der Sandspur,
// nicht neben Gleis und Halt der Dattelbahn; unter den ersten Plätzen der mit den weitesten Kurven, `bestOf`) und dem
// Halt am Portalstein der Wüste auf der Lichtung (`out`, `seglerStop`: wie Glutballon und Traktor zuerst auf der Linie
// vom Portalstein zum Tor, „Stein, Fahrzeug und Pfad in einer Linie“, außerhalb des Kreises der Portalsteine, weg vom
// Basaltkreis des Glutballons, von Strecke, Halt und Warteplätzen des Schlittens und vom Halt des Traktors, `fleetOf`).
// Er fährt auf dem Boden (nicht `air`): vom Halt in der Oase über die Sandspur und durch den Gang, gerade durch den
// Sandsteinbogen neben der Torplatte vorbei (`lanesOf`; über die Platte nie) und den Weltpfad entlang; wie er den Weg über
// die Felder findet, glättet und wo er langsamer fährt, steht in mitwachsen-segler-weg.ts. So fährt er in weiten Bögen
// wie der Traktor, sanft an- und abfahrend (`RideRoute.ease`), gleichmäßig in den Halt bremsend (`RideRoute.even`), so
// schnell wie Schlitten und Zug (`pace` 0,8 in `RIDES`), in engen Kurven langsamer, hin wie zurück (`RideRoute.both`),
// ohne feste Dauer. Vom ersten Besuch an steht er an beiden Halten (`RideSpec.always`), sobald das Sandtor offen ist;
// Glitzi sitzt vorn am Mast im Ausguck-Korb (`RideSpec.perch`). Nach der ersten Fahrt merkt der Spielstand `gefahren`
// (`withRiddenAlways`): Der goldene Rand am Tritt lockt nicht mehr. Gelenkt wird er nie.
// Die Fahrt der Öffnung von jedem Bett (Aufgabe 10) baut auf `seglerTor` (mitwachsen-segler-tor.ts) und dem Halt in der
// Oase hier.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import { settleBoth } from '../../../../lib/games/bend-settle';
import { AROUND, boxOf, rememberBend, tightest } from '../../../../lib/games/bend';
import type { Curve } from '../../../../lib/games/curve';
import { speedFrom } from '../../../../lib/games/ramp';
import type { GateId, Point } from '../../../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { BESIDE } from '../../mitwachsen-bay';
import { PLATE_ROW } from '../../mitwachsen-plate';
import { platformCells } from '../../mitwachsen-portal';
import { key } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import { sledOnLichtung } from '../../mitwachsen-ride-sled';
import { CIRCLE, STANDS, STOP_REACH, portalStand } from '../../mitwachsen-ride-stand';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { GatePlace, World } from '../../mitwachsen-world';
import { line } from '../../mitwachsen-worldpath';
import {
  BOX,
  GATE,
  bendOf,
  lichtungRoad,
  padOf,
  paced,
  reedRoad,
  roadOf,
  sharpAt,
  steps,
  treeFrom,
  type Road,
} from './mitwachsen-segler-weg';

/**
 * Über so viele Felder vor und nach einer engen Stelle wird er weich langsamer und wieder schneller (`RideRoute.slow`,
 * `dip`): weiter als die gewöhnlichen `SLOW_WIDTH`, so ändert sich sein Tempo vor einer engen Kurve im Gang je Bild
 * kaum (gemessen in Seed 2026 mit `SLOW_WIDTH` 0,093 Felder je Bild mehr oder weniger, über der Grenze 0,08)
 */
export const SOFT_WIDTH = 8;

/** Seine Kennung */
export const SEGLER: RideId = 'segler';
/** Sein Eintrag in `RIDES` */
export const SEGLER_SPEC = RIDES.find((r) => r.id === SEGLER)!;
/** Über so viele Felder fährt er sanft an und hält sanft (`RideRoute.ease`; gleichmäßig gebremst, `RideRoute.even`) */
export const EASE = 8;
/** Halt in der Oase: so weit (Luftlinie) vom Zeltbett, im Kreis der Portale und außerhalb der Wiese */
export const HALT_RING = { from: 8.5, to: 11.5 } as const;
/** Feste Warteplätze je Halt für folgende Tiere, höchstens so weit (Schachbrett) vom Sitz */
export const SEATS = 8;
const SEAT_REACH = 6;
/**
 * So weit (Halbmesser, Felder) sollen seine Kurven mindestens sein (Entwurf: „in weiten Bögen“; wie die runden Spuren,
 * `ROUND` im Bogen-Modul). Wo es so nicht geht (enger Gang, Felsen vor dem Tor), nimmt er die weiteste Strecke
 */
export const WIDE_BEND = 3;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/**
 * Ist p ein Platz für einen Halt des Seglers: 3 × 3 befahrbar, ganz eben (alle neun Felder auf der Höhe des Sitzes: Wagen
 * und Halteplatz liegen flach auf ihr, ein Feld eine Stufe höher verdeckte die Räder, eins tiefer ließe den Platz
 * schweben), kein Wasser daneben? `road`, `step`: Weg und erlaubte Stufe eines anderen Fahrzeugs (der Traktor hält
 * eben bis auf eine Stufe, `traktorTries`)
 */
function padFree(world: World, p: Point, road: Road = roadOf(world), step = 0): boolean {
  const h = road.h(...p);
  return padOf(p).every(
    ([x, y]) =>
      road.ok(x, y) &&
      Math.abs(road.h(x, y) - h) <= step &&
      [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => world.cell(x + dx, y + dy).ground !== 'water')),
  );
}

type Fleet = { near: Set<string>; stops: Point[] };
/** So viele Plätze versucht der Traktor für seinen Halt auf der Lichtung höchstens (`STOP_TRIES` in mitwachsen-traktor.ts) */
export const TRAKTOR_TRIES = 6;
const bases = new WeakMap<World, Fleet>();
/**
 * Was auf der Lichtung den Fahrzeugen gehört, die der Traktor schon meidet (je Welt einmal, wie `fleetOf` beim Traktor):
 * `near` die Stellplätze am Portalstein (`portalStand`, `STANDS`: der Glutballon auf seinem Basaltkreis) samt einem Feld
 * Abstand, dazu Strecke, Halt und Warteplätze des Schlittens (`sledOnLichtung`); `stops` die Sitze ihrer Halte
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

/**
 * Der Traktor der Wald-Welt hält am Portalstein des Waldes nach derselben Regel wie der Segler (Stein, Fahrzeug und Pfad
 * in einer Linie, `findStops` mit dem Tor `wald`). Die Pakete kennen einander nicht, darum rechnet der Segler seinen
 * Halt hier nach: Der Traktor weiß nichts vom Segler, so rückt er nie, der Segler weicht ihm aus
 */
export const TRAKTOR_GATE: GateId = 'wald';

const traktors = new WeakMap<World, Point[]>();
/**
 * Die Plätze, die der Traktor für seinen Halt auf der Lichtung versucht (je Welt einmal), in seiner Reihenfolge: dieselbe
 * Regel wie `traktorStop` in mitwachsen-traktor.ts (`stopTries`, eben bis auf eine Stufe), mit seinem Weg auf der
 * Lichtung (`lichtungRoad` mit offenem Tor im Spechtbaum) und dem, was er meidet (`baseOf`). Sein Halt ist der erste,
 * von dem seine Strecke geht (#199), meist der erste. Welcher es ist, weiß nur sein Paket; darum meidet der Segler sie
 * alle (`fleetOf`). Geprüft gegen `traktorStop` über Seeds 1–100 und die großen Seeds des Traktors
 */
export function traktorTries(world: World): Point[] {
  let out = traktors.get(world);
  if (!out) {
    const base = baseOf(world);
    const road = lichtungRoad(world, TRAKTOR_GATE);
    traktors.set(
      world,
      (out = findStops(
        world,
        TRAKTOR_GATE,
        (q) => base.near.has(key(...q)),
        TRAKTOR_TRIES,
        (p) => padFree(world, p, road, 1),
      )),
    );
  }
  return out;
}

const others = new WeakMap<World, Fleet>();
/**
 * Was auf der Lichtung anderen Fahrzeugen gehört (je Welt einmal): was der Traktor meidet (`baseOf`), dazu für jeden
 * Platz, den der Traktor für seinen Halt versucht (`traktorTries`; welcher es wird, weiß nur sein Paket), Halt und
 * Strohballen (sein Platz 3 × 3 samt zwei Feldern Abstand) und ein Feld zu beiden Seiten der Linie von dort zu seinem
 * Tor (dort fährt er ab). Gleis und Bahnsteige liegen im Feld, die meidet er ohnehin (`drivable`)
 */
function fleetOf(world: World): Fleet {
  let fleet = others.get(world);
  if (!fleet) {
    const base = baseOf(world);
    fleet = { near: new Set(base.near), stops: [...base.stops] };
    const g = world.gates.get(TRAKTOR_GATE);
    for (const at of g ? traktorTries(world) : []) {
      fleet.stops.push(at);
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) fleet.near.add(key(at[0] + dx, at[1] + dy));
      for (const p of line(at, g!.mid)) for (const q of padOf(p)) fleet.near.add(key(...q));
    }
    others.set(world, fleet);
  }
  return fleet;
}

/** Gehört p einem anderen Fahrzeug (`fleetOf`)? Dort stehen Halt und Warteplätze des Seglers nicht */
const otherStands = (world: World, [x, y]: Point): boolean => fleetOf(world).near.has(key(x, y));

/** So viele Plätze für den Halt auf der Lichtung versucht er höchstens, bis eine Strecke geht */
const STOP_TRIES = 6;
const stops = new WeakMap<World, Point[]>();

/**
 * Halt auf der Lichtung (je Welt einmal) am Portalstein der Wüste, wie Glutballon und Traktor (Stein, Fahrzeug und Pfad
 * in einer Linie): zuerst auf der Linie vom Portalstein zum Tor bis `STOP_REACH` weit das erste freie Feld, sonst so nah
 * wie möglich am Stein, höchstens `STOP_REACH` weit, sonst doppelt so weit. Frei: ein Platz 3 × 3 auf der Lichtung,
 * außerhalb der Wiese und des Kreises der Portalsteine (`portalRing` + 2 ums Bett), keine Plattform, nichts, was einem
 * anderen Fahrzeug gehört (`fleetOf`, auch dem Traktor). Findet er von dort keine Strecke, der Halt seiner Strecke.
 * Undefined ohne Tor, Portal oder Platz
 */
export function seglerStop(world: World): Point | undefined {
  return seglerRoute(world)?.stops.out ?? stopTries(world)[0];
}

function stopTries(world: World): Point[] {
  let out = stops.get(world);
  if (!out)
    stops.set(
      world,
      (out = findStops(
        world,
        GATE,
        (q) => otherStands(world, q),
        STOP_TRIES,
        (p) => padFree(world, p),
      )),
    );
  return out;
}

/**
 * Plätze für einen Halt am Portalstein des Tors `gate` auf der Lichtung, in der Reihenfolge der Regel (`seglerStop`),
 * höchstens `tries`; `taken`: Felder, die einem anderen Fahrzeug gehören; `free`: ist der Platz frei (`padFree`)?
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

/** Liegt ein Feld neben Gleis, Rinne oder Halt eines anderen Fahrzeugs der Wüste (Dattelbahn, Dünenrutsche)? */
function besideRide(world: World, [x, y]: Point): boolean {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const c = world.cell(x + dx, y + dy);
      if (c.ride || c.deco === 'dattelhalt') return true;
    }
  return false;
}

/**
 * Plätze für den Halt in der Oase (je Welt einmal), die nächsten am Zeltbett zuerst: im Kreis der Portale ums Bett
 * (`HALT_RING`), ein Platz 3 × 3 in der Wüste, der Sitz nicht auf der Sandspur (dort läuft das Kind vom Gang zum Bett
 * und stiege sonst beim Vorbeigehen ein), kein Feld neben Gleis oder Halt der Dattelbahn; bei Gleichstand nach x, dann y
 */
export function haltSpots(world: World): Point[] {
  const home = world.homes.sand;
  if (!home || world.realm(...home.bed) !== 'sand') return [];
  const [bx, by] = home.bed;
  const out: { p: Point; d: number }[] = [];
  const r = Math.ceil(HALT_RING.to);
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      const p: Point = [bx + dx, by + dy];
      if (d < HALT_RING.from || d > HALT_RING.to) continue;
      if (world.cell(...p).ground === 'path' || !padOf(p).every((q) => world.realm(...q) === 'sand')) continue;
      if (padFree(world, p) && !padOf(p).some((q) => besideRide(world, q))) out.push({ p, d });
    }
  out.sort((a, b) => a.d - b.d || a.p[0] - b.p[0] || a.p[1] - b.p[1]);
  return out.map((o) => o.p);
}

/**
 * Feste Warteplätze an einem Halt: Wohnplätze der Gegend bis `SEAT_REACH` vom Sitz, nicht auf `keep` und auf nichts, was
 * einem anderen Fahrzeug gehört (`fleetOf`); auf der Lichtung nur, die seinem Sitz näher liegen als dem Halt jedes
 * anderen Fahrzeugs (dort warten dessen Tiere); die nächsten zuerst
 */
function seatsAt(world: World, realm: 'sand' | 'lichtung', at: Point, keep: ReadonlySet<string>): Point[] {
  const theirs = realm === 'lichtung' ? [...fleetOf(world).stops, ...railStops(world, at, 2 * SEAT_REACH + 2)] : [];
  const near = (reach: number) =>
    world
      .spotsOf(realm)
      .filter(
        (p) =>
          cheb(p, at) <= reach &&
          cheb(p, at) > 1 &&
          !keep.has(key(...p)) &&
          !otherStands(world, p) &&
          !besideRide(world, p) &&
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

/** So viele Reihen hinter der Tür beginnt seine Spur durchs Tor höchstens: am Ende des Gangs, wie beim Traktor */
export const LANE_IN = 40;
/** So viele Reihen vor der Torplatte endet sie (höchstens, auf der Lichtung) */
export const LANE_OUT = 2;

/** Feld des Tors `g` bei Reihe `t` (0: Tür, positiv in den Gang, negativ zur Lichtung) und quer `u` (wie `plateRow`) */
export const gateAt = (g: Pick<GatePlace, 'mid' | 'out'>, t: number, u: number): Point => [
  g.mid[0] + g.out[0] * t - g.out[1] * u,
  g.mid[1] + g.out[1] * t + g.out[0] * u,
];

/**
 * Seine Spuren durch den Sandsteinbogen, vom Gang zur Lichtung, je Seite der Torplatte eine: gerade neben ihr vorbei
 * (quer `BESIDE`, wie Glutballon, Schlitten und Traktor; über die Torplatte fährt er nie), vom Ende des Gangs (`LANE_IN`)
 * bis `LANE_OUT` Reihen vor der Platte. Geht es nicht so tief im Gang (eine Stufe, ein Ding), beginnt sie weiter vorn;
 * vor der Platte endet sie früher, wo etwas im Weg ist, mindestens eine Reihe vor ihr. `road`: wo er fährt (sonst das
 * Pendel)
 */
export function lanesOf(world: World, g: GatePlace, road: Road = roadOf(world)): Point[][] {
  const out: Point[][] = [];
  for (const u of [BESIDE, -BESIDE])
    for (let a = Math.min(LANE_IN, g.deep - 1); a >= 1; a--) {
      const cells: Point[] = [];
      for (let t = a; t >= -(PLATE_ROW + LANE_OUT); t--) {
        const p = gateAt(g, t, u);
        if (cells.length ? !steps(world, cells.at(-1)!, p, road) : !road.ok(...p)) break;
        cells.push(p);
      }
      if (cells.length < a + PLATE_ROW + 2) continue; // nicht an der Platte vorbei: weniger tief in den Gang
      out.push(cells);
      break;
    }
  return out;
}

/** So viele Felder fährt er an jedem Halt gerade an und ab */
export const STUB = 3;
/** Richtung des geraden Stücks: zu dem Feld so weit den Weg entlang */
const AIM = 6;

/**
 * Gerades Stück am Halt `at`, vom Halt weg (der Halt zuerst): in der der Richtung zu `toward` nächsten der acht
 * Richtungen, in der `STUB` Felder befahrbar sind; sonst nur der Halt
 */
export function stubOf(world: World, at: Point, toward: Point, road = roadOf(world)): Point[] {
  const aim = Math.atan2(toward[1] - at[1], toward[0] - at[0]);
  const turn = ([dx, dy]: readonly [number, number]) =>
    Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aim), Math.cos(Math.atan2(dy, dx) - aim)));
  for (const d of [...AROUND].sort((a, b) => turn(a) - turn(b))) {
    const cells: Point[] = [at];
    for (let i = 1; i <= STUB; i++) cells.push([at[0] + d[0] * i, at[1] + d[1] * i]);
    const ok = cells.every(
      (p, i) =>
        !i ||
        (steps(world, cells[i - 1]!, p, road) &&
          (!d[0] ||
            !d[1] ||
            (steps(world, cells[i - 1]!, [p[0], cells[i - 1]![1]], road) &&
              steps(world, cells[i - 1]!, [cells[i - 1]![0], p[1]], road)))),
    );
    if (ok) return cells;
  }
  return [at];
}

const routes = new WeakMap<World, RideRoute | null>();

/**
 * Die Strecke des Sandseglers in dieser Welt (je Welt einmal): vom Halt in der Oase (`home`) über die Sandspur, durch
 * Gang und Sandsteinbogen neben der Torplatte vorbei und den Weltpfad entlang zum Halt am Portalstein auf der Lichtung
 * (`out`). Undefined ohne gebaute Wüste, Tor, Halt oder Weg
 */
export function seglerRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) routes.set(world, build(world));
  return routes.get(world) ?? undefined;
}

/** So viele Plätze in der Oase versucht er je Spur durchs Tor (die mit dem kürzesten Weg zuerst) */
const TRIES = 6;

type Try = { r: RideRoute; radius: number; cost: number };
/** Ein Bogen über Feldern (`bendOf`) */
type Bent = { curve: Curve; path: Point[]; arcs: number[] };

/**
 * Die beste Strecke unter den Versuchen: unter denen mit weiten Kurven (`WIDE_BEND`) die kürzeste, sonst die mit den
 * weitesten Kurven (bei Gleichstand die kürzere)
 */
function bestOf(all: readonly Try[]): RideRoute | null {
  const wide = all.filter((t) => t.radius >= WIDE_BEND);
  if (wide.length) return [...wide].sort((a, b) => a.cost - b.cost)[0]!.r;
  return [...all].sort((a, b) => b.radius - a.radius || a.cost - b.cost)[0]?.r ?? null;
}

function build(world: World): RideRoute | null {
  const g = world.gates.get(GATE);
  if (!g || !world.homes.sand?.bed || world.realm(...world.homes.sand.bed) !== 'sand') return null;
  // zur Not auch über Schilf (`reedRoad`), erst wenn zu keinem Halt eine Strecke ohne geht
  for (const road of [roadOf(world), reedRoad(world)]) {
    if (!lanesOf(world, g, road).length) continue;
    for (const out of stopTries(world)) {
      const r = buildTo(world, g, out, road);
      if (r) return r;
    }
  }
  return null;
}

/** Die beste Strecke zum Halt `out` auf der Lichtung (null, wenn keine geht) */
function buildTo(world: World, g: GatePlace, out: Point, road: Road): RideRoute | null {
  const bed = world.homes.sand.bed;
  const spots = haltSpots(world);
  const tries: Try[] = [];
  for (const lane of lanesOf(world, g, road)) {
    // Lichtung: von der Spur zum Halt am Portalstein, das gerade Stück dort in die Richtung, aus der der Weg kommt
    const lichtung = treeFrom(world, lane.at(-1)!, boxOf([lane.at(-1)!, out], BOX), undefined, road);
    const toOut = lichtung.to(out);
    if (!toOut.length) continue;
    const outStub = stubOf(world, out, toOut[Math.max(0, toOut.length - 1 - AIM)]!, road);
    const tail = lichtung.to(outStub.at(-1)!);
    if (!tail.length) continue;
    // Wüste: von der Spur (im Gang) zu den Plätzen in der Oase; die nächsten zuerst
    const sand = treeFrom(world, lane[0]!, boxOf([lane[0]!, bed], Math.ceil(HALT_RING.to) + BOX), undefined, road);
    const near = spots.filter((p) => sand.cost(p) < Infinity).sort((a, b) => sand.cost(a) - sand.cost(b));
    for (const home of near.slice(0, TRIES)) {
      const fromHome = sand.to(home).reverse();
      const homeStub = stubOf(world, home, fromHome[Math.min(fromHome.length - 1, AIM)]!, road);
      const head = sand.to(homeStub.at(-1)!).reverse();
      if (!head.length) continue;
      const grid = [
        ...homeStub,
        ...head.slice(1),
        ...lane.slice(1),
        ...tail.slice(1),
        ...outStub.slice(0, -1).reverse(),
      ];
      if (new Set(grid.map((p) => key(...p))).size !== grid.length) continue; // er kreuzt seinen eigenen Weg nie
      const bend = bendOf(world, grid, road);
      if (!bend) continue;
      const r = routeOf(world, home, out, bend);
      if (r) tries.push({ r, radius: tightest(bend.curve), cost: sand.cost(home) + lichtung.cost(out) });
    }
  }
  return bestOf(tries);
}

/** Die Strecke aus dem Bogen `bend` zwischen den Halten `home` und `out` */
function routeOf(world: World, home: Point, out: Point, { curve, path, arcs }: Bent): RideRoute | undefined {
  if (path.length < 2) return undefined;
  const on = new Set(path.map((p) => key(...p)));
  const keep = new Set([...padOf(home), ...padOf(out), ...path].map((p) => key(...p)));
  const slow = sharpAt(curve, arcs);
  const seen = paced(curve, arcs, slow, EASE);
  // dreht er sich trotz `paced` und dem Langsamer an den engen Stellen hin oder heim je Bild mehr als `TURN` (eine
  // Treppe im engen Gang), dort langsamer, Bild für Bild abgetastet wie der Traktor (`settleBoth`)
  const settled = settleBoth(curve, arcs, slow, {
    speed: speedFrom(SEGLER_SPEC, path.length - 1, seen),
    ease: EASE,
    seen,
    width: SOFT_WIDTH,
  });
  const r: RideRoute = {
    path,
    stops: { home, out },
    shed: [],
    seats: { home: seatsAt(world, 'sand', home, keep), out: seatsAt(world, 'lichtung', out, keep) },
    on,
    ease: EASE,
    even: true, // bremst gleichmäßig in den Halt wie der Zug, ohne Kriechen am Ende (#217 Aufgabe 1, aus #210 J1)
    seen, // Dauer und Tempo je Feld aus dem Bogen: im Bild gleichmäßig, in engen Kurven langsamer (`paced`)
    ...((slow.length || settled) && { slow: { at: slow, width: SOFT_WIDTH, ...settled } }),
    both: true, // langsam in jeder engen Kurve, hin wie zurück
  };
  rememberBend(r, { curve, arcs });
  return r;
}

/**
 * Der Sandsegler für die Fahr-Engine (`pack.rules.vehicle`): Strecke nur bei offenem Sandtor, vom ersten Besuch an da
 * (`always`), nach der ersten Fahrt gemerkt (`gefahren`, `withRiddenAlways`). Mit ihm ist die Wüste fest mit der
 * Lichtung verbunden (`links`, bei offenem Sandtor; die Fahrt der Öffnung kommt mit Aufgabe 10)
 */
export const segler: Vehicle = {
  spec: SEGLER_SPEC,
  links: (s) => s.openGates.includes(GATE),
  route: (world, s) => (s.openGates.includes(GATE) ? seglerRoute(world) : undefined),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, SEGLER);
  },
};
