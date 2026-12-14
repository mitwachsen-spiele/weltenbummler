// Glattes Bild der Flieger der Wolkenwelt (#65), gleich für Glitzi, die Trage-Wölkchen und die Glitzerblase – rein, ohne
// DOM und Three.js: Lage, 2D-Blickrichtung (mit Hysterese), Kurs und Neigung (3D) bei Fortschritt `p` einer Fahrt. Seit
// #175 Aufgabe D6 auf dem gemeinsamen Bogen-Modul (src/lib/games/bend.ts): Die Lage liest es auf dem Bogen der Strecke
// (`bendFor`, `arcOfBend`), Kurs aus dem Bogen (`PER` Proben je Feld), Neigung in die Kurve und Blickrichtung daraus
// (`bankAt`, `faces` in src/lib/games/flight.ts). Die Regeln sehen weiter nur die Felder.

import { arcOfBend, bendFor, type Bend } from '../../../../lib/games/bend';
import { PER, bankAt, faceAt, faces, wrap, yawAt } from '../../../../lib/games/flight';
import type { Dir } from '../../../../lib/games/front';
import type { Ride } from '../../mitwachsen-pack-types';
import type { RideRoute } from '../../mitwachsen-rider';

export type Glide = { x: number; y: number; dir: Dir; yaw?: number; bank?: number };

/** Fährt die Fahrt `ride` auf der Strecke `r` rückwärts (heim auf einem Pendel; eine Runde nie)? */
export const backOf = (r: Pick<RideRoute, 'loop'>, ride: Pick<Ride, 'to'>): boolean => !r.loop && ride.to !== 'out';

type Look = { yaws: number[]; faces: Dir[] };
const looks = new WeakMap<Bend, Look[]>();

/** Kurs längs der Fahrt (`PER` Proben je Feld) und Blickrichtungen in 2D (mit Hysterese), je Bogen und Richtung einmal */
function lookOf(b: Bend, back: boolean): Look {
  let l = looks.get(b);
  if (!l) looks.set(b, (l = []));
  const k = +back;
  if (!l[k]) {
    const len = b.arcs.length - 1;
    const yaws = Array.from({ length: len * PER + 1 }, (_, i) => {
      const { yaw } = b.curve.at(arcOfBend(b, i / PER, back));
      return back ? wrap(yaw + Math.PI) : yaw;
    });
    l[k] = { yaws, faces: faces(yaws) };
  }
  return l[k];
}

/**
 * Bild bei Fortschritt `p` der Fahrt `ride` auf der Strecke `r`: Lage auf ihrem Bogen, Blickrichtung in 2D, Kurs und
 * Neigung in die Kurve für 3D. Bei reduzierter Bewegung (`reduced`) auf dem Feld und ohne Kurs (3D dreht nach `dir`),
 * bei „Kamera bewegen: aus“ (`calm`) glatt, aber ohne Neigung. Ohne Bogen (nie bei einer Strecke der Wolkenwelt) auf
 * den Feldern
 */
export function glide(
  r: Pick<RideRoute, 'path' | 'loop'> & object,
  ride: Pick<Ride, 'to'>,
  p: number,
  { reduced = false, calm = false } = {},
): Glide {
  const len = r.path.length - 1;
  const back = backOf(r, ride);
  const q = Math.max(0, Math.min(len, p));
  const cell = () => r.path[Math.max(0, Math.min(len, back ? len - Math.floor(q) : Math.floor(q)))] ?? [0, 0];
  const b = bendFor(r);
  if (!b) {
    const [x, y] = cell();
    return { x, y, dir: 's' };
  }
  const l = lookOf(b, back);
  const dir = faceAt(l.faces, q);
  if (reduced) {
    const [x, y] = cell();
    return { x, y, dir };
  }
  const { x, y } = b.curve.at(arcOfBend(b, q, back));
  const bank = calm ? 0 : bankAt(l.yaws, q);
  return { x, y, dir, yaw: yawAt(l.yaws, q), ...(bank && { bank }) };
}
