// Das Muschelboot im Bild, gleich für 2D und 3D (Haken `View2D.bodies`, `rideFx` und `goodNight`, mitwachsen-ride-view.ts)
// – rein, ohne DOM und Three.js (#235 W10b; Regeln: mitwachsen-muschelboot.ts). Körper: an beiden Halten ein flacher
// Halteplatz aus Treibholz-Bohlen; das Boot (darin die Figur, oben auf der eingerollten Spitze Glitzi) am Halt der Gegend
// der Figur oder unterwegs. Unterwegs folgt es dem Bogen der Strecke, zwischen den Takten gleitend wie die Regeln fahren
// (`ridePos`), die Höhe sanft über Stufen (`smoothRamp`), in 3D stufenlos gedreht, bei reduzierter Bewegung in ruhigen
// Sprüngen (`JUMP`); wo es steht, rechnet das gemeinsame Bild des Pendels (`pendelPose` in mitwachsen-ride-pendel-look.ts,
// seit #298 PZ10 auch für Schnirkel). Die Schaufeln der vier Räder drehen sich mit dem gefahrenen Weg (`turnAt`: je `PADDLE_STEP` Felder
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

import { bendFor, type Bend } from '../../../../lib/games/bend';
import type { Dir } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import {
  MUSCHELBOOT_PAD,
  MUSCHELBOOT_SPARE,
  WHEEL_STEPS,
  muschelbootKey,
  muschelbootParts,
  type MuschelbootLook,
} from '../../../../data/games/worlds/wasser/mitwachsen-muschelboot-model';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { bedSight } from '../../mitwachsen-ride-kit';
import { dirOf, heightOf, pendelPose, restYaw, type H, type PoseSpec } from '../../mitwachsen-ride-pendel-look';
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

type Spot = { x: number; y: number; z: number; yaw: number; dir: Dir; turn: number };

const ease = (t: number) => t * t * (3 - 2 * t);

/** Das Muschelboot fährt gerade selbst */
const own = (state: Pick<State, 'ride'>) => (state.ride?.id === MUSCHELBOOT ? state.ride : undefined);

/**
 * Stellung der Schaufeln nach `s` Feldern Weg (0 … `WHEEL_STEPS` − 1); `s` darf negativ sein (Heraufrollen am Morgen:
 * der Weg bis zum Sitz, negativ gezählt, so wächst er und endet bei 0 in der Stellung, in der das Boot dann steht)
 */
export const turnAt = (s: number): number => ((Math.floor(s / PADDLE_STEP) % WHEEL_STEPS) + WHEEL_STEPS) % WHEEL_STEPS;

/**
 * Seine Pose aus dem gemeinsamen Pendel (`pendelPose`); am Halt vorher der Morgen der Öffnung (W11): Es rollt noch
 * herauf (`rollSpot`, die Schaufeln drehen mit dem Weg bis zum Sitz), dann wendet es auf der Stelle eine halbe Drehung
 * vom Kurs zum Bett hin (so kam es herauf) in die Richtung der Fahrt
 */
function poseOf(state: State, world: World, r: RideRoute, b: Bend, h: H, at: RideAt): Spot | undefined {
  const rest: PoseSpec['rest'] = (stop) => {
    const roll = rollSpot(state, world, at);
    if (roll) {
      const done = -Math.hypot(roll.x - stop.seat[0], roll.y - stop.seat[1]); // wächst bis 0 am Sitz (#353)
      const z = h(Math.round(roll.x), Math.round(roll.y));
      return { x: roll.x, y: roll.y, z, yaw: roll.yaw, dir: dirOf(roll.yaw), done };
    }
    const morning = morningAt(state);
    const wend = morning === undefined || at.reduced ? Infinity : state.tick - morning + at.frac - MORNING.roll;
    if (!(wend >= 0 && wend < MORNING.turn - MORNING.roll)) return undefined;
    const [sx, sy] = stop.seat;
    const turned = restYaw(b, stop.end) + Math.PI * (1 + ease(wend / (MORNING.turn - MORNING.roll)));
    return { x: sx, y: sy, z: heightOf(r, h)(0), yaw: turned, dir: dirOf(turned), done: 0 };
  };
  const pose = pendelPose(
    { spec: MUSCHELBOOT_SPEC, jump: JUMP, turnTicks: TURN_TICKS, rest },
    state,
    world,
    r,
    b,
    h,
    at,
  );
  return pose && { x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw, dir: pose.dir, turn: turnAt(pose.done) };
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
