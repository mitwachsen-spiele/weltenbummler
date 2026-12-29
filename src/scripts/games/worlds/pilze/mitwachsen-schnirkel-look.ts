// Schnecke Schnirkel mit dem Blattwägelchen im Bild, gleich für 2D und 3D (Haken `View2D.bodies`, `rideFx` und
// `goodNight`, mitwachsen-ride-view.ts) – rein, ohne DOM und Three.js (#298 PZ10; Regeln: mitwachsen-schnirkel.ts).
// Körper: an beiden Halten ein großes, flaches Blatt als Halteplatz; Schnirkel mit dem Wägelchen (darin die Figur, oben
// auf dem Haus Glitzi) am Halt der Gegend der Figur oder unterwegs. Unterwegs folgt sie dem Bogen der Strecke, zwischen
// den Takten gleitend wie die Regeln fahren (`ridePos`), die Höhe sanft über Stufen (`smoothRamp`), in 3D stufenlos
// gedreht, bei reduzierter Bewegung in ruhigen Sprüngen (`JUMP`); wo sie steht, rechnet das gemeinsame Bild des Pendels
// (`pendelPose` in mitwachsen-ride-pendel-look.ts, wie beim Muschelboot). Ihr Fuß wellt mit dem gefahrenen Weg (`waveAt`: je
// `WAVE_STEP` Felder eine Stellung; Konzept, Risiken: „schnelles Wellen des Fußes zeigt: sie gleitet“; bei reduzierter
// Bewegung und am Halt ruht er). Hinter ihr glitzert eine helle Spur aus Silber und Rosa, die nach hinten kleiner wird
// (`SPUR`, nur unterwegs und nicht bei reduzierter Bewegung; kein Gold). Am Halt steht sie in der Richtung der nächsten
// Fahrt; nach dem Ankommen dreht sie sich in `TURN_TICKS` Takten auf der Stelle dorthin. Abends glimmt ihr Haus
// (`RideAt.evening`).
// Seit PZ11 (Öffnung, Bild der kleinen Schnecke und des Rituals in mitwachsen-schnirkel-bote-look.ts): Auf der Fahrt der
// Öffnung gibt es keine Halteplätze; am Morgen wackelt sie mit den Fühlern (`feelAt`), zur „ins Bett“-Zeit hat sie sich
// ins Haus zurückgezogen (`tucked`), und solange das Kind auf dem blauen Pilzhut steht, sitzt es nicht im Wägelchen
// (`kindOut`).
// Töne (Konzept: ruhig, „nichts im Takt“): einmal beim Anfahren ein weiches „blubb“ C5 → E5, beim Ankommen ein
// einzelnes D5, sonst ein leises Blubb beim Anstoßen; unterwegs still. „Gute Nacht“: Steht sie in Sichtweite des
// Lichtungsbetts, klingt das D5 ganz leise.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schnirkel)

import { bendFor, pointAt as pointOn, type Bend } from '../../../../lib/games/bend';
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
import type { RideEvent } from '../../mitwachsen-pack-types';
import { bedSight } from '../../mitwachsen-ride-kit';
import {
  heightOf,
  pendelPose,
  progressAt,
  type H,
  type PendelPose,
  type PoseSpec,
} from '../../mitwachsen-ride-pendel-look';
import { ridden } from '../../mitwachsen-ride-save';
import type { GoodNight, RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { SCHNIRKEL, SCHNIRKEL_SPEC } from './mitwachsen-schnirkel';
import { feelAt } from './mitwachsen-schnirkel-bote';
import { kindOut } from './mitwachsen-schnirkel-bote-look';
import { schnirkel, torAsleep, torOn } from './mitwachsen-schnirkel-fahrt';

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

/** Schnirkel fährt gerade selbst */
const own = (state: Pick<State, 'ride'>) => (state.ride?.id === SCHNIRKEL ? state.ride : undefined);

/** Stellung der Welle ihres Fußes nach `s` Feldern Weg (0 … `WAVE_STEPS` − 1) */
export const waveAt = (s: number): number =>
  ((Math.floor(Math.max(0, s) / WAVE_STEP) % WAVE_STEPS) + WAVE_STEPS) % WAVE_STEPS;

/** Ihre Pose aus dem gemeinsamen Pendel (`pendelPose`): Sprünge bei reduzierter Bewegung, Drehen nach dem Ankommen */
const POSE: PoseSpec = { spec: SCHNIRKEL_SPEC, jump: JUMP, turnTicks: TURN_TICKS };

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
function spurOf(b: Bend, pose: PendelPose, h: H, z: (p: number) => number): RideBody[] {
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
  const out = torOn(state) ? [] : pads(r, h); // die Fahrt der Öffnung hat keine Halteplätze (PZ11)
  const pose = pendelPose(POSE, state, world, r, b, h, at);
  if (!pose) return out;
  const ride = own(state);
  const dusk = (at.evening ?? 0) >= DUSK;
  const gold = !ride && !state.ride && !ridden(state.packs, SCHNIRKEL) && !state.dozing?.includes(SCHNIRKEL);
  const perch = !!ride && state.animals.some((a) => a.aboard); // Glitzi sitzt oben auf dem Haus
  const seated = !!ride && !kindOut(state, at.frac, at.reduced); // auf dem Pilzhut sitzt es nicht darin (PZ11)
  const look = model({
    wave: waveAt(pose.done),
    lit: dusk && !!at.lit,
    rider: seated,
    gold,
    feel: feelAt(state, at.reduced), // am Morgen der Öffnung wackelt sie mit den Fühlern (PZ11)
    tucked: !ride && torAsleep(state), // zur „ins Bett“-Zeit ins Haus zurückgezogen (PZ11)
  });
  out.push(...spurOf(b, pose, h, heightOf(r, h)), {
    id: SCHNIRKEL_ID,
    key: look.key,
    x: pose.x,
    y: pose.y,
    z: pose.z,
    dir: pose.dir,
    yaw: pose.yaw,
    parts: look.parts,
    ...(seated && { seat: true as const }),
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
