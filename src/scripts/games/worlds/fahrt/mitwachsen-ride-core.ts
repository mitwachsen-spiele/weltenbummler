// Gemeinsames der Fahr-Engine (mitwachsen-ride.ts) und des Aussteigens per Antippen (mitwachsen-ride-off.ts) – rein,
// ohne DOM, im Paket der Fahrzeuge: wem eine Fahrt gehört (`Ctx`), Ereignisse, wohin Tiere beiseite hüpfen und die
// Figur aussteigt, wer vor dem Fahrzeug steht und die Stände fürs Bild, wenn es steht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Der Schlitten“ und „Tok und die Bahn“, Fahren)

import type { Point } from '../../../../data/games/mitwachsen';
import type { RideId } from '../../../../data/games/mitwachsen-rides';
import { dirTo, freeNear, occupied } from '../../mitwachsen-free';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { SHOO, cellOf, key, stopsOf } from '../../mitwachsen-ride-kit';
import type { End, RideEvents, RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';

export const AHEAD = 2; // so viele Felder vor dem Sitz müssen frei sein (dort geht das Zugtier), wenn die Strecke nichts sagt
/** So viele Felder vor einem Tunnel kündigt es ihn an („Uh-uh“) */
export const WARN = 3;

export const EPS = 1e-6;

export type Ctx = { v: Vehicle; id: RideId; r: RideRoute };

export type Walker = Rider['animals'][number];

export const cheb = (ax: number, ay: number, bx: number, by: number) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));

export const ev = (c: Ctx, what: RideEvent['what'], [x, y]: readonly [number, number], more: Partial<RideEvent> = {}) =>
  ({ type: 'ride', what, id: c.id, x, y, ...more }) as RideEvent;

/**
 * Darf ein Tier hierhin beiseite hüpfen (oder die Figur aussteigen)? Nicht auf die Strecke, nicht an einen Halt, nicht
 * auf eine Plattform, in derselben Gegend
 */
export function aside(c: Ctx, world: World, from: Point) {
  const at = stopsOf(c.r);
  const realm = world.realm(...from);
  return (x: number, y: number) =>
    !c.r.on.has(key(x, y)) &&
    !at.home.cells.has(key(x, y)) &&
    !at.out.cells.has(key(x, y)) &&
    !world.cell(x, y).portal &&
    world.realm(x, y) === realm;
}

/**
 * Ein Tier hüpft beiseite (`shoo`); false, wenn ringsum nichts frei ist (dann gleich noch einmal). `early`: früh, ohne
 * dass das Fahrzeug davor hielt (#210 J1, `RideEvent.early`: ohne Ton)
 */
export function hop(c: Ctx, s: Rider, world: World, a: Walker, events: RideEvents, early = false): boolean {
  const spot = freeNear(s, world, [a.x, a.y], aside(c, world, [a.x, a.y]), a.id);
  if (!spot) return false;
  [a.x, a.y] = spot;
  a.dir = dirTo(s.player.x - a.x, s.player.y - a.y);
  events.push(ev(c, 'shoo', spot, { who: a.id, ...(early && { early: true as const }) }));
  return true;
}

/**
 * Tiere, die früh nicht beiseite konnten (#210 J1), je Fahrt: Takt des Versuchs. Erst nach `SHOO` Takten sucht es für
 * dieses Tier wieder einen Platz (`freeNear`, bis 600 Felder), nicht in jedem Takt. Nicht gespeichert
 */
const stuck = new WeakMap<Ride, Map<string, number>>();

/** Ein Tier voraus hüpft früh beiseite (`hop` mit `early`, ohne Ton); konnte es gerade nicht, erst nach `SHOO` wieder */
export function hopEarly(c: Ctx, s: Rider, world: World, ride: Ride, a: Walker, events: RideEvents) {
  if (s.tick - (stuck.get(ride)?.get(a.id) ?? -Infinity) < SHOO) return;
  if (hop(c, s, world, a, events, true)) return;
  if (!stuck.has(ride)) stuck.set(ride, new Map());
  stuck.get(ride)!.set(a.id, s.tick);
}

