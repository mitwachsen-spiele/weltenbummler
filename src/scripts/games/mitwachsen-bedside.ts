// Plätze neben einem Bett – rein, ohne DOM, für jedes Fahrzeug der Öffnung, das morgens neben dem Bett wartet: den
// Traktor der Wald-Welt (#147 Aufgabe 9, worlds/wald/mitwachsen-traktor-tor.ts), später den Sandsegler der Wüste (#217).
// Wo es wartet (`seatBeside`: rechts neben dem Bett, ein Platz 3 × 3, wo es fährt, nie auf Glitzis Kissen; am Wolkenbett
// am Fuß der Treppe, `footSeat`, mitwachsen-foot.ts) und an welchen Betten (`bedsBefore`); wo es fahren darf, sagt das
// Paket (`Pad`). Bis #217 Aufgabe 1 lag das im Paket der Wald-Welt. Glitzis Kissen (`cushionAt`) mit derselben Regel
// wie die Wolkenwelt (`cushionOf` in worlds/wolken/mitwachsen-drache.ts; Pakete importieren einander nicht, ein Test
// hält beide gleich): Dort steht nie ein Fahrzeug. Die Lava-Welt hat dieselbe Regel noch im eigenen Paket
// (worlds/lava/mitwachsen-puenktchen.ts, samt eigener Liste der Betten des Glutballons): Teilte sie diese Datei, käme
// sie als gemeinsamer Teil über die Grenze ihres Pakets (gemessen 135,1 von 134,8 KB). Wie mitwachsen-way-out.ts nur
// von Paketen importiert.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Öffnung)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import { FLOWN, footOf } from './mitwachsen-foot';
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

/**
 * Betten, an denen morgens ein Fahrzeug der Öffnung wartet, in dieser Reihenfolge (der des Traktors, #147 Aufgabe 9);
 * jede spätere Welt kommt hinten dazu. Ein Fahrzeug wartet an den Betten aller Welten vor seiner (`bedsBefore`). Die
 * Lava-Welt hat ihre eigene Liste (der Glutballon wartet auch am Wolkenbett, worlds/lava/mitwachsen-puenktchen.ts). Eine
 * Gegend in einer Gegend (`Region.within`, die Pyramide von innen, #234 P3) fehlt: Fahrzeuge kommen nicht hinein
 */
export const BED_ORDER: readonly RegionId[] = [
  'lichtung',
  'eis',
  'hoehle',
  'lava',
  'wolken',
  'wald',
  'sand',
  'wasser',
  'pilze',
];
/**
 * Die Betten, an denen das Fahrzeug der Öffnung der Welt `own` wartet: alle vor ihr in `BED_ORDER` (der Traktor der
 * Wald-Welt an fünf, der Sandsegler auch am Waldbett, das Muschelboot der Wasserwelt (#235) an allen sieben davor,
 * Schnirkel, die Schnecke des Pilzwalds (#298, ab PZ11), an allen acht); eine Welt, die nicht in der Liste steht, bekommt alle
 */
export function bedsBefore(own: RegionId): readonly RegionId[] {
  const i = BED_ORDER.indexOf(own);
  return i < 0 ? BED_ORDER : BED_ORDER.slice(0, i);
}

/** Platz neben dem Bett, relativ zum Bett: rechts daneben, ein Feld nach vorn (wie der Glutballon, #96 Aufgabe 14) */
export const SEAT: Point = [3, 1];
/** So weit (Schachbrett) vom Bett sucht ein Fahrzeug seinen Platz höchstens (Raum für Traktor und Anhänger, 3 × 3) */
export const SEAT_REACH = 7;
/** Am Fuß der Treppe: so viele Reihen weiter auf der Lichtung als Glitzis Landeplatz steht es (Platz zum Absteigen) */
export const FOOT_BACK = 4;

/** Wo ein Fahrzeug fahren darf und wie hoch (die Felder eines Pakets, beim Traktor `Road` aus `torRoad`) */
export type Pad = {
  ok(x: number, y: number): boolean;
  h(x: number, y: number): number;
};

