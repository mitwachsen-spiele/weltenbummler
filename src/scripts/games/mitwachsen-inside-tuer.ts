// Die Tür eines Geheimorts draußen in ihrer Welt, für jeden Ort gleich (#255 X6b Review) – rein, ohne DOM. Jede Welt
// nennt im eigenen Grundriss nur, wo ihre Tür sitzt (Felder `gate`, Blick hinaus `out`); wo das auf der Karte liegt
// (`doorPairAt`), wie der Bau der Welt sie legt und meldet (`placeDoor`), wann sie wach ist (`doorWach`) und wie das Bild
// die gemeldete Tür wieder liest (`doorOf`), steht einmal hier, nicht in jedem Paket.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Tür und Zone 1 (#255 X6b)“)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { GeheimortId } from '../../data/games/mitwachsen-geheimorte';
import { tuerShown, type InsideId } from '../../data/games/mitwachsen-live';
import type { Dir } from '../../lib/games/front';
import type { Cell } from './mitwachsen-cell';
import { BACK } from './mitwachsen-inside-turn';
import type { InsideDoor, InsideWorld, Kessel } from './mitwachsen-pack-types';
import { doorAwake } from './mitwachsen-stage-door';

/** Ein Geheimort mit Tür draußen in seiner Welt */
export type DoorId = GeheimortId & InsideId;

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

/**
 * Für den Bau einer Welt (#255 X2b Review, aus Hutklappe und Tauchsteg gezogen): ganz zuletzt die Felder der Tür `pair`
 * fest legen (`cell`), Tür und die Felder davor aus den Wohnplätzen `spots` nehmen und die Tür melden, wach über Schlaf
 * (`doorAwake`, Tür-Kette #255 K2). Immer, auch ohne Schalter des Orts (dann bleibt sie verschlossen, Regel des Vaters,
 * #327); nur im Vergleich mit dem Stand vor #327 (`withoutTueren`, Tests) nicht: dann bleibt alles, wie es war
 */
export function placeDoor(
  id: DoorId,
  pair: DoorPair,
  cell: Cell,
  map: Map<string, Cell>,
  spots: readonly Point[],
): Pick<Kessel, 'doors' | 'spots'> {
  if (!tuerShown(id)) return { spots };
  for (const [x, y] of pair.gate) map.set(`${x},${y}`, cell);
  const taken = new Set([...pair.gate, ...pair.porch].map(([x, y]) => `${x},${y}`));
  const door: InsideDoor = {
    door: pair.gate[0]!,
    gate: pair.gate,
    porch: pair.porch,
    open: (packs, age) => doorAwake(packs, id, age),
  };
  return { doors: { [id]: door }, spots: spots.filter(([x, y]) => !taken.has(`${x},${y}`)) };
}

/** Ist die Tür dieses Orts wach (für das Bild; ohne Alter wie mit 3)? */
export const doorWach =
  (id: DoorId) =>
  (packs: Readonly<Record<string, unknown>>, age: 3 | 4 | undefined): boolean =>
    doorAwake(packs, id, age ?? 3);
