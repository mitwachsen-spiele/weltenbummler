// Der Drehkran im Bild und im Ton (#96, Aufgabe 8, mitwachsen-kran.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Mast und Basaltkreis sind Dinge der Welt (`kranDeco`; den Kreis teilt er mit dem Stapftopf). Der Topf
// (Modell in src/data/games/worlds/lava/mitwachsen-kran-model.ts: der Topf des Stapftopfs ohne Beine und Deckel, mit
// Bügel und Seil) steht auf dem Kreis, bis zur ersten Fahrt mit goldenem Rand; der Arm reicht dann nur ein Feld weit vom
// Mast bis über ihn. Unterwegs hebt der Topf sanft ab (`LIFT` Felder), fährt am Arm hinaus bis über die Mitte des Sees,
// dreht sich mit ihm einmal herum und setzt sich am Ende ebenso sanft wieder auf den Kreis. Der Arm ist eine Reihe runder
// Glieder vom Drehkranz des Masts bis zur Kugel an seiner Spitze (`armBodies`), dort sitzt Glitzi (`spare`). Die Figur
// schaut hinaus (der Topf zeigt sein Gesicht vom Mast weg); auf der Runde schwingt er ein wenig nach (`bank`, nur 3D).
// Bei reduzierter Bewegung steht er in festen Bildern (alle `JUMP` Felder) und schwingt nicht, bei „Kamera bewegen:
// aus“ (`RideAt.calm`) schwingt er nicht. Töne in der C-Pentatonik, leise: die Spieluhr (Signal C5 → G5 → A5), unterwegs
// alle `TUNE_STEP` Felder ein Ton ihrer kleinen Melodie, über der Mitte des Sees ein weiches Glockenspiel, „Puh“ am
// Ende. Kein Rot, kein Feuer, kein Rauch.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Drehkran)

import type { Point } from '../../../../data/games/mitwachsen';
import {
  ARM_Z,
  BAIL,
  HANG,
  LINK,
  LINK_H,
  kranParts,
  kranSpare,
  linkParts,
  mastBoxes,
  ropeStep,
  tipParts,
} from '../../../../data/games/worlds/lava/mitwachsen-kran-model';
import type { Part } from '../../../../lib/games/front';
import type { Dir } from '../../../../lib/games/front';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { shownPos } from '../../../../lib/games/glide-clock';
import type { State } from '../../mitwachsen-state';
import type { DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { KRAN, KRAN_SPEC, kranRoute, mastIn, roundSpan, swingAt } from './mitwachsen-kran';
import { stopBoxes } from './mitwachsen-topf-look';
import { lavaField } from './mitwachsen-topf';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';

/** Kennung des Körpers mit dem Topf (`ride:` trifft das Antippen) */
export const KRAN_ID = `ride:${KRAN}`;
/** Bei reduzierter Bewegung springt er alle so viele Felder weiter */
export const JUMP = 8;
/** Über so viele Felder hebt der Topf am Anfang ab und setzt sich am Ende */
export const LIFT = 2;
/** Auf der Runde schwingt er so weit nach (Bogenmaß, nur 3D) */
export const SWING = 0.06;
/** Unterwegs spielt die Spieluhr alle so viele Felder einen Ton */
export const TUNE_STEP = 2;
/** Springt der Fortschritt zwischen zwei Aufrufen von `KranFx.ambient` weiter (Pause, Menü), bleibt er still */
export const SKIP = 2;

const memo = new Map<string, readonly Part[]>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/** Mast und Basaltkreis für die Ansichten */
export const kranDeco: DrawDeco = (_world, c, x, y) =>
  c.deco === 'cranemast' ? mastBoxes(c.h, x, y) : stopBoxes(c.h, x, y);

/** Fortschritt der Fahrt im Bild (zwischen den Takten weiter; bei reduzierter Bewegung in Sprüngen), am Kreis 0 */
function progressOf(ride: Ride | undefined, len: number, at: RideAt): number {
  if (!ride) return 0;
  const p = ride.phase === 'go' ? shownPos(ride, at) : ride.pos;
  return at.reduced && p < len ? Math.floor(ride.pos / JUMP) * JUMP : p;
}

const ease = (t: number) => t * t * (3 - 2 * t);
/** Wie weit der Topf gehoben ist (0 am Kreis … 1 unterwegs): sanft über `LIFT` Felder am Anfang und am Ende */
export const liftAt = (p: number, len: number) => ease(Math.max(0, Math.min(1, Math.min(p, len - p) / LIFT)));

/** Blickrichtung zum Vektor (dx, dy) in Feldern: die nächste der vier */
const dirOf = (dx: number, dy: number): Dir =>
  Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'e' : 'w') : dy >= 0 ? 's' : 'n';

