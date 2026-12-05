// Steg und Zahlensteine des Topfboots in den Bau der Lava-Welt setzen (#125 Aufgabe 3, vorher der Stapftopf aus #96
// Aufgabe 7; die Rundfahrt selbst: mitwachsen-topf.ts) – rein, eigene Datei, damit der Bau (mitwachsen-lava.ts) die
// Regeln des Topfs nicht importiert.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Topfboot)

import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import { key } from '../../mitwachsen-ride-kit';

/** Freier Basaltboden der Lava-Welt (auch Krustensaum): dort darf der Bau Halte und Zahlensteine setzen */
export const bare = (c: Cell | undefined): c is Cell =>
  !!c &&
  c.ground === 'basalt' &&
  c.region === 'lava' &&
  !c.deco &&
  !c.solid &&
  !c.garden &&
  !c.lane &&
  c.note === undefined;

/**
 * Steg (auf dem Krustensaum am Vorderufer des Glutsees) und Zahlensteine setzen (aus `buildLava`, vor der Suche, was
 * man erreicht: Dort wohnt niemand); nur, wenn alle vier Felder freier Basalt sind (sonst gibt es kein Topfboot; die
 * Tests prüfen jede Lage)
 */
export function placeTopf(
  at: (u: number, o: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const { halt, stones } = LAVA.topf;
  const spots = [halt, ...stones].map(([u, o]) => at(u, o));
  if (!spots.every((p) => bare(map.get(key(...p))))) return;
  spots.forEach((p, i) =>
    put(p, { ...map.get(key(...p))!, ...(i ? { deco: 'potstone', note: i } : { deco: 'potstop' }) }),
  );
}
