// Fülle am Boden der Lava-Welt (Aufgabe 18 „Rand sichtbar, Boden lebendig“, #96; Plan docs/games/lavawelt.md) – rein und
// deterministisch, nach dem Muster der Füllung der Wolkenwelt (worlds/wolken/mitwachsen-wolken-fill.ts): Was weich
// leuchtet, steht fest neben den Wegen (Glutblumen, Bernsteinsteine, kleine Dampflöcher; vor der Suche, was man erreicht,
// je für sich mit allen acht Nachbarn frei, so stellt keins einen Durchgang zu). Was begehbar ist, leuchtet nie (Regel
// „nichts Begehbares glüht“) und liegt flach darunter: Farn, Grasbüschel, Moospolster, Basaltkiesel, ganz zuletzt nach
// Wohnplätzen und Wohnorten der Tiere (so würfelt es nichts neu). An Bett, Wegen und Seeufer dichter, in weichen
// Flecken. Frei bleiben Garten, Mündung, Halte, Brückenköpfe, Spielorte, die Dinge von Wetter und Licht, Lieblingsorte
// der Tiere und alles, was der Grundriss freihält (`keep`); nie auf Krustensaum, Lava, Brücke oder Ring. Teil des
// Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Fülle am Boden)

import { hash, rand01, valueNoise } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA, type Spot } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell, Deco } from '../../mitwachsen-cell';
import { organSpots, slidePath } from './mitwachsen-lava-spielorte-place';

