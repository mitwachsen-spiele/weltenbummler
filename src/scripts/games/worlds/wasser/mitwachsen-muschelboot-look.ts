// Das Muschelboot im Bild, gleich für 2D und 3D (Haken `View2D.bodies`, `rideFx` und `goodNight`, mitwachsen-ride-view.ts)
// – rein, ohne DOM und Three.js (#235 W10b; Regeln: mitwachsen-muschelboot.ts). Körper: an beiden Halten ein flacher
// Halteplatz aus Treibholz-Bohlen; das Boot (darin die Figur, oben auf der eingerollten Spitze Glitzi) am Halt der Gegend
// der Figur oder unterwegs. Unterwegs folgt es dem Bogen der Strecke, zwischen den Takten gleitend wie die Regeln fahren
// (`ridePos`), die Höhe sanft über Stufen (`smoothRamp`), in 3D stufenlos gedreht, bei reduzierter Bewegung in ruhigen
// Sprüngen (`JUMP`). Die Schaufeln der vier Räder drehen sich mit dem gefahrenen Weg (`turnAt`: je `PADDLE_STEP` Felder
// eine Stellung, so liest sich das Drehen vorwärts; bei reduzierter Bewegung und am Halt stehen sie). Am Halt steht es in
// der Richtung der nächsten Fahrt; nach dem Ankommen dreht es sich in `TURN_TICKS` Takten auf der Stelle dorthin (wendet,
// statt zu springen). Abends hängt die Laterne am Bug (`RideAt.evening`).
// Töne (Konzept: ruhig, „nichts im Takt“): einmal beim Anfahren ein weiches Plätschern D4 → G4, beim Ankommen ein
// einzelnes D5, sonst ein leises Blubb beim Anstoßen; unterwegs still. „Gute Nacht“: Steht es in Sichtweite des
// Lichtungsbetts, klingt das D5 ganz leise.
// Seit W11 (Öffnung, Bild der Otter in mitwachsen-otter-look.ts): Auf der Fahrt der Öffnung gibt es keine Halteplätze;
// am Morgen rollt es die letzten Felder herauf neben das Bett (`rollSpot`, rückwärts zum Bett hin gesehen) und wendet
// dann auf der Stelle (bis `MORNING.turn`); die Otter sitzen darin (`otterSeatOf`), und solange das Kind auf den
// Wellensteinen steht, sitzt es nicht im Boot (`kindOut`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelboot)

