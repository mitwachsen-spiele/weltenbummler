// Das Glasbodenboot der Wasserwelt (#235 W8) mit der echten Fahr-Engine: an jedem Halt einsteigen (am langen Steg steht
// es, an den anderen kommt es leer herbei, die Glocke nur, weil das Kind dort wartet), an jedem anderen Halt 3 s stehen
// und am Halt des Einsteigens wieder ankommen, aussteigen nur auf die Planken des Stegs, nie ins Wasser (auch per
// Antippen unterwegs); vom Boot aus den Delfin treffen; Bild für Bild wie die Spielseite (glatte Uhr, 60 Bilder je s,
// jeder dritte Takt ein Bild zu spät) ab jedem Halt geschmeidig über die anderen Halte hinweg, nach den Grenzen des
// Bogen-Guards (test-bogen.ts); Glitzi sitzt oben auf dem Sonnendach, auch am Halt unterwegs. Im Kern, weil es die
// Pakete der Fahrzeuge und der Wolkenwelt braucht (wie mitwachsen-dattelbahn.test.ts); Lage, Bild und Töne prüft
// worlds/wasser/mitwachsen-wasser-boot.test.ts. Bis W12 nur mit Schalter.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { animalId, type Point } from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import { WASSER } from '../../data/games/worlds/wasser/mitwachsen-wasser';
import { BOOT_SPARE } from '../../data/games/worlds/wasser/mitwachsen-glasboot-model';
import { arcOfBend, bendFor, motionOf, type Bend } from '../../lib/games/bend';
import { glide, glideFrac, ridePos, type Glide } from '../../lib/games/glide-clock';
import type { Ride, RideEvent } from './mitwachsen-pack-types';
import { haltsOf } from './mitwachsen-ride-kit';
import { ridden } from './mitwachsen-ride-save';
import type { RideAt } from './mitwachsen-ride-view';
import type { RideRoute } from './mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { standHeight, type World } from './mitwachsen-world';
import { FAHRT_PACK, WASSER_PACK, WOLKEN_PACK, worldOf } from './test-worlds';
import { MAX_ARRIVE, MAX_JERK, MAX_JUMP, MAX_TURN } from './test-bogen';
import { rideRules } from './worlds/fahrt/mitwachsen-ride';
import { HALT_HOLD } from './worlds/fahrt/mitwachsen-ride-halts';
import { dracheAt } from './worlds/wolken/mitwachsen-drache';
import { BOOT_HALTS, GLASBOOT, bootRoute, bootStops, glasboot } from './worlds/wasser/mitwachsen-wasser-boot';
import { BELL, BOOT_ID, bootBodies, bootFx } from './worlds/wasser/mitwachsen-wasser-boot-look';
import { forgetGreet, swimmersIn, swimmerKey } from './worlds/wasser/mitwachsen-wasser-schwimmer';
import { pack } from './worlds/wasser';

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));

const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
/** Länge der Runde (Felder) */
const cellsOf = (r: RideRoute) => r.path.length - 1;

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

/** Richtung von `a` zum Nachbarfeld `b` */
const toward = (a: readonly number[], b: readonly number[]) =>
  b[0]! > a[0]! ? ('e' as const) : b[0]! < a[0]! ? ('w' as const) : b[1]! > a[1]! ? ('s' as const) : ('n' as const);

/** Wach mitten am Tag in der Wasserwelt, beim ersten Besuch, die Figur auf der Planke am Ende des Stegs von Halt `h` */
function onSteg(w: World, h: (typeof BOOT_HALTS)[number], s0 = initialState(w)): State {
  const stop = bootStops(w).find((s) => s.halt === h)!;
  const plank = stop.planks[0]!;
  return {
    ...s0,
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    animals: [],
    player: { x: plank[0], y: plank[1], dir: toward(plank, stop.seat) },
  };
}

const own = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'ride' && e.id === GLASBOOT ? [e] : []));

// ── Fahren mit der echten Fahr-Engine ─────────────────────────────────────────────────────────────────────────────────

