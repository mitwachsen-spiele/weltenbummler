// Die Baumrutsche in den Bau der Wald-Welt setzen (#168 Aufgabe C4; die Rutsche selbst: mitwachsen-rutsche.ts) – rein,
// eigene Datei, damit der Bau (mitwachsen-wald.ts) die Regeln der Rutsche nicht importiert. Ihre Bahn liegt im Grundriss
// fest (`WALD.rutsche`, vom Rand der Krone nach außen, seit #175 Aufgabe D5 im weiten Bogen: die Felder unter dem Bogen
// durch ihre Wegpunkte, `slideLaid`): Das Startbrett und die Rinne werden feste Felder
// (`baumrutsche`, `note` die Stelle längs der Bahn ab 0 oben), das letzte Feld das begehbare Laubkissen
// (`rutschkissen`). Nur auf freiem Boden abseits der Wege; ist ein Feld nicht frei, gibt es keine Rutsche (die Tests
// prüfen, dass sie in jeder Lage steht und alle Wege frei bleiben).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Baumrutsche)

import type { Point } from '../../../../data/games/mitwachsen';
import { WALD, type Spot } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Laid } from '../../../../lib/games/bend';
import { bendStair } from '../../../../lib/games/bend-stair';
import { flightPath } from '../../../../lib/games/flight';
import type { Cell } from '../../mitwachsen-cell';
import { bare } from './mitwachsen-gondel-place';

const key = (x: number, y: number) => `${x},${y}`;

/**
 * Die Treppe der Bahn [quer, vom Riesenbaum weg] durch ihre Wegpunkte (`WALD.rutsche`), vom Startbrett oben bis zum
 * Laubkissen, je Feld neben dem vorigen
 */
export function slideSpots(): Spot[] {
  const { from, via, to } = WALD.rutsche;
  return flightPath([from, ...via, to]);
}

/**
 * Die Bahn auf dem Bogen (#175 Aufgabe D5): ihre Treppe (`slideSpots`) in Feldern der Welt (`at`), geschwungen mit dem
 * gemeinsamen Bogen-Modul (`bendStair`), die ersten zwei Felder fest und gerade (Startbrett und das Randfeld davor
 * liegen in einer Linie); über jedes Feld, denn die Rinne liegt in der Luft. Hängt nur an der Lage: Der Bau setzt die
 * Rinne auf dieselben Felder, auf denen später die Strecke fährt (`Laid.path`)
 */
export const slideLaid = (at: (u: number, v: number) => Point): Laid | undefined =>
  bendStair(
    slideSpots().map(([u, v]) => at(u, v)),
    { fixed: (i) => i < 2, free: () => true, step: () => true },
  );

/**
 * Startbrett, Rinne und Laubkissen setzen (aus `buildWald`, vor der Suche, was man erreicht: Dort wohnt niemand); nur,
 * wenn jedes Feld der Bahn freier Boden ohne Weg ist
 */
export function placeRutsche(
  at: (u: number, v: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const spots = slideLaid(at)?.path ?? [];
  const cells = spots.map((p) => map.get(key(...p)));
  if (spots.length < 3) return;
  if (!cells.every((c) => bare(c) && !c.trail && c.ground !== 'path')) return;
  const last = spots.length - 1;
  spots.forEach((p, i) =>
    put(p, {
      ...map.get(key(...p))!,
      ...(i < last ? { deco: 'baumrutsche', note: i, solid: true } : { deco: 'rutschkissen' }),
    }),
  );
}
