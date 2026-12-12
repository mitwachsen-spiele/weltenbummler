// Der Weg des Traktors der Wald-Welt (#147 Aufgabe 7; Halte und Fahrzeug: mitwachsen-traktor.ts) – rein, ohne DOM:
// wo er fahren darf (`drivable`: auf der Lichtung, im Gang und in der Wald-Welt, begehbar mit offenem Tor im Spechtbaum,
// keine Torplatte, kein Portal, keine Wiese, nichts darauf außer flacher Zierde, kein Klangstein), die günstigsten Wege
// über die Felder (`treeFrom`, acht Nachbarn, lieber auf Wegen und in der Mitte zwischen Hindernissen, `costOf`), wie er
// die Treppe der Felder zu einem Bogen glättet (`bendOf`: zweimal das gleitende Mittel, Fenster `WINDOW`, wo es eng
// wird weich schmaler, Ecken gerundet mit `BEND`, Felder längs des Bogens), und wie schnell er wo fährt: in engen
// Kurven langsamer (`sharpAt` für `RideRoute.slow`, `paced` für `RideRoute.seen`), so dreht er sich je Bild höchstens
// um `TURN`, Anhänger wie Traktor.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Traktor)

import { cellsAlong, roundPath, type Curve } from '../../../../lib/games/curve';
import { Heap } from '../../../../lib/games/heap';
import { GAIT, dip } from '../../../../lib/games/ramp';
import type { GateId, Point } from '../../../../data/games/mitwachsen';
import { HITCH } from '../../../../data/games/worlds/wald/mitwachsen-traktor-model';
import type { Cell } from '../../mitwachsen-cell';
import type { RideRoute } from '../../mitwachsen-rider';
import { key } from '../../mitwachsen-ride-kit';
import { sledOnLichtung } from '../../mitwachsen-ride-sled';
import { STANDS, circleOf, portalStand } from '../../mitwachsen-ride-stand';
import { standHeight, type World } from '../../mitwachsen-world';

/** Der Bogen einer Strecke und je Feld die Stelle darauf (`cellsAlong`); das Bild liest ihn (`traktorBend`) */
export type Bend = { curve: Curve; arcs: readonly number[] };
const bends = new WeakMap<RideRoute, Bend>();
/** Der Bogen, dem die Strecke `r` folgt (undefined: keine Strecke des Traktors, weder Pendel noch Fahrt der Öffnung) */
export const traktorBend = (r: RideRoute): Bend | undefined => bends.get(r);
/** Merkt den Bogen `b` der Strecke `r` (für das Bild) */
export const rememberBend = (r: RideRoute, b: Bend): void => void bends.set(r, b);

/** Die Felder eines Platzes um `at` (3 × 3) */
export const padOf = ([x, y]: Point): Point[] => {
  const out: Point[] = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.push([x + dx, y + dy]);
  return out;
};

/** Halbmesser, mit dem die Ecken der geglätteten Linie zu Bögen werden (Felder); geht es so nicht, enger (`LAST_BEND`) */
export const BEND = 4;
const LAST_BEND = 0.35;
/** Halbe Breite des Fensters, mit dem er die Treppe der Felder glättet (zweimal das gleitende Mittel) */
export const WINDOW = 8;
/**
 * Wird das Fenster an einer Stelle schmaler, dann um so viel (Punkte), und weich bis so viele Punkte daneben: in kleinen
 * Schritten, so bleibt es an engen Stellen (eine Lücke im Felsring vor dem Tor, ein Gang zwischen Wiese und Dickicht) so
 * breit wie möglich und die Kurve weit
 */