type At = (u: number, o: number) => Point;
/** Ein Feld des Grundrisses, so weit die Fülle es braucht (`PlanCell` in mitwachsen-lava.ts, hereingereicht: ohne Kreis der Importe) */
export type Planned = { u: number; o: number; kind: string; keep?: true; lane?: number };
const key = (x: number, y: number) => `${x},${y}`;
const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const RING = [...STEPS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const F = LAVA.fill;

/** Die Dinge der Fülle: fest und weich leuchtend bzw. dampfend, oder flach und begehbar */
export const GLOW_DECOS = ['glutblume', 'bernstein', 'dampfloch'] as const satisfies readonly Deco[];
export const FLAT_DECOS = ['lavafarn', 'lavamoos', 'lavakiesel'] as const satisfies readonly Deco[];
const FILL: ReadonlySet<Deco | null> = new Set<Deco | null>([...GLOW_DECOS, ...FLAT_DECOS]);
/** Ist das Ding auf dem Feld Fülle am Boden (nur Bild)? */
export const isFill = (c: Pick<Cell, 'deco'>) => FILL.has(c.deco);

/** Kann man auf dem Feld stehen? */
const stand = (c: Cell | undefined): c is Cell =>
  !!c && !c.solid && !c.gate && c.ground !== 'water' && c.ground !== 'lava';

/** Freier Boden der Lava-Welt: nichts darauf, kein Saum, keine Brücke, kein Ring, kein Garten, kein Halt */
export const bare = (c: Cell | undefined): c is Cell =>
  stand(c) &&
  c.region === 'lava' &&
  !c.deco &&
  !c.crust &&
  !c.color && // Moospolster im Ockergras (Nachtrag „Lücken aus der Abnahme“) bleiben frei
  !c.garden &&
  !c.roof &&
  !c.lane &&
  !c.portal &&
  !c.stop &&
  c.note === undefined;

/**
 * Mitten der Sperrliste [quer, vom Tor weg] mit Radius: Mündung, Klangstein des Tors, Halte von Glutballon, Drehkran
 * und Stapftopf samt Zahlensteinen, Brückenköpfe beider Enden und Glutsteine, Spielorte, Geysirsteine, Glutbäume,
 * Blubberschlamm, Lieblingsorte der Tiere
 */
function shutList(plan: Iterable<Planned>): [number, number, number][] {
  const k = F.keep;
  const out: [number, number, number][] = [[0, 1, k.mouth]];
  const add = (list: readonly Spot[], r: number) => list.forEach(([u, o]) => out.push([u, o, r]));
  add([LAVA.gateStone, ...LAVA.geysers, ...LAVA.trees, LAVA.nest, LAVA.mud], k.thing);
  add([LAVA.balloon.at, LAVA.crane.at, LAVA.crane.halt, LAVA.topf.halt], k.halt);
  add(LAVA.topf.stones, k.play);
  add(
    LAVA.bridges.flatMap((b) => [b.from, b.to]),
    k.head,
  );
  const organ = organSpots();
  add([...LAVA.play.numpath, ...LAVA.play.cairns, ...slidePath(), ...organ.steps.map((s) => s.at)], k.play);
  add(
    organ.pipes.map((s) => s.at),
    k.play,
  );
  add(LAVA.play.kuller, k.halt); // die Kullerglut rollt zwei Felder zur Seite
  add(
    LAVA.animals.map((a) => a.at),
    k.haunt,
  );
  for (const c of plan) if (c.kind === 'switch') out.push([c.u, c.o, k.head]);
  return out;
}

/** Felder der Lava-Welt, auf die Fülle darf: [quer, vom Tor weg], Feld der Karte; fern der Sperrliste und des Gartens */
function openSpots(plan: readonly Planned[], at: At, bed: Point): { u: number; o: number; p: Point }[] {
  const shut = shutList(plan);
  const out: { u: number; o: number; p: Point }[] = [];
  for (const c of plan) {
    if (c.keep || c.kind !== 'floor' || c.lane !== undefined) continue;
    if (shut.some(([u, o, r]) => Math.hypot(c.u - u, c.o - o) <= r)) continue;
    const p = at(c.u, c.o);
    if (Math.hypot(p[0] - bed[0], p[1] - bed[1]) <= F.keep.garden) continue;
    out.push({ u: c.u, o: c.o, p });
  }
  return out;
}

/** Abstand vom Bett (Felder der Karte), ab dem es nicht mehr „am Bett“ ist */
const NEAR_BED = F.keep.garden + 7;

/** Abstände (Schritte zu Fuß) von den Feldern `from` über begehbare Felder (eine Stufe hinauf, hinab immer) */
function distances(from: readonly Point[], map: ReadonlyMap<string, Cell>): Map<string, number> {
  const dist = new Map<string, number>();
  const queue = from.filter(([x, y]) => stand(map.get(key(x, y))));
  for (const p of queue) dist.set(key(...p), 0);
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    const c = map.get(key(x, y))!; // nur Felder, auf denen man steht, kommen in die Liste
    const d = dist.get(key(x, y))!;
    for (const [dx, dy] of STEPS) {
      const k = key(x + dx, y + dy);
      const n = map.get(k);
      if (dist.has(k) || !stand(n) || n.h - c.h > 1 || n.region !== 'lava') continue;
      dist.set(k, d + 1);
      queue.push([x + dx, y + dy]);
    }
  }
  return dist;
}

/**
 * Ein kürzester Weg vom Bett zum Ziel `to` rückwärts über die Abstände `dist`: von den kürzesten der, der der geraden
 * Linie am nächsten bleibt (so läuft das Kind). Ist das Ziel selbst fest, endet der Weg am nächsten Feld daneben
 */
