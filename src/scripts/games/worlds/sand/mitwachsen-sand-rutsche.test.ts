// Die Dünenrutsche auf der großen Düne der Wüstenwelt (#217 Aufgabe 6): Eintrag (nur bergab, Glitzi sitzt mit, Tempo
// wie die Baumrutsche, keine feste Dauer, eigenes Signal), Lage in jeder Lage des Tors (vom Gipfel der großen Düne, die
// ein runder Hügel ist, in zwei weiten Bögen hinab ins Sandkissen, auf dem gemeinsamen Bogen-Modul, Halbmesser mindestens
// 3; nah am Halt der Dattelbahn, nie auf Weg, Halt oder Treppe), begehbar ringsum (vom Zeltbett erreicht man jedes Feld
// außer Startplatz und Rinne; die Treppe aus Sandsteinplatten führt hinauf bis neben den Startplatz; Stufen höchstens
// eins), die Form der Rinne (oben auf der Platte, unten auf dem Kissen, nie bergauf, flach wie eine Düne), fahren
// (über die Treppe hinauf, in die Schale, hinab, unten aussteigen, auch bei Druck; in der ersten Sekunde wieder aussteigen;
// Antippen; unten antwortet sie still ohne Fahrt), Glitzi (neben dem Kind in der Schale), Bild für Bild geschmeidig wie die
// Baumrutsche (abgetastet je Bild von 25 ms), Bild in 2D und 3D (dieselben Quader je Feld, jedes Stück in seinem Feld,
// die Schale liegt auf der Rinne, keine Mittellinie, rieselnder Sand nur unterwegs) und Töne (ein einziger, leise,
// pentatonisch). Bis Aufgabe 14 nur mit Schalter (`tryLive('sand')`).
// Ganze Welten: Seeds 1–20 im tiefen Lauf (alle vier Lagen des Tors), dazu 140 (die Wüste neben dem Gang).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, animalId, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import {
  DUENEN_COLORS,
  SCHALE_SPARE,
  schaleParts,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-rutsche-model';
import { ROUND, bendFor, tightest } from '../../../../lib/games/bend';
import type { Dir } from '../../../../lib/games/front';
import { heightOn } from '../../../../lib/games/ribbon';
import { TAP_REACH, parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt } from '../../mitwachsen-ride-view';
import { vehiclesOf } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { Cell } from '../../mitwachsen-cell';
import type { World } from '../../mitwachsen-world';
import { FAHRT_PACK, PACKS, SAND_PACK, WOLKEN_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { sandPlan } from './mitwachsen-sand';
import {
  DUENENRUTSCHE,
  DUENEN_SPEC,
  DEPART_SLIDE,
  EASE,
  duenenRoute,
  duenenrutsche,
  footSeats,
  sandField,
  slideBend,
  slideCells,
  slideZAt,
} from './mitwachsen-sand-rutsche';
import { BED, CUSHION, SLAB, slideLaid, slideSpots } from './mitwachsen-sand-rutsche-place';
import type { Box } from '../../mitwachsen-view';
import {
  DUENEN_DECOS,
  GRAINS,
  JUMP,
  SCHALE_ID,
  SWOOSH,
  TROUGH,
  duenenBodies,
  duenenBoxes,
  duenenFx,
  schaleAt,
  troughOf,
} from './mitwachsen-sand-rutsche-look';
import { swellSurface } from './mitwachsen-sand-duene-hang';
import { view } from './view-2d';
import { view3d } from './view-3d';
import { pack } from '.';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

/** Seeds 1–20 im tiefen Lauf, sonst je eine Lage des Tors; dazu 140 (die Wüste liegt dort neben dem Gang) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 2, 3, 140]), 140])];
const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const AT_DECO = { now: 0, reduced: false, picked: {}, packs: {} };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Boden unter einem Stück der Rutsche: auf dem weichen Hang (#217 Review B) liegt die Treppe auf dem Hang, nicht auf `h` */
const groundUnder = (w: World, c: Cell, p: readonly [number, number]) =>
  c.swell === undefined ? c.h : Math.min(...swellSurface(w, ...p));
const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f / 2, f, f * 2, f * 4]);
const penta = (f: number) => PENTA.some((p) => Math.abs(p - f) < 0.05);
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const FOUR: readonly Point[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
/**
 * So viele Takte gleitet sie hinab mindestens und höchstens (Phase `go`, sanft an- und auslaufen; die Bahn ist in jeder
 * Welt gleich). Bis zum Review der Wüste (#217) 43 bis 45 Takte, mit 2 s im Sitzen gut 6 s; seit dem Review 37 Takte
 * (`EASE` 2), mit 1 s im Sitzen (`DEPART_SLIDE`) 4,7 s vom Einsteigen bis unten. Die Baumrutsche braucht 3,9 s für 10 Felder
 */
const TRIP = [33, 41] as const;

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

/** Wach mitten am Tag in der Wüste, beim ersten Besuch (kein Eintrag im Spielstand), die Figur am Zeltbett */
function awake(w: World): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.sand.wake[0]!;
  return { ...s0, sleeping: false, wokeAt: -1000, tick: 5000, player: { x, y, dir: 's' } };
}

/** Das Feld auf dem Gipfel gleich vor dem Startplatz (in einer Linie mit dem Anfang der Rinne): Von dort steigt man ein */
function topOf(w: World): Point {
  const [a, b] = slideCells(w) as [Point, Point];
  return [2 * a[0] - b[0], 2 * a[1] - b[1]];
}

/** Oben auf dem Gipfel vor dem Startplatz, zu ihm schauend, ohne Tiere ringsum */
function atTop(w: World, s = awake(w)): { s: State; dir: Dir } {
  const top = topOf(w);
  const dir = toward(top, slideCells(w)[0]!);
  const animals = s.animals.filter((a) => cheb([a.x, a.y], top) > 8);
  return { s: { ...s, animals, player: { x: top[0], y: top[1], dir } }, dir };
}

