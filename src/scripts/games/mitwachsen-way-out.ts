// Der Weg aus einer Welt hinter einem Tor hinaus auf die Lichtung – rein, ohne DOM, für jedes Tor gleich: Wegpunkte für
// alles, was von einem Bett aus fliegt. Glitzi fliegt so aus Gletschertal und Grotte (worlds/wolken/mitwachsen-flight.ts),
// der Glutballon des Ereignisses von jedem Bett zum Vorfeld des Lavators (#96 Aufgabe 14, worlds/lava/
// mitwachsen-ballon-tor.ts). Bis Aufgabe 14 lag das im Paket der Wolkenwelt; die Pakete importieren einander nicht,
// darum liegt es hier und wird wie die Bucht (mitwachsen-bay.ts) nur von Paketen importiert, nie vom Kern.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wolkenwelt“, Glitzi fliegt, und „Die Lava-Welt“, Pünktchen)

import { gateOfRegion, type Point, type RegionId } from '../../data/games/mitwachsen';
import { BESIDE, plateRow } from './mitwachsen-bay';
import { standHeight, type GatePlace, type World } from './mitwachsen-world';

export const add = (p: Point, d: Point, k: number): Point => [p[0] + d[0] * k, p[1] + d[1] * k];
/** quer zum Tor (wie `plateRow`: u wächst nach [−out.y, out.x]) */
export const perp = (g: Pick<GatePlace, 'out'>): Point => [-g.out[1], g.out[0]];
/** Feld des Tors `g` bei Reihe `t` (0: Tür, positiv in den Gang, negativ zur Lichtung) und quer `u` */
export const gateAt = (g: Pick<GatePlace, 'mid' | 'out'>, t: number, u: number): Point =>
  add(add(g.mid, g.out, t), perp(g), u);
const stands = (world: World, [x, y]: Point) => standHeight(world, [], x, y) !== null && !world.cell(x, y).plate;

/** Seite neben der Torplatte, auf der man vorbeifliegt (`BESIDE`, sonst die andere); null, wenn keine begehbar ist */
export function sideOf(world: World, g: GatePlace): number | null {
  return [BESIDE, -BESIDE].find((u) => stands(world, plateRow(g, u))) ?? null;
}

/** So viele Reihen vor der Torplatte (zur Lichtung hin) endet der Weg hinaus */
export const OUT = 3;

/**
 * Wegpunkte vom Bett der Gegend `bett` hinaus auf die Lichtung (ohne den Start am Bett): Liegt die Gegend hinter einem
 * Tor, aus dem Gletschertal und der Wolkenwelt erst zur Mündung ihres Gangs, aus der Grotte gleich zur Tür (ihr Gang
 * kann lang sein und biegen), dann durch die Tür neben der Platte ihres Tors vorbei (`sideOf`, sonst `BESIDE`) und
 * `OUT` Reihen vor die Platte. Auf der Lichtung leer. Ohne das Tor dieser Gegend in der Welt: null
 */
export function wayOut(world: World, bett: RegionId): Point[] | null {
  const gate = gateOfRegion(bett); // aus der Pyramide (#234 P3) wie aus der Wüste
  if (!gate) return [];
  const g = world.gates.get(gate);
  if (!g) return null;
  const side = sideOf(world, g) ?? BESIDE;
  const mouth = bett === 'eis' ? [gateAt(g, g.deep, 0)] : bett === 'wolken' ? [gateAt(g, g.deep, side)] : [];
  return [...mouth, gateAt(g, 0, side), plateRow(g, side), add(plateRow(g, side), g.out, -OUT)];
}
