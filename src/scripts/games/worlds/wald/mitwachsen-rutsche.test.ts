// Die Baumrutsche vom Rand der Krone (#168 Aufgabe C4): Eintrag (nur bergab, Glitzi sitzt mit, Tempo wie der Seilzug,
// keine feste Dauer), Lage je Lage des Tors (gerade vom Randfeld der Krone nach außen, auf freiem Boden, nie auf einem
// Weg, weg von Seilzug, Gondel, Seil und Masten; das Laubkissen nah am Ringweg und zu Fuß erreichbar; seit #175
// Aufgabe D5 im weiten Bogen auf dem gemeinsamen Bogen-Modul, die Rinne als feines Modell längs des Bogens), die Form der Rinne
// (oben auf der Höhe der Krone, unten auf dem Kissen, nie bergauf, geschwungen), fahren (mit dem Seilzug hinauf, oben an
// den Rand, auf die Matte, hinab, unten aussteigen; in den ersten 2 s zurück auf die Krone; Antippen; unten antwortet sie
// sanft ohne Fahrt, Glitzi lockt nur oben zur Matte; oben gehört jeder andere Schritt dem Seilzug), Glitzi (neben dem Kind auf der Matte), Bild für Bild geschmeidig
// wie Seilzug, Zug und Schlitten (abgetastet je Bild), Bild in 2D und 3D (dieselben Quader je Feld, jedes Stück in seinem
// Feld, die Matte liegt auf der Rinne) und Töne (ein einziger, leise, pentatonisch).
// Ganze Welten: Seeds 1–20 (alle vier Lagen des Tors).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, animalId, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { MATT_SPARE, RUTSCHE_COLORS, mattParts } from '../../../../data/games/worlds/wald/mitwachsen-rutsche-model';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { bendFor, tightest } from '../../../../lib/games/bend';
import { BAND_TEXEL } from '../../../../lib/games/band-fine';
import { waldField } from './mitwachsen-gondel';
import { TAP_REACH, parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt } from '../../mitwachsen-ride-view';
import { vehiclesOf } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { FAHRT_PACK, PACKS, WALD_PACK, WOLKEN_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { kroneRoute } from './mitwachsen-gondel';
import { mastsOf } from './mitwachsen-gondel-seil-look';
import {
  BAUMRUTSCHE,
  BAUMRUTSCHE_SPEC,
  CUSHION,
  EASE,
  baumrutsche,
  footSeats,
  rimOf,
  rutscheRoute,
  slideBend,
  slideCells,
  slideZ,
  slideZAt,
} from './mitwachsen-rutsche';
import { slideSpots } from './mitwachsen-rutsche-place';
import {
  CHUTE,
  GRID,
  JUMP,
  RUTSCHE_ID,
  WHEE,
  chuteOf,
  mattAt,
  rutscheBodies,
  rutscheBoxes,
  rutscheFx,
} from './mitwachsen-rutsche-look';
import { SEILZUG, crownWalk, seilzugRoute, shaftOf, topExits } from './mitwachsen-seilzug';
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
/**
 * So viele Takte gleitet sie hinab mindestens und höchstens (Phase `go`; gemessen: 41 Takte, 4,1 s, sanft an- und
 * auslaufen über die ganze kurze Bahn; die Bahn ist in jeder Welt gleich)
 */
const TRIP = [35, 48] as const;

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

/** Richtung von `a` zum Nachbarfeld `b` */
const toward = (a: Point, b: Point): Dir => (b[0] > a[0] ? 'e' : b[0] < a[0] ? 'w' : b[1] > a[1] ? 's' : 'n');

/** Wach mitten am Tag in der Wald-Welt, beim ersten Besuch (kein Eintrag im Spielstand), die Figur am Bett */
function awake(w: World): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.wald.bed;
  return { ...s0, sleeping: false, wokeAt: -1000, tick: 5000, player: { x, y: y + 1, dir: 's' } };
}

/** Oben auf der Krone am Randfeld vor dem Startbrett, zu ihm schauend (wie nach der Fahrt mit dem Seilzug) */
function atRim(w: World, s = awake(w)): { s: State; dir: Dir } {
  const rim = rimOf(w)!;
  const dir = toward(rim, slideCells(w)[0]!);
  return { s: { ...s, player: { x: rim[0], y: rim[1], dir }, deck: { ride: SEILZUG, z: crownWalk(w)!.z } }, dir };
}

/** Auf die Matte (`dir` vom Randfeld) und hinab, bis die Figur ausgestiegen ist; `took`: Takte unterwegs (Phase `go`) */
function slide(s: State, w: World, dir: Dir, press = false, rules = RULES): Run & { took: number } {
  let cur = run(s, w, [{ type: 'move', dir, fresh: true }], rules);
  const events = [...cur.events];
  let took = 0;
  for (let i = 0; i < 400 && (cur.s.ride || i === 0); i++) {
    const p = press && i > 22 && i % 3 === 0;
    if (cur.s.ride?.phase === 'go' && !p) took++;
    cur = run(cur.s, w, [p ? { type: 'move', dir: 'n', fresh: true } : TICK], rules);
    events.push(...cur.events);
  }
  return { s: cur.s, events, took };
}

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

const own = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'ride' && e.id === BAUMRUTSCHE ? [e] : []));