/** In die Schale (`dir` vom Gipfel) und hinab, bis die Figur ausgestiegen ist; `took`: Takte unterwegs (Phase `go`) */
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

/** Zu Fuß von der Figur nach `goal` (Breitensuche über begehbare Felder der Wüste), Schritt für Schritt */
function walkTo(s: State, w: World, goal: Point): Run {
  const from: Point = [s.player.x, s.player.y];
  const prev = new Map<string, Point | null>([[key(from), null]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length && !prev.has(key(goal)); i++)
    for (const [dx, dy] of FOUR) {
      const here = queue[i]!;
      const n: Point = [here[0] + dx, here[1] + dy];
      const c = w.cell(...n);
      if (prev.has(key(n)) || c.solid || c.ground === 'water' || w.realm(...n) !== 'sand') continue;
      if (c.h - w.cell(...here).h > 1) continue;
      prev.set(key(n), here);
      queue.push(n);
    }
  const path: Point[] = [];
  for (let p: Point | null | undefined = goal; p; p = prev.get(key(p))) path.unshift(p);
  let cur: Run = { s: { ...s, animals: [] }, events: [] };
  for (let i = 1; i < path.length; i++) {
    const r = run(cur.s, w, [{ type: 'move', dir: toward(path[i - 1]!, path[i]!), fresh: true }, TICK, TICK]);
    cur = { s: r.s, events: [...cur.events, ...r.events] };
  }
  return cur;
}

const own = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'ride' && e.id === DUENENRUTSCHE ? [e] : []));

/** Was nach der Fahrt hinab nicht stimmt: Ereignisse, Dauer, unten neben dem Kissen, gemerkt */
function slideBad(w: World, done: Run & { took: number }): string[] {
  const bad: string[] = [];
  const ev = own(done.events).map((e) => e.what);
  for (const what of ['board', 'go', 'arrive', 'alight'] as const) if (!ev.includes(what)) bad.push(`ohne ${what}`);
  if (done.took < TRIP[0] || done.took > TRIP[1]) bad.push(`hinab ${done.took} Takte`);
  if (done.s.ride) bad.push('noch in der Schale');
  const end = duenenRoute(w)!.stops.out;
  if (cheb([done.s.player.x, done.s.player.y], end) !== 1) bad.push('nicht neben dem Kissen');
  if (key([done.s.player.x, done.s.player.y]) !== key(footSeats(w)[0]!)) bad.push('nicht gerade weiter');
  if (!ridden(done.s.packs, DUENENRUTSCHE)) bad.push('erste Fahrt nicht gemerkt');
  return bad;
}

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

/** Ein Farbton ist rot (Rot deutlich über Grün und Blau) */
const red = (col: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
  return r - Math.max(g, b) >= 90;
};

