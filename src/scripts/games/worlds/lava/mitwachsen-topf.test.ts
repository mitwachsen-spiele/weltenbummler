// Stapftopf, die Rundfahrt der Lava-Welt (#96, Aufgabe 7, Plan docs/games/lavawelt.md): Eintrag (Schleife, 25–45 s,
// vom ersten Besuch an, Glitzi sitzt mit), Lage je Seed (Basaltkreis und Zahlensteine auf freiem Basalt neben dem
// Anfang des Rings, zu Fuß erreichbar, niemand wohnt dort; die Strecke umrundet den Glutsee auf dem Ring, nie über eine
// Brücke, nie auf Lava und nie neben ihr; drei Höhepunkte in der Reihe), fahren (einsteigen, einmal herum, aussteigen
// neben dem Kreis, nie auf Lava, auch bei Druck), Zahlensteine wählen die Runden vom ersten Besuch an, Sehenswürdigkeiten,
// Bild (Topf am Kreis mit goldenem Rand bis zur ersten Fahrt, unterwegs mit Figur, Glitzis Platz auf dem Knauf, Ziffer
// und Ringe an den Höhepunkten, ruhig bei reduzierter Bewegung, kein Rot) und Töne. Reine Regeln über `step` mit der
// Lava-Welt und der Fahr-Engine, nur mit Schalter (`tryLive('lava')`). Ganze Welten: Seeds 1–20 im tiefen Lauf.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { SPOUT, TOPF_COLORS, TOPF_SPARE } from '../../../../data/games/worlds/lava/mitwachsen-topf-model';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { haltSight, parked } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import { withPillion, type RideBody } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import { SIGHT_OF, goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, FAHRT_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lanePath, lavaPlan, type placeLava } from './mitwachsen-lava';
import {
  STONES_SIGHT,
  TOPF,
  TOPF_SPEC,
  lavaField,
  marksOf,
  stonesIn,
  topf,
  topfBump,
  topfRoute,
} from './mitwachsen-topf';
import {
  DWELL,
  PUFF,
  SHOW,
  SKIP,
  TOPF_ID,
  TopfFx,
  dwell,
  markAt,
  markScore,
  stoneScore,
  topfBodies,
  topfDeco,
  topfFx,
} from './mitwachsen-topf-look';
import { LAVA_BRIDGE_SIGHTS } from './mitwachsen-lava-bruecken';
import { GEYSER_SIGHT } from './mitwachsen-lava-wetter';
import { MEET_SIGHTS } from './mitwachsen-lava-tiere';
import { PLAY_SIGHTS } from './mitwachsen-lava-spielorte';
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
const lapTicks = (len: number) => Math.round(len / TOPF_SPEC.pace!);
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

