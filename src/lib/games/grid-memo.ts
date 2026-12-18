// Merker für die Wegsuche über die Felder (`treeFrom` im Bogen-Modul, #197 H1) – rein, generisch, läuft im Browser:
// Sucht eine Strecke viele Wege über dieselben Felder (der Schlitten probiert je Länge der geraden Reihen mehrere),
// fragt sie jedes Feld und jeden Schritt viele Male. `rememberGrid` fragt je Feld und je Schritt einmal und merkt sich
// die Antwort unter einer Zahl (Text als Schlüssel kostete beim Laden der Welt spürbar Zeit).
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“)

import type { Grid, Square } from './bend';

/** So weit (Felder) darf ein Feld von 0 liegen, damit `cellId` eindeutig bleibt (in x und in y) */
export const CELL_REACH = 2 ** 20;

/** Zahl je Feld (x, y), eindeutig für |x|, |y| < `CELL_REACH` */
export const cellId = (x: number, y: number) => (x + CELL_REACH) * 2 * CELL_REACH + (y + CELL_REACH);

/**
 * `grid` mit Merker: Kosten je Feld und Schritte zu einem der acht Nachbarn je einmal gefragt (andere Schritte jedes
 * Mal). Nur, solange sich die Felder nicht ändern: je Suche oder Strecke neu anlegen
 */
export function rememberGrid(grid: Grid): Grid {
  const costs = new Map<number, number>();
  const steps = new Map<number, boolean>();
  return {
    cost(x, y) {
      const id = cellId(x, y);
      let c = costs.get(id);
      if (c === undefined) costs.set(id, (c = grid.cost(x, y)));
      return c;
    },
    step(a: Square, b: Square) {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) return grid.step(a, b);
      // je Feld neun Richtungen (samt keiner)
      const id = cellId(...a) * 9 + (dx + 1) * 3 + (dy + 1);
      let ok = steps.get(id);
      if (ok === undefined) steps.set(id, (ok = grid.step(a, b)));
      return ok;
    },
  };
}
