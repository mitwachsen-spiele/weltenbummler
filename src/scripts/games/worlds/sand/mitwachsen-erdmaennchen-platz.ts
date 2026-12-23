// Wo das Ritual am Sandsteinbogen spielt (#217 Aufgabe 10; Bild in mitwachsen-erdmaennchen-look.ts) – rein, ohne DOM:
// die trockene Mulde im linken Pfeiler, das Kamel schräg vorn links neben ihr (nicht davor, so bleibt ihr goldener Rand
// zu sehen), der Halt des Seglers zwei Reihen vor der Torplatte und die drei Sandlöcher der Erdmännchen, jedes auf
// einem freien Feld nahe dem Weg vom Halt zum Kamel (nie auf einem Ding, der Torplatte oder der Strecke).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Öffnung)

import type { Point } from '../../../../data/games/mitwachsen';
import type { RideRoute } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';
import { GATE } from './mitwachsen-erdmaennchen';
import { gateAt } from './mitwachsen-segler';
import { holdOf } from './mitwachsen-segler-tor';

/** Lage der trockenen Mulde vor dem linken Pfeiler (Reihe, quer; 0 ist die Tür, negativ zur Lichtung) */
const MULDE: Point = [-0.35, -3.3];
/**
 * Hier steht das Kamel und schaut in die Mulde: schräg vorn links neben ihr, nicht davor (zwischen Kamera und Mulde
 * verdeckte es den goldenen Rand, die Kamera schaut von der Lichtung aufs Tor)
 */
const CAMEL: Point = [-1.6, -4.6];
/** Die Sandlöcher liegen auf dem Weg vom Segler zum Kamel, so weit (Anteil); jedes auf dem nächsten freien Feld */
const HOLES = [0.35, 0.55, 0.75] as const;
/** So weit (Felder, Schachbrett) sucht ein Sandloch um seinen Punkt auf dem Weg ein freies Feld */
const HOLE_REACH = 2;
const lerp = (a: Point, b: Point, q: number): Point => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];

/** Wo der Segler auf der Fahrt der Öffnung `r` vor dem Sandtor hält (Feld des Halts), mit Strecke */
const holdAt = (r: RideRoute): { r: RideRoute; at: Point; hold: number } | undefined => {
  const hold = holdOf(r);
  return hold === undefined ? undefined : { r, at: r.path[Math.round(hold)] as Point, hold };
};

/**
 * Die Lagen des Rituals zur Fahrt der Öffnung `r` in Feldern der Welt: die Mulde im linken Pfeiler, das Kamel daneben,
 * der Halt und die drei Sandlöcher (`holeCells`); undefined ohne Sandtor oder Halt
 */
export function ritualCells(world: World, r: RideRoute) {
  const g = world.gates.get(GATE);
  const hs = holdAt(r);
  if (!g || !hs) return undefined;
  const mulde = gateAt(g, ...MULDE);
  const camel = gateAt(g, ...CAMEL);
  return { g, mulde, camel, holes: holeCells(world, r, hs.at, camel), ...hs };
}

const holesOf = new WeakMap<RideRoute, readonly Point[]>();

/**
 * Die drei Sandlöcher der Fahrt der Öffnung `r` (je Strecke einmal): je Punkt auf dem Weg vom Halt zum Kamel (`HOLES`)
 * das nächste freie Feld bis `HOLE_REACH` daneben (`holeFree`), jedes ein anderes; ohne freies Feld der Punkt selbst
 */
export function holeCells(world: World, r: RideRoute, hold: Point, camel: Point): readonly Point[] {
  let out = holesOf.get(r);
  if (out) return out;
  const taken = new Set<string>([`${Math.round(camel[0])},${Math.round(camel[1])}`]);
  out = HOLES.map((k) => {
    const [px, py] = lerp(hold, camel, k);
    const [cx, cy] = [Math.round(px), Math.round(py)];
    let best: Point | undefined;
    let bestD = Infinity;
    for (let dy = -HOLE_REACH; dy <= HOLE_REACH; dy++)
      for (let dx = -HOLE_REACH; dx <= HOLE_REACH; dx++) {
        const c: Point = [cx + dx, cy + dy];
        const d = Math.hypot(c[0] - px, c[1] - py);
        if (d < bestD && !taken.has(`${c[0]},${c[1]}`) && holeFree(world, r, c)) [best, bestD] = [c, d];
      }
    const at = best ?? ([px, py] as Point);
    taken.add(`${Math.round(at[0])},${Math.round(at[1])}`);
    return at;
  });
  holesOf.set(r, out);
  return out;
}

/**
 * Ein Feld für ein Sandloch: auf der Lichtung, begehbar, Sand oder Gras ohne Ding darauf (keine Zierde, Frucht, Busch,
 * kein Klangstein, Wegstein, Halt), keine Torplatte, kein Tor, keine Wiese, kein Wasser, kein Gleis, keine fremde
 * Strecke, keine Plattform, nicht auf der Strecke des Seglers
 */
export function holeFree(world: World, r: Pick<RideRoute, 'on'>, [x, y]: Point): boolean {
  const c = world.cell(x, y);
  if (world.realm(x, y) !== 'lichtung' || r.on.has(`${x},${y}`)) return false;
  if (c.deco || c.solid || c.plate || c.gate || c.sign || c.garden || c.portal || c.ground === 'water') return false;
  if (c.rail || c.ride || c.lane || c.stop || c.waystone || c.stone || c.story) return false;
  return standHeight(world, [], x, y) !== null;
}
