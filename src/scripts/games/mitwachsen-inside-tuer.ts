// Die Tür eines Geheimorts draußen in ihrer Welt, für jeden Ort gleich (#255 X6b Review) – rein, ohne DOM. Jede Welt
// nennt im eigenen Grundriss nur, wo ihre Tür sitzt (Felder `gate`, Blick hinaus `out`); wo das auf der Karte liegt
// (`doorPairAt`) und wie das Bild die gemeldete Tür wieder liest (`doorOf`), steht einmal hier, nicht in jedem Paket.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Tür und Zone 1 (#255 X6b)“)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { Dir } from '../../lib/games/front';
import { BACK } from './mitwachsen-inside-turn';
import type { InsideWorld } from './mitwachsen-pack-types';

/** Eine Tür auf der Karte: Felder (`gate`, quer von links nach rechts, von davor aus gesehen), davor (`porch`), Blick hinein */
export type DoorPair = { readonly gate: readonly Point[]; readonly porch: readonly Point[]; readonly inward: Dir };

/** Richtung eines Schritts auf der Karte (nur Achsen) */
const axisDir = (dx: number, dy: number): Dir => (dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n');

/**
 * Wo eine Tür auf der Karte liegt: ihre Felder `gate` im Grundriss der Welt, der Blick hinaus `out` (im Grundriss) und
 * die Abbildung des Grundrisses auf die Karte `at` (wie der Bau der Welt sie liefert). Felder von davor aus gesehen von
 * links nach rechts, davor je ein Feld, Blick hinein
 */
export function doorPairAt(
  gate: readonly (readonly [number, number])[],
  out: readonly [number, number],
  at: (u: number, v: number) => Point,
): DoorPair {
  const [ou, ov] = out;
  const pairs = gate.map(([u, v]) => ({ gate: at(u, v), porch: at(u + ou, v + ov) }));
  const [g, p] = [pairs[0]!.gate, pairs[0]!.porch];
  const inward = axisDir(g[0] - p[0], g[1] - p[1]);
  const [fx, fy] = [Math.sign(g[0] - p[0]), Math.sign(g[1] - p[1])];
  const right = ([x, y]: Point) => -fy * x + fx * y; // rechts vom Blick hinein (Norden: Osten)
  pairs.sort((a, b) => right(a.gate) - right(b.gate));
  return { gate: pairs.map((q) => q.gate), porch: pairs.map((q) => q.porch), inward };
}

/**
 * Die Tür eines Orts, wie die Welt sie gemeldet hat: gebaut (`World.insides`, Blick hinein gegen `outward`), sonst die
 * verschlossene Tür, die die Welt seit #327 auch ohne Schalter des Orts meldet (`World.doors`, Blick hinein von davor zur
 * Tür); ohne Tür (Welt nicht gebaut) undefined. Eine Quelle für Bau, Regeln und Bild, kein zweites Rechnen
 */
export function doorOf(world: Pick<InsideWorld, 'insides' | 'doors'>, place: RegionId): DoorPair | undefined {
  const way = world.insides?.get(place);
  if (way) return { gate: way.gate, porch: way.porch, inward: BACK[way.outward] };
  const door = world.doors?.get(place);
  const [g, p] = [door?.gate[0], door?.porch[0]];
  return door && g && p ? { gate: door.gate, porch: door.porch, inward: axisDir(g[0] - p[0], g[1] - p[1]) } : undefined;
}
