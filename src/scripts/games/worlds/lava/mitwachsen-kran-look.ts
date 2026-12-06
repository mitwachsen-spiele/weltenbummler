// Der Hebekran im Bild und im Ton (#125 Aufgabe 3, mitwachsen-kran.ts; bis dahin der Drehkran aus #96 Aufgabe 8), gleich
// für 2D und 3D – rein, ohne DOM und Three.js. Mast und beide Basaltkreise sind Dinge der Welt (`kranDeco`). Der Topf
// (Modell in src/data/games/worlds/lava/mitwachsen-kran-model.ts: der Topf des Topfboots ohne Deckel, mit Bügel und Seil)
// steht auf dem Kreis, an dem der Kran zuletzt ankam, bis zur ersten Fahrt mit goldenem Rand; der Arm reicht vom Mast
// bis über ihn. Unterwegs liest das Bild dieselbe Form wie die Regeln (`kranLift`): Der Topf steigt am Halt unten weich
// bis über den Gipfel (`liftAt`), der Arm schwenkt ihn auf dem Bogen der Viertelrunde, und am Halt oben sinkt er weich
// auf den Kreis (hinunter ebenso rückwärts); zwischen den Takten gleitet er, so weit die Regeln mit sanftem Heben und
// Aufsetzen fahren (`Ride.was`). Der Arm ist eine Reihe runder Glieder vom Drehkranz des Masts bis zur Kugel an seiner
// Spitze (`armBodies`), dort sitzt Glitzi (`spare`). Die Figur schaut hinaus (der Topf zeigt sein Gesicht vom Mast weg).
// Holt er das Kind am anderen Halt ab (`appear`: in den Regeln steht er sofort dort), schwenkt er im Bild leer herbei,
// genau so, wie er mit dem Kind führe: dieselbe Form, dasselbe Tempo, sanft heben und aufsetzen (`swingPos`), ohne feste
// Dauer; bei reduzierter Bewegung steht er gleich dort.
// Bei reduzierter Bewegung steht er in festen Bildern (alle `JUMP` Felder). Töne in der C-Pentatonik, leise: die
// Spieluhr (Signal C5 → G5 → A5) beim Anheben, oben über dem Berg ein weiches Glockenspiel, „Puh“ beim Aufsetzen, ein
// leises Gleiten, wenn er leer herbeischwenkt; dazwischen still (#122: nichts im Takt). Kein Rot, kein Feuer, kein Rauch.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Hebekran)

import {
  ARM_Z,
  BAIL,
  LINK,
  LINK_H,
  kranParts,
  kranSpare,
  linkParts,
  mastBoxes,
  ropeStep,
  tipParts,
} from '../../../../data/games/worlds/lava/mitwachsen-kran-model';
import type { Dir, Part } from '../../../../lib/games/front';
import { ramp } from '../../../../lib/games/ramp';
import type { Point } from '../../../../data/games/mitwachsen';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { State } from '../../mitwachsen-state';
import type { DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { EASE, KRAN, KRAN_SPEC, arcOfLift, kranLift, liftAt, type Lift } from './mitwachsen-kran';
import { stopBoxes } from './mitwachsen-topf-look';

/** Kennung des Körpers mit dem Topf (`ride:` trifft das Antippen) */
export const KRAN_ID = `ride:${KRAN}`;
/** Bei reduzierter Bewegung springt er alle so viele Felder weiter */
export const JUMP = 4;
/** Springt der Fortschritt zwischen zwei Aufrufen von `KranFx.ambient` weiter (Pause, Menü), bleibt er still */
export const SKIP = 2;

const memo = new Map<string, readonly Part[]>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/** Mast und Basaltkreise für die Ansichten */
export const kranDeco: DrawDeco = (_world, c, x, y) =>
  c.deco === 'cranemast' ? mastBoxes(c.h, x, y) : stopBoxes(c.h, x, y);

/** Fortschritt der Fahrt im Bild (zwischen den Takten weiter; bei reduzierter Bewegung in Sprüngen), am Halt 0 */
function progressOf(ride: Ride, len: number, at: RideAt): number {
  const p = ridePos(ride, at);
  return at.reduced && p < len ? Math.floor(ride.pos / JUMP) * JUMP : p;
}

/** Blickrichtung zum Vektor (dx, dy) in Feldern: die nächste der vier */
const dirOf = (dx: number, dy: number): Dir =>
  Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'e' : 'w') : dy >= 0 ? 's' : 'n';

/**
 * Wo der Topf an der Stelle `s` des Bogens hängt (0 am Halt unten … Länge am Halt oben): Lage auf dem Bogen, Höhe der
 * Unterkante über dem Boden am Mast (`liftAt`) und in der Welt
 */
export function potAt(l: Lift, s: number) {
  const L = l.curve.length;
  const { x, y } = l.curve.at(s);
  const lift = liftAt(L ? s / L : 0, l.from, l.to);
  return { x, y, lift, z: l.floor + lift };
}

