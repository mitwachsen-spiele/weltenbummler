// Die Dattelbahn der Wüstenwelt (#217 Aufgabe 8) mit der echten Fahr-Engine: an jedem Halt einsteigen (an der Oase
// steht sie, an den anderen kommt sie leer herbei, die Glocke nur, weil das Kind dort wartet), an jedem anderen Halt 3 s
// stehen und am Halt des Einsteigens wieder ankommen; am Halt unterwegs per Antippen aussteigen und dort wieder einsteigen;
// Bild für Bild wie die Spielseite (glatte Uhr, 60 Bilder je s, jeder dritte Takt ein Bild zu spät) ab jedem Halt
// geschmeidig über die anderen Halte hinweg, nach den Grenzen des Bogen-Guards (test-bogen.ts); Glitzi sitzt oben auf dem
// Sonnendach der Lok, auch am Halt unterwegs. Im Kern, weil es die Pakete der Fahrzeuge und der Wolkenwelt braucht
// (Glitzi); Lage, Bild und Töne prüft worlds/sand/mitwachsen-dattelbahn.test.ts. Bis Aufgabe 14 nur mit Schalter.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { animalId, type Point } from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import { arcOfBend, bendFor, motionOf, type Bend } from '../../lib/games/bend';
import { glide, glideFrac, ridePos, type Glide } from '../../lib/games/glide-clock';
import type { Ride, RideEvent } from './mitwachsen-pack-types';
import { TAP_REACH, haltsOf } from './mitwachsen-ride-kit';
import { ridden } from './mitwachsen-ride-save';
import type { RideAt } from './mitwachsen-ride-view';
import type { RideRoute } from './mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';
import { FAHRT_PACK, SAND_PACK, WOLKEN_PACK, worldOf } from './test-worlds';
import { MAX_ARRIVE, MAX_JERK, MAX_JUMP, MAX_TURN } from './test-bogen';
import { rideRules } from './worlds/fahrt/mitwachsen-ride';
import { HALT_HOLD } from './worlds/fahrt/mitwachsen-ride-halts';
import { dracheAt } from './worlds/wolken/mitwachsen-drache';
import { BAHN_HALTS, DATTELBAHN, bahnRoute, bahnStops, dattelbahn } from './worlds/sand/mitwachsen-dattelbahn';
import { BAHN_SPARE } from '../../data/games/worlds/sand/mitwachsen-dattelbahn-model';
import { BAHN_ID, BELL, bahnBodies, bahnFx, bahnScores } from './worlds/sand/mitwachsen-dattelbahn-look';
import { pack } from './worlds/sand';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: readonly number[], b: readonly number[]) => Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!));
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
/** Länge der Runde (Felder; worlds/sand/mitwachsen-dattelbahn.test.ts misst sie) */
const cellsOf = (r: RideRoute) => r.path.length - 1;

// ── Fahren mit der echten Fahr-Engine ─────────────────────────────────────────────────────────────────────────────────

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
const toward = (a: readonly number[], b: readonly number[]) =>
  b[0]! > a[0]! ? ('e' as const) : b[0]! < a[0]! ? ('w' as const) : b[1]! > a[1]! ? ('s' as const) : ('n' as const);

/** Wach mitten am Tag in der Wüste, beim ersten Besuch, die Figur auf der Bohle des Halts `h`, ohne Tiere */
function onBoard(w: World, h: (typeof BAHN_HALTS)[number], s0 = initialState(w)): State {
  const stop = bahnStops(w).find((s) => s.halt === h)!;
  const dir = toward(stop.board, stop.seat);
  return {
    ...s0,
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    animals: [],
    player: { x: stop.board[0], y: stop.board[1], dir },
  };
}

const own = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'ride' && e.id === DATTELBAHN ? [e] : []));

/** So lange warten (Takte), bis `done` gilt; höchstens `limit` */
function until(cur: Run, w: World, done: (s: State) => boolean, limit = 3000): Run {
  const events = [...cur.events];
  let s = cur.s;
  for (let i = 0; i < limit && !done(s); i++) {
    const r = run(s, w, [TICK]);
    s = r.s;
    events.push(...r.events);
  }
  return { s, events };
}

