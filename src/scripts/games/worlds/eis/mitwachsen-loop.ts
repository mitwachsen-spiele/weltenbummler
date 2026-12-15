// Die Runde der Schneeraupe im Gletschertal (Issue 54) – rein und deterministisch: eine geschlossene Strecke nördlich
// vom Schneebett, einmal um das Tal. Sie wird je Tal gesucht, nach allem Gewürfelten und nach dem Rodelberg
// (mitwachsen-kessel.ts): seit #197 H1 zuerst rund um eine Ellipse (mitwachsen-loop-round.ts), sonst wie bis dahin von
// Punkt zu Punkt einer Ellipse der günstigste Weg über erlaubte Felder, danach geglättet. Es weichen nur
// Tannen, Eisblöcke und Schneewehen; umfahren werden Seen, Eisberg, Rodelberg, Rutschspur, Wiese, Plattformen, die
// Strecke des Schlittens und alles, was nie weicht (Schneehaufen, Kristalle, Fischkisten, Eiszapfen, samt einem Feld
// Abstand). Die Runde berührt sich nirgends selbst: Jedes ihrer Felder grenzt an genau zwei andere. Gelingt das in einem
// Tal nicht, gibt es dort keine Runde und keine Schneeraupe. Ihr Halt (das erste Feld, dem Bett am nächsten) trägt
// `Cell.stop` `'raupe'`, alle Felder `Cell.ride` `'raupe'`: Daraus findet das Fahrzeug die Runde wieder (`loopOf`).
// Neben ihr weichen Tannen (`clearBeside`) und ebnet sich der Schnee (mitwachsen-loop-level.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Schneeraupe“)

import type { Point } from '../../../../data/games/mitwachsen';
import { CAT_LOOP } from '../../../../data/games/worlds/eis/mitwachsen-kessel';
import type { Cell } from '../../mitwachsen-cell';
import type { World } from '../../mitwachsen-world';
import { fromKey } from '../../../../lib/games/chunks';
import { key } from './mitwachsen-flood';
import { levelBeside } from './mitwachsen-loop-level';
import { KEEP_WIDE, SHAPES, roundLoop, simple, smoothLoop, type Ok, type Roomy } from './mitwachsen-loop-round';
import { blocked, cheapest, cleared } from './mitwachsen-sled-ground';

export { simple } from './mitwachsen-loop-round';

/** Kennung der Schneeraupe (`RIDES`) */
export const CAT = 'raupe';
const SIDES = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

/** So weit (Felder, Schachbrett) neben der Runde weichen Tannen samt Schneewehen (#188 F1) */
export const BAND = 2;
/** Was nie weicht: Die Runde hält ein Feld Abstand */
const kept = (c: Cell | undefined) =>
  !!c && (c.deco === 'snowheap' || c.deco === 'crystal' || c.deco === 'fishcrate' || c.deco === 'icicle');
/** Darf die Runde über dieses Feld? Schnee des Tals, höchstens mit Tanne, Eisblock oder Schneewehe */
const free = (c: Cell | undefined) =>
  !!c &&
  c.region === 'eis' &&
  !c.slide &&
  !c.garden &&
  !c.portal &&
  !c.ride &&
  !c.stop &&
  (blocked(c) || (c.ground === 'snow' && !c.solid && (!c.deco || c.deco === 'snowdrift')));

/**
 * Die Punkte der Ellipse (`CAT_LOOP`) als Felder der Welt; `at`: Feld für eine Lage (quer, längs) von der Mitte des Tals.
 * Der erste Punkt liegt dem Schneebett am nächsten
 */
export function ringOf(at: (u: number, v: number) => Point): Point[] {
  const { out, across, along, points } = CAT_LOOP;
  return Array.from({ length: points }, (_, i) => {
    const a = -Math.PI / 2 + (i / points) * 2 * Math.PI;
    return at(Math.round(across * Math.cos(a)), out + Math.round(along * Math.sin(a)));
  });
}

/**
 * Die Runde in die Karte bauen (`map`): zuerst rund (`roundLoop`, #197 H1), sonst durch die Punkte `ring` der Reihe nach
 * (der erste ist der Halt), je nur über Felder aus `wild` (wo das Tal nichts frei hält), nie über `shut` (Rodelberg,
 * Strecke und Platz des Schlittens). `at`: Feld für eine Lage (quer, längs) von der Mitte des Tals (wie bei `ringOf`).
 * Liefert die Felder der Runde als "x,y" (dort wohnt kein Tier); leer, wenn keine Runde Platz findet (dann bleibt
 * alles, wie es war)
 */
