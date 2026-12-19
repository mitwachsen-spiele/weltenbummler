// Der Traktor, das Pendel der Wald-Welt (#147 Aufgabe 7, Entwurf B „Das Fahrzeug zur Lichtung: der Traktor“) – rein,
// ohne DOM: seine Halte, seine Strecke und was die Fahr-Engine über ihn wissen muss (`traktor`, `WorldRules.vehicle` aus
// dem Welt-Paket der Wald-Welt). Ein kleiner grüner Traktor mit niedrigem Anhänger pendelt zwischen seinem Halt am
// Waldbett (`home`, `haltSpots`: im Kreis der Portale ums Waldbett, außerhalb der Wiese, nicht auf dem Waldweg, mit
// Raum ringsum; `bestOf`: mit Kurven, die weit genug sind, so nah am Futtertrog wie möglich, `NEAR_TROUGH`) und dem
// Halt am Portalstein des Waldes auf der Lichtung (`out`, `traktorStop`: wie der Glutballon zuerst auf der Linie vom
// Portalstein zum Tor, „Stein, Fahrzeug und Pfad in einer Linie“, außerhalb des Kreises der Portalsteine, weg vom
// Basaltkreis des Glutballons und von Strecke, Halt und Warteplätzen des Schlittens, `fleetOf`). Daneben steht ein
// Strohballen (`RideRoute.shedOut`, fest wie eine Wand: der „Hofplatz“), nie dort, wo der Traktor ankommt.
// Er fährt auf dem Boden (nicht `air`): vom Halt am Waldbett über den Waldweg, gerade durch das Tor im Spechtbaum neben
// der Baumscheibe vorbei (`lanesOf`) und den Weltpfad entlang; wie er den Weg über die Felder findet, glättet und wo er
// langsamer fährt, steht in mitwachsen-traktor-weg.ts. So fährt er geschwungen wie Glutballon und Gondel, sanft an- und
// abfahrend (`RideRoute.ease`), so schnell wie Schlitten und Zug (`pace` 0,8 in `RIDES`), in engen Kurven langsamer, hin
// wie zurück (`RideRoute.both`), ohne feste Dauer. Vom ersten Besuch an steht er an beiden Halten (`RideSpec.always`),
// sobald das Tor im Spechtbaum offen ist; Glitzi sitzt vorn auf der Bordwand (`RideSpec.perch`). Nach der ersten Fahrt
// merkt der Spielstand `gefahren` (`withRiddenAlways`): Die goldene Bordwand lockt nicht mehr, und im Futtertrog am
// Waldbett liegen Beeren aus dem Korb (Bild: mitwachsen-traktor-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Traktor)

import type { Curve } from '../../../../lib/games/curve';
import { settleBoth } from '../../../../lib/games/bend-settle';
import { speedFrom } from '../../../../lib/games/ramp';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { BESIDE } from '../../mitwachsen-bay';
import { PLATE_ROW } from '../../mitwachsen-plate';
import { platformCells } from '../../mitwachsen-portal';
import { key } from '../../mitwachsen-ride-kit';
import { sledOnLichtung } from '../../mitwachsen-ride-sled';
import { CIRCLE, STANDS, STOP_REACH, portalStand } from '../../mitwachsen-ride-stand';
export { STOP_REACH };
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import { spechtOf, withSpecht } from '../../mitwachsen-specht-save';
import { holdOf, torAsleep, torBed, torOn, torRoute } from './mitwachsen-traktor-tor';
import { line } from '../../mitwachsen-worldpath';
import type { GatePlace, World } from '../../mitwachsen-world';
import {
  AROUND,
  BOX,
  GATE,
  SLOW_WIDTH,
  WIDE,
  bendOf,
  boxOf,
  rememberBend,
  drivable,
  reedRoad,
  roadOf,
  type Road,
  heightAt,
  padOf,
  paced,
  sharpAt,
  steps,
  tightest,
  treeFrom,
} from './mitwachsen-traktor-weg';
export { traktorBend, type Bend } from './mitwachsen-traktor-weg';