/** Wach im Bett der Lava-Welt, beim ersten Besuch (kein Eintrag im Spielstand), oder mit `packs` */
function awake(w: World, packs: Record<string, unknown> = {}): State {
  // das Lavator hat noch keinen Schlüssel (bis Aufgabe 5): Die Figur kommt von Hand ins Bett im Dampftal
  const s0 = initialState(w, { openGates: [...OPEN], packs });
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

/** Einsteigen am Kreis und fahren, bis er ausgestiegen ist; `press` drückt unterwegs alle paar Takte */
function ride(s: State, w: World, press = false): Run & { lava: string[]; took: number } {
  const r = topfRoute(w)!;
  const { s: at, dir } = beside(s, w, r.stops.home, new Set([...r.on, ...stonesIn(w).map(key)]));
  let cur = run(at, w, [{ type: 'move', dir, fresh: true }]);
  const events = [...cur.events];
  const lava: string[] = [];
  let took = 0;
  for (let i = 0; i < 2500 && (cur.s.ride || i === 0); i++) {
    const p = press && i > 25 && i % 7 === 0;
    cur = run(cur.s, w, [p ? { type: 'move', dir: 'n', fresh: true } : TICK]);
    events.push(...cur.events);
    if (cur.s.ride) took = i + 1;
    const { x, y } = cur.s.player;
    if (w.cell(x, y).ground === 'lava') lava.push(`${key([x, y])} nach Takt ${i}`);
  }
  return { s: cur.s, events, lava, took };
}

describe('Stapftopf: Eintrag', () => {
  it('eine Rundfahrt der Lava-Welt in `RIDES` (Schleife, ohne Wimpel, Halt auf der Lichtung und Tunnel), immer da, Glitzi sitzt mit; Signal eindeutig; im Paket', () => {
    expect(TOPF_SPEC).toMatchObject({ id: 'topf', gate: 'lava', loop: true, always: true, perch: true, pace: 0.2 });
    expect(TOPF_SPEC.signal).toEqual([783.99, 1046.5, 1567.98]); // die Kesselpfeife G5 → C6, „pfff“ auf G6
    expect(TOPF_SPEC.out).toBeUndefined();
    expect(TOPF_SPEC.pennant).toBeUndefined();
    expect(TOPF_SPEC.tunnel).toBeUndefined();
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(pack.rules?.more).toContain(topf);
    expect(topf.spec).toBe(TOPF_SPEC);
    expect('ready' in topf).toBe(false); // er ist immer da (`RideSpec.always`), kein Bote
    // langsamer als die Figur zu Fuß (knapp 4 Felder je s) und als jede andere Rundfahrt
    for (const r of RIDES.filter((x) => x.loop && x.id !== TOPF)) expect(TOPF_SPEC.pace!).toBeLessThan(r.pace!);
  });

  it('kein Rot: Farben des Topfs, der Blase und der Ziffer sind warm, aber nie rot; der Dampf ist weiß', () => {
    const hue = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
      const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
      if (max === min) return -1; // grau oder weiß
      const h =
        max === r ? ((g - b) / (max - min)) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4;
      return (h * 60 + 360) % 360;
    };
    const colors = Object.values(TOPF_COLORS).flatMap((c) => (typeof c === 'string' ? [c] : [...c]));
    const red = colors.filter((c) => {
      const h = hue(c);
      return h >= 0 && (h < 18 || h > 330);
    });
    expect(red).toEqual([]);
    expect(TOPF_COLORS.steam.every((c) => hue(c) < 0 || parseInt(c.slice(1, 3), 16) > 0xf0)).toBe(true);
  });
});

