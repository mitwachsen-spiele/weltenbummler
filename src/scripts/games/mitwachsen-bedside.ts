// Plätze neben einem Bett – rein, ohne DOM, für den Traktor der Wald-Welt, der morgens neben dem Bett wartet (#147
// Aufgabe 9, worlds/wald/mitwachsen-traktor-tor.ts). Glitzis Kissen (`cushionAt`) mit derselben Regel wie die
// Wolkenwelt (`cushionOf` in worlds/wolken/mitwachsen-drache.ts; Pakete importieren einander nicht, ein Test hält beide
// gleich): Dort steht nie ein Fahrzeug. Die Lava-Welt hat dieselbe Regel noch im eigenen Paket
// (worlds/lava/mitwachsen-puenktchen.ts): Teilte sie diese Datei, käme sie als gemeinsamer Teil über die Grenze ihres
// Pakets (gemessen 135,1 von 134,8 KB). Wie mitwachsen-way-out.ts nur von Paketen importiert.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Öffnung)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import { freeNear } from './mitwachsen-free';
import type { World } from './mitwachsen-world';

/** Glitzis Kissen, relativ zum Bett (wie `GUEST` in worlds/wolken/mitwachsen-drache.ts) */
export const CUSHION: Point = [3, -1];
/** So nah am Bett (Felder, Schachbrett) liegt ein Platz neben dem Bett höchstens */
export const BEDSIDE = 4;
/** Niemand da: für Plätze, die nur von der Welt abhängen (Fahrzeug und Kissen, je Welt gleich) */
const NOBODY = { sleeping: true, player: { x: NaN, y: NaN }, animals: [], openGates: [] };
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Kein Fahrzeug und kein Kissen auf einer Torplatte, einem Gleis oder einer Plattform */
export const fits = (world: World, x: number, y: number) => {
  const c = world.cell(x, y);
  return !c.plate && !c.rail && !c.portal;
};

/**
 * Nächstes Feld zu `from` (relativ zum Bett) am Bett der Gegend `realm`, höchstens `reach` vom Bett (sonst `BEDSIDE`),
 * kein Platz zum Aufwachen, kein Bett, keine Torplatte, kein Gleis, keine Plattform, dazu `also`; null ohne Platz
 */
export function bedside(
  world: World,
  realm: RegionId,
  from: Point,
  also?: (x: number, y: number) => boolean,
  reach = BEDSIDE,
): Point | null {
  const { bed, wake } = world.homes[realm];
  const waking = new Set(wake.map(([x, y]) => `${x},${y}`));
  const ok = (x: number, y: number) =>
    cheb([x, y], bed) <= reach &&
    world.realm(x, y) === realm &&
    !waking.has(`${x},${y}`) &&
    world.cell(x, y).deco !== 'bed' &&
    fits(world, x, y) &&
    (!also || also(x, y));
  return freeNear(NOBODY, world, [bed[0] + from[0], bed[1] + from[1]], ok);
}

/** Glitzis Kissen am Bett der Gegend `realm` (dieselbe Regel wie `cushionOf` in der Wolkenwelt); null ohne Platz */
export const cushionAt = (world: World, realm: RegionId): Point | null => bedside(world, realm, CUSHION);
