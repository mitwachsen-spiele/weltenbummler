// Drehkran, die zweite Rundfahrt der Lava-Welt (#96, Aufgabe 8, Plan docs/games/lavawelt.md): Eintrag (Schleife, fliegt,
// 25–45 s, vom ersten Besuch an, Glitzi sitzt mit), Form der Runde (hinaus bis über die Mitte des Sees, einmal herum,
// herein; nie über den Klippen, ein guter Teil über der Lava; Bild und Regeln auf derselben Form), Lage je Seed (Mast fest
// am Ostufer, Basaltkreis davor begehbar und zu Fuß erreichbar, niemand wohnt dort, Warteplätze nie im Ring des
// Stapftopfs), fahren (einsteigen, eine Runde, aussteigen neben dem Kreis, nie auf Lava danach, die erste Fahrt gemerkt),
// Sehenswürdigkeit, Bild (Topf am Kreis mit goldenem Rand bis zur ersten Fahrt, unterwegs hoch am Arm mit Figur, Glitzis
// Platz an der Spitze, Glieder des Arms vom Mast bis zur Spitze, ruhig bei reduzierter Bewegung, kein Rot) und Töne.
// Reine Regeln über `step` mit der Lava-Welt und der Fahr-Engine, nur mit Schalter (`tryLive('lava')`). Ganze Welten:
// Seeds 1–20 im tiefen Lauf.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import {
  ARM_Z,
  BAIL,
  BALL,
  HANG,
  KRAN_COLORS,
  LINK,
  LINK_H,
  kranParts,
  kranSpare,
} from '../../../../data/games/worlds/lava/mitwachsen-kran-model';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { haltSight, parked } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import { withPillion, type RideAt, type RideBody } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import { goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, FAHRT_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { inShape, lavaPlan, onIsland } from './mitwachsen-lava';
import { lavaField } from './mitwachsen-topf';
import {
  KRAN,
  KRAN_SPEC,
  kran,
  kranLegs,
  kranPath,
  kranRoute,
  mastIn,
  reachAt,
  roundSpan,
  SMOOTH,
  swingAt,
} from './mitwachsen-kran';
import {
  JUMP,
  KRAN_ID,
  KranFx,
  LIFT,
  OVER_LAKE,
  SKIP,
  kranBodies,
  kranDeco,
  kranFx,
  liftAt,
} from './mitwachsen-kran-look';
import { pack } from '.';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const SEEDS = seedsFor(seedRange(1, 20));
const RULES = [LAVA_PACK, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const TICK: Cmd = { type: 'tick' };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const AT = { now: 0, frac: 1, reduced: false, lit: false };
/** Takte einer Runde (wie `rideTicks` der Fahr-Engine, solange sie in `ticks` liegt): Länge / Tempo */
const lapTicks = (len: number) => Math.round(len / KRAN_SPEC.pace!);
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach im Bett der Lava-Welt, beim ersten Besuch (kein Eintrag im Spielstand) */
function awake(w: World): State {
  const s0 = initialState(w, { openGates: [...OPEN], packs: {} });
  const [x, y] = w.homes.lava.bed;
  return run({ ...s0, player: { x, y, dir: 's' } }, w, [{ type: 'move', dir: 's' }, ...ticks(3)]).s;
}

/** Die Figur auf einem Nachbarfeld von `p` (nicht auf `skip`), zu ihm schauend; ein Tier dort geht aus dem Weg */
function beside(s: State, w: World, p: Point, skip: ReadonlySet<string> = new Set()): { s: State; dir: Dir } {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [p[0] - dx, p[1] - dy];
    if (skip.has(key([x, y])) || standHeight(w, s.openGates, x, y) === null) continue;
    if (!canStep(w, s.openGates, x, y, p[0], p[1])) continue;
    const animals = s.animals.filter((a) => a.aloft || a.buddy || a.x !== x || a.y !== y);
    return { s: { ...s, animals, player: { x, y, dir } }, dir };
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

/** Einsteigen am Kreis und fahren, bis sie ausgestiegen ist; `press` drückt unterwegs alle paar Takte */
function ride(s: State, w: World, press = false): Run & { took: number } {
  const r = kranRoute(w)!;
  const { s: at, dir } = beside(s, w, r.stops.home, r.on);
  let cur = run(at, w, [{ type: 'move', dir, fresh: true }]);
  const events = [...cur.events];
  let took = 0;
  for (let i = 0; i < 2500 && (cur.s.ride || i === 0); i++) {
    const p = press && i > 25 && i % 7 === 0;
    cur = run(cur.s, w, [p ? { type: 'move', dir: 'n', fresh: true } : TICK]);
    events.push(...cur.events);
    if (cur.s.ride) took = i + 1;
  }
  return { s: cur.s, events, took };
}

/** Ein Zustand mitten in der Fahrt bei Fortschritt `pos` */
const riding = (s: State, pos: number): State => ({
  ...s,
  ride: { id: KRAN, phase: 'go', at: s.tick, pos, speed: 0.3, to: 'home', feast: false, jingleAt: 0, greeted: [] },
});

describe('Drehkran: Eintrag', () => {
  it('eine zweite Rundfahrt der Lava-Welt in `RIDES` (Schleife, ohne Wimpel, Halt auf der Lichtung und Tunnel), immer da, Glitzi sitzt mit; Signal eindeutig, pentatonisch; im Paket', () => {
    expect(KRAN_SPEC).toMatchObject({ id: 'kran', gate: 'lava', loop: true, always: true, perch: true, pace: 0.3 });
    expect(KRAN_SPEC.signal).toEqual([523.25, 783.99, 880]); // Spieluhr C5 → G5 → A5
    expect(KRAN_SPEC.out ?? KRAN_SPEC.pennant ?? KRAN_SPEC.tunnel).toBeUndefined();
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    const penta = (hz: number) => [0, 2, 4, 7, 9].includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
    expect(KRAN_SPEC.signal.every(penta)).toBe(true);
    expect(OVER_LAKE.map((s) => s[0]).every(penta)).toBe(true);
    expect(pack.rules?.more).toContain(kran);
    expect(kran.spec).toBe(KRAN_SPEC);
    expect('ready' in kran).toBe(false); // er ist immer da (`RideSpec.always`)
    expect('laps' in kran).toBe(false); // eine Runde, keine Zahlensteine
    // langsamer als die Figur zu Fuß (knapp 4 Felder je s)
    expect(KRAN_SPEC.pace!).toBeLessThan(0.4);
  });

  it('kein Rot: Farben von Mast, Arm, Bügel und Seil', () => {
    const hue = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
      const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
      if (max === min) return -1;
      const h =
        max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
      return (h * 60 + 360) % 360;
    };
    const colors = Object.values(KRAN_COLORS).flatMap((c) => [...c]);
    expect(colors.filter((c) => hue(c) >= 0 && (hue(c) < 18 || hue(c) > 330))).toEqual([]);
  });
});

describe('Drehkran: Form der Runde', () => {
  const path = kranPath();
  const plan = lavaPlan();
  const [a, b] = roundSpan();

  it('hinaus vom Halt bis über die Mitte des Sees, einmal herum, herein; jedes Feld neben dem vorigen; 25–45 s', () => {
    const { out, round, back } = kranLegs();
    expect(out[0]).toEqual(LAVA.crane.halt);
    expect(out.at(-1)).toEqual(LAVA.lake.at); // Arm 14: genau über der Mitte des Sees (der Insel des Kochtopfbergs)
    expect(round[0]).toEqual(LAVA.lake.at);
    expect(round.at(-1)).toEqual(LAVA.lake.at);
    expect(back.at(-1)).toEqual(LAVA.crane.halt);
    path.forEach((p, i) => {
      const q = path[i + 1];
      if (q) expect(Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]), `Schritt ${i}`).toBe(1);
    });
    const n = lapTicks(path.length - 1);
    expect(n).toBeGreaterThanOrEqual(250);
    expect(n).toBeLessThanOrEqual(450);
    // die Runde geht ganz um den Mast herum
    const angles = new Set(
      round.map(([u, o]) => Math.round((Math.atan2(o - LAVA.crane.at[1], u - LAVA.crane.at[0]) * 4) / Math.PI)),
    );
    expect(angles.size).toBeGreaterThanOrEqual(8);
  });

  it('nie über dem Rand und nie außerhalb der Fläche; ein guter Teil über der Lava, der Rest über dem Boden der Welt', () => {
    const outside = path.filter(
      ([u, o]) => !inShape(u, o) || (plan.get(`${u},${o}`)?.kind === 'cliff' && !onIsland(u, o)),
    );
    expect(outside).toEqual([]);
    // über dem See: über Lava, Krustensaum oder der Insel des Kochtopfbergs (gemessen gut 30 %)
    const over = path.filter(([u, o]) => plan.get(`${u},${o}`)?.kind !== 'floor' || onIsland(u, o)).length;
    expect(over / path.length).toBeGreaterThan(0.3);
    expect(path.filter(([u, o]) => plan.get(`${u},${o}`)?.kind === 'lava').length).toBeGreaterThan(10);
    // hinter dem Mast eingezogen, zum See ganz draußen
    expect(reachAt(0)).toBe(LAVA.crane.arm);
    expect(reachAt(Math.PI)).toBe(LAVA.crane.back);
    expect(LAVA.crane.at[0] + LAVA.crane.back).toBeLessThan(LAVA.shape.rx);
  });

  it('Bild und Regeln auf derselben Form: Der Topf im Bild liegt nie weiter als gut ein Feld vom Feld der Regeln (Treppe der Felder gegen den glatten Bogen)', () => {
    const len = path.length - 1;
    expect(swingAt(0).at).toEqual([...LAVA.crane.halt]);
    expect(swingAt(len).at[0]).toBeCloseTo(LAVA.crane.halt[0]);
    expect(swingAt(len).at[1]).toBeCloseTo(LAVA.crane.halt[1]);
    // über der Mitte des Sees biegt der Topf in einem Bogen in die Runde (Aufgabe 17), knapp ein Feld neben ihr
    expect(Math.hypot(swingAt(a).at[0] - LAVA.lake.at[0], swingAt(a).at[1] - LAVA.lake.at[1])).toBeLessThan(1.25);
    for (let p = 0; p <= len; p += 0.25) {
      const [u, o] = swingAt(p).at;
      const cell = path[Math.floor(p)]!;
      expect(Math.hypot(u - cell[0], o - cell[1]), `bei ${p}`).toBeLessThan(1.6);
    }
    expect(swingAt((a + b) / 2).a).toBeCloseTo(Math.PI); // in der Mitte der Runde hinter dem Mast
  });

  // Aufgabe 17 „Kran ohne Ruckeln“: Feld für Feld gelesen sprang der Winkel je Feld 0 bis 0,2 (die Felder liegen ungleich
  // dicht auf dem Bogen), der Arm stand fast still und ruckte wieder an; am Übergang von „hinaus“ zu „herum“ bog der
  // Topf in einer Ecke ab (Tempo 1 → 0,9 und 90° von einem Bild zum nächsten)
  it('ohne Ruckeln: der Arm dreht gleichmäßig, nie rückwärts, Tempo und Kurs des Topfs ändern sich nur sacht', () => {
    const d = 0.05;
    const turn: number[] = [];
    const arc: number[] = [];
    for (let p = a; p + d <= b; p += d) {
      turn.push((swingAt(p + d).a - swingAt(p).a) / d);
      arc.push(turn.at(-1)! * swingAt(p).r);
    }
    expect(Math.min(...turn)).toBeGreaterThan(0);
    // die Felder der Regeln ziehen gleich schnell vorbei: auf dem Bogen etwa ein Feld je Feld Fortschritt (draußen über
    // dem See dreht der Arm darum langsamer als hinter dem Mast, eingezogen), nie stehend, nie doppelt so schnell; nur in
    // den Bögen am Anfang und Ende der Runde dreht er erst an (dort fährt der Arm noch aus bzw. schon ein)
    const inner = arc.slice((2 * SMOOTH) / d, -(2 * SMOOTH) / d);
    expect(Math.min(...inner)).toBeGreaterThan(0.6);
    expect(Math.max(...arc)).toBeLessThan(1.1);
    const mean = (2 * Math.PI) / (b - a);
    // stetig: zwischen zwei Proben (ein Zwanzigstel Feld) ändert sich die Drehgeschwindigkeit kaum
    expect(Math.max(...turn.slice(1).map((v, i) => Math.abs(v - turn[i]!))) / mean).toBeLessThan(0.05);
    // die ganze Strecke: der Topf gleitet ohne Halt, ohne Sprung und ohne Ecke (Felder je Feld Fortschritt, Kurs)
    const len = path.length - 1;
    const v: number[] = [];
    const course: number[] = [];
    for (let p = 0; p + d <= len; p += d) {
      const [[x0, y0], [x1, y1]] = [swingAt(p).at, swingAt(p + d).at];
      v.push(Math.hypot(x1 - x0, y1 - y0) / d);
      course.push(Math.atan2(y1 - y0, x1 - x0));
    }
    expect(Math.min(...v)).toBeGreaterThan(0.5);
    expect(Math.max(...v)).toBeLessThan(1.2);
    expect(Math.max(...v.slice(1).map((x, i) => Math.abs(x - v[i]!)))).toBeLessThan(0.05);
    const bends = course
      .slice(1)
      .map((c, i) => Math.abs(Math.atan2(Math.sin(c - course[i]!), Math.cos(c - course[i]!))));
    expect(Math.max(...bends)).toBeLessThan(0.05); // höchstens knapp 3° je Zwanzigstel Feld
  });
});