/** Was nach der Fahrt hinab nicht stimmt: Ereignisse, Dauer, unten neben dem Kissen, nicht mehr oben, gemerkt */
function slideBad(w: World, done: Run & { took: number }): string[] {
  const bad: string[] = [];
  const ev = own(done.events).map((e) => e.what);
  for (const what of ['board', 'go', 'arrive', 'alight'] as const) if (!ev.includes(what)) bad.push(`ohne ${what}`);
  if (done.took < TRIP[0] || done.took > TRIP[1]) bad.push(`hinab ${done.took} Takte`);
  if (done.s.deck) bad.push('unten noch oben');
  if (done.s.ride) bad.push('noch auf der Matte');
  const end = rutscheRoute(w)!.stops.out;
  if (cheb([done.s.player.x, done.s.player.y], end) !== 1) bad.push('nicht neben dem Kissen');
  if (key([done.s.player.x, done.s.player.y]) !== key(footSeats(w)[0]!)) bad.push('nicht vom Baum weg');
  if (!ridden(done.s.packs, BAUMRUTSCHE)) bad.push('erste Fahrt nicht gemerkt');
  return bad;
}

const AT_DECO = { now: 0, reduced: false, picked: {}, packs: {} };

/** Stelle auf dem Bogen der Bahn, die dem Punkt (x, y) am nächsten liegt (fein abgetastet) */
function nearestArc(w: World, x: number, y: number): { s: number; d: number } {
  const c = slideBend(w)!.curve;
  let best = { s: 0, d: Infinity };
  for (let s = 0; s <= c.length; s += 0.01) {
    const q = c.at(s);
    const d = Math.hypot(q.x - x, q.y - y);
    if (d < best.d) best = { s, d };
  }
  return best;
}

/**
 * Was am Stück der Rutsche auf dem Feld `p` (Stelle `i` der Bahn) nicht stimmt: 2D und 3D verschieden, ein Quader mehr
 * als eine halbe Breite der Rinne neben seinem Feld (über den Rand darf die Rinne längs des Bogens, #175 D5), im Boden
 * oder über der Krone, Aktionsgold; auf der Rinne ohne Pfosten, wo sie hoch ist, ein Texel des Bodens nicht auf der
 * Kurve der Fahrt (an seiner Stelle des Bogens) oder neben dem Bogen
 */
function cellBad(w: World, path: readonly Point[], p: Point, i: number): string[] {
  const deck = crownWalk(w)!;
  const c = w.cell(...p);
  const bad: string[] = [];
  const two = view.decos[c.deco!]!(w, c, ...p, AT_DECO) ?? [];
  const three = view3d.decos[c.deco!]!(w, c, ...p, AT_DECO);
  if (!two.length || two !== three) bad.push(`Feld ${i}: 2D und 3D verschieden`);
  const edge = CHUTE.half + CHUTE.rail;
  for (const [x, y, z, bw, bd, bh, side] of two) {
    if (x < p[0] - edge || y < p[1] - edge || x + bw > p[0] + 1 + edge || y + bd > p[1] + 1 + edge)
      bad.push(`Feld ${i}: Quader ragt weit hinaus`);
    if (z < c.h - 1e-9) bad.push(`Feld ${i}: Quader im Boden`);
    if (z + bh > deck.z + CHUTE.railH + 1e-9) bad.push(`Feld ${i}: über der Krone`);
    if (side.toLowerCase() === ACTION_GOLD.toLowerCase()) bad.push('Aktionsgold');
  }
  if (i === path.length - 1 || i === 0) return bad;
  // auf dem Boden: ein Pfosten steht auf dem Feld, solange die Rinne hoch genug ist
  const posts = two.filter((b) => b[6] === RUTSCHE_COLORS.post[0] && Math.abs(b[2] - c.h) < 1e-9);
  if (i < 4 && !posts.length) bad.push(`Feld ${i}: kein Pfosten`);
  return [...bad, ...floorBad(w, i, two)];
}

/**
 * Die Matte liegt auf der Rinne: Die Oberseite jedes Texels des Bodens auf dem Feld `i` liegt im Raster auf der Kurve, die
 * auch die Fahrt liest, an seiner Stelle längs des Bogens, und höchstens eine halbe Breite des Bodens neben dem Bogen
 */
function floorBad(w: World, i: number, two: readonly Box[]): string[] {
  const bad: string[] = [];
  for (const b of two.filter((x) => x[6] === RUTSCHE_COLORS.chute[0])) {
    if (Math.abs(b[3] / BAND_TEXEL - Math.round(b[3] / BAND_TEXEL)) > 1e-9) bad.push(`Feld ${i}: nicht im Raster`);
    // die Mitte jeder Spalte (Quader quer zur Rinne) einzeln
    for (let k = 0; k < Math.round(b[3] / BAND_TEXEL); k++)
      for (let j = 0; j < Math.round(b[4] / BAND_TEXEL); j++) {
        const [cx, cy] = [b[0] - 0.5 + (k + 0.5) * BAND_TEXEL, b[1] - 0.5 + (j + 0.5) * BAND_TEXEL];
        const at = nearestArc(w, cx, cy);
        if (at.d > CHUTE.half + BAND_TEXEL) bad.push(`Feld ${i}: Boden neben dem Bogen (${at.d.toFixed(2)})`);
        const off = Math.abs(b[2] + b[5] - slideZAt(w, at.s));
        if (off > GRID + 1e-9) bad.push(`Feld ${i}: Rinne nicht auf der Kurve (${off.toFixed(3)})`);
      }
  }
  return bad;
}

