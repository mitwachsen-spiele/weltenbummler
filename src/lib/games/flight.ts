// Flugstrecken (Spike der Wolkenwelt, docs/games/wolkenwelt.md, Abschnitt „Spike“) – rein, generisch, läuft im Browser:
// der Feldweg eines Flugs durch Wegpunkte (`flightPath`) und seine Höhe im Bild als Funktion des Fortschritts
// (`flightZ`, `flightTop`), seit #65 dazu das glatte Bild darüber (`smoothAt`, `courses`, `yawAt`, `bankAt`, `faces`).
// Die Regeln sehen nur die Felder (die Figur sitzt logisch auf dem Feld unter dem Drachen), Höhe und glatte Kurve kennt
// nur das Bild. Genutzt von Glitzi, den Trage-Wölkchen und der Glitzerblase. Die Blickrichtung in 2D (`faces`, `faceAt`,
// `wrap`, `PER`) steht in facing.ts, die glatte Fahrt auf Feldwegen in track.ts (beide ohne den Rest dieser Datei).

import { PER, wrap } from './facing';

export { HYST, PER, axisOf, faceAt, faceFrom, faces, wrap } from './facing';

/** Ein Feld (x, y) */
export type Spot = readonly [x: number, y: number];

/**
 * Feldweg durch die Wegpunkte `points`, in ihrer Reihe: Jedes Feld liegt neben dem vorigen (genau ein Schritt in x oder
 * y, wie zu Fuß), jedes Teilstück folgt der geraden Linie so dicht wie möglich (bei Gleichstand zuerst in x). Das erste
 * Feld steht `hover` Mal zusätzlich am Anfang: So lange steigt der Flug senkrecht auf, ohne vom Fleck zu kommen (aus der
 * Grotte wie ein Aufzug). Ohne Wegpunkte leer
 */
export function flightPath(points: readonly Spot[], hover = 0): [number, number][] {
  const [first, ...rest] = points;
  if (!first) return [];
  const out: [number, number][] = Array.from({ length: Math.max(0, hover) + 1 }, () => [first[0], first[1]]);
  let [x0, y0] = first;
  for (const [tx, ty] of rest) {
    const [dx, dy, sx, sy] = [tx - x0, ty - y0, Math.sign(tx - x0), Math.sign(ty - y0)];
    const off = (x: number, y: number) => Math.abs((x - x0) * dy - (y - y0) * dx); // Abstand zur Linie (mal Länge)
    let [x, y] = [x0, y0];
    while (x !== tx || y !== ty) {
      if (x !== tx && (y === ty || off(x + sx, y) <= off(x, y + sy))) x += sx;
      else y += sy;
      out.push([x, y]);
    }
    [x0, y0] = [tx, ty];
  }
  return out;
}

/** So hoch wölbt sich der Bogen in der Mitte des Flugs über die Reisehöhe (in Feldhöhen) */
export const ARC = 1;
/** So viele Feldhöhen fliegt es mindestens über dem höchsten Feld unter der Strecke */
export const CLEAR = 2;

/** Reisehöhe eines Flugs: `CLEAR` über der höchsten Höhe `heights` unter der Strecke (ohne Felder: `CLEAR`) */
export const flightTop = (heights: Iterable<number>): number => Math.max(0, ...heights) + CLEAR;

const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Höhe im Bild bei Fortschritt `pos` (0 … `len`) auf einer Strecke der Länge `len`, immer dieselbe Form: steigen,
 * Bogen, sinken. Vom Boden am Start `from` in den ersten `rise` Feldern sanft hinauf auf die Reisehöhe `top`, dazwischen
 * ein flacher Bogen bis `ARC` darüber, in den letzten `sink` Feldern sanft hinab auf den Boden am Ziel `to`. Sind
 * `rise` und `sink` zusammen länger als die Strecke, teilen sie sie im selben Verhältnis (dann ohne Bogen). Außerhalb
 * von 0 … `len` die Höhe am nächsten Ende; ohne Strecke (`len` 0) `from`
 */
export function flightZ(
  pos: number,
  len: number,
  { from, top, to, rise, sink }: { from: number; top: number; to: number; rise: number; sink: number },
): number {
  if (len <= 0) return from; // keine Strecke: am Boden des Starts
  const p = Math.min(len, Math.max(0, pos));
  const k = rise + sink > len ? len / (rise + sink) : 1;
  const [up, down] = [rise * k, sink * k];
  if (p < up) return from + (top - from) * ease(p / up);
  if (p > len - down) return to + (top - to) * ease((len - p) / down);
  const mid = len - up - down;
  return top + (mid > 0 ? ARC * Math.sin((Math.PI * (p - up)) / mid) : 0);
}

// Glattes Bild eines Flugs (#65): Die Regeln fahren Feld für Feld (`flightPath`, je Schritt 90°), das Bild folgt einer
// weichen Kurve durch dieselben Felder, über denselben Fortschritt. Nur das Bild wird glatt; Felder, Tempo und Dauer
// bleiben.

/**
 * So weit (Felder längs der Strecke) mittelt das Bild je Seite, in zwei Stufen: erst über zwei Felder (das glättet jede
 * Treppe 1:1 ganz), dann noch einmal über `REACH` Felder (Ecken und flache Treppen)
 */
export const REACH = 1.5;
/** So weit neigt sich ein Flieger höchstens in die Kurve (Bogenmaß, nur 3D), so stark je Drehung pro Feld */
export const BANK = 0.35;
const LEAN = 0.6;
/** Proben der zweiten Stufe des Mittels */
const TAPS = 8;

type XY = readonly [number, number];

