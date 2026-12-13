// Die Baumrutsche in den Bau der Wald-Welt setzen (#168 Aufgabe C4; die Rutsche selbst: mitwachsen-rutsche.ts) – rein,
// eigene Datei, damit der Bau (mitwachsen-wald.ts) die Regeln der Rutsche nicht importiert. Ihre Bahn liegt im Grundriss
// fest (`WALD.rutsche`, gerade vom Rand der Krone nach außen): Das Startbrett und die Rinne werden feste Felder
// (`baumrutsche`, `note` die Stelle längs der Bahn ab 0 oben), das letzte Feld das begehbare Laubkissen
// (`rutschkissen`). Nur auf freiem Boden abseits der Wege; ist ein Feld nicht frei, gibt es keine Rutsche (die Tests
// prüfen, dass sie in jeder Lage steht und alle Wege frei bleiben).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Baumrutsche)

import type { Point } from '../../../../data/games/mitwachsen';
import { WALD, type Spot } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell } from '../../mitwachsen-cell';
import { bare } from './mitwachsen-gondel-place';

const key = (x: number, y: number) => `${x},${y}`;

/** Die Felder der Bahn [quer, vom Riesenbaum weg], vom Startbrett oben bis zum Laubkissen, Schritt für Schritt */
export function slideSpots(): Spot[] {
  const { from, to } = WALD.rutsche;
  const n = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  const [du, dv] = [Math.sign(to[0] - from[0]), Math.sign(to[1] - from[1])];
  return Array.from({ length: n + 1 }, (_, i): Spot => [from[0] + du * i, from[1] + dv * i]);
}

/**
 * Startbrett, Rinne und Laubkissen setzen (aus `buildWald`, vor der Suche, was man erreicht: Dort wohnt niemand); nur,
 * wenn jedes Feld der Bahn freier Boden ohne Weg ist
 */
export function placeRutsche(
  at: (u: number, v: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const spots = slideSpots().map(([u, v]) => at(u, v));
  const cells = spots.map((p) => map.get(key(...p)));
  if (!cells.every((c) => bare(c) && !c.trail && c.ground !== 'path')) return;
  const last = spots.length - 1;
  spots.forEach((p, i) =>
    put(p, {
      ...map.get(key(...p))!,
      ...(i < last ? { deco: 'baumrutsche', note: i, solid: true } : { deco: 'rutschkissen' }),
    }),
  );
}
