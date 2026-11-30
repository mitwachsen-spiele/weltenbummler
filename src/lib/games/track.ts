// Glatte Fahrt auf Feldwegen (#75) – rein, generisch, läuft im Browser: Zug, Grubenbähnchen, Schlitten, Schneeraupe,
// Rodelreifen und Rutsche fahren in den Regeln Feld für Feld (je Schritt 90°), das Bild folgt einer weichen Kurve durch
// dieselben Felder über denselben Fortschritt (wie das glatte Fliegen, #65, `smoothAt` in flight.ts, aber in einer Stufe
// und ohne Proben: je Bild nur ein paar Felder). Lage: das Mittel des Feldwegs über `width` Felder um den Fortschritt;
// Kurs: die Richtung der Sehne über dieselbe Breite (genau die Richtung dieser Kurve, so rutscht nichts seitlich);
// Blickrichtung in 2D: die Hauptrichtung des Kurses mit Hysterese (`faces` aus flight.ts, je Weg einmal gerechnet: auf
// schrägen Treppen ohne Hin und Her).
// Mit `RAIL` (Schienen) läuft die Kurve im Eckfeld einen Viertelbogen wie das gezeichnete Gleis; mit `SOFT` (Schnee,
// Eis, Wolke) wird eine Treppe 1:1 zur Geraden. Felder, Tempo und Dauer bleiben; die Schienen bleiben Raster.

import { PER, faceAt, faces, type Spot } from './flight';
import type { Dir } from './front';

type XY = [number, number];

/** Hauptrichtung des Schritts (dx, dy), bei Gleichstand quer (wie `dirTo` im Spiel) */
const toward = (dx: number, dy: number): Dir =>
  Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n';

/** Breite des Mittels auf Schienen (Zug, Grubenbähnchen): im Eckfeld ein Viertelbogen, nah am gezeichneten Gleis */
export const RAIL = 1;
/** Breite des Mittels ohne Schienen (Schlitten, Raupe, Rodelreifen, Rutsche): Treppen 1:1 werden gerade */
export const SOFT = 2;

/**
 * Wie ein Weg gelesen wird: `loop` eine Schleife (das letzte Feld ist wieder das erste, ringsum fortgesetzt), sonst
 * jenseits der Enden punktgespiegelt (so liegt das Bild an Start und Ziel genau auf dem Feld); `back` rückwärts (die
 * Heimfahrt einer Pendelstrecke); `width` Breite des Mittels; `reduced` reduzierte Bewegung: wie bisher linear von Feld
 * zu Feld, Blickrichtung je Feldschritt, ohne Kurs
 */
export type TrackOpts = { loop?: boolean; back?: boolean; width?: number; reduced?: boolean };

/** Lage und Ausrichtung im Bild: `yaw` stufenloser Kurs (`Math.atan2(dy, dx)` in Feldern, fehlt bei reduzierter Bewegung) */
export type Roll = { x: number; y: number; dir: Dir; yaw?: number };

/** Punkt bei Fortschritt `s` auf dem Weg, linear zwischen den Feldern (Schleife ringsum, sonst gespiegelt) */
function pointAt(path: readonly Spot[], s: number, o: TrackOpts): XY {
  const len = path.length - 1;
  const cell = (i: number) => path[o.back ? len - i : i]!;
  if (o.loop) s = ((s % len) + len) % len;
  else if (s < 0 || s > len) {
    const [end, q] =
      s < 0 ? [cell(0), pointAt(path, Math.min(len, -s), o)] : [cell(len), pointAt(path, Math.max(0, 2 * len - s), o)];
    return [2 * end[0] - q[0], 2 * end[1] - q[1]];
  }
  const i = Math.min(Math.floor(s), len - 1);
  const [a, b, f] = [cell(i), cell(i + 1), s - i];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

/** Mittel des Wegs über den Fortschritt `a` … `b`, genau (je Stück zwischen zwei Feldern linear, zählt seine Mitte) */
function mean(path: readonly Spot[], a: number, b: number, o: TrackOpts): XY {
  let [sx, sy] = [0, 0];
  for (let i = Math.floor(a); i < b; i++) {
    const [u, v] = [Math.max(a, i), Math.min(b, i + 1)];
    const [x, y] = pointAt(path, (u + v) / 2, o);
    sx += x * (v - u);
    sy += y * (v - u);
  }
  return [sx / (b - a), sy / (b - a)];
}

/** Richtung von `p - d` nach `p + d`; undefined, wo der Weg dort still steht */
function chord(path: readonly Spot[], p: number, d: number, o: TrackOpts): XY | undefined {
  const [[x0, y0], [x1, y1]] = [pointAt(path, p - d, o), pointAt(path, p + d, o)];
  return Math.hypot(x1 - x0, y1 - y0) > 1e-9 ? [x1 - x0, y1 - y0] : undefined;
}

/** Kurs bei Fortschritt `p`: Richtung der Sehne über die Breite des Mittels; wo der Weg still steht, die des Feldschritts */
function courseOf(path: readonly Spot[], p: number, o: TrackOpts): number {
  const turn = chord(path, p, (o.width ?? RAIL) / 2, o);
  if (turn) return Math.atan2(turn[1], turn[0]);
  const [[ax, ay], [bx, by]] = [pointAt(path, Math.floor(p), o), pointAt(path, Math.floor(p) + 1, o)];
  return Math.atan2(by - ay, bx - ax);
}

const faced = new WeakMap<readonly Spot[], Map<string, Dir[]>>();
/** Blickrichtungen in 2D längs des Wegs (`faceAt` liest sie), je Weg und Lesart einmal gerechnet */
function facesOf(path: readonly Spot[], o: TrackOpts): Dir[] {
  let byOpts = faced.get(path);
  if (!byOpts) faced.set(path, (byOpts = new Map<string, Dir[]>()));
  const k = `${+!!o.loop}${+!!o.back}${o.width ?? RAIL}`;
  let f = byOpts.get(k);
  if (!f) {
    const n = (path.length - 1) * PER;
    byOpts.set(k, (f = faces(Array.from({ length: n + 1 }, (_, i) => courseOf(path, i / PER, o)))));
  }
  return f;
}

/**
 * Bild bei Fortschritt `p` auf dem Feldweg `path` (Felder, je eins neben dem vorigen): glatte Lage, Blickrichtung in 2D
 * und stufenloser Kurs für 3D (`TrackOpts`). Ohne Weg [0, 0] nach Süden; ein Feld allein: dort, nach Süden
 */
export function rollAt(path: readonly Spot[], p: number, o: TrackOpts = {}): Roll {
  const len = path.length - 1;
  if (len < 1) {
    const [x, y] = path[0] ?? [0, 0];
    return { x, y, dir: 's' };
  }
  if (o.reduced) {
    const [[x, y], [ax, ay], [bx, by]] = [p, Math.floor(p), Math.floor(p) + 1].map((s) => pointAt(path, s, o)) as [
      XY,
      XY,
      XY,
    ];
    return { x, y, dir: toward(bx - ax, by - ay) };
  }
  const h = (o.width ?? RAIL) / 2;
  const [x, y] = mean(path, p - h, p + h, o);
  const q = o.loop ? ((p % len) + len) % len : p;
  return { x, y, dir: faceAt(facesOf(path, o), q), yaw: courseOf(path, p, o) };
}
