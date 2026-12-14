// Aussteigen per Antippen (#168 Aufgabe C5, Wunsch des Sohnes) an jeder Rundfahrt, mit den Paketen wie im Spiel: die
// Eichelgondel der Wald-Welt, die Glitzerblase der Wolkenwelt, das Grubenbähnchen Funkel in der Grotte, die Schneeraupe
// der Eis-Welt und das Topfboot der Lava-Welt. Unterwegs antippen: Es hält sanft am nächsten freien Platz am Boden, die
// Figur steigt dort aus (begehbar, zu Fuß zurück zum Halt), Glitzi kommt mit, das Fahrzeug fährt leer seine Runde zu
// Ende und steht wieder an seinem Halt, wo man wie immer einsteigt; gespeichert wird nur die Position der Figur. Die
// Regeln der Engine selbst prüft worlds/fahrt/mitwachsen-ride-off.test.ts an einer Schleife aus dem Test. Im Kern, weil
// ein Welt-Paket kein anderes importiert (world-packs-stay-apart)
import { describe, expect, it } from 'vitest';
import { bendFor } from '../../lib/games/bend';
import type { Point } from '../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../data/games/mitwachsen-rides';
import { parked } from './mitwachsen-ride-kit';
import type { RideRoute } from './mitwachsen-rider';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { standHeight, type World } from './mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  DEEP,
  DUG,
  EIS_PACK,
  FAHRT_PACK,
  GRUBE_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  reachable,
  seedRange,
  seedsFor,
  worldOf,
} from './test-worlds';
import { CLEAR, kroneRoute, landable } from './worlds/wald/mitwachsen-gondel';
import { gondelBodies, lowAt } from './worlds/wald/mitwachsen-gondel-look';
import { blaseRoute } from './worlds/wolken/mitwachsen-blase';
import { blaseBodies } from './worlds/wolken/mitwachsen-blase-look';
import { funkelRoute } from './worlds/grube/mitwachsen-funkel';
import { funkelBodies } from './worlds/grube/mitwachsen-funkel-look';
import { catRoute } from './worlds/eis/mitwachsen-cat';
import { catBodies } from './worlds/eis/mitwachsen-cat-look';
import { topfRoute } from './worlds/lava/mitwachsen-topf';
import { topfBodies } from './worlds/lava/mitwachsen-topf-look';
import type { RideAt, RideBody } from './mitwachsen-ride-view';
import { ridePos } from '../../lib/games/glide-clock';

const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;

/** Eine Rundfahrt: ihre Welt, Pakete, Strecke, Stand und Bild */
type Loop = {
  id: RideId;
  realm: string;
  world: (seed: number) => World;
  rules: NonNullable<Parameters<typeof step>[5]>;
  packs: Record<string, unknown>;
  open: State['openGates'];
  route: (w: World, s: State) => RideRoute | undefined;
  bodies: (s: State, w: World, at: RideAt) => readonly RideBody[];
  /** Fliegt sie (Höhe nur im Bild)? Dann sinkt sie zum Aussteigen; schwimmt sie, bleibt sie auf dem See */
  sinks: boolean;
  seeds: readonly number[];
};

const few = (quick: readonly number[]) => (DEEP ? seedRange(1, 10) : quick);
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];

const LOOPS: readonly Loop[] = [
  {
    id: 'krone',
    realm: 'wald',
    world: (seed) => worldOf(seed, [WALD_PACK]),
    rules: [WALD_PACK, FAHRT_PACK],
    packs: {},
    open: [],
    route: (w) => kroneRoute(w),
    bodies: gondelBodies,
    sinks: true,
    seeds: seedsFor(seedRange(1, 20), [1, 42]),
  },
  {
    id: 'blase',
    realm: 'wolken',
    world: (seed) => worldOf(seed, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK], BUILT),
    rules: [WOLKEN_PACK, FAHRT_PACK],
    packs: { wolken: {}, fahrt: {} },
    open: OPEN,
    route: (w) => blaseRoute(w),
    bodies: blaseBodies,
    sinks: true,
    seeds: few([1, 7]),
  },
  {
    id: 'grube',
    realm: 'hoehle',
    world: (seed) => worldOf(seed, [HOEHLE_PACK, GRUBE_PACK], DUG),
    rules: [GRUBE_PACK, FAHRT_PACK],
    packs: { ...DUG },
    open: ['eis', 'hoehle'],
    route: (w, s) => funkelRoute(w, s),
    bodies: (s, w, at) => funkelBodies(s, w, at),
    sinks: false,
    seeds: few([1, 7]),
  },
  {
    id: 'raupe',
    realm: 'eis',
    world: (seed) => worldOf(seed, [EIS_PACK]),
    rules: [EIS_PACK, FAHRT_PACK],
    packs: { eis: { v: 1, snow: {} } },
    open: ['eis'],
    route: (w) => catRoute(w),
    bodies: catBodies,
    sinks: false,
    seeds: few([3, 7]),
  },
  {
    id: 'topf',
    realm: 'lava',
    world: (seed) => worldOf(seed, [EIS_PACK, LAVA_PACK]),
    rules: [LAVA_PACK, FAHRT_PACK],
    packs: {},
    open: OPEN,
    route: (w) => topfRoute(w),
    bodies: topfBodies,
    sinks: false,
    seeds: few([1, 7]),
  },
];

