// Der Traktor im Bild, gleich für 2D und 3D (Haken `View2D.bodies`, `rideFx` und `goodNight`, mitwachsen-ride-view.ts)
// – rein, ohne DOM und Three.js (#147 Aufgabe 7; Regeln: mitwachsen-traktor.ts). Körper: an beiden Halten ein flacher
// Strohfleck, auf der Lichtung daneben der Strohballen; der Anhänger (darin die Figur, vorn auf der Bordwand Glitzi) und
// vor ihm der Traktor (auf dem Dach der alte Specht) am Halt der Gegend der Figur oder unterwegs. Unterwegs folgen beide
// dem Bogen der Strecke (`traktorBend`): der Anhänger an der Stelle der Fahrt, der Traktor eine Deichsel (`HITCH`)
// voraus (`leadAt`), der Anhänger schaut immer zum Traktor (so läuft er in der Kurve hinterher), zwischen den Takten
// gleitend wie die Regeln fahren (`ridePos`), die Höhe sanft über Stufen (`smoothRamp`), bei reduzierter Bewegung in
// ruhigen Sprüngen (`JUMP`). Am Halt steht der Traktor vor dem Anhänger in der Richtung der nächsten Fahrt; nach dem
// Ankommen schwenkt er in `TURN_TICKS` Takten um den Anhänger herum dorthin (wendet, statt zu springen), auf der Seite
// weg vom Strohballen (`swingOf`). Am Waldbett kippt er nach dem Aussteigen den Beerenkorb aus: Fünf Beeren fliegen in
// den Futtertrog (`TIP`), dort liegen seit der ersten Fahrt Beeren.
// Töne (Entwurf H, ruhig): ein weiches Brummen D3 → A3 nur beim Anfahren, zwei Töne beim Ankommen, sonst ein leises
// „Tut“ beim Anstoßen; nie im Takt, unterwegs still. „Gute Nacht“: Steht er in Sichtweite des Lichtungsbetts, brummt er
// leise und tief.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Traktor)

