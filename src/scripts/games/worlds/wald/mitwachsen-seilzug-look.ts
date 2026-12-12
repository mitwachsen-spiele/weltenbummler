// Der Seilzug im Bild und im Ton (#161 Aufgabe B3, mitwachsen-seilzug.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Der Galgen mit der Rolle oben auf der Krone und das Loch im Blätterdach gehören zur Krone
// (mitwachsen-wald-baum-look.ts). Der Weidenkorb (Modell in src/data/games/worlds/wald/mitwachsen-seilzug-model.ts)
// steht unten am Fuß des Stamms oder oben im Loch, je nachdem, wo er zuletzt ankam, bis zur ersten Fahrt mit goldenem
// Rand; das Seil reicht von seinem Bügel bis in die Rolle. Unterwegs liest das Bild dieselbe Strecke wie die Regeln
// (`liftOf`): Der Korb steigt bzw. sinkt stufenlos, zwischen den Takten gleitet er nach der glatten Uhr (`ridePos`), so
// weit die Regeln mit sanftem Anziehen und Absetzen fahren; das Kind steht darin, Glitzi sitzt auf dem Korbrand
// (`spare`). Holt er das Kind auf der anderen Ebene ab (`appear`: in den Regeln ist er sofort dort), fährt er im Bild
// leer hin, genau so wie mit dem Kind: dasselbe Tempo, sanft anziehen und absetzen (`sweepPos`), ohne feste Dauer (so
// lange steigt in den Regeln niemand ein, `Rider.fetching`: Das Bild springt nie von der leeren Fahrt in die Fahrt); bei
// reduzierter Bewegung steht er gleich dort, und unterwegs springt er in festen Bildern (alle `JUMP` Schritte). Ist sein
// Rand über der Krone, kommt er in 2D nach allen Reihen (`aloft`), sonst scheint das Laub über ihm durch wie über der
// Figur. Töne in der C-Pentatonik, leise: das Signal G4 → D5 → G5 beim Anziehen, ein weiches „Plopp“ beim Ankommen,
// beim Einsteigen und Aussteigen zwei Töne; unterwegs still (nichts im Takt).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Seilzug und begehbare Krone)

import {
  BAIL,
  SEILZUG_SIZE,
  SEILZUG_SPARE,
  WHEEL,
  ropeStep,
  seilzugParts,
} from '../../../../data/games/worlds/wald/mitwachsen-seilzug-model';
import type { Part } from '../../../../lib/games/front';
import { ridePos } from '../../../../lib/games/glide-clock';
import { ramp } from '../../../../lib/games/ramp';
import type { Point } from '../../../../data/games/mitwachsen';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { EASE, SEILZUG, SEILZUG_SPEC, STEPS, crownWalk, liftOf, seilzugRoute, shaftOf } from './mitwachsen-seilzug';

/** Kennung des Körpers mit dem Korb (`ride:` trifft das Antippen) */
export const SEILZUG_ID = `ride:${SEILZUG}`;
/** Bei reduzierter Bewegung springt er alle so viele Schritte weiter */
export const JUMP = 4;
/** Takt der Regeln (ms) */
export const TICK_MS = 100;

const memo = new Map<string, readonly Part[]>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/** Fortschritt der Fahrt im Bild (zwischen den Takten weiter; bei reduzierter Bewegung in Sprüngen) */
function progressOf(ride: Ride, at: RideAt): number {
  const p = ridePos(ride, at);
  return at.reduced && p < STEPS ? Math.floor(ride.pos / JUMP) * JUMP : p;
}

let sweep: readonly number[] | undefined;
/**
 * Fortschritt nach jedem Takt einer Fahrt über die ganze Strecke, gerechnet wie die Fahr-Engine fährt: Tempo aus der
 * Höhe und `pace` (wie `rideTicks` der Fahr-Engine), je Takt `speed · ramp(pos)` weiter (sanft anziehen und absetzen über `EASE` Schritte),
 * der letzte Schritt genau ans Ziel. Die Höhe ist in jeder Welt gleich (`WALD.tree.crown.top`)
 */
function sweepOf(rise: number): readonly number[] {
  if (sweep) return sweep;
  const [lo, hi] = SEILZUG_SPEC.ticks;
  const speed = STEPS / Math.min(hi, Math.max(lo, Math.round(rise / (SEILZUG_SPEC.pace ?? 0.8))));
  const pos = [0];
  for (let p = 0; p < STEPS;) {
    const v = speed * ramp(p, STEPS, EASE);
    p = STEPS - p - v < 1e-6 ? STEPS : p + v;
    pos.push(p);
  }
  return (sweep = pos);
}

/**
 * Fortschritt der leeren Fahrt `ms` nach ihrem Beginn (zwischen den Takten linear, wie das Bild einer Fahrt gleitet);
 * undefined, wenn er angekommen ist. Die Dauer ergibt sich aus Höhe und Tempo, sie ist nicht fest
 */
export function sweepPos(rise: number, ms: number): number | undefined {
  const pos = sweepOf(rise);
  const k = Math.max(0, ms) / TICK_MS;
  const i = Math.floor(k);
  if (i >= pos.length - 1) return undefined;
  return pos[i]! + (pos[i + 1]! - pos[i]!) * (k - i);
}

/** Ein Abholen, das das Bild noch nicht zeichnet (`appear`, aus `seilzugFx`): der Halt, an dem das Kind wartet */
let pending: Point | undefined;
/** Leere Fahrt zum Halt `to` je Welt, seit `t0` (Bildzeit, ms) */
const sweeps = new WeakMap<World, { to: 'home' | 'out'; t0: number }>();

