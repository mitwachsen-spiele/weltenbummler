// Glitzi als Fahrzeug im Bild, gleich für 2D und 3D (Haken `View2D.bodies` und `rideFx`, mitwachsen-ride-view.ts) –
// rein, ohne DOM und Three.js. Körper: Glitzi mit Sattel (Goldsaum bis zur ersten Fahrt, dann Vanille; im Flug sitzt die
// Figur darin) am Halt der Gegend der Figur oder unterwegs, zwischen den Takten gleitend, bei reduzierter Bewegung in
// ruhigen Sprüngen (`JUMP`); die Höhe kommt nur aus dem Bild (`flightZ`): steigen (am Bett erst senkrecht), Bogen über
// der höchsten Stelle unter der Strecke, sinken. Hoch in der Luft zeichnet ihn 2D nach allen Reihen (`aloft`). Am Pendel
// liegt an beiden Halten ein Wolkenkissen. Töne in der C-Pentatonik (sein Triller G5–A5–C6, Flügel-Fwupp), nichts lauter
// als die Tiere. Die Regeln stehen in mitwachsen-flight.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi fliegt)

import { flightTop, flightZ } from '../../../../lib/games/flight';
import type { Dir, Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { dracheRide } from '../../../../data/games/worlds/wolken/mitwachsen-drache-model';
import { WOLKEN_COLORS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { dirTo } from '../../mitwachsen-free';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { cellOf, parked } from '../../mitwachsen-ride-kit';
import { rank, ridden, stageOf } from '../../mitwachsen-ride-save';
import type { RideRoute } from '../../mitwachsen-rider';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { RIDE } from './mitwachsen-drache';
import { GLITTER, fwupp, trill, ZZZ } from './mitwachsen-drache-look';
import { WOLKEN_SPEC, drache } from './mitwachsen-flight';

/** Kennung seines Körpers (`ride:` trifft das Antippen) */
export const FLIGHT_ID = `ride:${RIDE}`;
/** Bei reduzierter Bewegung rückt er in Sprüngen so vieler Felder vor */
export const JUMP = 4;
/** Ohne senkrechten Aufstieg steigt er über so viele Felder auf, und über so viele sinkt er zum Ziel */
const RISE = 4;
const SINK = 6;
/** Ab so viel über dem Boden ist er hoch in der Luft (`RideBody.aloft`) */
const ALOFT = 1.2;
/** Wolkenkissen an den Halten des Pendels: flach, weich, Wolke */
const CUSHION: readonly Part[] = [
  [-0.4, -0.4, 0, 0.8, 0.8, 0.1, ...WOLKEN_COLORS.cloud],
  [-0.3, -0.46, 0.02, 0.6, 0.92, 0.08, ...WOLKEN_COLORS.cloud],
];

type Spot = { x: number; y: number; z: number; dir: Dir };
type H = (x: number, y: number) => number;

const memo = new Map<string, Part[]>();
const model = (key: string, make: () => Part[]) => memo.get(key) ?? (memo.set(key, make()), memo.get(key)!);
const tops = new WeakMap<RideRoute, number>();
/** Reisehöhe einer Strecke: zwei über der höchsten Stelle darunter (je Strecke einmal) */
const topOf = (r: RideRoute, world: World) =>
  tops.get(r) ?? (tops.set(r, flightTop(r.path.map(([x, y]) => world.cell(x, y).h))), tops.get(r)!);

/** Wohin er schaut: zum nächsten anderen Feld der Fahrt ab Fortschritt `i` (beim senkrechten Aufstieg weiter vorn) */
function heading(r: RideRoute, ride: Pick<Ride, 'to'>, i: number): Dir {
  const len = r.path.length - 1;
  const [x, y] = cellOf(r, ride, Math.min(i, len));
  for (let j = i + 1; j <= len; j++) {
    const [nx, ny] = cellOf(r, ride, j);
    if (nx !== x || ny !== y) return dirTo(nx - x, ny - y);
  }
  return 's';
}

/** Felder am Anfang der Fahrt, die dasselbe sind (senkrechter Aufstieg): so lange steigt er */
function riseOf(r: RideRoute, ride: Pick<Ride, 'to'>): number {
  const [x, y] = cellOf(r, ride, 0);
  let n = 0;
  while (n < r.path.length - 1 && cellOf(r, ride, n + 1).join() === `${x},${y}`) n++;
  return n || RISE;
}

/** Wo er bei Fortschritt `p` der Fahrt ist: zwischen den Feldern gleitend, die Höhe aus `flightZ` */
function along(r: RideRoute, ride: Pick<Ride, 'to'>, p: number, world: World, h: H): Spot {
  const len = r.path.length - 1;
  const i = Math.max(0, Math.min(Math.floor(p), len - 1));
  const [a, b] = [cellOf(r, ride, i), cellOf(r, ride, i + 1)];
  const f = Math.min(1, p - i);
  const z = flightZ(p, len, {
    from: h(...cellOf(r, ride, 0)),
    top: topOf(r, world),
    to: h(...cellOf(r, ride, len)),
    rise: riseOf(r, ride),
    sink: SINK,
  });
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z, dir: heading(r, ride, i) };
}

/**
 * Körper je Bild: Glitzi am Halt der Gegend der Figur oder im Flug (nur seine eigene Fahrt bewegt ihn und setzt die Figur
 * hinein), am Pendel dazu die Wolkenkissen an beiden Halten; leer, solange ihn das Fahrzeug nicht zeigt (`saddled`)
 */
export function flightBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = drache.route(world, state);
  if (!r) return [];
  const h: H = (x, y) => standHeight(world, state.openGates, x, y) ?? world.cell(x, y).h;
  const pendel = rank(stageOf(state.packs, RIDE)) >= rank('offen');
  const out: RideBody[] = pendel
    ? [r.stops.home, r.stops.out].map(([x, y], i) => ({
        id: `wolken:kissen:${i}`,
        key: 'wolken:kissen',
        x,
        y,
        z: h(x, y),
        dir: 's' as const,
        parts: CUSHION,
        foot: 0,
      }))
    : [];
  const ride = state.ride?.id === RIDE ? state.ride : undefined;
  const len = r.path.length - 1;
  let spot: Spot;
  if (ride) {
    let p = ride.phase === 'go' ? Math.max(0, ride.pos - ride.speed * (1 - at.frac)) : ride.pos;
    if (at.reduced && p < len) p = Math.floor(p / JUMP) * JUMP;
    spot = along(r, ride, p, world, h);
  } else {
    const stop = parked(WOLKEN_SPEC, r, state, world);
    if (!stop) return out;
    const back = { to: stop.end === 'home' ? ('out' as const) : ('home' as const) };
    spot = { x: stop.seat[0], y: stop.seat[1], z: h(...stop.seat), dir: heading(r, back, 0) };
  }
  const gold = !ride && !ridden(state.packs, RIDE) && !state.dozing?.includes(RIDE);
  const key = `${FLIGHT_ID}:${+gold}${+!!ride}`;
  const ground = h(Math.round(spot.x), Math.round(spot.y));
  const high = spot.z - ground > ALOFT;
  out.push({
    id: FLIGHT_ID,
    key,
    ...spot,
    parts: model(key, () => dracheRide({ gold, seated: !!ride })),
    ...(ride && { seat: true as const }),
    ...(high && { aloft: true as const, foot: 0 }),
  });
  return out;
}