/**
 * Tiere, die auf den nächsten Feldern der Fahrt stehen (Felder `from` bis `to` des Fortschritts); ein Fahrzeug mit
 * Wagen (Zug) schaut kurz vor dem Ziel auch auf die Felder, die seine Wagen dort belegen werden (hinter dem letzten Sitz)
 */
export function ahead(c: Ctx, s: Rider, ride: Ride, from: number, to: number): Walker[] {
  const out: Walker[] = [];
  for (let i = from; i <= to; i++) {
    const [x, y] = cellOf(c.r, ride, i);
    out.push(...s.animals.filter((a) => a.x === x && a.y === y && !a.aloft)); // wer fliegt (Glitzi), hält nichts auf
  }
  const len = c.r.path.length - 1;
  if (c.r.cars && len - from < (c.r.ahead ?? AHEAD)) {
    const cells = stopsOf(c.r)[ride.to].cells;
    out.push(...s.animals.filter((a) => cells.has(key(a.x, a.y)) && !out.includes(a)));
  }
  return out;
}

/** Bis zu welchem Feld vor ihm frei sein muss (`RideRoute.ahead`, sonst 2: dort geht das Zugtier) */
export const reachOf = (c: Ctx, ride: Ride) =>
  Math.min(c.r.path.length - 1, Math.floor(ride.pos + ride.speed + EPS) + (c.r.ahead ?? AHEAD));

/**
 * Wo die Figur am Halt `to` am Boden aussteigt: wo das Fahrzeug es will (`Vehicle.exit`; an einem weiteren Halt einer
 * Schleife mit Halten, Fortschritt `at`, nur `Vehicle.exitAt`), sonst das nächste freie Feld
 */
export function groundSpot(c: Ctx, s: Rider, world: World, seat: Point, to: End, at?: number): Point | undefined {
  const h = standHeight(world, s.openGates, ...seat) ?? 1;
  const ok = aside(c, world, seat);
  const near = (x: number, y: number) =>
    ok(x, y) && !world.cell(x, y).plate && Math.abs((standHeight(world, s.openGates, x, y) ?? h) - h) <= 1;
  const fits = ([x, y]: Point) => near(x, y) && standHeight(world, s.openGates, x, y) !== null && !occupied(s, x, y);
  const wish = at ? c.v.exitAt?.(s, world, at) : c.v.exit?.(s, world, to);
  return wish?.find(fits) ?? freeNear(s, world, seat, near) ?? undefined;
}

/**
 * Ein Takt ohne Fahrt (hält vor einem Tier, angekommen): die Stände fürs Bild rücken trotzdem nach (`Ride.was`,
 * `Ride.before`), wie bei einem Schritt der Länge 0. So holt die glatte Uhr, die einen halben Takt hinterherläuft
 * (glide-clock.ts), den letzten Schritt ohne Sprung auf und steht dann still, statt beim Halten zurückzuspringen
 */
export function still(ride: Ride) {
  ride.before = ride.was;
  ride.was = ride.pos;
}

/**
 * Vor einem Tier auf der Strecke weiter vorn, das nicht beiseite konnte (#210 J1): Fortschritt, an dem es sanft zum
 * Stehen kommen soll, die Felder davor frei (`RideRoute.ahead`); ein Tier auf den Feldern der Wagen am Ziel zählt
 * wie das letzte Feld. Undefined: keines
 */
export function wallOf(c: Ctx, s: Rider, ride: Ride, from: number, to: number): number | undefined {
  for (let i = from; i <= to; i++)
    if (ahead(c, s, ride, i, i).length) return Math.max(ride.pos, i - (c.r.ahead ?? AHEAD));
  return undefined;
}
