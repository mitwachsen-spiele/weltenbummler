// Wo ein Pendel (mitwachsen-ride-pendel.ts) gerade im Bild steht, gleich für 2D und 3D – rein, ohne DOM und Three.js,
// für Pakete (#298 PZ10 Review, aus dem Muschelboot der Wasserwelt gezogen, #235 W10b, damit Schnecke Schnirkel des
// Pilzwalds es ohne Kopie nutzt). `pendelPose` liefert Ort, Höhe, Kurs und Blickrichtung samt dem auf dieser Fahrt
// gefahrenen Weg (`done`); jedes Fahrzeug macht daraus seine eigene Bewegung (Schaufeln, Welle des Fußes).
// - Unterwegs folgt es dem Bogen der Strecke, zwischen den Takten gleitend wie die Regeln fahren (`ridePos`), die Höhe
//   sanft über Stufen (`smoothRamp`, `RAMP`), in 3D stufenlos gedreht, in 2D mit Hysterese (`facesOf`); bei reduzierter
//   Bewegung in ruhigen Sprüngen von `jump` Feldern auf den Feldern der Strecke.
// - Am Halt steht es in der Richtung der nächsten Fahrt; nach dem Ankommen dreht es sich in `turnTicks` Takten auf der
//   Stelle dorthin (nicht bei reduzierter Bewegung). Was ein Fahrzeug am Halt anders zeigt (das Muschelboot am Morgen
//   der Öffnung), sagt es über `rest`, bevor das gilt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wasserwelt“, Muschelboot, und „Der Pilzwald“, Schnirkel)

import { pointAt as pointOn, type Bend } from '../../lib/games/bend';
import { arcAt } from '../../lib/games/curve';
import { PER, faceAt, faces, wrap } from '../../lib/games/facing';
import type { Dir } from '../../lib/games/front';
import { ridePos } from '../../lib/games/glide-clock';
import { smoothRamp } from '../../lib/games/smooth-ramp';
import type { RideSpec } from '../../data/games/mitwachsen-rides';
import { dirTo } from './mitwachsen-free';
import type { Ride } from './mitwachsen-pack-types';
import { parked, type Parked } from './mitwachsen-ride-kit';
import type { RideAt } from './mitwachsen-ride-view';
import type { RideRoute } from './mitwachsen-rider';
import type { State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';

/** So viele Felder breit glättet es die Höhe über Stufen */
export const RAMP = 1.5;

/**
 * Wo es gerade steht: Ort, Höhe, Kurs (3D) und Blickrichtung (2D); `done`: so weit ist es auf dieser Fahrt gefahren (am
 * Halt und bei reduzierter Bewegung 0); `s`, `back`: Stelle auf dem Bogen und Richtung, nur unterwegs ohne reduzierte
 * Bewegung
 */
export type PendelPose = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  dir: Dir;
  done: number;
  s?: number;
  back?: boolean;
};
/** Höhe, auf der es auf dem Feld steht */
export type H = (x: number, y: number) => number;

/** Was die Pose eines Fahrzeugs von der eines anderen unterscheidet */
export type PoseSpec = {
  /** Sein Eintrag in `RIDES` (Kennung, Halte) */
  readonly spec: Pick<RideSpec, 'id' | 'out' | 'slide' | 'ferry' | 'always'>;
  /** Bei reduzierter Bewegung rückt es in Sprüngen so vieler Felder vor */
  readonly jump: number;
  /** So viele Takte dreht es sich nach dem Ankommen auf der Stelle in die Richtung der nächsten Fahrt */
  readonly turnTicks: number;
  /**
   * Am Halt vor der Regel: eine eigene Pose (das Muschelboot rollt am Morgen der Öffnung herauf und wendet), sonst
   * undefined. `z`: Höhe längs der Strecke je Fortschritt
   */
  readonly rest?: (stop: Parked, z: (p: number) => number) => PendelPose | undefined;
};

const ease = (t: number) => t * t * (3 - 2 * t);

/** Fortschritt (Feld der Strecke, gebrochen) an der Stelle `s` des Bogens */
export function progressAt(arcs: readonly number[], s: number): number {
  const n = arcs.length - 1;
  if (s <= 0) return 0;
  if (s >= arcs[n]!) return n;
  let [lo, hi] = [0, n];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (arcs[mid]! <= s) lo = mid;
    else hi = mid;
  }
  const span = arcs[hi]! - arcs[lo]!;
  return lo + (span > 0 ? (s - arcs[lo]!) / span : 0);
}