type Run = { s: State; events: GameEvent[] };
/** Wird der Ruck im Bild gemessen? Im Flug und auf dem gemeinsamen Bogen-Modul (#175), sonst längs der Strecke */
const onScreen = (r: RideRoute) => !!r.air || !!bendFor(r);
function run(c: Loop, s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const cmd of cmds) {
    const r = step(s, w, cmd, undefined, undefined, c.rules);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

const tap = (id: RideId): Cmd => ({ type: 'move', dir: 's', fresh: true, tap: true, ride: id });
const specOf = (id: RideId) => RIDES.find((r) => r.id === id)!;
const rideEvents = (c: Loop, events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'ride' && e.id === c.id ? [e.what] : []));

/** Wach in der Welt der Rundfahrt, auf dem ersten Warteplatz ihres Halts, ohne Tiere; eingestiegen per Antippen */
function boarded(c: Loop, w: World, s0?: State): Run & { r: RideRoute } {
  const base = s0 ?? initialState(w, { openGates: [...c.open], packs: { ...c.packs } });
  const r = c.route(w, base)!;
  const [x, y] = r.seats.home[0]!;
  const s: State = { ...base, sleeping: false, wokeAt: -100, tick: 5000, player: { x, y, dir: 's' }, animals: [] };
  const out = run(c, s, w, [tap(c.id)]);
  return { ...out, r };
}

/** Takte, bis `done` gilt (höchstens `max`); Ereignisse gesammelt */
function until(c: Loop, cur: Run, w: World, done: (s: State) => boolean, max = 3000): Run & { n: number } {
  const events = [...cur.events];
  let s = cur.s;
  let n = 0;
  for (; n < max && !done(s); n++) {
    const r = run(c, s, w, [TICK]);
    s = r.s;
    events.push(...r.events);
  }
  return { s, events, n };
}