/** Seine Kennung */
export const TRAKTOR: RideId = 'traktor';
/** Sein Eintrag in `RIDES` */
export const TRAKTOR_SPEC = RIDES.find((r) => r.id === TRAKTOR)!;
/** Über so viele Felder fährt er sanft an und hält sanft (`RideRoute.ease`) */
export const EASE = 8;
/** Halt am Waldbett: so weit (Luftlinie) vom Bett, im Kreis der Portale und außerhalb der Wiese */
export const HALT_RING = { from: 8.5, to: 11.5 } as const;
/** Feste Warteplätze je Halt für folgende Tiere, höchstens so weit (Schachbrett) vom Sitz */
export const SEATS = 8;
const SEAT_REACH = 6;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Ist p ein Platz für einen Halt: 3 × 3 befahrbar, eben bis auf eine Stufe, kein Wasser daneben? */
function padFree(world: World, p: Point): boolean {
  const h = heightAt(world, ...p);
  return padOf(p).every(
    ([x, y]) =>
      drivable(world, x, y) &&
      Math.abs(heightAt(world, x, y) - h) <= 1 &&
      [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => world.cell(x + dx, y + dy).ground !== 'water')),
  );
}

/** Ringsum zwei Felder Platz (5 × 5 befahrbar): Dort schwenkt er am Halt ohne Enge herum */
const roomy = (world: World, [x, y]: Point) => {
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (!drivable(world, x + dx, y + dy)) return false;
  return true;
};

const others = new WeakMap<World, { near: Set<string>; stops: Point[] }>();
/**
 * Was auf der Lichtung anderen Fahrzeugen gehört (je Welt einmal): `near` die Stellplätze am Portalstein (`portalStand`,
 * `STANDS`: der Glutballon auf seinem Basaltkreis) samt einem Feld Abstand, dazu Strecke, Halt und Warteplätze des
 * Schlittens (`sledOnLichtung`, die nur sein Paket ins Bild setzt); `stops` die Sitze ihrer Halte auf der Lichtung (auch
 * die Bahnsteige der Höhlenbahn, `Cell.stop`, sucht `seatsAt` selbst). Gleis und Bahnsteige liegen im Feld, die meidet
 * er ohnehin (`drivable`)
 */
function fleetOf(world: World): { near: Set<string>; stops: Point[] } {
  let fleet = others.get(world);
  if (!fleet) {
    fleet = { near: new Set(), stops: [] };
    for (const gate of STANDS) {
      const at = gate === GATE ? undefined : portalStand(world, gate);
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
    others.set(world, fleet);
  }
  return fleet;
}

/** Gehört p einem anderen Fahrzeug (`fleetOf`)? Dort stehen Halt, Strohballen und Warteplätze des Traktors nicht */
const otherStands = (world: World, [x, y]: Point): boolean => fleetOf(world).near.has(key(x, y));

/** So viele Plätze für den Halt auf der Lichtung versucht er höchstens (`stopTries`), bis eine Strecke geht */
const STOP_TRIES = 6;
const stops = new WeakMap<World, Point[]>();

/**
 * Halt auf der Lichtung (je Welt einmal) am Portalstein des Waldes, wie der Glutballon am Portalstein der Lava (Stein,
 * Fahrzeug und Pfad in einer Linie): zuerst auf der Linie vom Portalstein zum Tor bis `STOP_REACH` weit das erste
 * freie Feld, sonst so nah wie möglich am Stein, höchstens `STOP_REACH` weit, sonst doppelt so weit. Frei: ein Platz
 * 3 × 3 auf der Lichtung (Sitz, Traktor, Strohballen), außerhalb der Wiese und des Kreises der Portalsteine
 * (`portalRing` + 2 ums Bett), keine Plattform. Findet er von dort keine Strecke, der Halt seiner Strecke (`build`
 * versucht die nächsten Plätze, `stopTries`). Undefined ohne Tor, Portal oder Platz
 */
export function traktorStop(world: World): Point | undefined {
  return traktorRoute(world)?.stops.out ?? stopTries(world)[0];
}

/**
 * Plätze für den Halt auf der Lichtung (je Welt einmal), in der Reihenfolge der Regel von `traktorStop`: die freien auf
 * der Linie vom Portalstein zum Tor, dann die übrigen nach Abstand zum Stein bis `STOP_REACH`, dann bis doppelt so weit.
 * Der erste ist der Halt; die weiteren versucht `build` nur, wenn von ihm keine Strecke geht (#199: in einer Welt von
 * etwa 300 lag er zwischen Portal, Teich und See, er hätte vor dem Halt wenden müssen)
 */
function stopTries(world: World): Point[] {
  let out = stops.get(world);
  if (!out) stops.set(world, (out = findStops(world)));
  return out;
}

function findStops(world: World): Point[] {
  const portal = world.portals.get(GATE);
  if (!portal || !world.gates.has(GATE)) return [];
  const home = world.homes.lichtung;
  const plates = new Set(
    [...world.portals.values()].flatMap((p) =>
      [p.gate, p.home].flatMap((c) => platformCells(c).map((f) => key(f.x, f.y))),
    ),
  );
  const ok = (p: Point) =>
    Math.hypot(p[0] - home.bed[0], p[1] - home.bed[1]) > home.portalRing + 2 &&
    padOf(p).every((q) => world.realm(...q) === 'lichtung' && !plates.has(key(...q)) && !otherStands(world, q)) &&
    padFree(world, p);
  const [hx, hy] = portal.home;
  const row = line(portal.home, portal.gate).filter(([x, y]) => Math.hypot(x - hx, y - hy) <= STOP_REACH);
  // der Reihe nach prüfen, nur bis `STOP_TRIES` gefunden sind: Meist geht schon die Strecke zum ersten
  const out = new Map<string, Point>();
  for (const p of [...row, ...around(portal.home, STOP_REACH), ...around(portal.home, 2 * STOP_REACH)]) {
    if (out.size >= STOP_TRIES) break;
    if (!out.has(key(...p)) && ok(p)) out.set(key(...p), p);
  }
  return [...out.values()];
}

/** Felder um `at` bis `reach` (Luftlinie), die nächsten zuerst, bei Gleichstand nach x, dann y (wie `nearest`) */
function around([hx, hy]: Point, reach: number): Point[] {
  const near: { p: Point; d: number }[] = [];
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) near.push({ p: [hx + dx, hy + dy], d: Math.hypot(dx, dy) });
  return near
    .filter(({ d }) => d <= reach)
    .sort((a, b) => a.d - b.d || a.p[0] - b.p[0] || a.p[1] - b.p[1])
    .map(({ p }) => p);
}

