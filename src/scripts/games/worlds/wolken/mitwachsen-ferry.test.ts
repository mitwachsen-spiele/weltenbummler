// Trage-Wölkchen und „Neue Freunde sind da“ (Lieferung 5, Plan docs/games/wolkenwelt.md, Tests „Welt“, „Strecken“,
// Teil B und C): je Seed beide Strecken vom Halt, den man zu Fuß erreicht, auf die Sternwolke, Warteplätze am anderen
// Ende; hin und zurück fahren, dabei nie auf dem Himmel stehen (auch bei Druck während des Schwebens), in den ersten 2 s
// wieder aussteigen, herbeirufen vom leeren Halt, folgende Tiere warten drüben, Glitzi fliegt nebenher und landet auf
// der Sternwolke; Halte und neue Freunde als Sehenswürdigkeiten. Reine Regeln über `step` mit der Wolkenwelt und der
// Fahr-Engine, mit eingeschaltetem Schalter.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { speciesOf, type Point } from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { WOLKEN_NEW, WOLKEN_SPECIES } from '../../../../data/games/mitwachsen-wolken';
import { WOLKEN, type Ferry } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { occupied } from '../../mitwachsen-free';
import { parked, stopsOf, TAP_REACH } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import { SIGHT_OF } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, createWorld, standHeight, type World } from '../../mitwachsen-world';
import { EIS_PACK, FAHRT_PACK, WOLKEN_PACK, reachable, seedRange, seedsFor } from '../../test-worlds';
import { DRACHE } from './mitwachsen-drache';
import { FERRIES, ferryRoute } from './mitwachsen-ferry';
import { ferryBodies, ferryFx } from './mitwachsen-ferry-look';
import { FRIENDS, FRIENDS_SIGHT, friendsScore } from './mitwachsen-freunde';
import { withBett } from './mitwachsen-wolken-save';

const RULES = [WOLKEN_PACK, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const TICK: Cmd = { type: 'tick' };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const AT = { now: 0, frac: 1, reduced: false, lit: false };
const LIST = WOLKEN.ferries as readonly Ferry[];

const built = new Map<number, World>();
function worldFor(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryWolken();
  const w = createWorld(seed, [EIS_PACK, WOLKEN_PACK]);
  built.set(seed, w);
  return w;
}

beforeEach(() => tryWolken());
afterEach(() => tryWolken(false));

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
const route = (w: World, f: Ferry) => ferryRoute(w, f)!;
const rideEvents = (events: GameEvent[], id: RideId) =>
  events.flatMap((e) => (e.type === 'ride' && e.id === id ? [e.what] : []));

/** Wach in der Wolkenwelt (Tor offen), mit Spielstand `packs` */
function awake(w: World, packs: Record<string, unknown> = {}): State {
  const s0 = initialState(w, { openGates: [...OPEN], packs, position: [...w.homes.wolken.bed] });
  return run(s0, w, [{ type: 'move', dir: 's' }, ...ticks(3)]).s;
}

/**
 * Die Figur auf einem Nachbarfeld des Halts `p`, zu ihm schauend (Richtung zurück); ein Tier, das dort gerade steht,
 * geht ihr aus dem Weg (es läuft umher, der Halt bleibt erreichbar)
 */
function besideStop(s: State, w: World, p: Point, on: ReadonlySet<string>): { s: State; dir: Dir } {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [p[0] - dx, p[1] - dy];
    if (on.has(key([x, y])) || standHeight(w, s.openGates, x, y) === null) continue;
    if (!canStep(w, s.openGates, x, y, p[0], p[1])) continue;
    const animals = s.animals.filter((a) => a.aloft || a.buddy || a.x !== x || a.y !== y);
    return { s: { ...s, animals, player: { x, y, dir } }, dir };
  }
  throw new Error(`kein Platz neben dem Halt ${key(p)}`);
}

