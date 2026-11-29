// Die Trage-Wölkchen im Bild, gleich für 2D und 3D (Haken `View2D.bodies` und `rideFx`, mitwachsen-ride-view.ts) – rein,
// ohne DOM und Three.js. Körper: ein kleines Wölkchen mit Gesicht, das am Halt sanft auf und ab schwebt (bei reduzierter
// Bewegung ruhig); ruft die Figur es vom anderen Halt herbei, gleitet es hinüber (bei reduzierter Bewegung springt es).
// Unterwegs trägt es die Figur in einem flachen Bogen über den Himmel (Höhe nur im Bild, `flightZ`: vom Halt eine Stufe
// über den höheren Halt und hinab), bei reduzierter Bewegung in ruhigen Sprüngen. Folgende Tiere, die schon drüben
// warten, stehen während der Fahrt auf Mini-Wölkchen. Töne in der C-Pentatonik, leise: einsteigen „puff“, abheben sein
// Signal, winken ein Puff mit Glöckchen, landen, aussteigen mit Herz, herbeischweben ein weiches Gleiten. Kein Gold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Trage-Wölkchen)

import { flightZ } from '../../../../lib/games/flight';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { CLOUDLET, ferryParts } from '../../../../data/games/worlds/wolken/mitwachsen-ferry-model';
import { dirTo } from '../../mitwachsen-free';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { cellOf, parked } from '../../mitwachsen-ride-kit';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Scored } from '../../sfx';
import { standHeight, type World } from '../../mitwachsen-world';
import { FERRIES, isFerry } from './mitwachsen-ferry';

/** Am Halt schwebt es so hoch über dem Boden (Felder), auf und ab um so viel */
const HOVER = 0.12;
const BOB = 0.05;
/** Bei reduzierter Bewegung rückt es in Sprüngen so vieler Felder vor */
const JUMP = 4;
/** So viele Felder steigt es am Start und sinkt es am Ziel */
const RISE = 3;
/** Gleiten beim Herbeischweben (ms, ein Drittel des Wegs je so viel) */
const GLIDE = 300;
/** Weiß und Pastell, wenn es puff macht */
const PUFF = ['#ffffff', '#eef4fb', '#cdb8f0'] as const;

type H = (x: number, y: number) => number;

const memo = new Map<string, RideBody['parts']>();
const model = (seated: boolean) => {
  const k = `${+seated}`;
  return memo.get(k) ?? (memo.set(k, ferryParts(seated)), memo.get(k)!);
};
/** Wo jedes Wölkchen zuletzt gezeichnet war, je Welt (gleitet zum Halt, wenn es herbeigerufen wird) */
const drawnIn = new WeakMap<World, Map<RideId, { x: number; y: number; t: number }>>();