/** Wie hoch der Korb gerade ist (über dem Boden am Fuß) und ob die Figur mitfährt; undefined, wenn er nicht zu sehen ist */
function placeOf(state: State, world: World, at: RideAt): { lift: number; ride?: Ride } | undefined {
  const r = seilzugRoute(world);
  if (!r) return undefined;
  const ride = state.ride?.id === SEILZUG ? state.ride : undefined;
  if (ride) {
    sweeps.delete(world);
    pending = undefined;
    return { lift: liftOf(world, progressOf(ride, at), ride.to), ride };
  }
  if (world.realm(state.player.x, state.player.y) !== 'wald') return undefined;
  const p = parked(SEILZUG_SPEC, r, state, world);
  if (!p) return undefined;
  if (pending && pending[0] === p.seat[0] && pending[1] === p.seat[1]) {
    sweeps.set(world, { to: p.end, t0: at.now }); // er holt das Kind hier ab: von der anderen Ebene herbei
    pending = undefined;
  }
  const rise = liftOf(world, STEPS, 'out');
  const sw = sweeps.get(world);
  const q = sw?.to === p.end && !at.reduced ? sweepPos(rise, at.now - sw.t0) : undefined;
  if (q !== undefined) return { lift: liftOf(world, q, p.end) };
  sweeps.delete(world);
  return { lift: p.end === 'out' ? rise : 0 };
}

/**
 * Der Korb im Bild, solange die Figur in der Wald-Welt ist oder mit ihm fährt: unten am Fuß oder oben im Loch (bis zur
 * ersten Fahrt mit goldenem Rand), unterwegs mit Kind und Glitzis Platz; das Seil vom Bügel bis in die Rolle. Leer ohne
 * Seilzug
 */
export function seilzugBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const s = shaftOf(world);
  const deck = crownWalk(world);
  const place = s && deck && placeOf(state, world, at);
  if (!s || !deck || !place) return [];
  const { ride, lift } = place;
  const z = s.floor + lift;
  const rope = ropeStep(deck.z + WHEEL.z - (z + BAIL));
  const look = {
    gold: !ride && !state.ride && !ridden(state.packs, SEILZUG) && !state.dozing?.includes(SEILZUG),
    rider: !!ride,
    rope,
  };
  const k = `${SEILZUG_ID}:${rope}:${+look.gold}${+look.rider}`;
  const pillion = !!ride && state.animals.some((a) => a.aboard); // Glitzi auf dem Korbrand
  const up = lift > 0.05; // vom Boden gehoben
  return [
    {
      id: SEILZUG_ID,
      key: k,
      x: s.at[0],
      y: s.at[1],
      z,
      dir: 's',
      parts: model(k, () => seilzugParts(look)),
      ...(up && { foot: 0 }),
      // der Rand über der Krone: 2D zeichnet ihn nach allen Reihen, sonst läge die Krone vor ihm
      ...(z + SEILZUG_SIZE.rim > deck.z && { aloft: true as const }),
      // mit dem Kind: 2D hebt die Kamera mit ihm (`rise`), oben auf der Krone bleibt sie dort (`State.deck`)
      ...(ride && { seat: true as const, rise: true as const, ...(pillion && { spare: SEILZUG_SPARE }) }),
    },
  ];
}

// ---------- Ton ----------

const [G4, D5, G5] = SEILZUG_SPEC.signal as readonly [number, number, number];
/** Das Signal: ein weiches Hinauf G4 → D5 → G5, ab `at` s */
const signal = (at = 0, gain = 0.035): Scored[] => [
  [G4, 0.2, 'triangle', gain, 1, at],
  [D5, 0.2, 'triangle', gain, 1, at + 0.2],
  [G5, 0.32, 'triangle', gain, 1, at + 0.4],
];
/** „Plopp“: Der Korb setzt sich weich ab */
const PLOPP: readonly Scored[] = [
  [D5, 0.12, 'sine', 0.035, 1, 0],
  [G4, 0.26, 'sine', 0.03, 1, 0.1],
];

/** Bild und Ton zu einem Ereignis des Seilzugs (ein anderes Fahrzeug: undefined) */
export function seilzugFx(e: RideEvent): RideFx | undefined {
  if (e.id !== SEILZUG) return undefined;
  switch (e.what) {
    case 'board': // hinein in den Korb
      return { score: [[G4, 0.14, 'triangle', 0.035, 1, 0]], who: 'player', heart: true };
    case 'go': // er zieht an: das Signal, einmal
      return { score: signal() };
    case 'wave': // jeder Druck ein Winken, das Signal klingt nur gedrosselt mit
      return { score: e.ring ? signal(0, 0.025) : [[D5, 0.12, 'triangle', 0.025, 1, 0]], who: 'player' };
    case 'arrive': // abgesetzt: „Plopp“
      return { score: [...PLOPP] };
    case 'appear': // er holt das Kind auf der anderen Ebene ab: Das Bild fährt ihn leer herbei, ein leises Gleiten
      pending = [e.x, e.y];
      return { score: [[G4, 0.4, 'sine', 0.02, D5 / G4, 0]] };
    case 'alight':
      return {
        score: [
          [G5, 0.12, 'triangle', 0.04, 1, 0],
          [D5, 0.22, 'triangle', 0.035, 1, 0.1],
        ],
        who: 'player',
        heart: true,
      };
    case 'snore':
      return { score: [[G4 / 2, 0.5, 'sine', 0.02, 0.9, 0]], zzz: true };
    default:
      return { score: e.what === 'nudge' ? signal(0, 0.03) : [] };
  }
}