/**
 * Punkt bei Fortschritt `s` auf dem Feldweg, linear zwischen den Feldern; jenseits der Enden am Ende gespiegelt
 * fortgesetzt (Punktspiegelung): So bleibt ein symmetrisches Mittel an Start und Ziel genau auf dem Feld
 */
function lerp(path: readonly Spot[], s: number): XY {
  const len = path.length - 1;
  if (s < 0) {
    const [p, q] = [path[0]!, lerp(path, Math.min(len, -s))];
    return [2 * p[0] - q[0], 2 * p[1] - q[1]];
  }
  if (s > len) {
    const [p, q] = [path[len]!, lerp(path, Math.max(0, 2 * len - s))];
    return [2 * p[0] - q[0], 2 * p[1] - q[1]];
  }
  const i = Math.min(Math.floor(s), len - 1);
  const [a, b] = [path[i]!, path[i + 1]!];
  const f = s - i;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/** Mittel des Feldwegs über den Fortschritt `a` … `b`, genau (je ganzes Feld linear, zählt seine Mitte) */
function mean(path: readonly Spot[], a: number, b: number): XY {
  let [sx, sy] = [0, 0];
  for (let i = Math.floor(a); i < b; i++) {
    const [u, v] = [Math.max(a, i), Math.min(b, i + 1)];
    if (v <= u) continue;
    const [x, y] = lerp(path, (u + v) / 2);
    sx += x * (v - u);
    sy += y * (v - u);
  }
  return [sx / (b - a), sy / (b - a)];
}

/**
 * Glatte Bildposition bei Fortschritt `p` (0 … Länge, außerhalb am nächsten Ende): das Mittel des Feldwegs über zwei
 * Felder, davon noch einmal das Mittel bis `reach` Felder vor und zurück. Start und Ziel liegen genau auf ihren Feldern.
 * Ohne Weg [0, 0]
 */
export function smoothAt(path: readonly Spot[], p: number, reach = REACH): XY {
  const len = path.length - 1;
  if (len < 0) return [0, 0];
  if (len === 0) return path[0]!;
  if (p <= 0) return path[0]!;
  if (p >= len) return path[len]!;
  let [x, y] = [0, 0];
  for (let k = 0; k < TAPS; k++) {
    const c = p + reach * (((k + 0.5) / TAPS) * 2 - 1);
    const [mx, my] = mean(path, c - 1, c + 1);
    x += mx / TAPS;
    y += my / TAPS;
  }
  return [x, y];
}

/**
 * Kurs bei Fortschritt `p`: Winkel der glatten Bewegung (`Math.atan2(dy, dx)`, Felder: x nach Osten, y nach Süden). Wo
 * sie still steht (senkrechter Aufstieg), der Kurs der nächsten Bewegung voraus, sonst der letzten; ohne Bewegung Süden
 */
export function courseAt(path: readonly Spot[], p: number, reach = REACH): number {
  const len = path.length - 1;
  const d = 0.05;
  const dir = (a: number, b: number) => {
    const [[x0, y0], [x1, y1]] = [smoothAt(path, a, reach), smoothAt(path, b, reach)];
    return Math.hypot(x1 - x0, y1 - y0) > 1e-6 ? Math.atan2(y1 - y0, x1 - x0) : undefined;
  };
  const q = Math.max(0, Math.min(len, p));
  const here = dir(Math.max(0, q - d), Math.min(len, q + d));
  if (here !== undefined) return here;
  for (let s = q; s < len; s += 0.5) {
    const a = dir(s, Math.min(len, s + 0.5));
    if (a !== undefined) return a;
  }
  for (let s = q; s > 0; s -= 0.5) {
    const a = dir(Math.max(0, s - 0.5), s);
    if (a !== undefined) return a;
  }
  return Math.PI / 2;
}

/** So schnell dreht der Kurs höchstens (Bogenmaß je Feld): Kehrt die Strecke um, wendet er in drei Feldern */
export const SWING = Math.PI / 3;

/**
 * Kurs längs des Wegs, `PER` Proben je Feld (`yawAt` liest sie): der Kurs der glatten Bewegung (`courseAt`), sanft
 * nachgeführt, höchstens `SWING` je Feld (so wendet er auch dort, wo die Strecke umkehrt, statt umzuspringen)
 */
export function courses(path: readonly Spot[], reach = REACH): number[] {
  const len = Math.max(0, path.length - 1);
  const out: number[] = [];
  let cur = courseAt(path, 0, reach);
  for (let k = 0; k <= len * PER; k++) {
    const d = wrap(courseAt(path, k / PER, reach) - cur);
    cur = wrap(cur + Math.max(-SWING / PER, Math.min(SWING / PER, d)));
    out.push(cur);
  }
  return out;
}

/** Kurs bei Fortschritt `p` aus `courses`, zwischen den Proben stufenlos; ohne Proben Süden */
export function yawAt(c: readonly number[], p: number): number {
  const s = Math.max(0, Math.min(c.length - 1, p * PER));
  const i = Math.floor(s);
  const [a, b] = [c[i], c[Math.min(i + 1, c.length - 1)]];
  if (a === undefined || b === undefined) return Math.PI / 2;
  return wrap(a + wrap(b - a) * (s - i));
}

/** Neigung in die Kurve bei Fortschritt `p` (Bogenmaß, positiv in eine Rechtskurve), höchstens `BANK` */
export function bankAt(c: readonly number[], p: number): number {
  const len = Math.max(0, (c.length - 1) / PER);
  const [a, b] = [Math.max(0, p - 0.5), Math.min(len, p + 0.5)];
  if (b - a <= 0) return 0;
  const turn = wrap(yawAt(c, b) - yawAt(c, a)) / (b - a);
  return Math.max(-BANK, Math.min(BANK, turn * LEAN));
}