describe('Glasbodenboot: fahren', () => {
  it.each(BOOT_HALTS.map((h) => [h]))(
    'am Halt %s: Es kommt leer herbei (Glocke nur, weil das Kind dort wartet), man steigt vom Steg ein, es hält an jedem anderen Halt 3 s, kommt hier wieder an, man steigt auf die Planken aus',
    (h) => {
      const w = wasserWorld(1);
      const r = bootRoute(w)!;
      const stop = bootStops(w).find((s) => s.halt === h)!;
      let cur: Run = { s: onSteg(w, h), events: [] };
      cur = until(cur, w, (s) => !s.empty && (s.stand?.[GLASBOOT] ?? 0) === stop.at);
      expect(cur.s.stand?.[GLASBOOT] ?? 0).toBe(stop.at);
      const halts = own(cur.events).filter((e) => e.what === 'halt');
      expect(halts.length).toBe(h === 'lang' ? 0 : 1);
      for (const e of halts) {
        expect(key([e.x, e.y])).toBe(key(stop.seat));
        expect(bootFx(e, cur.s)?.score).toEqual(BELL);
      }
      // vom Ende des Stegs in das Boot treten
      cur = run(cur.s, w, [{ type: 'move', dir: cur.s.player.dir, fresh: true }]);
      expect(cur.s.ride?.id).toBe(GLASBOOT);
      const holds = new Map<number, number>();
      const events = [...cur.events];
      let s = cur.s;
      const water: string[] = [];
      for (let i = 0; i < 4000 && s.ride; i++) {
        if (s.ride.stay) holds.set(s.ride.stay.at, (holds.get(s.ride.stay.at) ?? 0) + 1);
        const nx = run(s, w, [TICK]);
        s = nx.s;
        events.push(...nx.events);
        if (!s.ride && standHeight(w, [], s.player.x, s.player.y) === null) water.push(key([s.player.x, s.player.y]));
      }
      expect(s.ride).toBeUndefined();
      expect(water).toEqual([]);
      const others = haltsOf(r).filter((q) => q !== stop.at);
      expect([...holds.keys()].sort((a, b) => a - b)).toEqual(others.map((q) => q || cellsOf(r)).sort((a, b) => a - b));
      expect([...holds.values()].every((n) => n === HALT_HOLD)).toBe(true);
      const what = own(events).map((e) => e.what);
      for (const x of ['board', 'go', 'halt', 'onward', 'arrive', 'alight'] as const) expect(what).toContain(x);
      expect(what.filter((x) => x === 'halt').length).toBe(2);
      // unterwegs am Halt keine Glocke (das Kind sitzt im Boot)
      for (const e of own(events).filter((e) => e.what === 'halt')) expect(bootFx(e, s)?.score).toEqual([]);
      // ausgestiegen auf die Planke am Ende des Stegs, das Boot bleibt dort, die erste Fahrt ist gemerkt
      expect(key([s.player.x, s.player.y])).toBe(key(stop.planks[0]!));
      expect(w.cell(s.player.x, s.player.y).deco).toBe('steg');
      expect(s.stand?.[GLASBOOT] ?? 0).toBe(stop.at);
      expect(ridden(s.packs, GLASBOOT)).toBe(true);
    },
  );

  it('am Halt unterwegs: Antippen steigt dort auf die Planken aus, das Boot bleibt dort; wieder einsteigen, es fährt bis hierher zurück', () => {
    const w = wasserWorld(1);
    const insel = bootStops(w)[1]!;
    const start = onSteg(w, 'lang');
    let cur: Run = run(start, w, [{ type: 'move', dir: start.player.dir, fresh: true }]);
    expect(cur.s.ride?.id).toBe(GLASBOOT);
    cur = until(cur, w, (s) => !!s.ride?.stay);
    expect(cur.s.ride?.stay?.at).toBe(insel.at);
    cur = run(cur.s, w, [{ type: 'move', dir: 'n', fresh: true, tap: true, ride: GLASBOOT }]);
    cur = until(cur, w, (s) => !s.ride, 30);
    expect(cur.s.ride).toBeUndefined();
    expect(key([cur.s.player.x, cur.s.player.y])).toBe(key(insel.planks[0]!));
    expect(cur.s.stand?.[GLASBOOT]).toBe(insel.at);
    const dir = toward([cur.s.player.x, cur.s.player.y], insel.seat);
    const back = until(
      run({ ...cur.s, wokeAt: cur.s.tick - 100 }, w, [{ type: 'move', dir, fresh: true }]),
      w,
      (s) => !s.ride,
    );
    expect(own(back.events).map((e) => e.what)).toContain('board');
    expect(back.s.stand?.[GLASBOOT]).toBe(insel.at);
  });

  it.each([1, 16])(
    'Seed %i: Antippen unterwegs, an vielen Stellen der Runde: Die Figur landet nie im Wasser',
    (seed) => {
      const w = wasserWorld(seed);
      const r = bootRoute(w)!;
      const start = onSteg(w, 'lang');
      const bad: string[] = [];
      for (const after of [12, 25, 40, 55, 70, 85]) {
        let cur: Run = run(start, w, [{ type: 'move', dir: start.player.dir, fresh: true }]);
        for (let i = 0; i < after && cur.s.ride; i++) cur = run(cur.s, w, [TICK]);
        if (!cur.s.ride || cur.s.ride.stay) continue;
        cur = run(cur.s, w, [{ type: 'move', dir: 'n', fresh: true, tap: true, ride: GLASBOOT }]);
        cur = until(cur, w, (s) => !s.ride, 600);
        const p: Point = [cur.s.player.x, cur.s.player.y];
        if (cur.s.ride || standHeight(w, [], ...p) === null || r.on.has(key(p))) bad.push(`${after}: ${key(p)}`);
      }
      expect(bad).toEqual([]);
    },
  );

  it('vom Boot aus trifft das Kind den Delfin vor dem langen Steg, ohne an Land zu gehen', () => {
    forgetGreet();
    const w = wasserWorld(1);
    const start = onSteg(w, 'lang');
    const delfin = swimmerKey('delfin');
    // der Steg ist nicht in seiner Treffweite (sonst träfe es ihn schon zu Fuß)
    const near = swimmersIn(w).filter(
      (sw) => sw.species === 'delfin' && Math.hypot(sw.x - start.player.x, sw.y - start.player.y) <= WASSER.swimReach,
    );
    expect(near).toEqual([]);
    let cur = run(start, w, [{ type: 'move', dir: start.player.dir, fresh: true }]);
    cur = until(cur, w, (s) => !s.ride || s.met.includes(delfin));
    expect(cur.s.ride?.id).toBe(GLASBOOT);
    expect(cur.s.met).toContain(delfin);
    expect(cur.events.some((e) => e.type === 'wesen' && e.who === delfin)).toBe(true);
  });
});

