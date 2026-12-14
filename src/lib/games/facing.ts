// Blickrichtung in 2D zu einem stufenlosen Kurs (#65, #75) – rein, generisch, läuft im Browser: die Hauptrichtung mit
// Hysterese, so wechselt sie auf schrägen Strecken nicht hin und her. Genutzt vom Bild jeder Fahrt auf dem Bogen (Proben
// des Kurses längs des Bogens) und von Feld für Feld (track.ts); eine eigene Datei, damit die Fahrzeuge nur das laden.

import type { Dir } from './front';

/** Winkel `a` auf −π … π */
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** 2D wechselt die Blickrichtung erst so weit (Bogenmaß) jenseits der Diagonale: kein Hin und Her auf schrägen Strecken */
export const HYST = Math.PI / 9;
/** Proben des Kurses je Feld (`faces`, `faceAt`, `yawAt` in flight.ts) */
export const PER = 4;

const AXES: Record<Dir, number> = { e: 0, s: Math.PI / 2, w: Math.PI, n: -Math.PI / 2 };
/** Hauptrichtung zum Winkel `a` (bei Gleichstand quer: Osten oder Westen) */
export const compass = (a: number): Dir => {
  const [x, y] = [Math.cos(a), Math.sin(a)];
  return Math.abs(x) >= Math.abs(y) ? (x > 0 ? 'e' : 'w') : y > 0 ? 's' : 'n';
};

/** Blickrichtung nach `cur` beim Kurs `a`: die Hauptrichtung, aber erst jenseits von 45° + `hyst` (Hysterese) */
export const faceFrom = (cur: Dir, a: number, hyst = HYST): Dir =>
  Math.abs(wrap(a - AXES[cur])) > Math.PI / 4 + hyst ? compass(a) : cur;

/** Kurs, der die Hauptrichtung `d` zeigt */
export const axisOf = (d: Dir): number => AXES[d];

/**
 * Blickrichtung in 2D zu den Proben des Kurses (`PER` je Feld, `faceAt` liest sie): die Hauptrichtung, aber gewechselt wird
 * erst, wenn der Kurs mehr als 45° + `hyst` von der bisherigen abweicht (Hysterese)
 */
export function faces(c: readonly number[], hyst = HYST): Dir[] {
  const out: Dir[] = [];
  let cur = compass(c[0] ?? Math.PI / 2);
  for (const a of c) out.push((cur = faceFrom(cur, a, hyst)));
  return out;
}

/** Blickrichtung bei Fortschritt `p` aus `faces` */
export const faceAt = (f: readonly Dir[], p: number): Dir =>
  f[Math.max(0, Math.min(f.length - 1, Math.round(p * PER)))] ?? 's';
