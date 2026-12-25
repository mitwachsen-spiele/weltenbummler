// Das Kind gießt im Ritual am Sandsteinbogen (#217, Review nach Aufgabe 10: „das Kind bleibt nicht im Segler sitzen“,
// große gelbe Kanne, die Mulde füllt sich) – Bild, rein, ohne DOM und Three.js, gleich für 2D und 3D. Kurz bevor es
// gießen kann, hüpft das Kind mit der großen gelben Gießkanne aus dem Segler auf seinen Platz neben der Mulde
// (mitwachsen-erdmaennchen-platz.ts), trägt sie vor sich, kippt sie bei jedem Guss (ein Bogen aus Tropfen in die Mulde)
// und hüpft offen zurück. Solange es draußen ist, trägt seine Figur den Sitz (`seat`, Kennung `KIND_ID` gehört dem
// Sandsegler): Die Kamera folgt ihr wie sonst dem Sitz, ein Pfeil lässt sie hüpfen; das Modell des Seglers zeigt ihn
// leer (`kindOut` in mitwachsen-segler-look.ts). Wie voll die Mulde ist, sagt `levelOf`. Stumm (die Güsse klingen in
// mitwachsen-erdmaennchen-look.ts). Regeln: mitwachsen-sand-ritual.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Öffnung)

import type { Dir, Part } from '../../../../lib/games/front';
import { LOOK, figureParts, type Point } from '../../../../data/games/mitwachsen';
import {
  DROP,
  KANNE,
  KANNE_GIESST,
  scaled,
  type MuldeLevel,
} from '../../../../data/games/worlds/sand/mitwachsen-erdmaennchen-model';
import { dirTo } from '../../mitwachsen-free';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { POURS, POUR_FROM, POUR_GAP, phaseOf } from './mitwachsen-sand-ritual';
import { SEGLER } from './mitwachsen-segler';

/** Das Kind steigt zum Gießen aus: so viele Takte dauert der Hüpfer vom Segler auf seinen Platz und zurück */
export const STEP = 4;
/** Kennung der Figur, solange sie zum Gießen neben dem Segler steht: ein Körper des Seglers mit ihrem Sitz */
export const KIND_ID = `ride:${SEGLER}:kind`;
/** Die Figur neben dem Segler (dieselbe wie im Segler, hier mit Beinen) */
const KIND = figureParts(LOOK);
/** Die große Kanne vor dem Kind, in den Händen: so groß, so weit vor der Mitte und so hoch */
const CAN = scaled(KANNE, 1.3);
const CAN_POUR = scaled(KANNE_GIESST, 1.3);
const CAN_F = 0.45;
const CAN_Z = 0.2;
const WATER = scaled(DROP, 1.4);

type Phase = NonNullable<ReturnType<typeof phaseOf>>;
/** Wo gegossen wird: die Mulde, der Platz des Kinds und der Halt des Seglers (Felder der Welt) */
type Where = { mulde: Point; stand: Point; at: Point };
type H = (x: number, y: number) => number;

const ease = (q: number) => q * q * (3 - 2 * q);
const lerp = (a: Point, b: Point, q: number): Point => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
const body = (
  id: string,
  key: string,
  [x, y]: Point,
  z: number,
  dir: Dir,
  parts: readonly Part[],
  more?: Partial<RideBody>,
): RideBody => ({ id, key, x, y, z, dir, parts, ...more });

/**
 * Wie weit das Kind im Ritual draußen ist (0: sitzt im Segler, 1: steht auf seinem Platz neben ihm): Es steigt aus,
 * wenn es gießen kann (in `STEP` Takten vor `POUR_FROM`), steht beim Gießen und Öffnen und hüpft offen in `STEP`
 * Takten zurück; bei reduzierter Bewegung springt es. Ohne Ritual 0
 */
export function outOf(state: Pick<State, 'tick' | 'heave'>, frac: number, reduced: boolean): number {
  const p = phaseOf(state);
  if (!p) return 0;
  if (p.open !== undefined && p.open >= 0) return reduced ? 0 : Math.max(0, 1 - (p.open + frac) / STEP);
  if (p.open !== undefined || p.n > 0) return 1;
  const q = (p.t + frac - (POUR_FROM - STEP)) / STEP;
  return reduced ? (q >= 0 ? 1 : 0) : Math.max(0, Math.min(1, q));
}

/** Steht das Kind gerade (ganz oder auf dem Weg) neben dem Segler? Dann zeigt ihn sein Modell ohne Figur */
export const kindOut = (state: Pick<State, 'tick' | 'heave'>, frac: number, reduced: boolean) =>
  outOf(state, frac, reduced) > 0;

/** Wie voll die Mulde ist: je Guss mehr, sobald sein Wasser drin ist; offen voll */
export function levelOf(p: Phase, at: RideAt): MuldeLevel {
  if (p.open !== undefined) return 3;
  const landed = at.reduced || (p.t ?? 0) + at.frac >= POUR_GAP + 2 ? p.n : p.n - 1;
  return Math.max(0, Math.min(POURS, landed)) as MuldeLevel;
}

/**
 * Das Kind mit der Kanne neben dem Segler (`KIND_ID` mit dem Sitz), bei jedem Guss gekippt mit einem Bogen aus Tropfen
 * in die Mulde; ohne, solange es im Segler sitzt
 */
export function kindBodies(state: State, p: Phase, s: Where, at: RideAt, h: H): RideBody[] {
  const q = outOf(state, at.frac, at.reduced);
  if (q <= 0) return [];
  const { mulde, stand, at: hold } = s;
  const seatZ = h(...hold) + 0.36; // auf den Bohlen des Seglers
  const spot = lerp(hold, stand, ease(q));
  const z = seatZ + (h(...stand) - seatZ) * q + (q < 1 ? 0.5 * 4 * q * (1 - q) : 0);
  const toward = Math.atan2(mulde[1] - stand[1], mulde[0] - stand[0]);
  const [cos, sin] = [Math.cos(toward), Math.sin(toward)];
  const dir = dirTo(cos, sin);
  const since = p.n > 0 && p.t !== undefined ? p.t + at.frac : Infinity;
  const pouring = !at.reduced && since < POUR_GAP + 4;
  const can: Point = [spot[0] + cos * CAN_F, spot[1] + sin * CAN_F];
  const out = [
    body(KIND_ID, 'sand:kind', spot, z, dir, KIND, { seat: true, yaw: toward }),
    body('sand:kanne', pouring ? 'sand:kanne:giesst' : 'sand:kanne', can, z + CAN_Z, dir, pouring ? CAN_POUR : CAN, {
      foot: 0,
      yaw: toward,
    }),
  ];
  if (!pouring) return out;
  // je Guss ein Bogen aus Tropfen von der Brause in die Mulde
  const spout: Point = [can[0] + cos * 0.5, can[1] + sin * 0.5];
  const sz = z + CAN_Z + 0.15;
  const mz = h(...mulde) + 0.08;
  for (let k = 0; k < 5; k++) {
    const f = since / (POUR_GAP + 2) - k * 0.14;
    if (f < 0 || f > 1) continue;
    const dz = sz + (mz - sz) * f + 0.25 * 4 * f * (1 - f);
    out.push(body(`sand:tropfen:${k}`, 'sand:tropfen', lerp(spout, mulde, f), dz, 's', WATER, { foot: 0 }));
  }
  return out;
}
