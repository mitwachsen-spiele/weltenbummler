// Aussehen und Klang der Schneeraupe (Issue 54), gleich für 2D und 3D (Haken `View2D.bodies` und `rideFx`,
// mitwachsen-ride-view.ts) – rein, ohne DOM und Three.js: Sie steht vom ersten Besuch an an ihrem Halt
// (`RideSpec.always`, #96), solange die Figur in der Eis-Welt ist (bis zur ersten Fahrt mit goldenem Tritt), oder fährt
// ihre Runde mit der Figur in der Kabine: Sie gleitet zwischen den Takten weiter; bei reduzierter Bewegung steht sie in
// festen Bildern (alle `JUMP` Felder). Die Lampe leuchtet während der Fahrt und am Abend. Am Halt steht ein Schild mit
// der Zahl 4. Töne: ihr Signal C5 → E5 und ein tiefes Brummen beim Losfahren, C-Pentatonik.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Schneeraupe“)

import { compass } from '../../../../lib/games/facing';
import { SOFT, rollAt } from '../../../../lib/games/track';
import type { Point } from '../../../../data/games/mitwachsen';
import { CAT_COLORS, CAT_SIGN, catParts } from '../../../../data/games/worlds/eis/mitwachsen-cat-model';
import type { Cell } from '../../mitwachsen-cell';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { parked, runOf } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { CAT_SPEC, catRoute } from './mitwachsen-cat';
import { CAT } from './mitwachsen-loop';

/** Kennung des Körpers (`ride:` trifft das Antippen) */
export const CAT_ID = `ride:${CAT}`;
/** Bei reduzierter Bewegung springt sie alle so viele Felder weiter */
export const JUMP = 12;

const memo = new Map<string, ReturnType<typeof catParts>>();
const model = (k: string, look: Parameters<typeof catParts>[0]) =>
  memo.get(k) ?? (memo.set(k, catParts(look)), memo.get(k)!);

/** Über so viele Felder blendet sie am Halt (Abfahrt und Ankunft) vom Feld in die glatte Kurve über (#75) */
export const EASE = 1;

/**
 * Punkt bei Fortschritt `p` (0 … Länge) auf der Runde (sie schließt sich): glatt durch die Felder, Kurs stufenlos
 * (`rollAt`, #75); am Halt (`p` 0 und Länge) genau auf dem Feld und in der Richtung wie im Stand, auf dem ersten und
 * letzten `EASE` Feld weich übergeblendet (so springt sie beim Ein- und Aussteigen nicht, auch wenn der Halt in einer Ecke liegt); `glide`
 * false (am Halt ohne Fahrt, reduzierte Bewegung): von Feld zu Feld, ohne Kurs. Die Höhe linear zwischen den Feldern
 */
function along(path: readonly Point[], p: number, world: World, glide: boolean) {
  const n = path.length - 1; // das letzte Feld ist wieder das erste
  const at = (i: number) => path[((Math.floor(i) % n) + n) % n]!;
  const [a, b] = [at(p), at(p + 1)];
  const f = p - Math.floor(p);
  const z = world.cell(...a).h + (world.cell(...b).h - world.cell(...a).h) * f;
  const step = rollAt(path, p, { loop: true, reduced: true });
  if (!glide) return { x: step.x, y: step.y, z, dir: step.dir };
  const soft = rollAt(path, p, { loop: true, width: SOFT });
  const w = Math.max(0, Math.min(1, Math.min(p, n - p) / EASE));
  if (w >= 1) return { x: soft.x, y: soft.y, z, dir: soft.dir, yaw: soft.yaw! };
  // Kurs und Blickrichtung wie im Stand am Halt (erster Feldschritt), auf dem kürzeren Bogen zur Kurve hin
  const [s0, s1] = [at(0), at(1)];
  const flat = Math.atan2(s1[1] - s0[1], s1[0] - s0[0]);
  const turn = Math.atan2(Math.sin(soft.yaw! - flat), Math.cos(soft.yaw! - flat));
  return {
    x: step.x + (soft.x - step.x) * w,
    y: step.y + (soft.y - step.y) * w,
    z,
    dir: w < 0.5 ? compass(flat) : soft.dir,
    yaw: flat + turn * w,
  };
}

