// Der Weg des Sandseglers der Wüstenwelt (#217 Aufgabe 9; Halte und Fahrzeug: mitwachsen-segler.ts) – rein, ohne DOM:
// wo er fahren darf (`drivable`: auf der Lichtung, im Gang und in der Wüste, begehbar mit offenem Sandtor, keine
// Torplatte, kein Portal, keine Wiese, kein Gleis, keine Bahn und kein Halt eines anderen Fahrzeugs, nichts darauf außer
// flacher Zierde, kein Klangstein samt Nachbarn), was ein Feld kostet (lieber auf Wegen und in der Mitte zwischen
// Hindernissen, `costOf`) und wann eine Linie nicht passt (samt Breite über befahrbarem Boden, `faults`). Wie beim
// Traktor der Wald-Welt (worlds/wald/mitwachsen-traktor-weg.ts; die Pakete importieren einander nicht, darum hier nach
// derselben Regel): Wegsuche, Glätten, Runden und Tempo in Kurven kommen aus dem gemeinsamen Bogen-Modul
// (src/lib/games/bend.ts: `treeFrom`, `bendLine`, `sharpAt`, `paced`, `TURN`). Er hat keinen Anhänger: ein Körper, der
// auf dem Bogen fährt (keine Deichsel).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import {
  FRAME_STEP,
  bendLine,
  nearestOf,
  paced as pacedOn,
  sharpAt as sharpOn,
  treeFrom as treeOn,
  type Box,
  type Tree,
} from '../../../../lib/games/bend';
import type { Curve } from '../../../../lib/games/curve';
import type { GateId, Point, RegionId } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import { key } from '../../mitwachsen-ride-kit';
import { sledOnLichtung } from '../../mitwachsen-ride-sled';
import { STANDS, circleOf, portalStand } from '../../mitwachsen-ride-stand';
import { standHeight, type World } from '../../mitwachsen-world';

