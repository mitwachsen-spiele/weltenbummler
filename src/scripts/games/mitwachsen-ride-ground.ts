// Der Weg eines Bodenfahrzeugs einer Welt hinter einem Tor (#235 W10a, aus dem Sandsegler der Wüste gezogen, #217
// Aufgabe 9) – rein, ohne DOM, für Pakete: wo es fahren darf (`drivable`: auf der Lichtung, im Gang und in seiner Welt,
// begehbar mit seinem offenen Tor, keine Torplatte, kein Portal, keine Wiese, kein Gleis, keine Bahn und kein Halt eines
// anderen Fahrzeugs, nichts darauf außer flacher Zierde, kein Klangstein samt Nachbarn), was ein Feld kostet (lieber auf
// Wegen und in der Mitte zwischen Hindernissen, `costOf`), wann eine Linie nicht passt (samt Breite über befahrbarem
// Boden, `faults`) und wie es an einem Halt gerade an- und abfährt (`stubsOf`). Gilt nach der Regel des Traktors der
// Wald-Welt (worlds/wald/mitwachsen-traktor-weg.ts). Wegsuche, Glätten, Runden und Tempo in Kurven kommen aus dem
// gemeinsamen Bogen-Modul (src/lib/games/bend.ts: `treeFrom`, `bendLine`, `sharpAt`, `paced`, `TURN`); das Fahrzeug
// hat keinen Anhänger: ein Körper, der auf dem Bogen fährt (keine Deichsel).
// Was ein Fahrzeug davon unterscheidet, sagt sein Paket in `GroundSpec` (Tor, Welt, flache Zierde, Breite, Suchrahmen);
// `groundOf` baut daraus seinen Weg, je Welt gemerkt. Pakete importieren einander nicht, darum liegt der Weg hier und
// nicht im Paket der Wüste: Der Sandsegler (worlds/sand/mitwachsen-segler-weg.ts) nutzt ihn, das Muschelboot der
// Wasserwelt (#235 W10b) später ebenso. Die Fahrt der Öffnung von jedem Bett darauf: mitwachsen-ride-tor.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import {
  AROUND,
  FRAME_STEP,
  bendLine,
  nearestOf,
  paced as pacedOn,
  sharpAt as sharpOn,
  treeFrom as treeOn,
  type Box,
  type Tree,
} from '../../lib/games/bend';
import type { Curve } from '../../lib/games/curve';
import type { GateId, Point, RegionId } from '../../data/games/mitwachsen';
import type { Cell } from './mitwachsen-cell';
import { key, slot } from './mitwachsen-ride-kit';
import { sledOnLichtung } from './mitwachsen-ride-sled';
import { STANDS, circleOf, portalStand } from './mitwachsen-ride-stand';
import { standHeight, type GatePlace, type World } from './mitwachsen-world';