import { bendFor, pointAt as pointOn, type Bend } from '../../../../lib/games/bend';
import { arcAt } from '../../../../lib/games/curve';
import { PER, faceAt, faces, wrap } from '../../../../lib/games/facing';
import type { Dir } from '../../../../lib/games/front';
import { ridePos } from '../../../../lib/games/glide-clock';
import { smoothRamp } from '../../../../lib/games/smooth-ramp';
import type { Point } from '../../../../data/games/mitwachsen';
import {
  MUSCHELBOOT_PAD,
  MUSCHELBOOT_SPARE,
  WHEEL_STEPS,
  muschelbootKey,
  muschelbootParts,
  type MuschelbootLook,
} from '../../../../data/games/worlds/wasser/mitwachsen-muschelboot-model';
import { dirTo } from '../../mitwachsen-free';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { bedSight, parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { GoodNight, RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { MUSCHELBOOT, MUSCHELBOOT_SPEC } from './mitwachsen-muschelboot';
import { muschelboot, torOn } from './mitwachsen-muschelboot-fahrt';
import { MORNING, morningAt } from './mitwachsen-otter';
import { kindOut, otterSeatOf, rollSpot } from './mitwachsen-otter-look';

/** Kennung des Boots, in dem die Figur sitzt (`ride:` trifft das Antippen) */
export const MUSCHELBOOT_ID = `ride:${MUSCHELBOOT}`;
/** Bei reduzierter Bewegung rückt es in Sprüngen so vieler Felder vor */
export const JUMP = 4;
/** So viele Takte dreht es sich nach dem Ankommen auf der Stelle in die Richtung der nächsten Fahrt */
export const TURN_TICKS = 12;
/**
 * Je so viele Felder Weg rücken die Schaufeln eine Stellung weiter (20°, `WHEEL_STEPS` Stellungen je Teilung von 60°):
 * langsamer als ein echtes Rad rollte (es drehte sich bei 8 Feldern je Sekunde sechsmal), so sieht man das Paddeln
 * vorwärts und es flimmert nicht
 */
export const PADDLE_STEP = 0.2;
/** Ab so viel Abend (`RideAt.evening`, 0 … 1) hängt die Laterne am Bug */
export const DUSK = 0.5;
/** So viele Felder breit glättet es die Höhe über Stufen */
const RAMP = 1.5;

type Spot = { x: number; y: number; z: number; yaw: number; dir: Dir; turn: number };
type H = (x: number, y: number) => number;

const ease = (t: number) => t * t * (3 - 2 * t);

/** Das Muschelboot fährt gerade selbst */
const own = (state: Pick<State, 'ride'>) => (state.ride?.id === MUSCHELBOOT ? state.ride : undefined);

/** Stellung der Schaufeln nach `s` Feldern Weg (0 … `WHEEL_STEPS` − 1) */
export const turnAt = (s: number): number =>
  ((Math.floor(Math.max(0, s) / PADDLE_STEP) % WHEEL_STEPS) + WHEEL_STEPS) % WHEEL_STEPS;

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

/** Wo das Boot gerade ist (unterwegs oder am Halt), mit Blickrichtung und Stellung der Schaufeln; undefined, wenn nicht da */
function poseOf(state: State, world: World, r: RideRoute, b: Bend, h: H, at: RideAt): Spot | undefined {
  const len = r.path.length - 1;
  const z = heightOf(r, h);
  const ride = own(state);
  if (ride) return riding(r, b, ride, z, at);
  const stop = parked(MUSCHELBOOT_SPEC, r, state, world);
  if (!stop) return undefined;
  // am Morgen der Öffnung (W11): Es rollt noch herauf, dann wendet es auf der Stelle
  const roll = rollSpot(state, world, at);
  if (roll) {
    const turn = turnAt(Math.hypot(roll.x - stop.seat[0], roll.y - stop.seat[1]));
    return {
      x: roll.x,
      y: roll.y,
      z: h(Math.round(roll.x), Math.round(roll.y)),
      yaw: roll.yaw,
      dir: dirOf(roll.yaw),
      turn,
    };
  }
  // am Halt: in der Richtung der nächsten Fahrt
  const home = stop.end === 'home';
  const [sx, sy] = stop.seat;
  let yaw = yawAt(b, home ? 0 : b.curve.length, !home);
  const morning = morningAt(state);
  const wend = morning === undefined || at.reduced ? Infinity : state.tick - morning + at.frac - MORNING.roll;
  if (wend >= 0 && wend < MORNING.turn - MORNING.roll) {
    // vom Kurs zum Bett hin (so kam es herauf) eine halbe Drehung in die Richtung der Fahrt
    const turned = yaw + Math.PI * (1 + ease(wend / (MORNING.turn - MORNING.roll)));
    return { x: sx, y: sy, z: z(0), yaw: turned, dir: dirOf(turned), turn: 0 };
  }
  // gerade angekommen: Es dreht sich vom Ende der Fahrt auf der Stelle dorthin
  const since = state.alighted?.id === MUSCHELBOOT ? state.tick - state.alighted.at + at.frac : Infinity;
  if (since < TURN_TICKS && !at.reduced) {
    const from = yawAt(b, home ? 0 : b.curve.length, home);
    yaw = from + wrap(yaw - from) * ease(Math.max(0, since) / TURN_TICKS);
  }
  return { x: sx, y: sy, z: z(home ? 0 : len), yaw, dir: dirOf(yaw), turn: 0 };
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
    return { x: tx, y: ty, z: z(p), yaw, dir: dirOf(yaw), turn: 0 };
  }
  const s = arcAt(b.arcs, p);
  const pt = pointOn(b.curve, s);
  const yaw = pt.yaw + (back ? Math.PI : 0);
  const done = back ? b.curve.length - s : s; // so weit ist es auf dieser Fahrt gerollt
  return {
    x: pt.x,
    y: pt.y,
    z: z(progressAt(b.arcs, s)),
    yaw,
    dir: faceAt(facesOf(b, back), q),
    turn: turnAt(done),
  };
}

/** Halteplatz an beiden Halten */
function pads(r: RideRoute, h: H): RideBody[] {
  const flat = (id: string, [x, y]: Point): RideBody => ({
    id,
    key: 'muschelboot:platz',
    x,
    y,
    z: h(x, y),
    dir: 's',
    parts: MUSCHELBOOT_PAD,
    foot: 0,
  });
  return [flat('muschelboot:platz:home', r.stops.home), flat('muschelboot:platz:out', r.stops.out)];
}

const memo = new Map<string, RideBody['parts']>();
const model = (look: MuschelbootLook) => {
  const k = muschelbootKey(look);
  let parts = memo.get(k);
  if (!parts) memo.set(k, (parts = muschelbootParts(look)));
  return { key: `${MUSCHELBOOT_ID}:${k}`, parts };
};

/**
 * Körper je Bild: Halteplätze an beiden Halten, das Boot am Halt der Gegend der Figur oder unterwegs mit ihr; Glitzi auf
 * der Spitze, solange er mitfährt. Leer ohne Strecke (Muscheltor zu, keine Wasserwelt)
 */
export function muschelbootBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = muschelboot.route(world, state);
  const b = r && bendFor(r);
  if (!r || !b) return [];
  const h: H = (x, y) => standHeight(world, state.openGates, x, y) ?? world.cell(x, y).h;
  const out = torOn(state) ? [] : pads(r, h); // die Fahrt der Öffnung hat keine Halteplätze (W11)
  const pose = poseOf(state, world, r, b, h, at);
  if (!pose) return out;
  const ride = own(state);
  const seated = !!ride && !kindOut(state, at.frac, at.reduced); // auf den Wellensteinen sitzt es nicht darin (W11)
  const dusk = (at.evening ?? 0) >= DUSK;
  const gold = !ride && !state.ride && !ridden(state.packs, MUSCHELBOOT) && !state.dozing?.includes(MUSCHELBOOT);
  const perch = !!ride && state.animals.some((a) => a.aboard); // Glitzi sitzt hinten oben auf der Spitze
  const otter = otterSeatOf(state, at.reduced); // die Otter im Boot (Fahrt der Öffnung, W11)
  const look = model({ turn: pose.turn, lit: dusk && !!at.lit, rider: seated, gold, ...(otter && { otter }) });
  out.push({
    id: MUSCHELBOOT_ID,
    key: look.key,
    x: pose.x,
    y: pose.y,
    z: pose.z,
    dir: pose.dir,
    yaw: pose.yaw,
    parts: look.parts,
    ...(seated && { seat: true as const }),
    ...(perch && { spare: MUSCHELBOOT_SPARE }),
  });
  return out;
}