/**
 * Bild und Ton zu seinen Ereignissen als Fahrzeug: einsteigen (Fwupp, Triller, Herz), abheben (zwei Flügelschläge,
 * Triller, Glitzer), winken im Flug (Glitzerpuff mit Triller, gedrosselt), landen und aussteigen (Fwupp, Herz),
 * angestoßen (leiser Triller), schläft am Halt (Zzz); Ereignisse eines anderen Fahrzeugs: undefined
 */
export function flightFx(e: RideEvent): RideFx | undefined {
  if (e.id !== RIDE) return undefined;
  switch (e.what) {
    case 'board':
      return { score: [fwupp(), ...trill(0.15)], who: 'player', heart: true };
    case 'go':
      return { score: [fwupp(), fwupp(0.25), ...trill(0.45)], burst: GLITTER };
    case 'wave':
      return e.ring
        ? { score: trill(0, 0.04), who: 'player', burst: GLITTER.slice(0, 3) }
        : { score: [[1046.5, 0.08, 'sine', 0.03, 1.12, 0]], who: 'player' };
    case 'arrive':
      return { score: [fwupp(), fwupp(0.3)] };
    case 'alight':
      return { score: trill(0, 0.05), who: 'player', heart: true, burst: GLITTER.slice(0, 2) };
    case 'nudge':
      return { score: trill(0, 0.03) };
    case 'snore':
      return { score: [ZZZ], zzz: true };
    default:
      return { score: [] };
  }
}

/** Feld, auf dem er gerade ist (für Tests): Halt der Gegend der Figur oder im Flug, gerundet */
export const flightCell = (state: State, world: World): Point | undefined => {
  const b = flightBodies(state, world, { now: 0, frac: 1, reduced: false, lit: false }).find((x) => x.id === FLIGHT_ID);
  return b && [Math.round(b.x), Math.round(b.y)];
};