describe('Dünenrutsche: Eintrag', () => {
  it('nur bergab in der Wüste (ohne Wimpel und Halt auf der Lichtung), Glitzi sitzt mit; Tempo wie die Baumrutsche, keine feste Dauer; Signal eindeutig, pentatonisch; im Paket; Glitzi lockt bis zur ersten Fahrt', () => {
    expect(DUENEN_SPEC).toMatchObject({ id: DUENENRUTSCHE, gate: 'sand', slide: true, perch: true, pace: 0.5 });
    expect(DUENEN_SPEC.pace).toBe(RIDES.find((r) => r.id === 'baumrutsche')!.pace);
    expect(DUENEN_SPEC.ticks[0]).toBeLessThan(10); // keine feste Dauer, die das Tempo erzwingt
    expect(DUENEN_SPEC.out ?? DUENEN_SPEC.pennant ?? DUENEN_SPEC.loop ?? DUENEN_SPEC.ferry).toBeUndefined();
    expect(DUENEN_SPEC.signal).toEqual([783.99, 587.33, 523.25]); // G5 → D5 → C5
    expect(DUENEN_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(vehiclesOf([pack]).map((v) => v.spec.id)).toEqual(['segler', DUENENRUTSCHE, 'dattelbahn']); // seit Aufgabe 8 die Bahn, 9 der Segler
    expect(pack.rules?.more).toContain(duenenrutsche);
    expect(EASE).toBe(2); // sanft an und aus mit der Glättung aller Rutschen, seit dem Review der Wüste kürzer (vorher 3,5)
    expect(DEPART_SLIDE).toBe(10); // nach 1 s geht es los (sonst 2 s)
    // Glitzi führt zur Schale, bis sie einmal gerutscht ist
    const w = sandWorld(1);
    const sight = pack.sights!.find((x) => x.id === `halt:${DUENENRUTSCHE}`)!;
    expect(sight.cells(w, awake(w))).toEqual([slideCells(w)[0]]);
    expect(sight.done?.({ ...awake(w), packs: { fahrt: { duenenrutsche: { stage: 'offen' } } } })).toBe(true);
  });

  it('Farben: Palmblatt, Sand und Sandstein; kein Aktionsgold (Gold nur am Rand der Schale bis zur ersten Fahrt), kein Rot', () => {
    const colors = Object.values(DUENEN_COLORS).flat();
    expect(colors.filter(red)).toEqual([]);
    expect(colors.map((c) => c.toLowerCase())).not.toContain(ACTION_GOLD.toLowerCase());
    const gold = (parts: ReturnType<typeof schaleParts>) => parts.filter((p) => p[6] === GOLD.side).length;
    expect(gold(schaleParts({ gold: true }))).toBe(5);
    expect(gold(schaleParts({}))).toBe(0);
    expect(gold(schaleParts({ rider: true }))).toBe(0);
    expect(schaleParts({ rider: true }).length).toBeGreaterThan(schaleParts({}).length); // das Kind sitzt darin
  });
});

describe('Dünenrutsche: Lage', () => {
  it.each(SEEDS)(
    'Seed %i: vom Gipfel der großen Düne ins Sandkissen; Startplatz und Rinne fest, das Kissen begehbar; nah am Halt der Dattelbahn, nie auf Weg, Halt oder Treppe',
    (seed) => {
      const w = sandWorld(seed);
      const path = slideCells(w);
      const at = sandField(w)!;
      expect(path.length, `Seed ${seed}`).toBeGreaterThan(10);
      // die Bahn sind die Felder unter dem Bogen durch die Wegpunkte (`SAND.slide`), in jeder Lage dieselbe Form
      expect(path).toEqual(slideLaid(at)!.path);
      const bad: string[] = [];
      const last = path.length - 1;
      path.forEach((p, i) => {
        const c = w.cell(...p);
        if (w.realm(...p) !== 'sand' || c.biome !== 'sand') bad.push(`Feld ${i}: nicht in der Wüste`);
        // der Startplatz ist begehbar wie der Gipfel (ein Schritt darauf steigt ein, ein Pfeil zurück steigt wieder aus)
        if (i < last && (c.solid !== i > 0 || c.deco !== 'duenenrutsche' || c.note !== i))
          bad.push(`Feld ${i}: keine Rinne`);
        if (i === last && (c.solid || c.deco !== 'duenenkissen' || c.h !== SAND.floor)) bad.push('kein Kissen im Sand');
        if (c.ground !== 'sand') bad.push(`Feld ${i}: auf ${c.ground}`);
      });
      // der Startplatz auf dem Gipfel (drei Stufen über dem Sand), davor das oberste Feld der Treppe
      expect(w.cell(...path[0]!).h).toBe(SAND.floor + 3);
      const top = topOf(w);
      expect(w.cell(...top)).toMatchObject({ deco: 'duenenstufe', h: SAND.floor + 3, solid: false });
      // nah am Halt der Dattelbahn an der Rutsche (dort hält später die Bahn), aber nicht auf seinem Platz
      const halt = at(...SAND.stops.rutsche);
      expect(cheb(path[last]!, halt)).toBeLessThanOrEqual(4);
      for (const p of path) expect(cheb(p, halt)).toBeGreaterThan(SAND.stopPad);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: begehbar ringsum: vom Zeltbett erreicht man jedes Feld außer Startplatz und Rinne, über die Treppe den Gipfel vor dem Startplatz, das Kissen und Plätze zum Aussteigen; Stufen höchstens eins',
    (seed) => {
      const w = sandWorld(seed);
      const path = slideCells(w);
      const on = new Set(path.map(key));
      const reach = new Set(reachable(w, [], w.homes.sand.wake[0]!).map(key));
      const at = sandField(w)!;
      const bad: string[] = [];
      for (const c of sandPlan().values()) {
        const p = at(c.u, c.v);
        const cell = w.cell(...p);
        if (cell.solid || cell.ground === 'water' || w.realm(...p) !== 'sand' || cell.garden) continue;
        if (!reach.has(key(p))) bad.push(`nicht erreicht ${c.u},${c.v}${on.has(key(p)) ? ' (Kissen)' : ''}`);
        // Stufen höchstens eins zwischen begehbaren Nachbarn rings um die Rutsche
        if (cheb(p, path[Math.min(path.length - 1, 6)]!) <= 9)
          for (const [dx, dy] of FOUR) {
            const n = w.cell(p[0] + dx, p[1] + dy);
            if (!n.solid && n.ground !== 'water' && Math.abs(n.h - cell.h) > 1) bad.push(`Stufe bei ${c.u},${c.v}`);
          }
      }
      expect(reach.has(key(topOf(w)))).toBe(true);
      expect(reach.has(key(path.at(-1)!))).toBe(true);
      expect(footSeats(w).length).toBeGreaterThanOrEqual(3);
      for (const p of footSeats(w)) expect(reach.has(key(p))).toBe(true);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('ohne Wüste gibt es keine Rutsche (keine Strecke, keine Körper)', () => {
    const w = worldOf(1, PACKS);
    expect(slideCells(w)).toEqual([]);
    expect(duenenRoute(w)).toBeUndefined();
    expect(sandField(w)).toBeUndefined();
    expect(duenenBodies(initialState(w), w, AT)).toEqual([]);
    expect(troughOf(w).size).toBe(0);
  });
});

describe('Dünenrutsche auf dem Bogen', () => {
  it('zwei weite Bögen auf dem gemeinsamen Bogen-Modul: Halbmesser mindestens 3, Felder unter dem Bogen, gerader Anfang am Startplatz', () => {
    const w = sandWorld(1);
    const r = duenenRoute(w)!;
    const b = bendFor(r)!;
    expect(b).toBeDefined();
    expect(tightest(b.curve)).toBeGreaterThanOrEqual(ROUND - 1e-9);
    expect(ROUND).toBe(3);
    // zwei Bögen: Der Kurs dreht erst zur einen, dann zur anderen Seite (eine S-Form), jeweils deutlich
    const yaws: number[] = [];
    for (let s = 0; s <= b.curve.length; s += 0.25) yaws.push(b.curve.at(s).yaw);
    const turns = yaws.slice(1).map((y, i) => Math.atan2(Math.sin(y - yaws[i]!), Math.cos(y - yaws[i]!)));
    const left = turns.filter((t) => t > 0.01).length;
    const right = turns.filter((t) => t < -0.01).length;
    expect(Math.min(left, right)).toBeGreaterThan(3);
    // die Felder unter dem Bogen, je eins neben dem vorigen; die ersten zwei in einer Linie mit dem Gipfelfeld davor
    const path = r.path;
    for (let i = 1; i < path.length; i++) expect(cheb(path[i]!, path[i - 1]!)).toBe(1);
    expect(slideSpots().length).toBeGreaterThan(10);
    const top = topOf(w);
    expect(cheb(top, path[0]!)).toBe(1);
    expect(path.map(key)).not.toContain(key(top));
  });

  it('die Schale gleitet genau auf dem Bogen, mit stufenlosem Kurs (nicht bei reduzierter Bewegung)', () => {
    const w = sandWorld(1);
    const b = slideBend(w)!;
    for (const p of [0, 1.5, 4.25, 7.5, 10]) {
      const m = schaleAt(w, p);
      expect(nearestArc(w, m.x, m.y).d).toBeLessThan(0.02);
      expect(Number.isFinite(m.yaw)).toBe(true);
    }
    expect(b.curve.length).toBeGreaterThan(10);
  });
});

describe('Dünenrutsche: Strecke und Form', () => {
  it('vom Startplatz (`home`) bis auf das Kissen (`out`); oben auf der Platte, unten auf dem Kissen, nie bergauf, flach wie eine Düne (nirgends steiler als 30°); sichtbare Länge samt Höhe', () => {
    const w = sandWorld(1);
    const r = duenenRoute(w)!;
    const path = slideCells(w);
    expect(r.stops).toEqual({ home: path[0], out: path.at(-1) });
    expect(r.solo).toBe(true);
    expect(r.ease).toBe(EASE);
    expect(r.atop ?? r.deck ?? r.loop).toBeUndefined();
    const b = slideBend(w)!;
    expect(slideZAt(w, 0)).toBeCloseTo(SAND.floor + 3 + SLAB, 9);
    expect(slideZAt(w, b.curve.length)).toBeCloseTo(SAND.floor + CUSHION, 9);
    let steep = 0;
    for (let s = 0.05; s <= b.curve.length; s += 0.05) {
      const d = slideZAt(w, s - 0.05) - slideZAt(w, s);
      expect(d).toBeGreaterThanOrEqual(-1e-12);
      steep = Math.max(steep, d / 0.05);
    }
    expect(steep).toBeLessThan(Math.tan(Math.PI / 6));
    expect(steep).toBeGreaterThan(0.2); // es geht wirklich hinab
    // die Rinne liegt in der Düne: Jedes Feld unter ihr liegt mindestens `BED` tiefer als ihr Boden dort, unten auf
    // dem Sand der Wüste (dort läuft sie auf einem flachen Sandrücken aus)
    path.slice(1, -1).forEach((p, k) => {
      const s = Math.min(b.curve.length, b.arcs[k + 1]! + 0.5);
      const h = w.cell(...p).h;
      expect(h === SAND.floor || slideZAt(w, s) - h >= BED - 1e-9, `Feld ${k + 1}`).toBe(true);
      expect(slideZAt(w, s)).toBeGreaterThan(h);
    });
    // die sichtbare Länge zählt die Höhe mit: länger als der Bogen, nie abnehmend
    expect(r.seen!.at(-1)!).toBeGreaterThan(b.arcs.at(-1)! - b.arcs[0]!);
    expect(r.seen!.every((v, i) => i === 0 || v >= r.seen![i - 1]!)).toBe(true);
  });
});

describe('Dünenrutsche: fahren', () => {
  it.each(seedsFor(seedRange(1, 8), [1, 2, 3, 140]))(
    'Seed %i: vom Gipfel in die Schale, hinab, unten neben dem Kissen aussteigen; auch bei Druck; die erste Fahrt gemerkt',
    (seed) => {
      const w = sandWorld(seed);
      const a = atTop(w);
      const done = slide(run(a.s, w, [TICK]).s, w, a.dir, true);
      expect(slideBad(w, done), `Seed ${seed}`).toEqual([]);
    },
  );

  it('ganz vom Zeltbett: über die Treppe hinauf, in die Schale, hinab (vom ersten Besuch an, ohne Eintrag im Spielstand)', () => {
    const w = sandWorld(1);
    const s0 = awake(w);
    expect(parked(DUENEN_SPEC, duenenRoute(w)!, s0, w)?.end).toBe('home');
    const top = topOf(w);
    const there = walkTo(s0, w, top);
    expect(key([there.s.player.x, there.s.player.y])).toBe(key(top));
    expect(own(there.events)).toEqual([]); // zu Fuß hinauf klingt die Rutsche nicht
    const done = slide(there.s, w, toward(top, slideCells(w)[0]!));
    expect(slideBad(w, done)).toEqual([]);
  });

  it('kurz angefahren (Review der Wüste, #217): nach 1 s geht es los, gut 4,5 s nach dem Einsteigen ist sie unten', () => {
    const w = sandWorld(1);
    const a = atTop(w);
    expect(duenenRoute(w)!.depart).toBe(DEPART_SLIDE);
    let cur = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]);
    const board = cur.s.tick;
    let go = -1;
    let down = -1;
    for (let i = 0; i < 200 && cur.s.ride; i++) {
      cur = run(cur.s, w, [TICK]);
      if (go < 0 && cur.s.ride?.phase === 'go') go = cur.s.tick - board;
      if (down < 0 && own(cur.events).some((e) => e.what === 'arrive')) down = cur.s.tick - board;
    }
    expect(go).toBe(DEPART_SLIDE); // 1 s im Sitzen (vorher 2 s)
    expect(down).toBeGreaterThanOrEqual(43); // gut 4,5 s bis unten (vorher gut 6 s)
    expect(down).toBeLessThanOrEqual(50);
  });

  it('in der ersten Sekunde wieder aussteigen: ein Pfeil zurück auf den Gipfel, die Schale bleibt oben', () => {
    const w = sandWorld(1);
    const a = atTop(w);
    const on = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }, TICK, TICK]).s;
    expect(on.ride?.id).toBe(DUENENRUTSCHE);
    const back = { n: 's', s: 'n', e: 'w', w: 'e' }[a.dir] as Dir;
    const off = run(on, w, [{ type: 'move', dir: back, fresh: true }]);
    expect(off.s.ride).toBeUndefined();
    expect(key([off.s.player.x, off.s.player.y])).toBe(key(topOf(w)));
    expect(own(off.events).map((e) => e.what)).toEqual(['leave']);
    expect(duenenBodies(off.s, w, AT)[0]).toMatchObject({ x: slideCells(w)[0]![0], y: slideCells(w)[0]![1] });
  });

  it('Antippen der Schale steigt ein (bis `TAP_REACH` Felder weit); ein gehaltener Pfeil stupst nur an; unterwegs steigt man nicht aus (Rutschen halten nur an ihren Halten)', () => {
    const w = sandWorld(1);
    const a = atTop(w);
    const tapped = run(a.s, w, [{ type: 'move', dir: a.dir, tap: true, ride: DUENENRUTSCHE }]);
    expect(tapped.s.ride?.id).toBe(DUENENRUTSCHE);
    const held = run(a.s, w, [{ type: 'move', dir: a.dir }]);
    expect(held.s.ride).toBeUndefined();
    expect(own(held.events).map((e) => e.what)).toEqual(['nudge']);
    // weiter weg als `TAP_REACH`: nichts
    const seat = slideCells(w)[0]!;
    const far = awake(w);
    expect(cheb([far.player.x, far.player.y], seat)).toBeGreaterThan(TAP_REACH);
    const away = run(far, w, [{ type: 'move', dir: 'n', tap: true, ride: DUENENRUTSCHE }]);
    expect(away.s.ride).toBeUndefined();
    // unterwegs angetippt: Sie gleitet weiter bis ins Kissen (kein Aussteigen per Antippen, #168 C5 nur Rundfahrten)
    let cur = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    for (let i = 0; i < 30; i++) cur = run(cur, w, [TICK]).s;
    expect(cur.ride?.phase).toBe('go');
    const pos = cur.ride!.pos;
    const tapOn = run(cur, w, [{ type: 'move', dir: 'n', tap: true, ride: DUENENRUTSCHE }, TICK]);
    expect(tapOn.s.ride?.pos).toBeGreaterThan(pos);
    expect(tapOn.s.ride?.off).toBeUndefined();
  });

  it('unten antwortet sie still, ohne Fahrt: gegen die Rinne stupst man an (Hüpfer, Herz), in ihre Felder läuft niemand (fest); auf dem Sandkissen stiebt Sand', () => {
    const w = sandWorld(1);
    const path = slideCells(w);
    const s = awake(w);
    const answer = (events: readonly GameEvent[]) => own(events).map((e) => ({ what: e.what, fx: duenenFx(e) }));
    let tried = 0;
    for (let i = 1; i < path.length - 1; i++)
      for (const [dx, dy] of FOUR) {
        const spot: Point = [path[i]![0] + dx, path[i]![1] + dy];
        const c = w.cell(...spot);
        if (c.solid || c.deco || w.realm(...spot) !== 'sand' || c.h < w.cell(...path[i]!).h) continue;
        tried++;
        const into = run({ ...s, animals: [], player: { x: spot[0], y: spot[1], dir: 'n' } }, w, [
          { type: 'move', dir: toward(spot, path[i]!), fresh: true },
        ]);
        expect(into.s.player, `Feld ${i}`).toMatchObject({ x: spot[0], y: spot[1] });
        expect(into.s.ride).toBeUndefined();
        expect(answer(into.events), `Feld ${i}`).toEqual([
          { what: 'nudge', fx: { score: [], who: 'player', heart: true } },
        ]);
      }
    expect(tried).toBeGreaterThan(5);
    // aufs Sandkissen darf man laufen: Sand stiebt, still, keine Fahrt
    const end = path.at(-1)!;
    const seat = footSeats(w)[0]!;
    const onto = run({ ...s, animals: [], player: { x: seat[0], y: seat[1], dir: 'n' } }, w, [
      { type: 'move', dir: toward(seat, end), fresh: true },
    ]);
    expect(onto.s.player).toMatchObject({ x: end[0], y: end[1] });
    expect(onto.s.ride).toBeUndefined();
    const puff = answer(onto.events);
    expect(puff.map((e) => e.what)).toEqual(['arrive']);
    expect(puff[0]!.fx?.score).toEqual([]);
    expect(puff[0]!.fx?.burst?.length).toBeGreaterThan(0);
  });
});

