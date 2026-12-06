// Topfboot, die Rundfahrt der Lava-Welt (#125 Aufgabe 3, Plan docs/games/lavawelt.md; bis dahin der Stapftopf aus #96
// Aufgabe 7): Eintrag (Schleife, Tempo wie Schlitten und Zug, vom ersten Besuch an, Glitzi sitzt mit), Lage je Seed (Steg
// auf dem Krustensaum am Vorderufer, Zahlensteine auf freiem Basalt, zu Fuß erreichbar, niemand wohnt dort; die Runde
// liegt ganz auf der Lava des Glutsees um die Insel, nie auf Insel oder Ufer; drei Höhepunkte in der Reihe, die
// Tierinsel mit der Glutschnecke), fahren (vom Steg einsteigen, einmal herum, aussteigen neben dem Steg auf festen Boden,
// auch bei Druck; an der Tierinsel gilt die Glutschnecke als getroffen), Zahlensteine wählen die Runden, Sehenswürdigkeiten,
// Bild (Topf vor dem Steg mit goldenem Rand bis zur ersten Fahrt, ohne Beine, unterwegs mit Figur, Glitzis Platz auf dem
// Knauf, Bild für Bild glatt wie der Glutballon, langsamer an den Höhepunkten, Ziffer und Ringe dort, ruhig bei
// reduzierter Bewegung, kein Rot) und Töne (nur Anfahren, Höhepunkte, Ankommen). Reine Regeln über `step` mit der
// Lava-Welt und der Fahr-Engine, nur mit Schalter (`tryLive('lava')`). Ganze Welten: Seeds 1–20 im tiefen Lauf.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { POT_SIZE, SPOUT, TOPF_COLORS, TOPF_SPARE } from '../../../../data/games/worlds/lava/mitwachsen-topf-model';
import { SLOW } from '../../../../lib/games/ramp';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { haltSight, parked } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import { withPillion, type RideBody } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import { SIGHT_OF, goalsOf, sightsOf } from '../../mitwachsen-sight';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { loadWorld, newWorld, progressFrom, saveWorld, withProgress, type Store } from '../../mitwachsen-save';
import { LAVA_TOP, canStep, kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, FAHRT_PACK, LAVA_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { lavaPlan, type placeLava } from './mitwachsen-lava';
import {
  EASE,
  ISLE_KLECKS,
  ISLE_SNAIL,
  STONES_SIGHT,
  TOPF,
  TOPF_SPEC,
  isletIn,
  lavaField,
  marksOf,
  stonesIn,
  topf,
  topfBend,
  topfBump,
  topfRoute,
} from './mitwachsen-topf';
import {
  BOB,
  BOB_MS,
  ISLE_TOP,
  SHOW,
  SINK,
  SKIP,
  TOPF_ID,
  TopfFx,
  WAVE_HOP,
  floatZ,
  markAt,
  markScore,
  snailDir,
  stoneScore,
  topfBodies,
  topfDeco,
  topfFx,
} from './mitwachsen-topf-look';
import { meetScore } from './mitwachsen-lava-tiere';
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
/**
 * So viele Takte fährt er eine Runde mindestens und höchstens (Phase `go`; gemessen über die Seeds des Laufs: 75 Takte,
 * gut 7 s, mit sanftem Anfahren, Anlegen und den drei langsamen Stellen an den Höhepunkten; die Runde ist in jeder Welt
 * gleich, der Grundriss hängt nicht vom Seed ab)
 */
const LAP = [65, 85] as const;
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

/** Die Figur auf dem Steg, zum Topf schauend (er schwimmt gleich davor); ein Tier dort geht aus dem Weg */
function onSteg(s: State, w: World): { s: State; dir: Dir } {
  const r = topfRoute(w)!;
  const steg = lavaField(w)!(...LAVA.topf.halt);
  const seat = r.stops.home;
  const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
    ([, [dx, dy]]) => steg[0] + dx === seat[0] && steg[1] + dy === seat[1],
  )![0];
  const animals = s.animals.filter((a) => a.aloft || a.buddy || cheb([a.x, a.y], steg) > 1);
  return { s: { ...s, animals, player: { x: steg[0], y: steg[1], dir } }, dir };
}

/** Vom Steg einsteigen und fahren, bis die Figur ausgestiegen ist; `press` drückt unterwegs alle paar Takte */
function ride(s: State, w: World, press = false): Run & { lava: string[]; took: number } {
  const { s: at, dir } = onSteg(s, w);
  let cur = run(at, w, [{ type: 'move', dir, fresh: true }]);
  const events = [...cur.events];
  const lava: string[] = [];
  let took = 0; // Takte unterwegs (Phase `go`)
  for (let i = 0; i < 2500 && (cur.s.ride || i === 0); i++) {
    const p = press && i > 25 && i % 7 === 0;
    if (cur.s.ride?.phase === 'go' && !p) took++; // ein Druck ist kein Takt
    cur = run(cur.s, w, [p ? { type: 'move', dir: 'n', fresh: true } : TICK]);
    events.push(...cur.events);
    const { x, y } = cur.s.player;
    if (!cur.s.ride && w.cell(x, y).ground === 'lava') lava.push(`${key([x, y])} nach Takt ${i}`);
  }
  return { s: cur.s, events, lava, took };
}