/**
 * Körper der Schneeraupe je Bild: das Schild am Halt (auf dem ersten Warteplatz) und die Raupe am Halt oder unterwegs.
 * Leer, solange sie noch nicht da ist (erster Besuch), ohne Runde im Tal oder wenn die Figur woanders ist
 */
export function catBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = catRoute(world);
  if (!r) return [];
  // mit der Figur oder leer nach dem Aussteigen per Antippen (#168 Aufgabe C5)
  const run = runOf(state, CAT);
  const ride = run?.ride;
  if (!ride && !parked(CAT_SPEC, r, state, world)) return [];
  let p = 0;
  if (ride) {
    p = ridePos(ride, at);
    if (at.reduced && p < r.path.length - 1) p = Math.floor(ride.pos / JUMP) * JUMP;
  }
  const spot = along(r.path, p, world, !at.reduced && !!ride); // am Halt ohne Fahrt wie bisher genau auf dem Feld
  const rider = !!run?.rider;
  const look = {
    lit: !!ride || at.lit,
    // goldener Tritt bis zur ersten Fahrt, nur solange das Kind einsteigen kann
    gold: !ride && !state.ride && !ridden(state.packs, CAT) && !state.dozing?.includes(CAT),
    rider,
  };
  const k = `${CAT_ID}:${+look.lit}${+look.gold}${+look.rider}`;
  const sign = r.seats.home.at(-1);
  return [
    ...(sign
      ? [
          {
            id: 'raupe:schild',
            key: 'raupe:schild',
            x: sign[0],
            y: sign[1],
            z: world.cell(...sign).h,
            dir: 's' as const,
            parts: CAT_SIGN,
          },
        ]
      : []),
    { id: CAT_ID, key: k, ...spot, parts: model(k, look), ...(rider && { seat: true as const }) },
  ];
}

/** Ein Feld der Runde (`Cell.ride` `'raupe'`): gewalzter Schnee, eine Spur dunkler; das ganze Feld, so liest sich die Runde als Band */
export const pisteBox = (c: Cell, x: number, y: number): Box => [x, y, c.h, 1, 1, 0.012, ...CAT_COLORS.piste];

const [C5, E5] = CAT_SPEC.signal as readonly [number, number];
/** Ihr Signal C5 → E5, weich, ab `at` s */
const signal = (at = 0, gain = 0.05): Scored[] => [
  [C5, 0.14, 'triangle', gain, 1, at],
  [E5, 0.22, 'triangle', gain, 1, at + 0.16],
];

/** Töne zu einem Ereignis der Schneeraupe */
export function catScores(e: RideEvent): Scored[] {
  switch (e.what) {
    case 'nudge':
      return signal();
    case 'board':
      return [
        [E5, 0.1, 'sine', 0.04, 1, 0],
        [783.99, 0.16, 'sine', 0.04, 1, 0.1],
      ];
    case 'go': // los: das Signal, darunter brummt der Motor an (C3, G3)
      return [...signal(), [130.81, 0.9, 'triangle', 0.05, 1, 0.1], [196, 0.9, 'triangle', 0.035, 1, 0.3]];
    case 'stop':
      return [...signal(), ...signal(0.45)];
    case 'wave':
      return e.ring ? signal(0, 0.04) : [[E5, 0.08, 'sine', 0.03, 1, 0]];
    case 'arrive': // angekommen: das Signal abwärts
      return [
        [E5, 0.14, 'triangle', 0.05, 1, 0],
        [C5, 0.3, 'triangle', 0.05, 1, 0.16],
      ];
    case 'leave':
      return [[E5, 0.1, 'sine', 0.05, 0.8, 0]];
    case 'alight':
      return [
        [E5, 0.12, 'triangle', 0.06, 1, 0],
        [1046.5, 0.24, 'triangle', 0.06, 1, 0.1],
      ];
    case 'snore':
      return [[C5, 0.5, 'sine', 0.02, 0.9, 0]];
    default:
      return [];
  }
}

/** Was die Ansicht zu einem Ereignis der Schneeraupe zeigt (ein anderes Fahrzeug: undefined) */
export function catFx(e: RideEvent): RideFx | undefined {
  if (e.id !== CAT) return undefined;
  const score = catScores(e);
  switch (e.what) {
    case 'alight':
      return { score, who: 'player', heart: true };
    case 'wave':
      return { score, who: 'player' };
    case 'shoo':
      return { score, who: e.who };
    case 'snore':
      return { score, zzz: true };
    default:
      return { score };
  }
}
