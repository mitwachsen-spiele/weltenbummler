// Regel am hohen Rand einer Welt – rein, für Welt-Pakete beim Bau ihres Rands: die Sandberge der Wüste
// (worlds/sand/mitwachsen-sand-berg.ts), das Riff der Wasserwelt (worlds/wasser/mitwachsen-wasser-riff.ts) und der
// Pilzwall des Pilzwalds (worlds/pilze/mitwachsen-pilzwall.ts, #298 PZ2) folgen derselben Regel (#235 W2 Review: vorher
// hatte das Riff eine Kopie). Seit PZ2 auch, was Riff und Pilzwall gleich rechnen: wie tief ein Feld im Rand liegt
// (`depthOf`), ein Streifen an einer Seite des Felds (`sideStrip`, nasser Fuß des Riffs, Moosbank des Pilzwalds) und
// das Setzen der Höhen in `Cell.note` (`wallNotes`). Die innerste Reihe liegt mindestens `foot` über
// jedem Nachbarn, auf dem man steht (Regel „Kante statt Treppe“), und vor einem Feld, auf dem man steht, zählt, wie
// viele Reihen nach Norden es liegt (die Kamera schaut aus Süden: nur dort kann der Rand die Figur verdecken). Welche
// Felder zur Welt gehören, sagt das Paket (`cellAt`, `standsIn`). Nur Pakete und Tests importieren es (Regel
// wall-is-for-packs), so landet es nie im Kern der Spielseite.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wüstenwelt“ und „Die Wasserwelt“)

import type { Cell, Deco } from './mitwachsen-cell';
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

/**
 * Reihen (auch schräg) bis zum nächsten Feld der Welt, auf dem man steht (`standsIn`), höchstens `deep` + 1 (dann liegt
 * das Feld tief im Rand)
 */
export function depthOf(standsIn: (x: number, y: number) => boolean, x: number, y: number, deep: number): number {
  for (let d = 1; d <= deep; d++)
    for (let dy = -d; dy <= d; dy++)
      for (let dx = -d; dx <= d; dx++)
        if (Math.max(Math.abs(dx), Math.abs(dy)) === d && standsIn(x + dx, y + dy)) return d;
  return deep + 1;
}

/** Seiten eines Felds: Norden (y − 1), Osten, Süden, Westen */
export const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

/**
 * Ein Streifen an der Seite `i` (`SIDES`) des Felds (x, y): `depth` tief ins Feld, von `from` bis `to` längs der Kante,
 * auf der Höhe `z`, `h` hoch; als [x, y, z, Breite, Tiefe, Höhe] eines Quaders, immer im eigenen Feld
 */
export function sideStrip(
  x: number,
  y: number,
  i: number,
  depth: number,
  from: number,
  to: number,
  z: number,
  h: number,
) {
  const len = to - from;
  if (i === 0) return [x + from, y, z, len, depth, h] as const;
  if (i === 2) return [x + from, y + 1 - depth, z, len, depth, h] as const;
  if (i === 1) return [x + 1 - depth, y + from, z, depth, len, h] as const;
  return [x, y + from, z, depth, len, h] as const;
}

/**
 * Die Höhen eines Rands in die gebaute Welt schreiben (`map`, Felder `realm`): je Feld mit dem Ding `deco` seine Höhe im
 * Bild (`heightAt`, in Blöcken über seinem Boden) in `Cell.note` (Zehntel). Erst alle rechnen, dann setzen, so hängt
 * keine Höhe von einer schon gesetzten ab. Liefert die Zahl der Felder
 */
export function wallNotes(
  map: Map<string, Cell>,
  realm: ReadonlySet<string>,
  deco: Deco,
  heightAt: (c: Cell, x: number, y: number) => number,
): number {
  const out: [string, Cell][] = [];
  for (const k of realm) {
    const c = map.get(k);
    if (c?.deco !== deco) continue;
    const [x, y] = k.split(',').map(Number) as [number, number];
    out.push([k, { ...c, note: Math.round(heightAt(c, x, y) * 10) }]);
  }
  for (const [k, c] of out) map.set(k, c);
  return out.length;
}