const ramps = new WeakMap<RideRoute, (p: number) => number>();
/** Höhe längs der Strecke je Fortschritt, sanft über Stufen (je Strecke einmal) */
export function heightOf(r: RideRoute, h: H): (p: number) => number {
  let f = ramps.get(r);
  if (!f)
    ramps.set(
      r,
      (f = smoothRamp(
        r.path.map(([x, y]) => h(x, y)),
        RAMP,
      )),
    );
  return f;
}

/** Kurs an der Stelle `s` des Bogens, rückwärts gefahren umgedreht */
export const yawAt = (b: Bend, s: number, back: boolean): number => pointOn(b.curve, s).yaw + (back ? Math.PI : 0);

/** Kurs am Halt `end`: in der Richtung der nächsten Fahrt */
export const restYaw = (b: Bend, end: 'home' | 'out'): number =>
  yawAt(b, end === 'home' ? 0 : b.curve.length, end !== 'home');

const looks = new WeakMap<Bend, Dir[][]>();
/** Blickrichtungen in 2D längs der Fahrt (`PER` Proben je Feld, mit Hysterese), je Bogen und Richtung einmal */
export function facesOf(b: Bend, back: boolean): Dir[] {
  let l = looks.get(b);
  if (!l) looks.set(b, (l = []));
  const k = +back;
  if (!l[k]) {
    const n = b.arcs.length - 1;
    const yaws: number[] = [];
    for (let i = 0; i <= n * PER; i++) yaws.push(yawAt(b, arcAt(b.arcs, back ? n - i / PER : i / PER), back));
    l[k] = faces(yaws);
  }
  return l[k];
}

/** Kurs zum Winkel als Blickrichtung in 2D (ohne Hysterese) */
export const dirOf = (yaw: number): Dir => dirTo(Math.cos(yaw), Math.sin(yaw));

/** Unterwegs: zwischen den Takten weiter wie die Regeln fahren, bei reduzierter Bewegung in Sprüngen auf den Feldern */
export function riding(
  r: RideRoute,
  b: Bend,
  ride: Ride,
  z: (p: number) => number,
  at: RideAt,
  jump: number,
): PendelPose {
  const len = r.path.length - 1;
  const back = ride.to !== 'out';
  let q = ridePos(ride, at); // Fortschritt dieser Fahrt
  if (at.reduced && q < len) q = Math.floor(q / jump) * jump;
  const p = back ? len - q : q; // Feld von `home` aus
  if (at.reduced) {
    const cell = (i: number) => r.path[Math.max(0, Math.min(len, Math.round(i)))]!;
    const [tx, ty] = cell(p);
    const [ax, ay] = cell(back ? p - 1 : p + 1);
    const yaw = Math.atan2(ay - ty, ax - tx);
    return { x: tx, y: ty, z: z(p), yaw, dir: dirOf(yaw), done: 0 };
  }
  const s = arcAt(b.arcs, p);
  const pt = pointOn(b.curve, s);
  return {
    x: pt.x,
    y: pt.y,
    z: z(progressAt(b.arcs, s)),
    yaw: pt.yaw + (back ? Math.PI : 0),
    dir: faceAt(facesOf(b, back), q),
    done: back ? b.curve.length - s : s, // so weit ist es auf dieser Fahrt gefahren
    s,
    back,
  };
}

/** Am Halt `stop`: in der Richtung der nächsten Fahrt, gerade angekommen auf der Stelle dorthin drehend */
function halted(ps: PoseSpec, r: RideRoute, b: Bend, stop: Parked, z: (p: number) => number, state: State, at: RideAt) {
  const home = stop.end === 'home';
  const [sx, sy] = stop.seat;
  let yaw = restYaw(b, stop.end);
  const since = state.alighted?.id === ps.spec.id ? state.tick - state.alighted.at + at.frac : Infinity;
  if (since < ps.turnTicks && !at.reduced) {
    const from = yawAt(b, home ? 0 : b.curve.length, home);
    yaw = from + wrap(yaw - from) * ease(Math.max(0, since) / ps.turnTicks);
  }
  return { x: sx, y: sy, z: z(home ? 0 : r.path.length - 1), yaw, dir: dirOf(yaw), done: 0 };
}

/** Wo das Fahrzeug gerade ist (unterwegs oder am Halt), mit Blickrichtung und gefahrenem Weg; undefined, wenn nicht da */
export function pendelPose(
  ps: PoseSpec,
  state: State,
  world: World,
  r: RideRoute,
  b: Bend,
  h: H,
  at: RideAt,
): PendelPose | undefined {
  const z = heightOf(r, h);
  const ride = state.ride?.id === ps.spec.id ? state.ride : undefined;
  if (ride) return riding(r, b, ride, z, at, ps.jump);
  const stop = parked(ps.spec, r, state, world);
  if (!stop) return undefined;
  return ps.rest?.(stop, z) ?? halted(ps, r, b, stop, z, state, at);
}
