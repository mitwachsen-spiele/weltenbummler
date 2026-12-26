// Die Schwimmer der Wasserwelt im Bild und im Ton (#235 W5, mitwachsen-wasser-schwimmer.ts), gleich für 2D und 3D – rein,
// ohne DOM und Three.js. Beide schwimmen im See an ihren festen Stellen, der Rücken immer über der Wasserlinie
// (`WATER_TOP`), und kommen nie an Land. Nach dem Muster der Lavaschwimmer (worlds/lava/mitwachsen-lava-schwimmer-look.ts).
// - Seekuh: treibt langsam auf einem kleinen Kreis um ihre Stelle (eine Runde in `DRIFT.lap` ms, je Tier versetzt) und
//   wiegt sich sacht. Beim Treffen hebt sie kurz den Kopf aus dem Wasser.
// - Delfin: zieht kleine Kreise um seine Stelle und springt ab und zu in einem ruhigen Bogen (`leapOf`: je Tier in
//   unregelmäßigen Abständen von 16 bis 30 s, nie im festen Takt, stumm). Beim Treffen springt er sofort.
// Bewegtes ruht bei reduzierter Bewegung und bei „Kamera bewegen: aus“. Zum Treffen (Ereignis `wesen`) ihre Stimme und
// der Klang des ersten Treffens (`wesenScore`); Herz und Funken zeigt die Spielseite.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Tiere)

import { hash } from '../../../../lib/games/rng';
import type { Part } from '../../../../lib/games/front';
import { speciesOf } from '../../../../data/games/mitwachsen';
import { WASSER_SPECIES } from '../../../../data/games/mitwachsen-wasser';
import type { WasserSwimmer } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { WASSER_FINE_MODELS } from '../../../../data/games/worlds/wasser/mitwachsen-wasser-models';
import { dirTo } from '../../mitwachsen-free';
import { FRIEND_SCORE } from '../../mitwachsen-meet';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { WATER_TOP, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { greetOf, swimmersIn, type Swimmer } from './mitwachsen-wasser-schwimmer';
import { meetScore } from './mitwachsen-wasser-tiere';

/** Ein Modell in der Größe seiner Art (die Teile eines Körpers tragen keine Größe der Art) */
const grown = (parts: readonly Part[], k: number): Part[] =>
  parts.map(([f, r, z, l, w, h, ...rest]): Part => [f * k, r * k, z * k, l * k, w * k, h * k, ...rest]);

/** Die Schwimmer in ihrer Größe */
export const SWIM_PARTS: Readonly<Record<WasserSwimmer, readonly Part[]>> = {
  seekuh: grown(WASSER_FINE_MODELS.seekuh, WASSER_SPECIES.seekuh.scale),
  delfin: grown(WASSER_FINE_MODELS.delfin, WASSER_SPECIES.delfin.scale),
};

/** So tief (Felder) liegt der Bauch unter der Wasserlinie; der Rücken ragt heraus */
export const SINK: Readonly<Record<WasserSwimmer, number>> = { seekuh: 0.16, delfin: 0.14 };
/** So weit wiegen sich beide auf und ab (kleiner als ihr Eintauchen: Sie tauchen nie ganz ab und heben nie ab) */
export const BOB = 0.025;
/** Treiben: Halbmesser des Kreises um die feste Stelle (Felder) und so lange (ms) eine Runde, je Art */
export const DRIFT: Readonly<Record<WasserSwimmer, { r: number; lap: number }>> = {
  seekuh: { r: 0.3, lap: 40_000 },
  delfin: { r: 0.7, lap: 18_000 },
};
/** So hoch hebt die Seekuh beim Treffen den Kopf, so hoch springt der Delfin */
export const SEEKUH_LIFT = 0.14;
export const LEAP = 0.55;

/**
 * Der freie Sprung des Delfins `n` zur Zeit `now` (ms): 0 … 1 (ein Bogen hinauf und zurück), null: gerade keiner. Je
 * `slot` ms einer, dessen Beginn eine feste Streuung (`hash`) je Tier um bis zu `spread` ms verschiebt: zwischen zwei
 * Sprüngen 16 bis 30 s, nie im festen Takt, und nie alle vier zugleich
 */
export const LEAPS = { slot: 23_000, spread: 7000, ms: 1600 } as const;
export function leapOf(n: number, now: number): number | null {
  const t0 = now + n * 5100; // je Tier versetzt
  const k = Math.floor(t0 / LEAPS.slot);
  const t = t0 - (k * LEAPS.slot + (hash(235, n, k) / 4294967296) * LEAPS.spread);
  return t >= 0 && t < LEAPS.ms ? t / LEAPS.ms : null;
}

/** So weit (Felder) von der Figur zeichnet das Paket Schwimmer noch (weiter weg sieht man sie nicht) */
export const SWIM_VIEW = 26;

/** Ein Schwimmer als Körper: auf seinem Kreis, der Kopf voraus, wiegt sich; Gruß und Sprung heben ihn */
function bodyOf(sw: Swimmer, state: State, at: RideAt): RideBody {
  const still = at.reduced || !!at.calm;
  const { r, lap } = DRIFT[sw.species];
  const phase = (hash(235, sw.n, sw.species.length) / 4294967296) * 2 * Math.PI;
  const a = still ? phase : phase + (2 * Math.PI * at.now) / lap;
  const [x, y] = [sw.x + r * Math.cos(a), sw.y + r * Math.sin(a)];
  const [tx, ty] = [-Math.sin(a), Math.cos(a)]; // er schwimmt im Kreis, der Kopf voraus
  const bob = still ? 0 : BOB * Math.sin((2 * Math.PI * at.now) / (sw.species === 'seekuh' ? 4200 : 2600) + sw.n);
  const g = still ? null : greetOf(sw, state.tick, at.frac);
  const free = still || sw.species !== 'delfin' ? null : leapOf(sw.n, at.now);
  const up =
    g !== null
      ? (sw.species === 'delfin' ? LEAP : SEEKUH_LIFT) * Math.sin(Math.PI * g)
      : free !== null
        ? LEAP * Math.sin(Math.PI * free)
        : 0;
  return {
    id: `wasser:${sw.species}:${sw.n}`,
    key: `wasser:${sw.species}`,
    x,
    y,
    z: WATER_TOP - SINK[sw.species] + bob + up,
    dir: dirTo(tx, ty),
    yaw: Math.atan2(ty, tx),
    parts: SWIM_PARTS[sw.species],
    foot: 0,
  };
}

/** Die Schwimmer der Wasserwelt nahe der Figur (in der Wasserwelt); leer ohne Wasserwelt */
export function swimBodies(state: State, world: World, at: RideAt): RideBody[] {
  const { x, y } = state.player;
  return swimmersIn(world)
    .filter((sw) => Math.hypot(sw.x - x, sw.y - y) <= SWIM_VIEW)
    .map((sw) => bodyOf(sw, state, at));
}

/** Ton zum Treffen eines Schwimmers (Ereignis `wesen`): seine Stimme, dann der Klang des ersten Treffens */
export const wesenScore = (e: PackEvent): Scored[] | undefined => {
  if (e.type !== 'wesen') return undefined;
  const species = speciesOf(e.who);
  return species ? [...meetScore(species), ...FRIEND_SCORE] : undefined;
};