const add = (p: Point, d: Point, k: number): Point => [p[0] + d[0] * k, p[1] + d[1] * k];
const near = (want: Point) => (a: Point, b: Point) =>
  Math.hypot(a[0] - want[0], a[1] - want[1]) - Math.hypot(b[0] - want[0], b[1] - want[1]) || a[0] - b[0] || a[1] - b[1];

/** Ein Platz (3 × 3) um `p`: alles befahrbar, eben bis auf eine Stufe, keine Wiese, kein Gleis, keine fremde Strecke */
export function padOk(world: World, road: Pad, p: Point): boolean {
  const h = road.h(...p);
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const [x, y] = [p[0] + dx, p[1] + dy];
      const c = world.cell(x, y);
      if (!road.ok(x, y) || Math.abs(road.h(x, y) - h) > 1 || c.garden || c.rail || c.ride || c.lane) return false;
    }
  return true;
}

/**
 * Der Platz eines Fahrzeugs der Öffnung am Bett der Gegend `bett` (je Welt und Bett gleich), wenn es an diesem Bett
 * wartet (`beds`): das freie Feld am nächsten bei `SEAT` neben dem Bett, höchstens `SEAT_REACH` vom Bett in derselben
 * Gegend, mit Platz 3 × 3 (`padOk` auf `roadOf(bett)`), nie auf Glitzis Kissen, einem Platz zum Aufwachen oder dem
 * Bett. Am Wolkenbett der Platz am Fuß der Treppe (`footSeat`). Null ohne Platz
 */
export function seatBeside(
  world: World,
  bett: RegionId,
  beds: readonly RegionId[],
  roadOf: (bett: RegionId) => Pad,
): Point | null {
  if (!beds.includes(bett) || !world.homes[bett]) return null;
  if (bett === FLOWN) return footSeat(world, roadOf);
  const road = roadOf(bett);
  const { bed, wake } = world.homes[bett];
  const cushion = cushionAt(world, bett);
  const onCushion = (p: Point) => !!cushion && cheb(p, cushion) <= 1;
  const waking = new Set(wake.map(([x, y]) => `${x},${y}`));
  const out: Point[] = [];
  for (let dy = -SEAT_REACH; dy <= SEAT_REACH; dy++)
    for (let dx = -SEAT_REACH; dx <= SEAT_REACH; dx++) {
      const p: Point = [bed[0] + dx, bed[1] + dy];
      if (cheb(p, bed) < 2 || world.realm(...p) !== bett || waking.has(`${p[0]},${p[1]}`) || onCushion(p)) continue;
      if (padOk(world, road, p)) out.push(p);
    }
  return out.sort(near(add(bed, SEAT, 1)))[0] ?? null;
}

/**
 * Der Platz am Fuß der Treppe (Sonderfall Wolkenbett, mitwachsen-foot.ts): `FOOT_BACK` Reihen weiter auf der Lichtung
 * als Glitzis Landeplatz (`footOf`), sonst das nächste Feld mit Platz 3 × 3 auf `roadOf(FLOWN)`, nie näher als drei
 * Felder an Glitzis Landeplatz. Null ohne Platz oder Wolkentor
 */
export function footSeat(world: World, roadOf: (bett: RegionId) => Pad): Point | null {
  const foot = footOf(world);
  const g = world.gates.get(FLOWN);
  if (!foot || !g) return null;
  const road = roadOf(FLOWN);
  const want = add(foot, g.out, -FOOT_BACK);
  const out: Point[] = [];
  for (let dy = -SEAT_REACH; dy <= SEAT_REACH; dy++)
    for (let dx = -SEAT_REACH; dx <= SEAT_REACH; dx++) {
      const p: Point = [want[0] + dx, want[1] + dy];
      if (world.realm(...p) !== 'lichtung' || cheb(p, foot) < 3) continue;
      if (padOk(world, road, p)) out.push(p);
    }
  return out.sort(near(want))[0] ?? null;
}