const STEP = 0.25;
const EASE_WIN = 14;
/** So weit (Felder) reicht er quer zur Fahrt: Darunter muss überall befahrbarer Boden sein */
export const WIDTH = 0.3;
/** Das Tor, durch das er fährt */
export const GATE: GateId = 'wald';
/** Flache Zierde der Lichtung, über die er fährt (wie der Weltpfad, mitwachsen-worldpath.ts) */
export const SOFT: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>(['flower', 'fern', 'mushroom']);
/** So weit (Felder, Schachbrett) um den Weg herum sucht er höchstens */
export const BOX = 30;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Die acht Nachbarn: Die Wegsuche geht auch schräg, so liegt die Linie auf freiem Feld schon fast gerade */
export const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
const drivables = new WeakMap<World, Map<string, boolean>>();
/**
 * Darf er über (x, y) fahren? Auf der Lichtung, im Gang oder in der Wald-Welt, begehbar mit offenem Tor im Spechtbaum
 * (kein anderes Tor), keine Torplatte, kein Portal, keine Wiese, kein Unterstand, kein Gleis, kein Halt und keine
 * Schleife eines anderen Fahrzeugs (auch nicht die Halte, die nicht im Feld liegen, `haltsNear`), nichts darauf außer
 * flacher Zierde, kein Klangstein samt Nachbarn (je Welt gemerkt)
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
      const at = gate === GATE ? undefined : portalStand(world, gate);
      if (at) for (const q of circleOf(at)) s.add(key(...q));
    }
    for (const q of sledOnLichtung(world)?.halt ?? []) s.add(key(...q));
    haltSets.set(world, s);
  }
  return s;
}
function drive(world: World, x: number, y: number): boolean {
  const realm = world.realm(x, y);
  if (realm !== 'lichtung' && realm !== 'wald') return false;
  const c = world.cell(x, y) as Cell | undefined; // weit draußen gibt es kein Feld
  if (!c || (c.gate && c.gate !== GATE)) return false;
  if (standHeight(world, [GATE], x, y) === null) return false;
  if (c.plate || c.portal || c.garden || c.roof || c.ride || c.rail || c.stop || c.lane) return false;
  if (c.deco && !SOFT.has(c.deco) && !c.gate) return false; // im Tor steht das Tor selbst (`biggate`), offen begehbar
  return !stonesNear(world).has(key(x, y)) && !haltsNear(world).has(key(x, y));
}
/** Höhe, auf der er bei (x, y) fährt (mit offenem Tor) */
export const heightAt = (world: World, x: number, y: number) => standHeight(world, [GATE], x, y) ?? world.cell(x, y).h;
/**
 * Wo er fahren darf und wie hoch (`ok`, `h`), dazu Aufpreis je Feld (`extra`, in Zehnteln, wie `costOf`): das Pendel
 * fährt auf `drivable` (`roadOf`), die Fahrt der Öffnung von jedem Bett auch durch die Welt dieses Betts und über die
 * Baumscheibe (#147 Aufgabe 9, mitwachsen-traktor-tor.ts)
 */