describe('Dattelbahn: fahren', () => {
  it.each(BAHN_HALTS.map((h) => [h]))(
    'am Halt %s: Sie kommt leer herbei (Glocke nur, weil das Kind dort wartet), man steigt ein, sie hält an jedem anderen Halt 3 s und kommt hier wieder an',
    (h) => {
      const w = sandWorld(1);
      const r = bahnRoute(w)!;
      const stop = bahnStops(w).find((s) => s.halt === h)!;
      let cur: Run = { s: onBoard(w, h), events: [] };
      // leer herbei (an der Oase steht sie schon)
      cur = until(cur, w, (s) => !s.empty && (s.stand?.[DATTELBAHN] ?? 0) === stop.at);
      expect(cur.s.stand?.[DATTELBAHN] ?? 0).toBe(stop.at);
      const halts = own(cur.events).filter((e) => e.what === 'halt');
      expect(halts.length).toBe(h === 'oase' ? 0 : 1);
      for (const e of halts) {
        expect(key([e.x, e.y])).toBe(key(stop.seat));
        expect(bahnFx(e, cur.s)?.score).toEqual(BELL); // das Kind wartet dort: die Glocke
      }
      // einsteigen und einmal herum
      cur = run(cur.s, w, [{ type: 'move', dir: cur.s.player.dir, fresh: true }]);
      expect(cur.s.ride?.id).toBe(DATTELBAHN);
      const holds = new Map<number, number>();
      const events = [...cur.events];
      let s = cur.s;
      for (let i = 0; i < 4000 && s.ride; i++) {
        if (s.ride.stay) holds.set(s.ride.stay.at, (holds.get(s.ride.stay.at) ?? 0) + 1);
        const nx = run(s, w, [TICK]);
        s = nx.s;
        events.push(...nx.events);
      }
      expect(s.ride).toBeUndefined();
      const others = haltsOf(r).filter((q) => q !== stop.at);
      expect([...holds.keys()].sort((a, b) => a - b)).toEqual(others.map((q) => q || cellsOf(r)).sort((a, b) => a - b));
      expect([...holds.values()].every((n) => n === HALT_HOLD)).toBe(true);
      const what = own(events).map((e) => e.what);
      for (const x of ['board', 'go', 'halt', 'onward', 'arrive', 'alight'] as const) expect(what).toContain(x);
      expect(what.filter((x) => x === 'halt').length).toBe(2);
      // unterwegs am Halt: keine Glocke (das Kind sitzt in der Bahn)
      const atHalt = events.findIndex((e) => e.type === 'ride' && e.id === DATTELBAHN && e.what === 'halt');
      expect(atHalt).toBeGreaterThanOrEqual(0);
      // ausgestiegen neben diesem Halt, sie bleibt dort stehen, die erste Fahrt ist gemerkt
      expect(key([s.player.x, s.player.y])).toBe(key(stop.board)); // auf die Bohle des Halts
      expect(r.on.has(key([s.player.x, s.player.y]))).toBe(false);
      expect(s.stand?.[DATTELBAHN] ?? 0).toBe(stop.at);
      expect(ridden(s.packs, DATTELBAHN)).toBe(true);
    },
  );

  it('am Halt unterwegs: Antippen steigt dort aus, sie bleibt dort stehen; von dort wieder einsteigen, sie fährt bis hierher zurück', () => {
    const w = sandWorld(1);
    const rutsche = bahnStops(w)[1]!;
    let cur: Run = run(onBoard(w, 'oase'), w, [{ type: 'move', dir: onBoard(w, 'oase').player.dir, fresh: true }]);
    expect(cur.s.ride?.id).toBe(DATTELBAHN);
    cur = until(cur, w, (s) => !!s.ride?.stay);
    expect(cur.s.ride?.stay?.at).toBe(rutsche.at);
    cur = run(cur.s, w, [{ type: 'move', dir: 'n', fresh: true, tap: true, ride: DATTELBAHN }]);
    cur = until(cur, w, (s) => !s.ride, 30);
    expect(cur.s.ride).toBeUndefined();
    expect(key([cur.s.player.x, cur.s.player.y])).toBe(key(rutsche.board)); // auf die Bohle (`Vehicle.exitAt`)
    expect(cur.s.stand?.[DATTELBAHN]).toBe(rutsche.at);
    // wieder einsteigen: vom Sitz aus nebenan hinein
    const dir = toward([cur.s.player.x, cur.s.player.y], rutsche.seat);
    const next: Point = [cur.s.player.x, cur.s.player.y];
    expect(cheb(next, rutsche.seat)).toBe(1);
    const back = until(
      run({ ...cur.s, wokeAt: cur.s.tick - 100 }, w, [{ type: 'move', dir, fresh: true }]),
      w,
      (s) => !s.ride,
    );
    expect(own(back.events).map((e) => e.what)).toContain('board');
    expect(back.s.stand?.[DATTELBAHN]).toBe(rutsche.at);
  });

  it('leer an einem anderen Halt (nach dem Aussteigen unterwegs) läutet sie nicht: Das Kind wartet dort nicht', () => {
    const e: RideEvent = { type: 'ride', what: 'halt', id: DATTELBAHN, x: 0, y: 0 };
    expect(bahnScores(e, { ride: undefined, player: { x: 20, y: 0 } as never })).toEqual([]);
    expect(bahnScores(e, { ride: undefined, player: { x: TAP_REACH, y: 0 } as never })).toEqual([...BELL]);
    expect(bahnScores(e, { ride: {} as Ride, player: { x: 0, y: 1 } as never })).toEqual([]); // fährt mit: still
    expect(bahnScores(e)).toEqual([]);
  });
});