describe('Topfboot: Eintrag', () => {
  it('eine Rundfahrt der Lava-Welt in `RIDES` (Schleife, ohne Wimpel, Halt auf der Lichtung und Tunnel), immer da, Glitzi sitzt mit; Tempo wie Schlitten und Zug; Signal eindeutig; im Paket', () => {
    expect(TOPF_SPEC).toMatchObject({ id: 'topf', gate: 'lava', loop: true, always: true, perch: true, pace: 0.8 });
    expect(TOPF_SPEC.pace).toBe(RIDES.find((r) => r.id === 'hoehle')!.pace); // wie der Zug (#125: wie Zug und Schlitten)
    expect(TOPF_SPEC.ticks[0]).toBeLessThan(30); // keine feste Dauer, die das Tempo erzwingt
    expect(TOPF_SPEC.signal).toEqual([783.99, 1046.5, 1567.98]); // die Kesselpfeife G5 → C6, „pfff“ auf G6
    expect(TOPF_SPEC.out).toBeUndefined();
    expect(TOPF_SPEC.pennant).toBeUndefined();
    expect(TOPF_SPEC.tunnel).toBeUndefined();
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(pack.rules?.more).toContain(topf);
    expect(topf.spec).toBe(TOPF_SPEC);
    expect('ready' in topf).toBe(false); // er ist immer da (`RideSpec.always`), kein Bote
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

describe('Topfboot: Lage', () => {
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

  /** Steg und Zahlensteine: am Platz, Steg auf dem Krustensaum, Steine auf Basalt, begehbar, zu Fuß erreichbar, niemand wohnt dort */
  function placeFaults(w: World, r: RideRoute): string[] {
    const bad: string[] = [];
    const steg = lavaField(w)!(...LAVA.topf.halt);
    const stones = stonesIn(w);
    if (cheb(r.stops.home, steg) !== 1 || key(r.stops.home) === key(steg)) bad.push('Topf nicht gleich vor dem Steg');
    if (stones.length !== 3) bad.push(`${stones.length} Zahlensteine`);
    const foot = new Set(reachable(w, [], w.homes.lava.wake[0]!).map(key));
    const spawns = new Set([...w.spawns.values()].map(key));
    for (const [i, p] of [steg, ...stones].entries()) {
      const c = w.cell(...p);
      const want = { deco: i ? 'potstone' : 'potstop', note: i || undefined, region: 'lava', ground: 'basalt' };
      const got = { deco: c.deco, note: c.note, region: c.region, ground: c.ground };
      if (JSON.stringify(got) !== JSON.stringify(want) || c.solid || c.lane) bad.push(`${i}: ${c.deco} ${c.note}`);
      if (!foot.has(key(p)) || spawns.has(key(p))) bad.push(`${i}: nicht zu Fuß oder dort wohnt ein Tier`);
    }
    if (!w.cell(...steg).crust) bad.push('Steg nicht auf dem Krustensaum');
    for (const q of r.seats.home)
      if (cheb(q, steg) > 3 || r.on.has(key(q)) || stones.some((p) => key(p) === key(q)) || !foot.has(key(q)))
        bad.push(`Warteplatz ${key(q)}`);
    if (r.seats.home.length < 3) bad.push('keine Warteplätze');
    return bad;
  }

  /**
   * Die Runde: vor dem Steg los und dorthin zurück, Schritt für Schritt, jedes Feld Lava des Glutsees; das Bild (der
   * Bogen) liegt überall über Lava, nie über der Insel, der Tierinsel oder dem Ufer; glatt (Kurs je Feld höchstens knapp
   * 30°), schwimmt, mit sanftem Anfahren und Anlegen, sichtbarer Länge und langsamen Stellen
   */
  function routeFaults(w: World, r: RideRoute): string[] {
    const bad: string[] = [];
    const seat = r.stops.home;
    if (key(r.path[0]!) !== key(seat) || key(r.path.at(-1)!) !== key(seat)) bad.push('Enden');
    r.path.forEach((p, i) => {
      const q = r.path[i + 1];
      if (q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`Sprung bei ${i}`);
      if (w.cell(...p).ground !== 'lava') bad.push(`${key(p)} keine Lava`);
    });
    const b = topfBend(r)!;
    let last = b.curve.at(0).yaw;
    for (let t = 0; t <= b.curve.length; t += 0.1) {
      const c = b.curve.at(t);
      // die Mitte des Topfs über Lava, sein Rand (0,4) nie über der Insel oder dem Ufer
      for (const [dx, dy] of [
        [0, 0],
        [0.4, 0],
        [-0.4, 0],
        [0, 0.4],
        [0, -0.4],
      ] as const) {
        const cell = w.cell(Math.round(c.x + dx), Math.round(c.y + dy));
        if (cell.ground !== 'lava' && !(dx || dy ? cell.crust : false))
          bad.push(`Bogen bei ${t.toFixed(1)} über ${cell.deco ?? cell.ground}`);
      }
      const turn = Math.abs(Math.atan2(Math.sin(c.yaw - last), Math.cos(c.yaw - last)));
      if (turn > 0.06) bad.push(`Ecke bei ${t.toFixed(1)}`);
      last = c.yaw;
    }
    if (!r.loop || !r.solo || !r.air || r.ease !== EASE || !r.seen || !r.slow) bad.push('kein Boot mit Glättung');
    return [...new Set(bad)];
  }

  /** Drei Höhepunkte in der Reihe der Runde, weit genug voneinander und vom Steg, nahe ihrer Lage; Blase und Tierinsel */
  function markFaults(w: World, r: RideRoute): string[] {
    const bad: string[] = [];
    const at = lavaField(w)!;
    const marks = marksOf(w);
    if (marks.length !== 3) bad.push(`${marks.length} Höhepunkte`);
    marks.forEach((m, i) => {
      if (m < EASE || m > r.path.length - 1 - EASE) bad.push(`Höhepunkt ${i + 1} am Steg`);
      if (i && m - marks[i - 1]! < SHOW) bad.push(`Höhepunkt ${i + 1} zu nah`);
      if (cheb(r.path[m]!, at(...LAVA.topf.marks[i]!)) > 2) bad.push(`Höhepunkt ${i + 1} nicht an seinem Ort`);
    });
    if (w.cell(...at(...LAVA.topf.bubble)).ground !== 'lava') bad.push('Blase nicht im See');
    const isle = isletIn(w);
    if (!isle) bad.push('keine Tierinsel');
    else {
      const c = w.cell(...isle);
      if (!c.solid || c.region !== 'border') bad.push('Tierinsel begehbar');
      const near = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].every(([dx, dy]) => w.cell(isle[0] + dx!, isle[1] + dy!).ground === 'lava');
      if (!near) bad.push('Tierinsel nicht ringsum im See');
      if (marks[0] !== undefined && cheb(r.path[marks[0]]!, isle) > 1) bad.push('Höhepunkt 1 nicht an der Tierinsel');
    }
    return bad;
  }

  function faults(w: World): string[] {
    const r = topfRoute(w);
    return r ? [...placeFaults(w, r), ...routeFaults(w, r), ...markFaults(w, r)] : ['kein Topfboot'];
  }

  it.each(SEEDS)(
    'Seed %i: Steg am Vorderufer, Zahlensteine davor; die Runde liegt glatt auf der Lava um die Insel; drei Höhepunkte, die Tierinsel',
    (seed) => {
      expect(faults(lavaWorld(seed)), `Seed ${seed}`).toEqual([]);
    },
  );

  it('ohne Lava-Welt gibt es kein Topfboot (keine Strecke, keine Zahlensteine, keine Tierinsel, keine Körper)', () => {
    const w = worldOf(1, [EIS_PACK]);
    expect(lavaField(w)).toBeUndefined();
    expect(topfRoute(w)).toBeUndefined();
    expect(stonesIn(w)).toEqual([]);
    expect(marksOf(w)).toEqual([]);
    expect(isletIn(w)).toBeUndefined();
    const s = initialState(w, { openGates: [...OPEN], packs: {}, position: [...w.homes.lichtung.bed] });
    expect(topfBodies(s, w, AT)).toEqual([]);
  });
});

describe('Topfboot: vom ersten Besuch an', () => {
  it('ohne Eintrag im Spielstand schwimmt er vor dem Steg (mit goldenem Rand), die Glutschnecke sitzt auf der Tierinsel, die Zahlensteine wählen Runden', () => {
    const w = lavaWorld(1);
    const r = topfRoute(w)!;
    const s = awake(w);
    expect(stageOf(s.packs, TOPF)).toBeUndefined();
    expect(parked(TOPF_SPEC, r, s, w)?.seat).toEqual(r.stops.home);
    const all = topfBodies(s, w, AT);
    const body = all.find((b) => b.id === TOPF_ID)!;
    const start = topfBend(r)!.curve.at(0);
    expect(Math.hypot(body.x - start.x, body.y - start.y)).toBeLessThan(1e-9);
    // er liegt ein wenig in der Lava, wie sie im Bild liegt (#137: nicht unter ihr, `LAVA_TOP` statt der Höhe 0 des Felds)
    expect(w.cell(...r.stops.home).ground).toBe('lava');
    expect(body.z + POT_SIZE.low).toBeLessThan(LAVA_TOP);
    expect(body.z + POT_SIZE.top).toBeGreaterThan(LAVA_TOP);
    expect(body.seat).toBeUndefined();
    expect(body.foot).toBe(0);
    expect(body.key.endsWith(':10')).toBe(true); // goldener Rand, ohne Figur
    const snail = all.find((b) => b.id === 'topf:schnecke')!;
    const isle = isletIn(w)!;
    expect([Math.floor(snail.x), Math.floor(snail.y)]).toEqual(isle);
    const dot = topfBodies({ ...s, laps: { [TOPF]: 2 } }, w, AT).find((b) => b.id === 'topf:wahl');
    expect(dot).toMatchObject({ x: stonesIn(w)[1]![0], y: stonesIn(w)[1]![1] });
  });

  it('Sehenswürdigkeiten: der Halt bis zur ersten Fahrt, die Zahlensteine bis einer betreten ist, beide gleich', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    // nach den Geysirsteinen (Aufgabe 9) und dem Halt des Glutballons (Aufgabe 6); die Glutsteine der Brücken gibt es
    // seit dem Krater nicht mehr (#125 Aufgabe 2)
    expect(pack.sights?.map((x) => x.id)).toEqual([
      GEYSER_SIGHT.id,
      'lava:ballon-tor', // der Ballon am Bett beim Ereignis (Aufgabe 14)
      'halt:ballon',
      'halt:topf',
      'lava:zahlensteine',
      'halt:kran', // der Hebekran (#125 Aufgabe 3)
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

describe('Topfboot: fahren', () => {
  it.each(seedsFor(seedRange(1, 6)))(
    'Seed %i: vom Steg einsteigen, einmal um die Insel, aussteigen neben dem Steg auf festen Boden, auch bei Druck; an der Tierinsel die Glutschnecke getroffen; die erste Fahrt gemerkt',
    (seed) => {
      const w = lavaWorld(seed);
      const bad: string[] = [];
      const s = awake(w);
      const r = topfRoute(w)!;
      if (!parked(TOPF_SPEC, r, s, w)) bad.push('steht nicht am Steg');
      if (s.met.includes(ISLE_SNAIL)) bad.push('Glutschnecke schon getroffen');
      if (s.met.includes(ISLE_KLECKS)) bad.push('Glutklecks schon getroffen');
      const done = ride(s, w, true);
      bad.push(...done.lava);
      const ev = done.events.flatMap((e) => (e.type === 'ride' && e.id === TOPF ? [e.what] : []));
      for (const what of ['board', 'go', 'wave', 'cheer', 'arrive', 'alight'] as const)
        if (!ev.includes(what)) bad.push(`ohne ${what}`);
      if (done.took < LAP[0] || done.took > LAP[1]) bad.push(`${done.took} Takte`);
      const steg = lavaField(w)!(...LAVA.topf.halt);
      const p: Point = [done.s.player.x, done.s.player.y];
      if (cheb(p, steg) > 3 || standHeight(w, [], ...p) === null) bad.push('nicht neben dem Steg ausgestiegen');
      if (!done.s.met.includes(ISLE_SNAIL)) bad.push('Glutschnecke nicht getroffen');
      if (!done.s.met.includes(ISLE_KLECKS)) bad.push('Glutklecks nicht getroffen'); // #125 Aufgabe 5: sitzt daneben
      if (!ridden(done.s.packs, TOPF)) bad.push('erste Fahrt nicht gemerkt');
      if (stageOf(done.s.packs, TOPF) !== 'bereit') bad.push('ohne Eintrag nach der ersten Fahrt');
      if (!parked(TOPF_SPEC, r, done.s, w)) bad.push('danach nicht wieder am Steg');
      // die Begegnung mit der Art ist damit erledigt (Kritik „Tiere auf den Inseln“: zu Fuß kommt niemand hin)
      const sight = MEET_SIGHTS.find((x) => x.id === 'lava:glutschnecke')!;
      if (!sight.done?.(done.s)) bad.push('Begegnung nicht erledigt');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('ein Zahlenstein wählt so viele Runden; der Topf fährt sie am Stück, die Glutschnecke winkt jede Runde', () => {
    const w = lavaWorld(2);
    const s0 = awake(w);
    const stones = stonesIn(w);
    const r = topfRoute(w)!;
    const by = beside(s0, w, stones[2]!, new Set([...r.on, key(lavaField(w)!(...LAVA.topf.halt))]));
    const on = run(by.s, w, [{ type: 'move', dir: by.dir, fresh: true }]);
    expect(on.events.find((x) => x.type === 'potstone')).toMatchObject({ type: 'potstone', n: 3 });
    expect([on.s.player.x, on.s.player.y]).toEqual(stones[2]); // begehbar: die Figur steht darauf
    expect(on.s.laps?.[TOPF]).toBe(3);
    expect(on.s.packs).toEqual(by.s.packs);
    expect(stoneScore(3)).toHaveLength(3);
    const one = ride(awake(w), w).took;
    const three = ride(on.s, w);
    expect(three.took).toBeGreaterThanOrEqual(3 * one - 3); // jede Runde legt sanft an und fährt sanft wieder los
    expect(three.took).toBeLessThanOrEqual(3 * one + 3);
    expect(three.lava).toEqual([]);
    // je Runde winken Glutschnecke und Glutklecks
    expect(three.events.filter((e) => e.type === 'ride' && e.what === 'cheer')).toHaveLength(6);
  });

  it('trifft er die Glutschnecke erst auf einer späteren Fahrt, wird das gleich gespeichert (`persist`, `first`) und überlebt Speichern und Laden; schon getroffen: nichts zu speichern', () => {
    const w = lavaWorld(3);
    const once = ride(awake(w), w).s;
    expect(ridden(once.packs, TOPF)).toBe(true);
    const later = { ...once, met: once.met.filter((id) => id !== ISLE_SNAIL) }; // die erste Fahrt ist schon gemerkt
    const done = ride(later, w);
    expect(done.s.packs).toEqual(later.packs); // am Aussteigen ändert sich nichts, das allein speicherte
    const cheers = done.events.filter((e) => e.type === 'ride' && e.what === 'cheer');
    expect(cheers).toHaveLength(2); // der Glutklecks winkt mit, er war schon getroffen
    expect(cheers[0]).toMatchObject({ who: ISLE_SNAIL, first: true, persist: true });
    expect(cheers[1]).toMatchObject({ who: ISLE_KLECKS });
    expect(cheers[1]).not.toHaveProperty('first');
    expect(done.s.met).toContain(ISLE_SNAIL);
    // Speichern und Laden (wie die Spielseite bei `persist`)
    const data = new Map<string, string>();
    const store: Store = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    };
    expect(saveWorld(store, withProgress(newWorld('w3', 3, 'Welt'), progressOf(done.s)))).toBe(true);
    const loaded = loadWorld(store, 'w3')!;
    expect(loaded.metAnimals).toContain(ISLE_SNAIL);
    expect(initialState(w, progressFrom(loaded)).met).toContain(ISLE_SNAIL);
    // noch eine Fahrt: Sie winkt wieder, aber es gibt nichts Neues zu speichern
    const again = ride(done.s, w).events.filter((e) => e.type === 'ride' && e.what === 'cheer');
    expect(again).toHaveLength(2);
    for (const e of again) {
      expect(e).not.toHaveProperty('persist');
      expect(e).not.toHaveProperty('first');
    }
  });

  it('sind beide auf der Tierinsel neu, klingt das erste Treffen nur einmal (leise und selten); der Glutklecks antwortet nur mit „plopp“', () => {
    const w = lavaWorld(3);
    const s0 = awake(w);
    const fresh = { ...s0, met: s0.met.filter((id) => id !== ISLE_SNAIL && id !== ISLE_KLECKS) };
    const cheers = ride(fresh, w).events.filter((e) => e.type === 'ride' && e.what === 'cheer');
    expect(cheers).toHaveLength(2);
    expect(cheers[0]).toMatchObject({ who: ISLE_SNAIL, first: true, persist: true });
    expect(cheers[1]).toMatchObject({ who: ISLE_KLECKS, persist: true }); // getroffen und gespeichert wird auch er
    expect(cheers[1]).not.toHaveProperty('first');
    const score = cheers.flatMap((e) => (e.type === 'ride' ? topfFx(e)!.score : []));
    // beide Stimmen und einmal die vier Töne des ersten Treffens (C5 bis C6), nicht zweimal übereinander
    expect(score).toHaveLength(meetScore('glutschnecke').length + meetScore('glutklecks').length + 4);
    expect(score.filter((t) => t[0] === 1046.5)).toHaveLength(1); // das hohe C6 schließt es einmal ab
    // ist nur der Glutklecks neu, trägt er den Klang
    const klecks = { ...s0, met: [...new Set([...s0.met, ISLE_SNAIL])].filter((id) => id !== ISLE_KLECKS) };
    const only = ride(klecks, w).events.filter((e) => e.type === 'ride' && e.what === 'cheer');
    expect(only[0]).not.toHaveProperty('first');
    expect(only[1]).toMatchObject({ who: ISLE_KLECKS, first: true, persist: true });
  });
});

describe('Topfboot: Bild', () => {
  /** Ein Zustand mitten in der Fahrt bei Fortschritt `pos` */
  const riding = (s: State, pos: number): State => ({
    ...s,
    ride: { id: TOPF, phase: 'go', at: s.tick, pos, speed: 0.8, to: 'home', feast: false, jingleAt: 0, greeted: [] },
  });

  it('unterwegs sitzt die Figur darin, Glitzi auf dem Deckelknauf (Mitfahrer im Platz `spare`); kein Gold mehr; keine Beine', () => {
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
    // ohne Beine: nichts unter dem Bauch des Topfs
    expect(Math.min(...body.parts.map((p) => p[2]))).toBeGreaterThan(0.15);
  });

  it('er wiegt sich leicht auf der Lava; bei reduzierter Bewegung und `calm` ruhig, reduziert auf den Feldern', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const at = (now: number) => topfBodies(riding(s, 10.5), w, { ...AT, now }).find((b) => b.id === TOPF_ID)!;
    expect(new Set([0, 600, 1200].map((n) => at(n).z.toFixed(4))).size).toBeGreaterThan(1);
    const calm = [0, 600].map((now) =>
      topfBodies(riding(s, 10.5), w, { ...AT, now, calm: true }).find((b) => b.id === TOPF_ID)!,
    );
    expect(calm[0]!.z).toBe(calm[1]!.z);
    expect(calm[0]!.bank).toBeUndefined();
    const reduced = topfBodies(riding(s, 10.5), w, { ...AT, reduced: true }).find((b) => b.id === TOPF_ID)!;
    expect(reduced.bank).toBeUndefined();
    expect(reduced.yaw).toBeUndefined();
    expect(Number.isInteger(reduced.x) && Number.isInteger(reduced.y)).toBe(true);
  });

  // #137 Aufgabe 1 (Spieltest: „das gefährt ist unter der lava und dann schaut nur der kopf heraus“): Er maß an der Höhe
  // des Lavafelds (0) statt an der Lava im Bild (`LAVA_TOP`, eine Stufe unter dem Saum)
  it('er schwimmt auf der Lava, wie sie im Bild liegt: Bauch ein wenig eingetaucht, Rand, Figur und Glitzi darüber', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const glitzi = {
      ...riding(s, 10.5),
      animals: [{ ...s.animals[0]!, id: 'drache', aboard: true as const }],
    } as State;
    expect(BOB).toBeLessThan(SINK); // der Bauch bleibt beim Wiegen immer in der Lava, nie schwebt er
    for (const now of [0, BOB_MS / 4, BOB_MS / 2, (3 * BOB_MS) / 4]) {
      const body = topfBodies(glitzi, w, { ...AT, now }).find((b) => b.id === TOPF_ID)!;
      const bottom = body.z + Math.min(...body.parts.map((p) => p[2]));
      expect(bottom).toBeLessThan(LAVA_TOP); // eingetaucht …
      expect(bottom).toBeGreaterThanOrEqual(LAVA_TOP - SINK - BOB - 1e-9); // … nur ein wenig
      expect(body.z + POT_SIZE.top).toBeGreaterThan(LAVA_TOP + 0.3); // die Wand ragt deutlich heraus
      // die Figur sitzt ganz über der Lava (ihr Kopf ist das Höchste im Topf außer dem Deckel), Glitzi auf dem Knauf
      const inner = body.parts.filter((p) => Math.abs(p[0]) < POT_SIZE.hw - 0.1 && Math.abs(p[1]) < POT_SIZE.hw - 0.1);
      const rider = inner.filter((p) => p[2] > POT_SIZE.low + 0.2);
      expect(rider.length).toBeGreaterThan(0);
      expect(body.z + Math.min(...rider.map((p) => p[2]))).toBeGreaterThan(LAVA_TOP);
      expect(body.z + body.spare!.z).toBeGreaterThan(LAVA_TOP + 1);
    }
    // vor dem Steg genauso hoch wie unterwegs (ohne Wiegen)
    const parked = topfBodies(s, w, { ...AT, calm: true }).find((b) => b.id === TOPF_ID)!;
    const going = topfBodies(riding(s, 10.5), w, { ...AT, calm: true }).find((b) => b.id === TOPF_ID)!;
    expect(parked.z).toBe(going.z);
    expect(parked.z).toBeCloseTo(floatZ(LAVA_TOP));
  });

  it('Bild für Bild (#125: wie Zug und Schlitten): ohne Sprung, ohne Ecke und ohne Ruck, sanft an- und anlegen, an den Höhepunkten langsamer', () => {
    const w = lavaWorld(1);
    const r = topfRoute(w)!;
    const { s: at, dir } = onSteg(awake(w), w);
    let cur = run(at, w, [{ type: 'move', dir, fresh: true }]).s;
    type Frame = { x: number; y: number; yaw: number; pos: number; go: boolean };
    const frames: Frame[] = [];
    for (let k = 0; k < 300 && cur.ride; k++) {
      for (const frac of [0, 0.5]) {
        const b = topfBodies(cur, w, { ...AT, now: 0, frac, calm: true }).find((x) => x.id === TOPF_ID)!;
        frames.push({ x: b.x, y: b.y, yaw: b.yaw ?? NaN, pos: cur.ride.pos, go: cur.ride.phase === 'go' });
      }
      cur = run(cur, w, [TICK]).s;
    }
    expect(cur.ride).toBeUndefined();
    const going = frames.filter((f) => f.go);
    expect(going.length).toBeGreaterThan(80);
    const steps = going.slice(1).map((f, i) => Math.hypot(f.x - going[i]!.x, f.y - going[i]!.y));
    const turns = going
      .slice(1)
      .map((f, i) => Math.abs(Math.atan2(Math.sin(f.yaw - going[i]!.yaw), Math.cos(f.yaw - going[i]!.yaw))));
    // je Bild (50 ms) höchstens ein knappes halbes Feld, der Kurs höchstens knapp 6° (keine Ecke), kein Ruck im Tempo
    expect(Math.max(...steps)).toBeLessThan(0.45);
    expect(Math.max(...turns)).toBeLessThan(0.1);
    const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
    expect(Math.max(...jerk)).toBeLessThan(0.08);
    // zwischen den Höhepunkten so schnell wie Schlitten (6,6 bis 9 Felder je s) und Zug (bis 8)
    const top = Math.max(...steps) * 20;
    expect(top).toBeGreaterThanOrEqual(6.6);
    expect(top).toBeLessThanOrEqual(9);
    // an jedem Höhepunkt langsamer (gut `SLOW` des Tempos), dann wieder schneller
    for (const m of marksOf(w)) {
      const near = going.slice(1).flatMap((f, i) => (Math.abs(f.pos - m) < 0.5 ? [steps[i]!] : []));
      expect(near.length).toBeGreaterThan(0);
      expect(Math.max(...near) * 20).toBeLessThan((SLOW + 0.15) * top);
    }
    // sanft an- und anlegen: die ersten und letzten Bilder deutlich langsamer als unterwegs
    const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    expect(mean(steps.slice(0, 6)) * 20).toBeLessThan(0.4 * top);
    expect(mean(steps.slice(-6)) * 20).toBeLessThan(0.4 * top);
    // zurück vor dem Steg
    const end = topfBodies(cur, w, AT).find((b) => b.id === TOPF_ID)!;
    const start = topfBend(r)!.curve.at(0);
    expect(Math.hypot(end.x - start.x, end.y - start.y)).toBeLessThan(1e-9);
  });

  it('an jedem Höhepunkt: Ziffer 1 bis 3 über dem Topf, so viele Ringe aus der Tülle; 2 mit der Fontäne im See, 3 mit dem Berg; reduziert nur die Ziffer', () => {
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
      expect(bodies.some((b) => b.id === 'lava:herz')).toBe(n === 2); // die große Fontäne im Herz des Sees (#125 Aufgabe 4)
      expect(bodies.some((b) => b.id.startsWith('topf:berg'))).toBe(n === 3);
      const reduced = topfBodies(riding(s, m + SHOW * 0.5), w, { ...AT, reduced: true });
      const isle = new Set(['topf:schnecke', 'topf:klecks']);
      expect(reduced.filter((b) => b.id.startsWith('topf:') && !isle.has(b.id)).map((b) => b.id)).toEqual([
        'topf:ziffer',
      ]);
    });
    expect(topfBodies(riding(s, marks[0]! - 2), w, AT).some((b) => b.id === 'topf:ziffer')).toBe(false);
    // am ersten Höhepunkt winkt die Glutschnecke auf der Tierinsel: Sie hüpft (zweimal), sonst sitzt sie still
    const isle = isletIn(w)!;
    const rest = w.cell(...isle).h + ISLE_TOP;
    const snailZ = (pos: number, reduced = false) =>
      topfBodies(riding(s, pos), w, { ...AT, reduced }).find((b) => b.id === 'topf:schnecke')!.z;
    expect(snailZ(marks[0]! + SHOW * 0.25)).toBeCloseTo(rest + WAVE_HOP);
    expect(snailZ(marks[0]! + SHOW * 0.75)).toBeCloseTo(rest + WAVE_HOP);
    expect(snailZ(marks[0]! + SHOW * 0.25, true)).toBeCloseTo(rest); // reduziert: kein Hüpfer (das Herz bleibt)
    for (const pos of [marks[0]! - 1, marks[1]! + SHOW * 0.25, marks[2]! + SHOW * 0.25])
      expect(snailZ(pos)).toBeCloseTo(rest);
    // dazu ein Herz über der Insel (ein Ort, kein Tier: Ihre Kennung gehört auch der Glutschnecke, die umherkriecht)
    const cheer = topfFx({ type: 'ride', what: 'cheer', id: TOPF, x: isle[0], y: isle[1], who: ISLE_SNAIL })!;
    expect(cheer.heartAt).toBe(ISLE_TOP);
    expect(cheer.who).toBeUndefined();
    expect(markAt(marks[1]! + SHOW, marks)).toBeUndefined();
    // zwischen den Höhepunkten nichts als der Topf und die Glutschnecke (kein Dampf im Takt)
    const between = topfBodies(riding(s, marks[0]! + SHOW + 0.5), w, AT).map((b) => b.id);
    expect(between.sort()).toEqual([TOPF_ID, 'topf:schnecke', 'topf:klecks'].sort());
    // der Glutklecks sitzt daneben auf der Insel und winkt mit, ein wenig später
    const klecksZ = (pos: number) => topfBodies(riding(s, pos), w, AT).find((b) => b.id === 'topf:klecks')!.z;
    expect(klecksZ(marks[0]! - 1)).toBeCloseTo(rest);
    expect(Math.max(...[0.3, 0.4, 0.5].map((t) => klecksZ(marks[0]! + SHOW * t)))).toBeGreaterThan(rest + 0.1);
  });

  it('die Glutschnecke schaut in jeder Welt zur Runde des Topfboots, wie auch das Tor der Lava-Welt liegt', () => {
    const outs = new Set<string>();
    for (const seed of SEEDS) {
      const w = lavaWorld(seed);
      const r = topfRoute(w)!;
      const isle = isletIn(w)!;
      outs.add(w.gates.get('lava')!.out.join());
      const snail = topfBodies(awake(w), w, AT).find((b) => b.id === 'topf:schnecke')!;
      expect(snail.dir, `Seed ${seed}`).toBe(snailDir(r, isle));
      // zur Runde: Ein Schritt in ihre Blickrichtung kommt dem nächsten Feld der Runde näher
      const [dx, dy] = DIRS[snail.dir];
      const near = (p: Point) => Math.min(...r.path.map(([x, y]) => Math.hypot(x - p[0], y - p[1])));
      expect(near([isle[0] + dx, isle[1] + dy]), `Seed ${seed}`).toBeLessThan(near(isle));
    }
    expect(outs.size).toBeGreaterThan(1); // die Seeds decken verschiedene Richtungen des Tors ab
  });

  it('Steg, Zahlenstein und Tierinsel: dunkel und flach, die Ziffer in Vanille, nie Orange; der Steg ragt zum Topf hinaus', () => {
    const w = lavaWorld(1);
    const steg = lavaField(w)!(...LAVA.topf.halt);
    const stone = stonesIn(w)[0]!;
    const isle = isletIn(w)!;
    const stegBoxes = topfDeco(w, w.cell(...steg), ...steg, {} as never) ?? [];
    const boxes = [
      ...stegBoxes,
      ...(topfDeco(w, w.cell(...stone), ...stone, {} as never) ?? []),
      ...(topfDeco(w, w.cell(...isle), ...isle, {} as never) ?? []),
    ];
    expect(boxes.length).toBeGreaterThan(5);
    expect(boxes.every((b) => b[5] <= 0.31)).toBe(true);
    expect(
      boxes.map((b) => b[6]).filter((c) => c.toLowerCase() === '#ff7a1a' || c.toLowerCase() === '#ffb347'),
    ).toEqual([]);
    // der Steg reicht über sein Feld hinaus zum Topf (er schwimmt gleich davor)
    const seat = topfRoute(w)!.stops.home;
    const [dx, dy] = [seat[0] - steg[0], seat[1] - steg[1]];
    const far = Math.max(
      ...stegBoxes.map((b) =>
        dx > 0
          ? b[0] + b[3] - steg[0] - 1
          : dx < 0
            ? steg[0] - b[0]
            : dy > 0
              ? b[1] + b[4] - steg[1] - 1
              : steg[1] - b[1],
      ),
    );
    expect(far).toBeGreaterThan(0.2);
  });
});

describe('Topfboot: Töne', () => {
  it('Signal, Einsteigen, Winken, Ankommen, Aussteigen; die Glutschnecke winkt mit ihrer Stimme; ein anderes Fahrzeug nicht', () => {
    for (const what of ['board', 'go', 'wave', 'arrive', 'alight', 'nudge', 'stop'] as const)
      expect(topfFx({ type: 'ride', what, id: TOPF, x: 0, y: 0 } as never)?.score.length, what).toBeGreaterThan(0);
    expect(topfFx({ type: 'ride', what: 'go', id: 'blase', x: 0, y: 0 } as never)).toBeUndefined();
    expect(topfFx({ type: 'ride', what: 'cheer', id: TOPF, x: 0, y: 0, who: ISLE_SNAIL })?.score).toEqual(
      meetScore('glutschnecke'),
    );
    // beim ersten Treffen dazu der Klang des ersten Treffens (wie zu Fuß), nach ihrer Stimme
    const first = topfFx({ type: 'ride', what: 'cheer', id: TOPF, x: 0, y: 0, who: ISLE_SNAIL, first: true })!.score;
    expect(first.slice(0, meetScore('glutschnecke').length)).toEqual(meetScore('glutschnecke'));
    expect(first.length).toBe(meetScore('glutschnecke').length + 4);
    // der Glutklecks antwortet kurz danach mit seinem „plopp“
    const klecks = topfFx({ type: 'ride', what: 'cheer', id: TOPF, x: 0, y: 0, who: ISLE_KLECKS })!.score;
    expect(klecks.map((t) => t[0])).toEqual(meetScore('glutklecks').map((t) => t[0]));
    expect(Math.min(...klecks.map((t) => t[5]))).toBeGreaterThan(0.3);
    expect(topfFx({ type: 'ride', what: 'lap', id: TOPF, x: 0, y: 0 })?.score).toEqual([]); // eine neue Runde ist still
    expect(markScore(1).length).toBe(1);
    expect(markScore(3).length).toBeGreaterThan(3);
  });

  it('unterwegs nichts im Takt (#122): nur jeder Höhepunkt einmal je Runde, in der Reihe, dazwischen still', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const marks = marksOf(w);
    const fx = new TopfFx();
    const heard: number[] = [];
    for (let pos = 0; pos <= marks[2]! + 2; pos += 0.2) {
      const out = fx.ambient(w, {
        ...s,
        ride: { id: TOPF, phase: 'go', at: 0, pos, speed: 0.8, to: 'home', feast: false, jingleAt: 0, greeted: [] },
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
      ride: { id: TOPF, phase: 'go', at: 0, pos, speed: 0.8, to: 'home', feast: false, jingleAt: 0, greeted: [] },
    });
    const fx = new TopfFx();
    fx.ambient(w, at(marks[0]! - 1));
    const jump = fx.ambient(w, at(marks[1]! + 1)); // über zwei Höhepunkte in einem Schritt
    expect(marks[1]! + 1 - (marks[0]! - 1)).toBeGreaterThan(SKIP);
    expect(jump).toEqual([]);
    expect(fx.ambient(w, at(marks[1]! + 1.2))).toEqual([]); // danach weiter wie gewohnt, zwischen Höhepunkten still
  });
});