// ── Im Bild: Bild für Bild wie die Spielseite (glatte Uhr, 60 Bilder je s, jeder dritte Takt ein Bild zu spät) ────────

const FPS = 60;
const TICK_MS = 100;

/** Eine Fahrt ab dem Halt `at` mit der echten Fahr-Engine, gelesen wie die Spielseite */
function picture(w: World, r: RideRoute, at: number) {
  const len = r.path.length - 1;
  const engine = rideRules(glasboot);
  const stop = bootStops(w).find((s) => s.at === at)!;
  const s: State = { ...onSteg(w, stop.halt), tick: 0, stand: { [GLASBOOT]: at } };
  const events: RideEvent[] = [];
  const push = { push: (...e: unknown[]) => void events.push(...(e as RideEvent[])) };
  engine.move(s, w, { type: 'move', dir: s.player.dir, fresh: true, tap: true, ride: GLASBOOT }, push);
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

describe('Glasbodenboot im Bild: ab jedem Halt geschmeidig über die anderen Halte hinweg', () => {
  it.each(BOOT_HALTS.map((h, i) => [h, i]))(
    'ab dem Halt %s: nie zurück, kein Ruck, nirgends stehen außer an den Halten, Drehung, Sprung und Einfahrt nach den Grenzen des Bogen-Guards',
    (_, i) => {
      const w = wasserWorld(1);
      const r = bootRoute(w)!;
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
      expect(pieces.length).toBe(3);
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

// ── Glitzi oben auf dem Sonnendach ─────────────────────────────────────────────────────────────────────────────────────

describe('Glasbodenboot: Glitzi sitzt oben auf dem Sonnendach', () => {
  it('beim Einsteigen, am Halt unterwegs über alle Takte, beim Weiterfahren; nach dem Aussteigen landet er neben dem Kind', () => {
    const DRACHE = animalId('wolken', 'drache');
    const w = worldOf(1, [WASSER_PACK, WOLKEN_PACK]);
    const rules = [pack, WOLKEN_PACK, FAHRT_PACK];
    const base = initialState(w, {
      openGates: ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'],
      packs: { fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } },
    });
    let s = onSteg(w, 'lang', base);
    const [x, y] = [s.player.x, s.player.y];
    const d = { ...dracheAt([x, y + 1], [x, y]), buddy: true, solo: true } as State['animals'][number];
    s = { ...s, animals: [d] };
    const play = (cmd: Cmd) => (s = step(s, w, cmd, undefined, undefined, rules).state);
    play({ type: 'move', dir: s.player.dir, fresh: true });
    expect(s.ride?.id).toBe(GLASBOOT);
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
    const bodies = bootBodies(s, w, AT);
    expect(bodies.find((b) => b.id === BOOT_ID)?.spare).toEqual(BOOT_SPARE);
    expect(bodies.find((b) => b.seat)?.id).toBe(BOOT_ID);
    // am Buchtsteg aussteigen
    s = { ...s, wokeAt: s.tick };
    play({ type: 'move', dir: 'n', fresh: true, tap: true, ride: GLASBOOT });
    expect(s.ride).toBeUndefined();
    for (let i = 0; i < 3; i++) play(TICK);
    const g = glitzi()!;
    expect(g.aboard).toBeUndefined();
    expect(Math.max(Math.abs(g.x - s.player.x), Math.abs(g.y - s.player.y))).toBeLessThanOrEqual(3);
  });
});