describe('Baumrutsche: Eintrag', () => {
  it('nur bergab in der Wald-Welt (ohne Wimpel und Halt auf der Lichtung), Glitzi sitzt mit; Tempo wie der Seilzug, keine feste Dauer; Signal eindeutig, pentatonisch; im Paket vor dem Seilzug', () => {
    expect(BAUMRUTSCHE_SPEC).toMatchObject({ id: 'baumrutsche', gate: 'wald', slide: true, perch: true, pace: 0.5 });
    expect(BAUMRUTSCHE_SPEC.pace).toBe(RIDES.find((r) => r.id === SEILZUG)!.pace);
    expect(BAUMRUTSCHE_SPEC.pace).toBeGreaterThan(RIDES.find((r) => r.id === 'blase')!.pace!);
    expect(BAUMRUTSCHE_SPEC.pace).toBeLessThanOrEqual(RIDES.find((r) => r.id === 'hoehle')!.pace!);
    expect(BAUMRUTSCHE_SPEC.ticks[0]).toBeLessThan(10); // keine feste Dauer, die das Tempo erzwingt
    expect(
      BAUMRUTSCHE_SPEC.out ?? BAUMRUTSCHE_SPEC.pennant ?? BAUMRUTSCHE_SPEC.loop ?? BAUMRUTSCHE_SPEC.ferry,
    ).toBeUndefined();
    expect(BAUMRUTSCHE_SPEC.signal).toEqual([880, 659.25, 440]); // A5 → E5 → A4
    expect(BAUMRUTSCHE_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    // vor dem Seilzug: Oben gehört ihr ein Schritt auf ihr Startbrett, jeder andere dem Seilzug
    expect(vehiclesOf([pack]).map((v) => v.spec.id)).toEqual(['traktor', 'krone', BAUMRUTSCHE, SEILZUG]);
    expect(pack.rules?.more).toContain(baumrutsche);
    // Glitzi führt zur Matte, bis sie einmal gerutscht ist, aber nur oben auf der Krone: Unten steigt dort niemand ein,
    // dorthin führt der Korb des Seilzugs (sein Halt lockt unten)
    expect(pack.sights!.map((x) => x.id)).toContain(`halt:${BAUMRUTSCHE}`);
    const w = waldWorld(1);
    const sight = pack.sights!.find((x) => x.id === `halt:${BAUMRUTSCHE}`)!;
    expect(sight.cells(w, awake(w))).toEqual([]);
    expect(sight.cells(w, atRim(w).s)).toEqual([slideCells(w)[0]]);
    expect(sight.cells(w, { ...atRim(w).s, deck: { ride: 'krone', z: 9 } })).toEqual([]); // eine andere Ebene
    const lift = pack.sights!.find((x) => x.id === `halt:${SEILZUG}`)!;
    expect(lift.cells(w, awake(w)).length).toBe(1);
    expect(sight.done?.({ ...awake(w), packs: { fahrt: { baumrutsche: { stage: 'offen' } } } })).toBe(true);
  });

  it('Farben: Holz, Rinde, Moos und Laub; kein Aktionsgold (Gold nur am Rand der Matte bis zur ersten Fahrt), kein Rot', () => {
    for (const c of Object.values(RUTSCHE_COLORS).flat()) {
      expect(c.toLowerCase()).not.toBe(ACTION_GOLD.toLowerCase());
      expect(parseInt(c.slice(1, 3), 16) - parseInt(c.slice(3, 5), 16)).toBeLessThan(60); // nie rot
    }
    const plain = mattParts({ rider: true });
    const gold = mattParts({ gold: true });
    expect(plain.some((p) => p[6] === GOLD.side || p[7] === GOLD.top)).toBe(false);
    expect(gold.filter((p) => p[6] === GOLD.side)).toHaveLength(2); // nur die beiden Polster der Matte
  });
});

describe('Baumrutsche: Lage', () => {
  it.each(SEEDS)(
    'Seed %i: vom Randfeld der Krone nach außen im weiten Bogen (die ersten zwei Felder gerade); Startbrett und Rinne fest, das Kissen begehbar und zu Fuß erreichbar, nah am Ringweg; nie auf einem Weg; weg von Seilzug, Gondel und Masten',
    (seed) => {
      const w = waldWorld(seed);
      const path = slideCells(w);
      const deck = crownWalk(w)!;
      const bad: string[] = [];
      if (path.length < slideSpots().length - 3) throw new Error(`keine Rutsche in Seed ${seed}`);
      const rim = rimOf(w);
      if (!rim || !deck.cells.has(key(rim))) bad.push('Randfeld nicht auf der Krone');
      const d = [path[1]![0] - path[0]![0], path[1]![1] - path[0]![1]];
      path.forEach((p, i) => {
        const c = w.cell(...p);
        // die Felder unter dem Bogen (#175 D5): je ein Schritt in x oder y, die ersten zwei in der Richtung vom Randfeld
        if (i && Math.abs(p[0] - path[i - 1]![0]) + Math.abs(p[1] - path[i - 1]![1]) !== 1) bad.push(`Sprung bei ${i}`);
        if (i === 1 && (p[0] - path[0]![0] !== d[0] || p[1] - path[0]![1] !== d[1])) bad.push('nicht gerade vom Rand');
        if (deck.cells.has(key(p))) bad.push(`Feld ${i} unter der Krone`);
        if (c.trail || c.ground === 'path') bad.push(`Feld ${i} auf einem Weg`);
        if (i < path.length - 1 && (!c.solid || c.deco !== 'baumrutsche' || c.note !== i))
          bad.push(`Feld ${i} nicht fest`);
      });
      const end = path.at(-1)!;
      const cushion = w.cell(...end);
      if (cushion.deco !== 'rutschkissen' || cushion.solid) bad.push('Kissen nicht begehbar');
      const reach = new Set(reachable(w, [], w.homes.wald.wake[0]!).map(key));
      if (!reach.has(key(end))) bad.push('Kissen zu Fuß nicht erreichbar');
      // nah am Ringweg: höchstens drei Felder bis zum nächsten Feld Weg
      let near = 99;
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++)
          if (w.cell(end[0] + dx, end[1] + dy).trail) near = Math.min(near, cheb([0, 0], [dx, dy]));
      if (near > 3) bad.push(`Ringweg ${near} Felder weg`);
      // weg vom Seilzug, von Runde und Station der Gondel und von den Masten des Seils
      const shaft = shaftOf(w)!;
      if (path.some((p) => cheb(p, shaft.at) < 5 || cheb(p, shaft.post) < 5)) bad.push('am Seilzug');
      const gondel = kroneRoute(w)!;
      if (path.some((p) => [...gondel.on].some((k) => cheb(p, k.split(',').map(Number) as unknown as Point) < 3)))
        bad.push('an der Gondel');
      if (path.some((p) => mastsOf(w).some((m) => cheb(p, m.at) < 3))) bad.push('an einem Mast');
      // unten zum Aussteigen: freie, erreichbare Felder gleich neben dem Kissen
      const seats = footSeats(w);
      if (seats.length < 4) bad.push(`nur ${seats.length} Plätze unten`);
      if (cheb(seats[0]!, end) !== 1) bad.push('erster Platz nicht neben dem Kissen');
      for (const p of seats) if (!reach.has(key(p))) bad.push(`Platz ${key(p)} nicht erreichbar`);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('ohne Wald-Welt gibt es keine Rutsche (keine Strecke, keine Körper)', () => {
    const w = worldOf(1, []);
    expect(slideCells(w)).toEqual([]);
    expect(rimOf(w)).toBeNull();
    expect(rutscheRoute(w)).toBeUndefined();
    expect(rutscheBodies(initialState(w), w, AT)).toEqual([]);
  });
});

describe('Baumrutsche auf dem Bogen (#175 Aufgabe D5)', () => {
  it('die Rinne schwingt im weiten Bogen zur Seite: gemeinsames Bogen-Modul, Felder unter dem Bogen, gerader Anfang am Startbrett', () => {
    const w = waldWorld(1);
    const r = rutscheRoute(w)!;
    const b = bendFor(r)!;
    expect(b).toBeDefined();
    expect(b.curve).toBe(slideBend(w)!.curve);
    expect(tightest(b.curve)).toBeGreaterThan(3); // weit (gemessen 3,74)
    const at = waldField(w)!;
    const stair = slideSpots().map(([u, v]) => at(u, v));
    expect(r.path[0]).toEqual(stair[0]);
    expect(r.path.at(-1)).toEqual(stair.at(-1));
    expect(r.path).not.toEqual(stair);
    // die Seite: das Kissen liegt zwei Felder neben der Linie vom Startbrett gerade nach außen
    const [p0, p1, end] = [r.path[0]!, r.path[1]!, r.path.at(-1)!];
    const d: Point = [p1[0] - p0[0], p1[1] - p0[1]];
    expect(Math.abs((end[0] - p0[0]) * d[1] - (end[1] - p0[1]) * d[0])).toBe(2);
    // gerade am Startbrett: Der Kurs dort zeigt genau vom Randfeld weg
    expect(b.curve.at(0.5).yaw).toBeCloseTo(Math.atan2(d[1], d[0]), 6);
    expect([...r.on].sort()).toEqual(r.path.map(key).sort());
    expect([...r.seats.home, ...r.seats.out].filter((p) => r.on.has(key(p)))).toEqual([]);
  });

  it('die Matte gleitet genau auf dem Bogen, mit stufenlosem Kurs (nicht bei reduzierter Bewegung)', () => {
    const w = waldWorld(1);
    const a = atRim(w);
    let cur = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    for (let i = 0; i < 30 && cur.ride?.phase !== 'go'; i++) cur = run(cur, w, [TICK]).s;
    cur = run(cur, w, [TICK, TICK, TICK, TICK, TICK, TICK, TICK, TICK, TICK, TICK]).s;
    const m = rutscheBodies(cur, w, AT)[0]!;
    expect(m.yaw).toBeDefined();
    expect(nearestArc(w, m.x, m.y).d).toBeLessThan(0.02);
    expect(rutscheBodies(cur, w, { ...AT, reduced: true })[0]!.yaw).toBeUndefined();
    // oben, bevor es losgeht: ohne Kurs, die Rinne hinab
    expect(rutscheBodies(awake(w), w, AT)[0]!.yaw).toBeUndefined();
  });
});

describe('Baumrutsche: Strecke und Form', () => {
  it('vom Startbrett (`home`, oben auf der Ebene des Seilzugs) bis auf das Kissen (`out`); geschwungen: oben auf der Höhe der Krone, unten auf dem Kissen, nie bergauf, nirgends steiler als 45°; sichtbare Länge samt Höhe', () => {
    const w = waldWorld(1);
    const r = rutscheRoute(w)!;
    const path = slideCells(w);
    const deck = crownWalk(w)!;
    const len = path.length - 1;
    expect(r.stops).toEqual({ home: path[0], out: path[len] });
    expect(r.atop).toEqual({ ride: SEILZUG, deck });
    expect(r.deck ?? r.air ?? r.loop).toBeUndefined();
    expect(r.ease).toBe(EASE);
    expect(slideZ(w, 0)).toBeCloseTo(deck.z, 9);
    expect(slideZ(w, len)).toBeCloseTo(w.cell(...path[len]!).h + CUSHION, 9);
    let steep = 0;
    for (let p = 0; p < len; p += 0.05) {
      const dz = slideZ(w, p + 0.05) - slideZ(w, p);
      expect(dz).toBeLessThanOrEqual(1e-12);
      steep = Math.max(steep, -dz / 0.05);
    }
    expect(steep).toBeLessThanOrEqual(1);
    // oben und unten fast eben: Dort steigt man auf und läuft aus
    expect(slideZ(w, 0) - slideZ(w, 0.5)).toBeLessThan(0.1);
    expect(slideZ(w, len - 0.5) - slideZ(w, len)).toBeLessThan(0.1);
    // sichtbare Länge: längs des Bogens samt Höhe, je Feld mindestens so weit wie der Bogen darüber
    const b = slideBend(w)!;
    expect(r.seen![0]).toBe(0);
    for (let i = 1; i <= len; i++)
      expect(r.seen![i]! - r.seen![i - 1]!).toBeGreaterThan(b.arcs[i]! - b.arcs[i - 1]! - 1e-9);
    expect(r.seen![len]).toBeGreaterThan(Math.hypot(b.curve.length, deck.z - slideZ(w, len)) - 1e-9);
  });
});

describe('Baumrutsche: fahren', () => {
  it.each(seedsFor(seedRange(1, 8), [1, 2, 9, 42]))(
    'Seed %i: oben vom Randfeld auf die Matte, hinab, unten neben dem Kissen aussteigen; auch bei Druck; die erste Fahrt gemerkt',
    (seed) => {
      const w = waldWorld(seed);
      const a = atRim(w);
      const done = slide(run(a.s, w, [TICK]).s, w, a.dir, true);
      expect(slideBad(w, done), `Seed ${seed}`).toEqual([]);
    },
  );

  it('ganz vom Boden: mit dem Seilzug hinauf, oben an den Rand gehen, die Rutsche hinab (vom ersten Besuch an, ohne Eintrag im Spielstand)', () => {
    const w = waldWorld(1);
    const s0 = awake(w);
    expect(parked(BAUMRUTSCHE_SPEC, rutscheRoute(w)!, s0, w)?.end).toBe('home');
    // unten vor dem Korb, hinauf
    const at = shaftOf(w)!.at;
    let cur = run({ ...s0, player: { x: at[0], y: at[1] + 1, dir: 'n' } }, w, [
      TICK,
      { type: 'move', dir: 'n', fresh: true },
    ]);
    for (let i = 0; i < 100 && cur.s.ride; i++) cur = run(cur.s, w, [TICK]);
    expect(cur.s.deck?.ride).toBe(SEILZUG);
    const rim = rimOf(w)!;
    const there = walkTo(cur.s, w, rim);
    expect(key([there.s.player.x, there.s.player.y])).toBe(key(rim));
    expect(there.s.deck?.ride).toBe(SEILZUG);
    const done = slide(there.s, w, toward(rim, slideCells(w)[0]!));
    expect(slideBad(w, done)).toEqual([]);
  });

  it('in den ersten 2 s wieder aussteigen: ein Pfeil zurück auf die Krone, sie bleibt oben', () => {
    const w = waldWorld(1);
    const a = atRim(w);
    const on = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }, TICK, TICK]).s;
    expect(on.ride?.id).toBe(BAUMRUTSCHE);
    expect(on.deck?.ride).toBe(SEILZUG); // bis zum Losrutschen noch oben
    const back = { n: 's', s: 'n', e: 'w', w: 'e' }[a.dir] as Dir;
    const off = run(on, w, [{ type: 'move', dir: back, fresh: true }]);
    expect(off.s.ride).toBeUndefined();
    expect(key([off.s.player.x, off.s.player.y])).toBe(key(rimOf(w)!));
    expect(off.s.deck?.ride).toBe(SEILZUG);
    expect(own(off.events).map((e) => e.what)).toEqual(['leave']);
  });

  it('Antippen der Matte oben steigt ein (bis `TAP_REACH` Felder weit); oben jeder andere Schritt gehört dem Seilzug: am Rand entlang gehen, an den Rand stoßen', () => {
    const w = waldWorld(1);
    const a = atRim(w);
    const seat = slideCells(w)[0]!;
    const tapped = run(a.s, w, [{ type: 'move', dir: a.dir, tap: true, ride: BAUMRUTSCHE }]);
    expect(tapped.s.ride?.id).toBe(BAUMRUTSCHE);
    // weiter weg auf der Krone (mehr als `TAP_REACH`): nichts
    const deck = crownWalk(w)!;
    const far = [...deck.cells]
      .map((k) => k.split(',').map(Number) as unknown as Point)
      .find((p) => cheb(p, seat) === TAP_REACH + 2)!;
    const away = run({ ...a.s, player: { x: far[0], y: far[1], dir: 'n' } }, w, [
      { type: 'move', dir: 'n', tap: true, ride: BAUMRUTSCHE },
    ]);
    expect(away.s.ride).toBeUndefined();
    expect(away.s.player).toMatchObject({ x: far[0], y: far[1] });
    // am Rand entlang: Ein Schritt quer zur Rutsche bleibt auf der Krone (der Seilzug führt), keiner fällt hinab
    const rim = rimOf(w)!;
    const d = DIRS[a.dir];
    const side = (
      [
        [d[1], d[0]],
        [-d[1], -d[0]],
      ] as Point[]
    ).find(([dx, dy]) => deck.cells.has(key([rim[0] + dx, rim[1] + dy])))!;
    const along = run(a.s, w, [{ type: 'move', dir: toward([0, 0], side), fresh: true }]);
    expect(along.s.ride).toBeUndefined();
    expect(along.s.deck?.ride).toBe(SEILZUG);
    expect(key([along.s.player.x, along.s.player.y])).toBe(key([rim[0] + side[0], rim[1] + side[1]]));
    // von dort hinaus über den Rand (nicht auf das Startbrett): sanft anstoßen, oben bleiben
    const out = run(along.s, w, [{ type: 'move', dir: a.dir, fresh: true }]);
    expect(out.s.ride).toBeUndefined();
    expect(out.s.deck?.ride).toBe(SEILZUG);
    expect(out.events.some((e) => e.type === 'bump')).toBe(true);
    // ein gehaltener Pfeil auf die Matte steigt nicht ein, er stupst nur an
    const held = run(a.s, w, [{ type: 'move', dir: a.dir }]);
    expect(held.s.ride).toBeUndefined();
    expect(own(held.events).map((e) => e.what)).toEqual(['nudge']);
  });

  it('unten antwortet sie sanft, ohne Fahrt: Antippen und gegen die Rinne stupsen an (Hüpfer, Herz, still), in ihre Felder läuft niemand (fest); auf dem Laubkissen fliegen Blätter; der Seilzug unten bleibt, wie er ist', () => {
    const w = waldWorld(1);
    const path = slideCells(w);
    const s = awake(w);
    const answer = (events: readonly GameEvent[]) => own(events).map((e) => ({ what: e.what, fx: rutscheFx(e) }));
    // neben dem dritten Feld der Rinne am Boden
    const d: Point = [path[1]![0] - path[0]![0], path[1]![1] - path[0]![1]];
    const beside: Point = [path[2]![0] + d[1], path[2]![1] + d[0]];
    const here = { ...s, player: { x: beside[0], y: beside[1], dir: 'n' as Dir } };
    const tap = run(here, w, [{ type: 'move', dir: 'n', tap: true, ride: BAUMRUTSCHE }]);
    expect(tap.s.ride).toBeUndefined();
    expect(tap.s.player).toMatchObject({ x: beside[0], y: beside[1] });
    expect(answer(tap.events)).toEqual([{ what: 'nudge', fx: { score: [], who: 'player', heart: true } }]);
    // ein anderes Fahrzeug angetippt: Die Rutsche schweigt
    const other = run(here, w, [{ type: 'move', dir: 'n', tap: true, ride: SEILZUG }]);
    expect(own(other.events)).toEqual([]);
    // gegen die Rinne: anstoßen, stehen bleiben, nicht hinein
    for (const i of [1, 2, path.length - 2]) {
      const spot: Point = [path[i]![0] + d[1], path[i]![1] + d[0]];
      const into = run({ ...s, player: { x: spot[0], y: spot[1], dir: 'n' } }, w, [
        { type: 'move', dir: toward(spot, path[i]!), fresh: true },
      ]);
      expect(into.s.player, `Feld ${i}`).toMatchObject({ x: spot[0], y: spot[1] });
      expect(into.s.ride).toBeUndefined();
      expect(answer(into.events), `Feld ${i}`).toEqual([
        { what: 'nudge', fx: { score: [], who: 'player', heart: true } },
      ]);
    }
    // aufs Laubkissen darf man laufen: ein paar Blätter fliegen auf, still, keine Fahrt
    const end = path.at(-1)!;
    const seat = footSeats(w)[0]!;
    const onto = run({ ...s, player: { x: seat[0], y: seat[1], dir: 'n' } }, w, [
      { type: 'move', dir: toward(seat, end), fresh: true },
    ]);
    expect(onto.s.player).toMatchObject({ x: end[0], y: end[1] });
    expect(onto.s.ride).toBeUndefined();
    const leaves = answer(onto.events);
    expect(leaves.map((e) => e.what)).toEqual(['arrive']);
    expect(leaves[0]!.fx?.score).toEqual([]);
    expect(leaves[0]!.fx?.burst?.length).toBeGreaterThan(0);
    // der Seilzug unten steigt weiter ein
    expect(seilzugRoute(w)).toBeDefined();
  });
});