/** Die Felder eines Platzes um `at` (3 × 3) */
export const padOf = ([x, y]: Point): Point[] => {
  const out: Point[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.push([x + dx, y + dy]);
  return out;
};

/** Feld des Tors `g` bei Reihe `t` (0: Tür, positiv in den Gang, negativ zur Lichtung) und quer `u` (wie `plateRow`) */
export const gateAt = (g: Pick<GatePlace, 'mid' | 'out'>, t: number, u: number): Point => [
  g.mid[0] + g.out[0] * t - g.out[1] * u,
  g.mid[1] + g.out[1] * t + g.out[0] * u,
];

/** So viele Felder fährt es an einem Halt gerade an und ab (`stubsOf`) */
export const STUB = 3;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/**
 * Wo es fahren darf und wie hoch (`ok`, `h`), dazu Aufpreis je Feld (`extra`, in Zehnteln wie `costOf`): das Pendel
 * fährt auf `drivable` (`roadOf`), die Fahrt der Öffnung von jedem Bett auch durch die Welt dieses Betts
 * (`torRoad` in mitwachsen-ride-tor.ts)
 */
export type Road = {
  ok(x: number, y: number): boolean;
  h(x: number, y: number): number;
  extra?(x: number, y: number): number;
};

/** Was ein Bodenfahrzeug von einem anderen unterscheidet (sein Paket sagt es) */
export type GroundSpec = {
  /** Das Tor, durch das es fährt (das seiner Welt), offen begehbar */
  readonly gate: GateId;
  /** Seine Welt hinter dem Tor; es fährt dort und auf der Lichtung */
  readonly region: RegionId;
  /** Flache Zierde, über die es fährt (wie der Weltpfad und der Traktor) */
  readonly soft: ReadonlySet<Cell['deco']>;
  /** So weit (Felder) reicht es quer zur Fahrt: Darunter muss überall befahrbarer Boden sein */
  readonly width: number;
  /** So weit (Felder, Schachbrett) um den Weg herum sucht es höchstens */
  readonly box: number;
};

/** Der Weg eines Bodenfahrzeugs (`groundOf`): alles je Welt gemerkt */
export type Ground = GroundSpec & {
  /** Die Gegenden, in denen es fährt: die Lichtung und seine Welt */
  readonly realms: readonly RegionId[];
  /**
   * Darf es über (x, y) fahren? Auf der Lichtung, im Gang oder in seiner Welt, begehbar mit seinem offenen Tor (kein
   * anderes Tor), keine Torplatte, kein Portal, keine Wiese, kein Unterstand, kein Gleis, kein Halt und keine Strecke
   * eines anderen Fahrzeugs im Feld, auch nicht die Halte, die nicht im Feld liegen (`haltsNear`), nichts darauf außer
   * flacher Zierde, kein Klangstein samt Nachbarn (je Welt gemerkt)
   */
  readonly drivable: (world: World, x: number, y: number) => boolean;
  /** Höhe, auf der es bei (x, y) fährt (mit seinem offenen Tor) */
  readonly heightAt: (world: World, x: number, y: number) => number;
  /** Der Weg des Pendels in dieser Welt: `drivable`, Höhe mit offenem Tor (je Welt einmal) */
  readonly roadOf: (world: World) => Road;
  /**
   * Der Weg eines Bodenfahrzeugs mit offenem Tor `gate` auf der Lichtung (je Welt und Tor einmal): dieselbe Regel wie
   * `drivable`, nur mit dem Tor `gate` statt des eigenen. So rechnet es den Halt eines anderen Fahrzeugs am Portalstein
   * nach (der Segler den des Traktors, `traktorTries` in worlds/sand/mitwachsen-segler.ts) mit dessen Weg auf der
   * Lichtung (dort unterscheiden sie sich nur in den Feldern der Tore). Nur für Felder der Lichtung
   */
  readonly lichtungRoad: (world: World, gate: GateId) => Road;
  /**
   * Der Weg des Pendels zur Not auch über Schilf (je Welt einmal), wie beim Traktor (#199): nur, wo es sonst keine
   * Strecke findet (Seed 56 des Seglers: Schilf und ein Teich zu beiden Seiten der Torplatte des Sandtors)
   */
  readonly reedRoad: (world: World) => Road;
  /** Ein Schritt geht, wenn beide Felder befahrbar sind und höchstens eine Stufe auseinander liegen (hin und zurück) */
  readonly steps: (world: World, a: Point, b: Point, road?: Road) => boolean;
  /**
   * Ist es bei (x, y) (Mitte eines Felds bei ganzen Zahlen) samt seiner Breite über befahrbarem Boden? Sein Feld muss
   * befahrbar sein; seitlich darf es über den Rand der Wiese ragen (eben, nichts darauf), nie über ein Hindernis
   */
  readonly wideOk: (world: World, x: number, y: number, road?: Road) => boolean;
  /**
   * Günstigste Wege ab `root` über befahrbare Felder (`treeFrom` im Bogen-Modul: acht Nachbarn, keine Ecke geschnitten,
   * Kosten `costOf`), innerhalb `box`; mit `goal` nur bis dorthin
   */
  readonly treeFrom: (world: World, root: Point, box: Box, goal?: Point, road?: Road) => Tree;
  /**
   * Geschwungene Linie aus der Treppe `g` (`bendLine` im Bogen-Modul: geglättet, zu Bögen gerundet, auf Felder gelegt;
   * wo es samt Breite nicht auf befahrbarem Boden bliebe, `faults`, wird das Fenster dort schmaler). `pin`: Um diesen
   * Punkt ist das Fenster schmal, dort bleibt die Linie auf der Treppe. Undefined, wenn es nicht geht
   */
  readonly bendOf: (world: World, g: readonly Point[], road?: Road, pin?: number) => Bent | undefined;
  /**
   * Gerade Stücke am Platz `at`, vom Platz weg (der Platz zuerst): je eins in jeder der acht Richtungen, in der `STUB`
   * Felder befahrbar sind (schräg auch über beide Ecken), die der Richtung zu `toward` nächste zuerst; ohne eins nur der
   * Platz
   */
  readonly stubsOf: (world: World, at: Point, toward: Point, road?: Road) => Point[][];
  /** Das gerade Stück am Halt `at` in die Richtung zu `toward` (das erste aus `stubsOf`) */
  readonly stubOf: (world: World, at: Point, toward: Point, road?: Road) => Point[];
};

/** Ein Bogen über Feldern (`bendOf`) */
export type Bent = { curve: Curve; path: Point[]; arcs: number[] };

const costs = new WeakMap<Road, Map<number, number>>();

/** Was der Weg eines Fahrzeugs (`groundOf`) je Welt merkt, samt seiner Angabe */
type Memo = {
  readonly spec: GroundSpec;
  readonly realms: ReadonlySet<RegionId>;
  readonly drivables: WeakMap<World, Map<number, boolean>>;
  readonly roads: WeakMap<World, Road>;
  readonly lichtungRoads: WeakMap<World, Map<GateId, Road>>;
  readonly reedRoads: WeakMap<World, Road>;
};

/** Der Weg eines Bodenfahrzeugs nach `spec` (einmal je Fahrzeug anlegen: Es merkt sich alles je Welt) */
export function groundOf(spec: GroundSpec): Ground {
  const realms: readonly RegionId[] = ['lichtung', spec.region];
  const m: Memo = {
    spec,
    realms: new Set(realms),
    drivables: new WeakMap(),
    roads: new WeakMap(),
    lichtungRoads: new WeakMap(),
    reedRoads: new WeakMap(),
  };
  const roadOf = (world: World) => roadIn(m, world);
  return {
    ...spec,
    realms,
    drivable: (world, x, y) => drivableIn(m, world, x, y),
    heightAt: (world, x, y) => heightIn(m, world, x, y),
    roadOf,
    lichtungRoad: (world, gate) => lichtungRoadIn(m, world, gate),
    reedRoad: (world) => reedRoadIn(m, world),
    steps: (world, a, b, road = roadOf(world)) => stepsOn(road, a, b),
    wideOk: (world, x, y, road = roadOf(world)) => wideOn(m, world, x, y, road),
    treeFrom: (world, root, box, goal, road = roadOf(world)) =>
      treeOn(root, box, { step: (a, b) => stepsOn(road, a, b), cost: (x, y) => costOf(m, world, x, y, road) }, goal),
    bendOf: (world, g, road = roadOf(world), pin) =>
      bendLine(g, (pts, curve, path) => faults(m, world, pts, curve, path, road), pin, undefined, true),
    stubsOf: (world, at, toward, road = roadOf(world)) => stubsOn(road, at, toward),
    stubOf: (world, at, toward, road = roadOf(world)) => stubsOn(road, at, toward)[0]!,
  };
}

function drivableIn(m: Memo, world: World, x: number, y: number): boolean {
  let memo = m.drivables.get(world);
  if (!memo) m.drivables.set(world, (memo = new Map<number, boolean>()));
  const k = slot(x, y);
  let ok = memo.get(k);
  if (ok === undefined) memo.set(k, (ok = drive(m, world, x, y)));
  return ok;
}
/** Nichts darauf außer flacher Zierde; im Tor steht es selbst, offen begehbar; Schilf nur zur Not (`reedRoad`) */
const decoOk = (m: Memo, c: Cell, reed: boolean) =>
  !c.deco || m.spec.soft.has(c.deco) || !!c.gate || (reed && c.deco === 'reed');
function drive(m: Memo, world: World, x: number, y: number, reed = false, gate = m.spec.gate): boolean {
  if (!m.realms.has(world.realm(x, y))) return false;
  const c = world.cell(x, y) as Cell | undefined; // weit draußen gibt es kein Feld
  if (!c || (c.gate && c.gate !== gate)) return false;
  if (standHeight(world, [gate], x, y) === null) return false;
  if (c.plate || c.portal || c.garden || c.roof || c.ride || c.rail || c.stop || c.lane) return false;
  if (!decoOk(m, c, reed)) return false;
  return !stonesNear(world).has(key(x, y)) && !haltsNear(world).has(key(x, y));
}
const heightIn = (m: Memo, world: World, x: number, y: number) =>
  standHeight(world, [m.spec.gate], x, y) ?? world.cell(x, y).h;

function roadIn(m: Memo, world: World): Road {
  let r = m.roads.get(world);
  if (!r) m.roads.set(world, (r = { ok: (x, y) => drivableIn(m, world, x, y), h: (x, y) => heightIn(m, world, x, y) }));
  return r;
}
function lichtungRoadIn(m: Memo, world: World, gate: GateId): Road {
  let byGate = m.lichtungRoads.get(world);
  if (!byGate) m.lichtungRoads.set(world, (byGate = new Map<GateId, Road>()));
  let r = byGate.get(gate);
  if (!r) {
    const memo = new Map<number, boolean>();
    const ok = (x: number, y: number) => {
      if (world.realm(x, y) !== 'lichtung') return false;
      const k = slot(x, y);
      let v = memo.get(k);
      if (v === undefined) memo.set(k, (v = drive(m, world, x, y, false, gate)));
      return v;
    };
    byGate.set(gate, (r = { ok, h: (x, y) => standHeight(world, [gate], x, y) ?? world.cell(x, y).h }));
  }
  return r;
}
function reedRoadIn(m: Memo, world: World): Road {
  let r = m.reedRoads.get(world);
  if (!r) {
    const memo = new Map<number, boolean>();
    const ok = (x: number, y: number) => {
      if (drivableIn(m, world, x, y)) return true;
      const k = slot(x, y);
      let v = memo.get(k);
      if (v === undefined) memo.set(k, (v = world.cell(x, y).deco === 'reed' && drive(m, world, x, y, true)));
      return v;
    };
    m.reedRoads.set(world, (r = { ok, h: (x, y) => heightIn(m, world, x, y) }));
  }
  return r;
}
const stepsOn = (road: Road, a: Point, b: Point) =>
  road.ok(...a) && road.ok(...b) && Math.abs(road.h(...a) - road.h(...b)) <= 1;
function wideOn(m: Memo, world: World, x: number, y: number, road: Road): boolean {
  if (!road.ok(Math.round(x), Math.round(y))) return false;
  const w = m.spec.width;
  for (let i = 0; i < 4; i++) {
    const [cx, cy] = [Math.round(x + (i & 1 ? w : -w)), Math.round(y + (i & 2 ? w : -w))];
    if (!road.ok(cx, cy) && !world.cell(cx, cy).garden) return false;
  }
  return true;
}
/**
 * Kosten eines Schritts auf (x, y) in Zehnteln: 10 je Feld, 4 mehr abseits der Wege (sein Weltpfad, Pfade seiner Welt,
 * Gang), und je näher ein Hindernis (Schachbrett 1, 2, 3), desto mehr (40, 20, 8): So hält es sich in der Mitte und
 * fährt in weitem Bogen um einen Baum am Weg (wie der Traktor)
 */
function costOf(m: Memo, world: World, x: number, y: number, road: Road): number {
  let memo = costs.get(road);
  if (!memo) costs.set(road, (memo = new Map<number, number>()));
  const k = slot(x, y);
  let c = memo.get(k);
  if (c === undefined) memo.set(k, (c = costHere(m, world, x, y, road) + (road.extra?.(x, y) ?? 0)));
  return c;
}
function costHere(m: Memo, world: World, x: number, y: number, road: Road): number {
  const c = world.cell(x, y);
  const cost = 10 + (c.way === m.spec.gate || c.ground === 'path' || c.gate ? 0 : 4);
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
/** Stellen der Linie `pts` (von Punkt zu Punkt, je 0,25 Felder), an denen es nicht samt Breite auf befahrbarem Boden ist */
function badAlong(m: Memo, world: World, pts: readonly Point[], road: Road): number[] {
  const bad: number[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i]!, pts[i + 1]!];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      if (!wideOn(m, world, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, road)) {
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
function faults(m: Memo, world: World, pts: readonly Point[], curve: Curve, path: readonly Point[], road: Road) {
  const bad = badAlong(m, world, pts, road);
  for (let s = 0; s <= curve.length; s += 0.25) {
    const p = curve.at(s);
    if (!wideOn(m, world, p.x, p.y, road)) bad.push(nearestOf(pts, p.x, p.y));
  }
  path.forEach((p, i) => {
    if (i && !(cheb(p, path[i - 1]!) === 1 && stepsOn(road, path[i - 1]!, p))) bad.push(nearestOf(pts, ...p));
  });
  return bad;
}
/** Die geraden Stücke am Platz `at` (`stubsOf` in `Ground`) */
function stubsOn(road: Road, at: Point, toward: Point): Point[][] {
  const aim = Math.atan2(toward[1] - at[1], toward[0] - at[0]);
  const turn = ([dx, dy]: readonly [number, number]) =>
    Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aim), Math.cos(Math.atan2(dy, dx) - aim)));
  const out: Point[][] = [];
  for (const d of [...AROUND].sort((x, y) => turn(x) - turn(y))) {
    const cells: Point[] = [at];
    for (let i = 1; i <= STUB; i++) cells.push([at[0] + d[0] * i, at[1] + d[1] * i]);
    const ok = cells.every(
      (p, i) =>
        !i ||
        (stepsOn(road, cells[i - 1]!, p) &&
          (!d[0] ||
            !d[1] ||
            (stepsOn(road, cells[i - 1]!, [p[0], cells[i - 1]![1]]) &&
              stepsOn(road, cells[i - 1]!, [cells[i - 1]![0], p[1]])))),
    );
    if (ok) out.push(cells);
  }
  return out.length ? out : [[at]];
}