/** Lage der Spitze des Arms und des Masts in der Welt (Felder) bei Fortschritt `p`, dazu Winkel und Höhe des Bodens */
function frame(world: World, p: number) {
  const field = lavaField(world)!;
  const mast = mastIn(world)!;
  const s = swingAt(p);
  const [x, y] = field(...s.at);
  const [mx, my] = field(...LAVA.crane.at);
  return { x, y, mast: [mx, my] as Point, a: s.a, floor: world.cell(...mast).h };
}

/**
 * Der Topf bei Fortschritt `p`: über dem Kreis bzw. unter der Spitze des Arms, gehoben nach `liftAt`, das Gesicht vom
 * Mast weg; goldener Rand bis zur ersten Fahrt (nur solange das Kind einsteigen kann), Figur und Glitzis Platz
 * (`spare`, an der Spitze) nur mit ihr
 */
function potBody(state: State, world: World, ride: Ride | undefined, p: number, len: number, at: RideAt): RideBody {
  const f = frame(world, p);
  // der Topf steigt und sinkt stufenlos (Aufgabe 17: früher in Stufen von 0,1 Feldern mit dem Seil, bis 0,3 je Bild);
  // nur das Seil im Modell hat feste Stufen (`ropeStep`, sein Ende steckt im Glied an der Spitze)
  const hang = ARM_Z - BAIL - HANG * (ride ? liftAt(p, len) : 0);
  const rope = ropeStep(hang);
  const z = f.floor + ARM_Z - BAIL - hang;
  const [dx, dy] = [f.x - f.mast[0], f.y - f.mast[1]];
  const look = {
    gold: !ride && !state.ride && !ridden(state.packs, KRAN) && !state.dozing?.includes(KRAN),
    rider: !!ride,
    rope,
  };
  const k = `${KRAN_ID}:${rope}:${+look.gold}${+look.rider}`;
  const pillion = !!ride && state.animals.some((a) => a.aboard); // Glitzi auf der Spitze des Arms
  const [a, b] = roundSpan();
  const turning = !!ride && ride.phase === 'go' && !at.reduced && !at.calm && p > a && p < b;
  const swing = turning ? SWING * Math.min(1, (p - a) / 4, (b - p) / 4) : 0;
  return {
    id: KRAN_ID,
    key: k,
    x: f.x,
    y: f.y,
    z,
    dir: dirOf(dx, dy),
    ...(Math.hypot(dx, dy) > 0.01 && !at.reduced && { yaw: Math.atan2(dy, dx) }),
    parts: model(k, () => kranParts(look)),
    ...(swing && { bank: swing }),
    ...(ride && { aloft: true as const, foot: 0 }),
    ...(ride && { seat: true as const, ...(pillion && { spare: kranSpare(hang) }) }),
  };
}

/**
 * Die Glieder des Arms vom Drehkranz des Masts bis zur Spitze über dem Topf (das erste sitzt am Mast): in festem Abstand
 * `LINK` vom Mast aus, das letzte (hell, mit der Kugel obenauf, eine feste Kennung) genau an der Spitze. Fährt der Arm
 * aus oder ein, schiebt sich nur das letzte über das vorletzte wie ein Fernrohr (Aufgabe 17: früher rückten alle Glieder
 * ein Stück, sobald eines dazukam)
 */
export function armBodies(world: World, p: number): RideBody[] {
  const f = frame(world, p);
  const [mx, my] = f.mast;
  const reach = Math.hypot(f.x - mx, f.y - my);
  const n = Math.max(1, Math.ceil(reach / LINK));
  const z = f.floor + ARM_Z - LINK_H / 2;
  return Array.from({ length: n }, (_, j) => {
    const tip = j === n - 1;
    const t = tip || reach === 0 ? 1 : (LINK * (j + 1)) / reach;
    const dark = !tip && j % 2 === 1;
    return {
      id: tip ? 'kran:glied:spitze' : `kran:glied:${j}`,
      key: tip ? 'kran:glied:spitze' : `kran:glied:${+dark}`,
      x: mx + (f.x - mx) * t,
      y: my + (f.y - my) * t,
      z,
      dir: 's',
      parts: tip ? model('glied:spitze', tipParts) : model(`glied:${+dark}`, () => linkParts(dark)),
      foot: 0,
      aloft: true,
    };
  });
}

/**
 * Körper je Bild, solange die Figur in der Lava-Welt ist oder mit ihm fährt: der Topf am Kreis (bis zur ersten Fahrt mit
 * goldenem Rand) oder am Arm mit Figur und Glitzis Platz, dazu die Glieder des Arms. Leer ohne Drehkran
 */
