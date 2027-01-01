// Die Schneckenbahn des Pilzwalds (#352 F5) mit der echten Fahr-Engine: an jedem Halt einsteigen (am Pilzbett steht
// sie, an den anderen kommt sie leer herbei, die Glocke nur, weil das Kind dort wartet), an jedem anderen Halt 3 s
// stehen und am Halt des Einsteigens wieder ankommen, aussteigen neben dem Sitz zum Ziel des Halts hin; unterwegs mit
// einem Antippen am nächsten Halt aussteigen und dort wieder einsteigen; Tempo des Zugs (Felder je s gegen die Höhlenbahn
// derselben Welt); Bild für Bild wie die Spielseite (glatte Uhr, 60 Bilder je s, jeder dritte Takt ein Bild zu spät) ab
// jedem Halt geschmeidig über die anderen Halte hinweg, nach den Grenzen des Bogen-Guards (test-bogen.ts), dazu die
// Körper im Bild ohne Sprung; Glitzi sitzt oben auf Schnirkels Haus, auch am Halt unterwegs. Im Kern, weil es die Pakete
// der Fahrzeuge und der Wolkenwelt braucht (wie mitwachsen-dattelbahn.test.ts); Lage, Bild und Töne prüft
// worlds/pilze/mitwachsen-schneckenbahn.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { animalId, type Point } from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import { PILZE } from '../../data/games/worlds/pilze/mitwachsen-pilze';
import { SCHNIRKEL_SPARE, WAGEN, schnirkelParts } from '../../data/games/worlds/pilze/mitwachsen-schnirkel-model';
import { dracheFly } from '../../data/games/worlds/wolken/mitwachsen-drache-model';
import { bendFor } from '../../lib/games/bend';
import { glide, glideFrac, type Glide } from '../../lib/games/glide-clock';
import { RIDES } from '../../data/games/mitwachsen-rides';
import type { Ride, RideEvent } from './mitwachsen-pack-types';
import { TAP_REACH, haltsOf } from './mitwachsen-ride-kit';
import { ridden } from './mitwachsen-ride-save';
import type { RideAt } from './mitwachsen-ride-view';
import type { RideRoute } from './mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  FAHRT_PACK,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  PILZE_PACK,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  emptyTicks,
  forgetWorlds,
  worldOf,
} from './test-worlds';
import { trainRoute } from './worlds/bahn/mitwachsen-train';
import { bahnRoute } from './worlds/sand/mitwachsen-dattelbahn';
import { haltLoopPicture, haltLoopProblems } from './test-bogen';
import { rideRules } from './worlds/fahrt/mitwachsen-ride';
import { HALT_HOLD } from './worlds/fahrt/mitwachsen-ride-halts';
import { dracheAt } from './worlds/wolken/mitwachsen-drache';
import {
  SCHNECKENBAHN,
  SCHNECKE_HALTS,
  schneckeExit,
  schneckeRoute,
  schneckeStops,
  schneckenbahn,
} from './worlds/pilze/mitwachsen-schneckenbahn';
import {
  BELL,
  SCHNECKE_ID,
  schneckeBodies,
  schneckeFx,
  schneckeScores,
} from './worlds/pilze/mitwachsen-schneckenbahn-look';
import { pack } from './worlds/pilze';

const LIVE = ['lava', 'wald', 'sand', 'wasser', 'pilze'] as const;
beforeAll(() => LIVE.forEach((g) => tryLive(g)));
afterAll(() => {
  LIVE.forEach((g) => tryLive(g, false));
  forgetWorlds();
});

const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze'];
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: readonly number[], b: readonly number[]) => Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!));
const OTHERS = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK];
const SAVED = { ...DUG, ...BUILT };
/** Die Welt eines Seeds mit allen Paketen wie im Spiel samt Pilzwald */
const pilzWorld = (seed: number) => worldOf(seed, [...OTHERS, PILZE_PACK], SAVED);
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

/** Richtung von `a` zum Nachbarfeld `b` (auch schräg: die waagrechte zuerst) */
const toward = (a: readonly number[], b: readonly number[]) =>
  b[0]! > a[0]! ? ('e' as const) : b[0]! < a[0]! ? ('w' as const) : b[1]! > a[1]! ? ('s' as const) : ('n' as const);

/** Wach mitten am Tag im Pilzwald, beim ersten Besuch, die Figur neben dem Sitz des Halts `h` (gerade davor), ohne Tiere */
function atHalt(w: World, h: (typeof SCHNECKE_HALTS)[number], s0 = initialState(w)): State {
  const stop = schneckeStops(w).find((s) => s.halt === h)!;
  const r = schneckeRoute(w)!;
  const next = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
    .map(([dx, dy]): Point => [stop.seat[0] + dx!, stop.seat[1] + dy!])
    .filter((p) => !r.on.has(key(p)));
  const exit = schneckeExit(w, stop.at);
  const from = exit.find((p) => next.some((q) => key(q) === key(p)))!;
  return {
    ...s0,
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    animals: [],
    openGates: OPEN,
    player: { x: from[0], y: from[1], dir: toward(from, stop.seat) },
  };
}

