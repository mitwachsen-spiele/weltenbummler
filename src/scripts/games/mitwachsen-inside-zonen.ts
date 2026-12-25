// Zonen eines Innenraums – rein, nur für Welt-Pakete (#255 K1 „Baukasten für alle“, neben mitwachsen-inside.ts,
// Architektur-Regel `inside-is-for-packs`). Jeder Geheimort hat vier Zonen, jede eine eigene Karte wie eine Etage der
// Pyramide (`InsideFloor`), verbunden über Treppen-Paare mit kurzem Abblenden (`InsideStair`, `INSIDE_FADE.stair`, seit
// #234 P5 neutral). Was die Pyramide dafür in P8 bis P11 selbst gerechnet hat, liegt seit K1 hier, ohne Kopie: vom Plan
// auf die Karte (`planToMap`, aus dem Weg durch die Tür, in jeder Lage der Welt und an der Stelle weit weg), die Zone
// eines Felds (`zoneOf`, für Glitzi und die Wesen: gelockt wird nur auf der Zone der Figur) und die Felder eines
// Zeichens (`planCells`). Neutral: kein bestimmter Ort in den Typen; die Pyramide reicht ihre Etagen, ein Geheimort
// seine Zonen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Baukasten für alle (#255 K1)“)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import { VOID, type InsideFloor } from './mitwachsen-inside';
import type { InsideWay } from './mitwachsen-pack-types';

/**
 * Was ein Ort über seine Zonen weiß: die Zonen als Text-Pläne (Etagen), die Zone und das Zeichen der Tür, und welche
 * Zeichen begehbar sind (wie `buildInside`)
 */
export type InsidePlace = {
  readonly floors: readonly InsideFloor[];
  readonly door: { readonly floor: string; readonly ch: string };
  readonly walk: (ch: string) => boolean;
};

/** Vom Plan auf die Karte: Zone, Spalte und Zeile wie im Text (Zeile 0 oben, fern der Tür) → Feld der Karte */
export type PlanMap = (floor: string, c: number, r: number) => Point;

/** Lage eines Felds im Plan in den gemeinsamen Lagen aller Zonen (quer, nach Norden; wie `floorSpots`) */
function planUV(place: InsidePlace, floorId: string, c: number, r: number): [number, number] | null {
  const f = place.floors.find((p) => p.id === floorId);
  return f ? [f.at[0] + c, f.at[1] + (f.rows.length - 1 - r)] : null;
}

/** Felder mit dem Zeichen `ch` in der Zone `floor`, als [Spalte, Zeile wie im Text], Zeile für Zeile */
export function planCells(place: Pick<InsidePlace, 'floors'>, floor: string, ch: string): [number, number][] {
  const plan = place.floors.find((p) => p.id === floor);
  const out: [number, number][] = [];
  plan?.rows.forEach((row, r) => [...row].forEach((x, c) => x === ch && out.push([c, r])));
  return out;
}

/**
 * Vom Plan auf die Karte (bis K1 `planToMap` der Pyramide): Die freie Stelle legt die Zonen gedreht oder gespiegelt
 * (`InsideSlot.at`; an der Stelle weit weg `farSlot`), der Weg drinnen (`InsideWay`) kennt die Felder der Tür auf der
 * Karte. Aus der Tür im Plan (quer von links nach rechts wie `inner`, mindestens 2 Felder) und dem Feld davor
 * (`landing`) ergeben sich Ursprung und beide Achsen; null, wenn das nicht geht. Ein Feld einer unbekannten Zone gilt
 * als die Tür
 */
export function planToMap(way: Pick<InsideWay, 'inner' | 'landing'>, place: InsidePlace): PlanMap | null {
  const home = place.floors.find((f) => f.id === place.door.floor);
  if (!home) return null;
  const doors = planCells(place, home.id, place.door.ch).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const [d0, d1] = doors;
  const [i0, i1] = way.inner;
  const l0 = way.landing[0];
  if (!d0 || !d1 || !i0 || !i1 || !l0 || d0[1] !== d1[1]) return null;
  // das Feld vor der Tür im Plan: über oder unter ihr, wo Boden ist (eine Zeile höher im Text heißt nach Norden, +1)
  const below = home.rows[d0[1] + 1]?.[d0[0]];
  const dv = below !== undefined && place.walk(below) ? -1 : 1;
  const a: Point = [(i1[0] - i0[0]) / (d1[0] - d0[0]), (i1[1] - i0[1]) / (d1[0] - d0[0])];
  const b: Point = [(l0[0] - i0[0]) / dv, (l0[1] - i0[1]) / dv];
  const [u0, v0] = planUV(place, home.id, d0[0], d0[1])!; // die Zone der Tür ist da
  return (floor, c, r) => {
    const [u, v] = planUV(place, floor, c, r) ?? [u0, v0];
    return [i0[0] + (u - u0) * a[0] + (v - v0) * b[0], i0[1] + (u - u0) * a[1] + (v - v0) * b[1]];
  };
}

/** Der Weg durch die Tür einer Gegend, wie die Welt ihn kennt (`World.insides`) */
type Insides = { readonly insides?: ReadonlyMap<RegionId, InsideWay> };

const MAPS = new WeakMap<object, Map<RegionId, PlanMap | null>>();
/**
 * Vom Plan auf die Karte für die gebaute Gegend `region` (je Welt und Gegend einmal gerechnet); null ohne Innenraum,
 * etwa solange sein Schalter aus ist
 */
export function placeMap(world: Insides, region: RegionId, place: InsidePlace): PlanMap | null {
  let byRegion = MAPS.get(world);
  if (!byRegion) MAPS.set(world, (byRegion = new Map<RegionId, PlanMap | null>()));
  if (!byRegion.has(region)) {
    const way = world.insides?.get(region);
    byRegion.set(region, way ? planToMap(way, place) : null);
  }
  return byRegion.get(region) ?? null;
}

const ZONES = new WeakMap<object, Map<RegionId, ReadonlyMap<string, string>>>();
/**
 * Die Zone eines Felds der Karte in der gebauten Gegend `region` (bis K1 `floorOf` der Pyramide): jedes Feld im Umriss
 * einer Zone (ohne `VOID`), samt ihren Wänden; außerhalb und ohne Innenraum keine. Je Welt und Gegend einmal gerechnet.
 * Für alles, was nur auf der Zone der Figur gilt (Glitzi lockt nie durch Mauern, Wesen und Spiegel einer Zone)
 */
export function zoneOf(world: Insides, region: RegionId, place: InsidePlace, [x, y]: Point): string | undefined {
  let byRegion = ZONES.get(world);
  if (!byRegion) ZONES.set(world, (byRegion = new Map<RegionId, ReadonlyMap<string, string>>()));
  let zones = byRegion.get(region);
  if (!zones) {
    const out = new Map<string, string>();
    const at = placeMap(world, region, place);
    if (at)
      for (const plan of place.floors)
        plan.rows.forEach((row, r) =>
          [...row].forEach((ch, c) => {
            if (ch === VOID) return;
            const [px, py] = at(plan.id, c, r);
            out.set(`${px},${py}`, plan.id);
          }),
        );
    byRegion.set(region, (zones = out));
  }
  return zones.get(`${x},${y}`);
}
