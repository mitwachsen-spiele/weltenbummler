// Zonen eines Innenraums – rein, nur für Welt-Pakete (#255 K1 „Baukasten für alle“, neben mitwachsen-inside.ts,
// Architektur-Regel `inside-is-for-packs`). Jeder Geheimort hat vier Zonen, jede eine eigene Karte wie eine Etage der
// Pyramide (`InsideFloor`), verbunden über Treppen-Paare mit kurzem Abblenden (`InsideStair`, `INSIDE_FADE.stair`, seit
// #234 P5 neutral). Was die Pyramide dafür in P8 bis P11 selbst gerechnet hat, liegt seit K1 hier, ohne Kopie: vom Plan
// auf die Karte (`planToMap`, aus dem Weg durch die Tür, in jeder Lage der Welt und an der Stelle weit weg), die Zone
// eines Felds (`zoneOf`, für Glitzi und die Wesen: gelockt wird nur auf der Zone der Figur) und die Felder eines
// Zeichens (`planCells`). Neutral: kein bestimmter Ort in den Typen; die Pyramide reicht ihre Etagen, ein Geheimort
// seine Zonen. Seit #255 X1a (Garten oben) dazu Prüfungen der Pläne, die nur die Geheimorte nach der Pyramide
// verlangen (Rampen je eine Stufe hoch, Größe, das nächste Ziel in Sicht); die Prüfungen der Pyramide (P4) stehen in
// mitwachsen-inside.ts. Seit #255 X3b (Eisgrotte, der zweite Ort nach dem Garten oben) dazu, was jeder Ort beim Bauen in
// Schritten braucht und der Garten bis dahin selbst rechnete: welche Treppen zwischen schon gebauten Zonen offen sind
// (`stairsBuilt`, `stairsClosed`), die Felder eines Zeichens auf der Karte (`placeCells`), wohin im Plan „oben“ liegt
// (`placeUp`), der Raum je Feld (`placeRooms`) und die Wesen vom Plan auf die Karte (`beingsOnPlan`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Baukasten für alle (#255 K1)“, „Garten oben: Pläne (#255 X1a)“
// und „Eisgrotte: Tür und Zone 1 (#255 X3b)“)

import type { Dir } from '../../lib/games/front';
import type { Point, RegionId } from '../../data/games/mitwachsen';
import {
  VOID,
  floorSize,
  levelAt,
  planAt,
  type FloorCell,
  type InsideFloor,
  type InsideStair,
} from './mitwachsen-inside';
import { dirOf } from './mitwachsen-inside-look';
import type { BeingPlan } from './mitwachsen-inside-wesen';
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

/**
 * #255 X4e (aus der Eisgrotte verallgemeinert): Helligkeit je Zone für `InsideLook3D.lift`: an jedem Feld einer Zone
 * (samt Wänden) ihr Wert aus `lifts`, außerhalb und in einer Zone ohne Wert 0. Für Orte, die je Zone eine eigene Stimmung
 * haben (Eisgrotte: jede Zone ihr Blau, Glutküche: jede Zone ihr Licht); der Garten oben rechnet feiner, je Raum
 */
export const zoneLift =
  (region: RegionId, place: InsidePlace, lifts: Readonly<Record<string, number>>) =>
  (world: Insides, x: number, y: number): number => {
    const zone = zoneOf(world, region, place, [x, y]);
    return (zone && lifts[zone]) || 0;
  };

/**
 * #255 X5e (wie `zoneLift`): Farbe des offenen Himmels je Zone für `InsideLook3D.openAt`: an jedem Feld einer Zone
 * (samt Wänden) ihre Farbe aus `colors`, außerhalb und in einer Zone ohne Farbe undefined (dann gilt `open`)
 */
export const zoneOpen =
  (region: RegionId, place: InsidePlace, colors: Readonly<Record<string, string>>) =>
  (world: Insides, x: number, y: number): string | undefined => {
    const zone = zoneOf(world, region, place, [x, y]);
    return zone ? colors[zone] : undefined;
  };

// Bauen in Schritten (#255 X3b, aus dem Garten oben verallgemeinert): Ein Ort baut Zone für Zone (a bis e); was schon
// gebaut ist, reicht das Paket als Liste seiner Zonen (`floors`), in der Reihe des Hauptwegs.