export function buildLoop(
  at: (u: number, v: number) => Point,
  wild: readonly { x: number; y: number }[],
  map: Map<string, Cell>,
  shut: ReadonlySet<string>,
): ReadonlySet<string> {
  const ring = ringOf(at);
  const open = new Set(wild.map(({ x, y }) => key(x, y)));
  const known = new Map<string, boolean>(); // je Feld einmal fragen: Die Suche fragt jedes viele Male
  const ok = (x: number, y: number) => {
    const k = key(x, y);
    let is = known.get(k);
    if (is === undefined) known.set(k, (is = allowed(x, y, k)));
    return is;
  };
  const allowed = (x: number, y: number, k: string) => {
    if (!open.has(k) || shut.has(k) || !free(map.get(k))) return false;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) if (kept(map.get(key(x + dx, y + dy)))) return false;
    return true;
  };
  const apart = (far: number, wide: number) => apartOf(ok, map, shut, far, wide);
  /** Erlaubt samt allen Feldern bis `r` ringsum: Dort gerät die Runde in keine Sackgasse (etwa am Ufer eines Sees) */
  const roomy = (x: number, y: number, r: number = CAT_LOOP.room) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!ok(x + dx, y + dy)) return false;
    return true;
  };
  const heights = new Map<string, number>();
  const height = (x: number, y: number) => {
    const k = key(x, y);
    let h = heights.get(k);
    if (h === undefined) heights.set(k, (h = cleared(map.get(k)!).h));
    return h;
  };
  // erst mit viel Abstand, dann mit weniger; je jede Ellipse; sonst von Punkt zu Punkt, wie ein Gummiband geglättet
  let path: Point[] | undefined;
  const tiers = [
    apart(KEEP_WIDE, KEEP_WIDE),
    apart(KEEP_WIDE, 1),
    apart(KEEP_WIDE, 0),
    apart(1, KEEP_WIDE),
    apart(1, 1),
    ok,
  ];
  for (const may of tiers) for (const shape of SHAPES) path ??= roundLoop(at, may, height, shape);
  if (!path) {
    const raw = stairLoop(ring, ok, roomy, map, height);
    path = raw && (smoothLoop(raw, ok, roomy, height) ?? raw);
  }
  if (!path || !simple(path)) return new Set();
  for (const [x, y] of path) {
    const was = map.get(key(x, y))!;
    // weicht eine Tanne, weichen auch ihre Schneewehen im Lee (rechts daneben)
    if (was.tree === 'snowpine')
      for (const lee of [1, 2]) {
        const n = map.get(key(x + lee, y));
        if (n?.deco === 'snowdrift') map.set(key(x + lee, y), { ...n, deco: null });
      }
    map.set(key(x, y), { ...cleared(was), deco: null, solid: false, tree: undefined, ride: CAT });
  }
  clearBeside(path, map, (k) => open.has(k) && !shut.has(k));
  levelBeside(path, map, (k) => open.has(k) && !shut.has(k));
  map.set(key(...path[0]!), { ...map.get(key(...path[0]!))!, stop: CAT });
  return new Set(path.map((p) => key(...p)));
}

/**
 * Darf die runde Linie über (x, y) (#197 H1)? Wo `ok` es erlaubt und bis `far` Felder (Schachbrett) nichts, was nie
 * weicht, und bis `wide` Felder weder Rodelberg, Strecke und Platz des Schlittens (`shut`) noch eine andere Spur oder
 * die Rutschspur: So legt sie sich in weitem Bogen darum, und ihr Bogen muss nicht über deren Ecken
 */
function apartOf(ok: Ok, map: ReadonlyMap<string, Cell>, shut: ReadonlySet<string>, far: number, wide: number): Ok {
  const known = new Map<string, boolean>();
  const near = (x: number, y: number) => {
    for (let dy = -KEEP_WIDE; dy <= KEEP_WIDE; dy++)
      for (let dx = -KEEP_WIDE; dx <= KEEP_WIDE; dx++) {
        const n = key(x + dx, y + dy);
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const c = map.get(n);
        if ((d <= far && kept(c)) || (d <= wide && (shut.has(n) || !!c?.ride || !!c?.slide))) return true;
      }
    return false;
  };
  return (x, y) => {
    const k = key(x, y);
    let is = known.get(k);
    if (is === undefined) known.set(k, (is = ok(x, y) && !near(x, y)));
    return is;
  };
}

/**
 * Die Runde von Punkt zu Punkt der Ellipse (`ring`, bis #197 H1 die einzige Art): jeder Punkt auf das nächste erlaubte
 * Feld mit Platz ringsum (`roomy`), dazwischen der günstigste Weg; ein Feld neben schon gelegter Runde ist für die
 * nächsten Stücke gesperrt (sie berührt sich nie). Undefined ohne Platz
 */
