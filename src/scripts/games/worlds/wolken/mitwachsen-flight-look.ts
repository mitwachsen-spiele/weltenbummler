// Glitzi als Fahrzeug im Bild, gleich für 2D und 3D (Haken `View2D.bodies` und `rideFx`, mitwachsen-ride-view.ts) –
// rein, ohne DOM und Three.js. Körper: Glitzi mit Sattel (Goldsaum bis zur ersten Fahrt, dann Vanille; im Flug sitzt die
// Figur darin) am Halt der Gegend der Figur oder unterwegs, zwischen den Takten gleitend, bei reduzierter Bewegung in
// ruhigen Sprüngen (`JUMP`); die Höhe kommt nur aus dem Bild (`flightZ`): steigen (am Bett erst senkrecht), Bogen über
// der höchsten Stelle unter der Strecke, sinken. Hoch in der Luft zeichnet ihn 2D nach allen Reihen (`aloft`). Am Halt
// liegt er auf einem Wolkenkissen. Seit #33: Im Flug schlagen seine Flügel (feste Bilder `FLAP`) und hinter ihm rieselt
// eine Glitzerspur (bei reduzierter Bewegung beides nicht); als Begleiter fliegt er neben einem Fahrzeug oder voraus zu
// Neuem (Wesen mit `aloft`, ohne Sattel, gleitend); fährt er im Zug mit (`aboard`, #74), sitzt er als Mitfahrer im
// Wagen der Figur (`pillion`, Flügel in Ruhe, der Wagen gibt den Platz); auf dem Flug zum Vorfeld des Lavators (#96) sitzt
// Pünktchen vorn auf seinem Hals (`spare`, `NECK`); beim Einschlafen, wenn er fällig wird, zieht die Sternschnuppe vom
// Himmel auf seinen Platz neben dem Bett (bei reduzierter Bewegung nur ein ruhiges Leuchten dort). Töne in der
// C-Pentatonik (sein Triller G5–A5–C6, Flügel-Fwupp), nichts lauter als die Tiere. Die Regeln stehen in
// mitwachsen-flight.ts und mitwachsen-drache.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi fliegt)