const own = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'ride' && e.id === SCHNECKENBAHN ? [e] : []));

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

describe('Schneckenbahn: fahren', () => {
  it.each(SCHNECKE_HALTS.map((h) => [h]))(
    'am Halt %s: Sie kommt leer herbei (Glocke nur, weil das Kind dort wartet), man steigt ein, sie hält an jedem anderen Halt 3 s und kommt hier wieder an; aussteigen neben dem Sitz zum Ziel hin',
    (h) => {
      const w = pilzWorld(1);
      const r = schneckeRoute(w)!;
      const stop = schneckeStops(w).find((s) => s.halt === h)!;
      let cur: Run = { s: atHalt(w, h), events: [] };
      cur = until(cur, w, (s) => !s.empty && (s.stand?.[SCHNECKENBAHN] ?? 0) === stop.at);
      expect(cur.s.stand?.[SCHNECKENBAHN] ?? 0).toBe(stop.at);
      const halts = own(cur.events).filter((e) => e.what === 'halt');
      expect(halts.length).toBe(h === 'pilzbett' ? 0 : 1);
      for (const e of halts) {
        expect(key([e.x, e.y])).toBe(key(stop.seat));
        expect(schneckeFx(e, cur.s)?.score).toEqual(BELL); // das Kind wartet dort: die Glocke
      }
      cur = run(cur.s, w, [{ type: 'move', dir: cur.s.player.dir, fresh: true }]);
      expect(cur.s.ride?.id).toBe(SCHNECKENBAHN);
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
      expect(what.filter((x) => x === 'halt').length).toBe(3);
      // ausgestiegen gleich neben diesem Halt, zum Ziel hin; sie bleibt dort stehen; die erste Fahrt ist gemerkt
      expect(key([s.player.x, s.player.y])).toBe(key(schneckeExit(w, stop.at)[0]!));
      expect(cheb([s.player.x, s.player.y], stop.seat)).toBe(1);
      expect(r.on.has(key([s.player.x, s.player.y]))).toBe(false);
      expect(s.stand?.[SCHNECKENBAHN] ?? 0).toBe(stop.at);
      expect(ridden(s.packs, SCHNECKENBAHN)).toBe(true);
    },
  );

  it('raus ist immer ein Antippen: unterwegs steigt das Kind am nächsten Halt aus, am Halt sofort; sie bleibt dort stehen, von dort wieder einsteigen', () => {
    const w = pilzWorld(1);
    const weltenpilz = schneckeStops(w)[1]!;
    const start = atHalt(w, 'pilzbett');
    let cur: Run = run(start, w, [{ type: 'move', dir: start.player.dir, fresh: true }]);
    expect(cur.s.ride?.id).toBe(SCHNECKENBAHN);
    // unterwegs, gleich nach dem Anfahren: ein Antippen
    cur = until(cur, w, (s) => (s.ride?.pos ?? 0) > 3);
    cur = run(cur.s, w, [{ type: 'move', dir: 'n', fresh: true, tap: true, ride: SCHNECKENBAHN }]);
    cur = until(cur, w, (s) => !s.ride, 600);
    expect(cur.s.ride).toBeUndefined();
    expect(key([cur.s.player.x, cur.s.player.y])).toBe(key(schneckeExit(w, weltenpilz.at)[0]!)); // am Weltenpilz
    expect(cur.s.stand?.[SCHNECKENBAHN]).toBe(weltenpilz.at);
    // wieder einsteigen: vom Halteplatz aus hinein
    const dir = toward([cur.s.player.x, cur.s.player.y], weltenpilz.seat);
    const back = until(
      run({ ...cur.s, wokeAt: cur.s.tick - 100 }, w, [{ type: 'move', dir, fresh: true }]),
      w,
      (s) => !s.ride,
    );
    expect(own(back.events).map((e) => e.what)).toContain('board');
    expect(back.s.stand?.[SCHNECKENBAHN]).toBe(weltenpilz.at);
  });

  it('leer an einem anderen Halt (nach dem Aussteigen unterwegs) läutet sie nicht: Das Kind wartet dort nicht', () => {
    const e: RideEvent = { type: 'ride', what: 'halt', id: SCHNECKENBAHN, x: 0, y: 0 };
    expect(schneckeScores(e, { ride: undefined, player: { x: 20, y: 0 } as never })).toEqual([]);
    expect(schneckeScores(e, { ride: undefined, player: { x: TAP_REACH, y: 0 } as never })).toEqual([...BELL]);
    expect(schneckeScores(e, { ride: {} as Ride, player: { x: 0, y: 1 } as never })).toEqual([]);
  });
});

