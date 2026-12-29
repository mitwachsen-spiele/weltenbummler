// Schnecke Schnirkel mit dem Blattwägelchen im Bild, gleich für 2D und 3D (Haken `View2D.bodies`, `rideFx` und
// `goodNight`, mitwachsen-ride-view.ts) – rein, ohne DOM und Three.js (#298 PZ10; Regeln: mitwachsen-schnirkel.ts).
// Körper: an beiden Halten ein großes, flaches Blatt als Halteplatz; Schnirkel mit dem Wägelchen (darin die Figur, oben
// auf dem Haus Glitzi) am Halt der Gegend der Figur oder unterwegs. Unterwegs folgt sie dem Bogen der Strecke, zwischen
// den Takten gleitend wie die Regeln fahren (`ridePos`), die Höhe sanft über Stufen (`smoothRamp`), in 3D stufenlos
// gedreht, bei reduzierter Bewegung in ruhigen Sprüngen (`JUMP`). Ihr Fuß wellt mit dem gefahrenen Weg (`waveAt`: je
// `WAVE_STEP` Felder eine Stellung; Konzept, Risiken: „schnelles Wellen des Fußes zeigt: sie gleitet“; bei reduzierter
// Bewegung und am Halt ruht er). Hinter ihr glitzert eine helle Spur aus Silber und Rosa, die nach hinten kleiner wird
// (`SPUR`, nur unterwegs und nicht bei reduzierter Bewegung; kein Gold). Am Halt steht sie in der Richtung der nächsten
// Fahrt; nach dem Ankommen dreht sie sich in `TURN_TICKS` Takten auf der Stelle dorthin. Abends glimmt ihr Haus
// (`RideAt.evening`).
// Töne (Konzept: ruhig, „nichts im Takt“): einmal beim Anfahren ein weiches „blubb“ C5 → E5, beim Ankommen ein
// einzelnes D5, sonst ein leises Blubb beim Anstoßen; unterwegs still. „Gute Nacht“: Steht sie in Sichtweite des
// Lichtungsbetts, klingt das D5 ganz leise.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schnirkel)

