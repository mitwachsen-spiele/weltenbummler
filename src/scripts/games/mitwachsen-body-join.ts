// Viele kleine Körper als einer (#255 X6e, Feinschliff des Biberbaus) – rein, ohne DOM und Three.js. Jeder Körper ist in
// 3D ein eigenes Netz und damit ein eigener Zeichenaufruf; viele gleichzeitig leuchtende Lämpchen (die Lichterkette im
// Wohnkessel: 44) kosteten so im Gehen spürbar Bilder. `joinBodies` setzt sie zu einem Körper zusammen: Jedes Teil wird
// aus seinem Körper (Feld, Blickrichtung, Höhe) in den Rahmen des ersten Körpers umgerechnet, mit Blick nach Norden.
// Die Teile sind Quader und die Blickrichtungen Vierteldrehungen, so bleibt jeder Quader ein Quader.
// Nur für 3D gedacht: Von oben in 2D zeichnet das Bild Körper in der Reihenfolge ihrer Reihe, ein Körper über viele
// Reihen läge dort falsch vor oder hinter den Wänden.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Feinschliff und Damm-Aufgabe (#255 X6e)“)

import { DIRS as STEP, type Dir, type Part } from '../../lib/games/front';
import type { RideBody } from './mitwachsen-ride-view';

/** Rechts von einer Blickrichtung (Felder der Karte; Süden ist y größer) */
const right = (d: Dir): readonly [number, number] => {
  const [fx, fy] = STEP[d];
  return [-fy, fx];
};

/**
 * Ein Teil des Körpers `b` im Rahmen eines Körpers mit Blick nach Norden auf dem Feld `at` in der Höhe `z`: vorn, rechts
 * und unten neu, Maße passend gedreht, alles andere (Farben, Feines) bleibt
 */
export function partIn(
  p: Part,
  b: Pick<RideBody, 'x' | 'y' | 'z' | 'dir'>,
  at: readonly [number, number, number],
): Part {
  const [f0, r0, z0, lf, wr, h, ...rest] = p;
  const F = STEP[b.dir];
  const R = right(b.dir);
  // die zwei Ecken des Quaders auf der Karte, vom Feld `at` aus
  const corner = (f: number, r: number): [number, number] => [
    b.x - at[0] + f * F[0] + r * R[0],
    b.y - at[1] + f * F[1] + r * R[1],
  ];
  const [ax, ay] = corner(f0, r0);
  const [bx, by] = corner(f0 + lf, r0 + wr);
  // im Rahmen mit Blick nach Norden: vorn ist −y, rechts ist +x
  const [fa, fb] = [-ay, -by];
  const [ra, rb] = [ax, bx];
  return [Math.min(fa, fb), Math.min(ra, rb), z0 + b.z - at[2], Math.abs(fb - fa), Math.abs(rb - ra), h, ...rest];
}

/**
 * Die Körper als einer, auf dem Feld und in der Höhe des ersten, mit Blick nach Norden; Kennung `id` und Schlüssel
 * `key` neu, die Merkmale des ersten bleiben (etwa `shine`). Ohne Körper undefined
 */
export function joinBodies(bodies: readonly RideBody[], id: string, key: string): RideBody | undefined {
  const first = bodies[0];
  if (!first) return undefined;
  const at = [first.x, first.y, first.z] as const;
  return {
    ...first,
    id,
    key,
    dir: 'n',
    parts: bodies.flatMap((b) => b.parts.map((p) => partIn(p, b, at))),
  };
}