describe('Aussteigen per Antippen: jede Rundfahrt', () => {
  for (const c of LOOPS) {
    it.each(c.seeds)(
      `${c.id}, Seed %i: unterwegs angetippt hält es sanft am nächsten freien Platz, die Figur steigt aus (begehbar, zurück zum Halt), es fährt leer seine Runde zu Ende und nimmt danach wieder mit`,
      (seed) => {
        const w = c.world(seed);
        const start = boarded(c, w);
        const r = start.r;
        const len = r.path.length - 1;
        expect(start.s.ride?.id).toBe(c.id);
        // ein Drittel der Runde fahren, dann antippen
        const mid = until(c, start, w, (s) => s.ride?.phase === 'go' && s.ride.pos >= len / 3);
        const pos = mid.s.ride!.pos;
        const tapped = run(c, mid.s, w, [tap(c.id)]);
        expect(rideEvents(c, tapped.events)).toEqual(['wave']); // gehört: Winken mit Bimmeln
        const off = tapped.s.ride?.off;
        expect(off, 'ein Platz zum Aussteigen in dieser Runde').toBeDefined();
        expect(off!.at).toBeGreaterThanOrEqual(pos + off!.d - 1e-6); // sanft gebremst, nicht schlagartig
        expect(off!.at).toBeLessThan(len);
        // es bremst sanft bis zum Halt (Bild für Bild, wie Zug und Schlitten: ohne Sprung, ohne Ruck); die Figur steigt aus
        const body = (s: State) =>
          c.bodies(s, w, AT).find((b) => b.id === `ride:${c.id}` || b.id === `ride:${c.id}:seat`);
        const frames: { x: number; y: number; p: number }[] = [];
        const sample = (s: State) => {
          for (const frac of [0, 0.5]) {
            const b = c
              .bodies(s, w, { ...AT, frac, calm: true })
              .find((x) => x.id === `ride:${c.id}` || x.id === `ride:${c.id}:seat`);
            const ride = s.ride ?? s.empty;
            if (b && ride) frames.push({ x: b.x, y: b.y, p: ridePos(ride, { frac }) });
          }
        };
        let cur: Run = tapped;
        const steps: number[] = [];
        let last = pos;
        for (let i = 0; i < 400 && cur.s.ride; i++) {
          sample(cur.s);
          cur = run(c, cur.s, w, [TICK]);
          if (cur.s.ride?.phase === 'go') steps.push(cur.s.ride.pos - last);
          last = cur.s.ride?.pos ?? last;
        }
        expect(cur.s.ride).toBeUndefined();
        expect(steps.at(-1)!).toBeLessThan(0.35 * Math.max(...steps)); // langsam am Halt
        // und leer sanft wieder an, über die Strecke, über die es bremste
        let lean: Run = cur;
        for (let i = 0; i < 200 && lean.s.empty && lean.s.empty.pos < off!.at + off!.d; i++) {
          sample(lean.s);
          lean = run(c, lean.s, w, [TICK]);
        }
        const moves = frames.slice(1).map((f, i) => Math.hypot(f.x - frames[i]!.x, f.y - frames[i]!.y));
        expect(Math.max(...moves)).toBeLessThan(0.5);
        // im Flug und auf dem gemeinsamen Bogen (#175: wie der Traktor) längs des Bogens im Bild; sonst längs der Strecke
        // (Felder, je nach Lage unterschiedlich lang im Bild: Dort fährt es im Bild gleichmäßig, `RideRoute.seen`)
        const along = onScreen(r) ? moves : frames.slice(1).map((f, i) => f.p - frames[i]!.p);
        expect(Math.max(...along.slice(1).map((d, i) => Math.abs(d - along[i]!)))).toBeLessThan(0.08);
        const p: Point = [cur.s.player.x, cur.s.player.y];
        expect(p).toEqual(off!.spot);
        expect(standHeight(w, cur.s.openGates, ...p)).not.toBeNull();
        expect(w.realm(...p)).toBe(c.realm);
        // nie auf dem Gleis, der Piste, auch nie auf einem Feld unter dem Bogen, über das es fährt (die Schneeraupe:
        // neben ihrer Runde, #175 D4)
        const track = r.air ? [] : [...r.on, ...r.path.map(key)];
        expect(track).not.toContain(key(p));
        const back = new Set(reachable(w, cur.s.openGates, p).map(key));
        expect(r.seats.home.some((q) => back.has(key(q)))).toBe(true); // zu Fuß zurück zum Halt
        expect(rideEvents(c, cur.events.length ? cur.events : [])).toContain('alight');
        // gespeichert wird nur die Position der Figur (die leere Fahrt nie); gefahren zählt
        const saved = progressOf(cur.s);
        expect(saved.position).toEqual(p);
        expect(JSON.stringify(saved)).not.toContain('"empty"');
        // leer weiter: Fortschritt nur vorwärts, ohne die Figur im Bild, bis zum Halt
        expect(cur.s.empty?.id).toBe(c.id);
        const at = cur.s.empty!.pos;
        expect(body(cur.s)?.seat).toBeUndefined();
        let prev = at;
        let forward = true;
        const done = until(c, cur, w, (s) => {
          const e = s.empty?.pos ?? Infinity;
          forward &&= e >= prev - 1e-9;
          prev = e === Infinity ? prev : e;
          return !s.empty;
        });
        expect(forward).toBe(true);
        expect(done.s.empty).toBeUndefined();
        expect(done.n).toBeGreaterThan(5);
        const home = parked(specOf(c.id), r, done.s, w);
        expect(home?.seat).toEqual(r.stops.home); // wieder an seinem Halt
        // dort steigt man wieder ein wie immer
        const again = boarded(c, w, done.s);
        expect(again.s.ride?.id).toBe(c.id);
        expect(again.s.ride?.off).toBeUndefined();
      },
    );
  }

  it.each(LOOPS.map((c) => [c.id, c] as const))(
    '%s: Glitzi steigt mit aus und fliegt mit, auch wenn er am Halt wartete (Funkel durch den Tunnel)',
    (_, c) => {
      const w = c.world(c.seeds[0]!);
      const s0 = initialState(w, { openGates: [...c.open], packs: { ...c.packs } });
      const r = c.route(w, s0)!;
      const len = r.path.length - 1;
      const start = boarded(c, w, s0);
      const glitzi = { ...s0.animals[0]!, id: 'drache', x: r.seats.home[1]![0], y: r.seats.home[1]![1] };
      const withG: State = { ...start.s, animals: [{ ...glitzi, buddy: true, bench: true }] };
      const mid = until(c, { s: withG, events: [] }, w, (s) => s.ride?.phase === 'go' && s.ride.pos >= len / 3);
      const off = until(c, run(c, mid.s, w, [tap(c.id)]), w, (s) => !s.ride);
      const g = off.s.animals.find((a) => a.id === 'drache')!;
      expect(g.bench).toBeUndefined(); // er wartet nicht mehr am Halt, er kommt ihr nach
    },
  );
});