/** Treppen-Paare zwischen gebauten Zonen (beide Enden gebaut): Nur sie führen hinüber */
export const stairsBuilt = (stairs: readonly InsideStair[], floors: readonly InsideFloor[]): InsideStair[] =>
  stairs.filter((s) => s.floors.every((id) => floors.some((f) => f.id === id)));

/**
 * Zeichen der Treppen, deren andere Zone noch nicht gebaut ist: Sie sind zu (fest, das Paket zeichnet dort etwas, gegen
 * das man sanft stößt), statt ins Leere zu führen
 */
export function stairsClosed(stairs: readonly InsideStair[], floors: readonly InsideFloor[]): Set<string> {
  const open = new Set(stairsBuilt(stairs, floors).map((s) => s.ch));
  return new Set(stairs.filter((s) => !open.has(s.ch)).map((s) => s.ch));
}

/**
 * Felder mit dem Zeichen `ch` in den gebauten Zonen `floors` der Gegend `region` auf der Karte (mit `floor` nur in dieser
 * Zone), Zone für Zone, im Plan Zeile für Zeile; ohne Innenraum keine
 */
export function placeCells(
  world: Insides,
  region: RegionId,
  place: InsidePlace,
  floors: readonly InsideFloor[],
  ch: string,
  floor?: string,
): Point[] {
  const at = placeMap(world, region, place);
  if (!at) return [];
  return floors
    .filter((f) => !floor || f.id === floor)
    .flatMap((f) => planCells(place, f.id, ch).map(([c, r]) => at(f.id, c, r)));
}

/**
 * Richtung auf der Karte, in der im Plan „nach oben“ (Zeile kleiner, fern der Tür) liegt: Darin steigen Stufen, darin
 * hängen Dinge an Wänden quer zum Gang. Ohne Innenraum Norden
 */
export function placeUp(world: Insides, region: RegionId, place: InsidePlace): Dir {
  const at = placeMap(world, region, place);
  if (!at) return 'n';
  return dirOf(at(place.door.floor, 0, 1), at(place.door.floor, 0, 0)) ?? 'n';
}

const ROOMS = new WeakMap<object, Map<RegionId, ReadonlyMap<string, string>>>();
/**
 * Raum je Boden-Feld der gebauten Zonen auf der Karte (aus dem Plan zurückgerechnet; `ortOf` wählt ihn aus Spalte, Zeile
 * und Zone, `wall` nimmt Wände aus), je Welt und Gegend einmal. Für die Note je Raum (Farbe des Bands, Töne des Bodens)
 */
export function placeRooms<T extends string>(
  world: Insides,
  region: RegionId,
  place: InsidePlace,
  floors: readonly InsideFloor[],
  wall: (x: number, y: number) => boolean,
  ortOf: (c: number, r: number, floor: string) => T,
): ReadonlyMap<string, T> {
  let byRegion = ROOMS.get(world);
  if (!byRegion) ROOMS.set(world, (byRegion = new Map<RegionId, ReadonlyMap<string, string>>()));
  const memo = byRegion.get(region);
  if (memo) return memo as ReadonlyMap<string, T>;
  const out = new Map<string, T>();
  const at = placeMap(world, region, place);
  if (at)
    for (const f of floors)
      f.rows.forEach((row, r) =>
        [...row].forEach((_, c) => {
          const [x, y] = at(f.id, c, r);
          if (!wall(x, y)) out.set(`${x},${y}`, ortOf(c, r, f.id));
        }),
      );
  byRegion.set(region, out);
  return out;
}

/**
 * Ein Wesen im Plan (#255 X3b, aus dem Garten oben): Kennung, Art, Zone, Feld (Spalte, Zeile wie im Text), Blick im Plan
 * (`look`, ein Schritt Spalte, Zeile); mit `lane` rollt oder hüpft es auf dieser Bahn (das erste Feld ist sein Platz zu
 * Beginn), `more` sind weitere Felder, die es einnimmt
 */
export type BeingOnPlan = {
  readonly id: string;
  readonly kind: string;
  readonly floor: string;
  readonly at: readonly [number, number];
  readonly look: readonly [number, number];
  readonly lane?: readonly (readonly [number, number])[];
  readonly more?: readonly (readonly [number, number])[];
};