describe('Drehkran: Lage', () => {
  /** Mast und Kreis: am Platz, der Mast fest, der Kreis freier Basalt, zu Fuß erreichbar, niemand wohnt dort */
  function placeFaults(w: World, r: RideRoute): string[] {
    const bad: string[] = [];
    const at = lavaField(w)!;
    const [mast, halt] = [at(...LAVA.crane.at), at(...LAVA.crane.halt)];
    if (key(mastIn(w)!) !== key(mast)) bad.push('Mast nicht am Platz');
    if (key(r.stops.home) !== key(halt)) bad.push('Kreis nicht am Platz');
    const m = w.cell(...mast);
    if (m.deco !== 'cranemast' || !m.solid || m.region !== 'lava') bad.push('Mast nicht fest');
    const c = w.cell(...halt);
    if (c.deco !== 'cranestop' || c.solid || c.lane || c.ground !== 'basalt' || c.region !== 'lava')
      bad.push(`Kreis ${c.deco}`);
    const foot = new Set(reachable(w, [], w.homes.lava.wake[0]!).map(key));
    const spawns = new Set([...w.spawns.values()].map(key));
    if (!foot.has(key(halt)) || spawns.has(key(halt)) || spawns.has(key(mast)))
      bad.push('Kreis nicht zu Fuß oder dort wohnt ein Tier');
    return bad;
  }

  /** Warteplätze neben dem Kreis (nie im Ring des Stapftopfs), eine fliegende Runde, die über der Lava-Welt bleibt */
  function routeFaults(w: World, r: RideRoute): string[] {
    const bad: string[] = [];
    const halt = r.stops.home;
    for (const q of r.seats.home)
      if (cheb(q, halt) > 3 || r.on.has(key(q)) || w.cell(...q).lane) bad.push(`Warteplatz ${key(q)}`);
    if (r.seats.home.length < 3) bad.push('keine Warteplätze');
    if (!r.loop || !r.solo || !r.air) bad.push('keine fliegende Runde');
    if (key(r.path[0]!) !== key(halt) || key(r.path.at(-1)!) !== key(halt)) bad.push('Enden');
    // jedes Feld der Strecke gehört der Lava-Welt (nie über ihren Rand hinaus)
    for (const p of r.path) if (w.realm(...p) !== 'lava') bad.push(`${key(p)} nicht in der Lava-Welt`);
    return bad;
  }

  function faults(w: World): string[] {
    const r = kranRoute(w);
    return r ? [...placeFaults(w, r), ...routeFaults(w, r)] : ['kein Drehkran'];
  }

  it.each(SEEDS)('Seed %i: Mast fest am Ostufer, Kreis davor, die Runde bleibt über der Lava-Welt', (seed) => {
    expect(faults(lavaWorld(seed)), `Seed ${seed}`).toEqual([]);
  });

  it('ohne Lava-Welt gibt es keinen Drehkran (keine Strecke, kein Mast, keine Körper)', () => {
    const w = worldOf(1, [EIS_PACK]);
    expect(kranRoute(w)).toBeUndefined();
    expect(mastIn(w)).toBeUndefined();
    const s = initialState(w, { openGates: [...OPEN], packs: {}, position: [...w.homes.lichtung.bed] });
    expect(kranBodies(s, w, AT)).toEqual([]);
  });
});