describe('Dünenrutsche: Glitzi', () => {
  const GLITZI_RULES = [...PACKS, WOLKEN_PACK, pack];
  const DRACHE = animalId('wolken', 'drache');
  const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);

  it('auf dem Gipfel fliegt er neben ihr; in der Schale sitzt er neben ihr (`aboard`, Platz `spare`) und rutscht mit; unten landet er wieder neben ihr', () => {
    const w = worldOf(1, [...PACKS, WOLKEN_PACK, SAND_PACK]);
    const a = atTop(w);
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
    expect(cheb([glitzi(cur)!.x, glitzi(cur)!.y], spot)).toBeLessThanOrEqual(2); // neben ihr auf dem Gipfel
    cur = run(cur, w, [{ type: 'move', dir: a.dir, fresh: true }], GLITZI_RULES).s;
    expect(cur.ride?.id).toBe(DUENENRUTSCHE);
    let going = 0;
    const bad: string[] = [];
    for (let i = 0; i < 100 && cur.ride; i++) {
      cur = run(cur, w, [TICK], GLITZI_RULES).s;
      if (cur.ride?.phase !== 'go') continue;
      going++;
      const g = glitzi(cur);
      const body = duenenBodies(cur, w, AT)[0]!;
      if (!g?.aboard || !g.aloft) bad.push(`Takt ${i}: Glitzi nicht in der Schale`);
      if (body.spare !== SCHALE_SPARE || !body.seat) bad.push(`Takt ${i}: kein Platz`);
    }
    expect(bad).toEqual([]);
    expect(going).toBeGreaterThanOrEqual(TRIP[0]);
    const after = run(cur, w, [TICK, TICK, TICK], GLITZI_RULES).s;
    expect(glitzi(after)!.aboard).toBeUndefined();
    expect(cheb([glitzi(after)!.x, glitzi(after)!.y], [after.player.x, after.player.y])).toBeLessThanOrEqual(2);
  });

  it('er landet nie auf dem Startplatz und deckt die Schale nicht zu; Tiere meiden ihn auch (dort liegt die Schale, die lockt)', () => {
    const w = worldOf(1, [...PACKS, WOLKEN_PACK, SAND_PACK]);
    const a = atTop(w);
    const start = slideCells(w)[0]!;
    const bad: string[] = [];
    // er kommt aus der Luft genau über dem Startplatz und landet neben ihr; danach folgt er ihr auf dem Gipfel
    for (const from of [start, [a.s.player.x, a.s.player.y] as Point]) {
      const d = {
        id: DRACHE,
        species: 'drache',
        x: from[0],
        y: from[1],
        dir: 's',
        mode: 'herald',
        home: { kind: 'region', region: 'wolken' },
        realm: 'wolken',
        spawn: from,
        rest: 200,
        buddy: true,
        solo: true,
        aloft: true,
      } as unknown as State['animals'][number];
      let cur: State = {
        ...a.s,
        openGates: [...new Set([...a.s.openGates, 'wolken' as const])],
        packs: { ...a.s.packs, fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } },
        animals: [...a.s.animals, d],
      };
      for (let i = 0; i < 40; i++) {
        cur = run(cur, w, [TICK], GLITZI_RULES).s;
        const g = glitzi(cur)!;
        if (!g.aloft && g.x === start[0] && g.y === start[1]) bad.push(`von ${key(from)}, Takt ${i}`);
      }
      expect(glitzi(cur)!.aloft).toBeUndefined(); // gelandet, neben ihr
    }
    expect(bad).toEqual([]);
    const engine = FAHRT_PACK.rules!.ride!(vehiclesOf([SAND_PACK]));
    const walker = { ...a.s.animals[0]!, mode: 'wander' as const };
    expect(engine.blocks(a.s, w, walker, ...start)).toBe(true);
  });
});

