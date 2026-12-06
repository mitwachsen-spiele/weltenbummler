// Die Lavaschwimmer im Bild und im Ton (#137 Aufgabe 5, mitwachsen-lava-schwimmer.ts), gleich für 2D und 3D – rein,
// ohne DOM und Three.js. Beide schwimmen in der Lava, wie sie im Bild liegt (`LAVA_TOP`), Kopf und Rücken immer
// darüber, und kommen nie an Land.
// - Lavawal: schwimmt langsam um die Insel des Kochtopfbergs (`WAL_LOOP`), Kurs stufenlos, wiegt sich sacht. Ab und zu
//   pustet er eine kleine Feuerfontäne aus dem Blasloch (gestufte Würfel: unten Rot, dann Orange, oben Gelb, darüber ein
//   paar Funken), in unregelmäßigen Abständen von 18 bis 32 s, nie im festen Takt, stumm (`fountainLift`). Fährt das
//   Topfboot, schwimmt er ein Stück vor ihm her (er holt es auf seiner Runde sanft ein, `Swim`); am ersten Höhepunkt an
//   der Tierinsel taucht er auf und pustet, dazu seine Stimme und ein Herz (`walFx`).
// - Glutseepferdchen: wippt aufrecht in der Glutpfütze am Bett und dreht sich langsam um die kleine Fontäne. Beim
//   Treffen hüpft es aus der Lava und plumpst zurück (`hopOf`; Funken und Herz zeigt die Spielseite zum Ereignis
//   `wesen`), mit seinem „plipp-plipp“ (`wesenScore`).
// Solange ein Lavaschwimmer noch nicht getroffen ist und das Kind in Hörweite ist, schwebt über ihm derselbe warme
// Schimmer wie über den Wesen an Land. Bewegtes ruht bei reduzierter Bewegung und bei „Kamera bewegen: aus“ (dann liegt
// der Wal an seinem Ruheplatz, keine Fontäne, kein Hüpfer).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Tiere)