describe('Drehkran: vom ersten Besuch an', () => {
  it('ohne Eintrag im Spielstand steht der Topf auf dem Kreis (mit goldenem Rand), der Arm reicht nur bis über ihn', () => {
    const w = lavaWorld(1);
    const r = kranRoute(w)!;
    const s = awake(w);
    expect(stageOf(s.packs, KRAN)).toBeUndefined();
    expect(parked(KRAN_SPEC, r, s, w)?.seat).toEqual(r.stops.home);
    const bodies = kranBodies(s, w, AT);
    const pot = bodies.find((b) => b.id === KRAN_ID)!;
    expect(pot.x).toBeCloseTo(r.stops.home[0]);
    expect(pot.y).toBeCloseTo(r.stops.home[1]);
    expect(pot.z).toBe(w.cell(...r.stops.home).h); // auf dem Boden
    expect(pot.seat).toBeUndefined();
    expect(pot.key.endsWith(':10')).toBe(true); // goldener Rand, ohne Figur
    const links = bodies.filter((b) => b.id.startsWith('kran:glied:'));
    expect(links.length).toBeGreaterThanOrEqual(1);
    expect(links.length).toBeLessThanOrEqual(Math.ceil(1 / LINK));
  });

  it.each(SEEDS.slice(0, 6))(
    'Seed %i: Glitzi führt vom Bett aus auch zum Halt des Drehkrans, bis er einmal gefahren ist',
    (seed) => {
      const w = lavaWorld(seed);
      const bed = w.homes.lava.bed;
      const s = { ...awake(w), player: { x: bed[0], y: bed[1], dir: 's' as Dir } };
      expect(pack.sights?.map((x) => x.id)).toContain('halt:kran');
      expect(haltSight(kran).cells(w, s)).toEqual([kranRoute(w)!.stops.home]);
      expect(goalsOf(s, w, sightsOf([LAVA_PACK])).map((g) => g.sight.id)).toContain('halt:kran');
      const done = { ...s, found: [...s.found, 'halt:kran'] };
      expect(goalsOf(done, w, sightsOf([LAVA_PACK])).map((g) => g.sight.id)).not.toContain('halt:kran');
    },
  );
});