function stairLoop(
  ring: readonly Point[],
  ok: Ok,
  roomy: Roomy,
  map: Map<string, Cell>,
  height: (x: number, y: number) => number,
): Point[] | undefined {
  // jeder Punkt der Ellipse auf das nächste erlaubte Feld mit Platz ringsum
  const nearest = ([rx, ry]: Point): Point | undefined => {
    let best: { p: Point; d: number } | undefined;
    for (let dy = -CAT_LOOP.reach; dy <= CAT_LOOP.reach; dy++)
      for (let dx = -CAT_LOOP.reach; dx <= CAT_LOOP.reach; dx++) {
        const d = Math.hypot(dx, dy);
        if ((!best || d < best.d) && roomy(rx + dx, ry + dy)) best = { p: [rx + dx, ry + dy], d };
      }
    return best?.p;
  };
  const stops = ring.map(nearest).filter((p): p is Point => !!p); // ohne Platz (etwa mitten im See) fällt ein Punkt weg
  if (stops.length < CAT_LOOP.points - 3 || !ring[0] || !nearest(ring[0])) return undefined; // zu wenig Platz, oder keiner am Halt
  // Nur neben dem Feld, von dem das Stück ausgeht, und zuletzt neben dem Halt darf es liegen
  const on = new Set<string>();
  const path: Point[] = [];
  const same = ([ax, ay]: Point, x: number, y: number) => ax === x && ay === y;
  for (let i = 0; i < stops.length; i++) {
    const [from, to] = [stops[i]!, stops[(i + 1) % stops.length]!];
    const closing = i === stops.length - 1;
    const meets = (x: number, y: number) => same(from, x, y) || (closing && same(to, x, y));
    const no = (x: number, y: number) => {
      if (closing && same(to, x, y)) return false; // der Halt selbst: Hier schließt sich die Runde
      return (
        !ok(x, y) ||
        on.has(key(x, y)) ||
        SIDES.some(([dx, dy]) => on.has(key(x + dx, y + dy)) && !meets(x + dx, y + dy))
      );
    };
    const piece = cheapest(from, to, no, map, height);
    if (!piece) return undefined;
    for (const p of piece.slice(0, -1)) {
      path.push(p);
      on.add(key(...p));
    }
  }
  return path;
}

/**
 * Neben der Runde `path` weichen Tannen samt ihren Schneewehen im Lee bis `BAND` Felder weit, wo `may` (Feld "x,y") es
 * erlaubt (#188 F1): Dort holt der Bogen der Raupe aus (Mindesthalbmesser `ROUND`); bis dahin stand oft eine Tanne direkt
 * neben der Runde und machte ihn eng. Eisblöcke bleiben (sie sind auch Stufen von Eisbergen), ebenso eine Tanne, nach der
 * eine Stufe über eins frei läge
 */
export function clearBeside(path: readonly Point[], map: Map<string, Cell>, may: (k: string) => boolean) {
  const onLoop = new Set(path.map((p) => key(...p)));
  const near = new Set<string>();
  for (const [x, y] of path)
    for (let dy = -BAND; dy <= BAND; dy++) for (let dx = -BAND; dx <= BAND; dx++) near.add(key(x + dx, y + dy));
  for (const k of near) {
    const c = map.get(k);
    if (!c || onLoop.has(k) || !may(k) || c.tree !== 'snowpine' || !free(c)) continue;
    const [x, y] = fromKey(k);
    // nur, wo danach keine Stufe über eins zu einem Nachbarn entsteht (eine Tanne ist fest, ein freies Feld nicht)
    const steep = SIDES.some(([dx, dy]) => {
      const n = map.get(key(x + dx, y + dy));
      return !!n && !n.solid && n.ground !== 'water' && Math.abs(n.h - c.h) > 1;
    });
    if (steep) continue;
    for (const lee of [1, 2]) {
      const n = map.get(key(x + lee, y));
      if (n?.deco === 'snowdrift') map.set(key(x + lee, y), { ...n, deco: null });
    }
    map.set(k, { ...cleared(c), deco: null, solid: false, tree: undefined });
  }
}

const loops = new WeakMap<World, readonly Point[]>();
/**
 * Die Runde einer Welt in Reihe, vom Halt (`Cell.stop`) an im Uhrzeigersinn des Bilds, je Welt einmal gesucht; leer
 * ohne Eis-Welt oder ohne Runde
 */
export function loopOf(world: World): readonly Point[] {
  let found = loops.get(world);
  if (!found) loops.set(world, (found = trace(world)));
  return found;
}

function trace(world: World): Point[] {
  if (!world.spotsOf('eis').length) return [];
  const [bx, by] = world.homes.eis.bed;
  const r = CAT_LOOP.along;
  let start: Point | undefined;
  for (let y = by - r; y <= by + r && !start; y++)
    for (let x = bx - r; x <= bx + r && !start; x++) if (world.cell(x, y).stop === CAT) start = [x, y];
  if (!start) return [];
  const path: Point[] = [start];
  const seen = new Set([key(...start)]);
  for (let p: Point | undefined = start; p && path.length < 2000;) {
    const [x, y]: Point = p;
    p = SIDES.map(([dx, dy]): Point => [x + dx, y + dy]).find(
      (q) => world.cell(...q).ride === CAT && !seen.has(key(...q)),
    );
    if (p) {
      path.push(p);
      seen.add(key(...p));
    }
  }
  // im Bild im Uhrzeigersinn (y wächst nach unten: die Fläche nach der Schuhband-Formel ist dann positiv)
  let area = 0;
  path.forEach(([x, y], i) => {
    const [nx, ny] = path[(i + 1) % path.length]!;
    area += x * ny - nx * y;
  });
  return area >= 0 ? path : [start, ...path.slice(1).reverse()];
}