/** Die Felder eines Platzes um `at` (3 × 3) */
export const padOf = ([x, y]: Point): Point[] => {
  const out: Point[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.push([x + dx, y + dy]);
  return out;
};

/** So weit (Felder) reicht er quer zur Fahrt: Darunter muss überall befahrbarer Boden sein (die drei Ballonräder) */
export const WIDTH = 0.3;
/** Das Tor, durch das er fährt: der Sandsteinbogen */
export const GATE: GateId = 'sand';
/** Die Gegenden, in denen er fährt */
const REALMS: ReadonlySet<RegionId> = new Set<RegionId>(['lichtung', 'sand']);
/**
 * Flache Zierde der Lichtung, über die er fährt (wie der Weltpfad und der Traktor); die Buddelstellen der Wüste (Aufgabe
 * 11b) zählen ebenso, damit sie keine Strecke rücken (keine liegt an einer, Test in mitwachsen-sand-buddel.test.ts)
 */
export const SOFT: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>(['flower', 'fern', 'mushroom', 'buddelstelle']);
/** So weit (Felder, Schachbrett) um den Weg herum sucht er höchstens */
export const BOX = 30;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/**
 * Wo er fahren darf und wie hoch (`ok`, `h`), dazu Aufpreis je Feld (`extra`, in Zehnteln wie `costOf`): das Pendel
 * fährt auf `drivable` (`roadOf`), die Fahrt der Öffnung von jedem Bett auch durch die Welt dieses Betts
 * (mitwachsen-segler-tor.ts)
 */
export type Road = {
  ok(x: number, y: number): boolean;
  h(x: number, y: number): number;
  extra?(x: number, y: number): number;
};

const drivables = new WeakMap<World, Map<string, boolean>>();
/**
 * Darf er über (x, y) fahren? Auf der Lichtung, im Gang oder in der Wüste, begehbar mit offenem Sandtor (kein anderes
 * Tor), keine Torplatte, kein Portal, keine Wiese, kein Unterstand, kein Gleis, kein Halt und keine Strecke eines anderen
 * Fahrzeugs im Feld (das Bohlengleis der Dattelbahn, die Rinne der Dünenrutsche), auch nicht die Halte, die nicht im Feld
 * liegen (`haltsNear`), nichts darauf außer flacher Zierde, kein Klangstein samt Nachbarn (je Welt gemerkt)
 */
export function drivable(world: World, x: number, y: number): boolean {
  let memo = drivables.get(world);
  if (!memo) drivables.set(world, (memo = new Map<string, boolean>()));
  const k = key(x, y);
  let ok = memo.get(k);
  if (ok === undefined) memo.set(k, (ok = drive(world, x, y)));
  return ok;
}
const stoneSets = new WeakMap<World, Set<string>>();
/** Klangsteine samt Nachbarn: Dort fährt er nicht vorbei */
function stonesNear(world: World): Set<string> {
  let s = stoneSets.get(world);
  if (!s)
    stoneSets.set(world, (s = new Set([...world.stones.values()].flatMap((p) => padOf(p).map((q) => key(...q))))));
  return s;
}
const haltSets = new WeakMap<World, Set<string>>();
/**
 * Halte anderer Fahrzeuge auf der Lichtung, die nicht im Feld liegen: der Stellplatz des Glutballons am Portalstein
 * (`portalStand`, `STANDS`, 3 × 3) und Sitz und Feld davor des Schlittens (`sledOnLichtung`). Dort fährt er nicht durch
 */
function haltsNear(world: World): Set<string> {
  let s = haltSets.get(world);
  if (!s) {
    s = new Set<string>();
    for (const gate of STANDS) {
      const at = portalStand(world, gate);
      if (at) for (const q of circleOf(at)) s.add(key(...q));
    }
    for (const q of sledOnLichtung(world)?.halt ?? []) s.add(key(...q));
    haltSets.set(world, s);
  }
  return s;
}
function drive(world: World, x: number, y: number, reed = false, gate = GATE): boolean {
  if (!REALMS.has(world.realm(x, y))) return false;
  const c = world.cell(x, y) as Cell | undefined; // weit draußen gibt es kein Feld
  if (!c || (c.gate && c.gate !== gate)) return false;
  if (standHeight(world, [gate], x, y) === null) return false;
  if (c.plate || c.portal || c.garden || c.roof || c.ride || c.rail || c.stop || c.lane) return false;
  if (!decoOk(c, reed)) return false;
  return !stonesNear(world).has(key(x, y)) && !haltsNear(world).has(key(x, y));
}
/** Nichts darauf außer flacher Zierde; im Tor steht der Bogen selbst, offen begehbar; Schilf nur zur Not (`reedRoad`) */
const decoOk = (c: Cell, reed: boolean) => !c.deco || SOFT.has(c.deco) || !!c.gate || (reed && c.deco === 'reed');
/** Höhe, auf der er bei (x, y) fährt (mit offenem Sandtor) */
export const heightAt = (world: World, x: number, y: number) => standHeight(world, [GATE], x, y) ?? world.cell(x, y).h;

const roads = new WeakMap<World, Road>();
/** Der Weg des Pendels in dieser Welt: `drivable`, Höhe mit offenem Sandtor (je Welt einmal) */
export function roadOf(world: World): Road {
  let r = roads.get(world);
  if (!r) roads.set(world, (r = { ok: (x, y) => drivable(world, x, y), h: (x, y) => heightAt(world, x, y) }));
  return r;
}
const lichtungRoads = new WeakMap<World, Map<GateId, Road>>();
/**
 * Der Weg eines Bodenfahrzeugs mit offenem Tor `gate` auf der Lichtung (je Welt und Tor einmal): dieselbe Regel wie
 * `drivable`, nur mit dem Tor `gate` statt des Sandtors. So rechnet der Segler den Halt des Traktors am Portalstein des
 * Waldes nach (`traktorTries` in mitwachsen-segler.ts) mit dessen Weg auf der Lichtung, nicht mit seinem eigenen (dort
 * unterscheiden sie sich nur in den Feldern der Tore). Nur für Felder der Lichtung
 */
export function lichtungRoad(world: World, gate: GateId): Road {
  let byGate = lichtungRoads.get(world);
  if (!byGate) lichtungRoads.set(world, (byGate = new Map<GateId, Road>()));
  let r = byGate.get(gate);
  if (!r) {
    const memo = new Map<string, boolean>();
    const ok = (x: number, y: number) => {
      if (world.realm(x, y) !== 'lichtung') return false;
      const k = key(x, y);
      let v = memo.get(k);
      if (v === undefined) memo.set(k, (v = drive(world, x, y, false, gate)));
      return v;
    };
    byGate.set(gate, (r = { ok, h: (x, y) => standHeight(world, [gate], x, y) ?? world.cell(x, y).h }));
  }
  return r;
}

const reedRoads = new WeakMap<World, Road>();
/**
 * Der Weg des Pendels zur Not auch über Schilf (je Welt einmal), wie beim Traktor (#199): nur, wo er sonst keine Strecke
 * findet (Seed 56: Schilf und ein Teich zu beiden Seiten der Torplatte des Sandtors, neben ihr vorbei ging es nur durchs
 * Schilf)
 */
export function reedRoad(world: World): Road {
  let r = reedRoads.get(world);
  if (!r) {
    const memo = new Map<string, boolean>();
    const ok = (x: number, y: number) => {
      if (drivable(world, x, y)) return true;
      const k = key(x, y);
      let v = memo.get(k);
      if (v === undefined) memo.set(k, (v = world.cell(x, y).deco === 'reed' && drive(world, x, y, true)));
      return v;
    };
    reedRoads.set(world, (r = { ok, h: (x, y) => heightAt(world, x, y) }));
  }
  return r;
}
/** Ein Schritt geht, wenn beide Felder befahrbar sind und höchstens eine Stufe auseinander liegen (hin und zurück) */
export const steps = (world: World, a: Point, b: Point, road = roadOf(world)) =>
  road.ok(...a) && road.ok(...b) && Math.abs(road.h(...a) - road.h(...b)) <= 1;
/**
 * Ist er bei (x, y) (Mitte eines Felds bei ganzen Zahlen) samt seiner Breite über befahrbarem Boden? Sein Feld muss
 * befahrbar sein; seitlich darf er über den Rand der Wiese ragen (eben, nichts darauf), nie über ein Hindernis
 */
export function wideOk(world: World, x: number, y: number, road = roadOf(world)): boolean {
  if (!road.ok(Math.round(x), Math.round(y))) return false;
  for (const dx of [-WIDTH, WIDTH])
    for (const dy of [-WIDTH, WIDTH]) {
      const [cx, cy] = [Math.round(x + dx), Math.round(y + dy)];
      if (!road.ok(cx, cy) && !world.cell(cx, cy).garden) return false;
    }
  return true;
}
/**
 * Kosten eines Schritts auf (x, y) in Zehnteln: 10 je Feld, 4 mehr abseits der Wege (Weltpfad der Wüste, Sandspur,
 * Ringweg, Gang), und je näher ein Hindernis (Schachbrett 1, 2, 3), desto mehr (40, 20, 8): So hält er sich in der Mitte
 * und fährt in weitem Bogen um einen Baum am Weg (wie der Traktor)
 */
const costs = new WeakMap<Road, Map<string, number>>();
function costOf(world: World, x: number, y: number, road: Road): number {
  let memo = costs.get(road);
  if (!memo) costs.set(road, (memo = new Map<string, number>()));
  const k = key(x, y);
  let c = memo.get(k);
  if (c === undefined) memo.set(k, (c = costHere(world, x, y, road) + (road.extra?.(x, y) ?? 0)));
  return c;
}
function costHere(world: World, x: number, y: number, road: Road): number {
  const c = world.cell(x, y);
  const cost = 10 + (c.way === GATE || c.ground === 'path' || c.gate ? 0 : 4);
  for (const [d, extra] of [
    [1, 40],
    [2, 20],
    [3, 8],
  ] as const) {
    let near = false;
    for (let dy = -d; dy <= d && !near; dy++)
      for (let dx = -d; dx <= d && !near; dx++)
        if (Math.max(Math.abs(dx), Math.abs(dy)) === d && !road.ok(x + dx, y + dy)) near = true;
    if (near) return cost + extra;
  }
  return cost;
}
/**
 * Günstigste Wege ab `root` über befahrbare Felder (`treeFrom` im Bogen-Modul: acht Nachbarn, keine Ecke geschnitten,
 * Kosten `costOf`), innerhalb `box`; mit `goal` nur bis dorthin
 */
export function treeFrom(world: World, root: Point, box: Box, goal?: Point, road = roadOf(world)): Tree {
  return treeOn(
    root,
    box,
    { step: (a, b) => steps(world, a, b, road), cost: (x, y) => costOf(world, x, y, road) },
    goal,
  );
}
/** Stellen der Linie `pts` (von Punkt zu Punkt, je 0,25 Felder), an denen er nicht samt Breite auf befahrbarem Boden ist */
function badAlong(world: World, pts: readonly Point[], road: Road): number[] {
  const bad: number[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      if (!wideOk(world, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, road)) {
        bad.push(i);
        break;
      }
    }
  }
  return bad;
}
/**
 * Stellen (Index in `pts`), an denen die Strecke aus `pts` nicht geht: Die Linie oder ihr Bogen kommt samt Breite nicht
 * über befahrbaren Boden, ein Feld darunter ist nicht befahrbar oder eine Stufe zu hoch; leer, wenn alles geht
 */