/**
 * Plätze für den Halt am Waldbett (je Welt einmal), die besten zuerst: im Kreis der Portale ums Waldbett (`HALT_RING`
 * Felder vom Bett), ein Platz 3 × 3 in der Wald-Welt, nicht auf dem Waldweg (dort läuft das Kind vom Gang zum Bett und
 * stiege sonst beim Vorbeigehen ein), dem Futtertrog so nah wie möglich (dorthin kippt er die Beeren); bei Gleichstand
 * nach x, dann y
 */
export function haltSpots(world: World, room = true): Point[] {
  const home = world.homes.wald;
  if (!home || world.realm(...home.bed) !== 'wald') return [];
  const [bx, by] = home.bed;
  const [fx, fy] = home.food;
  const out: { p: Point; d: number }[] = [];
  const r = Math.ceil(HALT_RING.to);
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      const p: Point = [bx + dx, by + dy];
      if (d < HALT_RING.from || d > HALT_RING.to) continue;
      if (world.cell(...p).ground === 'path' || !padOf(p).every((q) => world.realm(...q) === 'wald')) continue;
      if (padFree(world, p) && (!room || roomy(world, p))) out.push({ p, d: Math.hypot(p[0] - fx, p[1] - fy) });
    }
  out.sort((a, b) => a.d - b.d || a.p[0] - b.p[0] || a.p[1] - b.p[1]);
  return out.map((o) => o.p);
}

/** So viele Plätze am Waldbett versucht er je Spur: die nächsten am Futtertrog, dazu die mit dem kürzesten Weg */
const TRIES = 8;
/** Bleibt die engste Kurve so eng (Halbmesser, Felder), ist der Bogen dort eine Treppe der Felder (`bendOf`) */
const STAIR = 0.5;
/**
 * Höchstens so weit (Schachbrett) vom Futtertrog soll sein Halt am Waldbett liegen: Dann kippt er die Beeren sichtbar
 * hinein (`bestOf`; nur wo dort jede Strecke zu enge Kurven hätte, weiter weg)
 */
export const NEAR_TROUGH = 8;
/** Kurven mindestens so weit (Halbmesser, Felder) gelten als weit: Dort zählt die Nähe zum Trog vor den Kurven */
const SNUG = 1.5;
/**
 * So eng (Halbmesser, Felder) darf seine engste Kurve höchstens sein: Enger knickte das Gespann sichtbar, und die Engine
 * führe dort nicht langsam genug, dass er sich je Bild höchstens um `TURN` dreht
 */