describe('Stapftopf: Lage', () => {
  it.each(SEEDS)('Seed %i: die Felder der Lava-Welt [quer, vom Tor weg] liegen, wo der Bau sie hinlegt', (seed) => {
    const w = lavaWorld(seed);
    const at = lavaField(w)!;
    const place = kesselPlace(seed, LAVA_PACK) as ReturnType<typeof placeLava>;
    const bad = [...lavaPlan().values()]
      .filter((_, i) => i % 7 === 0)
      .filter((c) => key(at(c.u, c.o)) !== key(place.at(c.u, c.o)))
      .map((c) => `${c.u},${c.o}`);
    expect(bad, `Seed ${seed}`).toEqual([]);
  });

  /** Kreis und Zahlensteine: am Platz, freier Basalt, begehbar, zu Fuß erreichbar, niemand wohnt dort */
  function placeFaults(w: World, r: RideRoute): string[] {
    const bad: string[] = [];
    const halt = r.stops.home;
    const stones = stonesIn(w);
    if (key(halt) !== key(lavaField(w)!(...LAVA.topf.halt))) bad.push('Kreis nicht am Platz');
    if (stones.length !== 3) bad.push(`${stones.length} Zahlensteine`);
    const foot = new Set(reachable(w, [], w.homes.lava.wake[0]!).map(key));
    const spawns = new Set([...w.spawns.values()].map(key));
    for (const [i, p] of [halt, ...stones].entries()) {
      const c = w.cell(...p);
      const want = { deco: i ? 'potstone' : 'potstop', note: i || undefined, region: 'lava', ground: 'basalt' };
      const got = { deco: c.deco, note: c.note, region: c.region, ground: c.ground };
      if (JSON.stringify(got) !== JSON.stringify(want) || c.solid || c.lane) bad.push(`${i}: ${c.deco} ${c.note}`);
      if (!foot.has(key(p)) || spawns.has(key(p))) bad.push(`${i}: nicht zu Fuß oder dort wohnt ein Tier`);
    }
    for (const q of r.seats.home)
      if (cheb(q, halt) > 3 || r.on.has(key(q)) || stones.some((p) => key(p) === key(q)))
        bad.push(`Warteplatz ${key(q)}`);
    if (r.seats.home.length < 3) bad.push('keine Warteplätze');
    return bad;
  }

  /** Ein Feld der Strecke: Basalt der Lava-Welt auf Höhe des Bodens, keine Brücke, keine Lava darunter oder daneben */
  function cellFaults(w: World, p: Point): string[] {
    const bad: string[] = [];
    const c = w.cell(...p);
    if (c.region !== 'lava' || c.ground !== 'basalt' || c.solid || c.h !== LAVA.floor)
      bad.push(`${key(p)}: ${c.ground}`);
    if (c.note !== undefined && c.deco !== 'potstop') bad.push(`${key(p)} auf einer Brücke`);
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        if (w.cell(p[0] + dx, p[1] + dy).ground === 'lava') bad.push(`Lava neben ${key(p)}`);
    return bad;
  }

  /** Die Strecke: vom Kreis auf den Ring, ganz herum, zurück; Schritt für Schritt; in 25–45 s */
  function routeFaults(w: World, r: RideRoute): string[] {
    const bad: string[] = [];
    const halt = r.stops.home;
    const lane = lanePath().map((p) => lavaField(w)!(...p));
    if (key(r.path[0]!) !== key(halt) || key(r.path.at(-1)!) !== key(halt)) bad.push('Enden');
    if (!lane.every((p) => r.on.has(key(p))) || r.path.length - 1 < lane.length) bad.push('nicht der ganze Ring');
    r.path.forEach((p, i) => {
      const q = r.path[i + 1];
      if (q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`Sprung bei ${i}`);
      bad.push(...cellFaults(w, p));
    });
    if (!r.loop || !r.solo || r.air) bad.push('kein Topf auf Beinen im Kreis');
    const n = lapTicks(r.path.length - 1);
    if (n < 250 || n > 450) bad.push(`${n} Takte`);
    return bad;
  }

  /** Drei Höhepunkte in der Reihe der Strecke, weit genug voneinander und vom Kreis, nahe ihrer Lage; die Blase im See */
  function markFaults(w: World, r: RideRoute): string[] {
    const bad: string[] = [];
    const at = lavaField(w)!;
    const marks = marksOf(w);
    if (marks.length !== 3) bad.push(`${marks.length} Höhepunkte`);
    marks.forEach((m, i) => {
      if (m < DWELL + 1 || m > r.path.length - 2 - SHOW) bad.push(`Höhepunkt ${i + 1} am Ende`);
      if (i && m - marks[i - 1]! < SHOW + 2 * DWELL) bad.push(`Höhepunkt ${i + 1} zu nah`);
      if (cheb(r.path[m]!, at(...LAVA.topf.marks[i]!)) > 2) bad.push(`Höhepunkt ${i + 1} nicht an seinem Ort`);
    });
    if (w.cell(...at(...LAVA.topf.bubble)).ground !== 'lava') bad.push('Blase nicht im See');
    return bad;
  }

  function faults(w: World): string[] {
    const r = topfRoute(w);
    return r ? [...placeFaults(w, r), ...routeFaults(w, r), ...markFaults(w, r)] : ['kein Stapftopf'];
  }

  it.each(SEEDS)(
    'Seed %i: Kreis und Zahlensteine beim Dampftal; die Strecke umrundet den Glutsee auf Basalt in 25–45 s',
    (seed) => {
      expect(faults(lavaWorld(seed)), `Seed ${seed}`).toEqual([]);
    },
  );

  it('ohne Lava-Welt gibt es keinen Stapftopf (keine Strecke, keine Zahlensteine, keine Körper)', () => {
    const w = worldOf(1, [EIS_PACK]);
    expect(lavaField(w)).toBeUndefined();
    expect(topfRoute(w)).toBeUndefined();
    expect(stonesIn(w)).toEqual([]);
    expect(marksOf(w)).toEqual([]);
    const s = initialState(w, { openGates: [...OPEN], packs: {}, position: [...w.homes.lichtung.bed] });
    expect(topfBodies(s, w, AT)).toEqual([]);
  });
});

