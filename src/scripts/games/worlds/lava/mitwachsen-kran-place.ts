// Mast und Halte des Hebekrans in den Bau der Lava-Welt setzen (#125 Aufgabe 3; die Fahrt selbst: mitwachsen-kran.ts)
// – rein, eigene Datei, damit der Bau (mitwachsen-lava.ts) die Regeln des Krans nicht importiert.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Hebekran)

import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import { key } from '../../mitwachsen-ride-kit';
import { bare } from './mitwachsen-topf-place';

/**
 * Mast (fest) am Fuß des Terrassenbergs, Basaltkreis unten am Rundweg und Basaltkreis oben auf dem Gipfel setzen (aus
 * `buildLava`, vor der Suche, was man erreicht: Dort wohnt niemand); nur, wenn alle drei Felder freier Basalt sind
 * (sonst gibt es keinen Hebekran; die Tests prüfen jede Lage)
 */
export function placeKran(
  at: (u: number, o: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const [mast, halt, top] = [at(...LAVA.crane.at), at(...LAVA.crane.halt), at(...LAVA.crane.top)];
  if (![mast, halt, top].every((p) => bare(map.get(key(...p))))) return;
  put(mast, { ...map.get(key(...mast))!, deco: 'cranemast', solid: true });
  for (const p of [halt, top]) put(p, { ...map.get(key(...p))!, deco: 'cranestop' });
}