import { arcAt } from '../../../../lib/games/curve';
import { PER, faceAt, faces, wrap } from '../../../../lib/games/facing';
import type { Dir } from '../../../../lib/games/front';
import { ridePos } from '../../../../lib/games/glide-clock';
import { smoothRamp } from '../../../../lib/games/smooth-ramp';
import type { Point } from '../../../../data/games/mitwachsen';
import {
  BERRY,
  BERRY_PILE,
  HITCH,
  ROOF_TOP,
  STRAW_BALE,
  STRAW_PAD,
  TRAKTOR_PERCH,
  tractorParts,
  trailerParts,
} from '../../../../data/games/worlds/wald/mitwachsen-traktor-model';
import { dirTo } from '../../mitwachsen-free';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { bedSight, parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { GoodNight, RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { TRAKTOR, TRAKTOR_SPEC, traktor, traktorBend, type Bend } from './mitwachsen-traktor';
import { holdOf, torAsleep } from './mitwachsen-traktor-tor';
import { GATE } from './mitwachsen-traktor-weg';
import { spechtFlight } from './mitwachsen-specht-look';

/** Kennung des Anhängers, in dem die Figur sitzt (`ride:` trifft das Antippen) */
export const TRAKTOR_ID = `ride:${TRAKTOR}`;
/** Kennung des Traktors davor (trifft ebenso) */
export const TRACTOR_ID = `ride:${TRAKTOR}:zug`;
/** Bei reduzierter Bewegung rückt er in Sprüngen so vieler Felder vor */
export const JUMP = 4;
/** So viele Takte schwenkt der Traktor nach dem Ankommen um den Anhänger herum in die Richtung der nächsten Fahrt */
export const TURN_TICKS = 12;
/** So viele Felder breit glättet er die Höhe über Stufen */
const RAMP = 1.5;
/** Beeren im Futtertrog: so hoch über seinem Boden (in der Mulde, wie die Eicheln) */
export const BERRY_Z = 0.3;
/**
 * Auskippen am Waldbett: so viele Beeren, je so viele Takte nacheinander, jede so lange unterwegs (dazu ein Takt je Feld
 * bis zum Trog), so hoch der Bogen (dazu ein Zehntel je Feld): Der Halt liegt höchstens
 * `NEAR_TROUGH` Felder vom Trog (mitwachsen-traktor.ts)
 */
export const TIP = { berries: 5, gap: 2, flight: 8, lift: 1.2 } as const;

type Spot = { x: number; y: number; z: number; yaw: number };
type H = (x: number, y: number) => number;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Der Traktor fährt gerade selbst */
const own = (state: Pick<State, 'ride'>) => (state.ride?.id === TRAKTOR ? state.ride : undefined);

/** Lage auf dem Bogen bei der Stelle `s` (Felder ab `home`); jenseits der Enden geradeaus weiter */
function pointAt(b: Bend, s: number): { x: number; y: number; yaw: number } {
  const len = b.curve.length;
  if (s >= 0 && s <= len) return b.curve.at(s);
  const end = b.curve.at(s < 0 ? 0 : len);
  const d = s < 0 ? s : s - len;
  return { x: end.x + Math.cos(end.yaw) * d, y: end.y + Math.sin(end.yaw) * d, yaw: end.yaw };
}

/** Fortschritt (Feld der Strecke, gebrochen) an der Stelle `s` des Bogens */
function progressAt(arcs: readonly number[], s: number): number {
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
function heightOf(r: RideRoute, h: H): (p: number) => number {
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

type Look = { trailer: Dir[]; tractor: Dir[] };
const looks = new WeakMap<Bend, Look[]>();
/** Blickrichtungen in 2D längs der Fahrt (`PER` Proben je Feld, mit Hysterese), je Bogen und Richtung einmal */
function facesOf(b: Bend, back: boolean): Look {
  let l = looks.get(b);
  if (!l) looks.set(b, (l = []));
  const k = +back;
  if (!l[k]) {
    const n = b.arcs.length - 1;
    const trailer: number[] = [];
    const tractor: number[] = [];
    for (let i = 0; i <= n * PER; i++) {
      const pose = poseAt(b, arcAt(b.arcs, back ? n - i / PER : i / PER), back);
      trailer.push(pose.trailerYaw);
      tractor.push(pose.tractor.yaw);
    }
    l[k] = { trailer: faces(trailer), tractor: faces(tractor) };
  }
  return l[k];
}

/**
 * Wie weit (Felder längs des Bogens) der Traktor vor dem Anhänger an der Stelle `s` fährt: so weit, dass die Deichsel
 * genau `HITCH` lang bleibt (in der Kurve ist die Sehne kürzer als der Bogen, dort fährt er etwas weiter voraus)
 */
function leadAt(b: Bend, s: number, back: boolean): number {
  const at = pointAt(b, s);
  let d = HITCH;
  for (let k = 0; k < 6; k++) {
    const t = pointAt(b, back ? s - d : s + d);
    const chord = Math.hypot(t.x - at.x, t.y - at.y);
    if (chord < 1e-6 || Math.abs(chord - HITCH) < 1e-4) break;
    d = Math.min(2 * HITCH, d * (HITCH / chord));
  }
  return d;
}

/**
 * Anhänger an der Stelle `s` des Bogens, der Traktor voraus in Fahrtrichtung (Deichsel `HITCH`, `leadAt`); der Anhänger
 * schaut zum Traktor
 */
function poseAt(b: Bend, s: number, back: boolean) {
  const trailer = pointAt(b, s);
  const lead = leadAt(b, s, back);
  const t = pointAt(b, back ? s - lead : s + lead);
  const tractor = { ...t, yaw: back ? wrap(t.yaw + Math.PI) : t.yaw };
  return { trailer, tractor, lead, trailerYaw: Math.atan2(tractor.y - trailer.y, tractor.x - trailer.x) };
}

/** Kurs zum Winkel als Blickrichtung in 2D (ohne Hysterese) */
const dirOf = (yaw: number): Dir => dirTo(Math.cos(yaw), Math.sin(yaw));

/** Wo Anhänger und Traktor gerade sind (unterwegs oder am Halt), mit Blickrichtung in 2D; undefined, wenn nicht da */
function posesOf(
  state: State,
  world: World,
  r: RideRoute,
  b: Bend,
  h: H,
  at: RideAt,
): { trailer: Spot & { dir: Dir }; tractor: Spot & { dir: Dir } } | undefined {
  const len = r.path.length - 1;
  const z = heightOf(r, h);
  const ride = own(state);
  if (ride) return riding(r, b, ride, z, at);
  const stop = parked(TRAKTOR_SPEC, r, state, world);
  if (!stop) return undefined;
  // am Halt: der Anhänger auf seinem Feld, der Traktor davor in der Richtung der nächsten Fahrt
  const home = stop.end === 'home';
  const [sx, sy] = stop.seat;
  const p = home ? 0 : len;
  const ahead = pointAt(b, home ? HITCH : b.curve.length - HITCH);
  let yaw = Math.atan2(ahead.y - sy, ahead.x - sx);
  // gerade angekommen: Er schwenkt vom Ende der Fahrt um den Anhänger herum dorthin
  const since = state.alighted?.id === TRAKTOR ? state.tick - state.alighted.at + at.frac : Infinity;
  if (since < TURN_TICKS && !at.reduced) {
    const came = pointAt(b, home ? -HITCH : b.curve.length + HITCH);
    const from = Math.atan2(came.y - sy, came.x - sx);
    const t = Math.max(0, since) / TURN_TICKS;
    yaw = from + swingOf(r, stop.end, stop.seat, from, yaw) * t * t * (3 - 2 * t);
  }
  const tx = sx + Math.cos(yaw) * HITCH;
  const ty = sy + Math.sin(yaw) * HITCH;
  const tz = z(progressAt(b.arcs, home ? HITCH : b.curve.length - HITCH));
  return {
    trailer: { x: sx, y: sy, z: z(p), yaw, dir: dirOf(yaw) },
    tractor: { x: tx, y: ty, z: tz, yaw, dir: dirOf(yaw) },
  };
}

/** So viele Proben je Schwenk prüft `swingOf` */
const SWING_PROBES = 24;
const swings = new WeakMap<RideRoute, Partial<Record<'home' | 'out', number>>>();
/**
 * Um wie viel (Bogenmaß, mit Vorzeichen) der Traktor am Halt `end` nach dem Ankommen um den Anhänger schwenkt, von `from`
 * nach `to`: der kürzere Weg, außer der andere bleibt weiter weg vom Strohballen (`shedOut`, `shed`); so fährt er nie
 * durch den Ballen (je Strecke und Halt einmal)
 */
function swingOf(r: RideRoute, end: 'home' | 'out', [sx, sy]: Point, from: number, to: number): number {
  let memo = swings.get(r);
  if (!memo) swings.set(r, (memo = {}));
  const known = memo[end];
  if (known !== undefined) return known;
  const short = wrap(to - from);
  const long = short - Math.sign(short) * 2 * Math.PI;
  const bales = end === 'out' ? (r.shedOut ?? []) : r.shed;
  const clear = (turn: number) => {
    let min = Infinity;
    for (let k = 0; k <= SWING_PROBES; k++) {
      const a = from + (turn * k) / SWING_PROBES;
      const [x, y] = [sx + Math.cos(a) * HITCH, sy + Math.sin(a) * HITCH];
      for (const [bx, by] of bales) min = Math.min(min, Math.hypot(x - bx, y - by));
    }
    return min;
  };
  const turn = short && bales.length && clear(long) > clear(short) + 1e-9 ? long : short;
  memo[end] = turn;
  return turn;
}

/** Unterwegs: zwischen den Takten weiter wie die Regeln fahren, bei reduzierter Bewegung in Sprüngen auf den Feldern */
function riding(r: RideRoute, b: Bend, ride: Ride, z: (p: number) => number, at: RideAt) {
  const len = r.path.length - 1;
  const back = ride.to !== 'out';
  let q = ridePos(ride, at); // Fortschritt dieser Fahrt
  if (at.reduced && q < len) q = Math.floor(q / JUMP) * JUMP;
  const p = back ? len - q : q; // Feld von `home` aus
  const l = facesOf(b, back);
  if (at.reduced) {
    const cell = (i: number) => r.path[Math.max(0, Math.min(len, Math.round(i)))]!;
    const [tx, ty] = cell(p);
    const [ax, ay] = cell(back ? p - 1 : p + 1);
    const yaw = Math.atan2(ay - ty, ax - tx);
    const dir = dirOf(yaw);
    return {
      trailer: { x: tx, y: ty, z: z(p), yaw, dir },
      tractor: { x: tx + Math.cos(yaw) * HITCH, y: ty + Math.sin(yaw) * HITCH, z: z(p), yaw, dir },
    };
  }
  const s = arcAt(b.arcs, p);
  const pose = poseAt(b, s, back);
  const pt = progressAt(b.arcs, back ? s - pose.lead : s + pose.lead);
  return {
    trailer: { ...pose.trailer, z: z(p), yaw: pose.trailerYaw, dir: faceAt(l.trailer, q) },
    tractor: { ...pose.tractor, z: z(pt), dir: faceAt(l.tractor, q) },
  };
}

/** Strohfleck an beiden Halten, der Strohballen auf der Lichtung */
function halts(r: RideRoute, h: H): RideBody[] {
  const flat = (id: string, [x, y]: Point): RideBody => ({
    id,
    key: 'traktor:stroh',
    x,
    y,
    z: h(x, y),
    dir: 's',
    parts: STRAW_PAD,
    foot: 0,
  });
  const out = [flat('traktor:stroh:home', r.stops.home), flat('traktor:stroh:out', r.stops.out)];
  for (const [x, y] of r.shedOut ?? [])
    out.push({ id: 'traktor:ballen', key: 'traktor:ballen', x, y, z: h(x, y), dir: 's', parts: STRAW_BALE });
  return out;
}

const memo = new Map<string, RideBody['parts']>();
const model = (key: string, make: () => RideBody['parts']) => memo.get(key) ?? (memo.set(key, make()), memo.get(key)!);

/** Beeren im Futtertrog am Waldbett (seit der ersten Fahrt) und die, die beim Auskippen gerade fliegen */
function berries(state: State, world: World, r: RideRoute, at: RideAt): RideBody[] {
  const food = world.worlds.includes('wald') ? world.homes.wald?.food : undefined;
  if (!food || !ridden(state.packs, TRAKTOR)) return [];
  const [fx, fy] = food;
  const fz = world.cell(fx, fy).h + BERRY_Z;
  const out: RideBody[] = [
    { id: 'traktor:beeren', key: 'traktor:beeren', x: fx, y: fy, z: fz, dir: 's', parts: BERRY_PILE, foot: 0 },
  ];
  // gerade am Waldbett ausgestiegen: der Korb kippt, fünf Beeren fliegen im Bogen in den Trog
  const since = state.alighted?.id === TRAKTOR ? state.tick - state.alighted.at + at.frac : Infinity;
  const [hx, hy] = r.stops.home;
  const far = Math.hypot(fx - hx, fy - hy);
  const flight = TIP.flight + Math.round(far);
  if (at.reduced || state.docked?.[TRAKTOR] !== 'home' || since > TIP.berries * TIP.gap + flight) return out;
  const hz = world.cell(hx, hy).h + 0.45;
  const lift = TIP.lift + far / 10;
  for (let k = 0; k < TIP.berries; k++) {
    const t = (since - k * TIP.gap) / flight;
    if (t < 0 || t > 1) continue;
    out.push({
      id: `traktor:beere:${k}`,
      key: 'traktor:beere',
      x: hx + (fx - hx) * t,
      y: hy + (fy - hy) * t,
      z: hz + (fz - hz) * t + 4 * lift * t * (1 - t),
      dir: 's',
      parts: BERRY,
      foot: 0,
      aloft: true,
    });
  }
  return out;
}

/**
 * Körper je Bild: Strohflecken an beiden Halten und der Strohballen, Anhänger und Traktor am Halt der Gegend der Figur
 * oder unterwegs mit ihr, die Beeren im Futtertrog. Leer ohne Strecke (Tor im Spechtbaum zu, keine Wald-Welt)
 */
export function traktorBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = traktor.route(world, state);
  const b = r && traktorBend(r);
  if (!r || !b) return [];
  const h: H = (x, y) => standHeight(world, state.openGates, x, y) ?? world.cell(x, y).h;
  const tor = holdOf(r) !== undefined; // die Fahrt der Öffnung (Aufgabe 9): ohne Strohflecken, er kommt nur einmal
  const out = [...(tor ? [] : halts(r, h)), ...berries(state, world, r, at)];
  const poses = posesOf(state, world, r, b, h, at);
  if (!poses) return out;
  // der alte Specht auf dem Dach: im Ritual fliegt er ins Spechtloch und bleibt im Nest, zur Bettzeit schläft er
  const away = tor && (state.heave?.gate === GATE || state.openGates.includes(GATE));
  const specht = away ? 'weg' : torAsleep(state) ? 'schlaeft' : 'wach';
  if (away) out.push(...spechtFlight(state, world, at, [poses.tractor.x, poses.tractor.y, poses.tractor.z + ROOF_TOP]));
  const ride = !!own(state);
  const gold = !ride && !ridden(state.packs, TRAKTOR) && !state.dozing?.includes(TRAKTOR);
  const perch = ride && state.animals.some((a) => a.aboard); // Glitzi sitzt vorn auf der Bordwand
  const key = `${TRAKTOR_ID}:${+gold}${+ride}`;
  out.push(
    {
      id: TRACTOR_ID,
      key: specht === 'wach' ? TRACTOR_ID : `${TRACTOR_ID}:${specht}`, // je Bild des Spechts ein eigenes Modell
      ...poses.tractor,
      parts: tractorParts(specht),
    },
    {
      id: TRAKTOR_ID,
      key,
      ...poses.trailer,
      parts: model(key, () => trailerParts({ gold, rider: ride })),
      ...(ride && { seat: true as const }),
      ...(perch && { spare: TRAKTOR_PERCH }),
    },
  );
  return out;
}

const [D3, A3] = TRAKTOR_SPEC.signal as readonly [number, number];
/** Weiches Brummen des Motors beim Anfahren: D3 gleitet in 0,6 s auf A3 (Entwurf H), leise */
export const BRUMM: readonly Scored[] = [
  [D3, 0.6, 'triangle', 0.05, A3 / D3, 0],
  [D3 / 2, 0.5, 'sine', 0.03, A3 / D3, 0.02],
];
/** Ankommen: zwei Töne abwärts, A3 und D3 */
export const ANKUNFT: readonly Scored[] = [
  [A3, 0.16, 'sine', 0.04, 1, 0],
  [D3, 0.26, 'sine', 0.04, 1, 0.16],
];
/** Ein leises „Tut“ (A3), wenn man ihn anstößt oder er vor einem Tier wartet */
const TUT: readonly Scored[] = [[A3, 0.12, 'sine', 0.03, 1, 0]];
/** Gute Nacht: ganz leise und tief brummen, zweimal */
export const TRAKTOR_NIGHT: readonly Scored[] = [
  [D3 / 2, 0.5, 'sine', 0.025, 1, 0],
  [D3 / 2, 0.6, 'sine', 0.02, 1, 0.7],
];

/**
 * Bild und Ton zu einem Ereignis des Traktors (ein anderes Fahrzeug: undefined): beim Einsteigen ein Herz und ein
 * leises Tut, Brummen nur beim Anfahren, zwei Töne beim Ankommen, beim Aussteigen ein Herz (still); Anstoßen, vor einem
 * Tier warten und dagegenlaufen: ein leises Tut; schläft er mit dem Specht, nur „Zzz“ (still); Winken unterwegs still
 */
export function traktorFx(e: RideEvent): RideFx | undefined {
  if (e.id !== TRAKTOR) return undefined;
  switch (e.what) {
    case 'board':
      return { score: TUT, who: 'player', heart: true };
    case 'go':
      return { score: BRUMM };
    case 'arrive':
      return { score: ANKUNFT };
    case 'alight':
      return { score: [], who: 'player', heart: true };
    case 'nudge':
    case 'stop':
    case 'snort':
    case 'leave':
      return { score: TUT };
    case 'snore':
      return { score: [], zzz: true }; // schläft mit dem Specht (#147 Aufgabe 9): nur „Zzz“, still

    default:
      return { score: [] };
  }
}

/**
 * „Gute Nacht, Fahrzeuge“ (`View2D.goodNight`): Schläft die Figur im Bett der Lichtung und steht der Traktor an seinem
 * Halt in Sichtweite (`bedSight`), brummt er ganz leise und tief gute Nacht
 */
export function traktorGoodNight(state: State, world: World): GoodNight | undefined {
  const r = traktor.route(world, state);
  if (!r || state.dozing?.includes(TRAKTOR)) return undefined;
  return bedSight(TRAKTOR_SPEC, r, state, world) ? { id: TRAKTOR, score: TRAKTOR_NIGHT } : undefined;
}

/** Abstand (Schachbrett) zwischen Halt und Futtertrog am Waldbett: so weit fliegen die Beeren (für Tests und Messung) */
export const throwOf = (world: World, r: RideRoute): number | undefined => {
  const food = world.homes.wald?.food;
  return food ? cheb(food, r.stops.home) : undefined;
};