const [D4, G4, D5] = MUSCHELBOOT_SPEC.signal as readonly [number, number, number];
/** Anfahren: ein weiches Plätschern D4 → G4 (zwei kurze, sanfte Tropfen) */
export const PLITSCH: readonly Scored[] = [
  [D4, 0.22, 'sine', 0.03, 1.06, 0],
  [G4, 0.26, 'sine', 0.028, 1.05, 0.18],
];
/** Ankommen: ein einzelnes, weiches D5 (der einzige Ton am Ende der Fahrt) */
export const ANKUNFT: readonly Scored[] = [[D5, 0.5, 'sine', 0.028, 1, 0]];
/** Ein leises Blubb (G4, weich), wenn man es anstößt oder es vor einem Tier wartet */
const BLUBB: readonly Scored[] = [[G4, 0.12, 'sine', 0.022, 0.92, 0]];
/** Gute Nacht: das D5 ganz leise */
export const MUSCHELBOOT_NIGHT: readonly Scored[] = [[D5, 0.5, 'sine', 0.014, 1, 0]];

/**
 * Bild und Ton zu einem Ereignis des Muschelboots (ein anderes Fahrzeug: undefined): beim Einsteigen ein Herz (still),
 * beim Anfahren das Plätschern, beim Ankommen das D5 einmal, beim Aussteigen ein Herz (still); Anstoßen, vor einem Tier
 * warten und dagegenlaufen: ein leises Blubb; ein schlafendes: nur „Zzz“; sonst still
 */
export function muschelbootFx(e: RideEvent): RideFx | undefined {
  if (e.id !== MUSCHELBOOT) return undefined;
  switch (e.what) {
    case 'board':
      return { score: [], who: 'player', heart: true };
    case 'go':
      return { score: PLITSCH };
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
 * „Gute Nacht, Fahrzeuge“ (`View2D.goodNight`): Schläft die Figur im Bett der Lichtung und steht das Muschelboot an
 * seinem Halt in Sichtweite (`bedSight`), klingt sein D5 ganz leise
 */
export function muschelbootGoodNight(state: State, world: World): GoodNight | undefined {
  const r = muschelboot.route(world, state);
  if (!r || state.dozing?.includes(MUSCHELBOOT)) return undefined;
  return bedSight(MUSCHELBOOT_SPEC, r, state, world) ? { id: MUSCHELBOOT, score: MUSCHELBOOT_NIGHT } : undefined;
}