/** Die Ecken eines Stücks mit Band (Lage und Höhe oben): aus `Box` samt seinen Ecken relativ zu seiner Ecke */
function cornersOf(bx: Box): [number, number, number][] {
  const band = bx[10]!;
  const out: [number, number, number][] = [];
  for (let k = 0; k + 2 < band.pts.length; k += 3)
    out.push([bx[0] + band.pts[k]!, bx[1] + band.pts[k + 1]!, bx[2] + band.pts[k + 2]! + band.h]);
  return out;
}

/**
 * Unter der Rinne ein Sandrücken, kein Brett auf Blöcken: Der Sand unter ihr liegt in ihrem Boden (man sieht ihn nicht:
 * jede Ecke oben höchstens knapp über der Unterseite des Bodens an ihrer Stelle längs des Bogens, seit #352 F4 ein glatter Keil, bis
 * dahin je Feld ein Block bis unter den tiefsten Punkt des Bodens), und die Flanken fallen von den Wällen schräg ab, bis
 * aufs Feld oder, wo das Feld vorher endet, deutlich unter die Wälle. Liefert, was nicht stimmt
 */
function underTrough(w: World): string[] {
  const bad: string[] = [];
  for (const [k, list] of troughOf(w)) {
    const [fx, fy] = k.split(',').map(Number) as [number, number];
    const beds = list.filter((bx) => bx[6] === DUENEN_COLORS.bed[0]);
    if (!beds.length) continue;
    const bottom = Math.min(...beds.map((bx) => bx[2]));
    for (const bx of list.filter((b) => b[6] === DUENEN_COLORS.fill[0]))
      for (const [x, y, z] of cornersOf(bx)) {
        // die Stelle längs des Bogens (Ecken des Bands liegen am Rand des Felds, der Bogen in seiner Mitte)
        const at = nearestArc(w, x - 0.5, y - 0.5);
        if (z > slideZAt(w, at.s) - BED + 0.05 || bx[2] < w.cell(fx, fy).h - 1e-9)
          bad.push(`${k}: Sand über dem Boden`);
      }
    const flanks = list.filter((bx) => bx[6] === DUENEN_COLORS.wall[0] && bx[10]!.h === TROUGH.skin);
    const lowest = Math.min(...flanks.map((bx) => bx[2]));
    if (flanks.length && lowest >= Math.max(w.cell(fx, fy).h + 0.01, bottom + BED + TROUGH.wallH - 0.15))
      bad.push(`${k}: Flanke fällt nicht ab`);
  }
  return bad;
}