/**
 * Der Topf an der Stelle `s`: gehoben nach `liftAt`, unter der Spitze des Arms, das Gesicht vom Mast weg; goldener Rand
 * bis zur ersten Fahrt (nur solange das Kind einsteigen kann), Figur und Glitzis Platz (`spare`, an der Spitze) nur mit ihr
 */
function potBody(state: State, l: Lift, ride: Ride | undefined, s: number, at: RideAt): RideBody {
  const pot = potAt(l, s);
  // der Topf steigt und sinkt stufenlos; nur das Seil im Modell hat feste Stufen (`ropeStep`, sein Ende steckt im Glied)
  const hang = ARM_Z - BAIL - pot.lift;
  const rope = ropeStep(hang);
  const [dx, dy] = [pot.x - l.mast[0], pot.y - l.mast[1]];
  const look = {
    gold: !ride && !state.ride && !ridden(state.packs, KRAN) && !state.dozing?.includes(KRAN),
    rider: !!ride,
    rope,
  };
  const k = `${KRAN_ID}:${rope}:${+look.gold}${+look.rider}`;
  const pillion = !!ride && state.animals.some((a) => a.aboard); // Glitzi auf der Spitze des Arms
  const up = pot.lift - Math.min(l.from, l.to) > 0.05; // vom Boden gehoben
  return {
    id: KRAN_ID,
    key: k,
    x: pot.x,
    y: pot.y,
    z: pot.z,
    dir: dirOf(dx, dy),
    ...(Math.hypot(dx, dy) > 0.01 && !at.reduced && { yaw: Math.atan2(dy, dx) }),
    parts: model(k, () => kranParts(look)),
    ...(ride && up && { aloft: true as const, foot: 0 }),
    ...(ride && { seat: true as const, ...(pillion && { spare: kranSpare(hang) }) }),
  };
}

/**
 * Die Glieder des Arms vom Drehkranz des Masts bis zur Spitze über dem Topf (das erste sitzt am Mast): in festem Abstand
 * `LINK` vom Mast aus, das letzte (hell, mit der Kugel obenauf, eine feste Kennung) genau an der Spitze. Der Arm ist so
 * lang wie der Abstand der Halte vom Mast und schwenkt nur; die Glieder drehen mit
 */
export function armBodies(l: Lift, s: number): RideBody[] {
  const { x, y } = potAt(l, s);
  const [mx, my] = l.mast;
  const reach = Math.hypot(x - mx, y - my);
  const n = Math.max(1, Math.ceil(reach / LINK));
  const z = l.floor + ARM_Z - LINK_H / 2;
  return Array.from({ length: n }, (_, j) => {
    const tip = j === n - 1;
    const t = tip || reach === 0 ? 1 : (LINK * (j + 1)) / reach;
    const dark = !tip && j % 2 === 1;
    return {
      id: tip ? 'kran:glied:spitze' : `kran:glied:${j}`,
      key: tip ? 'kran:glied:spitze' : `kran:glied:${+dark}`,
      x: mx + (x - mx) * t,
      y: my + (y - my) * t,
      z,
      dir: 's',
      parts: tip ? model('glied:spitze', tipParts) : model(`glied:${+dark}`, () => linkParts(dark)),
      foot: 0,
      aloft: true,
    };
  });
}

/** Takt der Regeln (ms): je Takt fährt der Kran einen Schritt (`swingPos`) */
export const TICK_MS = 100;

const sweeps = new WeakMap<Lift, readonly number[]>();
/**
 * Fortschritt nach jedem Takt einer Fahrt über die ganze Strecke, gerechnet wie die Fahr-Engine fährt: Tempo aus Länge
 * und `pace` (`rideTicks`), je Takt `speed · ramp(pos)` weiter (sanft heben und aufsetzen über `EASE` Felder), der letzte
 * Schritt genau ans Ziel. Je Kran einmal
 */
function sweepOf(l: Lift): readonly number[] {
  let out = sweeps.get(l);
  if (!out) {
    const len = l.r.path.length - 1;
    const [lo, hi] = KRAN_SPEC.ticks;
    const speed = len / Math.min(hi, Math.max(lo, Math.round(len / (KRAN_SPEC.pace ?? 0.8))));
    const pos = [0];
    for (let p = 0; p < len;) {
      const v = speed * ramp(p, len, EASE);
      p = len - p - v < 1e-6 ? len : p + v;
      pos.push(p);
    }
    sweeps.set(l, (out = pos));
  }
  return out;
}

/**
 * Fortschritt des leeren Schwenks `ms` nach seinem Beginn (zwischen den Takten linear, wie das Bild einer Fahrt gleitet);
 * undefined, wenn er angekommen ist. Die Dauer ergibt sich aus Länge und Tempo, sie ist nicht fest
 */
export function swingPos(l: Lift, ms: number): number | undefined {
  const pos = sweepOf(l);
  const k = Math.max(0, ms) / TICK_MS;
  const i = Math.floor(k);
  if (i >= pos.length - 1) return undefined;
  return pos[i]! + (pos[i + 1]! - pos[i]!) * (k - i);
}

