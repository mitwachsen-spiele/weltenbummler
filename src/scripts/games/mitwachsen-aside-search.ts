// Gedächtnis der Suche einer Welt neben ihrem Gang (`asideOf` in mitwachsen-behind.ts) – rein: Was für jede Lage der
// Suche gleich ist, rechnet sie einmal statt je Lage (#235 W1 Review: Die Wasserwelt suchte in den Seeds 209, 745 und
// 851 rund 48 000 Lagen und brauchte dafür bis 12 s). Die Antworten bleiben dieselben, nur schneller: der Rand einer
// Hülle (`rimOf`, `rimClear`), der freie Platz als Tabelle (`gridOf`) und was für den Steg ohne die Hülle gilt (`clearOf`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, „Lage, wenn sonst keine passt“)

import type { Point } from '../../data/games/mitwachsen';
import type { Beyond, Gang } from './mitwachsen-pack-types';

/**
 * Rand der Hülle A × B als Versätze [u, t] um ihre Mitte, dieselben Felder wie in `hullClear`, die vier Scheitel zuerst
 * (meist liegt schon einer im Weg); je Größe einmal gerechnet
 */
const rims = new Map<string, readonly Point[]>();
export function rimOf(A: number, B: number): readonly Point[] {
  let rim = rims.get(`${A},${B}`);
  if (!rim) {
    const out: Point[] = [
      [-A, 0],
      [A, 0],
      [0, -B],
      [0, B],
    ];
    for (let u = -A; u <= A; u++) {
      const h = Math.ceil(B * Math.sqrt(1 - (u / A) ** 2));
      out.push([u, -h], [u, h]);
    }
    for (let v = -B; v <= B; v++) {
      const h = Math.ceil(A * Math.sqrt(1 - (v / B) ** 2));
      out.push([-h, v], [h, v]);
    }
    rims.set(`${A},${B}`, (rim = out));
  }
  return rim;
}

/** Liegt der Rand `rim` um (side, c) ganz in `inside` (Raster des Gangs)? Wie `hullClear`, nur schneller (`gridOf`) */
export function rimClear(
  rim: readonly Point[],
  side: number,
  c: number,
  inside: (u: number, t: number) => boolean,
): boolean {
  for (const [u, t] of rim) if (!inside(side + u, c + t)) return false;
  return true;
}

/** So weit (Felder) um das Ende des Gangs merkt sich `gridOf` die Antworten in einer Tabelle, weiter draußen fragt es */
const GRID = 640;
/**
 * `near` im Raster des Gangs (u, t), Antworten in einer Tabelle: Die Lagen einer Suche fragen den Rand ihrer Hülle
 * zigtausendmal (#235 W1 Review: Wasserwelt in Seed 745 rund 48 000 Lagen); aus einer Tabelle statt über `gang.at` und
 * eine Map geht das mehrfach schneller, die Antwort ist dieselbe
 */
export function gridOf(gang: Gang, near: Beyond): (u: number, t: number) => boolean {
  const cells = new Int8Array((2 * GRID + 1) * (2 * GRID + 1)); // 0 noch nicht gefragt, 1 drin, 2 draußen
  return (u, t) => {
    const [i, j] = [u + GRID, t - gang.end + GRID];
    if (i < 0 || j < 0 || i > 2 * GRID || j > 2 * GRID) return near(...gang.at(u, t));
    const k = j * (2 * GRID + 1) + i;
    if (cells[k] === 0) cells[k] = near(...gang.at(u, t)) ? 1 : 2;
    return cells[k] === 1;
  };
}

/**
 * Was für den Steg (`turnOf`) gilt, ohne die Hülle der Welt: `ok` das Feld (u, t) im Raster des Gangs liegt in `free`
 * oder neben dem Ende des Gangs, wo der Felsring die Wand ist; `around` dazu jedes Feld ringsum (auch schräg). Das hängt
 * nicht von der Lage ab und wird je Suche einmal gerechnet (`clearOf`): Sonst rechnete jede Lage es neu, und eine Welt,
 * die lange keine findet, brauchte dafür Sekunden (#235 W1 Review: die Wasserwelt in Seed 745 11 s, so unter 1 s)
 */
export type Clear = {
  ok(u: number, t: number): boolean;
  around(u: number, t: number): boolean;
  /** Erste Reihe hinter dem Ende des Gangs, deren Boden (so breit wie der Gang) samt Wulst nicht passt, höchstens `to` + 1 */
  straight(to: number): number;
  /** Passt in den Reihen `from` bis `to` der Boden quer um `side` (so breit wie der Gang) samt Wulst irgendwo nicht? */
  stops(side: number, from: number, to: number): boolean;
};

export function clearOf(gang: Gang, free: Beyond, ring: Beyond): Clear {
  const h = gang.half + gang.wall;
  const oks = new Map<number, boolean>();
  const arounds = new Map<number, boolean>();
  const ok = (u: number, t: number) => {
    const k = (u + 32768) * 65536 + (t + 32768);
    let v = oks.get(k);
    if (v === undefined)
      oks.set(k, (v = free(...gang.at(u, t)) || (t <= gang.end && (Math.abs(u) <= h || !ring(...gang.at(u, t))))));
    return v;
  };
  const around = (u: number, t: number) => {
    const k = (u + 32768) * 65536 + (t + 32768);
    let v = arounds.get(k);
    if (v === undefined) arounds.set(k, (v = [-1, 0, 1].every((du) => [-1, 0, 1].every((dt) => ok(u + du, t + dt)))));
    return v;
  };
  // Reihen hinter dem Ende des Gangs, die alle passen, bis vor `open` (`shut`: dort passt eine nicht)
  let [open, shut] = [gang.end + 1, false];
  const straight = (to: number) => {
    while (!shut && open <= to)
      if ([...Array(2 * gang.half + 1).keys()].every((i) => around(i - gang.half, open))) open++;
      else shut = true;
    return Math.min(open, to + 1);
  };
  // je Spalte quer um `side`: wie viele Reihen hinter dem Ende des Gangs bis zu jeder Reihe nicht passen (`fails[i]`:
  // in den Reihen end + 1 bis end + i), so weit gerechnet, wie gefragt
  const fails = new Map<number, number[]>();
  const stops = (side: number, from: number, to: number) => {
    const [a, b] = [Math.max(from, gang.end + 1) - gang.end - 1, to - gang.end];
    if (a >= b) return false;
    let f = fails.get(side);
    if (!f) fails.set(side, (f = [0]));
    while (f.length <= b) {
      const t = gang.end + f.length;
      const row = [...Array(2 * gang.half + 1).keys()].every((i) => around(side + i - gang.half, t));
      f.push(f[f.length - 1]! + (row ? 0 : 1));
    }
    return f[b]! - f[a]! > 0;
  };
  return { ok, around, straight, stops };
}