describe('Drehkran: fahren', () => {
  it.each(seedsFor(seedRange(1, 6)))(
    'Seed %i: einsteigen am Kreis, einmal herum (25–45 s), aussteigen neben dem Kreis, nie auf Lava; auch bei Druck; die erste Fahrt gemerkt',
    (seed) => {
      const w = lavaWorld(seed);
      const bad: string[] = [];
      const s = awake(w);
      const r = kranRoute(w)!;
      if (!parked(KRAN_SPEC, r, s, w)) bad.push('steht nicht am Kreis');
      const done = ride(s, w, true);
      const ev = done.events.flatMap((e) => (e.type === 'ride' && e.id === KRAN ? [e.what] : []));
      for (const what of ['board', 'go', 'wave', 'arrive', 'alight'] as const)
        if (!ev.includes(what)) bad.push(`ohne ${what}`);
      if (done.took < 250 || done.took > 450 + 60) bad.push(`${done.took} Takte`);
      const end: Point = [done.s.player.x, done.s.player.y];
      if (cheb(end, r.stops.home) > 3) bad.push('nicht am Kreis ausgestiegen');
      if (w.cell(...end).ground === 'lava' || standHeight(w, done.s.openGates, ...end) === null)
        bad.push('steht nach der Fahrt nicht auf festem Boden');
      if (!ridden(done.s.packs, KRAN)) bad.push('erste Fahrt nicht gemerkt');
      if (stageOf(done.s.packs, KRAN) !== 'bereit') bad.push('ohne Eintrag nach der ersten Fahrt');
      if (!parked(KRAN_SPEC, r, done.s, w)) bad.push('danach nicht wieder am Kreis');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Drehkran: Bild', () => {
  it('unterwegs hängt der Topf hoch am Arm, die Figur darin, Glitzi auf der Spitze (Mitfahrer im Platz `spare`); kein Gold mehr', () => {
    const w = lavaWorld(1);
    const s = riding(awake(w), (roundSpan()[0] + roundSpan()[1]) / 2);
    const floor = w.cell(...mastIn(w)!).h;
    const bodies = kranBodies(s, w, AT);
    const pot = bodies.find((b) => b.id === KRAN_ID)!;
    expect(pot).toMatchObject({ seat: true, aloft: true, foot: 0 });
    expect(pot.z).toBeCloseTo(floor + HANG);
    expect(pot.spare).toBeUndefined(); // ohne Glitzi kein Platz
    expect(pot.key.endsWith(':01')).toBe(true); // kein Gold, mit Figur
    const glitzi = {
      ...s,
      animals: [...s.animals, { ...s.animals[0]!, id: 'drache', aboard: true as const }],
    } as State;
    const withG = kranBodies(glitzi, w, AT).find((b) => b.id === KRAN_ID)!;
    const spare = kranSpare(Number(withG.key.split(':')[2]));
    expect(withG.spare).toMatchObject({ f: spare.f, r: spare.r, scale: spare.scale });
    expect(withG.spare!.z).toBeCloseTo(spare.z); // unterwegs hängt das Seil genau auf einer Stufe
    // Glitzi sitzt oben auf der Kugel, die Kugel auf dem Glied an der Spitze
    expect(pot.z + withG.spare!.z).toBeCloseTo(floor + ARM_Z + LINK_H / 2 + BALL);
    const rider: RideBody = {
      id: 'glitzi:zug',
      key: 'g',
      x: 0,
      y: 0,
      z: 0,
      dir: 's',
      parts: [[0, 0, 0, 1, 1, 1, '#8fe0c4']],
      pillion: true,
    };
    const sat = withPillion([withG, rider]);
    expect(sat).toHaveLength(1);
    expect(sat[0]!.parts.some((p) => p[2] >= withG.spare!.z - 0.01 && p[6] === '#8fe0c4')).toBe(true);
  });

  // Aufgabe 17: Die Kugel sitzt auf dem Glied an der Spitze (nicht mehr im Modell des Topfs), der Topf hängt stufenlos
  it('die Kugel an der Spitze und Glitzi liegen über dem letzten Glied (sichtbar), der Arm kommt vor dem Topf', () => {
    const w = lavaWorld(1);
    const floor = w.cell(...mastIn(w)!).h;
    const glitzi = (s: State) =>
      ({ ...s, animals: [...s.animals, { ...s.animals[0]!, id: 'drache', aboard: true as const }] }) as State;
    // am Kreis, mitten im Abheben (zwischen zwei Stufen des Seils), unterwegs
    for (const p of [0, 0.37, 1.13, 5, (roundSpan()[0] + roundSpan()[1]) / 2]) {
      const bodies = kranBodies(glitzi(riding(awake(w), p)), w, AT);
      const pot = bodies.find((b) => b.id === KRAN_ID)!;
      const last = bodies.filter((b) => b.id.startsWith('kran:glied:')).at(-1)!;
      expect(last).toMatchObject({ id: 'kran:glied:spitze', key: 'kran:glied:spitze' });
      expect(last.x).toBeCloseTo(pot.x);
      expect(last.y).toBeCloseTo(pot.y);
      const linkTop = last.z + LINK_H;
      const brass = KRAN_COLORS.brass[0];
      // die Kugel: das Messingteil auf dem Glied an der Spitze; im Modell des Topfs gibt es keine mehr
      const ball = last.parts.find((q) => q[6] === brass)!;
      expect(last.z + ball[2]).toBeCloseTo(linkTop); // Unterkante auf dem Glied
      expect(last.z + ball[2] + ball[5]).toBeGreaterThan(linkTop); // Oberkante darüber
      expect(last.z + ball[2] + ball[5]).toBeCloseTo(floor + ARM_Z + LINK_H / 2 + BALL);
      const rope = Number(pot.key.split(':')[2]);
      expect(kranParts({ rider: true, rope }).some((q) => q[6] === brass && q[2] > BAIL)).toBe(false);
      // Glitzi sitzt genau auf der Kugel, wie hoch der Topf auch gerade hängt
      expect(pot.z + pot.spare!.z).toBeCloseTo(last.z + ball[2] + ball[5]);
      expect(floor + ARM_Z).toBeLessThan(linkTop);
      // 2D zeichnet Körper in der Luft in ihrer Folge: erst alle Glieder, dann der Topf mit Glitzi
      expect(bodies.indexOf(pot)).toBe(bodies.length - 1);
      // das Seil reicht bis ans Glied, nie darunter zu kurz und nie darüber hinaus (sein Ende steckt im Glied)
      const ropeParts = kranParts({ rider: true, rope }).filter((q) => q[6] === KRAN_COLORS.rope[0]);
      expect(ropeParts).toHaveLength(1);
      for (const q of ropeParts) {
        expect(pot.z + q[2] + q[5]).toBeGreaterThanOrEqual(last.z - 1e-9);
        expect(pot.z + q[2] + q[5]).toBeLessThan(linkTop);
      }
    }
  });

  it('ohne Ruckeln: der Topf steigt und sinkt stufenlos, nur das Seil im Modell hat feste Stufen', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const len = kranRoute(w)!.path.length - 1;
    const zs: number[] = [];
    const keys = new Set<string>();
    for (let p = 0; p <= len; p += 0.05) {
      const pot = kranBodies(riding(s, p), w, AT).find((b) => b.id === KRAN_ID)!;
      zs.push(pot.z);
      keys.add(pot.key);
    }
    const dz = zs.slice(1).map((z, i) => Math.abs(z - zs[i]!));
    // je Zwanzigstel Feld höchstens so weit, wie das sanfte Heben (`liftAt`) steigt: 1,5 · HANG / LIFT · 0,05
    expect(Math.max(...dz)).toBeLessThan((1.5 * HANG * 0.05) / LIFT + 1e-6);
    expect(dz.filter((d) => d > 0).length).toBeGreaterThan(2 * 20); // steigt und sinkt in vielen kleinen Schritten
    expect(keys.size).toBeLessThanOrEqual(2 * (HANG * 10 + 1)); // nur so viele Formen wie Stufen des Seils
  });

  it('die Glieder des Arms liegen auf einer Linie vom Mast bis zur Spitze über dem Topf, alle auf Höhe des Arms', () => {
    const w = lavaWorld(3);
    const s = awake(w);
    const mast = mastIn(w)!;
    const floor = w.cell(...mast).h;
    for (const p of [0, 5, roundSpan()[0], roundSpan()[0] + 20, roundSpan()[1] + 4]) {
      const bodies = kranBodies(riding(s, p), w, AT);
      const pot = bodies.find((b) => b.id === KRAN_ID)!;
      const links = bodies.filter((b) => b.id.startsWith('kran:glied:'));
      const reach = Math.hypot(pot.x - mast[0], pot.y - mast[1]);
      expect(links.length).toBe(Math.max(1, Math.ceil(reach / LINK)));
      const last = links.at(-1)!;
      expect(last.x).toBeCloseTo(pot.x);
      expect(last.y).toBeCloseTo(pot.y);
      for (const l of links) {
        expect(l.z).toBeCloseTo(floor + ARM_Z - LINK_H / 2);
        // auf der Linie Mast → Spitze
        const cross = (l.x - mast[0]) * (pot.y - mast[1]) - (l.y - mast[1]) * (pot.x - mast[0]);
        expect(Math.abs(cross) / Math.max(reach, 1e-6)).toBeLessThan(1e-6);
        expect(l.aloft).toBe(true);
      }
      // der Topf schaut vom Mast weg (die Figur sieht hinaus)
      if (reach > 0.5) expect(Math.cos(pot.yaw! - Math.atan2(pot.y - mast[1], pot.x - mast[0]))).toBeCloseTo(1);
    }
  });

  // Aufgabe 17: Früher lagen die Glieder gleichmäßig zwischen Mast und Spitze, kam eines dazu, rückten alle ein Stück
  it('ohne Ruckeln: die Glieder liegen in festem Abstand vom Mast, kein Glied springt von Bild zu Bild, die Spitze bleibt hell', () => {
    const w = lavaWorld(2);
    const s = awake(w);
    const mast = mastIn(w)!;
    const len = kranRoute(w)!.path.length - 1;
    let last = new Map<string, RideBody>();
    for (let p = 0; p <= len; p += 0.05) {
      const links = kranBodies(riding(s, p), w, AT).filter((b) => b.id.startsWith('kran:glied:'));
      const tip = links.at(-1)!;
      expect(tip.id).toBe('kran:glied:spitze');
      expect(tip.key).toBe('kran:glied:spitze');
      links.slice(0, -1).forEach((l, j) => {
        expect(Math.hypot(l.x - mast[0], l.y - mast[1])).toBeCloseTo(LINK * (j + 1), 9);
        expect(l.key).toBe(`kran:glied:${j % 2}`);
      });
      // je Kennung: von Bild zu Bild (ein Zwanzigstel Feld) nur ein kleines Stück weiter
      for (const l of links) {
        const was = last.get(l.id);
        if (was) expect(Math.hypot(l.x - was.x, l.y - was.y), `${l.id} bei ${p}`).toBeLessThan(0.1);
      }
      last = new Map(links.map((l) => [l.id, l]));
    }
  });

  it('er hebt sanft ab und setzt sich sanft; auf der Runde schwingt er nach; bei reduzierter Bewegung und `calm` ruhig', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const len = kranRoute(w)!.path.length - 1;
    expect(liftAt(0, len)).toBe(0);
    expect(liftAt(LIFT / 2, len)).toBeCloseTo(0.5);
    expect(liftAt(LIFT, len)).toBe(1);
    expect(liftAt(len, len)).toBe(0);
    const mid = (roundSpan()[0] + roundSpan()[1]) / 2;
    const pot = (st: State, at: RideAt = AT) => kranBodies(st, w, at).find((b) => b.id === KRAN_ID)!;
    expect(pot(riding(s, mid)).bank).toBeGreaterThan(0);
    expect(pot(riding(s, mid), { ...AT, calm: true }).bank).toBeUndefined();
    const reduced = pot(riding(s, mid + 3), { ...AT, reduced: true });
    expect(reduced.bank).toBeUndefined();
    expect(reduced.yaw).toBeUndefined();
    // in festen Bildern: bei reduzierter Bewegung derselbe Ort über `JUMP` Felder
    const r1 = pot(riding(s, JUMP * 3 + 1), { ...AT, reduced: true });
    const r2 = pot(riding(s, JUMP * 3 + 5), { ...AT, reduced: true });
    expect([r1.x, r1.y]).toEqual([r2.x, r2.y]);
  });

  it('Mast und Kreis: Mast hoch bis zum Arm, Kreis flach; nie Orange', () => {
    const w = lavaWorld(1);
    const mast = mastIn(w)!;
    const halt = kranRoute(w)!.stops.home;
    const mb = kranDeco(w, w.cell(...mast), ...mast, {} as never) ?? [];
    const top = Math.max(...mb.map((b) => b[2] + b[5]));
    expect(top).toBeGreaterThan(w.cell(...mast).h + ARM_Z);
    const sb = kranDeco(w, w.cell(...halt), ...halt, {} as never) ?? [];
    expect(sb.length).toBeGreaterThan(3);
    expect(sb.every((b) => b[5] <= 0.1)).toBe(true);
    expect([...mb, ...sb].map((b) => b[6].toLowerCase()).filter((c) => c === '#ff7a1a')).toEqual([]);
  });
});