function faults(world: World, pts: readonly Point[], curve: Curve, path: readonly Point[], road: Road): number[] {
  const bad = badAlong(world, pts, road);
  for (let s = 0; s <= curve.length; s += 0.25) {
    const p = curve.at(s);
    if (!wideOk(world, p.x, p.y, road)) bad.push(nearestOf(pts, p.x, p.y));
  }
  path.forEach((p, i) => {
    if (i && !(cheb(p, path[i - 1]!) === 1 && steps(world, path[i - 1]!, p, road))) bad.push(nearestOf(pts, ...p));
  });
  return bad;
}
/**
 * Geschwungene Linie aus der Treppe `g` (`bendLine` im Bogen-Modul: geglättet, zu Bögen gerundet, auf Felder gelegt;
 * wo er samt Breite nicht auf befahrbarem Boden bliebe, `faults`, wird das Fenster dort schmaler). `pin`: Um diesen
 * Punkt ist das Fenster schmal, dort bleibt die Linie auf der Treppe. Undefined, wenn es nicht geht
 */
export function bendOf(
  world: World,
  g: readonly Point[],
  road = roadOf(world),
  pin?: number,
): { curve: Curve; path: Point[]; arcs: number[] } | undefined {
  return bendLine(g, (pts, curve, path) => faults(world, pts, curve, path, road), pin, undefined, true);
}
/**
 * Stelle im Bild je Feld für die Fahr-Engine (`RideRoute.seen`, `paced` im Bogen-Modul): in engen Kurven gestreckt, so
 * dreht er sich je Bild höchstens um `TURN`. `ease`: über so viele Felder fährt er sanft an und hält sanft, dabei bremst
 * er gleichmäßig in den Halt wie der Zug (`even`, `arriveRamp`; #217 Aufgabe 1, geerbter Punkt aus #210 J1)
 */
export const paced = (c: Curve, arcs: readonly number[], slow: readonly number[], ease?: number): number[] =>
  pacedOn(c, arcs, slow, 0, FRAME_STEP, ease, 0, true);
/** Enge Kurven als Fortschritt auf der Strecke (`sharpAt` im Bogen-Modul); ein Körper, keine Deichsel */
export const sharpAt = (c: Curve, arcs: readonly number[]): number[] => sharpOn(c, arcs);