/** Ein Abholen, das das Bild noch nicht zeichnet (`appear`, aus `kranFx`): der Halt, an dem das Kind wartet */
let pending: Point | undefined;
/** Leerer Schwenk zum Halt `to` je Welt, seit `t0` (Bildzeit, ms) */
const swings = new WeakMap<World, { to: 'home' | 'out'; t0: number }>();

/** Wo der Kran gerade ist (Stelle auf dem Bogen) und ob die Figur mitfährt; undefined, wenn er nicht zu sehen ist */
function placeOf(state: State, world: World, l: Lift, at: RideAt): { s: number; ride?: Ride } | undefined {
  const ride = state.ride?.id === KRAN ? state.ride : undefined;
  if (ride) {
    swings.delete(world);
    pending = undefined;
    return { s: arcOfLift(l, progressOf(ride, l.arcs.length - 1, at), ride.to), ride };
  }
  if (world.realm(state.player.x, state.player.y) !== 'lava') return undefined;
  const p = parked(KRAN_SPEC, l.r, state, world);
  if (!p) return undefined;
  if (pending && pending[0] === p.seat[0] && pending[1] === p.seat[1]) {
    swings.set(world, { to: p.end, t0: at.now }); // er holt das Kind hier ab: vom anderen Halt herbei
    pending = undefined;
  }
  const sw = swings.get(world);
  const q = sw?.to === p.end && !at.reduced ? swingPos(l, at.now - sw.t0) : undefined;
  if (q !== undefined) return { s: arcOfLift(l, q, p.end) };
  swings.delete(world);
  return { s: p.end === 'out' ? l.curve.length : 0 };
}

/**
 * Körper je Bild, solange die Figur in der Lava-Welt ist oder mit ihm fährt: der Topf an einem Halt (bis zur ersten
 * Fahrt mit goldenem Rand) oder am Arm mit Figur und Glitzis Platz, dazu die Glieder des Arms. Leer ohne Hebekran
 */
export function kranBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const l = kranLift(world);
  const place = l && placeOf(state, world, l, at);
  if (!l || !place) return [];
  // erst der Arm, dann der Topf: 2D zeichnet Körper in der Luft in dieser Folge, so liegen Kugel und Glitzi über dem Glied
  // an der Spitze
  return [...armBodies(l, place.s), potBody(state, l, place.ride, place.s, at)];
}

// ---------- Ton ----------

const [C5, G5, A5] = KRAN_SPEC.signal as readonly [number, number, number];
/** Die Spieluhr: C5 → G5 → A5, weich, ab `at` s */
const chime = (at = 0, gain = 0.04): Scored[] => [
  [C5, 0.22, 'triangle', gain, 1, at],
  [G5, 0.22, 'triangle', gain, 1, at + 0.22],
  [A5, 0.34, 'triangle', gain, 1, at + 0.44],
];
/** Oben über dem Berg: ein weiches Glockenspiel C5 E5 G5 C6 hinauf */
export const ON_TOP: readonly Scored[] = [523.25, 659.25, 783.99, 1046.5].map((f, i): Scored => [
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
 * Töne aus dem Fortschritt der Fahrt (`View2D.ambient`, je Bild): nur einmal je Fahrt, in der Mitte des Schwenks hoch
 * über dem Berg, das Glockenspiel, sonst still (#122). Springt der Fortschritt um mehr als `SKIP` Felder (das Spiel
 * stand, etwa im Menü, und holt auf), bleibt es still
 */
export class KranFx {
  private last: number | undefined;

  ambient(state: State, world?: World): Scored[] {
    const ride = state.ride?.id === KRAN ? state.ride : undefined;
    if (!ride || ride.phase !== 'go') {
      this.last = ride ? this.last : undefined;
      return [];
    }
    const [from, to] = [this.last, ride.pos];
    this.last = to;
    if (from === undefined || to < from || to - from > SKIP) return [];
    const len = (world && kranLift(world)?.arcs.length) ?? 0;
    const mid = (len - 1) / 2;
    return len > 1 && from < mid && mid <= to ? [...ON_TOP] : [];
  }
}

/** Bild und Ton zu einem Ereignis des Hebekrans (ein anderes Fahrzeug: undefined) */
export function kranFx(e: RideEvent): RideFx | undefined {
  if (e.id !== KRAN) return undefined;
  switch (e.what) {
    case 'board': // hinein aufs Kissen, die Spieluhr grüßt
      return { score: chime(0.1, 0.03), who: 'player', heart: true };
    case 'go': // er hebt an
      return { score: chime() };
    case 'wave': // jeder Druck ein Winken, die Spieluhr klingt kurz mit
      return { score: e.ring ? chime(0, 0.025) : [[G5, 0.14, 'triangle', 0.03, 1, 0]], who: 'player' };
    case 'arrive': // auf dem Kreis: „Puh“
      return { score: [PUH] };
    case 'appear': // er holt das Kind am anderen Halt ab: Das Bild schwenkt ihn leer herbei, ein leises Gleiten
      pending = [e.x, e.y];
      return { score: [[C5, 0.4, 'sine', 0.025, G5 / C5, 0]] };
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