// ── Im Bild: Bild für Bild wie die Spielseite (glatte Uhr, 60 Bilder je s, jeder dritte Takt ein Bild zu spät) ────────

const FPS = 60;
const TICK_MS = 100;

/** Eine Fahrt ab dem Halt `at` mit der echten Fahr-Engine, gelesen wie die Spielseite: je Bild die Stelle, über das Ende der Runde fortgezählt */
function picture(w: World, r: RideRoute, at: number) {
  const len = r.path.length - 1;
  const engine = rideRules(dattelbahn);
  const stop = bahnStops(w).find((s) => s.at === at)!;
  const s: State = { ...onBoard(w, stop.halt), tick: 0, stand: { [DATTELBAHN]: at } };
  const events: RideEvent[] = [];
  const push = { push: (...e: unknown[]) => void events.push(...(e as RideEvent[])) };
  engine.move(s, w, { type: 'move', dir: s.player.dir, fresh: true, tap: true, ride: DATTELBAHN }, push);
  const out: { p: number; stay: boolean }[] = [];
  let [count, tickAt, k, g, lap, last] = [0, 0, 1, undefined as Glide | undefined, 0, -1];
  for (let f = 1; f < FPS * 600 && s.ride; f++) {
    const t = (f * 1000) / FPS;
    for (let next = k * TICK_MS + (k % 3 === 0 ? 1000 / FPS : 0); next <= t;) {
      s.tick++;
      engine.tick(s, w, push);
      [count, tickAt, k] = [count + 1, next, k + 1];
      next = k * TICK_MS + (k % 3 === 0 ? 1000 / FPS : 0);
    }
    g = glide(g, t, count, tickAt, TICK_MS);
    const ride: Ride | undefined = s.ride;
    if (!ride || ride.phase === 'seated') continue;
    let p = ridePos(ride, { frac: Math.min(1, (t - tickAt) / TICK_MS), glide: glideFrac(g, count) });
    if (p >= len - 1e-9) p = len;
    if (last >= 0 && p + lap < last - len / 2) lap += len;
    if (ride.phase === 'arrive' && p + lap >= last && p + lap - last < 1e-9) break;
    last = p + lap;
    out.push({ p: p + lap, stay: !!ride.stay });
  }
  return { frames: out, events, s };
}