describe('Dünenrutsche: Bild', () => {
  /** In die Schale und je Takt vier Bilder (alle 25 ms) der Schale abtasten, bis die Figur ausgestiegen ist */
  function frames(w: World, s: State, dir: Dir, reduced = false) {
    let cur = run(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const out: { x: number; y: number; z: number; yaw?: number; go: boolean; grains: number }[] = [];
    for (let k = 0; k < 140 && cur.ride; k++) {
      for (const frac of [0, 0.25, 0.5, 0.75]) {
        const all = duenenBodies(cur, w, { ...AT, now: k * 100 + frac * 100, frac, reduced });
        const b = all.find((x) => x.id === SCHALE_ID)!;
        const grains = all.filter((x) => x.id.startsWith(`${DUENENRUTSCHE}:korn:`)).length;
        out.push({ x: b.x, y: b.y, z: b.z, yaw: b.yaw, go: cur.ride.phase === 'go', grains });
      }
      cur = run(cur, w, [TICK]).s;
    }
    return { frames: out, s: cur };
  }

  it('Bild für Bild (wie die Baumrutsche): hinab ohne Sprung und ohne Ruck, sanft an- und auslaufen, stufenlos, Kurs ohne Ruck; nur bergab, auf der Rinne', () => {
    const w = sandWorld(1);
    const a = atTop(w);
    const { frames: all, s } = frames(w, run(a.s, w, [TICK]).s, a.dir);
    const going = all.filter((f) => f.go);
    const steps = going.slice(1).map((f, i) => Math.hypot(f.x - going[i]!.x, f.y - going[i]!.y, f.z - going[i]!.z));
    // je Bild (25 ms) höchstens gut 0,2 Felder; kein Ruck im Tempo: dieselbe Grenze wie Baumrutsche, Seilzug und Gondel
    // (je Bild von 50 ms höchstens 0,08 Felder mehr oder weniger als im Bild davor)
    expect(Math.max(...steps)).toBeLessThan(0.25);
    const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
    expect(2 * Math.max(...jerk)).toBeLessThan(0.08);
    // längs der Rinne so schnell wie die Baumrutsche (gemessen gut 5 Felder je s), nie schneller als Schlitten und Zug
    const top = Math.max(...steps) * 40;
    expect(top).toBeGreaterThanOrEqual(4);
    expect(top).toBeLessThanOrEqual(9);
    const mean = (v: readonly number[]) => v.reduce((x, y) => x + y, 0) / v.length;
    expect(mean(steps.slice(0, 4)) * 40).toBeLessThan(0.45 * top);
    expect(mean(steps.slice(-4)) * 40).toBeLessThan(0.45 * top);
    expect(steps.filter((d) => d > 1e-6).length).toBeGreaterThan(80); // stufenlos, in vielen kleinen Schritten
    // der Kurs dreht je Bild von 25 ms höchstens halb so weit wie die Grenze des Guards je 50 ms (`MAX_TURN` 0,12)
    const yaws = going.flatMap((f) => (f.yaw === undefined ? [] : [f.yaw]));
    expect(yaws.length).toBe(going.length);
    const turn = yaws.slice(1).map((y, i) => Math.abs(Math.atan2(Math.sin(y - yaws[i]!), Math.cos(y - yaws[i]!))));
    expect(2 * Math.max(...turn)).toBeLessThan(0.12);
    // nur bergab, und die Schale liegt immer auf der Rinne (dieselbe Kurve), genau auf dem Bogen
    expect(going.filter((f, i) => i && f.z > going[i - 1]!.z + 1e-9)).toEqual([]);
    const off = going.map((f) => {
      const at = nearestArc(w, f.x, f.y);
      return Math.max(at.d, Math.abs(f.z - slideZAt(w, at.s)));
    });
    expect(Math.max(...off)).toBeLessThan(0.02);
    expect(going[0]!.z).toBeCloseTo(SAND.floor + 3 + SLAB, 9);
    expect(s.ride).toBeUndefined();
    // hinter der Schale rieselt Sand, sobald sie unterwegs ist; vorher und danach nicht
    expect(going.some((f) => f.grains === GRAINS.count)).toBe(true);
    expect(all.filter((f) => !f.go).every((f) => f.grains === 0)).toBe(true);
  });

  it('bei reduzierter Bewegung in festen Bildern (alle `JUMP` Felder) und ohne rieselnden Sand', () => {
    const w = sandWorld(1);
    const a = atTop(w);
    const { frames: all } = frames(w, run(a.s, w, [TICK]).s, a.dir, true);
    const len = slideCells(w).length - 1;
    const fixed = [...Array.from({ length: Math.floor(len / JUMP) + 1 }, (_, k) => k * JUMP), len].map((p) =>
      schaleAt(w, p),
    );
    const at = new Set(all.filter((f) => f.go).map((f) => `${f.x.toFixed(6)},${f.y.toFixed(6)}`));
    for (const k of at) expect(fixed.map((m) => `${m.x.toFixed(6)},${m.y.toFixed(6)}`)).toContain(k);
    expect(at.size).toBeGreaterThan(2);
    expect(all.every((f) => f.grains === 0 && f.yaw === undefined)).toBe(true);
  });

  it('die Schale: oben auf der Platte mit goldenem Rand bis zur ersten Fahrt, dann ohne; unterwegs mit dem Kind (Sitz, die Kamera folgt in 2D); in einer anderen Gegend nicht zu sehen', () => {
    const w = sandWorld(1);
    const s = awake(w);
    const [first] = duenenBodies(s, w, AT);
    const seat = slideCells(w)[0]!;
    expect(first).toMatchObject({ id: SCHALE_ID, x: seat[0], y: seat[1] });
    expect(first!.z).toBeCloseTo(SAND.floor + 3 + SLAB, 9);
    expect(first!.key).toBe(`${SCHALE_ID}:10`);
    expect(first!.seat).toBeUndefined();
    const a = atTop(w);
    const done = slide(run(a.s, w, [TICK]).s, w, a.dir);
    expect(duenenBodies(done.s, w, AT)[0]!.key).toBe(`${SCHALE_ID}:00`);
    const riding = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    expect(duenenBodies(riding, w, AT)[0]).toMatchObject({ key: `${SCHALE_ID}:01`, seat: true, rise: true });
    const lichtung = { ...s, player: { x: w.homes.lichtung.bed[0], y: w.homes.lichtung.bed[1] + 1, dir: 's' as Dir } };
    expect(duenenBodies(lichtung, w, AT)).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: 2D und 3D zeichnen dieselben Quader je Feld; jedes Stück bleibt in seinem Feld, liegt nie im Boden; die Rinne lückenlos auf der Kurve der Fahrt, ohne Mittellinie; kein Gold, kein Rot',
    (seed) => {
      const w = sandWorld(seed);
      const path = slideCells(w);
      const at = sandField(w)!;
      const stair = [...sandPlan().values()].filter((c) => c.stair).map((c) => at(c.u, c.v));
      const bad: string[] = [];
      for (const p of [...path, ...stair]) {
        const c = w.cell(...p);
        const two = view.decos[c.deco!]!(w, c, ...p, AT_DECO) ?? [];
        const three = view3d.decos[c.deco!]!(w, c, ...p, AT_DECO) ?? [];
        if (!two.length || JSON.stringify(two) !== JSON.stringify(three)) bad.push(`${key(p)}: 2D und 3D verschieden`);
        for (const [x, y, z, bw, bd, , side, top] of two) {
          // genau an der Kante des Felds geschnitten (bis auf ein Zehntausendstel, wie `stripSheets` schneidet)
          if (x < p[0] - 1e-3 || y < p[1] - 1e-3 || x + bw > p[0] + 1 + 1e-3 || y + bd > p[1] + 1 + 1e-3)
            bad.push(`${key(p)}: Quader ragt hinaus`);
          if (z < groundUnder(w, c, p) - BED - 1e-9) bad.push(`${key(p)}: Quader im Boden`);
          for (const col of [side, top])
            if (red(col) || col.toLowerCase() === ACTION_GOLD.toLowerCase()) bad.push(`${key(p)}: Farbe ${col}`);
        }
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
      // je Welt und Feld einmal gebaut
      const c1 = w.cell(...path[1]!);
      expect(duenenBoxes(w, c1, ...path[1]!)).toBe(duenenBoxes(w, c1, ...path[1]!));
      // der Boden der Rinne lückenlos längs des Bogens vom Startplatz bis zum Kissen, auf der Höhe, die die Fahrt liest
      const b = slideBend(w)!;
      const boxes = [...troughOf(w).values()].flat();
      const floor = boxes.filter((bx) => bx[6] === DUENEN_COLORS.bed[0]);
      const gaps: string[] = [];
      for (let s = b.arcs[0]! + 0.6; s < b.arcs.at(-1)! - 0.6; s += 0.05) {
        const q = b.curve.at(s);
        const under = floor.flatMap((bx) => {
          const band = bx[10];
          const h = band && heightOn(band.pts, q.x + 0.5 - bx[0], q.y + 0.5 - bx[1]);
          return !band || h === undefined ? [] : [bx[2] + h + band.h];
        });
        if (!under.length || under.every((z) => Math.abs(z - slideZAt(w, s)) > 0.02)) gaps.push(s.toFixed(2));
      }
      expect(gaps, `Seed ${seed}`).toEqual([]);
      // keine Mittellinie: Nichts liegt als Streifen längs der Mitte (die Riffeln liegen quer, die Wälle außen)
      expect(underTrough(w), `Seed ${seed}`).toEqual([]);
      const along = boxes.filter(
        (bx) =>
          bx[10] &&
          bx[6] !== DUENEN_COLORS.bed[0] &&
          bx[6] !== DUENEN_COLORS.ripple[0] &&
          bx[6] !== DUENEN_COLORS.fill[0],
      );
      for (const bx of along) {
        const pts = bx[10]!.pts;
        for (let k = 0; k < pts.length; k += 3) {
          const d = nearestArc(w, bx[0] - 0.5 + pts[k]!, bx[1] - 0.5 + pts[k + 1]!).d;
          expect(d, 'Wall').toBeGreaterThan(TROUGH.half - 0.02);
        }
      }
      const ripples = boxes.filter((bx) => bx[6] === DUENEN_COLORS.ripple[0]);
      expect(ripples.length).toBeGreaterThan(20);
    },
  );

  it('die Dinge der Rutsche zeichnet die Wüste in 2D und 3D', () => {
    for (const d of DUENEN_DECOS) {
      expect(view.decos[d], d).toBeDefined();
      expect(view3d.decos[d], d).toBeDefined();
    }
  });
});

describe('Dünenrutsche: Töne', () => {
  const at = (what: Parameters<typeof duenenFx>[0]['what']) =>
    duenenFx({ type: 'ride', what, id: DUENENRUTSCHE, x: 0, y: 0 });

  it('ein einziger Ton beim Losrutschen: weich gleitend G5 hinab zu C5, leise, pentatonisch; alles andere still (Hüpfer, Herz, Sand); ein anderes Fahrzeug nicht', () => {
    expect(at('go')!.score).toBe(SWOOSH);
    expect(SWOOSH).toHaveLength(1);
    const [[f, len, , gain, glide]] = SWOOSH as unknown as [[number, number, string, number, number]];
    expect(penta(f)).toBe(true);
    expect(penta(f * glide)).toBe(true);
    expect(gain).toBeLessThanOrEqual(0.04);
    expect(len).toBeLessThanOrEqual(1.2);
    for (const what of ['board', 'wave', 'arrive', 'alight', 'nudge', 'leave', 'shoo', 'stop', 'snore'] as const)
      expect(at(what)!.score, what).toEqual([]);
    expect(at('board')).toMatchObject({ who: 'player', heart: true });
    expect(at('arrive')!.burst?.length).toBeGreaterThan(0);
    expect(duenenFx({ type: 'ride', what: 'go', id: 'baumrutsche', x: 0, y: 0 })).toBeUndefined();
    expect(view.rideFx?.({ type: 'ride', what: 'go', id: DUENENRUTSCHE, x: 0, y: 0 }, undefined as never)?.score).toBe(
      SWOOSH,
    );
  });

  it('eine ganze Fahrt: ein Ton beim Losrutschen, unterwegs still (nichts im Takt), auch bei Druck', () => {
    const w = sandWorld(1);
    const a = atTop(w);
    const done = slide(run(a.s, w, [TICK]).s, w, a.dir, true);
    const sounding = own(done.events).filter((e) => (duenenFx(e)?.score.length ?? 0) > 0);
    expect(sounding.map((e) => e.what)).toEqual(['go']);
  });
});