/** Einsteigen (neuer Druck zum Halt) und fahren, bis sie ausgestiegen ist; `press` drückt unterwegs alle paar Takte */
function ride(s: State, w: World, f: Ferry, end: 'home' | 'out', press = false): Run & { sky: string[] } {
  const r = route(w, f);
  const { s: at, dir } = besideStop(s, w, r.stops[end], r.on);
  let cur = run(at, w, [{ type: 'move', dir, fresh: true }]);
  const events = [...cur.events];
  const sky: string[] = [];
  for (let i = 0; i < 120 && (cur.s.ride || i === 0); i++) {
    const press_ = press && i > 25 && i % 4 === 0;
    cur = run(cur.s, w, [press_ ? { type: 'move', dir: 'n', fresh: true } : TICK]);
    events.push(...cur.events);
    const { x, y } = cur.s.player;
    if (!cur.s.ride && standHeight(w, cur.s.openGates, x, y) === null) sky.push(`${key([x, y])} nach Takt ${i}`);
  }
  return { s: cur.s, events, sky };
}

describe('Trage-Wölkchen: Einträge', () => {
  it('zwei Spielgeräte in `RIDES` (ferry, Wolkentor, 4–5 s, ohne Wimpel und Halt auf der Lichtung), Signale eindeutig', () => {
    const specs = LIST.map((f) => RIDES.find((r) => r.id === f.id)!);
    expect(specs.map((r) => r.id)).toEqual(['trage-berg', 'trage-bluete']);
    for (const r of specs) {
      expect(r).toMatchObject({ gate: 'wolken', ticks: [40, 50], ferry: true });
      expect(r.out).toBeUndefined();
      expect(r.pennant).toBeUndefined();
      expect(r.tunnel).toBeUndefined(); // Glitzi fliegt nebenher
    }
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(FERRIES.map((v) => v.spec.id)).toEqual(['trage-berg', 'trage-bluete']);
    expect(WOLKEN_PACK.rules?.more?.slice(0, FERRIES.length)).toEqual(FERRIES); // danach die Rutsche (#26)
  });
});