describe('Stapftopf: vom ersten Besuch an', () => {
  it('ohne Eintrag im Spielstand steht er am Kreis (mit goldenem Rand), die Zahlensteine wählen Runden', () => {
    const w = lavaWorld(1);
    const r = topfRoute(w)!;
    const s = awake(w);
    expect(stageOf(s.packs, TOPF)).toBeUndefined();
    expect(parked(TOPF_SPEC, r, s, w)?.seat).toEqual(r.stops.home);
    const body = topfBodies(s, w, AT).find((b) => b.id === TOPF_ID)!;
    expect(body).toMatchObject({ x: r.stops.home[0], y: r.stops.home[1] });
    expect(body.seat).toBeUndefined();
    expect(body.key.endsWith(':010')).toBe(true); // still, goldener Rand, ohne Figur
    const dot = topfBodies({ ...s, laps: { [TOPF]: 2 } }, w, AT).find((b) => b.id === 'topf:wahl');
    expect(dot).toMatchObject({ x: stonesIn(w)[1]![0], y: stonesIn(w)[1]![1] });
  });

  it('Sehenswürdigkeiten: der Halt bis zur ersten Fahrt, die Zahlensteine bis einer betreten ist, beide gleich', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    // nach den Glutsteinen der Brücken (Aufgabe 4), den Geysirsteinen (Aufgabe 9) und dem Halt des Glutballons (Aufgabe 6)
    expect(pack.sights?.map((x) => x.id)).toEqual([
      ...LAVA_BRIDGE_SIGHTS.map((x) => x.id),
      GEYSER_SIGHT.id,
      'lava:ballon-tor', // der Ballon am Bett beim Ereignis (Aufgabe 14)
      'halt:ballon',
      'halt:topf',
      'lava:zahlensteine',
      'halt:kran', // der Drehkran (Aufgabe 8)
      ...MEET_SIGHTS.map((x) => x.id), // danach die Begegnungen mit den acht Arten (Aufgabe 3)
      ...PLAY_SIGHTS.map((x) => x.id), // und die Spielorte samt dem Halt der Obsidianrutsche (Aufgabe 10)
      'halt:obsidian',
    ]);
    expect(haltSight(topf).cells(w, s)).toEqual([topfRoute(w)!.stops.home]);
    expect(STONES_SIGHT.cells(w, s)).toEqual(stonesIn(w));
    expect(SIGHT_OF.potstone).toBe(STONES_SIGHT.id);
    expect(STONES_SIGHT.call(w, stonesIn(w)[2]!)).toMatchObject({ type: 'potstone', n: 3 });
  });

  it.each(SEEDS)('Seed %i: Glitzi führt vom Bett aus auch zum Halt und zu den Zahlensteinen, kein Vorrang', (seed) => {
    const w = lavaWorld(seed);
    const bed = w.homes.lava.bed;
    const s = { ...awake(w), player: { x: bed[0], y: bed[1], dir: 's' as Dir } };
    const ids = goalsOf(s, w, sightsOf([LAVA_PACK])).map((g) => g.sight.id);
    expect(ids).toEqual(expect.arrayContaining(['halt:topf', 'lava:zahlensteine']));
    // ist einmal gefahren und ein Stein betreten, lockt beides nicht mehr
    const done = { ...s, found: [...s.found, 'halt:topf', 'lava:zahlensteine'] };
    expect(goalsOf(done, w, sightsOf([LAVA_PACK])).map((g) => g.sight.id)).not.toContain('halt:topf');
  });

  it('Zahlenstein zu Fuß: so viele Runden, nicht gespeichert, nie ein Halt; im Topf nichts', () => {
    const w = lavaWorld(1);
    const c = w.cell(...stonesIn(w)[1]!);
    const events: GameEvent[] = [];
    const s = { packs: {} } as State;
    const push = (...e: GameEvent[]) => events.push(...e);
    expect(topfBump(s, c, 3, 4, { push }, { here: c, walks: true, cell: () => c })).toBe(false);
    expect(s.laps?.[TOPF]).toBe(2);
    expect(events).toEqual([{ type: 'potstone', x: 3, y: 4, n: 2 }]);
    expect(s.packs).toEqual({});
    const t = { packs: {} } as State;
    expect(topfBump(t, c, 3, 4, { push }, { here: c, walks: false, cell: () => c })).toBe(false);
    expect(t.laps).toBeUndefined();
  });
});