const BEINGS = new WeakMap<object, Map<RegionId, readonly BeingPlan[]>>();
/**
 * Die Wesen der gebauten Gegend `region` auf der Karte, für die neutralen Regeln der Wesen (mitwachsen-inside-wesen.ts):
 * nur in gebauten Zonen (`floors`), ohne Innenraum keine; je Welt und Gegend einmal gerechnet
 */
export function beingsOnPlan(
  world: Insides,
  region: RegionId,
  place: InsidePlace,
  floors: readonly InsideFloor[],
  plans: readonly BeingOnPlan[],
): readonly BeingPlan[] {
  let byRegion = BEINGS.get(world);
  if (!byRegion) BEINGS.set(world, (byRegion = new Map<RegionId, readonly BeingPlan[]>()));
  const memo = byRegion.get(region);
  if (memo) return memo;
  const map = placeMap(world, region, place);
  const out: BeingPlan[] = [];
  if (map)
    for (const w of plans) {
      if (!floors.some((f) => f.id === w.floor)) continue;
      const here = map(w.floor, w.at[0], w.at[1]);
      const dir = dirOf(here, map(w.floor, w.at[0] + w.look[0], w.at[1] + w.look[1]));
      if (!dir) continue;
      const lane = w.lane?.map(([c, r]) => map(w.floor, c, r));
      const more = (w.more ?? []).map(([c, r]) => map(w.floor, c, r));
      out.push({ id: w.id, kind: w.kind, cells: [here, ...more], dir, ...(lane && { lane }) });
    }
  byRegion.set(region, out);
  return out;
}

// Prüfungen der Pläne für die Geheimorte (#255 X1a). Rein und schnell; die Tests jedes Pakets lassen sie über seine
// Zonen laufen, neben denen aus mitwachsen-inside.ts.

/** Die begehbaren Felder einer Zone als [Spalte, Reihe von unten] */
function walkCells(floor: InsideFloor, walk: (ch: string) => boolean): FloorCell[] {
  const { w, h } = floorSize(floor);
  const out: FloorCell[] = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (walk(planAt(floor, c, r))) out.push([c, r]);
  return out;
}

/** Wie viele begehbare Felder eine Zone hat (die Größe eines Orts über alle Zonen) */
export const planArea = (floor: InsideFloor, walk: (ch: string) => boolean): number => walkCells(floor, walk).length;

/**
 * Begehbare Felder, an denen eine Rampe höher als eine Stufe ist (leer: alles gut): Ein Feld mit einem tieferen und
 * einem höheren begehbaren Nachbarn läge mitten in einer Rampe über zwei Stufen. So ist jeder Anstieg eine einzelne
 * Stufe zwischen zwei ebenen Stücken (Hub-Seite „Geheimorte“: „immer nur eine Stufe auf einmal“). Die Pyramide hat
 * Rampen über zwei Stufen (P4) und nutzt diese Prüfung nicht
 */
export function rampProblems(floor: InsideFloor, walk: (ch: string) => boolean): FloorCell[] {
  return walkCells(floor, walk).filter(([c, r]) => {
    const here = levelAt(floor, c, r);
    const near = [
      [c + 1, r],
      [c - 1, r],
      [c, r + 1],
      [c, r - 1],
    ]
      .filter(([nc, nr]) => walk(planAt(floor, nc!, nr!)))
      .map(([nc, nr]) => levelAt(floor, nc!, nr!) - here);
    return near.some((d) => d > 0) && near.some((d) => d < 0);
  });
}

/**
 * Sieht man in der Zone von Feld `from` gerade zu Feld `to` (Hub-Seite: „das nächste Ziel leuchtet vorn“)? Die Strecke
 * von Mitte zu Mitte geht nur über begehbare Felder; `to` selbst darf fest sein (Sonnenblume, Treppe). In Schritten von
 * einem Achtel Feld abgetastet, ein Punkt genau auf einer Kante zählt zum Feld mit dem größeren Index
 */
export function inSight(floor: InsideFloor, from: FloorCell, to: FloorCell, walk: (ch: string) => boolean): boolean {
  const [dc, dr] = [to[0] - from[0], to[1] - from[1]];
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dc), Math.abs(dr)) * 8));
  for (let i = 0; i <= n; i++) {
    const [c, r] = [Math.round(from[0] + (dc * i) / n), Math.round(from[1] + (dr * i) / n)];
    if ((c !== to[0] || r !== to[1]) && !walk(planAt(floor, c, r))) return false;
  }
  return true;
}
