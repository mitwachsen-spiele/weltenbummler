// Hebekran der Lava-Welt (#125 Aufgabe 3, Plan docs/games/lavawelt.md; bis dahin der Drehkran aus #96 Aufgabe 8):
// Eintrag (Spielgerät zwischen zwei Halten, schwebt, Tempo wie Schlitten und Zug, Glitzi sitzt mit), Form (Viertelrunde
// um den Mast vom Halt unten am Rundweg zum Halt oben auf dem Gipfel, der Topf hängt immer über dem Boden darunter, Bild
// und Regeln auf derselben Form), Lage je Seed (Mast fest am Fuß des Terrassenbergs, beide Kreise begehbar und zu Fuß
// erreichbar, niemand wohnt dort), fahren (hinauf und hinunter, aussteigen neben dem Kreis am Ziel, holt das Kind am
// anderen Halt ab, die erste Fahrt gemerkt), Sehenswürdigkeit, Bild (Topf am Kreis mit goldenem Rand bis zur ersten
// Fahrt, Bild für Bild glatt wie der Glutballon, Glitzis Platz an der Spitze, Glieder des Arms vom Mast bis zur Spitze,
// ruhig bei reduzierter Bewegung, kein Rot) und Töne (nur Anheben, oben, Aufsetzen). Reine Regeln über `step` mit der
// Lava-Welt und der Fahr-Engine, nur mit Schalter (`tryLive('lava')`). Ganze Welten: Seeds 1–20 im tiefen Lauf.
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
import { ridden } from '../../mitwachsen-ride-save';
import { withPillion, type RideBody } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import { goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, FAHRT_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lavaField } from './mitwachsen-topf';
import {
  EASE,
  KRAN,
  KRAN_SPEC,
  RISE,
  SINK,
  arcOfLift,
  kran,
  kranLift,
  kranRoute,
  liftAt,
  mastIn,
} from './mitwachsen-kran';
import {
  JUMP,
  KRAN_ID,
  KranFx,
  ON_TOP,
  SKIP,
  TICK_MS,
  kranBodies,
  kranDeco,
  kranFx,
  potAt,
  swingPos,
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
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
/**
 * So viele Takte fährt er hinauf mindestens und höchstens (Phase `go`; gemessen über die Seeds des Laufs: 38 Takte, knapp
 * 4 s, mit sanftem Heben und Aufsetzen; die Strecke ist in jeder Welt gleich, der Grundriss hängt nicht vom Seed ab)
 */
const TRIP = [30, 45] as const;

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
    if (!canStep(w, s.openGates, x, y, p[0], p[1]) || w.cell(x, y).solid) continue;
    const animals = s.animals.filter((a) => a.aloft || a.buddy || cheb([a.x, a.y], [x, y]) > 1);
    return { s: { ...s, animals, player: { x, y, dir } }, dir };
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}

/** Am Halt `end` einsteigen und fahren, bis sie ausgestiegen ist; `press` drückt unterwegs alle paar Takte */
function ride(s: State, w: World, end: 'home' | 'out' = 'home', press = false): Run & { took: number } {
  const r = kranRoute(w)!;
  const { s: at, dir } = beside(s, w, r.stops[end], r.on);
  let cur = run(at, w, [{ type: 'move', dir, fresh: true }]);
  const events = [...cur.events];
  let took = 0; // Takte unterwegs (Phase `go`)
  for (let i = 0; i < 2500 && (cur.s.ride || i === 0); i++) {
    const p = press && i > 25 && i % 7 === 0;
    if (cur.s.ride?.phase === 'go' && !p) took++;
    cur = run(cur.s, w, [p ? { type: 'move', dir: 'n', fresh: true } : TICK]);
    events.push(...cur.events);
  }
  return { s: cur.s, events, took };
}