describe('Stapftopf: fahren', () => {
  it.each(seedsFor(seedRange(1, 6)))(
    'Seed %i: einsteigen am Kreis, einmal herum (25–45 s), aussteigen neben dem Kreis; nie auf Lava, auch bei Druck; die erste Fahrt gemerkt',
    (seed) => {
      const w = lavaWorld(seed);
      const bad: string[] = [];
      const s = awake(w);
      const r = topfRoute(w)!;
      if (!parked(TOPF_SPEC, r, s, w)) bad.push('steht nicht am Kreis');
      const done = ride(s, w, true);
      bad.push(...done.lava);
      const ev = done.events.flatMap((e) => (e.type === 'ride' && e.id === TOPF ? [e.what] : []));
      for (const what of ['board', 'go', 'wave', 'arrive', 'alight'] as const)
        if (!ev.includes(what)) bad.push(`ohne ${what}`);
      if (done.took < 250 || done.took > 450 + 60) bad.push(`${done.took} Takte`);
      if (cheb([done.s.player.x, done.s.player.y], r.stops.home) > 3) bad.push('nicht am Kreis ausgestiegen');
      if (!ridden(done.s.packs, TOPF)) bad.push('erste Fahrt nicht gemerkt');
      if (stageOf(done.s.packs, TOPF) !== 'bereit') bad.push('ohne Eintrag nach der ersten Fahrt');
      if (!parked(TOPF_SPEC, r, done.s, w)) bad.push('danach nicht wieder am Kreis');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('ein Zahlenstein wählt so viele Runden; der Topf stapft sie am Stück', () => {
    const w = lavaWorld(2);
    const s0 = awake(w);
    const stones = stonesIn(w);
    const r = topfRoute(w)!;
    const by = beside(s0, w, stones[2]!, new Set([...r.on, key(r.stops.home)]));
    const on = run(by.s, w, [{ type: 'move', dir: by.dir, fresh: true }]);
    expect(on.events.find((x) => x.type === 'potstone')).toMatchObject({ type: 'potstone', n: 3 });
    expect([on.s.player.x, on.s.player.y]).toEqual(stones[2]); // begehbar: die Figur steht darauf
    expect(on.s.laps?.[TOPF]).toBe(3);
    expect(on.s.packs).toEqual(by.s.packs);
    expect(stoneScore(3)).toHaveLength(3);
    const one = lapTicks(r.path.length - 1);
    const three = ride(on.s, w);
    expect(three.took).toBeGreaterThan(3 * one - 10);
    expect(three.took).toBeLessThan(3 * one + 80);
    expect(three.lava).toEqual([]);
  });
});

describe('Stapftopf: Bild', () => {
  /** Ein Zustand mitten in der Fahrt bei Fortschritt `pos` */
  const riding = (s: State, pos: number): State => ({
    ...s,
    ride: { id: TOPF, phase: 'go', at: s.tick, pos, speed: 0.2, to: 'home', feast: false, jingleAt: 0, greeted: [] },
  });

  it('unterwegs sitzt die Figur darin, Glitzi auf dem Deckelknauf (Mitfahrer im Platz `spare`); kein Gold mehr', () => {
    const w = lavaWorld(1);
    const s = riding(awake(w), 20);
    const body = topfBodies(s, w, AT).find((b) => b.id === TOPF_ID)!;
    expect(body.seat).toBe(true);
    expect(body.spare).toBeUndefined(); // ohne Glitzi kein Platz
    const glitzi = {
      ...s,
      animals: [...s.animals, { ...s.animals[0]!, id: 'drache', aboard: true as const }],
    } as State;
    const withG = topfBodies(glitzi, w, AT).find((b) => b.id === TOPF_ID)!;
    expect(withG.spare).toEqual(TOPF_SPARE);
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
    const top = Math.max(...withG.parts.map((p) => p[2] + p[5]));
    expect(sat[0]!.parts.some((p) => p[2] >= top - 0.01 && p[6] === '#8fe0c4')).toBe(true); // oben auf dem Knauf
    expect(withG.parts.some((p) => p[6] === '#f0a531' || p[6] === '#b46a0c')).toBe(false); // Gold nur bis zur ersten Fahrt
  });

  it('er stapft (Beine im Schritt) und schaukelt; bei reduzierter Bewegung und `calm` ruhig', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const keys = new Set(
      [10.2, 10.7, 11.2].map((p) => topfBodies(riding(s, p), w, AT).find((b) => b.id === TOPF_ID)!.key),
    );
    expect(keys.size).toBe(2); // zwei Schritte im Wechsel
    expect(topfBodies(riding(s, 10.5), w, AT).find((b) => b.id === TOPF_ID)!.bank).toBeDefined();
    const calm = topfBodies(riding(s, 10.5), w, { ...AT, calm: true }).find((b) => b.id === TOPF_ID)!;
    expect(calm.bank).toBeUndefined();
    const reduced = topfBodies(riding(s, 10.5), w, { ...AT, reduced: true }).find((b) => b.id === TOPF_ID)!;
    expect(reduced.bank).toBeUndefined();
    expect(reduced.key).toBe(`${TOPF_ID}:001`);
    expect(reduced.yaw).toBeUndefined();
  });

  it('an jedem Höhepunkt: Ziffer 1 bis 3 über dem Topf, so viele Ringe; 1 mit der Blase im See, 3 mit dem Berg; reduziert nur die Ziffer', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const marks = marksOf(w);
    marks.forEach((m, i) => {
      const n = i + 1;
      const bodies = topfBodies(riding(s, m + SHOW * 0.5), w, AT);
      expect(bodies.find((b) => b.id === 'topf:ziffer')?.key).toBe(`topf:ziffer:${n}`);
      const rings = bodies.filter((b) => b.id.startsWith('topf:dampf'));
      expect(rings.length).toBeGreaterThan(0);
      expect(rings.length).toBeLessThanOrEqual(n);
      expect(rings.every((b) => b.sheer)).toBe(true);
      // aus der Tülle vorn: `SPOUT.f` vor der Mitte des Topfs in Fahrtrichtung, nicht aus dem Topf mit Figur und Glitzi
      const pot = bodies.find((b) => b.id === TOPF_ID)!;
      expect(pot.yaw).toBeDefined();
      for (const b of rings) {
        const [dx, dy] = [b.x - pot.x, b.y - pot.y];
        expect(Math.hypot(dx, dy)).toBeCloseTo(SPOUT.f, 5);
        expect(dx * Math.cos(pot.yaw!) + dy * Math.sin(pot.yaw!)).toBeCloseTo(SPOUT.f, 5);
      }
      expect(bodies.some((b) => b.id === 'topf:blase')).toBe(n === 1);
      expect(bodies.some((b) => b.id.startsWith('topf:berg'))).toBe(n === 3);
      const reduced = topfBodies(riding(s, m + SHOW * 0.5), w, { ...AT, reduced: true });
      expect(reduced.filter((b) => b.id.startsWith('topf:')).map((b) => b.id)).toEqual(['topf:ziffer']);
    });
    expect(topfBodies(riding(s, marks[0]! - 2), w, AT).some((b) => b.id === 'topf:ziffer')).toBe(false);
    expect(markAt(marks[1]! + SHOW, marks)).toBeUndefined();
  });

  it('zwischen den Höhepunkten pustet er ab und zu einen kleinen weißen Ring aus der Tülle; reduziert und am Halt nie', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const marks = marksOf(w);
    const len = topfRoute(w)!.path.length - 1;
    const puffs = new Set<number>();
    for (let pos = 0; pos < len; pos += 0.25) {
      const bodies = topfBodies(riding(s, pos), w, AT);
      const ring = bodies.find((b) => b.id === 'topf:hauch');
      if (ring) {
        puffs.add(Math.floor(pos / PUFF));
        expect(markAt(pos, marks)).toBeUndefined(); // nie zugleich mit einem Höhepunkt
        expect(ring.sheer).toBe(true);
        const pot = bodies.find((b) => b.id === TOPF_ID)!;
        expect(Math.hypot(ring.x - pot.x, ring.y - pot.y)).toBeCloseTo(SPOUT.f, 5); // aus der Tülle
      }
      expect(topfBodies(riding(s, pos), w, { ...AT, reduced: true }).some((b) => b.id === 'topf:hauch')).toBe(false);
    }
    // zwischen den Höhepunkten mehrmals, also auch vor dem ersten, dazwischen und danach
    expect(puffs.size).toBeGreaterThanOrEqual(4);
    expect([...puffs].some((i) => i * PUFF < marks[0]!)).toBe(true);
    expect([...puffs].some((i) => i * PUFF > marks[0]! + SHOW && i * PUFF < marks[1]!)).toBe(true);
    expect([...puffs].some((i) => i * PUFF > marks[2]! + SHOW)).toBe(true);
    const seated = riding(s, PUFF + 1);
    const still: State = { ...seated, ride: { ...seated.ride!, phase: 'seated' } };
    expect(topfBodies(still, w, AT).some((b) => b.id === 'topf:hauch')).toBe(false); // nur unterwegs
  });

  it('an einem Höhepunkt verweilt er im Bild: Tempo dort 0, nie rückwärts, außerhalb gleich der Fahrt', () => {
    const marks = [20, 40];
    expect(dwell(20, marks)).toBeCloseTo(20);
    expect(dwell(20 - DWELL, marks)).toBeCloseTo(20 - DWELL);
    expect(dwell(20 + DWELL, marks)).toBeCloseTo(20 + DWELL);
    expect(dwell(30, marks)).toBe(30);
    let last = -Infinity;
    for (let p = 15; p <= 45; p += 0.05) {
      const d = dwell(p, marks);
      expect(d).toBeGreaterThanOrEqual(last - 1e-9);
      expect(Math.abs(d - p)).toBeLessThan(1);
      last = d;
    }
    expect(dwell(20.05, marks) - dwell(19.95, marks)).toBeLessThan(0.01); // steht fast
  });

  it('Kreis und Zahlenstein: dunkel und flach, die Ziffer in Vanille, nie Orange', () => {
    const w = lavaWorld(1);
    const [halt, stone] = [topfRoute(w)!.stops.home, stonesIn(w)[0]!];
    const boxes = [
      ...(topfDeco(w, w.cell(...halt), ...halt, {} as never) ?? []),
      ...(topfDeco(w, w.cell(...stone), ...stone, {} as never) ?? []),
    ];
    expect(boxes.length).toBeGreaterThan(5);
    expect(boxes.every((b) => b[5] <= 0.1)).toBe(true);
    expect(
      boxes.map((b) => b[6]).filter((c) => c.toLowerCase() === '#ff7a1a' || c.toLowerCase() === '#ffb347'),
    ).toEqual([]);
  });
});