import { axisOf, faceFrom, flightTop, flightZ, wrap } from '../../../../lib/games/flight';
import type { Dir, Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import {
  FLAP,
  STAR_PARTS,
  dracheFly,
  dracheRide,
  sparkParts,
} from '../../../../data/games/worlds/wolken/mitwachsen-drache-model';
import { WOLKEN_COLORS } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { cellOf, parked } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import type { RideRoute } from '../../mitwachsen-rider';
import type { RideAt, RideBody, RideFx, Spare } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { DRACHE, RIDE, cushionOf } from './mitwachsen-drache';
import { GLITTER, fwupp, trill, ZZZ } from './mitwachsen-drache-look';
import { bettOf } from './mitwachsen-wolken-save';
import { WOLKEN_SPEC, drache, lavaTrip } from './mitwachsen-flight';
import { glide, wayOf } from './mitwachsen-glide';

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

/**
 * Platz für Pünktchen vorn auf seinem Hals, vor der Figur im Sattel (#96, Lava-Welt Aufgabe 5: Flug zum Vorfeld des
 * Lavators); Pünktchen selbst bringt das Paket der Lava-Welt als Mitfahrer (`pillion`)
 */
export const NECK: Spare = { f: 0.36, r: 0, z: 0.8, scale: 0.45 };

/** Ein Bild des Flügelschlags dauert so lange (ms) */
const BEAT = 140;
/** Glitzerspur: so viele Funken hinter ihm, je so weit auseinander (Felder) */
const TRAIL = 4;
const TRAIL_GAP = 0.45;
/** Als Begleiter in der Luft: so hoch über dem Boden, neben einem Fahrzeug so weit zur Seite (Felder); Gleiten (ms) */
const HIGH = 1.4;
const SIDE = 0.8;
const GLIDE = 200;
/** Die Sternschnuppe zieht so viele Takte (2 s) nach dem Einschlafen von dort (Felder rechts oben) auf seinen Platz */
export const STAR_TICKS = 20;
const STAR_FROM = [7, -3, 8] as const;

type Spot = { x: number; y: number; z: number; dir: Dir; yaw?: number; bank?: number };
type H = (x: number, y: number) => number;

const memo = new Map<string, Part[]>();
const model = (key: string, make: () => Part[]) => memo.get(key) ?? (memo.set(key, make()), memo.get(key)!);
const tops = new WeakMap<RideRoute, number>();
/** Reisehöhe einer Strecke: zwei über der höchsten Stelle darunter (je Strecke einmal) */
const topOf = (r: RideRoute, world: World) =>
  tops.get(r) ?? (tops.set(r, flightTop(r.path.map(([x, y]) => world.cell(x, y).h))), tops.get(r)!);

/** Felder am Anfang der Fahrt, die dasselbe sind (senkrechter Aufstieg): so lange steigt er */
function riseOf(r: RideRoute, ride: Pick<Ride, 'to'>): number {
  const [x, y] = cellOf(r, ride, 0);
  let n = 0;
  while (n < r.path.length - 1 && cellOf(r, ride, n + 1).join() === `${x},${y}`) n++;
  return n || RISE;
}

/**
 * Wo er bei Fortschritt `p` der Fahrt ist: auf der glatten Kurve durch die Felder (#65, `glide`), Kurs und Neigung für
 * 3D, die Höhe aus `flightZ`; bei reduzierter Bewegung auf den Feldern, bei `calm` ohne Neigung
 */
function along(r: RideRoute, ride: Pick<Ride, 'to'>, p: number, world: World, h: H, at: RideAt): Spot {
  const len = r.path.length - 1;
  const z = flightZ(p, len, {
    from: h(...cellOf(r, ride, 0)),
    top: topOf(r, world),
    to: h(...cellOf(r, ride, len)),
    rise: riseOf(r, ride),
    sink: SINK,
  });
  return { ...glide(wayOf(r, ride), p, at), z };
}

/**
 * Körper je Bild: Glitzi am Halt der Gegend der Figur oder im Flug (nur seine eigene Fahrt bewegt ihn und setzt die Figur
 * hinein), am Pendel dazu die Wolkenkissen an beiden Halten; leer, solange ihn das Fahrzeug nicht zeigt (`saddled`)
 */
export function flightBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const h: H = (x, y) => standHeight(world, state.openGates, x, y) ?? world.cell(x, y).h;
  const out: RideBody[] = [...star(state, world, at, h), ...aloft(state, at, h)];
  const r = drache.route(world, state);
  if (!r) return out;
  const ride = state.ride?.id === RIDE ? state.ride : undefined;
  const len = r.path.length - 1;
  let spot: Spot;
  if (ride) {
    let p = ride.phase === 'go' ? Math.max(0, ride.pos - ride.speed * (1 - at.frac)) : ride.pos;
    if (at.reduced && p < len) p = Math.floor(p / JUMP) * JUMP;
    spot = along(r, ride, p, world, h, at);
  } else {
    const stop = parked(WOLKEN_SPEC, r, state, world);
    if (!stop) return out;
    const back = { to: stop.end === 'home' ? ('out' as const) : ('home' as const) };
    const { dir, yaw } = glide(wayOf(r, back), 0, { calm: true }); // schaut, wohin er gleich abhebt
    spot = { x: stop.seat[0], y: stop.seat[1], z: h(...stop.seat), dir, yaw };
    const [x, y] = stop.seat;
    out.push({ id: 'wolken:kissen', key: 'wolken:kissen', x, y, z: spot.z, dir: 's', parts: CUSHION, foot: 0 });
  }
  const gold = !ride && !ridden(state.packs, RIDE) && !state.dozing?.includes(RIDE);
  const ground = h(Math.round(spot.x), Math.round(spot.y));
  const high = spot.z - ground > ALOFT;
  const wing = ride?.phase === 'go' && !at.reduced ? flapOf(at.now) : 0; // Flügelschlag nur im Flug
  const key = `${FLIGHT_ID}:${+gold}${+!!ride}${wing}`;
  out.push({
    id: FLIGHT_ID,
    key,
    ...spot,
    parts: model(key, () => dracheRide({ gold, seated: !!ride, wing })),
    ...(ride && seatOf(state)),
    ...(high && { aloft: true as const, foot: 0 }),
  });
  if (wing) out.push(...trail(spot, at.now));
  return out;
}