describe('Baumrutsche: Glitzi', () => {
  const GLITZI_RULES = [...PACKS, WOLKEN_PACK, pack];
  const DRACHE = animalId('wolken', 'drache');
  const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);

  it('oben fliegt er neben ihr; auf der Matte sitzt er neben ihr (`aboard`, Platz `spare`) und rutscht mit; unten landet er wieder neben ihr', () => {
    const w = worldOf(1, [...PACKS, WOLKEN_PACK, WALD_PACK]);
    const a = atRim(w);
    const spot: Point = [a.s.player.x, a.s.player.y];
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
      aloft: true,
    } as unknown as State['animals'][number];
    const s0: State = {
      ...a.s,
      openGates: [...new Set([...a.s.openGates, 'wolken' as const])],
      packs: { ...a.s.packs, fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } },
      animals: [...a.s.animals, d],
    };
    let cur = run(s0, w, [TICK], GLITZI_RULES).s;
    expect(glitzi(cur)).toMatchObject({ aloft: true, x: cur.player.x, y: cur.player.y }); // oben neben ihr
    cur = run(cur, w, [{ type: 'move', dir: a.dir, fresh: true }], GLITZI_RULES).s;
    expect(cur.ride?.id).toBe(BAUMRUTSCHE);
    let going = 0;
    const bad: string[] = [];
    for (let i = 0; i < 100 && cur.ride; i++) {
      cur = run(cur, w, [TICK], GLITZI_RULES).s;
      if (cur.ride?.phase !== 'go') continue;
      going++;
      const g = glitzi(cur);
      const body = rutscheBodies(cur, w, AT)[0]!;
      if (!g?.aboard || !g.aloft) bad.push(`Takt ${i}: Glitzi nicht auf der Matte`);
      if (body.spare !== MATT_SPARE || !body.seat) bad.push(`Takt ${i}: kein Platz`);
    }
    expect(bad).toEqual([]);
    expect(going).toBeGreaterThanOrEqual(TRIP[0]);
    expect(cur.deck).toBeUndefined();
    const after = run(cur, w, [TICK, TICK, TICK], GLITZI_RULES).s;
    expect(glitzi(after)!.aboard).toBeUndefined();
    expect(glitzi(after)!.aloft).toBeFalsy();
    expect(cheb([glitzi(after)!.x, glitzi(after)!.y], [after.player.x, after.player.y])).toBeLessThanOrEqual(2);
  });
});