describe('Aussteigen per Antippen: Eichelgondel', () => {
  it.each(seedsFor(seedRange(1, 20), [1, 42]))(
    'Seed %i: sie landet nur auf freiem Boden ohne Baum in der Nähe und nie unter der Krone des Riesenbaums; überall auf der Runde gibt es Plätze, der nächste nie weit',
    (seed) => {
      const w = worldOf(seed, [WALD_PACK]);
      const r = kroneRoute(w)!;
      const len = r.path.length - 1;
      const ok = r.path.map((p, i) => i > 0 && i < len && landable(w, p));
      expect(ok.filter(Boolean).length).toBeGreaterThan(len / 10);
      for (const [i, p] of r.path.entries()) {
        if (!ok[i]) continue;
        for (let dy = -CLEAR; dy <= CLEAR; dy++)
          for (let dx = -CLEAR; dx <= CLEAR; dx++) expect(w.cell(p[0] + dx, p[1] + dy).deco).not.toBe('tree');
        expect(w.cell(...p).ground).not.toBe('water');
      }
    },
  );

  it('Bild für Bild: sie bremst und sinkt an einem Seil unter der Klemme bis auf den Boden, ohne Sprung und ohne Ruck; leer steigt sie wieder hinauf und fährt zur Station', () => {
    const c = LOOPS[0]!;
    const w = c.world(1);
    const start = boarded(c, w);
    const r = start.r;
    const len = r.path.length - 1;
    const mid = until(c, start, w, (s) => s.ride?.phase === 'go' && s.ride.pos >= len / 3);
    let cur = run(c, mid.s, w, [tap(c.id)]).s;
    const off = cur.ride!.off!;
    type Frame = { x: number; y: number; z: number; drop: number };
    const frames: Frame[] = [];
    let landed = false;
    for (let k = 0; k < 900 && (cur.ride || cur.empty); k++) {
      for (const frac of [0, 0.5]) {
        const bodies = gondelBodies(cur, w, { ...AT, frac, calm: true });
        const b = bodies.find((x) => x.id === 'ride:krone')!;
        const ride = cur.ride ?? cur.empty!;
        frames.push({ x: b.x, y: b.y, z: b.z, drop: lowAt(r, w, ride, ride.pos).drop });
        if (bodies.some((x) => x.id === 'ride:krone:klemme')) landed = true;
      }
      cur = run(c, cur, w, [TICK]).s;
    }
    expect(landed).toBe(true); // die Klemme bleibt oben am Seil
    const steps = frames.slice(1).map((f, i) => Math.hypot(f.x - frames[i]!.x, f.y - frames[i]!.y));
    const climbs = frames.slice(1).map((f, i) => Math.abs(f.z - frames[i]!.z));
    expect(Math.max(...steps)).toBeLessThan(0.45);
    expect(Math.max(...steps.slice(1).map((d, i) => Math.abs(d - steps[i]!)))).toBeLessThan(0.08);
    expect(Math.max(...climbs)).toBeLessThan(0.22);
    expect(Math.max(...climbs.slice(1).map((d, i) => Math.abs(d - climbs[i]!)))).toBeLessThan(0.05);
    // ganz unten steht sie auf dem Boden des Felds, über dem sie hält
    const ground = w.cell(...r.path[off.at]!).h;
    expect(Math.min(...frames.map((f) => f.z))).toBeCloseTo(ground, 5);
    // zurück auf der Station
    const end = gondelBodies(cur, w, AT).find((b) => b.id === 'ride:krone')!;
    expect([end.x, end.y]).toEqual(r.stops.home);
  });
});