/** Im Flug sitzt die Figur im Sattel; auf dem Flug zum Vorfeld des Lavators fliegt Pünktchen auf seinem Hals mit (#96) */
const seatOf = (state: State) => ({ seat: true as const, ...(lavaTrip(state) && { spare: NECK }) });

/** Bild des Flügelschlags zur Zeit `now` (ms) */
const flapOf = (now: number) => FLAP[Math.floor(now / BEAT) % FLAP.length]!;

/** Glitzerspur hinter ihm im Flug: Funken in Pastell, nach hinten kleiner, sie funkeln */
function trail(at: Spot, now: number): RideBody[] {
  const [dx, dy] = at.yaw === undefined ? STEP[at.dir] : [Math.cos(at.yaw), Math.sin(at.yaw)];
  return Array.from({ length: TRAIL }, (_, i): RideBody => {
    const k = i + 1;
    const color = GLITTER[(i + Math.floor(now / 200)) % GLITTER.length]!;
    const size = Math.round((0.12 - i * 0.02) * 100) / 100;
    const key = `wolken:spur:${color}:${size}`;
    return {
      id: `wolken:spur:${i}`,
      key,
      x: at.x - dx * k * TRAIL_GAP,
      y: at.y - dy * k * TRAIL_GAP,
      z: at.z + 0.35 - i * 0.06,
      dir: 's',
      parts: model(key, () => sparkParts(color, size)),
      foot: 0,
      aloft: true,
    };
  });
}
const STEP: Record<Dir, readonly [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

/**
 * Glitzi im Zug (#74): Mitfahrer im Wagen der Figur, ohne Sattel, Flügel in Ruhe; Lage und Größe gibt der Wagen
 * (`RideBody.spare`), hier zählt nur das Modell
 */
const ABOARD: RideBody = {
  id: 'glitzi:zug',
  key: 'glitzi:zug',
  x: 0,
  y: 0,
  z: 0,
  dir: 's',
  parts: dracheFly(0),
  foot: 0,
  pillion: true,
};

/** Wo er als Begleiter in der Luft zuletzt gezeichnet war (gleitet zum Feld der Regeln), mit Kurs und Blickrichtung */
let flown: { x: number; y: number; t: number; yaw: number; dir: Dir } | null = null;
/** Der Kurs folgt der Bewegung so weich (ms, ein Drittel des Rests je so viel); ab so viel Weg je Bild zählt sie */
const TURN = 160;
const MOVED = 0.004;

/**
 * Glitzi als Begleiter in der Luft (Wesen mit `aloft`, mitwachsen-drache.ts): neben dem Fahrzeug der Figur oder voraus
 * zu Neuem, ohne Sattel, mit Flügelschlag und Glitzerspur (bei reduzierter Bewegung ruhig, ohne Spur), gleitet weich;
 * Kurs und Blickrichtung folgen der gezeichneten Bewegung (#65: sanft, in 2D mit Hysterese, keine 90°-Sprünge), bei
 * reduzierter Bewegung wie die Regeln (`dir`)
 */
function aloft(state: State, at: RideAt, h: H): RideBody[] {
  const d = state.animals.find((a) => a.id === DRACHE && a.aloft);
  if (!d || d.aboard) flown = null;
  if (!d) return [];
  if (d.aboard) return [ABOARD];
  const side = state.ride ? SIDE : 0; // neben dem Fahrzeug, nicht darin
  const [tx, ty] = [d.x + side, d.y - side / 2];
  const from = flown ?? { x: tx, y: ty, t: at.now, yaw: axisOf(d.dir), dir: d.dir };
  const dt = Math.max(0, at.now - from.t);
  const pull = at.reduced ? 1 : 1 - Math.pow(1 / 3, dt / GLIDE);
  const [x, y] = [from.x + (tx - from.x) * pull, from.y + (ty - from.y) * pull];
  let { yaw, dir } = from;
  if (Math.hypot(x - from.x, y - from.y) > MOVED) {
    const k = 1 - Math.pow(1 / 3, dt / TURN);
    yaw = wrap(yaw + wrap(Math.atan2(y - from.y, x - from.x) - yaw) * k);
    dir = faceFrom(dir, yaw);
  }
  flown = { x, y, t: at.now, yaw, dir };
  const bob = at.reduced ? 0 : Math.sin(at.now / 300) * 0.08;
  const spot: Spot = at.reduced
    ? { x, y, z: h(d.x, d.y) + HIGH + bob, dir: d.dir }
    : { x, y, z: h(d.x, d.y) + HIGH + bob, dir, yaw };
  const wing = at.reduced ? 0 : flapOf(at.now);
  const key = `glitzi:flug:${wing}`;
  const body: RideBody = {
    id: 'glitzi:flug',
    key,
    ...spot,
    parts: model(key, () => dracheFly(wing)),
    foot: 0,
    aloft: true,
  };
  return [body, ...(at.reduced ? [] : trail(spot, at.now))];
}

/**
 * Die Sternschnuppe (Plan, Teil A; #33): Ist er beim Einschlafen fällig geworden (Stufe `faellig`, noch kein Wesen), zieht
 * sie in `STAR_TICKS` Takten von rechts oben am Himmel auf seinen Platz neben dem Bett, mit Glitzerschweif; bei
 * reduzierter Bewegung leuchtet nur ruhig ein Stern an seinem Platz
 */
function star(state: State, world: World, at: RideAt, h: H): RideBody[] {
  const t = (state.tick - state.sleptAt + at.frac) / STAR_TICKS;
  if (!state.sleeping || t >= 1 || stageOf(state.packs, RIDE) !== 'faellig') return [];
  if (state.animals.some((a) => a.id === DRACHE)) return [];
  const spot = cushionOf(world, bettOf(state.packs) ?? 'lichtung');
  if (!spot) return [];
  const k = at.reduced ? 1 : Math.min(1, t * t * (3 - 2 * t)); // weich hinein, weich ankommen
  const z0 = h(...spot) + 0.7;
  const pos = (f: number): Spot => ({
    x: spot[0] + STAR_FROM[0] * (1 - f),
    y: spot[1] + STAR_FROM[1] * (1 - f),
    z: z0 + STAR_FROM[2] * (1 - f),
    dir: 's',
  });
  const head: RideBody = {
    id: 'wolken:stern',
    key: 'wolken:stern',
    ...pos(k),
    parts: STAR_PARTS,
    foot: 0,
    aloft: true,
  };
  if (at.reduced) return [head];
  const tail = [1, 2, 3, 4].map((i): RideBody => {
    const color = GLITTER[i % GLITTER.length]!;
    const key = `wolken:spur:${color}:0.08`;
    return {
      id: `wolken:schweif:${i}`,
      key,
      ...pos(Math.max(0, k - i * 0.05)),
      parts: model(key, () => sparkParts(color, 0.08)),
      foot: 0,
      aloft: true,
    };
  });
  return [head, ...tail];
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
