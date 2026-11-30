// Glattes Bild der Flieger der Wolkenwelt (#65), gleich für Glitzi, die Trage-Wölkchen und die Glitzerblase – rein, ohne
// DOM und Three.js: Lage, 2D-Blickrichtung (mit Hysterese), Kurs und Neigung (3D) bei Fortschritt `p` auf ihrem Feldweg
// (`smoothAt`, `faces`, `courseAt`, `bankAt` in src/lib/games/flight.ts). Die Regeln sehen weiter nur die Felder.

import { bankAt, courses, faceAt, faces, smoothAt, yawAt, type Spot } from '../../../../lib/games/flight';
import type { Dir } from '../../../../lib/games/front';
import type { Ride } from '../../mitwachsen-pack-types';
import type { RideRoute } from '../../mitwachsen-rider';

export type Glide = { x: number; y: number; dir: Dir; yaw?: number; bank?: number };

const backs = new WeakMap<RideRoute, Spot[]>();
/** Der Feldweg in Fahrtrichtung (wie `cellOf`: auf dem Rückweg rückwärts; je Strecke einmal) */
export function wayOf(r: Pick<RideRoute, 'path' | 'loop'> & object, ride: Pick<Ride, 'to'>): readonly Spot[] {
  if (r.loop || ride.to === 'out') return r.path;
  const k = r as RideRoute;
  return backs.get(k) ?? (backs.set(k, [...r.path].reverse()), backs.get(k)!);
}

type Look = { yaws: number[]; faces: Dir[] };
const looks = new WeakMap<readonly Spot[], Look>();
/** Kurs und Blickrichtungen eines Wegs (je Weg einmal) */
function lookOf(way: readonly Spot[]): Look {
  let l = looks.get(way);
  if (!l) {
    const yaws = courses(way);
    looks.set(way, (l = { yaws, faces: faces(yaws) }));
  }
  return l;
}

/**
 * Bild bei Fortschritt `p` auf dem Feldweg `way`: glatte Lage, Blickrichtung in 2D, Kurs und Neigung in die Kurve für
 * 3D. Bei reduzierter Bewegung (`reduced`) wie bisher auf dem Feld und ohne Kurs (3D dreht nach `dir`), bei „Kamera
 * bewegen: aus“ (`calm`) glatt, aber ohne Neigung
 */
export function glide(way: readonly Spot[], p: number, { reduced = false, calm = false } = {}): Glide {
  const l = lookOf(way);
  const dir = faceAt(l.faces, p);
  if (reduced) {
    const [x, y] = way[Math.max(0, Math.min(way.length - 1, Math.floor(p)))] ?? [0, 0];
    return { x, y, dir };
  }
  const [x, y] = smoothAt(way, p);
  const bank = calm ? 0 : bankAt(l.yaws, p);
  return { x, y, dir, yaw: yawAt(l.yaws, p), ...(bank && { bank }) };
}
