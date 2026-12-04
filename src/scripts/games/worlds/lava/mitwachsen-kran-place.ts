// Mast und Halt des Drehkrans in den Bau der Lava-Welt setzen (#96, Aufgabe 8; die Rundfahrt selbst:
// mitwachsen-kran.ts) – rein, eigene Datei, damit der Bau (mitwachsen-lava.ts) die Regeln des Krans nicht importiert.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Drehkran)

import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import { key } from '../../mitwachsen-ride-kit';
import { bare } from './mitwachsen-topf-place';

/**
 * Mast (fest) und Basaltkreis davor zum See hin setzen (aus `buildLava`, vor der Suche, was man erreicht: Dort wohnt
 * niemand); nur, wenn beide Felder freier Basalt sind (sonst gibt es keinen Drehkran; die Tests prüfen jede Lage)
 */
export function placeKran(
  at: (u: number, o: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const [mast, halt] = [at(...LAVA.crane.at), at(...LAVA.crane.halt)];
  if (![mast, halt].every((p) => bare(map.get(key(...p))))) return;
  put(mast, { ...map.get(key(...mast))!, deco: 'cranemast', solid: true });
  put(halt, { ...map.get(key(...halt))!, deco: 'cranestop' });
}
