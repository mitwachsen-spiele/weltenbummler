// Regel am hohen Rand einer Welt – rein, für Welt-Pakete beim Bau ihres Rands: die Sandberge der Wüste
// (worlds/sand/mitwachsen-sand-berg.ts) und das Riff der Wasserwelt (worlds/wasser/mitwachsen-wasser-riff.ts) folgen
// derselben Regel (#235 W2 Review: vorher hatte das Riff eine Kopie). Die innerste Reihe liegt mindestens `foot` über
// jedem Nachbarn, auf dem man steht (Regel „Kante statt Treppe“), und vor einem Feld, auf dem man steht, zählt, wie
// viele Reihen nach Norden es liegt (die Kamera schaut aus Süden: nur dort kann der Rand die Figur verdecken). Welche
// Felder zur Welt gehören, sagt das Paket (`cellAt`, `standsIn`). Nur Pakete und Tests importieren es (Regel
// wall-is-for-packs), so landet es nie im Kern der Spielseite.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wüstenwelt“ und „Die Wasserwelt“)

import type { Cell } from './mitwachsen-cell';
import { standable } from './mitwachsen-reach';

const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/**
 * So hoch muss der Rand bei (x, y) mindestens sein (über seinem Boden, Feld `c`): `foot` über jedem Nachbarn, auf dem
 * man steht (auch schräg), sonst 0 (tiefer im Rand). `cellAt` liefert nur die Felder der Welt (was draußen hinter dem
 * Rand liegt, zählt nicht: dort `undefined`)
 */
export function needAt(
  cellAt: (x: number, y: number) => Cell | undefined,
  c: Cell,
  x: number,
  y: number,
  foot: number,
): number {
  let need = 0;
  for (const [dx, dy] of AROUND) {
    const n = cellAt(x + dx, y + dy);
    if (standable(n)) need = Math.max(need, n.h - c.h + foot);
  }
  return need;
}

/**
 * Reihen bis zum nächsten Feld der Welt nach Norden in derselben Spalte, auf dem man steht (`standsIn`), höchstens
 * `rows`; sonst `undefined`
 */
export function frontOf(standsIn: (x: number, y: number) => boolean, x: number, y: number, rows: number) {
  for (let s = 1; s <= rows; s++) if (standsIn(x, y - s)) return s;
  return undefined;
}