import { hash } from '../../../../lib/games/rng';
import type { Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA_SPECIES } from '../../../../data/games/mitwachsen-lava';
import { LAVA_ANIMAL_COLORS as A, LAVA_FINE_MODELS } from '../../../../data/games/worlds/lava/mitwachsen-lava-models';
import { grow } from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
import { dirTo } from '../../mitwachsen-free';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { HEAR } from '../../mitwachsen-sight';
import type { State } from '../../mitwachsen-state';
import { LAVA_TOP, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { inLava, lavaField } from './mitwachsen-lava-wetter';
import {
  SEEPFERDCHEN,
  WAL,
  WAL_LOOP,
  fieldOf,
  hopOf,
  loopAngle,
  puddleIn,
  walAngle,
  walSpot,
} from './mitwachsen-lava-schwimmer';
import { meetScore } from './mitwachsen-lava-tiere';
import { SHIMMER_PARTS, SHIMMER_UP } from './mitwachsen-lava-tiere-look';

/** Der Lavawal in seiner Größe (die Teile eines Körpers tragen keine Größe der Art) */
export const WAL_PARTS: readonly Part[] = grow(LAVA_FINE_MODELS.lavawal, LAVA_SPECIES.lavawal.scale);
/** Das Glutseepferdchen in seiner Größe */
export const PFERD_PARTS: readonly Part[] = grow(
  LAVA_FINE_MODELS.glutseepferdchen,
  LAVA_SPECIES.glutseepferdchen.scale,
);
/** So tief (Felder) liegt der Bauch des Wals in der Lava; Kopf und Rücken ragen weit heraus */
export const WAL_SINK = 0.12;
/** So tief liegt der eingerollte Schwanz des Seepferdchens in der Lava */
export const PFERD_SINK = 0.06;
/** So weit wiegen sich beide auf und ab (kleiner als ihr Eintauchen: Sie tauchen nie ganz ab und heben nie ab) */
export const BOB = 0.025;
/** So hoch taucht der Wal am ersten Höhepunkt auf, so hoch hüpft das Seepferdchen aus der Lava */
export const SURFACE_HOP = 0.16;
export const PFERD_HOP = 0.4;
/** Halbmesser (Felder), auf dem das Seepferdchen um die Mitte der Pfütze kreist, und so lange (ms) eine Runde */
export const PFERD_R = 0.38;
export const PFERD_LAP = 24_000;

const TAU = 2 * Math.PI;
/** Winkel auf (−π, π] */
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Wo der Wal auf seiner Runde ist (Winkel wie `walSpot`): Er hält sein Ziel, und springt das Ziel (das Topfboot legt ab,
 * die Fahrt ist vorbei), holt er es auf dem kürzeren Weg sanft ein, höchstens eine Runde in `CATCH_LAP` ms. In Ruhe
 * (`still`), beim ersten Bild und nach einer langen Pause (das Spiel stand) gleich am Ziel
 */
export class Swim {
  private a: number | undefined;
  private t = 0;

  at(target: number, now: number, still: boolean): number {
    const dt = now - this.t;
    this.t = now;
    if (this.a === undefined || still || dt < 0 || dt > 1000) return (this.a = target);
    const d = wrap(target - this.a);
    const max = (TAU / CATCH_LAP) * dt;
    this.a = Math.abs(d) <= max ? target : this.a + Math.sign(d) * max;
    return this.a;
  }
}
/** So schnell holt der Wal ein Ziel ein: höchstens eine Runde in dieser Zeit (ms; schneller als das Topfboot) */
export const CATCH_LAP = 5000;
const swim = new Swim();

/**
 * Die freie Feuerfontäne des Wals zur Zeit `now` (ms): Höhe 0 … 1 (ein Bogen hinauf und zurück), null: gerade keine.
 * Je `slot` ms eine, deren Beginn eine feste Streuung (`hash`) um bis zu `spread` ms verschiebt: zwischen zwei
 * Fontänen 18 bis 32 s, nie im festen Takt
 */
export const FOUNT = { slot: 25_000, spread: 7000, ms: 2600 } as const;
export function fountainLift(now: number): number | null {
  const k = Math.floor(now / FOUNT.slot);
  const t = now - (k * FOUNT.slot + (hash(137, k) / 4294967296) * FOUNT.spread);
  return t >= 0 && t < FOUNT.ms ? Math.sin((Math.PI * t) / FOUNT.ms) : null;
}

/**
 * Die Feuerfontäne in Stufe 1 … 5: eine Säule aus gestuften Würfeln, unten Rot, dann Orange, oben Gelb (leuchtet weich),
 * ab Stufe 3 darüber zwei Funken, die verglühen
 */
const FOUNTAINS = new Map<number, readonly Part[]>();
export function fountainParts(stage: number): readonly Part[] {
  const had = FOUNTAINS.get(stage);
  if (had) return had;
  const h = 0.15 + 0.12 * stage;
  const w = 0.12;
  const parts: Part[] = [
    [-w / 2, -w / 2, 0, w, w, h * 0.4, A.red, A.redTop],
    [-w * 0.45, -w * 0.45, h * 0.4, w * 0.9, w * 0.9, h * 0.35, A.flame, A.flameTop],
    [-w * 0.35, -w * 0.35, h * 0.75, w * 0.7, w * 0.7, h * 0.25, A.flameTip, A.flameTip, undefined, { halo: true }],
  ];
  if (stage >= 3)
    parts.push(
      [0.05, -0.08, h + 0.05, 0.03, 0.03, 0.03, A.flameTip, A.flameTip],
      [-0.08, 0.05, h + 0.09, 0.03, 0.03, 0.03, A.flame, A.flame],
    );
  FOUNTAINS.set(stage, parts);
  return parts;
}

/** Der Schimmer über einem Lavaschwimmer, den das Kind noch nicht getroffen hat und hören kann (nicht beim Fahren) */
function shimmer(state: State, id: string, x: number, y: number, top: number): RideBody[] {
  if (state.ride || state.met.includes(id)) return [];
  if (Math.hypot(x - state.player.x, y - state.player.y) > HEAR) return [];
  return [
    {
      id: `lava:schimmer:${id}`,
      key: 'lava:schimmer',
      x,
      y,
      z: top + SHIMMER_UP,
      dir: 's',
      parts: SHIMMER_PARTS,
      foot: 0,
      landmark: true,
    },
  ];
}

/** Das Topfboot, wenn es fährt: wo es gerade ist und welcher Höhepunkt (`markAt` in mitwachsen-topf-look.ts) */
export type Boat = { x: number; y: number; mark?: { n: number; t: number } };

/**
 * Der Lavawal (und seine Fontäne, solange sie steigt): auf seiner Runde um die Insel, mit dem Topfboot `boat` ein Stück
 * vor ihm her; am ersten Höhepunkt taucht er auf und pustet. Leer ohne Lava-Welt
 */
export function walBodies(state: State, world: World, at: RideAt, boat?: Boat): RideBody[] {
  const field = lavaField(world);
  const back = fieldOf(world);
  if (!field || !back) return [];
  const still = at.reduced || !!at.calm;
  // ohne Fahrt aus dem Takt (`walAngle`), wie die Regeln, die ihn vom Ufer aus treffen (`walShore`)
  const target = boat
    ? loopAngle(back(boat.x, boat.y)) + WAL_LOOP.lead
    : still
      ? WAL_LOOP.rest
      : walAngle(state.tick, at.frac);
  const a = swim.at(target, at.now, still);
  const [x, y] = field(...walSpot(a));
  const [x2, y2] = field(...walSpot(a + 0.01));
  const cheer = boat?.mark?.n === 1 ? boat.mark.t : undefined; // am ersten Höhepunkt: auftauchen und pusten
  const bob = still ? 0 : BOB * Math.sin((TAU * at.now) / 3400);
  const up = cheer !== undefined && !still ? SURFACE_HOP * Math.sin(Math.PI * cheer) : 0;
  const z = LAVA_TOP - WAL_SINK + bob + up;
  const yaw = Math.atan2(y2 - y, x2 - x);
  const out: RideBody[] = [
    { id: 'lava:wal', key: 'lava:wal', x, y, z, dir: dirTo(x2 - x, y2 - y), yaw, parts: WAL_PARTS, foot: 0 },
  ];
  const lift = still ? null : cheer !== undefined ? Math.sin(Math.PI * cheer) : fountainLift(at.now);
  if (lift !== null && lift > 0.05) {
    const stage = Math.max(1, Math.round(lift * 5));
    const k = 0.05 * LAVA_SPECIES.lavawal.scale; // das Blasloch, ein wenig vor der Mitte
    out.push({
      id: 'lava:wal:fontaene',
      key: `lava:wal:fontaene:${stage}`,
      x: x + Math.cos(yaw) * k,
      y: y + Math.sin(yaw) * k,
      z: z + 0.26 * LAVA_SPECIES.lavawal.scale,
      dir: 's',
      parts: fountainParts(stage),
      foot: 0,
    });
  }
  return [...out, ...shimmer(state, WAL, x, y, z + 0.32 * LAVA_SPECIES.lavawal.scale)];
}

/** Mitte der Glutpfütze (wie ein Körper sie meint: Feld + 0,5), undefined ohne Pfütze */
function puddleMid(world: World): Point | undefined {
  const cells = puddleIn(world);
  if (!cells.length) return undefined;
  const xs = cells.map((p) => p[0]);
  const ys = cells.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

/**
 * Das Glutseepferdchen in der Glutpfütze am Bett: wippt aufrecht, dreht sich langsam um die Mitte, hüpft beim Treffen
 * aus der Lava. Leer ohne Lava-Welt oder wenn die Figur nicht in ihr ist
 */
export function pferdBodies(state: State, world: World, at: RideAt): RideBody[] {
  const mid = puddleMid(world);
  if (!mid || !inLava(world, state)) return [];
  const still = at.reduced || !!at.calm;
  const a = still ? 0.8 : (TAU * at.now) / PFERD_LAP;
  const [x, y] = [mid[0] + PFERD_R * Math.cos(a), mid[1] + PFERD_R * Math.sin(a)];
  const [tx, ty] = [-Math.sin(a), Math.cos(a)]; // es schwimmt im Kreis, der Kopf voraus
  const p = still ? null : hopOf(state.tick, at.frac);
  const bob = still ? 0 : BOB * Math.sin((TAU * at.now) / 2600);
  const z = LAVA_TOP - PFERD_SINK + bob + (p === null ? 0 : PFERD_HOP * Math.sin(Math.PI * p));
  return [
    {
      id: 'lava:seepferdchen',
      key: 'lava:seepferdchen',
      x,
      y,
      z,
      dir: dirTo(tx, ty),
      yaw: Math.atan2(ty, tx),
      parts: PFERD_PARTS,
      foot: 0,
    },
    ...shimmer(state, SEEPFERDCHEN, x, y, z + 0.55 * LAVA_SPECIES.glutseepferdchen.scale),
  ];
}

/** Das erste Treffen (wie `Sfx.friend` zu Fuß): C5 E5 G5 C6 hinauf, nach der Stimme des Wesens */
export const FRIEND: readonly Scored[] = [523.25, 659.25, 783.99, 1046.5].map((f, i): Scored => [
  f,
  0.16,
  'triangle',
  0.1,
  1,
  0.6 + i * 0.08,
]);

/** Ton zum Treffen eines Lavaschwimmers (Ereignis `wesen`): seine Stimme, dann der Klang des ersten Treffens */
export const wesenScore = (e: PackEvent): Scored[] | undefined =>
  e.type === 'wesen' ? [...meetScore(e.who === WAL ? 'lavawal' : 'glutseepferdchen'), ...FRIEND] : undefined;
