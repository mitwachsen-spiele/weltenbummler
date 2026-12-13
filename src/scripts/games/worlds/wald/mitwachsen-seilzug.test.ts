// Der Seilzug am Riesenbaum und die begehbare Krone (#161 Aufgabe B3): Eintrag (Spielgerät zwischen zwei Halten
// übereinander, schwebt, Tempo wie Schlitten und Zug, Glitzi sitzt mit), Lage je Lage des Tors (Loch vor der Mitte der
// Vorderseite des Stamms, Boden frei und zu Fuß erreichbar, Galgen auf der Krone), die begehbare Krone (jedes Feld oben
// erreichbar, am Rand bleibt man stehen, nichts fällt), fahren (hinauf, oben aussteigen, herumlaufen, wieder hinunter;
// der Korb kommt zur Ebene der Figur; Tiere darunter stören nicht), Glitzi (im Korb auf dem Rand, oben neben dem Kind),
// Bild für Bild geschmeidig wie Zug und Schlitten (abgetastet je Bild, auch das leere Herbeifahren und gleich danach
// einsteigen), Bild in 2D und 3D (Loch und Galgen in der Krone, die Figur oben nicht unter dem Laub, oben in 2D in
// derselben Reihenfolge wie in 3D) und Töne (Pentatonik, leise, nichts im Takt).
// Ganze Welten: Seeds 1–20 (alle vier Lagen des Tors).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, animalId, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import {
  BAIL,
  SEILZUG_COLORS,
  SEILZUG_SPARE,
  WHEEL,
  gallowsBoxes,
  ropeStep,
  seilzugParts,
} from '../../../../data/games/worlds/wald/mitwachsen-seilzug-model';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { deckOrder, seenOf, wideRow } from '../../mitwachsen-crowns';
import { haltSight, parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import { withPillion, type RideAt, type RideBody } from '../../mitwachsen-ride-view';
import { vehiclesOf } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { FAHRT_PACK, PACKS, WALD_PACK, WOLKEN_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import {
  EASE,
  SEILZUG,
  SEILZUG_SPEC,
  STEPS,
  crownWalk,
  footSeats,
  liftOf,
  seilzug,
  seilzugRoute,
  shaftOf,
  topExits,
} from './mitwachsen-seilzug';
import { JUMP, SEILZUG_ID, seilzugBodies, seilzugFx, sweepPos } from './mitwachsen-seilzug-look';
import { crownCells, crownDeck, riesenBoxes, riesenCentre, waldWide } from './mitwachsen-wald-baum-look';
import { slideCells } from './mitwachsen-rutsche';
import { view } from './view-2d';
import { view3d } from './view-3d';
import { pack } from '.';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

const SEEDS = seedsFor(seedRange(1, 20), [1, 2, 9, 42]); // in der kurzen Stichprobe je eine Lage des Tors
const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f / 2, f, f * 2, f * 4]);
const penta = (f: number) => PENTA.some((p) => Math.abs(p - f) < 0.05);
const waldWorld = (seed: number) => worldOf(seed, [WALD_PACK]);
/** Höhe der Krone über dem Hügel: so weit zieht der Korb (Blöcke) */
const RISE = WALD.tree.crown.top;
/**
 * So viele Takte fährt er hinauf bzw. hinunter mindestens und höchstens (Phase `go`; gemessen: 18 Takte, 1,8 s, mit
 * sanftem Anziehen und Absetzen über die ganze kurze Strecke; die Höhe ist in jeder Welt gleich)
 */
const TRIP = [15, 22] as const;

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[], rules = RULES): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, rules);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach mitten am Tag in der Wald-Welt, die Figur am Bett, beim ersten Besuch (kein Eintrag im Spielstand) */
function awake(w: World): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.wald.bed;
  return { ...s0, sleeping: false, wokeAt: -1000, tick: 5000, player: { x, y: y + 1, dir: 's' } };
}

/** Die Figur unten vor dem Korb (vom Stamm weg), zu ihm schauend; Tiere in der Nähe gehen aus dem Weg */
function before(s: State, w: World): { s: State; dir: Dir } {
  const at = shaftOf(w)!.at;
  const animals = s.animals.filter((a) => a.aloft || a.buddy || cheb([a.x, a.y], at) > 2);
  return { s: { ...s, animals, player: { x: at[0], y: at[1] + 1, dir: 'n' } }, dir: 'n' };
}

/** Einsteigen (`dir` in den Korb) und fahren, bis die Figur ausgestiegen ist; `took`: Takte unterwegs (Phase `go`) */
function ride(s: State, w: World, dir: Dir, press = false): Run & { took: number } {
  let cur = run(s, w, [{ type: 'move', dir, fresh: true }]);
  const events = [...cur.events];
  let took = 0;
  for (let i = 0; i < 400 && (cur.s.ride || i === 0); i++) {
    const p = press && i > 22 && i % 3 === 0;
    if (cur.s.ride?.phase === 'go' && !p) took++;
    cur = run(cur.s, w, [p ? { type: 'move', dir: 'e', fresh: true } : TICK]);
    events.push(...cur.events);
  }
  return { s: cur.s, events, took };
}

/** Hinauf: unten vor dem Korb einsteigen und oben aussteigen */
function up(w: World, s = awake(w)): Run & { took: number } {
  const b = before(s, w);
  return ride(run(b.s, w, [TICK]).s, w, b.dir);
}

/** Richtung von `a` zum Nachbarfeld `b` */
const toward = (a: Point, b: Point): Dir => (b[0] > a[0] ? 'e' : b[0] < a[0] ? 'w' : b[1] > a[1] ? 's' : 'n');