import { bendFor, pointAt as pointOn, type Bend } from '../../../../lib/games/bend';
import { arcAt } from '../../../../lib/games/curve';
import { PER, faceAt, faces, wrap } from '../../../../lib/games/facing';
import type { Dir } from '../../../../lib/games/front';
import { ridePos } from '../../../../lib/games/glide-clock';
import { smoothRamp } from '../../../../lib/games/smooth-ramp';
import type { Point } from '../../../../data/games/mitwachsen';
import {
  SCHNIRKEL_PAD,
  SCHNIRKEL_SPARE,
  WAVE_STEPS,
  schnirkelKey,
  schnirkelParts,
  spurParts,
  type SchnirkelLook,
} from '../../../../data/games/worlds/pilze/mitwachsen-schnirkel-model';
import { dirTo } from '../../mitwachsen-free';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { bedSight, parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { GoodNight, RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { SCHNIRKEL, SCHNIRKEL_SPEC } from './mitwachsen-schnirkel';
import { schnirkel } from './mitwachsen-schnirkel-fahrt';

/** Kennung von Schnirkel samt Wägelchen, in dem die Figur sitzt (`ride:` trifft das Antippen) */
export const SCHNIRKEL_ID = `ride:${SCHNIRKEL}`;
/** Bei reduzierter Bewegung rückt sie in Sprüngen so vieler Felder vor */
export const JUMP = 4;
/** So viele Takte dreht sie sich nach dem Ankommen auf der Stelle in die Richtung der nächsten Fahrt */
export const TURN_TICKS = 12;
/**
 * Je so viele Felder Weg rückt die Welle ihres Fußes eine Stellung weiter (`WAVE_STEPS` Stellungen je Wellenlänge): bei
 * 8 Feldern je Sekunde gut fünf Wellen je Sekunde, gut zu sehen, ohne zu flimmern
 */
export const WAVE_STEP = 0.5;
/** Ab so viel Abend (`RideAt.evening`, 0 … 1) glimmt ihr Haus */
export const DUSK = 0.5;
/**
 * Die Glitzerspur hinter ihr (Konzept: „Hinter ihr eine helle Glitzerspur, die langsam verblasst“): so viele
 * Glanzpunkte, je `SPUR_GAP` Felder auseinander, der erste so weit hinter der Mitte, dass er hinter dem Blatt liegt
 * (`SPUR_FROM`); nach hinten kleiner
 */
export const SPUR = 6;
export const SPUR_GAP = 0.45;
export const SPUR_FROM = 1.0;
/** So viele Felder breit glättet sie die Höhe über Stufen */
const RAMP = 1.5;

type Spot = { x: number; y: number; z: number; yaw: number; dir: Dir; wave: number; s?: number; back?: boolean };
type H = (x: number, y: number) => number;

const ease = (t: number) => t * t * (3 - 2 * t);

/** Schnirkel fährt gerade selbst */
const own = (state: Pick<State, 'ride'>) => (state.ride?.id === SCHNIRKEL ? state.ride : undefined);

/** Stellung der Welle ihres Fußes nach `s` Feldern Weg (0 … `WAVE_STEPS` − 1) */
export const waveAt = (s: number): number =>
  ((Math.floor(Math.max(0, s) / WAVE_STEP) % WAVE_STEPS) + WAVE_STEPS) % WAVE_STEPS;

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

/** Kurs an der Stelle `s` des Bogens, rückwärts gefahren umgedreht */
const yawAt = (b: Bend, s: number, back: boolean) => pointOn(b.curve, s).yaw + (back ? Math.PI : 0);

const looks = new WeakMap<Bend, Dir[][]>();
/** Blickrichtungen in 2D längs der Fahrt (`PER` Proben je Feld, mit Hysterese), je Bogen und Richtung einmal */
function facesOf(b: Bend, back: boolean): Dir[] {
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
const dirOf = (yaw: number): Dir => dirTo(Math.cos(yaw), Math.sin(yaw));

/** Wo Schnirkel gerade ist (unterwegs oder am Halt), mit Blickrichtung und Stellung der Welle; undefined, wenn nicht da */
function poseOf(state: State, world: World, r: RideRoute, b: Bend, h: H, at: RideAt): Spot | undefined {
  const len = r.path.length - 1;
  const z = heightOf(r, h);
  const ride = own(state);
  if (ride) return riding(r, b, ride, z, at);
  const stop = parked(SCHNIRKEL_SPEC, r, state, world);
  if (!stop) return undefined;
  // am Halt: in der Richtung der nächsten Fahrt
  const home = stop.end === 'home';
  const [sx, sy] = stop.seat;
  let yaw = yawAt(b, home ? 0 : b.curve.length, !home);
  // gerade angekommen: Sie dreht sich vom Ende der Fahrt auf der Stelle dorthin
  const since = state.alighted?.id === SCHNIRKEL ? state.tick - state.alighted.at + at.frac : Infinity;
  if (since < TURN_TICKS && !at.reduced) {
    const from = yawAt(b, home ? 0 : b.curve.length, home);
    yaw = from + wrap(yaw - from) * ease(Math.max(0, since) / TURN_TICKS);
  }
  return { x: sx, y: sy, z: z(home ? 0 : len), yaw, dir: dirOf(yaw), wave: 0 };
}

/** Unterwegs: zwischen den Takten weiter wie die Regeln fahren, bei reduzierter Bewegung in Sprüngen auf den Feldern */
function riding(r: RideRoute, b: Bend, ride: Ride, z: (p: number) => number, at: RideAt): Spot {
  const len = r.path.length - 1;
  const back = ride.to !== 'out';
  let q = ridePos(ride, at); // Fortschritt dieser Fahrt
  if (at.reduced && q < len) q = Math.floor(q / JUMP) * JUMP;
  const p = back ? len - q : q; // Feld von `home` aus
  if (at.reduced) {
    const cell = (i: number) => r.path[Math.max(0, Math.min(len, Math.round(i)))]!;
    const [tx, ty] = cell(p);
    const [ax, ay] = cell(back ? p - 1 : p + 1);
    const yaw = Math.atan2(ay - ty, ax - tx);
    return { x: tx, y: ty, z: z(p), yaw, dir: dirOf(yaw), wave: 0 };
  }
  const s = arcAt(b.arcs, p);
  const pt = pointOn(b.curve, s);
  const yaw = pt.yaw + (back ? Math.PI : 0);
  const done = back ? b.curve.length - s : s; // so weit ist sie auf dieser Fahrt geglitten
  return {
    x: pt.x,
    y: pt.y,
    z: z(progressAt(b.arcs, s)),
    yaw,
    dir: faceAt(facesOf(b, back), q),
    wave: waveAt(done),
    s,
    back,
  };
}

/** Halteplatz an beiden Halten */
function pads(r: RideRoute, h: H): RideBody[] {
  const flat = (id: string, [x, y]: Point): RideBody => ({
    id,
    key: 'schnirkel:platz',
    x,
    y,
    z: h(x, y),
    dir: 's',
    parts: SCHNIRKEL_PAD,
    foot: 0,
  });
  return [flat('schnirkel:platz:home', r.stops.home), flat('schnirkel:platz:out', r.stops.out)];
}

/**
 * Die Glitzerspur hinter ihr, unterwegs (`SPUR` Glanzpunkte längs des Bogens hinter dem Blatt, nach hinten kleiner, im
 * Wechsel Silber und Rosa, flach am Boden); hinter dem Anfang der Strecke keine
 */
function spurOf(b: Bend, pose: Spot, h: H, z: (p: number) => number): RideBody[] {
  if (pose.s === undefined) return [];
  const out: RideBody[] = [];
  for (let i = 0; i < SPUR; i++) {
    const behind = SPUR_FROM + i * SPUR_GAP;
    const s = pose.back ? pose.s + behind : pose.s - behind;
    if (s < 0 || s > b.curve.length) break;
    const pt = pointOn(b.curve, s);
    const size = 1 - i / SPUR;
    const pink = i % 2 === 1;
    out.push({
      id: `schnirkel:spur:${i}`,
      key: `schnirkel:spur:${size.toFixed(2)}:${+pink}`,
      x: pt.x,
      y: pt.y,
      z: Math.max(z(progressAt(b.arcs, s)), h(Math.round(pt.x), Math.round(pt.y))),
      dir: 's',
      parts: spurParts(size, pink),
      foot: 0,
      flat: true,
    });
  }
  return out;
}

const memo = new Map<string, RideBody['parts']>();
const model = (look: SchnirkelLook) => {
  const k = schnirkelKey(look);
  let parts = memo.get(k);
  if (!parts) memo.set(k, (parts = schnirkelParts(look)));
  return { key: `${SCHNIRKEL_ID}:${k}`, parts };
};

/**
 * Körper je Bild: Halteplätze an beiden Halten, Schnirkel am Halt der Gegend der Figur oder unterwegs mit ihr samt
 * Glitzerspur; Glitzi oben auf dem Haus, solange er mitfährt. Leer ohne Strecke (Pilztor zu, kein Pilzwald)
 */
export function schnirkelBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = schnirkel.route(world, state);
  const b = r && bendFor(r);
  if (!r || !b) return [];
  const h: H = (x, y) => standHeight(world, state.openGates, x, y) ?? world.cell(x, y).h;
  const out = pads(r, h);
  const pose = poseOf(state, world, r, b, h, at);
  if (!pose) return out;
  const ride = own(state);
  const dusk = (at.evening ?? 0) >= DUSK;
  const gold = !ride && !state.ride && !ridden(state.packs, SCHNIRKEL) && !state.dozing?.includes(SCHNIRKEL);
  const perch = !!ride && state.animals.some((a) => a.aboard); // Glitzi sitzt oben auf dem Haus
  const look = model({ wave: pose.wave, lit: dusk && !!at.lit, rider: !!ride, gold });
  out.push(...spurOf(b, pose, h, heightOf(r, h)), {
    id: SCHNIRKEL_ID,
    key: look.key,
    x: pose.x,
    y: pose.y,
    z: pose.z,
    dir: pose.dir,
    yaw: pose.yaw,
    parts: look.parts,
    ...(ride && { seat: true as const }),
    ...(perch && { spare: SCHNIRKEL_SPARE }),
  });
  return out;
}

const [C5, D5, E5] = SCHNIRKEL_SPEC.signal as readonly [number, number, number];
/** Anfahren: ein weiches „blubb“ C5 → E5 (zwei kurze, sanfte Töne) */
export const BLUBB_GO: readonly Scored[] = [
  [C5, 0.16, 'sine', 0.028, 1.04, 0],
  [E5, 0.22, 'sine', 0.026, 1.03, 0.14],
];
/** Ankommen: ein einzelnes, weiches D5 (der einzige Ton am Ende der Fahrt) */
export const ANKUNFT: readonly Scored[] = [[D5, 0.45, 'sine', 0.026, 1, 0]];
/** Ein leises Blubb (C5, weich, nach unten), wenn man sie anstößt oder sie vor einem Tier wartet */
const BLUBB: readonly Scored[] = [[C5, 0.12, 'sine', 0.02, 0.94, 0]];
/** Gute Nacht: das D5 ganz leise */
export const SCHNIRKEL_NIGHT: readonly Scored[] = [[D5, 0.45, 'sine', 0.012, 1, 0]];

/**
 * Bild und Ton zu einem Ereignis von Schnirkel (ein anderes Fahrzeug: undefined): beim Einsteigen ein Herz (still), beim
 * Anfahren das „blubb“, beim Ankommen das D5 einmal, beim Aussteigen ein Herz (still); Anstoßen, vor einem Tier warten
 * und dagegenlaufen: ein leises Blubb; eine schlafende: nur „Zzz“; sonst still
 */
export function schnirkelFx(e: RideEvent): RideFx | undefined {
  if (e.id !== SCHNIRKEL) return undefined;
  switch (e.what) {
    case 'board':
      return { score: [], who: 'player', heart: true };
    case 'go':
      return { score: BLUBB_GO };
    case 'arrive':
      return { score: ANKUNFT };
    case 'alight':
      return { score: [], who: 'player', heart: true };
    case 'nudge':
    case 'stop':
    case 'snort':
    case 'leave':
      return { score: BLUBB };
    case 'snore':
      return { score: [], zzz: true };
    default:
      return { score: [] };
  }
}

/**
 * „Gute Nacht, Fahrzeuge“ (`View2D.goodNight`): Schläft die Figur im Bett der Lichtung und steht Schnirkel an ihrem Halt
 * in Sichtweite (`bedSight`), klingt ihr D5 ganz leise
 */
export function schnirkelGoodNight(state: State, world: World): GoodNight | undefined {
  const r = schnirkel.route(world, state);
  if (!r || state.dozing?.includes(SCHNIRKEL)) return undefined;
  return bedSight(SCHNIRKEL_SPEC, r, state, world) ? { id: SCHNIRKEL, score: SCHNIRKEL_NIGHT } : undefined;
}
