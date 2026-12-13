// Station und Baumscheiben der Eichelgondel in den Bau der Wald-Welt setzen (#147 Aufgabe 6; die Rundfahrt selbst:
// mitwachsen-gondel.ts) – rein, eigene Datei, damit der Bau (mitwachsen-wald.ts) die Regeln der Gondel nicht
// importiert. Die Station liegt im Grundriss eben und frei (`WALD.station`, 3 × 3 auf dem Hügel); hier bekommt ihre Mitte
// die große Holzscheibe, auf der die Gondel steht, und die Reihe davor zur Ankunft hin die drei Baumscheiben der Runden.
// Seit #168 Aufgabe C2 dazu die Masten des Seils (`WALD.gondel.masts`): feste Felder neben der Runde, nur auf freiem
// Boden abseits der Wege (nie auf dem Ringweg, nie auf dem Waldweg); die Tests prüfen, dass jeder steht und alle Wege
// frei bleiben, für jeden Seed schon am Grundriss (die Masten hängen nur von ihm ab).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Eichelgondel)

import type { Point } from '../../../../data/games/mitwachsen';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell } from '../../mitwachsen-cell';

const key = (x: number, y: number) => `${x},${y}`;

/** Freier Boden der Wald-Welt (Hügel der Station): dort darf der Bau Halt und Baumscheiben setzen */
export const bare = (c: Cell | undefined): c is Cell =>
  !!c && c.region === 'wald' && !c.deco && !c.solid && !c.garden && c.ground !== 'water' && c.note === undefined;

/**
 * Halt, Baumscheiben und Masten setzen (aus `buildWald`, vor der Suche, was man erreicht: Dort wohnt niemand); nur, wenn alle
 * vier Felder frei sind und gleich hoch (sonst gibt es keine Gondel; die Tests prüfen jede Lage)
 */
export function placeGondel(
  at: (u: number, v: number) => Point,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const spots = [WALD.station.at, ...WALD.gondel.stones].map(([u, v]) => at(u, v));
  const cells = spots.map((p) => map.get(key(...p)));
  if (!cells.every(bare) || cells.some((c) => c?.h !== cells[0]?.h)) return;
  spots.forEach((p, i) =>
    put(p, { ...map.get(key(...p))!, ...(i ? { deco: 'gondelzahl', note: i } : { deco: 'gondelhalt' }) }),
  );
  for (const p of WALD.gondel.masts.map(([u, v]) => at(u, v))) {
    const c = map.get(key(...p));
    if (bare(c) && !c.trail && c.ground !== 'path') put(p, { ...c, deco: 'gondelmast', solid: true });
  }
}