describe('Trage-Wölkchen: Strecken', () => {
  it.each(seedsFor(seedRange(1, 40)))(
    'Seed %i: vom Halt, den man zu Fuß erreicht, über den Himmel auf die Sternwolke (Höhe 6), 12 bis 40 Felder; Warteplätze am anderen Ende',
    (seed) => {
      const w = worldFor(seed);
      const foot = new Set(reachable(w, [], w.homes.wolken.wake[0]!).map(key));
      const bad: string[] = [];
      for (const f of LIST) {
        const r = ferryRoute(w, f);
        if (!r) {
          bad.push(`${f.id}: keine Strecke`);
          continue;
        }
        const { home, out } = r.stops;
        if (!foot.has(key(home))) bad.push(`${f.id}: Halt ${key(home)} nicht zu Fuß`);
        if (w.cell(...out).h !== 6 || foot.has(key(out)))
          bad.push(`${f.id}: Ziel ${key(out)} nicht auf der Sternwolke`);
        if (key(r.path[0]!) !== key(home) || key(r.path.at(-1)!) !== key(out)) bad.push(`${f.id}: Enden`);
        r.path.forEach((p, i) => {
          const q = r.path[i + 1];
          if (q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`${f.id}: Sprung bei ${i}`);
          if (w.cell(...p).plate) bad.push(`${f.id}: über einer Torplatte`);
        });
        if (!r.path.some(([x, y]) => w.cell(x, y).ground === 'sky')) bad.push(`${f.id}: nicht über den Himmel`);
        // 4–5 s (`ticks` [40, 50] in `RIDES`): so lang, dass es dabei höchstens gut 8 Felder je s schwebt
        if (r.path.length < 12 || r.path.length > 40) bad.push(`${f.id}: ${r.path.length} Felder`);
        if (!r.air || !r.solo) bad.push(`${f.id}: fliegt nicht`);
        const near = (seats: readonly Point[], p: Point) =>
          seats.length >= 2 &&
          seats.every(
            (q) =>
              Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) <= 3 &&
              standHeight(w, [], ...q) !== null &&
              !r.on.has(key(q)),
          );
        if (!near(r.seats.home, out) || !near(r.seats.out, home)) bad.push(`${f.id}: Warteplätze`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Trage-Wölkchen: fahren', () => {
  it.each(seedsFor(seedRange(1, 12)))(
    'Seed %i: hin und zurück mit beiden; nie auf dem Himmel, auch bei Druck während des Schwebens; nach der ersten Fahrt `offen`',
    (seed) => {
      const w = worldFor(seed);
      const bad: string[] = [];
      let s = awake(w);
      for (const f of LIST) {
        const r = route(w, f);
        if (
          !parked(
            RIDES.find((x) => x.id === f.id)!,
            r,
            s,
            w,
          )
        )
          bad.push(`${f.id}: steht nicht am Halt`);
        const there = ride(s, w, f, 'home', true);
        bad.push(...there.sky);
        const ev = rideEvents(there.events, f.id);
        for (const what of ['board', 'go', 'arrive', 'alight', 'wave'] as const)
          if (!ev.includes(what)) bad.push(`${f.id} hin: ohne ${what}`);
        if (w.cell(there.s.player.x, there.s.player.y).h !== 6) bad.push(`${f.id}: nicht auf der Sternwolke`);
        if (stageOf(there.s.packs, f.id) !== 'offen' || !ridden(there.s.packs, f.id))
          bad.push(`${f.id}: nicht gemerkt`);
        if (!there.events.some((e) => e.type === 'ride' && e.what === 'alight' && e.persist))
          bad.push(`${f.id}: nicht gleich gespeichert`);
        if (
          parked(
            RIDES.find((x) => x.id === f.id)!,
            r,
            there.s,
            w,
          )?.end !== 'out'
        )
          bad.push(`${f.id}: nicht drüben`);
        const back = ride(there.s, w, f, 'out', true);
        bad.push(...back.sky);
        const { x, y } = back.s.player;
        if (Math.max(Math.abs(x - r.stops.home[0]), Math.abs(y - r.stops.home[1])) > 2)
          bad.push(`${f.id}: nicht zurück`);
        s = back.s;
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('in den ersten 2 s steigt ein Pfeil weg wieder aus, danach ist jeder Druck ein Winken', () => {
    const w = worldFor(1);
    const f = LIST[0]!;
    const r = route(w, f);
    const { s, dir } = besideStop(awake(w), w, r.stops.home, r.on);
    const seated = run(s, w, [{ type: 'move', dir, fresh: true }, ...ticks(3)]).s;
    expect(seated.ride?.id).toBe(f.id);
    const back = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[dir];
    const off = run(seated, w, [{ type: 'move', dir: back, fresh: true }]);
    expect(off.s.ride).toBeUndefined();
    expect(rideEvents(off.events, f.id)).toContain('leave');
    expect(standHeight(w, off.s.openGates, off.s.player.x, off.s.player.y)).not.toBeNull();
    const going = run(seated, w, ticks(25)).s;
    const waved = run(going, w, [{ type: 'move', dir: back, fresh: true }]);
    expect(waved.s.ride?.id).toBe(f.id);
    expect(rideEvents(waved.events, f.id)).toContain('wave');
  });

  it('vom leeren Halt herbeigerufen: Steht die Figur dort, schwebt das Wölkchen hinüber (sofort in den Regeln), dann fährt es zurück', () => {
    const w = worldFor(1);
    const [t1, t2] = LIST as [Ferry, Ferry];
    // mit T1 hinüber, dann zum Halt von T2 auf der Sternwolke: T2 steht noch an der Blütenwolke
    const there = ride(awake(w), w, t1, 'home').s;
    const r2 = route(w, t2);
    const spec2 = RIDES.find((x) => x.id === t2.id)!;
    expect(parked(spec2, r2, there, w)?.end).toBe('home');
    const { s: near } = besideStop(there, w, r2.stops.out, r2.on);
    const called = run(near, w, ticks(1));
    expect(parked(spec2, r2, called.s, w)?.end).toBe('out');
    const appear = called.events.find((e) => e.type === 'ride' && e.id === t2.id && e.what === 'appear');
    expect(appear).toMatchObject({ x: r2.stops.out[0], y: r2.stops.out[1], from: r2.stops.home });
    expect(ferryFx(appear as never)?.score.length).toBeGreaterThan(0);
    const back = ride(called.s, w, t2, 'out');
    expect(back.sky).toEqual([]);
    expect(w.realm(back.s.player.x, back.s.player.y)).toBe('wolken');
    expect(w.cell(back.s.player.x, back.s.player.y).h).toBe(3); // am Nordrand der Blütenwolke
    // weit weg vom leeren Halt kommt es nicht
    const far = run({ ...there, player: { ...there.player } }, w, ticks(2)).s;
    expect(parked(spec2, r2, far, w)?.end).toBe('home');
    expect(TAP_REACH).toBe(4);
  });

  it('folgende Tiere fahren nicht mit: Sie warten schon drüben am Halt und reihen sich dort wieder ein', () => {
    const w = worldFor(1);
    const f = LIST[0]!;
    const r = route(w, f);
    const s0 = awake(w);
    const a = s0.animals.find((t) => t.id.startsWith('wolken:') && t.realm === 'wolken')!;
    const { s } = besideStop(s0, w, r.stops.home, r.on);
    const withFollower: State = {
      ...s,
      animals: s.animals.map((t) => (t.id === a.id ? { ...t, mode: 'follow', x: s.player.x, y: s.player.y + 1 } : t)),
      followers: [a.id],
    };
    const boarded = run(besideStop(withFollower, w, r.stops.home, r.on).s, w, [
      { type: 'move', dir: besideStop(withFollower, w, r.stops.home, r.on).dir, fresh: true },
    ]).s;
    expect(boarded.ride?.id).toBe(f.id);
    const t = boarded.animals.find((x) => x.id === a.id)!;
    expect(t.mode).toBe('wait');
    expect(r.seats.home.map(key)).toContain(key([t.x, t.y])); // drüben, bei der Sternwolke
    const going = run(boarded, w, ticks(30)).s;
    expect(ferryBodies(going, w, AT).some((b) => b.id === `wolken:woelkchen:${a.id}`)).toBe(true); // auf einem Mini-Wölkchen
  });

  it('Glitzi als Begleiter fliegt neben dem Trage-Wölkchen mit und landet auf der Sternwolke', () => {
    const w = worldFor(1);
    const s0 = awake(w, withBett({ fahrt: { wolken: { stage: 'offen' } } }, 'wolken'));
    const d0 = s0.animals.find((a) => a.id === DRACHE);
    expect(d0).toBeDefined();
    // er schläft am Bett: hineinlaufen weckt ihn, dann folgt er der Figur bis zum Halt
    let s = s0;
    for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
      const [x, y] = [d0!.x - dx, d0!.y - dy];
      if (
        standHeight(w, s.openGates, x, y) === null ||
        occupied(s, x, y) ||
        !canStep(w, s.openGates, x, y, d0!.x, d0!.y)
      )
        continue;
      s = run({ ...s, player: { x, y, dir } }, w, [{ type: 'move', dir }]).s;
      break;
    }
    const f = LIST[1]!; // T2 an der Blütenwolke
    const r = route(w, f);
    s = run(besideStop(s, w, r.stops.home, r.on).s, w, ticks(60)).s; // er holt sie ein
    expect(s.animals.find((a) => a.id === DRACHE)?.nap).toBeUndefined();
    const there = ride(s, w, f, 'home');
    const d = there.s.animals.find((a) => a.id === DRACHE)!;
    expect(d.aloft).toBeUndefined();
    expect(w.cell(d.x, d.y).h).toBe(6); // auf der Sternwolke
    expect(standHeight(w, there.s.openGates, d.x, d.y)).not.toBeNull();
  });
});

describe('Neue Freunde und Halte als Sehenswürdigkeiten', () => {
  it('die Halte beider Trage-Wölkchen und die neuen Freunde stehen im Paket; das Ereignis meldet die neuen Freunde', () => {
    const ids = (WOLKEN_PACK.sights ?? []).map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(['halt:trage-berg', 'halt:trage-bluete', FRIENDS]));
    expect(SIGHT_OF.friends).toBe(FRIENDS);
  });

  it.each(seedsFor(seedRange(1, 40)))(
    'Seed %i: die neuen Freunde locken am Brückenkopf von D (zu Fuß erreichbar), bis eines der vier Neuen getroffen ist',
    (seed) => {
      const w = worldFor(seed);
      const s = awake(w);
      const cells = FRIENDS_SIGHT.cells(w, s);
      expect(cells).toHaveLength(1);
      const [p] = cells as [Point];
      const foot = new Set(reachable(w, [], w.homes.wolken.wake[0]!).map(key));
      expect(w.cell(...p).ground, `Seed ${seed}`).toBe('rainbow');
      expect(foot.has(key(p)), `Seed ${seed}`).toBe(true);
      expect(FRIENDS_SIGHT.done?.(s)).toBe(false);
      expect(FRIENDS_SIGHT.done?.({ ...s, met: ['wolken:ara', 'wolken:flamingo:2'] })).toBe(false);
      for (const id of WOLKEN_NEW) expect(FRIENDS_SIGHT.done?.({ ...s, met: [`wolken:${id}:3`] })).toBe(true);
      expect(FRIENDS_SIGHT.call(w, p)).toEqual({ type: 'friends', x: p[0], y: p[1] });
    },
  );

  it('ihr Ruf: die Stimmen der vier Neuen nacheinander, leise, in der Pentatonik', () => {
    const score = friendsScore();
    expect(score).toHaveLength(4);
    expect(score.map((t) => t[0])).toEqual(WOLKEN_NEW.map((id) => WOLKEN_SPECIES[id].tone.notes[0]));
    for (const t of score) expect(t[3]).toBeLessThanOrEqual(0.06);
    expect(WOLKEN_NEW.every((id) => speciesOf(`wolken:${id}`) === id)).toBe(true);
    expect(WOLKEN_PACK.view?.score?.({ type: 'friends', x: 0, y: 0 })).toEqual(score);
  });
});

describe('Trage-Wölkchen im Bild', () => {
  it('am Halt ein Wölkchen mit Gesicht (fein, ohne Gold), unterwegs mit der Figur darin, hoch über dem Himmel; Töne zu seinen Ereignissen', () => {
    const w = worldFor(1);
    const s = awake(w);
    const bodies = ferryBodies(s, w, { ...AT, reduced: true }); // ruhig: ohne Gleiten genau am Halt
    for (const f of LIST) {
      const b = bodies.find((x) => x.id === `ride:${f.id}`)!;
      const home = route(w, f).stops.home;
      expect([b.x, b.y]).toEqual(home);
      expect(b.seat).toBeUndefined();
      expect(b.parts.some((p) => p[9]?.skin)).toBe(true);
      expect(b.parts.some((p) => ['#ffd45a', '#f2b632'].includes(p[6]))).toBe(false);
    }
    const f = LIST[0]!;
    const r = route(w, f);
    const { s: at, dir } = besideStop(s, w, r.stops.home, r.on);
    const mid = run(at, w, [{ type: 'move', dir, fresh: true }, ...ticks(40)]).s;
    expect(mid.ride?.id).toBe(f.id);
    const b = ferryBodies(mid, w, AT).find((x) => x.id === `ride:${f.id}`)!;
    expect(b.seat).toBe(true);
    expect(b.aloft).toBe(true);
    expect(b.z).toBeGreaterThan(w.cell(Math.round(b.x), Math.round(b.y)).h);
    for (const what of ['board', 'go', 'wave', 'arrive', 'alight', 'nudge'] as const)
      expect(ferryFx({ type: 'ride', what, id: f.id, x: 0, y: 0 })?.score.length, what).toBeGreaterThan(0);
    expect(ferryFx({ type: 'ride', what: 'board', id: 'wolken', x: 0, y: 0 })).toBeUndefined();
    expect(stopsOf(r).home.seat).toEqual(r.stops.home);
  });
});