export function kranBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = kranRoute(world);
  const ride = state.ride?.id === KRAN ? state.ride : undefined;
  if (!r || (!ride && world.realm(state.player.x, state.player.y) !== 'lava')) return [];
  if (!ride && !parked(KRAN_SPEC, r, state, world)) return [];
  const len = r.path.length - 1;
  const p = progressOf(ride, len, at);
  // erst der Arm, dann der Topf: 2D zeichnet Körper in der Luft in dieser Folge, so liegen Kugel und Glitzi über dem Glied
  // an der Spitze
  return [...armBodies(world, p), potBody(state, world, ride, p, len, at)];
}

// ---------- Ton ----------

const [C5, G5, A5] = KRAN_SPEC.signal as readonly [number, number, number];
/** Die Spieluhr: C5 → G5 → A5, weich, ab `at` s */
const chime = (at = 0, gain = 0.04): Scored[] => [
  [C5, 0.22, 'triangle', gain, 1, at],
  [G5, 0.22, 'triangle', gain, 1, at + 0.22],
  [A5, 0.34, 'triangle', gain, 1, at + 0.44],
];
/** Ihre kleine Melodie unterwegs (C-Pentatonik, sehr leise): ein Ton je `TUNE_STEP` Felder, dann von vorn */
export const TUNE = [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 1046.5, 783.99] as const;
/** Über der Mitte des Sees: ein weiches Glockenspiel C5 E5 G5 C6 hinauf */
export const OVER_LAKE: readonly Scored[] = [523.25, 659.25, 783.99, 1046.5].map((f, i): Scored => [
  f,
  0.4,
  'sine',
  0.035,
  1,
  i * 0.16,
]);
/** „Puh“: der Topf setzt sich weich auf den Kreis */
const PUH: Scored = [392, 0.35, 'sine', 0.04, 0.7, 0];

/**
 * Töne aus dem Fortschritt der Fahrt (`View2D.ambient`, je Bild): alle `TUNE_STEP` Felder ein Ton der Spieluhr, über
 * der Mitte des Sees (Anfang der Runde) das Glockenspiel, einmal je Fahrt. Springt der Fortschritt um mehr als `SKIP`
 * Felder (das Spiel stand, etwa im Menü, und holt auf), bleibt es still
 */
export class KranFx {
  private last: number | undefined;

  ambient(state: State): Scored[] {
    const ride = state.ride?.id === KRAN ? state.ride : undefined;
    if (!ride || ride.phase !== 'go') {
      this.last = ride ? this.last : undefined;
      return [];
    }
    const [from, to] = [this.last, ride.pos];
    this.last = to;
    if (from === undefined || to < from || to - from > SKIP) return [];
    const out: Scored[] = [];
    const [i, j] = [Math.floor(from / TUNE_STEP), Math.floor(to / TUNE_STEP)];
    if (j > i) out.push([TUNE[j % TUNE.length]!, 0.3, 'triangle', 0.016, 1, 0]);
    const [lake] = roundSpan();
    if (from < lake && lake <= to) out.push(...OVER_LAKE);
    return out;
  }
}

/** Bild und Ton zu einem Ereignis des Drehkrans (ein anderes Fahrzeug: undefined) */
export function kranFx(e: RideEvent): RideFx | undefined {
  if (e.id !== KRAN) return undefined;
  switch (e.what) {
    case 'board': // hinein aufs Kissen, die Spieluhr grüßt
      return { score: chime(0.1, 0.03), who: 'player', heart: true };
    case 'go':
      return { score: chime() };
    case 'wave': // jeder Druck ein Winken, die Spieluhr klingt kurz mit
      return { score: e.ring ? chime(0, 0.025) : [[G5, 0.14, 'triangle', 0.03, 1, 0]], who: 'player' };
    case 'arrive': // zurück auf dem Kreis: „Puh“
      return { score: [PUH] };
    case 'alight':
      return {
        score: [
          [G5, 0.12, 'triangle', 0.05, 1, 0],
          [C5, 0.24, 'triangle', 0.04, 1, 0.1],
        ],
        who: 'player',
        heart: true,
      };
    case 'shoo':
      return { score: [[A5, 0.1, 'sine', 0.03, 1, 0]], who: e.who };
    case 'snore':
      return { score: [[C5 / 2, 0.5, 'sine', 0.02, 0.9, 0]], zzz: true };
    default:
      return { score: e.what === 'nudge' || e.what === 'stop' ? chime() : [] };
  }
}