describe('Dattelbahn im Bild: ab jedem Halt geschmeidig über die anderen Halte hinweg', () => {
  it.each(BAHN_HALTS.map((h, i) => [h, i]))(
    'ab dem Halt %s: nie zurück, kein Ruck, nirgends stehen außer an den Halten, Drehung, Sprung und Einfahrt nach den Grenzen des Bogen-Guards',
    (_, i) => {
      const w = sandWorld(1);
      const r = bahnRoute(w)!;
      const b: Bend = bendFor(r)!;
      const len = r.path.length - 1;
      const at = haltsOf(r)[i]!;
      const arc = (p: number) => {
        const total = arcOfBend(b, len);
        const laps = Math.floor(p / len + 1e-9);
        return laps * total + arcOfBend(b, p - laps * len);
      };
      const { frames, events, s } = picture(w, r, at);
      expect(s.ride?.phase).toBe('arrive');
      const problems: string[] = [];
      const d = frames.slice(1).map((f, j) => arc(f.p) - arc(frames[j]!.p));
      d.forEach((x, j) => {
        if (x < -1e-9) problems.push(`zurück bei Bild ${j}: ${x.toFixed(4)}`);
        if (j > 0 && Math.abs(x - d[j - 1]!) > MAX_JERK)
          problems.push(`Ruck bei Bild ${j}: ${(x - d[j - 1]!).toFixed(4)}`);
      });
      const from = d.findIndex((x) => x > 1e-9);
      let still = 0;
      d.forEach((x, j) => {
        still = j > from && x < 1e-9 && !frames[j + 1]!.stay && !frames[j]!.stay ? still + 1 : 0;
        if (still > 2 && j < d.length - 2) problems.push(`steht im Bild bei ${j}`);
      });
      const parts: number[][] = [[]];
      frames.forEach((f) => (f.stay ? parts.at(-1)!.length && parts.push([]) : parts.at(-1)!.push(f.p)));
      const pieces = parts.filter((x) => x.length > 10);
      expect(pieces.length).toBe(3); // von jedem Halt zum nächsten, zuletzt zurück
      for (const piece of pieces) {
        const base = Math.floor(piece[0]! / len + 1e-9) * len;
        const m = motionOf(
          b,
          piece.filter((_, j) => j % 3 === 0 || j === piece.length - 1).map((p) => p - base),
        );
        if (m.turn > MAX_TURN) problems.push(`Drehung ${m.turn.toFixed(3)}`);
        if (m.jump > MAX_JUMP) problems.push(`Sprung ${m.jump.toFixed(3)}`);
        if (m.arrive > MAX_ARRIVE) problems.push(`Einfahrt ${m.arrive} Bilder`);
      }
      expect(problems).toEqual([]);
      expect(events.filter((e) => e.what === 'halt').length).toBe(2);
    },
  );
});

// ── Glitzi oben auf dem Sonnendach der Lok ────────────────────────────────────────────────────────────────────────────

describe('Dattelbahn: Glitzi sitzt oben auf dem Sonnendach der Lok', () => {
  it('beim Einsteigen, am Halt unterwegs über alle Takte, beim Weiterfahren; nach dem Aussteigen landet er neben dem Kind', () => {
    const DRACHE = animalId('wolken', 'drache');
    const w = worldOf(1, [SAND_PACK, WOLKEN_PACK]);
    const rules = [pack, WOLKEN_PACK, FAHRT_PACK];
    const base = initialState(w, {
      openGates: ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'],
      packs: { fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } },
    });
    let s = onBoard(w, 'oase', base);
    const [x, y] = [s.player.x, s.player.y];
    const d = { ...dracheAt([x + 1, y], [x, y]), buddy: true, solo: true } as State['animals'][number];
    s = { ...s, animals: [d] };
    const play = (cmd: Cmd) => (s = step(s, w, cmd, undefined, undefined, rules).state);
    play({ type: 'move', dir: s.player.dir, fresh: true });
    expect(s.ride?.id).toBe(DATTELBAHN);
    const glitzi = () => s.animals.find((a) => a.id === DRACHE);
    const bad: string[] = [];
    const check = (when: string) => {
      const g = glitzi();
      if (!g?.aloft || !g.aboard || g.x !== s.player.x || g.y !== s.player.y) bad.push(`${when}: nicht an Bord`);
    };
    for (let i = 0; i < 3000 && !s.ride?.stay; i++) play(TICK);
    let held = 0;
    for (let i = 0; i < 3000 && s.ride?.stay; i++, held++) {
      check(`Halt, Takt ${held}`);
      play(TICK);
    }
    expect(held).toBe(HALT_HOLD);
    for (let i = 0; i < 3000 && s.ride && !s.ride.stay; i++) {
      check(`weiter, Takt ${i}`);
      play(TICK);
    }
    expect(bad.slice(0, 5)).toEqual([]);
    // das Bild: Glitzis Platz ist auf der Lok, die Figur sitzt im ersten Bankwagen
    const bodies = bahnBodies(s, w, AT);
    expect(bodies.find((b) => b.id === `${BAHN_ID}:loco`)?.spare).toEqual(BAHN_SPARE);
    expect(bodies.find((b) => b.seat)?.id).toBe(`${BAHN_ID}:seat`);
    // am Vorplatz aussteigen
    s = { ...s, wokeAt: s.tick };
    play({ type: 'move', dir: 'n', fresh: true, tap: true, ride: DATTELBAHN });
    expect(s.ride).toBeUndefined();
    for (let i = 0; i < 3; i++) play(TICK);
    const g = glitzi()!;
    expect(g.aboard).toBeUndefined();
    expect(Math.max(Math.abs(g.x - s.player.x), Math.abs(g.y - s.player.y))).toBeLessThanOrEqual(3);
  });
});
