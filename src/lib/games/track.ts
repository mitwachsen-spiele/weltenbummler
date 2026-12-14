// Feld für Feld im Bild (#75, seit #175 Aufgabe D7 nur noch das) – rein, generisch, läuft im Browser: Lage bei einem
// Fortschritt auf einem Feldweg, linear von Feld zu Feld, Blickrichtung je Feldschritt, ohne stufenlosen Kurs. Genutzt
// bei reduzierter Bewegung (Glutballon) und als Ersatz, falls eine Strecke keinen Bogen hätte (das gibt es nicht: Jede
// Fahrt fährt auf dem gemeinsamen Bogen-Modul bend.ts, der Guard mitwachsen-bogen-guard.test.ts prüft das; der Ersatz
// bleibt, damit das Bild nie leer bleibt). Das frühere glatte Mittel über den Feldweg (`RAIL`, `SOFT`, Kurs aus der
// Sehne) ist mit #175 entfallen: Zug, Grubenbahn, Schlitten, Schneeraupe, Rodelreifen und Rutschen fahren auf dem Bogen.

import { compass } from './facing';
import type { Dir } from './front';

type XY = [number, number];

/** Ein Feld (x, y) */
type Spot = readonly [x: number, y: number];

/**
 * Wie ein Weg gelesen wird: `loop` eine Schleife (das letzte Feld ist wieder das erste, ringsum fortgesetzt), sonst
 * jenseits der Enden punktgespiegelt (über das Ende hinaus geht es geradeaus weiter); `back` rückwärts (die Heimfahrt
 * einer Pendelstrecke)
 */
export type TrackOpts = { loop?: boolean; back?: boolean };

/** Lage und Blickrichtung im Bild */
export type Roll = { x: number; y: number; dir: Dir };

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

/**
 * Bild bei Fortschritt `p` auf dem Feldweg `path` (Felder, je eins neben dem vorigen): linear von Feld zu Feld, Blick
 * je Feldschritt (`TrackOpts`). Ohne Weg [0, 0] nach Süden; ein Feld allein: dort, nach Süden
 */
export function rollAt(path: readonly Spot[], p: number, o: TrackOpts = {}): Roll {
  if (path.length < 2) {
    const [x, y] = path[0] ?? [0, 0];
    return { x, y, dir: 's' };
  }
  const [[x, y], [ax, ay], [bx, by]] = [p, Math.floor(p), Math.floor(p) + 1].map((s) => pointAt(path, s, o)) as [
    XY,
    XY,
    XY,
  ];
  return { x, y, dir: compass(Math.atan2(by - ay, bx - ax)) };
}