// ── Im Bild: Bild für Bild wie die Spielseite (glatte Uhr, 60 Bilder je s, jeder dritte Takt ein Bild zu spät) ────────

describe('Schneckenbahn im Bild: ab jedem Halt geschmeidig über die anderen Halte hinweg', () => {
  it.each(SCHNECKE_HALTS.map((h, i) => [h, i]))(
    'ab dem Halt %s: nie zurück, kein Ruck, nirgends stehen außer an den Halten, Drehung, Sprung und Einfahrt nach den Grenzen des Bogen-Guards',
    (_, i) => {
      const w = pilzWorld(1);
      const r = schneckeRoute(w)!;
      const at = haltsOf(r)[i]!;
      const stop = schneckeStops(w).find((s) => s.at === at)!;
      const start: State = { ...atHalt(w, stop.halt), tick: 0, stand: { [SCHNECKENBAHN]: at } };
      const { frames, events, s } = haltLoopPicture(rideRules(schneckenbahn), SCHNECKENBAHN, start, w, r);
      expect(s.ride?.phase).toBe('arrive');
      const { problems, pieces } = haltLoopProblems(r, frames);
      expect(pieces).toBe(4); // von jedem Halt zum nächsten, zuletzt zurück
      expect(problems).toEqual([]);
      expect(events.filter((e) => e.what === 'halt').length).toBe(3);
    },
  );

  it('die Körper im Bild (Schnirkel und das zweite Blatt) springen nie: Abstand von Bild zu Bild höchstens das Doppelte des mittleren, Höhe ohne Sprung, beide immer gleich weit auseinander', () => {
    const w = pilzWorld(1);
    const r = schneckeRoute(w)!;
    const engine = rideRules(schneckenbahn);
    const s: State = { ...atHalt(w, 'pilzbett'), tick: 0 };
    engine.move(
      s,
      w,
      { type: 'move', dir: s.player.dir, fresh: true, tap: true, ride: SCHNECKENBAHN },
      { push: () => {} },
    );
    const FPS = 60;
    const TICK_MS = 100;
    let [count, tickAt, k, g] = [0, 0, 1, undefined as Glide | undefined];
    const spots: { x: number; y: number; z: number; wx: number; wy: number }[] = [];
    for (let f = 1; f < FPS * 120 && s.ride && s.ride.phase !== 'arrive'; f++) {
      const t = (f * 1000) / FPS;
      for (let next = k * TICK_MS + (k % 3 === 0 ? 1000 / FPS : 0); next <= t;) {
        s.tick++;
        engine.tick(s, w, { push: () => {} });
        [count, tickAt, k] = [count + 1, next, k + 1];
        next = k * TICK_MS + (k % 3 === 0 ? 1000 / FPS : 0);
      }
      g = glide(g, t, count, tickAt, TICK_MS);
      if (!s.ride) break;
      const at: RideAt = {
        now: t,
        frac: Math.min(1, (t - tickAt) / TICK_MS),
        glide: glideFrac(g, count),
        reduced: false,
        lit: false,
      };
      const bodies = schneckeBodies(s, w, at);
      const snail = bodies.find((b) => b.id === SCHNECKE_ID)!;
      const wagen = bodies.find((b) => b.id === `${SCHNECKE_ID}:wagen`)!;
      spots.push({ x: snail.x, y: snail.y, z: snail.z, wx: wagen.x, wy: wagen.y });
    }
    expect(spots.length).toBeGreaterThan(FPS * 20); // eine Runde dauert über 20 s
    const steps = spots.slice(1).map((p, i) => Math.hypot(p.x - spots[i]!.x, p.y - spots[i]!.y));
    const moving = steps.filter((d) => d > 1e-6);
    const mean = moving.reduce((a, b) => a + b, 0) / moving.length;
    expect(Math.max(...steps)).toBeLessThanOrEqual(Math.max(2 * mean, 0.2));
    const dz = spots.slice(1).map((p, i) => Math.abs(p.z - spots[i]!.z));
    expect(Math.max(...dz)).toBeLessThan(0.05);
    const gaps = spots.map((p) => Math.hypot(p.x - p.wx, p.y - p.wy));
    expect(Math.min(...gaps)).toBeGreaterThan(1.2);
    expect(Math.max(...gaps)).toBeLessThan(2.1);
    void r;
  });
});

// ── Tempo wie der Zug ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Felder je s längs des Bogens, leer gefahren (samt sanftem Halten und Langsamer in engen Bögen; wie #352 F1) */
function speedOf(id: string, r: RideRoute | undefined): number {
  const len = bendFor(r!)?.arcs.at(-1) ?? r!.path.length - 1;
  return (
    len /
    (emptyTicks(
      RIDES.find((x) => x.id === id)!,
      r!,
    ) /
      10)
  );
}