/** Oben über die Felder der Krone von `s.player` nach `goal` gehen (Breitensuche über die Ebene), Schritt für Schritt */
function walkTo(s: State, w: World, goal: Point): Run {
  const deck = crownWalk(w)!;
  const from: Point = [s.player.x, s.player.y];
  const prev = new Map<string, Point | null>([[key(from), null]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length && !prev.has(key(goal)); i++)
    for (const [dx, dy] of Object.values(DIRS)) {
      const n: Point = [queue[i]![0] + dx, queue[i]![1] + dy];
      if (prev.has(key(n)) || !deck.cells.has(key(n))) continue;
      prev.set(key(n), queue[i]!);
      queue.push(n);
    }
  const path: Point[] = [];
  for (let p: Point | null | undefined = goal; p; p = prev.get(key(p))) path.unshift(p);
  let cur: Run = { s, events: [] };
  for (let i = 1; i < path.length; i++) {
    const r = run(cur.s, w, [{ type: 'move', dir: toward(path[i - 1]!, path[i]!), fresh: true }, TICK, TICK]);
    cur = { s: r.s, events: [...cur.events, ...r.events] };
  }
  return cur;
}

/** Was nach der Fahrt hinauf nicht stimmt: Ereignisse, Dauer, oben neben dem Loch, erste Fahrt gemerkt, Korb oben */
function upBad(w: World, top: Run & { took: number }): string[] {
  const bad: string[] = [];
  const ev = own(top.events).map((e) => e.what);
  for (const what of ['board', 'go', 'arrive', 'alight'] as const) if (!ev.includes(what)) bad.push(`ohne ${what}`);
  if (top.took < TRIP[0] || top.took > TRIP[1]) bad.push(`hinauf ${top.took} Takte`);
  if (top.s.deck?.ride !== SEILZUG || top.s.deck.z !== crownWalk(w)!.z) bad.push('nicht oben');
  if (key([top.s.player.x, top.s.player.y]) !== key(topExits(w)[0]!)) bad.push('nicht neben dem Loch');
  if (!ridden(top.s.packs, SEILZUG)) bad.push('erste Fahrt nicht gemerkt');
  if (top.s.docked?.[SEILZUG] !== 'out') bad.push('Korb danach nicht oben');
  return bad;
}

/** Oben an das Feld der Krone gehen, das am weitesten vom Loch liegt */
function wander(w: World, s: State): Run & { far: Point } {
  const at = seilzugRoute(w)!.stops.out;
  const far = [...crownWalk(w)!.cells]
    .map((k) => k.split(',').map(Number) as unknown as Point)
    .sort((p, q) => cheb(q, at) - cheb(p, at))[0]!;
  return { ...walkTo(s, w, far), far };
}

/** Was beim Herumlaufen oben nicht stimmt: Rand erreicht, immer oben, kein Tier unten gestört */
function wanderBad(there: Run & { far: Point }): string[] {
  const bad: string[] = [];
  if (key([there.s.player.x, there.s.player.y]) !== key(there.far)) bad.push('Rand nicht erreicht');
  if (there.s.deck?.ride !== SEILZUG) bad.push('unterwegs nicht mehr oben');
  if (there.events.some((e) => e.type === 'sing' || e.type === 'follow' || e.type === 'story')) bad.push('Tier unten');
  return bad;
}

/** Was nach der Fahrt hinunter nicht stimmt: Dauer, unten neben dem Korb vom Stamm weg, Korb unten */
function downBad(w: World, down: Run & { took: number }): string[] {
  const bad: string[] = [];
  const home = seilzugRoute(w)!.stops.home;
  if (down.took < TRIP[0] || down.took > TRIP[1]) bad.push(`hinunter ${down.took} Takte`);
  if (down.s.deck) bad.push('unten noch oben');
  if (cheb([down.s.player.x, down.s.player.y], home) !== 1) bad.push('nicht unten neben dem Korb');
  if (key([down.s.player.x, down.s.player.y]) !== key(footSeats(w)[0]!)) bad.push('nicht vom Stamm weg');
  if (down.s.docked?.[SEILZUG] !== 'home') bad.push('Korb danach nicht unten');
  return bad;
}

const own = (events: readonly GameEvent[]) => events.flatMap((e) => (e.type === 'ride' && e.id === SEILZUG ? [e] : []));

describe('Seilzug: Eintrag', () => {
  it('ein Spielgerät zwischen zwei Halten der Wald-Welt in `RIDES` (ohne Wimpel und Halt auf der Lichtung), Glitzi sitzt mit; Tempo so nah an Schlitten und Zug, wie es ohne Ruck geht, keine feste Dauer; Signal eindeutig, pentatonisch; im Paket', () => {
    expect(SEILZUG_SPEC).toMatchObject({ id: 'seilzug', gate: 'wald', ferry: true, perch: true, pace: 0.5 });
    // schneller als die Glitzerblase (das langsamste Fahrzeug), höchstens so schnell wie der Zug
    expect(SEILZUG_SPEC.pace).toBeGreaterThan(RIDES.find((r) => r.id === 'blase')!.pace!);
    expect(SEILZUG_SPEC.pace).toBeLessThanOrEqual(RIDES.find((r) => r.id === 'hoehle')!.pace!);
    expect(SEILZUG_SPEC.ticks[0]).toBeLessThan(10); // keine feste Dauer, die das Tempo erzwingt
    expect(SEILZUG_SPEC.out ?? SEILZUG_SPEC.pennant ?? SEILZUG_SPEC.loop ?? SEILZUG_SPEC.tunnel).toBeUndefined();
    expect(SEILZUG_SPEC.signal).toEqual([392, 587.33, 783.99]); // G4 → D5 → G5
    expect(SEILZUG_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(vehiclesOf([pack]).map((v) => v.spec.id)).toContain(SEILZUG);
    expect(pack.rules?.more).toContain(seilzug);
    expect(pack.sights!.map((x) => x.id)).toContain(`halt:${SEILZUG}`);
  });

  it('Farben: Weidenkorb, Holz und Rinde; kein Aktionsgold (Gold nur am Rand bis zur ersten Fahrt), kein Rot', () => {
    const all = [...Object.values(SEILZUG_COLORS).flat()];
    for (const c of all) {
      expect(c.toLowerCase()).not.toBe(ACTION_GOLD.toLowerCase());
      expect(parseInt(c.slice(1, 3), 16) - parseInt(c.slice(3, 5), 16)).toBeLessThan(60); // nie rot
    }
    const plain = seilzugParts({ rope: 1, rider: true });
    const gold = seilzugParts({ gold: true, rope: 1 });
    expect(plain.some((p) => p[6] === GOLD.side || p[7] === GOLD.top)).toBe(false);
    expect(gold.filter((p) => p[6] === GOLD.side)).toHaveLength(4); // nur der Rand
  });
});

describe('Seilzug: Lage', () => {
  it('in den Seeds des Laufs liegen alle vier Lagen des Tors (der Wald im Norden, Osten, Süden, Westen)', () => {
    const outs = new Set(
      seedsFor(seedRange(1, 20), [1, 2, 9, 42]).map((s) => key(waldWorld(s).gates.get('wald')!.out)),
    );
    expect(outs.size).toBe(4);
  });

  it.each(SEEDS)(
    'Seed %i: das Loch vor der Mitte der Vorderseite des Stamms, unter der Krone; der Boden frei, auf dem Hügel und vom Bett zu Fuß erreichbar; der Pfosten über dem Stamm',
    (seed) => {
      const w = waldWorld(seed);
      const s = shaftOf(w)!;
      const c = riesenCentre(w)!;
      const bad: string[] = [];
      if (!s) throw new Error('kein Seilzug');
      const [x, y] = s.at;
      if (y !== c[1] + WALD.tree.trunk / 2) bad.push('nicht vor der Vorderseite');
      if (x !== c[0] - 1 && x !== c[0]) bad.push('nicht in der Mitte');
      if (w.cell(x, y - 1).deco !== 'riesenstamm') bad.push('nicht am Stamm');
      if (key(s.post) !== key([x, y - 1])) bad.push('Pfosten nicht über dem Stamm');
      const cell = w.cell(x, y);
      if (cell.deco || cell.solid || cell.perch || cell.h !== c[2]) bad.push('Boden nicht frei');
      const relCells = new Set(crownCells(w.gates.get('wald')!.out).map(([u, v]) => key([c[0] + u, c[1] + v])));
      if (!relCells.has(key(s.at))) bad.push('nicht unter der Krone');
      const reach = new Set(reachable(w, [], w.homes.wald.wake[0]!).map(key));
      if (!reach.has(key(s.at))) bad.push('zu Fuß nicht erreichbar');
      // die Warteplätze unten und die Felder zum Aussteigen: frei, nah, erreichbar
      const seats = footSeats(w);
      if (seats.length < 4) bad.push(`nur ${seats.length} Plätze unten`);
      for (const p of seats) if (!reach.has(key(p)) || cheb(p, s.at) > 3) bad.push(`Platz ${key(p)}`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: die begehbare Krone: alle Felder unter dem Dach außer Loch und Pfosten, auf der ebenen Oberseite; jedes Feld oben erreichbar; oben drei Felder zum Aussteigen',
    (seed) => {
      const w = waldWorld(seed);
      const s = shaftOf(w)!;
      const deck = crownWalk(w)!;
      const flat = crownDeck(w)!;
      expect(deck.z).toBe(flat.z);
      expect(deck.z - s.floor).toBeCloseTo(RISE, 9);
      expect(deck.cells.size).toBe(flat.cells.length - 2);
      expect(deck.cells.has(key(s.at))).toBe(false);
      expect(deck.cells.has(key(s.post))).toBe(false);
      for (const p of flat.cells)
        if (key(p) !== key(s.at) && key(p) !== key(s.post)) expect(deck.cells.has(key(p))).toBe(true);
      const exits = topExits(w);
      expect(exits).toHaveLength(3);
      for (const p of exits) expect(cheb(p, s.at)).toBe(1);
      // erreichbar: von den Feldern am Loch über Nachbarfelder der Ebene jedes Feld
      const seen = new Set(exits.map(key));
      const queue = [...exits];
      for (let i = 0; i < queue.length; i++)
        for (const [dx, dy] of Object.values(DIRS)) {
          const n: Point = [queue[i]![0] + dx, queue[i]![1] + dy];
          if (seen.has(key(n)) || !deck.cells.has(key(n))) continue;
          seen.add(key(n));
          queue.push(n);
        }
      expect(seen.size).toBe(deck.cells.size);
    },
  );

  it('ohne Wald-Welt gibt es keinen Seilzug (keine Strecke, keine Krone zum Laufen, keine Körper)', () => {
    const w = worldOf(1, []);
    expect(shaftOf(w)).toBeNull();
    expect(crownWalk(w)).toBeNull();
    expect(seilzugRoute(w)).toBeUndefined();
    expect(seilzugBodies(initialState(w), w, AT)).toEqual([]);
  });
});

describe('Seilzug: Strecke', () => {
  it('ein Feld, übereinander: unten der Halt `home`, oben `out`; die Höhe als sichtbarer Weg (gleichmäßig 0 bis 3,6), sanft über die halbe Strecke; schwebt', () => {
    const w = waldWorld(1);
    const r = seilzugRoute(w)!;
    const s = shaftOf(w)!;
    expect(r.path).toHaveLength(STEPS + 1);
    for (const p of r.path) expect(key(p)).toBe(key(s.at));
    expect(r.stops).toEqual({ home: s.at, out: s.at });
    expect(r.air).toBe(true);
    expect(r.ease).toBe(EASE);
    expect(r.seen![0]).toBe(0);
    expect(r.seen!.at(-1)).toBeCloseTo(RISE, 9);
    expect(r.deck).toBe(crownWalk(w));
    expect(liftOf(w, 0, 'out')).toBe(0);
    expect(liftOf(w, STEPS, 'out')).toBeCloseTo(RISE, 9);
    expect(liftOf(w, 0, 'home')).toBeCloseTo(RISE, 9);
    expect(liftOf(w, STEPS / 2, 'home')).toBeCloseTo(RISE / 2, 9);
  });
});

describe('Seilzug: vom ersten Besuch an', () => {
  it('ohne Eintrag im Spielstand steht der Korb unten am Stamm (mit goldenem Rand); sein Halt lockt bis zur ersten Fahrt', () => {
    const w = waldWorld(1);
    const s = awake(w);
    const r = seilzugRoute(w)!;
    expect(parked(SEILZUG_SPEC, r, s, w)?.end).toBe('home');
    const [basket] = seilzugBodies(s, w, AT);
    expect(basket).toMatchObject({ id: SEILZUG_ID, x: r.stops.home[0], y: r.stops.home[1], z: shaftOf(w)!.floor });
    expect(basket!.key).toContain(':10'); // goldener Rand, ohne Kind
    expect(basket!.aloft).toBeUndefined();
    const sight = haltSight(seilzug);
    expect(sight.cells(w, s)).toEqual([r.stops.home]);
    const done = up(w).s;
    expect(sight.done?.(done)).toBe(true);
  });
});

describe('Seilzug: fahren', () => {
  it.each(seedsFor(seedRange(1, 8), [1, 2, 9, 42]))(
    'Seed %i: unten einsteigen, hinauf, oben neben dem Loch auf die Krone aussteigen; herumlaufen; zurück in den Korb, hinunter, unten aussteigen; auch bei Druck; die erste Fahrt gemerkt',
    (seed) => {
      const w = waldWorld(seed);
      const b = before(awake(w), w);
      const top = ride(run(b.s, w, [TICK]).s, w, b.dir, true);
      const there = wander(w, top.s);
      const back = walkTo(there.s, w, topExits(w)[0]!);
      const down = ride(back.s, w, toward(topExits(w)[0]!, seilzugRoute(w)!.stops.out));
      expect([...upBad(w, top), ...wanderBad(there), ...downBad(w, down)], `Seed ${seed}`).toEqual([]);
    },
  );

  it('oben am Rand bleibt die Figur stehen (sanft anstoßen), nichts fällt: von jedem Randfeld jeder Schritt hinaus (außer auf das Startbrett der Baumrutsche)', () => {
    const w = waldWorld(2);
    const deck = crownWalk(w)!;
    const top = up(w).s;
    const board = key(slideCells(w)[0]!); // dort steigt man auf die Rutsche (#168 Aufgabe C4, mitwachsen-rutsche.test.ts)
    let rims = 0;
    for (const k of deck.cells) {
      const p = k.split(',').map(Number) as unknown as Point;
      for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
        const n: Point = [p[0] + dx, p[1] + dy];
        if (deck.cells.has(key(n)) || key(n) === key(shaftOf(w)!.at) || key(n) === board) continue;
        rims++;
        const r = run({ ...top, player: { x: p[0], y: p[1], dir } }, w, [{ type: 'move', dir, fresh: true }]);
        expect(key([r.s.player.x, r.s.player.y])).toBe(k);
        expect(r.s.deck?.ride).toBe(SEILZUG);
        expect(r.events.some((e) => e.type === 'bump')).toBe(true);
      }
    }
    expect(rims).toBeGreaterThan(60);
  });

  it('oben stören Tiere darunter nicht (kein Singen, kein Folgen), die Aktionstaste ruft nur; unten unter der Figur bleibt ein Tier, wie es ist', () => {
    const w = waldWorld(1);
    const top = up(w).s;
    const [x, y] = [top.player.x, top.player.y];
    const deck = crownWalk(w)!;
    const next = (['s', 'e', 'w', 'n'] as Dir[]).find((d) => deck.cells.has(key([x + DIRS[d][0], y + DIRS[d][1]])))!;
    const [tx, ty] = [x + DIRS[next][0], y + DIRS[next][1]];
    const a = { ...top.animals.find((t) => t.mode === 'wander')!, x: tx, y: ty, rest: 99 };
    const s = { ...top, animals: [...top.animals.filter((t) => t.id !== a.id), a] };
    const moved = run(s, w, [{ type: 'move', dir: next, fresh: true }]);
    expect([moved.s.player.x, moved.s.player.y]).toEqual([tx, ty]); // darüber hinweg
    expect(moved.events.some((e) => e.type === 'sing' || e.type === 'follow' || e.type === 'aside')).toBe(false);
    const called = run(moved.s, w, [{ type: 'action' }]);
    expect(called.events.map((e) => e.type)).toEqual(['call']);
    expect(called.s.met).toEqual(moved.s.met);
  });

  it('oben in den ersten 2 s wieder aussteigen: zurück auf die Krone, nicht hinunter', () => {
    const w = waldWorld(1);
    const r = seilzugRoute(w)!;
    const top = up(w).s;
    const exit = topExits(w)[0]!;
    const seated = run(top, w, [{ type: 'move', dir: toward(exit, r.stops.out), fresh: true }, TICK]).s;
    expect(seated.ride?.phase).toBe('seated');
    expect(seated.deck?.ride).toBe(SEILZUG); // noch oben, bis es losgeht
    const off = run(seated, w, [{ type: 'move', dir: toward(r.stops.out, exit), fresh: true }]);
    expect(off.s.ride).toBeUndefined();
    expect([off.s.player.x, off.s.player.y]).toEqual(exit);
    expect(off.s.deck?.ride).toBe(SEILZUG);
  });

  it('der Korb kommt zur Ebene der Figur: unten nah am Stamm holt er sie herab, oben nah am Loch zieht er leer hinauf; weit weg bleibt er', () => {
    const w = waldWorld(1);
    const r = seilzugRoute(w)!;
    const b = before(awake(w), w);
    const upThere = { ...b.s, docked: { [SEILZUG]: 'out' as const } };
    const called = run(upThere, w, [TICK]);
    expect(called.s.docked?.[SEILZUG]).toBe('home');
    expect(own(called.events).map((e) => e.what)).toContain('appear');
    // weit weg unten: Er bleibt oben
    const far = run({ ...upThere, player: { x: r.stops.home[0], y: r.stops.home[1] + 6, dir: 'n' } }, w, [TICK]);
    expect(far.s.docked?.[SEILZUG]).toBe('out');
    // oben, der Korb unten (kommt heute nicht vor: oben ist der Korb immer da, `deck` und `docked` werden nicht
    // gespeichert; die Regel gilt trotzdem für beide Ebenen): Er zieht leer hinauf
    const top = up(w).s;
    const lowered = run({ ...top, docked: { [SEILZUG]: 'home' as const } }, w, [TICK]);
    expect(lowered.s.docked?.[SEILZUG]).toBe('out');
    // ein Halt auf der anderen Ebene antwortet nicht: Antippen tut nichts, hineinlaufen stößt nur an
    const tap = run(upThere, w, [{ type: 'move', dir: 'n', tap: true, ride: SEILZUG }]);
    expect(tap.s.ride).toBeUndefined();
    const bump = run(upThere, w, [{ type: 'move', dir: b.dir, fresh: true }]);
    expect(bump.s.ride).toBeUndefined();
    expect([bump.s.player.x, bump.s.player.y]).toEqual([b.s.player.x, b.s.player.y]);
    expect(bump.events.some((e) => e.type === 'bump')).toBe(true);
  });

  it('Antippen des Korbs steigt ein, unten wie oben; ein anderes Fahrzeug oben antippen tut nichts', () => {
    const w = waldWorld(1);
    const b = before(awake(w), w);
    const tap = run(b.s, w, [TICK, { type: 'move', dir: 's', tap: true, ride: SEILZUG }]);
    expect(tap.s.ride?.id).toBe(SEILZUG);
    const top = up(w).s;
    const tapTop = run(top, w, [{ type: 'move', dir: 's', tap: true, ride: SEILZUG }]);
    expect(tapTop.s.ride?.id).toBe(SEILZUG);
    const gondel = run(top, w, [{ type: 'move', dir: 's', tap: true, ride: 'krone' }]);
    expect(gondel.s.ride).toBeUndefined();
    expect(gondel.s.deck?.ride).toBe(SEILZUG);
  });

  it('folgende Tiere warten unten am Stamm und reihen sich oben nicht wieder ein; oben gibt es kein Bett (die Aktionstaste schläft nicht)', () => {
    const w = waldWorld(1);
    const b = before(awake(w), w);
    const a = { ...b.s.animals.find((t) => t.mode === 'wander')!, x: b.s.player.x, y: b.s.player.y + 1 };
    const s0 = { ...b.s, animals: [...b.s.animals.filter((t) => t.id !== a.id), { ...a, mode: 'follow' as const }] };
    const s1 = { ...s0, followers: [a.id] };
    const top = ride(run(s1, w, [TICK]).s, w, b.dir).s;
    const waiting = top.animals.find((t) => t.id === a.id)!;
    expect(waiting.mode).toBe('wait');
    expect(cheb([waiting.x, waiting.y], shaftOf(w)!.at)).toBeLessThanOrEqual(3);
    const walked = walkTo(top, w, topExits(w)[1]!).s;
    expect(walked.animals.find((t) => t.id === a.id)!.mode).toBe('wait'); // oben reiht sich niemand ein
    const sleeping = step(walked, w, { type: 'action' }, undefined, undefined, RULES).state;
    expect(sleeping.sleeping).toBe(false); // oben gibt es kein Bett
    expect(sleeping.deck?.ride).toBe(SEILZUG);
  });
});

describe('Seilzug: Glitzi', () => {
  const GLITZI_RULES = [...PACKS, WOLKEN_PACK, pack];
  const DRACHE = animalId('wolken', 'drache');
  const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);

  it('Glitzi folgt, sie steigt ein: Er sitzt im Korb auf dem Rand (`aboard`, Platz `spare`); oben fliegt er neben ihr (nicht unten); unten landet er wieder', () => {
    const w = worldOf(1, [...PACKS, WOLKEN_PACK, WALD_PACK]);
    const b = before(awake(w), w);
    const spot: Point = [b.s.player.x + 1, b.s.player.y + 1];
    const d = {
      id: DRACHE,
      species: 'drache',
      x: spot[0],
      y: spot[1],
      dir: 's',
      mode: 'herald',
      home: { kind: 'region', region: 'wolken' },
      realm: 'wolken',
      spawn: spot,
      rest: 200,
      buddy: true,
      solo: true,
    } as unknown as State['animals'][number];
    const s0: State = {
      ...b.s,
      openGates: [...new Set([...b.s.openGates, 'wolken' as const])],
      packs: { ...b.s.packs, fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } },
      animals: [...b.s.animals, d],
    };
    let cur = run(s0, w, [TICK, { type: 'move', dir: b.dir, fresh: true }], GLITZI_RULES).s;
    expect(cur.ride?.id).toBe(SEILZUG);
    let going = 0;
    for (let i = 0; i < 60 && cur.ride; i++) {
      cur = run(cur, w, [TICK], GLITZI_RULES).s;
      if (cur.ride?.phase !== 'go') continue;
      going++;
      expect(glitzi(cur)).toMatchObject({ aboard: true, aloft: true });
      const body = seilzugBodies(cur, w, AT)[0]!;
      expect(body.spare).toBe(SEILZUG_SPARE);
      expect(body.seat).toBe(true);
    }
    expect(going).toBeGreaterThanOrEqual(TRIP[0]);
    expect(cur.deck?.ride).toBe(SEILZUG);
    // oben: Er fliegt neben ihr, auf ihrem Feld, ohne Platz im Korb, und zieht mit, wenn sie geht
    const after = run(cur, w, [TICK, TICK, TICK], GLITZI_RULES).s;
    expect(glitzi(after)).toMatchObject({ aloft: true, x: after.player.x, y: after.player.y });
    expect(glitzi(after)!.aboard).toBeUndefined();
    const walked = walkTo(after, w, topExits(w)[1]!).s;
    const flown = run(walked, w, [TICK], GLITZI_RULES).s;
    expect(glitzi(flown)).toMatchObject({ aloft: true, x: flown.player.x, y: flown.player.y });
    // im Bild über der Oberseite der Krone, neben der Figur
    const drawn = WOLKEN_PACK.view!.bodies!(flown, w, AT).find((x) => x.id === 'glitzi:flug');
    expect(drawn!.z).toBeGreaterThan(crownWalk(w)!.z + 1);
  });
});

describe('Seilzug: Bild', () => {
  /** Hinauf einsteigen und je Takt vier Bilder (alle 25 ms) des Korbs abtasten, bis sie ausgestiegen ist */
  function frames(w: World, s: State, dir: Dir) {
    let cur = run(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const out: { z: number; go: boolean }[] = [];
    for (let k = 0; k < 100 && cur.ride; k++) {
      for (const frac of [0, 0.25, 0.5, 0.75]) {
        const b = seilzugBodies(cur, w, { ...AT, frac }).find((x) => x.id === SEILZUG_ID)!;
        expect([b.x, b.y]).toEqual(shaftOf(w)!.at); // senkrecht am Seil
        out.push({ z: b.z, go: cur.ride.phase === 'go' });
      }
      cur = run(cur, w, [TICK]).s;
    }
    return { frames: out, s: cur };
  }

  /** Bilder unterwegs: kein Sprung, kein Ruck, so schnell wie Schlitten und Zug, sanft anziehen und absetzen */
  function smooth(zs: readonly number[]) {
    const steps = zs.slice(1).map((z, i) => Math.abs(z - zs[i]!));
    // je Bild (25 ms) höchstens gut 0,2 Blöcke; kein Ruck im Tempo: dieselbe Grenze wie Hebekran und Gondel (je Bild von
    // 50 ms höchstens 0,08 Blöcke mehr oder weniger als im Bild davor; das Tempo wechselt nur an den Takten)
    expect(Math.max(...steps)).toBeLessThan(0.25);
    const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
    expect(2 * Math.max(...jerk)).toBeLessThan(0.08);
    // längs dessen, was man sieht (die Höhe): so schnell, wie es ohne Ruck geht (gemessen 5,1 Blöcke je s), nie
    // schneller als Schlitten und Zug
    const top = Math.max(...steps) * 40;
    expect(top).toBeGreaterThanOrEqual(4.5);
    expect(top).toBeLessThanOrEqual(9);
    const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    expect(mean(steps.slice(0, 4)) * 40).toBeLessThan(0.45 * top);
    expect(mean(steps.slice(-4)) * 40).toBeLessThan(0.45 * top);
    expect(steps.filter((d) => d > 1e-6).length).toBeGreaterThan(30); // stufenlos, in vielen kleinen Schritten
  }

  it('Bild für Bild (wie Zug und Schlitten): hinauf und hinunter ohne Sprung und ohne Ruck, sanft anziehen und absetzen, die Höhe stufenlos', () => {
    const w = waldWorld(1);
    const s = shaftOf(w)!;
    const deck = crownWalk(w)!;
    const b = before(awake(w), w);
    const upward = frames(w, run(b.s, w, [TICK]).s, b.dir);
    const going = upward.frames.filter((f) => f.go).map((f) => f.z);
    expect(going[0]).toBeCloseTo(s.floor, 1);
    smooth(going);
    expect(Math.min(...going.slice(1).map((z, i) => z - going[i]!))).toBeGreaterThanOrEqual(-1e-9); // nur hinauf
    expect(upward.s.deck?.ride).toBe(SEILZUG);
    const atTop = seilzugBodies(upward.s, w, AT)[0]!;
    expect(atTop.z).toBeCloseTo(deck.z, 9);
    const exit = topExits(w)[0]!;
    const downward = frames(w, upward.s, toward(exit, s.at));
    const down = downward.frames.filter((f) => f.go).map((f) => f.z);
    smooth(down);
    expect(Math.max(...down.slice(1).map((z, i) => z - down[i]!))).toBeLessThanOrEqual(1e-9); // nur hinunter
    expect(seilzugBodies(downward.s, w, AT)[0]!.z).toBe(s.floor);
  });

  it('holt er das Kind auf der anderen Ebene ab, fährt er im Bild leer hin: Bild für Bild wie eine Fahrt; reduziert gleich dort', () => {
    const w = waldWorld(1);
    const s = shaftOf(w)!;
    const b = before(awake(w), w);
    const upThere = run({ ...b.s, docked: { [SEILZUG]: 'out' as const } }, w, [TICK]);
    const appear = own(upThere.events).find((e) => e.what === 'appear')!;
    expect(seilzugFx(appear)?.score.length).toBeGreaterThan(0); // ein leises Gleiten, und das Bild fährt ihn herbei
    const zs: number[] = [];
    for (let now = 1000; now < 4000; now += 25) zs.push(seilzugBodies(upThere.s, w, { ...AT, now })[0]!.z);
    expect(zs[0]).toBeCloseTo(s.floor + RISE, 1);
    const moving = zs.slice(0, zs.findIndex((z) => z === s.floor) + 1);
    smooth(moving);
    expect(zs.at(-1)).toBe(s.floor);
    expect(sweepPos(RISE, 1e6)).toBeUndefined();
    // bei reduzierter Bewegung gleich unten
    seilzugFx(appear);
    expect(seilzugBodies(upThere.s, w, { ...AT, now: 5000, reduced: true })[0]!.z).toBe(s.floor);
  });

  it('holt er das Kind ab, steigt es erst ein, wenn er im Bild angekommen ist: Bild für Bild vom Herbeifahren bis oben ohne Sprung', () => {
    const w = waldWorld(1);
    const s = shaftOf(w)!;
    const b = before(awake(w), w);
    let cur = run({ ...b.s, docked: { [SEILZUG]: 'out' as const } }, w, [TICK]);
    const appear = own(cur.events).find((e) => e.what === 'appear')!;
    seilzugFx(appear); // so meldet das Spiel dem Bild das Abholen (`rideFx`)
    const zs: number[] = [];
    const tried: string[] = [];
    let boardedAt = -1;
    for (let k = 0; k < 80 && (boardedAt < 0 || cur.s.ride); k++) {
      for (const frac of [0, 0.25, 0.5, 0.75])
        zs.push(seilzugBodies(cur.s, w, { ...AT, now: 1000 + (k + frac) * 100, frac })[0]!.z);
      // jeden Takt sofort hinein (ein neuer Druck), bis er sie aufnimmt
      const step = cur.s.ride ? [TICK] : [{ type: 'move', dir: b.dir, fresh: true } as Cmd, TICK];
      cur = run(cur.s, w, step);
      tried.push(...own(cur.events).map((e) => e.what));
      if (boardedAt < 0 && cur.s.ride) boardedAt = k;
    }
    // bis er unten ist, stößt jeder Druck ihn nur an (gedrosselt), dann steigt sie ein
    expect(tried.slice(0, tried.indexOf('board'))).toContain('nudge');
    expect(boardedAt).toBeGreaterThan(10);
    expect(sweepPos(RISE, boardedAt * 100)).toBeUndefined(); // im Bild schon angekommen
    expect(zs[0]).toBeCloseTo(s.floor + RISE, 1);
    expect(cur.s.deck?.ride).toBe(SEILZUG); // und oben ausgestiegen
    smooth(zs); // herab, warten, hinauf: kein Sprung, kein Ruck
    expect(Math.min(...zs)).toBe(s.floor);
  });

  it('bei reduzierter Bewegung in festen Bildern (`JUMP` Schritte)', () => {
    const w = waldWorld(1);
    const b = before(awake(w), w);
    let cur = run(run(b.s, w, [TICK]).s, w, [{ type: 'move', dir: b.dir, fresh: true }]).s;
    const zs = new Set<number>();
    for (let k = 0; k < 60 && cur.ride; k++) {
      for (const frac of [0, 0.5]) zs.add(seilzugBodies(cur, w, { ...AT, frac, reduced: true })[0]!.z);
      cur = run(cur, w, [TICK]).s;
    }
    expect(zs.size).toBeLessThanOrEqual(STEPS / JUMP + 2);
  });

  it('unterwegs steht das Kind im Korb, Glitzi auf dem Rand (Mitfahrer im Platz `spare`), das Seil reicht vom Bügel in die Rolle; oben kommt der Korb in 2D nach allen Reihen; kein Gold mehr', () => {
    const w = waldWorld(1);
    const s = shaftOf(w)!;
    const deck = crownWalk(w)!;
    for (const pos of [0, 2, 4, 6, 8]) {
      const st: State = {
        ...awake(w),
        ride: { id: SEILZUG, phase: 'go', at: 0, pos, speed: 0.6, to: 'out', feast: false, jingleAt: 0, greeted: [] },
        animals: [...awake(w).animals.map((a, i) => (i ? a : { ...a, aboard: true as const }))],
      };
      const body = seilzugBodies(st, w, AT)[0]!;
      expect(body.seat).toBe(true);
      expect(body.spare).toBe(SEILZUG_SPARE);
      expect(body.key).toMatch(/:01$/); // ohne Gold, mit Kind
      // das Seil endet in der Rolle: über ihrer Unterkante, höchstens an ihrer Oberkante
      const rope = Number(body.key.split(':')[2]);
      const end = body.z + BAIL + rope;
      expect(end).toBeGreaterThanOrEqual(deck.z + WHEEL.z - 1e-9);
      expect(end).toBeLessThanOrEqual(deck.z + WHEEL.z + WHEEL.h + 1e-9);
      expect(!!body.aloft).toBe(pos === 8 || body.z > deck.z - 0.6);
      if (pos === 0) expect(body.z).toBe(s.floor);
    }
    // der Mitfahrer sitzt auf dem Rand (`withPillion` rückt ihn an den Platz des Korbs)
    const st = {
      ...awake(w),
      ride: { id: SEILZUG, phase: 'go', at: 0, pos: 4, speed: 0.6, to: 'out', feast: false, jingleAt: 0, greeted: [] },
    } as State;
    const body = { ...seilzugBodies(st, w, AT)[0]!, spare: SEILZUG_SPARE };
    const rider: RideBody = {
      id: 'g',
      key: 'g',
      x: 0,
      y: 0,
      z: 0,
      dir: 's',
      parts: [[0, 0, 0, 1, 1, 1, '#8fe0c4']],
      pillion: true,
    };
    const sat = withPillion([body, rider]);
    expect(sat[0]!.parts.some((p) => p[2] >= SEILZUG_SPARE.z - 0.01 && p[6] === '#8fe0c4')).toBe(true);
    expect(ropeStep(0.01)).toBeGreaterThan(0);
  });

  it('Krone in 2D und 3D: ein Loch über dem Korb, kein Laub über dem Loch; der Galgen steht oben auf dem Pfostenfeld, seine Rolle mitten über dem Loch; Teile stecken nicht im Laub', () => {
    for (const seed of [1, 2, 9, 42]) {
      const w = waldWorld(seed);
      const s = shaftOf(w)!;
      const deck = crownWalk(w)!;
      const c = riesenCentre(w)!;
      const anchor: Point = [c[0] - WALD.tree.trunk / 2, c[1] + WALD.tree.trunk / 2 - 1];
      const boxes = waldWide(w, w.cell(...anchor), ...anchor)!;
      expect(boxes).not.toBeNull();
      // 3D baut dieselben Quader in das Stück dieses Felds (`decos` der 3D-Ansicht)
      const three =
        view3d.decos.riesenstamm!(w, w.cell(...anchor), ...anchor, { picked: {}, packs: {} } as never) ?? [];
      for (const b of boxes) expect(three).toContainEqual(b);
      const inHole = (b: (typeof boxes)[number]) =>
        b[0] < s.at[0] + 1 - 1e-6 &&
        b[0] + b[3] > s.at[0] + 1e-6 &&
        b[1] < s.at[1] + 1 - 1e-6 &&
        b[1] + b[4] > s.at[1] + 1e-6;
      const leaves = boxes.filter(
        (b) => b[8] === 'see' && b[2] < deck.z + 0.3 && b[2] + b[5] > c[2] + WALD.tree.crown.base - 0.4,
      );
      expect(leaves.filter(inHole), `Seed ${seed}`).toEqual([]); // offen bis zum Boden
      const gallows = gallowsBoxes(s.at[0], s.at[1], s.post[0], s.post[1], deck.z);
      for (const g of gallows) expect(boxes).toContainEqual(g);
      const wheel = gallows.at(-1)!;
      expect(wheel[0] + wheel[3] / 2).toBeCloseTo(s.at[0] + 0.5, 9);
      expect(wheel[1] + wheel[4] / 2).toBeCloseTo(s.at[1] + 0.5, 9);
      // der Galgen steht auf der Oberseite, nichts von ihm steckt im Laub
      for (const g of gallows) expect(g[2]).toBeGreaterThanOrEqual(deck.z - 1e-9);
    }
    // ohne Seilzug (Tests der Krone allein) wie vorher: kein Loch, kein Galgen
    expect(riesenBoxes(0, 0, 0).length).toBeLessThan(
      riesenBoxes(0, 0, 0, undefined, { hole: [-1, 3], post: [-1, 2] }).length + 5,
    );
  });

  it('oben auf der Krone liegt die Figur nicht unter Laub: 2D macht für sie kein Laub durchscheinend (sie kommt nach der Krone)', () => {
    const w = waldWorld(1);
    const top = up(w).s;
    const bodies = new Map([['player', { x: top.player.x, y: top.player.y, z: top.deck!.z, hop: 0 }]]);
    const sc = { bodies, rides: [], explored: () => true };
    expect(seenOf(top, sc, new Map())).toEqual([]);
    expect(seenOf({ ...top, deck: undefined }, sc, new Map())).toHaveLength(1);
    // 2D und 3D zeigen denselben Korb (die Körper kommen aus `bodies`, die 3D-Ansicht zeichnet sie gleich)
    const two = view.bodies!(top, w, AT).filter((b) => b.id === SEILZUG_ID);
    expect(two).toHaveLength(1);
    expect(two[0]!.aloft).toBe(true); // oben im Loch: nach allen Reihen
  });
});

describe('Seilzug: oben auf der Krone in 2D wie in 3D', () => {
  it('hinter dem Galgen kommt sein Pfosten in 2D nach der Figur (in 3D steht er vor ihr), davor nicht; an der Vorderkante die Birnen davor nach ihr; gezeichnet in der Reihe der Krone, nach allem darunter', () => {
    for (const seed of [1, 2, 9, 42]) {
      const w = waldWorld(seed);
      const s = shaftOf(w)!;
      const deck = crownWalk(w)!;
      const c = riesenCentre(w)!;
      const anchor: Point = [c[0] - WALD.tree.trunk / 2, c[1] + WALD.tree.trunk / 2 - 1];
      const boxes = waldWide(w, w.cell(...anchor), ...anchor)!;
      const wides = [{ row: wideRow(anchor[1], boxes), boxes }];
      const post = gallowsBoxes(s.at[0], s.at[1], s.post[0], s.post[1], deck.z)[1]!;
      const behind: Point = [s.at[0], s.at[1] - 2];
      expect(deck.cells.has(key(behind)), `Seed ${seed}`).toBe(true);
      const back = deckOrder(wides, { x: behind[0], y: behind[1], z: deck.z });
      // 3D: Der Pfosten steht weiter vorn (im Süden), über ihre Füße hinaus hoch, im selben Streifen
      expect(post[1]).toBeGreaterThan(behind[1] + 1);
      expect(post[0] < behind[0] + 0.7 && post[0] + post[3] > behind[0] + 0.3).toBe(true);
      expect(back.after, `Seed ${seed}`).toContainEqual(post);
      expect(back.row).toBe(wides[0]!.row); // nach der Krone und allem darunter
      // vor dem Loch steht nichts vom Galgen vor ihr
      const ahead = [1, 2, 3].map((d): Point => [s.at[0], s.at[1] + d]).find((p) => deck.cells.has(key(p)))!;
      const front = deckOrder(wides, { x: ahead[0], y: ahead[1], z: deck.z });
      expect(front.after).not.toContainEqual(post);
      // ganz vorn am Rand: die Birnen an der Vorderkante kommen nach ihr, Laub (Büschel) nicht
      const rim = [...deck.cells]
        .map((k) => k.split(',').map(Number) as unknown as Point)
        .filter(([x]) => x === ahead[0])
        .sort((p, q) => q[1] - p[1])[0]!;
      const edge = deckOrder(wides, { x: rim[0], y: rim[1], z: deck.z });
      expect(edge.after.some((q) => q[8] === 'glow')).toBe(true);
      expect(edge.after.some((q) => q[8] === 'see')).toBe(false);
    }
    // ohne Krone unter ihr: in ihrer eigenen Reihe, nichts danach
    expect(deckOrder([], { x: 3, y: 7.4, z: 5 })).toEqual({ row: 8, after: [] });
  });
});

describe('Seilzug: Töne', () => {
  const at = (what: Parameters<typeof seilzugFx>[0]['what']) =>
    seilzugFx({ type: 'ride', what, id: SEILZUG, x: 0, y: 0 });

  it('Signal beim Anziehen, Einsteigen, Winken, „Plopp“ beim Absetzen, Aussteigen; alles Pentatonik und leise; ein anderes Fahrzeug nicht', () => {
    for (const what of ['go', 'board', 'wave', 'arrive', 'alight', 'appear', 'nudge'] as const) {
      const fx = at(what)!;
      expect(fx.score.length, what).toBeGreaterThan(0);
      for (const [f, , , gain] of fx.score) {
        expect(penta(f), `${what} ${f}`).toBe(true);
        expect(gain).toBeLessThanOrEqual(0.05);
      }
    }
    expect(at('go')!.score.map((n) => n[0])).toEqual(SEILZUG_SPEC.signal);
    expect(at('shoo')!.score).toEqual([]); // er hält vor keinem Tier
    expect(seilzugFx({ type: 'ride', what: 'go', id: 'krone', x: 0, y: 0 })).toBeUndefined();
  });

  it('eine ganze Fahrt hinauf und hinunter: das Signal je Fahrt einmal beim Anziehen, unterwegs still (nichts im Takt); oben beim Laufen keine Töne des Seilzugs', () => {
    const w = waldWorld(1);
    const t = up(w);
    const whats = own(t.events).map((e) => e.what);
    expect(whats.filter((x) => x === 'go')).toHaveLength(1);
    expect(whats.filter((x) => x === 'wave' || x === 'stop' || x === 'tunnel')).toEqual([]);
    const walked = walkTo(t.s, w, topExits(w)[2]!);
    expect(own(walked.events)).toEqual([]);
  });
});