describe('Drehkran: Töne', () => {
  it('Signal, Einsteigen, Winken, Ankommen, Aussteigen; ein anderes Fahrzeug nicht', () => {
    for (const what of ['board', 'go', 'wave', 'arrive', 'alight', 'nudge', 'stop'] as const)
      expect(kranFx({ type: 'ride', what, id: KRAN, x: 0, y: 0 } as never)?.score.length, what).toBeGreaterThan(0);
    expect(kranFx({ type: 'ride', what: 'go', id: 'topf', x: 0, y: 0 } as never)).toBeUndefined();
  });

  it('unterwegs still (#122: kein Ton je Feld), nur über der Mitte des Sees einmal das Glockenspiel; nach einer Pause still', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const fx = new KranFx();
    let notes = 0;
    let lake = 0;
    const [a] = roundSpan();
    const len = kranRoute(w)!.path.length - 1;
    for (let pos = 0; pos <= len; pos += 0.3) {
      const out = fx.ambient(riding(s, pos));
      if (out.length >= OVER_LAKE.length) lake++;
      notes += out.length;
    }
    expect(lake).toBe(1);
    expect(notes).toBe(OVER_LAKE.length); // sonst nichts
    expect(fx.ambient(s)).toEqual([]); // ohne Fahrt still
    const quiet = new KranFx();
    quiet.ambient(riding(s, a - 1));
    expect(quiet.ambient(riding(s, a + SKIP + 1))).toEqual([]); // über die Mitte des Sees in einem Sprung: still
  });
});