const MIN_RADIUS = 1;
/**
 * Mindestens dieser Anteil der Fahrt (Stelle im Bild, `seen`) mit fast vollem Tempo (`FULL`): sonst führe er vor lauter
 * engen Kurven langsamer als Schlitten und Zug
 */
const FAST = 0.45;
const FULL = 0.85;

/**
 * Wohin der Strohballen am Halt `stop` kommt: ein Feld des Platzes neben dem Sitz, nicht auf der Strecke und nicht neben
 * dem Feld davor (`prev`, dort steht der Traktor vor der nächsten Fahrt); nie geradeaus in der Richtung, in der er
 * ankommt (`yaw`: Dort steht der Traktor kurz vor dem Anhänger, bevor er wendet), sondern so weit davon weg wie möglich,
 * bei Gleichstand lieber nicht auf dem Weltpfad
 */
function baleAt(world: World, stop: Point, prev: Point, on: ReadonlySet<string>, yaw: number): Point | undefined {
  const off = (p: Point) => {
    const a = Math.atan2(p[1] - stop[1], p[0] - stop[0]) - yaw;
    return Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  };
  const fits = padOf(stop).filter(
    (p) => cheb(p, stop) === 1 && !on.has(key(...p)) && cheb(p, prev) > 1 && off(p) >= Math.PI / 4 - 1e-9,
  );
  const wayless = (p: Point) => (world.cell(...p).way === GATE ? 1 : 0);
  return fits.sort((a, b) => off(b) - off(a) || wayless(a) - wayless(b))[0];
}

/**
 * Feste Warteplätze an einem Halt: Wohnplätze der Gegend bis `SEAT_REACH` vom Sitz, nicht auf `keep` und auf nichts, was
 * einem anderen Fahrzeug gehört (`fleetOf`); auf der Lichtung nur, die seinem Sitz näher liegen als dem Halt jedes
 * anderen Fahrzeugs (dort warten dessen Tiere); die nächsten zuerst
 */