const stoneSets = new WeakMap<World, Set<string>>();
/** Klangsteine samt Nachbarn: Dort fährt kein Bodenfahrzeug vorbei (je Welt einmal, für alle gleich) */
function stonesNear(world: World): Set<string> {
  let s = stoneSets.get(world);
  if (!s)
    stoneSets.set(world, (s = new Set([...world.stones.values()].flatMap((p) => padOf(p).map((q) => key(...q))))));
  return s;
}
const haltSets = new WeakMap<World, Set<string>>();
/**
 * Halte anderer Fahrzeuge auf der Lichtung, die nicht im Feld liegen (je Welt einmal, für alle gleich): der Stellplatz
 * des Glutballons am Portalstein (`portalStand`, `STANDS`, 3 × 3) und Sitz und Feld davor des Schlittens
 * (`sledOnLichtung`). Dort fährt kein Bodenfahrzeug durch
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

/**
 * Stelle im Bild je Feld für die Fahr-Engine (`RideRoute.seen`, `paced` im Bogen-Modul): in engen Kurven gestreckt, so
 * dreht es sich je Bild höchstens um `TURN`. `ease`: über so viele Felder fährt es sanft an und hält sanft, dabei bremst
 * es gleichmäßig in den Halt wie der Zug (`even`, `arriveRamp`; #217 Aufgabe 1, geerbter Punkt aus #210 J1)
 */
export const paced = (c: Curve, arcs: readonly number[], slow: readonly number[], ease?: number): number[] =>
  pacedOn(c, arcs, slow, 0, FRAME_STEP, ease, 0, true);
/**
 * Enge Kurven als Fortschritt auf der Strecke (`sharpAt` im Bogen-Modul); ein Körper, keine Deichsel. `wide`: erst Bögen
 * enger als so viele Felder (Halbmesser) zählen (ohne: `WIDE` des Bogen-Moduls)
 */
export const sharpAt = (c: Curve, arcs: readonly number[], wide?: number): number[] => sharpOn(c, arcs, 0, wide);