describe('Baumrutsche: Bild', () => {
  /** Auf die Matte und je Takt vier Bilder (alle 25 ms) der Matte abtasten, bis sie ausgestiegen ist */
  function frames(w: World, s: State, dir: Dir, reduced = false) {
    let cur = run(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const out: { x: number; y: number; z: number; go: boolean }[] = [];
    for (let k = 0; k < 120 && cur.ride; k++) {
      for (const frac of [0, 0.25, 0.5, 0.75]) {
        const b = rutscheBodies(cur, w, { ...AT, frac, reduced }).find((x) => x.id === RUTSCHE_ID)!;
        out.push({ x: b.x, y: b.y, z: b.z, go: cur.ride.phase === 'go' });
      }
      cur = run(cur, w, [TICK]).s;
    }
    return { frames: out, s: cur };
  }

  it('Bild für Bild (wie Seilzug, Zug und Schlitten): hinab ohne Sprung und ohne Ruck, sanft an- und auslaufen, stufenlos; nur bergab, auf der Rinne', () => {
    const w = waldWorld(1);
    const a = atRim(w);
    const { frames: all, s } = frames(w, run(a.s, w, [TICK]).s, a.dir);
    const going = all.filter((f) => f.go);
    const steps = going.slice(1).map((f, i) => Math.hypot(f.x - going[i]!.x, f.y - going[i]!.y, f.z - going[i]!.z));
    // je Bild (25 ms) höchstens gut 0,2 Felder; kein Ruck im Tempo: dieselbe Grenze wie Seilzug, Hebekran und Gondel
    // (je Bild von 50 ms höchstens 0,08 Felder mehr oder weniger als im Bild davor)
    expect(Math.max(...steps)).toBeLessThan(0.25);
    const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
    expect(2 * Math.max(...jerk)).toBeLessThan(0.08);
    // längs der Rinne: so schnell wie der Seilzug (gemessen gut 5 Felder je s), nie schneller als Schlitten und Zug
    const top = Math.max(...steps) * 40;
    expect(top).toBeGreaterThanOrEqual(4);
    expect(top).toBeLessThanOrEqual(9);
    const mean = (v: readonly number[]) => v.reduce((x, y) => x + y, 0) / v.length;
    expect(mean(steps.slice(0, 4)) * 40).toBeLessThan(0.45 * top);
    expect(mean(steps.slice(-4)) * 40).toBeLessThan(0.45 * top);
    expect(steps.filter((d) => d > 1e-6).length).toBeGreaterThan(80); // stufenlos, in vielen kleinen Schritten
    // nur bergab, und die Matte liegt immer auf der Rinne (dieselbe Kurve)
    expect(going.filter((f, i) => i && f.z > going[i - 1]!.z + 1e-9)).toEqual([]);
    // genau auf dem Bogen (#175 D5), auf der Höhe der Rinne an dieser Stelle
    const off = going.map((f) => {
      const at = nearestArc(w, f.x, f.y);
      return Math.max(at.d, Math.abs(f.z - slideZAt(w, at.s)));
    });
    expect(Math.max(...off)).toBeLessThan(0.02);
    expect(going[0]!.z).toBeCloseTo(crownWalk(w)!.z, 9);
    expect(s.ride).toBeUndefined();
  });

  it('bei reduzierter Bewegung in festen Bildern (alle `JUMP` Felder)', () => {
    const w = waldWorld(1);
    const a = atRim(w);
    const { frames: all } = frames(w, run(a.s, w, [TICK]).s, a.dir, true);
    const len = slideCells(w).length - 1;
    // nur an den festen Stellen (je `JUMP` Felder auf dem Bogen) und am Ende
    const fixed = [...Array.from({ length: Math.floor(len / JUMP) + 1 }, (_, k) => k * JUMP), len].map((p) =>
      mattAt(w, p),
    );
    const at = new Set(all.filter((f) => f.go).map((f) => `${f.x.toFixed(6)},${f.y.toFixed(6)}`));
    for (const k of at) expect(fixed.map((m) => `${m.x.toFixed(6)},${m.y.toFixed(6)}`)).toContain(k);
    expect(at.size).toBeGreaterThan(2);
  });

  it('die Matte: oben auf dem Startbrett mit goldenem Rand bis zur ersten Fahrt, dann ohne; unterwegs mit dem Kind (Sitz, die Kamera folgt in 2D); oben an der Krone in 2D nach allen Reihen', () => {
    const w = waldWorld(1);
    const s = awake(w);
    const [first] = rutscheBodies(s, w, AT);
    const seat = slideCells(w)[0]!;
    expect(first).toMatchObject({ id: RUTSCHE_ID, x: seat[0], y: seat[1], aloft: true });
    expect(first!.z).toBeCloseTo(crownWalk(w)!.z, 9);
    expect(first!.key).toBe(`${RUTSCHE_ID}:10`);
    expect(first!.seat).toBeUndefined();
    const a = atRim(w);
    const done = slide(run(a.s, w, [TICK]).s, w, a.dir);
    const [after] = rutscheBodies(done.s, w, AT);
    expect(after!.key).toBe(`${RUTSCHE_ID}:00`);
    const riding = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    expect(rutscheBodies(riding, w, AT)[0]).toMatchObject({ key: `${RUTSCHE_ID}:01`, seat: true, rise: true });
    // in einer anderen Gegend nicht zu sehen
    const lichtung = { ...s, player: { x: w.homes.lichtung.bed[0], y: w.homes.lichtung.bed[1] + 1, dir: 's' as Dir } };
    expect(rutscheBodies(lichtung, w, AT)).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: 2D und 3D zeichnen dieselben Quader je Feld; jedes Stück bleibt in seinem Feld, steht auf dem Boden, reicht nie über die Krone; die Matte liegt auf der Rinne',
    (seed) => {
      const w = waldWorld(seed);
      const path = slideCells(w);
      expect(path.length).toBeGreaterThan(2);
      const bad = path.flatMap((p, i) => cellBad(w, path, p, i));
      expect(bad, `Seed ${seed}`).toEqual([]);
      // je Welt und Feld einmal gebaut
      const c0 = w.cell(...path[1]!);
      expect(rutscheBoxes(w, c0, ...path[1]!)).toBe(rutscheBoxes(w, c0, ...path[1]!));
      // der Boden der Rinne lückenlos längs des Bogens vom Startbrett bis zum Kissen (#175 D5): unter jedem Punkt der
      // Mittellinie ein Texel des Bodens
      const b = slideBend(w)!;
      const floor = new Set<string>();
      for (const bx of [...chuteOf(w).values()].flat())
        if (bx[6] === RUTSCHE_COLORS.chute[0])
          for (let k = 0; k < Math.round(bx[3] / BAND_TEXEL); k++)
            for (let j = 0; j < Math.round(bx[4] / BAND_TEXEL); j++)
              floor.add(`${Math.round(bx[0] / BAND_TEXEL) + k},${Math.round(bx[1] / BAND_TEXEL) + j}`);
      const gaps: number[] = [];
      for (let s = b.arcs[0]! + 0.6; s < b.arcs.at(-1)! - 0.6; s += 0.05) {
        const q = b.curve.at(s);
        const t = `${Math.floor((q.x + 0.5) / BAND_TEXEL + 1e-9)},${Math.floor((q.y + 0.5) / BAND_TEXEL + 1e-9)}`;
        if (!floor.has(t)) gaps.push(s);
      }
      expect(gaps, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Baumrutsche: Töne', () => {
  const at = (what: Parameters<typeof rutscheFx>[0]['what']) =>
    rutscheFx({ type: 'ride', what, id: BAUMRUTSCHE, x: 0, y: 0 });

  it('ein einziger Ton beim Losrutschen: weich gleitend A5 hinab zu A4, leise, pentatonisch; alles andere still (Hüpfer, Herz, Blätter); ein anderes Fahrzeug nicht', () => {
    expect(at('go')!.score).toBe(WHEE);
    expect(WHEE).toHaveLength(1);
    const [[f, , , gain, glide]] = WHEE as unknown as [[number, number, string, number, number]];
    expect(penta(f)).toBe(true);
    expect(penta(f * glide)).toBe(true);
    expect(gain).toBeLessThanOrEqual(0.04);
    for (const what of ['board', 'wave', 'arrive', 'alight', 'nudge', 'leave', 'shoo', 'stop', 'snore'] as const)
      expect(at(what)!.score, what).toEqual([]);
    expect(at('board')).toMatchObject({ who: 'player', heart: true });
    expect(at('nudge')).toMatchObject({ who: 'player', heart: true });
    expect(at('arrive')!.burst?.length).toBeGreaterThan(0);
    expect(rutscheFx({ type: 'ride', what: 'go', id: SEILZUG, x: 0, y: 0 })).toBeUndefined();
  });

  it('eine ganze Fahrt: ein Ton beim Losrutschen, unterwegs still (nichts im Takt), auch bei Druck', () => {
    const w = waldWorld(1);
    const a = atRim(w);
    const done = slide(run(a.s, w, [TICK]).s, w, a.dir, true);
    const sounding = own(done.events).filter((e) => (rutscheFx(e)?.score.length ?? 0) > 0);
    expect(sounding.map((e) => e.what)).toEqual(['go']);
    // oben am Rand entlang klingt die Rutsche nie
    const walked = walkTo(a.s, w, topExits(w)[0]!);
    expect(own(walked.events)).toEqual([]);
    expect(WALD.rutsche.from).toEqual([10, 0]);
  });
});