describe('Schneckenbahn: Tempo des Zugs', () => {
  it.each([1, 2, 7])(
    'Seed %i: einmal herum so schnell wie die Höhlenbahn derselben Welt, nie schneller als die Dattelbahn',
    (seed) => {
      const w = pilzWorld(seed);
      const zug = speedOf('hoehle', trainRoute(w, { packs: { ...BUILT }, openGates: ['hoehle', 'eis'] }));
      const schnecke = speedOf(SCHNECKENBAHN, schneckeRoute(w));
      // gemessen 6,24 Felder je s (der Zug 5,5 bis 6,4; mit Bögen von 4 Feldern überall waren es 4,5)
      expect(schnecke).toBeGreaterThanOrEqual(0.95 * zug);
      expect(schnecke).toBeLessThanOrEqual(8);
      // nie schneller als die Dattelbahn (gleiches `pace`, weitere Bögen von 5 Feldern)
      expect(schnecke).toBeLessThanOrEqual(speedOf('dattelbahn', bahnRoute(w)));
    },
  );
});

// ── Glitzi oben auf Schnirkels Haus ───────────────────────────────────────────────────────────────────────────────────

describe('Schneckenbahn: Glitzi sitzt oben auf Schnirkels Haus', () => {
  it('beim Einsteigen, am Halt unterwegs über alle Takte, beim Weiterfahren; nach dem Aussteigen landet er neben dem Kind', () => {
    const DRACHE = animalId('wolken', 'drache');
    const w = pilzWorld(1);
    const rules = [pack, WOLKEN_PACK, FAHRT_PACK];
    const base = initialState(w, {
      openGates: OPEN,
      packs: { fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } },
    });
    let s = atHalt(w, 'pilzbett', base);
    const [x, y] = [s.player.x, s.player.y];
    const d = { ...dracheAt([x + 1, y], [x, y]), buddy: true, solo: true } as State['animals'][number];
    s = { ...s, animals: [d] };
    const play = (cmd: Cmd) => (s = step(s, w, cmd, undefined, undefined, rules).state);
    play({ type: 'move', dir: s.player.dir, fresh: true });
    expect(s.ride?.id).toBe(SCHNECKENBAHN);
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
    const bodies = schneckeBodies(s, w, AT);
    expect(bodies.find((b) => b.id === SCHNECKE_ID)?.spare).toEqual(SCHNIRKEL_SPARE);
    expect(bodies.find((b) => b.seat)?.id).toBe(SCHNECKE_ID);
    s = { ...s, wokeAt: s.tick };
    play({ type: 'move', dir: 'n', fresh: true, tap: true, ride: SCHNECKENBAHN });
    for (let i = 0; i < 400 && s.ride; i++) play(TICK);
    expect(s.ride).toBeUndefined();
    for (let i = 0; i < 3; i++) play(TICK);
    const g = glitzi()!;
    expect(g.aboard).toBeUndefined();
    expect(Math.max(Math.abs(g.x - s.player.x), Math.abs(g.y - s.player.y))).toBeLessThanOrEqual(3);
  });
});

// Riesenpilze dürfen neben der Moosbahn stehen (`PILZE.riesen.bahn`, #352 F5 Review): Hier, weil Glitzi aus der
// Wolkenwelt kommt (ein Paket importiert kein anderes)
describe('Schneckenbahn: unter den Hüten der Riesenpilze', () => {
  it('ein Hut über der Bahn ragt höher als Schnirkel mit Kind und Glitzi oben auf dem Haus; der Stiel bleibt neben dem Blattwägelchen', () => {
    const top = (parts: readonly (readonly unknown[])[]) => Math.max(...parts.map((q) => Number(q[2]) + Number(q[5])));
    const ride = top(schnirkelParts({ wave: 0, lit: false, rider: true, gold: false }));
    const glitzi = SCHNIRKEL_SPARE.z + SCHNIRKEL_SPARE.scale * top(dracheFly(0));
    const low = Math.min(...PILZE.riesen.sizes.map((x) => x.base));
    expect(Math.max(ride, glitzi, top(WAGEN))).toBeLessThan(low - 0.1);
    // Stiel (halb) und Blattwägelchen (halb, samt Rädern) haben neben der Mittellinie Platz
    const half = (parts: readonly (readonly unknown[])[]) =>
      Math.max(...parts.map((q) => Math.max(Math.abs(Number(q[1])), Math.abs(Number(q[1]) + Number(q[4])))));
    const stalk = Math.max(...PILZE.riesen.sizes.map((x) => x.stalk / 2));
    expect(stalk + half(WAGEN)).toBeLessThan(PILZE.riesen.bahn - 0.1);
  });
});