function seatsAt(world: World, realm: 'wald' | 'lichtung', at: Point, keep: ReadonlySet<string>): Point[] {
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

/** So viele Reihen hinter der Tür beginnt seine Spur durchs Tor höchstens: am Ende des Gangs, wie beim Glutballon */
export const LANE_IN = 40;
/** So viele Reihen vor der Torplatte endet sie (höchstens, auf der Lichtung) */
export const LANE_OUT = 2;

/** Feld des Tors `g` bei Reihe `t` (0: Tür, positiv in den Gang, negativ zur Lichtung) und quer `u` (wie `plateRow`) */
const gateAt = (g: Pick<GatePlace, 'mid' | 'out'>, t: number, u: number): Point => [
  g.mid[0] + g.out[0] * t - g.out[1] * u,
  g.mid[1] + g.out[1] * t + g.out[0] * u,
];

/**
 * Seine Spuren durchs Tor im Spechtbaum, vom Gang zur Lichtung, je Seite der Baumscheibe eine: gerade neben ihr vorbei
 * (quer `BESIDE`, wie der Glutballon und der Schlitten; über die Torplatte fährt er nie, sie sänke ein), vom Ende des
 * Gangs (`LANE_IN`) bis `LANE_OUT` Reihen vor der Platte. Gerade gefahren, so muss er an der Platte nicht ausweichen.
 * Geht es nicht so tief im Gang (eine Stufe, ein Ding), beginnt sie weiter vorn; vor der Platte endet sie früher, wo
 * etwas im Weg ist, mindestens eine Reihe vor ihr. Welche Seite er nimmt, entscheidet der Bau (`build`: die, hinter der
 * er auf der Lichtung weiter schwingt)
 */
export function lanesOf(world: World, g: GatePlace): Point[][] {
  const out: Point[][] = [];
  for (const u of [BESIDE, -BESIDE])
    for (let a = Math.min(LANE_IN, g.deep - 1); a >= 1; a--) {
      // von Reihe `a` im Gang bis eine Reihe vor die Platte muss alles gehen, weiter bis `LANE_OUT` Reihen, wenn es geht
      const cells: Point[] = [];
      for (let t = a; t >= -(PLATE_ROW + LANE_OUT); t--) {
        const p = gateAt(g, t, u);
        if (cells.length ? !steps(world, cells.at(-1)!, p) : !drivable(world, ...p)) break;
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
function stubOf(world: World, at: Point, toward: Point, road = roadOf(world)): Point[] {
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
 * Die Strecke des Traktors in dieser Welt (je Welt einmal): vom Halt am Waldbett (`home`) über den Waldweg, durch Gang
 * und Tor im Spechtbaum neben der Baumscheibe vorbei und den Weltpfad entlang zum Halt am Portalstein auf der Lichtung
 * (`out`). Undefined ohne gebaute Wald-Welt, Tor, Halt oder Weg
 */
export function traktorRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) routes.set(world, build(world));
  return routes.get(world) ?? undefined;
}

/** Anteil der Fahrt (Stelle im Bild, `seen`), auf dem er fast mit vollem Tempo fährt (`FULL`, nicht in engen Kurven) */
function fastShare(r: RideRoute, arcs: readonly number[]): number {
  const seen = r.seen!;
  let fast = 0;
  for (let i = 1; i < seen.length; i++) {
    const d = seen[i]! - seen[i - 1]!;
    if (d > 0 && (arcs[i]! - arcs[i - 1]!) / d >= FULL) fast += d;
  }
  return fast / seen.at(-1)!;
}

type Try = { r: RideRoute; radius: number; fast: number; throw: number; cost: number };

/**
 * Die beste Strecke unter den Versuchen; zählen nur die, die meist mit vollem Tempo fahren (`FAST`), wenn es welche gibt.
 * Zuerst die mit weiten Kurven (`SNUG`) und dem Halt nah am Futtertrog (`NEAR_TROUGH`, dorthin kippt er die Beeren): die
 * nächste am Trog, dann die mit den weiteren Kurven (bis `WIDE`), dann die kürzere. Sonst nah am Trog mit Kurven, die
 * weit genug sind (`MIN_RADIUS`), die mit den weitesten; sonst irgendwo mit Kurven, die weit genug sind, die nächste am
 * Trog; sonst die mit den weitesten Kurven
 */
function bestOf(all: readonly Try[]): RideRoute | null {
  const quick = all.filter((t) => t.fast >= FAST);
  const tries = quick.length ? quick : all;
  const wide = (t: Try) => Math.min(WIDE, t.radius);
  const near = tries.filter((t) => t.throw <= NEAR_TROUGH);
  const byTrough = (a: Try, b: Try) => a.throw - b.throw || wide(b) - wide(a) || a.cost - b.cost;
  const tiers: [Try[], (a: Try, b: Try) => number][] = [
    [near.filter((t) => t.radius >= SNUG), byTrough],
    [near.filter((t) => t.radius >= MIN_RADIUS), (a, b) => b.radius - a.radius || a.throw - b.throw || a.cost - b.cost],
    [tries.filter((t) => t.radius >= MIN_RADIUS), byTrough],
    [[...tries], (a, b) => b.radius - a.radius || a.throw - b.throw || a.cost - b.cost],
  ];
  for (const [list, order] of tiers) if (list.length) return list.sort(order)[0]!.r;
  return null;
}

type Bent = { curve: Curve; path: Point[]; arcs: number[] };
/** Ein Platz am Waldbett mit dem Bogen seiner Strecke (`bend`) und dessen engster Kurve (`radius`) */
type Plan = { home: Point; cost: number; bend?: Bent; radius: number };

function build(world: World): RideRoute | null {
  const g = world.gates.get(GATE);
  if (!g || !world.homes.wald?.bed || !lanesOf(world, g).length) return null;
  // zur Not auch über Schilf (`reedRoad`), erst wenn zu keinem Halt eine Strecke ohne geht
  for (const road of [roadOf(world), reedRoad(world)])
    for (const out of stopTries(world)) {
      const r = buildTo(world, g, out, road);
      if (r) return r;
    }
  return null;
}

/** Die beste Strecke zum Halt `out` auf der Lichtung über `road` (null, wenn keine geht) */
function buildTo(world: World, g: GatePlace, out: Point, road: Road): RideRoute | null {
  const bed = world.homes.wald.bed;
  const food = world.homes.wald.food;
  const plans: Plan[] = [];
  const near = (p: Plan) => cheb(p.home, food) <= NEAR_TROUGH;
  const good = (p: Plan) => near(p) && p.radius >= MIN_RADIUS;
  /** Bögen zu den Plätzen `spots` (je Spur die nächsten am Futtertrog und die mit dem kürzesten Weg) */
  const lay = (spots: (lane: Point[], wald: ReturnType<typeof treeFrom>) => Point[]): Plan[] => {
    const laid: Plan[] = [];
    for (const lane of lanesOf(world, g)) {
      // Lichtung: von der Spur zum Halt am Portalstein, das gerade Stück dort in die Richtung, aus der der Weg kommt
      const lichtung = treeFrom(world, lane.at(-1)!, boxOf([lane.at(-1)!, out], BOX), undefined, road);
      const toOut = lichtung.to(out);
      if (!toOut.length) continue;
      const outStub = stubOf(world, out, toOut[Math.max(0, toOut.length - 1 - AIM)]!, road);
      const tail = lichtung.to(outStub.at(-1)!);
      if (!tail.length) continue;
      // Wald: von der Spur zu den Plätzen am Waldbett
      const wald = treeFrom(world, lane[0]!, boxOf([lane[0]!, bed], Math.ceil(HALT_RING.to) + BOX));
      let tried = 0;
      for (const home of spots(lane, wald)) {
        const fromHome = wald.to(home).reverse();
        const homeStub = stubOf(world, home, fromHome[Math.min(fromHome.length - 1, AIM)]!);
        const head = wald.to(homeStub.at(-1)!).reverse();
        if (!head.length) continue;
        const grid = [
          ...homeStub,
          ...head.slice(1),
          ...lane.slice(1),
          ...tail.slice(1),
          ...outStub.slice(0, -1).reverse(),
        ];
        const bend = bendOf(world, grid, road);
        const radius = bend ? tightest(bend.curve) : -1;
        laid.push({ home, cost: wald.cost(home), bend, radius });
        // ist schon jeder Bogen dieser Spur eine Treppe (die Enge liegt auf der Lichtung), helfen andere Plätze nicht
        const mine = laid.slice(-++tried);
        if (tried >= 2 && mine.every((p) => p.radius < STAIR && Math.abs(p.radius - radius) < 0.05)) break;
      }
    }
    return laid;
  };
  /** Sind alle Bögen gleich eng, liegt die Enge nicht am Waldbett (vor dem Tor, auf der Lichtung) */
  const elsewhere = (laid: Plan[]) => {
    const radii = laid.map((p) => p.radius);
    return radii.length > 1 && Math.max(...radii) < MIN_RADIUS && Math.max(...radii) - Math.min(...radii) < 0.05;
  };
  const pick = (spots: Point[]) => (_: Point[], wald: ReturnType<typeof treeFrom>) => {
    const reach = spots.filter((p) => wald.cost(p) < Infinity);
    const byTrough = [...reach].sort((a, b) => cheb(a, food) - cheb(b, food) || wald.cost(a) - wald.cost(b));
    const short = [...reach].sort((a, b) => wald.cost(a) - wald.cost(b));
    return [
      ...new Map([...byTrough.slice(0, TRIES), ...short.slice(0, TRIES / 2)].map((p) => [key(...p), p])).values(),
    ];
  };
  const first = lay(pick(haltSpots(world)));
  const shared = elsewhere(first);
  plans.push(...first);
  // bleibt es nah am Trog eng (der Platz zwischen Wiese und Dickicht), auch Plätze mit weniger Raum ringsum
  if (!shared && !first.some(good)) {
    const tried = new Set(first.map((p) => key(...p.home)));
    const more = lay(pick(haltSpots(world, false).filter((p) => !tried.has(key(...p)))));
    plans.push(...more);
  }
  const tries: Try[] = [];
  for (const p of plans) {
    const r = p.bend && routeOf(world, p.home, out, p.bend);
    if (r)
      tries.push({ r, radius: p.radius, fast: fastShare(r, p.bend!.arcs), throw: cheb(p.home, food), cost: p.cost });
  }
  return bestOf(tries);
}

/** Die Strecke aus dem Bogen `bend` zwischen den Halten `home` und `out` (undefined ohne Platz für den Strohballen) */
function routeOf(
  world: World,
  home: Point,
  out: Point,
  { curve, path, arcs }: { curve: Curve; path: Point[]; arcs: number[] },
): RideRoute | undefined {
  const on = new Set(path.map((p) => key(...p)));
  const bale = baleAt(world, out, path.at(-2)!, on, curve.at(curve.length).yaw);
  if (!bale) return undefined;
  const keep = new Set([...padOf(home), ...padOf(out), ...path].map((p) => key(...p)));
  const slow = sharpAt(curve, arcs);
  const seen = paced(curve, arcs, slow, EASE);
  // dreht er sich trotz `paced` und dem Langsamer an den engen Stellen (`SLOW`) hin oder heim je Bild mehr als `TURN`
  // (eine Treppe der Felder, die nur die Ausweichwege aus #199 I1 nehmen, z. B. zur Not übers Schilf), dort langsamer,
  // Bild für Bild abgetastet wie die Fahrt der Öffnung (`settleBoth`); sonst bleibt alles, wie es war
  const settled = settleBoth(curve, arcs, slow, {
    speed: speedFrom(TRAKTOR_SPEC, path.length - 1, seen),
    ease: EASE,
    seen,
    width: SLOW_WIDTH,
  });
  const r: RideRoute = {
    path,
    stops: { home, out },
    shed: [],
    shedOut: [bale],
    seats: { home: seatsAt(world, 'wald', home, keep), out: seatsAt(world, 'lichtung', out, keep) },
    on,
    ease: EASE,
    seen, // Dauer und Tempo je Feld aus dem Bogen: im Bild gleichmäßig, in engen Kurven langsamer (`paced`)
    ...((slow.length || settled) && { slow: { at: slow, width: SLOW_WIDTH, ...settled } }),
    both: true, // langsam in jeder engen Kurve, hin wie zurück
  };
  rememberBend(r, { curve, arcs });
  return r;
}

/**
 * Der Traktor für die Fahr-Engine (`pack.rules.vehicle`): Strecke nur bei offenem Tor im Spechtbaum, vom ersten Besuch
 * an da (`always`), nach der ersten Fahrt gemerkt (`gefahren`, `withRiddenAlways`). Seit Aufgabe 9 die Fahrt der
 * Öffnung (mitwachsen-traktor-tor.ts): Solange der alte Specht fällig ist (`torOn`), steht er morgens neben dem Bett, in
 * dem das Kind einschlief, und fährt nur hin, über die Baumscheibe (dort hält er, bis das Ritual vorbei ist, `hold`)
 * bis an seinen Halt am Waldbett; nachts steht er nicht am Bett (dort segelt das goldene Blatt), am Abend schläft er
 * mit dem Specht (`asleep`). Angekommen ist die Wald-Welt offen (Stufe `offen`), und er pendelt
 */
export const traktor: Vehicle = {
  spec: TRAKTOR_SPEC,
  // verbunden (#187 E2): bei offenem Tor, sobald die Fahrt der Öffnung am Waldbett angekommen ist (der Specht nicht mehr
  // fällig); dann pendelt er
  links: (s) => s.openGates.includes(GATE) && spechtOf(s.packs)?.stage !== 'faellig',
  route(world, s) {
    if (torOn(s)) {
      const r = s as Partial<Rider> & Pick<Rider, 'packs'>;
      const bett = torBed(r);
      if (!bett || (r.sleeping && r.ride?.id !== TRAKTOR)) return undefined;
      return torRoute(world, bett, traktorRoute(world)?.stops.home);
    }
    return s.openGates.includes(GATE) ? traktorRoute(world) : undefined;
  },
  // die Fahrt der Öffnung hält unterwegs einmal: auf der Baumscheibe, bis der Specht das Tor aufgeklopft hat
  depart(s, world) {
    const r = torOn(s) ? traktor.route(world, s) : undefined;
    return !!r && holdOf(r) !== undefined;
  },
  hold(s, world) {
    const r = traktor.route(world, s);
    const at = r && holdOf(r);
    return at !== undefined && (!s.openGates.includes(GATE) || s.heave?.gate === GATE) ? at : undefined;
  },
  asleep: (s) => torAsleep(s),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, TRAKTOR);
    // die Fahrt der Öffnung (der Specht war fällig, das Tor ging unterwegs auf; die Figur ist schon ausgestiegen)
    if (spechtOf(s.packs)?.stage !== 'faellig' || !s.openGates.includes(GATE)) return;
    // angekommen am Waldbett: Die Wald-Welt ist offen, er steht an seinem Halt dort und pendelt ab jetzt
    s.packs = withSpecht(s.packs, { stage: 'offen' });
    s.docked = { ...s.docked, [TRAKTOR]: 'home' };
  },
};