/** Körper je Bild: jedes Trage-Wölkchen am Halt der Gegend der Figur oder unterwegs, dazu Mini-Wölkchen unter den Tieren drüben */
export function ferryBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const h: H = (x, y) => standHeight(world, state.openGates, x, y) ?? world.cell(x, y).h;
  const out: RideBody[] = [];
  let drawn = drawnIn.get(world);
  if (!drawn) drawnIn.set(world, (drawn = new Map<RideId, { x: number; y: number; t: number }>()));
  for (const v of FERRIES) {
    const r = v.route(world, state);
    if (!r) continue;
    const id = v.spec.id;
    const ride = state.ride?.id === id ? state.ride : undefined;
    const len = r.path.length - 1;
    let spot: { x: number; y: number; z: number; dir: RideBody['dir'] };
    if (ride) {
      let p = ride.phase === 'go' ? Math.max(0, ride.pos - ride.speed * (1 - at.frac)) : ride.pos;
      if (at.reduced && p < len) p = Math.floor(p / JUMP) * JUMP;
      const i = Math.max(0, Math.min(Math.floor(p), len - 1));
      const [a, b] = [cellOf(r, ride, i), cellOf(r, ride, i + 1)];
      const [from, to] = [h(...cellOf(r, ride, 0)), h(...cellOf(r, ride, len))];
      const z = flightZ(p, len, { from, top: Math.max(from, to) + 1, to, rise: RISE, sink: RISE });
      const f = Math.min(1, p - i);
      const end = cellOf(r, ride, len);
      spot = { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: z + HOVER, dir: heading(a, end) };
      drawn.set(id, { x: spot.x, y: spot.y, t: at.now });
      out.push(...cloudlets(state, r.seats[ride.to === 'out' ? 'home' : 'out'], h));
    } else {
      const stop = parked(v.spec, r, state, world);
      if (!stop) {
        drawn.delete(id);
        continue;
      }
      const [tx, ty] = stop.seat;
      const last = drawn.get(id) ?? { x: tx, y: ty, t: at.now };
      const pull = at.reduced ? 1 : 1 - Math.pow(1 / 3, Math.max(0, at.now - last.t) / GLIDE);
      const [x, y] = [last.x + (tx - last.x) * pull, last.y + (ty - last.y) * pull];
      drawn.set(id, { x, y, t: at.now });
      const other = stop.end === 'home' ? r.stops.out : r.stops.home;
      const bob = at.reduced ? 0 : Math.sin(at.now / 400 + tx) * BOB;
      spot = { x, y, z: h(tx, ty) + HOVER + bob, dir: heading(stop.seat, other) };
    }
    out.push({
      id: `ride:${id}`,
      key: `ride:${id}:${+!!ride}`,
      ...spot,
      parts: model(!!ride),
      ...(ride && { seat: true as const, aloft: true as const }),
    });
  }
  return out;
}

/** Wohin es schaut: vom Feld `a` zum Ziel `b` */
const heading = (a: Point, b: Point) => dirTo(b[0] - a[0], b[1] - a[1]);

/** Mini-Wölkchen unter den Tieren, die während der Fahrt drüben auf den Warteplätzen warten */
function cloudlets(state: State, seats: readonly Point[], h: H): RideBody[] {
  return state.animals.flatMap((a) =>
    a.mode === 'wait' && seats.some(([x, y]) => x === a.x && y === a.y)
      ? [
          {
            id: `wolken:woelkchen:${a.id}`,
            key: 'wolken:woelkchen',
            x: a.x,
            y: a.y,
            z: h(a.x, a.y),
            dir: 's' as const,
            parts: CLOUDLET,
            foot: 0,
          },
        ]
      : [],
  );
}

/** Weiches „puff“ ab `at` s */
const puff = (at = 0): Scored => [392, 0.12, 'triangle', 0.035, 329.63 / 392, at];
/** Glöckchen hell ab `at` s */
const bell = (f: number, at = 0): Scored => [f, 0.1, 'sine', 0.03, 1, at];

/**
 * Bild und Ton zu den Ereignissen eines Trage-Wölkchens: einsteigen (puff, Herz), abheben (sein Signal), winken (puff,
 * gedrosselt mit Glöckchen), landen, aussteigen (puff, Herz), herbeischweben (weiches Gleiten), angestoßen (leises
 * Signal); Ereignisse anderer Fahrzeuge: undefined
 */
export function ferryFx(e: RideEvent): RideFx | undefined {
  if (!isFerry(e.id)) return undefined;
  const [a = 659.25, b = 880] = RIDES.find((r) => r.id === e.id)?.signal ?? [];
  switch (e.what) {
    case 'board':
      return { score: [puff()], who: 'player', heart: true, burst: PUFF };
    case 'go':
      return { score: [bell(a), bell(b, 0.14)], burst: PUFF.slice(0, 2) };
    case 'wave':
      return e.ring
        ? { score: [puff(), bell(b, 0.1)], who: 'player', burst: PUFF }
        : { score: [puff()], who: 'player' };
    case 'arrive':
      return { score: [bell(b), bell(a, 0.12)] };
    case 'alight':
      return { score: [puff()], who: 'player', heart: true, burst: PUFF.slice(0, 2) };
    case 'appear':
      return { score: [[a, 0.4, 'sine', 0.025, b / a, 0]] };
    case 'nudge':
      return { score: [bell(a), bell(b, 0.12)] };
    default:
      return { score: [] };
  }
}