function wayTo(to: Point, bed: Point, dist: ReadonlyMap<string, number>): Point[] {
  const start = [to, ...RING.map(([dx, dy]): Point => [to[0] + dx, to[1] + dy])]
    .filter((p) => dist.has(key(...p)))
    .sort((a, b) => dist.get(key(...a))! - dist.get(key(...b))!)[0];
  if (!start) return [];
  const [vx, vy] = [to[0] - bed[0], to[1] - bed[1]];
  const off = ([x, y]: Point) => {
    const t = Math.max(0, Math.min(1, ((x - bed[0]) * vx + (y - bed[1]) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(x - bed[0] - t * vx, y - bed[1] - t * vy);
  };
  const way: Point[] = [start];
  for (let p = start, d = dist.get(key(...start))!; d > 0; d--) {
    const next = STEPS.map(([dx, dy]): Point => [p[0] + dx, p[1] + dy])
      .filter((n) => dist.get(key(...n)) === d - 1)
      .sort((a, b) => off(a) - off(b))[0];
    if (!next) break;
    way.push((p = next));
  }
  return way;
}

/** Ziele der Wege des Kinds [quer, vom Tor weg]: Mündung, Brückenköpfe, Halte, Spielorte, Wetter, Klangstein */
const wayTargets = (): Spot[] => [
  [0, 1],
  ...LAVA.bridges.flatMap((b) => [b.from, b.to]),
  LAVA.balloon.at,
  LAVA.crane.halt,
  LAVA.topf.halt,
  LAVA.play.organ.at,
  ...LAVA.play.cairns,
  LAVA.play.slide[0]!,
  LAVA.play.kuller[0]!,
  LAVA.play.kuller[3]!,
  ...LAVA.geysers,
  LAVA.nest,
  LAVA.mud,
  LAVA.gateStone,
  LAVA.lake.at,
];

/**
 * Die Wege des Kinds als "x,y": Bett → jedes Ziel (`wayTargets`), dazu `band` Felder ringsum (auch schräg). Dort steht
 * nichts Festes aus der Fülle
 */
export function waysOf(at: At, wake: readonly Point[], map: ReadonlyMap<string, Cell>, band = F.solid.band) {
  const dist = distances(wake, map);
  const bed = wake[0] ?? at(...LAVA.bed);
  const line = new Set<string>();
  const out = new Set<string>();
  for (const t of wayTargets())
    for (const [x, y] of wayTo(at(...t), bed, dist)) {
      line.add(key(x, y));
      for (let dy = -band; dy <= band; dy++) for (let dx = -band; dx <= band; dx++) out.add(key(x + dx, y + dy));
    }
  return { band: out, line, reach: dist };
}

/** Liegt Krustensaum höchstens `r` Felder (Chebyshev) neben (x, y)? */
const shoreNear = (map: ReadonlyMap<string, Cell>, [x, y]: Point, r: number) => {
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) if (map.get(key(x + dx, y + dy))?.crust) return true;
  return false;
};

/** Ringsum frei: alle acht Nachbarn begehbarer Boden der Lava-Welt, nichts Festes, kein Saum, keine Plattform */
const roomy = (map: ReadonlyMap<string, Cell>, [x, y]: Point) =>
  RING.every(([dx, dy]) => {
    const n = map.get(key(x + dx, y + dy));
    return stand(n) && n.region === 'lava' && !n.crust && !n.portal;
  });

/** Welches feste Ding: am Bett meist Glutblumen; Dampflöcher bis `vents` */
function glowKind(seed: number, u: number, o: number, nearBed: boolean, vents: number): Deco {
  const r = rand01(seed, u, o, 192);
  if (!nearBed && r < 0.22 && vents < F.solid.vents) return 'dampfloch';
  return r < (nearBed ? 0.3 : 0.6) ? 'bernstein' : 'glutblume';
}

/**
 * Feste Fülle setzen (aus `buildLava`, nach Zuhause und Spielorten, vor der Suche, was man erreicht): Glutblumen,
 * Bernsteinsteine und Dampflöcher auf freiem Boden fern der Sperrliste und der Wege (`waysOf`), erreichbar, ringsum
 * frei, je `apart` Felder voneinander, bis `count`; am Bett, am Seeufer und am Rand der Wege zuerst (gewürfelt je Seed).
 * Liefert die Wege des Kinds für die flache Fülle
 */
export function placeGlow(
  seed: number,
  plan: readonly Planned[],
  at: At,
  wake: readonly Point[],
  map: Map<string, Cell>,
) {
  const bed = wake[0] ?? at(...LAVA.bed);
  const ways = waysOf(at, wake, map);
  const { count, apart } = F.solid;
  const cands = openSpots(plan, at, bed)
    .filter(({ p }) => bare(map.get(key(...p))) && ways.reach.has(key(...p)) && !ways.band.has(key(...p)))
    .map((s) => {
      const nearBed = Math.hypot(s.p[0] - bed[0], s.p[1] - bed[1]) <= NEAR_BED;
      const near = nearBed || shoreNear(map, s.p, 3);
      return { ...s, nearBed, rank: rand01(seed, s.u, s.o, 191) * (near ? 2.5 : 1) };
    })
    .sort((a, b) => b.rank - a.rank || a.u - b.u || a.o - b.o);
  const done: Point[] = [];
  let vents = 0;
  for (const s of cands) {
    if (done.length >= count) break;
    if (!roomy(map, s.p) || done.some((d) => Math.hypot(d[0] - s.p[0], d[1] - s.p[1]) < apart)) continue;
    const deco = glowKind(seed, s.u, s.o, s.nearBed, vents);
    if (deco === 'dampfloch') vents++;
    const c = map.get(key(...s.p))!; // aus `bare` oben
    map.set(key(...s.p), { ...c, deco, solid: true, note: hash(seed, s.u, s.o, 193) % 3 });
    done.push(s.p);
  }
  return ways.line;
}

/** Welches flache Ding: im Sand Kiesel und Gras, auf Basalt Kiesel, Farn und Moos, sonst (Gras, Moos) Farn und Gras */
function flatKind(seed: number, c: Cell, x: number, y: number): [Deco, number] {
  const r = rand01(seed, x, y, 203);
  const n = hash(seed, x, y, 204) % 2;
  if (c.ground === 'sand') return r < 0.45 ? ['lavakiesel', n] : r < 0.85 ? ['lavafarn', 1] : ['lavafarn', 0];
  if (c.ground === 'basalt')
    return r < 0.35 ? ['lavakiesel', n] : r < 0.6 ? ['lavafarn', 0] : r < 0.85 ? ['lavamoos', n] : ['lavafarn', 1];
  return r < 0.35 ? ['lavafarn', 1] : r < 0.65 ? ['lavamoos', n] : r < 0.9 ? ['lavafarn', 0] : ['lavakiesel', n];
}

/**
 * Flache Fülle setzen (ganz zuletzt in `buildLava`, nach den Wohnorten der Tiere): auf freiem Boden fern der Sperrliste
 * und des Gartens ein Anteil `share` der Felder, an den Wegen (`ways`, ein Feld daneben) und am Seeufer `near`-mal,
 * am Bett `bed`-mal so dicht, in weichen Flecken (`patch`). Liefert, wie viele Felder es wurden
 */
export function adornLava(
  seed: number,
  plan: readonly Planned[],
  at: At,
  bed: Point,
  ways: ReadonlySet<string>,
  map: Map<string, Cell>,
): number {
  const { share, near, bed: atBed, patch } = F.flat;
  let n = 0;
  for (const { p } of openSpots(plan, at, bed)) {
    const c = map.get(key(...p));
    if (!bare(c)) continue;
    const [x, y] = p;
    const byWay = RING.some(([dx, dy]) => ways.has(key(x + dx, y + dy)));
    const home = Math.hypot(x - bed[0], y - bed[1]) <= NEAR_BED;
    const close = home ? atBed : byWay || shoreNear(map, p, 2) ? near : 1;
    const chance = share * close * (0.3 + 1.4 * valueNoise(seed + 205, x, y, patch));
    if (rand01(seed, x, y, 206) >= chance) continue;
    const [deco, note] = flatKind(seed, c, x, y);
    map.set(key(x, y), { ...c, deco, note });
    n++;
  }
  return n;
}