/** Ein Zustand mitten in der Fahrt bei Fortschritt `pos`, hinauf (`out`) oder hinunter (`home`) */
const riding = (s: State, pos: number, to: 'home' | 'out' = 'out'): State => ({
  ...s,
  ride: { id: KRAN, phase: 'go', at: s.tick, pos, speed: 0.8, to, feast: false, jingleAt: 0, greeted: [] },
});

describe('Hebekran: Eintrag', () => {
  it('ein Spielgerät zwischen zwei Halten der Lava-Welt in `RIDES` (ohne Wimpel, Halt auf der Lichtung und Tunnel), Glitzi sitzt mit; Tempo wie Schlitten und Zug; Signal eindeutig, pentatonisch; im Paket', () => {
    expect(KRAN_SPEC).toMatchObject({ id: 'kran', gate: 'lava', ferry: true, perch: true, pace: 0.8 });
    expect(KRAN_SPEC.pace).toBe(RIDES.find((r) => r.id === 'hoehle')!.pace); // wie der Zug (#125: wie Zug und Schlitten)
    expect(KRAN_SPEC.ticks[0]).toBeLessThan(20); // keine feste Dauer, die das Tempo erzwingt
    expect(KRAN_SPEC.loop ?? KRAN_SPEC.out ?? KRAN_SPEC.pennant ?? KRAN_SPEC.tunnel).toBeUndefined();
    expect(KRAN_SPEC.signal).toEqual([523.25, 783.99, 880]); // Spieluhr C5 → G5 → A5
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    const penta = (hz: number) => [0, 2, 4, 7, 9].includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);
    expect(KRAN_SPEC.signal.every(penta)).toBe(true);
    expect(ON_TOP.map((s) => s[0]).every(penta)).toBe(true);
    expect(pack.rules?.more).toContain(kran);
    expect(kran.spec).toBe(KRAN_SPEC);
    expect('ready' in kran).toBe(false); // er ist immer da (`RideSpec.ferry`)
    expect('laps' in kran).toBe(false); // keine Zahlensteine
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

describe('Hebekran: Form', () => {
  it('Höhe beim Heben: am Halt unten auf dem Boden, weich bis über den Gipfel (`HANG`), oben schwenkend, weich auf den Halt oben', () => {
    expect(HANG).toBeCloseTo(LAVA.zones.terrassen.peak.h - LAVA.floor + LAVA.crane.clear, 9);
    expect(liftAt(0, 0, 4)).toBe(0);
    expect(liftAt(RISE / 2, 0, 4)).toBeCloseTo(HANG / 2);
    expect(liftAt(RISE, 0, 4)).toBe(HANG);
    expect(liftAt(0.5, 0, 4)).toBe(HANG);
    expect(liftAt(1 - SINK, 0, 4)).toBe(HANG);
    expect(liftAt(1, 0, 4)).toBe(4);
    for (let t = 0; t < 1; t += 0.01) expect(Math.abs(liftAt(t + 0.01, 0, 4) - liftAt(t, 0, 4))).toBeLessThan(0.2);
  });

  it.each(SEEDS.slice(0, 6))(
    'Seed %i: die Viertelrunde um den Mast, jedes Feld neben dem vorigen; der Topf hängt immer über dem Boden darunter, Bild und Regeln höchstens zwei Felder auseinander',
    (seed) => {
      const w = lavaWorld(seed);
      const l = kranLift(w)!;
      const bad: string[] = [];
      const arm = Math.hypot(l.r.stops.home[0] - l.mast[0], l.r.stops.home[1] - l.mast[1]);
      l.r.path.forEach((p, i) => {
        const q = l.r.path[i + 1];
        if (q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`Sprung bei ${i}`);
        if (w.realm(...p) !== 'lava') bad.push(`${key(p)} nicht in der Lava-Welt`);
      });
      for (let t = 0; t <= l.curve.length; t += 0.05) {
        const pot = potAt(l, t);
        if (Math.abs(Math.hypot(pot.x - l.mast[0], pot.y - l.mast[1]) - arm) > 1e-6)
          bad.push(`nicht auf dem Kreis bei ${t}`);
        // die Unterkante des Topfs (eine halbe Breite um die Mitte) nie unter dem Boden darunter; schwenkt er oben, mit
        // Luft über jeder Terrasse
        const ground = Math.max(
          ...[
            [0, 0],
            [0.4, 0],
            [-0.4, 0],
            [0, 0.4],
            [0, -0.4],
          ].map(([dx, dy]) => w.cell(Math.round(pot.x + dx!), Math.round(pot.y + dy!)).h),
        );
        const swinging = t > RISE * l.curve.length && t < (1 - SINK) * l.curve.length;
        if (pot.z < ground - 1e-9 || (swinging && pot.z < ground + 0.5))
          bad.push(`zu tief bei ${t.toFixed(2)}: ${pot.z.toFixed(2)} über ${ground}`);
      }
      // Bild und Regeln: der Topf im Bild liegt nie weiter als zwei Felder vom Feld der Regeln (beim Heben geht das Bild
      // erst nach oben, dann holt es zur Seite auf; gemessen höchstens 1,74)
      const len = l.r.path.length - 1;
      for (let p = 0; p <= len; p += 0.25) {
        const s = arcOfLift(l, p, 'out');
        const pot = potAt(l, s);
        const [i, f] = [Math.min(len - 1, Math.floor(p)), p - Math.min(len - 1, Math.floor(p))];
        const [a, b] = [l.r.path[i]!, l.r.path[i + 1]!];
        const far = Math.hypot(pot.x - (a[0] + (b[0] - a[0]) * f), pot.y - (a[1] + (b[1] - a[1]) * f));
        if (far > 2) bad.push(`Bild weit weg bei ${p}: ${far.toFixed(2)}`);
        const back = potAt(l, arcOfLift(l, len - p, 'home'));
        if (Math.hypot(back.x - pot.x, back.y - pot.y) > 1e-9) bad.push(`hinunter anders bei ${p}`);
      }
      expect([...new Set(bad)], `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Hebekran: Lage', () => {
  /** Mast und Kreise: am Platz, der Mast fest, die Kreise freier Basalt, zu Fuß erreichbar, niemand wohnt dort */
  function placeFaults(w: World, r: RideRoute): string[] {
    const bad: string[] = [];
    const at = lavaField(w)!;
    const [mast, halt, top] = [at(...LAVA.crane.at), at(...LAVA.crane.halt), at(...LAVA.crane.top)];
    if (key(mastIn(w)!) !== key(mast)) bad.push('Mast nicht am Platz');
    if (key(r.stops.home) !== key(halt) || key(r.stops.out) !== key(top)) bad.push('Kreise nicht am Platz');
    const m = w.cell(...mast);
    if (m.deco !== 'cranemast' || !m.solid || m.region !== 'lava') bad.push('Mast nicht fest');
    const foot = new Set(reachable(w, [], w.homes.lava.wake[0]!).map(key));
    const spawns = new Set([...w.spawns.values()].map(key));
    for (const p of [halt, top]) {
      const c = w.cell(...p);
      if (c.deco !== 'cranestop' || c.solid || c.lane || c.ground !== 'basalt' || c.region !== 'lava')
        bad.push(`Kreis ${c.deco}`);
      if (!foot.has(key(p)) || spawns.has(key(p))) bad.push(`Kreis ${key(p)} nicht zu Fuß oder dort wohnt ein Tier`);
    }
    if (w.cell(...top).h - w.cell(...halt).h !== LAVA.zones.terrassen.peak.h - LAVA.floor)
      bad.push('oben nicht auf dem Gipfel');
    if (spawns.has(key(mast))) bad.push('am Mast wohnt ein Tier');
    return bad;
  }

  /** Warteplätze am anderen Ende (dort wartet man schon), nie auf der Strecke oder dem Ring; eine schwebende Fähre */
  function routeFaults(w: World, r: RideRoute): string[] {
    const bad: string[] = [];
    for (const [end, near] of [
      ['home', r.stops.out],
      ['out', r.stops.home],
    ] as const) {
      for (const q of r.seats[end])
        if (cheb(q, near) > 3 || r.on.has(key(q)) || w.cell(...q).lane) bad.push(`Warteplatz ${key(q)}`);
      if (r.seats[end].length < 3) bad.push(`keine Warteplätze ${end}`);
    }
    if (r.loop || !r.solo || !r.air || r.ease !== EASE) bad.push('keine schwebende Fähre mit sanftem Heben');
    return bad;
  }

  function faults(w: World): string[] {
    const r = kranRoute(w);
    return r ? [...placeFaults(w, r), ...routeFaults(w, r)] : ['kein Hebekran'];
  }

  it.each(SEEDS)(
    'Seed %i: Mast fest am Fuß des Terrassenbergs, Kreis unten am Rundweg und oben auf dem Gipfel',
    (seed) => {
      expect(faults(lavaWorld(seed)), `Seed ${seed}`).toEqual([]);
    },
  );

  it('ohne Lava-Welt gibt es keinen Hebekran (keine Strecke, kein Mast, keine Körper)', () => {
    const w = worldOf(1, [EIS_PACK]);
    expect(kranRoute(w)).toBeUndefined();
    expect(mastIn(w)).toBeUndefined();
    const s = initialState(w, { openGates: [...OPEN], packs: {}, position: [...w.homes.lichtung.bed] });
    expect(kranBodies(s, w, AT)).toEqual([]);
  });

  it('jedes Fahrzeug hat seinen eigenen Ort (#125, Ballon A): Ballon in der Bucht, Topfboot am See, Kran am Berg', () => {
    const spots = [LAVA.balloon.at, LAVA.topf.halt, LAVA.crane.halt, LAVA.crane.top];
    for (const [i, a] of spots.entries())
      for (const b of spots.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(6);
    // der Kran steht nicht mehr am See: sein Halt unten liegt weiter vom See als der Steg des Topfboots
    const toLake = (p: readonly [number, number]) => Math.hypot(p[0] - LAVA.lake.at[0], p[1] - LAVA.lake.at[1]);
    expect(toLake(LAVA.crane.at)).toBeGreaterThan(toLake(LAVA.topf.halt) + 5);
  });
});

describe('Hebekran: vom ersten Besuch an', () => {
  it('ohne Eintrag im Spielstand steht der Topf unten auf dem Kreis (mit goldenem Rand), der Arm reicht vom Mast bis über ihn', () => {
    const w = lavaWorld(1);
    const r = kranRoute(w)!;
    const s = awake(w);
    expect(parked(KRAN_SPEC, r, s, w)?.seat).toEqual(r.stops.home);
    const bodies = kranBodies(s, w, AT);
    const pot = bodies.find((b) => b.id === KRAN_ID)!;
    expect(pot.x).toBeCloseTo(r.stops.home[0]);
    expect(pot.y).toBeCloseTo(r.stops.home[1]);
    expect(pot.z).toBe(w.cell(...r.stops.home).h); // auf dem Boden
    expect(pot.seat).toBeUndefined();
    expect(pot.key.endsWith(':10')).toBe(true); // goldener Rand, ohne Figur
    const links = bodies.filter((b) => b.id.startsWith('kran:glied:'));
    const arm = Math.hypot(r.stops.home[0] - mastIn(w)![0], r.stops.home[1] - mastIn(w)![1]);
    expect(links.length).toBe(Math.ceil(arm / LINK));
  });

  it.each(SEEDS.slice(0, 6))(
    'Seed %i: Glitzi führt vom Bett aus auch zum Halt des Hebekrans, bis er einmal gefahren ist',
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

describe('Hebekran: fahren', () => {
  it.each(seedsFor(seedRange(1, 6)))(
    'Seed %i: unten einsteigen, hinauf, oben neben dem Kreis aussteigen (auf dem Gipfel); wieder hinunter; auch bei Druck; die erste Fahrt gemerkt',
    (seed) => {
      const w = lavaWorld(seed);
      const r = kranRoute(w)!;
      const bad: string[] = [];
      const up = ride(awake(w), w, 'home', true);
      const ev = up.events.flatMap((e) => (e.type === 'ride' && e.id === KRAN ? [e.what] : []));
      for (const what of ['board', 'go', 'arrive', 'alight'] as const) if (!ev.includes(what)) bad.push(`ohne ${what}`);
      if (up.took < TRIP[0] || up.took > TRIP[1]) bad.push(`hinauf ${up.took} Takte`);
      const top: Point = [up.s.player.x, up.s.player.y];
      if (cheb(top, r.stops.out) > 3 || w.cell(...top).h < LAVA.zones.terrassen.peak.h - 1)
        bad.push('nicht oben ausgestiegen');
      if (!ridden(up.s.packs, KRAN)) bad.push('erste Fahrt nicht gemerkt');
      if (up.s.docked?.[KRAN] !== 'out') bad.push('steht danach nicht oben');
      const down = ride(up.s, w, 'out');
      if (down.took < TRIP[0] || down.took > TRIP[1]) bad.push(`hinunter ${down.took} Takte`);
      const foot: Point = [down.s.player.x, down.s.player.y];
      if (cheb(foot, r.stops.home) > 3) bad.push('nicht unten ausgestiegen');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('steht er oben und das Kind unten am Kreis, holt er es ab (wie die Trage-Wölkchen)', () => {
    const w = lavaWorld(1);
    const r = kranRoute(w)!;
    const s = { ...awake(w), docked: { [KRAN]: 'out' as const } };
    expect(parked(KRAN_SPEC, r, s, w)?.end).toBe('out');
    const { s: at } = beside(s, w, r.stops.home, r.on);
    const called = run(at, w, [TICK]); // beim nächsten Takt ist er da (in den Regeln sofort; das Bild: der nächste Test)
    expect(called.s.docked?.[KRAN]).toBe('home');
    expect(called.events.some((e) => e.type === 'ride' && e.what === 'appear')).toBe(true);
  });
});

describe('Hebekran: Bild', () => {
  it('holt er das Kind am anderen Halt ab, schwenkt er im Bild leer herbei: Bild für Bild ohne Sprung und ohne Ruck, wie eine Fahrt; reduziert gleich dort', () => {
    const w = lavaWorld(1);
    const r = kranRoute(w)!;
    const l = kranLift(w)!;
    const s = { ...awake(w), docked: { [KRAN]: 'out' as const } };
    const { s: at } = beside(s, w, r.stops.home, r.on);
    const called = run(at, w, [TICK]);
    const appear = called.events.find((e) => e.type === 'ride' && e.what === 'appear');
    expect(appear).toBeDefined();
    const pot = (st: State, now: number, reduced = false) =>
      kranBodies(st, w, { ...AT, now, reduced }).find((b) => b.id === KRAN_ID)!;
    const before = pot(at, 1000); // oben auf dem Kreis
    expect(kranFx(appear as never)?.score.length).toBeGreaterThan(0); // ein leises Gleiten, und das Bild schwenkt
    const frames: { x: number; y: number; z: number; tip: RideBody }[] = [];
    for (let now = 1050; now < 1050 + 8000; now += 50) {
      const bodies = kranBodies(called.s, w, { ...AT, now });
      frames.push({ ...bodies.find((b) => b.id === KRAN_ID)!, tip: bodies.find((b) => b.id === 'kran:glied:spitze')! });
    }
    const all = [before, ...frames];
    const steps = all.slice(1).map((f, i) => Math.hypot(f.x - all[i]!.x, f.y - all[i]!.y, f.z - all[i]!.z));
    // keine Viertelrunde in einem Bild: je Bild (50 ms) höchstens ein knappes halbes Feld, kein Ruck im Tempo
    expect(Math.max(...steps)).toBeLessThan(0.45);
    const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
    expect(Math.max(...jerk)).toBeLessThan(0.08);
    expect(steps.filter((d) => d > 1e-6).length).toBeGreaterThan(30); // er schwenkt in vielen kleinen Schritten
    // so schnell wie eine Fahrt (Schlitten und Zug), keine feste Dauer: angekommen nach so vielen Takten wie hinauf
    const top = Math.max(...steps) * 20;
    expect(top).toBeGreaterThanOrEqual(6.6);
    expect(top).toBeLessThanOrEqual(9);
    const moving = steps.length - 1 - [...steps].reverse().findIndex((d) => d > 1e-9);
    expect(moving * 50).toBeGreaterThan(TRIP[0] * TICK_MS);
    expect(moving * 50).toBeLessThan(TRIP[1] * TICK_MS);
    // am Ende unten auf dem Kreis, wie ohne Schwenk; der Arm hält ihn die ganze Zeit an der Spitze
    const down = potAt(l, 0);
    const last = frames.at(-1)!;
    expect(Math.hypot(last.x - down.x, last.y - down.y, last.z - down.z)).toBeLessThan(1e-9);
    for (const f of frames) expect(Math.hypot(f.tip.x - f.x, f.tip.y - f.y)).toBeLessThan(1e-9);
    // bei reduzierter Bewegung gleich unten
    expect(swingPos(l, 0)).toBe(0);
    kranFx(appear as never);
    const jump = pot(called.s, 1e6, true);
    expect(Math.hypot(jump.x - down.x, jump.y - down.y)).toBeLessThan(1e-9);
  });

  it('oben hängt der Topf über dem Gipfel am Arm, die Figur darin, Glitzi auf der Spitze (Mitfahrer im Platz `spare`); kein Gold mehr', () => {
    const w = lavaWorld(1);
    const len = kranRoute(w)!.path.length - 1;
    const s = riding(awake(w), len / 2);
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
    const spare = kranSpare(ARM_Z - BAIL - HANG);
    expect(withG.spare).toMatchObject({ f: spare.f, r: spare.r, scale: spare.scale });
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

  it('die Kugel an der Spitze und Glitzi liegen über dem letzten Glied, das Seil reicht bis ans Glied, der Arm kommt vor dem Topf', () => {
    const w = lavaWorld(1);
    const floor = w.cell(...mastIn(w)!).h;
    const len = kranRoute(w)!.path.length - 1;
    const glitzi = (s: State) =>
      ({ ...s, animals: [...s.animals, { ...s.animals[0]!, id: 'drache', aboard: true as const }] }) as State;
    for (const p of [0, 0.37, 1.13, len / 2, len - 1]) {
      const bodies = kranBodies(glitzi(riding(awake(w), p)), w, AT);
      const pot = bodies.find((b) => b.id === KRAN_ID)!;
      const last = bodies.filter((b) => b.id.startsWith('kran:glied:')).at(-1)!;
      expect(last).toMatchObject({ id: 'kran:glied:spitze', key: 'kran:glied:spitze' });
      expect(last.x).toBeCloseTo(pot.x);
      expect(last.y).toBeCloseTo(pot.y);
      const linkTop = last.z + LINK_H;
      const brass = KRAN_COLORS.brass[0];
      const ball = last.parts.find((q) => q[6] === brass)!;
      expect(last.z + ball[2]).toBeCloseTo(linkTop);
      expect(last.z + ball[2] + ball[5]).toBeCloseTo(floor + ARM_Z + LINK_H / 2 + BALL);
      expect(pot.z + pot.spare!.z).toBeCloseTo(last.z + ball[2] + ball[5]);
      expect(bodies.indexOf(pot)).toBe(bodies.length - 1);
      const rope = Number(pot.key.split(':')[2]);
      const ropeParts = kranParts({ rider: true, rope }).filter((q) => q[6] === KRAN_COLORS.rope[0]);
      expect(ropeParts).toHaveLength(1);
      for (const q of ropeParts) {
        expect(pot.z + q[2] + q[5]).toBeGreaterThanOrEqual(last.z - 1e-9);
        expect(pot.z + q[2] + q[5]).toBeLessThan(linkTop);
      }
    }
  });

  it('die Glieder des Arms liegen in festem Abstand auf einer Linie vom Mast bis zur Spitze, auf Höhe des Arms; der Topf schaut hinaus', () => {
    const w = lavaWorld(3);
    const s = awake(w);
    const mast = mastIn(w)!;
    const floor = w.cell(...mast).h;
    const len = kranRoute(w)!.path.length - 1;
    for (const p of [0, 3, len / 2, len - 2]) {
      const bodies = kranBodies(riding(s, p), w, AT);
      const pot = bodies.find((b) => b.id === KRAN_ID)!;
      const links = bodies.filter((b) => b.id.startsWith('kran:glied:'));
      const reach = Math.hypot(pot.x - mast[0], pot.y - mast[1]);
      expect(links.length).toBe(Math.max(1, Math.ceil(reach / LINK)));
      links
        .slice(0, -1)
        .forEach((l, j) => expect(Math.hypot(l.x - mast[0], l.y - mast[1])).toBeCloseTo(LINK * (j + 1), 9));
      for (const l of links) {
        expect(l.z).toBeCloseTo(floor + ARM_Z - LINK_H / 2);
        const cross = (l.x - mast[0]) * (pot.y - mast[1]) - (l.y - mast[1]) * (pot.x - mast[0]);
        expect(Math.abs(cross) / Math.max(reach, 1e-6)).toBeLessThan(1e-6);
        expect(l.aloft).toBe(true);
      }
      expect(Math.cos(pot.yaw! - Math.atan2(pot.y - mast[1], pot.x - mast[0]))).toBeCloseTo(1);
    }
  });

  it('Bild für Bild (#125: wie Zug und Schlitten): hinauf ohne Sprung und ohne Ruck, sanft heben und aufsetzen, die Höhe stufenlos', () => {
    const w = lavaWorld(1);
    const r = kranRoute(w)!;
    const { s: at, dir } = beside(awake(w), w, r.stops.home, r.on);
    let cur = run(at, w, [{ type: 'move', dir, fresh: true }]).s;
    const frames: { x: number; y: number; z: number; go: boolean }[] = [];
    for (let k = 0; k < 200 && cur.ride; k++) {
      for (const frac of [0, 0.5]) {
        const b = kranBodies(cur, w, { ...AT, frac }).find((x) => x.id === KRAN_ID)!;
        frames.push({ x: b.x, y: b.y, z: b.z, go: cur.ride.phase === 'go' });
      }
      cur = run(cur, w, [TICK]).s;
    }
    expect(cur.ride).toBeUndefined();
    const going = frames.filter((f) => f.go);
    expect(going.length).toBeGreaterThan(50);
    const steps = going.slice(1).map((f, i) => Math.hypot(f.x - going[i]!.x, f.y - going[i]!.y, f.z - going[i]!.z));
    expect(Math.max(...steps)).toBeLessThan(0.45);
    const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
    expect(Math.max(...jerk)).toBeLessThan(0.08);
    // längs dessen, was man sieht (Bogen samt Höhe), so schnell wie Schlitten (6,6 bis 9 Felder je s) und Zug (bis 8)
    const top = Math.max(...steps) * 20;
    expect(top).toBeGreaterThanOrEqual(6.6);
    expect(top).toBeLessThanOrEqual(9);
    const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    expect(mean(steps.slice(0, 6)) * 20).toBeLessThan(0.4 * top);
    expect(mean(steps.slice(-6)) * 20).toBeLessThan(0.4 * top);
    // die Höhe stufenlos: steigt in vielen kleinen Schritten, nie ein Sprung
    const dz = going.slice(1).map((f, i) => f.z - going[i]!.z);
    expect(dz.filter((d) => d > 1e-6).length).toBeGreaterThan(10);
    expect(Math.max(...dz.map(Math.abs))).toBeLessThan(0.3);
  });

  it('bei reduzierter Bewegung in festen Bildern (`JUMP` Felder) ohne Kurs', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const pot = (st: State) => kranBodies(st, w, { ...AT, reduced: true }).find((b) => b.id === KRAN_ID)!;
    const [a, b] = [pot(riding(s, JUMP + 0.5)), pot(riding(s, JUMP + 3))];
    expect([a.x, a.y, a.z]).toEqual([b.x, b.y, b.z]);
    expect(a.yaw).toBeUndefined();
  });

  it('Mast und Kreise: Mast hoch bis zum Arm über dem Gipfel, Kreise flach; nie Orange', () => {
    const w = lavaWorld(1);
    const mast = mastIn(w)!;
    const r = kranRoute(w)!;
    const mb = kranDeco(w, w.cell(...mast), ...mast, {} as never) ?? [];
    const top = Math.max(...mb.map((b) => b[2] + b[5]));
    expect(top).toBeGreaterThan(w.cell(...mast).h + ARM_Z);
    expect(top).toBeGreaterThan(w.cell(...r.stops.out).h + 1); // höher als der Gipfel, auf den er hebt
    for (const halt of [r.stops.home, r.stops.out]) {
      const sb = kranDeco(w, w.cell(...halt), ...halt, {} as never) ?? [];
      expect(sb.length).toBeGreaterThan(3);
      expect(sb.every((b) => b[5] <= 0.1)).toBe(true);
      expect([...mb, ...sb].map((b) => b[6].toLowerCase()).filter((c) => c === '#ff7a1a')).toEqual([]);
    }
  });
});

describe('Hebekran: Töne', () => {
  it('Signal beim Anheben, Einsteigen, Winken, „Puh“ beim Aufsetzen, Aussteigen; ein anderes Fahrzeug nicht', () => {
    for (const what of ['board', 'go', 'wave', 'arrive', 'alight', 'nudge', 'stop'] as const)
      expect(kranFx({ type: 'ride', what, id: KRAN, x: 0, y: 0 } as never)?.score.length, what).toBeGreaterThan(0);
    expect(kranFx({ type: 'ride', what: 'go', id: 'topf', x: 0, y: 0 } as never)).toBeUndefined();
  });

  it('unterwegs still (#122: nichts im Takt), nur oben über dem Berg einmal das Glockenspiel, hinauf wie hinunter; nach einer Pause still', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const len = kranRoute(w)!.path.length - 1;
    for (const to of ['out', 'home'] as const) {
      const fx = new KranFx();
      let notes = 0;
      let top = 0;
      for (let pos = 0; pos <= len; pos += 0.3) {
        const out = fx.ambient(riding(s, pos, to), w);
        if (out.length >= ON_TOP.length) top++;
        notes += out.length;
      }
      expect(top).toBe(1);
      expect(notes).toBe(ON_TOP.length); // sonst nichts
    }
    expect(new KranFx().ambient(s, w)).toEqual([]); // ohne Fahrt still
    const quiet = new KranFx();
    quiet.ambient(riding(s, len / 2 - 1), w);
    expect(quiet.ambient(riding(s, len / 2 + SKIP + 1), w)).toEqual([]); // über die Mitte in einem Sprung: still
  });
});
