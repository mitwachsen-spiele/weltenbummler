// Runde Ecken auf einer Treppe (#197 H2, Gleis der Höhlenbahn) – rein, generisch, läuft im Browser: Eine rechtwinklige
// Treppe aus Feldern (je eins neben dem vorigen, vier Richtungen) wird eine Linie aus Geraden und Kreisbögen. Wegpunkte
// sind die Ecken der Treppe und die Enden der festen Stücke, auf denen die Linie genau auf den Feldern bleibt. Jede Ecke
// so weit wie möglich, wo die Linie nicht passt (`Faults` im Bogen-Modul), Schritt für Schritt enger, nie unter dem
// letzten Schritt. Anders als `bendLine` glättet es nicht über viele Felder: Ein Bogen ist ein Viertelkreis, die Geraden
// dazwischen bleiben gerade.
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“)

import { cellsAlong, roundPath } from './curve';
import type { Faults, Laid, Square } from './bend';

/** So weit (Halbmesser, Felder) rundet `cornerLine` jede Ecke zuerst, und in diesen Schritten enger, wo es klemmt */
export const CORNER_RADII = [6, 5, 4, 3.5, 3, 2.5, 2.25] as const;

/** Richtung von Feld `i` zu Feld `i + 1` der Treppe */
const dirAt = (g: readonly Square[], i: number) => [g[i + 1]![0] - g[i]![0], g[i + 1]![1] - g[i]![1]] as const;
/** Biegt die Treppe auf Feld `i` ab? */
const turnsAt = (g: readonly Square[], i: number) => {
  const [a, b] = [dirAt(g, i - 1), dirAt(g, i)];
  return a[0] !== b[0] || a[1] !== b[1];
};

/**
 * Wegpunkte der Linie (Index in `g`): Anfang, jede Ecke, jedes Ende eines festen Stücks (`fixed`), Ende. Dazu die Ecken
 * allein
 */
export function cornerMarks(
  g: readonly Square[],
  fixed: (i: number) => boolean,
): { marks: number[]; corners: number[] } {
  const marks = [0];
  const corners: number[] = [];
  for (let i = 1; i < g.length - 1; i++) {
    const corner = turnsAt(g, i);
    if (corner) corners.push(i);
    if (corner || (fixed(i) && (!fixed(i - 1) || !fixed(i + 1)))) marks.push(i);
  }
  marks.push(g.length - 1);
  return { marks, corners };
}

/**
 * Der erste Schritt aus `CORNER_RADII` für die Ecke `i`, der zwischen ihre Nachbarn passt (bis zur nächsten Ecke die
 * halbe Gerade, bis zu einem anderen Wegpunkt die ganze): Weiter rundet `roundPath` ohnehin nicht, so spart die Suche
 * Durchgänge, die dieselbe Linie noch einmal prüfen
 */
function firstStep(marks: readonly number[], corners: readonly number[], i: number, cap = Infinity): number {
  const k = marks.indexOf(i);
  const room = (j: number) => Math.abs(j - i) / (corners.includes(j) ? 2 : 1);
  const fits = Math.min(room(marks[k - 1]!), room(marks[k + 1]!), cap);
  const s = CORNER_RADII.findIndex((r) => r <= fits + 1e-9);
  return s < 0 ? CORNER_RADII.length - 1 : s;
}

/** Die Ecke aus `corners`, die der Stelle `i` am nächsten liegt und noch enger werden kann (`step` unter dem letzten) */
function nearestLoose(corners: readonly number[], step: ReadonlyMap<number, number>, i: number): number | undefined {
  let best: number | undefined;
  for (const c of corners)
    if (step.get(c)! < CORNER_RADII.length - 1 && (best === undefined || Math.abs(c - i) < Math.abs(best - i)))
      best = c;
  return best;
}

/**
 * Linie aus der Treppe `g` mit Kreisbögen in den Ecken: Wegpunkte aus `cornerMarks`, auf festen Stücken (`fixed`) bleibt
 * sie genau auf den Feldern (`roundPath` lässt eine Gerade durch einen Wegpunkt ohne Knick gerade). Jede Ecke zuerst mit
 * `CORNER_RADII[0]` (dazu höchstens die halbe Gerade zur nächsten Ecke, `roundPath` teilt); je Stelle, die `faults`
 * meldet (`pts` ist die Treppe selbst, Index wie in `g`), wird die nächste Ecke einen Schritt enger. `cap(i)`: so weit
 * höchstens an der Ecke `i` (Felder; etwa bis zur nächsten Stufe, damit der Bogen eben bleibt), nie aber enger als der
 * letzte Schritt. Undefined, wenn eine Ecke auf einem festen Feld liegt (dort gibt es keinen runden Bogen; die Suche
 * versucht dann die nächste Trasse), wenn die Linie mit den engsten Schritten nicht passt oder nicht auf dem ersten und
 * letzten Feld der Treppe beginnt und endet
 */
export function cornerLine(
  g: readonly Square[],
  faults: Faults,
  fixed: (i: number) => boolean,
  cap?: (i: number) => number,
): Laid | undefined {
  if (g.length < 2) return undefined;
  const { marks, corners } = cornerMarks(g, fixed);
  // keine Ecke auf einem festen Feld: Sie bliebe ein Knick, die Linie wäre nicht rund (#197 H2, Durchsicht)
  if (corners.some(fixed)) return undefined;
  const step = new Map(corners.map((i) => [i, firstStep(marks, corners, i, cap?.(i))]));
  const radiusAt = (i: number) => {
    const k = step.get(i);
    return k === undefined ? 0 : CORNER_RADII[k]!;
  };
  const same = (a: Square, b: Square) => a[0] === b[0] && a[1] === b[1];
  for (;;) {
    const curve = roundPath(
      marks.map((i) => g[i]!),
      marks.map(radiusAt),
    );
    const { path, arcs } = cellsAlong(curve);
    const bad = faults(g, curve, path);
    if (!bad.length) return same(path[0]!, g[0]!) && same(path.at(-1)!, g.at(-1)!) ? { curve, path, arcs } : undefined;
    // je Ecke höchstens einen Schritt, auch wenn mehrere Stellen an ihr klemmen
    const tighten = new Set([...new Set(bad)].map((i) => nearestLoose(corners, step, i)));
    tighten.delete(undefined);
    if (!tighten.size) return undefined;
    for (const c of tighten) step.set(c!, step.get(c!)! + 1);
  }
}