export type Road = {
  ok(x: number, y: number): boolean;
  h(x: number, y: number): number;
  extra?(x: number, y: number): number;
};
const roads = new WeakMap<World, Road>();
/** Der Weg des Pendels in dieser Welt: `drivable`, Höhe mit offenem Tor im Spechtbaum (je Welt einmal) */
export function roadOf(world: World): Road {
  let r = roads.get(world);
  if (!r) roads.set(world, (r = { ok: (x, y) => drivable(world, x, y), h: (x, y) => heightAt(world, x, y) }));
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
 * Kosten eines Schritts auf (x, y) in Zehnteln: 10 je Feld, 4 mehr abseits der Wege (Weltpfad des Waldes, Waldweg,
 * Gang), und je näher ein Hindernis (Schachbrett 1, 2, 3), desto mehr (40, 20, 8): So hält er sich in der Mitte und
 * fährt in weitem Bogen um einen Baum am Weg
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
/** Rechteck [x0, x1, y0, y1], in dem eine Wegsuche bleibt */
export type Box = readonly [number, number, number, number];
/** Rechteck um die Punkte `ps`, `pad` Felder weiter */
export const boxOf = (ps: readonly Point[], pad: number): Box => [
  Math.min(...ps.map((p) => p[0])) - pad,
  Math.max(...ps.map((p) => p[0])) + pad,
  Math.min(...ps.map((p) => p[1])) - pad,
  Math.max(...ps.map((p) => p[1])) + pad,
];
/** Günstigste Wege ab einem Feld: wie weit (Kosten) und welcher Weg von dort zu `p` führt (leer ohne Weg) */
export type Tree = { cost(p: Point): number; to(p: Point): Point[] };
/**
 * Günstigste Wege ab `root` über befahrbare Felder (je Schritt einer der acht Nachbarn, schräg nur, wo beide Felder
 * daneben auch gehen: er schneidet keine Ecke), innerhalb `box`; mit `goal` nur bis dorthin
 */
export function treeFrom(world: World, root: Point, box: Box, goal?: Point, road = roadOf(world)): Tree {
  const [x0, x1, y0, y1] = box;
  const w = x1 - x0 + 1;
  const inside = (x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
  const id = (x: number, y: number) => (y - y0) * w + (x - x0);
  const n = w * (y1 - y0 + 1);
  const dist = new Float64Array(n).fill(Infinity);
  const prev = new Int32Array(n).fill(-1);
  const heap = new Heap();
  dist[id(...root)] = 0;
  heap.push(id(...root));
  const stop = goal && inside(...goal) ? id(...goal) : -1;
  while (heap.size) {
    const top = heap.pop();
    const i = top % n;
    const d = (top - i) / n;
    if (d > dist[i]!) continue;
    if (i === stop) break;
    const [x, y] = [x0 + (i % w), y0 + Math.floor(i / w)];
    for (const [dx, dy] of AROUND) {
      const [nx, ny] = [x + dx, y + dy];
      if (!inside(nx, ny) || !steps(world, [x, y], [nx, ny], road)) continue;
      if (dx && dy && !(steps(world, [x, y], [nx, y], road) && steps(world, [x, y], [x, ny], road))) continue;
      const j = id(nx, ny);
      const nd = d + Math.round(costOf(world, nx, ny, road) * (dx && dy ? Math.SQRT2 : 1));
      if (nd >= dist[j]!) continue;
      dist[j] = nd;
      prev[j] = i;
      heap.push(nd * n + j);
    }
  }
  const cost = (p: Point) => (inside(...p) ? dist[id(...p)]! : Infinity);
  return {
    cost,
    to(p) {
      if (cost(p) === Infinity) return [];
      const out: Point[] = [];
      for (let i = id(...p); i >= 0; i = prev[i]!) out.push([x0 + (i % w), y0 + Math.floor(i / w)]);
      return out.reverse();
    },
  };
}
/**
 * Die Treppe `g` geglättet: je Punkt zweimal das Mittel über `w` Punkte davor und danach; jenseits der Enden ist die
 * Treppe am Ende gespiegelt (punktsymmetrisch), so bleiben Anfang und Ende genau, und er fährt dort gerade an
 */
function smooth(g: readonly Point[], w: number): Point[] {
  const pass = (p: readonly Point[]): Point[] => {
    const n = p.length - 1;
    const at = (k: number): Point => {
      if (k >= 0 && k <= n) return p[k]!;
      const [a, b] = k < 0 ? [p[0]!, p[Math.min(n, -k)]!] : [p[n]!, p[Math.max(0, 2 * n - k)]!];
      return [2 * a[0] - b[0], 2 * a[1] - b[1]];
    };
    return p.map((_, i) => {
      let [sx, sy] = [0, 0];
      for (let k = i - w; k <= i + w; k++) [sx, sy] = [sx + at(k)[0], sy + at(k)[1]];
      return [sx / (2 * w + 1), sy / (2 * w + 1)];
    });
  };
  return pass(pass(g));
}
/**
 * Die Treppe `g` je Punkt so stark geglättet, wie `win` sagt (0 … `WINDOW`, auch gebrochen: zwischen den beiden
 * Glättungen daneben gemischt); `levels[w]` ist die Treppe mit Fenster w
 */
function blend(levels: readonly (readonly Point[])[], win: readonly number[]): Point[] {
  return win.map((w, i) => {
    const lo = Math.floor(w);
    const t = w - lo;
    const a = levels[lo]![i]!;
    const b = levels[Math.min(WINDOW, lo + 1)]![i]!;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  });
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
/** Index des Punkts von `pts`, der (x, y) am nächsten liegt */
function nearestOf(pts: readonly Point[], x: number, y: number): number {
  let best = 0;
  pts.forEach((p, i) => {
    if (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(pts[best]![0] - x, pts[best]![1] - y)) best = i;
  });
  return best;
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
 * Geschwungene Linie aus der Treppe `g`: geglättet (`smooth`), zu Bögen gerundet (`BEND`) und auf Felder gelegt
 * (`cellsAlong`). Wo er dabei samt Breite nicht auf befahrbarem Boden bliebe, wird das Fenster dort Schritt für Schritt
 * (`STEP`) schmaler (bis auf die Treppe selbst). `pin`: Um diesen Punkt ist das Fenster schmal (je zwei Punkte eins
 * mehr), dort bleibt die Linie auf der Treppe. Undefined, wenn es nicht geht
 */
export function bendOf(
  world: World,
  g: readonly Point[],
  road = roadOf(world),
  pin?: number,
): { curve: Curve; path: Point[]; arcs: number[] } | undefined {
  const levels = Array.from({ length: WINDOW + 1 }, (_, w) => smooth(g, w));
  // um den Punkt `pin` (die Mitte der Baumscheibe auf der Fahrt der Öffnung) kaum geglättet: Dort fährt er genau darüber
  const win = g.map((_, i) => (pin === undefined ? WINDOW : Math.min(WINDOW, Math.abs(i - pin) / 2)));
  const k = (p: Point) => key(...p);
  let radius = BEND;
  for (;;) {
    const pts = blend(levels, win);
    const curve = roundPath(pts, radius);
    const { path, arcs } = cellsAlong(curve);
    const bad = faults(world, pts, curve, path, road);
    if (!bad.length && k(path[0]!) === k(g[0]!) && k(path.at(-1)!) === k(g.at(-1)!)) return { curve, path, arcs };
    // um jede schlechte Stelle herum das Fenster weich schmaler: dort am meisten, nach `EASE_WIN` Punkten nicht mehr
    let changed = false;
    for (const i of new Set(bad))
      for (let j = Math.max(0, i - EASE_WIN); j <= Math.min(win.length - 1, i + 1 + EASE_WIN); j++) {
        const cut = STEP * Math.max(0, 1 - Math.abs(j - i) / (EASE_WIN + 1));
        if (win[j]! > 0 && cut > 0) {
          win[j] = Math.max(0, win[j]! - cut);
          changed = true;
        }
      }
    if (changed) continue;
    if (radius <= LAST_BEND) return undefined;
    radius = LAST_BEND; // schon überall so schmal wie nötig: die Ecken enger runden
  }
}
/** So weit (Felder längs des Bogens) misst er, wie stark der Bogen dreht: etwa ein Bild der Fahrt (50 ms bei 8 Feldern je s) */
const SPAN = 0.4;
/** Kurven mindestens so weit (Halbmesser, Felder) fährt er ohne langsamer zu werden; hat eine Strecke keine engere, nimmt er sie gleich */
export const WIDE = 4;
/** Vor und hinter einer engen Kurve wird er über so viele Felder weich langsamer und wieder schneller (`RideRoute.slow`) */
export const SLOW_WIDTH = 5;
/** So weit (Bogenmaß) dreht er sich je Bild höchstens; so weit fährt er je Bild bei vollem Tempo (8 Felder je s, 20 Bilder) */
export const TURN = 0.085;
const FRAME_STEP = 0.4;
/** Über so viele Felder um eine enge Stelle herum wird er weich langsamer (`paced`) */
const PACE_REACH = 6;
/**
 * Stelle im Bild je Feld für die Fahr-Engine (`RideRoute.seen`): die Länge längs des Bogens (`arcs`), in engen Kurven
 * gestreckt, so fährt er dort langsamer (die Engine regelt das Tempo je Feld nach `seen`, `gait`, höchstens um `GAIT`).
 * Je Feld so viel, dass er sich je Bild höchstens um `TURN` dreht, mit dem Langsamer an den engen Stellen (`slow`,
 * `dip`) zusammen; weich über `PACE_REACH` Felder ringsum. Das Bild liest die Lage weiter aus `arcs` (`traktorBend`)
 */
export function paced(c: Curve, arcs: readonly number[], slow: readonly number[]): number[] {
  const n = arcs.length - 1;
  const want = Array.from({ length: n }, (_, i) => {
    let turn = 0;
    // der Traktor fährt `HITCH` vor dem Anhänger: Auch wo er gerade dreht, hin wie zurück, fährt das Gespann langsam
    for (
      let s = Math.max(SPAN, arcs[i]! - SPAN - HITCH);
      s <= Math.min(c.length, arcs[i + 1]! + SPAN + HITCH);
      s += 0.1
    )
      turn = Math.max(turn, turnAt(c, s));
    const need = turn > 0 ? Math.min(1, TURN / ((turn / SPAN) * FRAME_STEP)) : 1; // Anteil des Tempos, den die Kurve erlaubt
    const g = Math.max(1 / GAIT, Math.min(1, need / dip(i + 0.5, slow, SLOW_WIDTH)));
    return 1 / g;
  });
  const near = want.map((_, i) => Math.max(...want.slice(Math.max(0, i - PACE_REACH), i + PACE_REACH + 1)));
  const soft = near.map((_, i) => {
    const part = near.slice(Math.max(0, i - PACE_REACH), i + PACE_REACH + 1);
    return part.reduce((a, b) => a + b, 0) / part.length;
  });
  const out = [0];
  for (let i = 0; i < n; i++) out.push(out[i]! + (arcs[i + 1]! - arcs[i]!) * soft[i]!);
  return out;
}
/** Drehung des Bogens über `SPAN` Felder bis zur Stelle `s` (Bogenmaß) */
function turnAt(c: Curve, s: number): number {
  const [p, q] = [c.at(s), c.at(Math.max(0, s - SPAN))];
  return Math.abs(Math.atan2(Math.sin(p.yaw - q.yaw), Math.cos(p.yaw - q.yaw)));
}
/** Engster Halbmesser des Bogens (Felder), gemessen über je `SPAN` Felder */
export function tightest(c: Curve): number {
  let turn = 0;
  for (let s = SPAN; s <= c.length; s += 0.1) turn = Math.max(turn, turnAt(c, s));
  return turn > 0 ? SPAN / turn : Infinity;
}
/**
 * Enge Kurven (Halbmesser unter `WIDE`) als Fortschritt auf der Strecke: jedes Feld, auf dem der Bogen dort liegt, auch
 * `HITCH` davor und dahinter (dort dreht der Traktor vor dem Anhänger), je zwei Felder eine Stelle; so bleibt er durch
 * die ganze Kurve langsam (`dip` nimmt die langsamste Stelle)
 */
export function sharpAt(c: Curve, arcs: readonly number[]): number[] {
  const index = (s: number) => {
    let i = 0;
    while (i + 1 < arcs.length && arcs[i + 1]! <= s) i++;
    return i;
  };
  const tight = new Set<number>();
  for (let s = SPAN; s <= c.length; s += 0.1)
    if (turnAt(c, s) > SPAN / WIDE)
      for (const d of [-HITCH, 0, HITCH]) tight.add(index(Math.max(0, Math.min(c.length, s + d))));
  const out: number[] = [];
  for (const i of [...tight].sort((a, b) => a - b)) if (!out.length || i - out.at(-1)! >= 2) out.push(i);
  return out;
}