describe('Stapftopf: Töne', () => {
  it('Signal, Einsteigen, Winken, Ankommen, Aussteigen; ein anderes Fahrzeug nicht', () => {
    for (const what of ['board', 'go', 'wave', 'arrive', 'alight', 'nudge', 'stop'] as const)
      expect(topfFx({ type: 'ride', what, id: TOPF, x: 0, y: 0 } as never)?.score.length, what).toBeGreaterThan(0);
    expect(topfFx({ type: 'ride', what: 'go', id: 'blase', x: 0, y: 0 } as never)).toBeUndefined();
    expect(markScore(1).length).toBe(2);
    expect(markScore(3).length).toBeGreaterThan(3);
  });

  it('unterwegs kein „tapp“ (#122): nur jeder Höhepunkt einmal je Runde, in der Reihe, dazwischen still', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const marks = marksOf(w);
    const fx = new TopfFx();
    const heard: number[] = [];
    for (let pos = 0; pos <= marks[2]! + 2; pos += 0.2) {
      const out = fx.ambient(w, {
        ...s,
        ride: { id: TOPF, phase: 'go', at: 0, pos, speed: 0.2, to: 'home', feast: false, jingleAt: 0, greeted: [] },
      });
      if (out.length) heard.push(pos);
    }
    expect(heard.map((p) => marks.findIndex((m) => m > p - 0.2 && m <= p))).toEqual([0, 1, 2]);
    expect(fx.ambient(w, s)).toEqual([]); // ohne Fahrt still
  });

  it('nach einer Pause (Menü) holt er still auf: keine Höhepunkte auf einmal', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const marks = marksOf(w);
    const at = (pos: number): State => ({
      ...s,
      ride: { id: TOPF, phase: 'go', at: 0, pos, speed: 0.2, to: 'home', feast: false, jingleAt: 0, greeted: [] },
    });
    const fx = new TopfFx();
    fx.ambient(w, at(marks[0]! - 1));
    const jump = fx.ambient(w, at(marks[1]! + 1)); // über zwei Höhepunkte in einem Schritt
    expect(marks[1]! + 1 - (marks[0]! - 1)).toBeGreaterThan(SKIP);
    expect(jump).toEqual([]);
    expect(fx.ambient(w, at(marks[1]! + 1.2))).toEqual([]); // danach weiter wie gewohnt, zwischen Höhepunkten still
  });
});
