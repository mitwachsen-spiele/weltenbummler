// Glitzerblase, die Rundfahrt der Wolkenwelt (#27, Plan docs/games/wolkenwelt.md, Teil D und Abschnitt „Tests“): je
// Seed in allen vier Lagen (auch neben dem Gang) Blasenring und Zahlensteine am Rand der Bettwolke, zu Fuß erreichbar,
// fern von Glitzis Kissen, seinen Feldern zum Absteigen und dem Weg Mündung → Bett, niemand wohnt darauf; die Schleife
// bleibt Himmel; eine Runde liegt in [200, 300] Takten (seit #76, zuvor [250, 380]); Besuche (`packs.wolken.gast`, ab dem zweiten steht sie da, alte
// Stände ohne Eintrag und kaputte Einträge, wer schon dort war, ist gleich Gast; kein neues Format); fahren (einsteigen,
// einmal herum, aussteigen am Ring, nie auf dem Himmel, auch bei Druck), Zahlensteine wählen die Runden; Glitzi fliegt
// nebenher; Sehenswürdigkeiten; Bild (Hülle durchscheinend, Höhe gut 3 bis 6,5 über dem Himmel, ruhig bei reduzierter Bewegung und
// `calm`, kein Gold) und Töne. Reine Regeln über `step` mit der Wolkenwelt und der Fahr-Engine, mit eingeschaltetem Schalter.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WOLKEN } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import { haltSight, parked } from '../../mitwachsen-ride-kit';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import { SIGHT_OF } from '../../mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { RideRoute } from '../../mitwachsen-rider';
import { canStep, createWorld, standHeight, type World } from '../../mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  EIS_PACK,
  FAHRT_PACK,
  HOEHLE_PACK,
  WOLKEN_PACK,
  reachable,
  seedRange,
  seedsFor,
} from '../../test-worlds';
import {
  BLASE,
  BLASE_SPEC,
  STONES_SIGHT,
  blase,
  blaseBump,
  blaseRoute,
  lanePath,
  stonesIn,
  visitsOf,
} from './mitwachsen-blase';
import { blaseBodies, blaseDeco, blaseFx, stoneScore } from './mitwachsen-blase-look';
import { DRACHE, cushionOf } from './mitwachsen-drache';
import { wolkenField } from './mitwachsen-ferry';
import { BRIDGE_SIGHTS } from './mitwachsen-bruecken';
import { withBett } from './mitwachsen-wolken-save';

const RULES = [WOLKEN_PACK, FAHRT_PACK];
const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const TICK: Cmd = { type: 'tick' };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const AT = { now: 0, frac: 1, reduced: false, lit: false };
/** Stichprobe und Welten neben dem Gang: alle vier Lagen (wie „Plätze (U6 #50)“) */
const PLACES = [...new Set([...seedsFor(seedRange(1, 40)), 48, 123, 147, 273, 6, 39, 5, 4])];
/** Schon zu Gast mit der Glitzerblase am Ring */
const THERE = { wolken: { gast: 2 }, fahrt: { blase: { stage: 'bereit' } } };
/** Takte einer Runde (wie `rideTicks` der Fahr-Engine, solange sie in `ticks` liegt): Länge / Tempo */
const lapTicks = (len: number) => Math.round(len / BLASE_SPEC.pace!);

const built = new Map<number, World>();
function worldFor(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryWolken();
  const w = createWorld(seed, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK], BUILT);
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

/** Wach in der Wolkenwelt (Tor offen), mit Spielstand `packs` */
function awake(w: World, packs: Record<string, unknown> = THERE): State {
  const s0 = initialState(w, { openGates: [...OPEN], packs, position: [...w.homes.wolken.bed] });
  return run(s0, w, [{ type: 'move', dir: 's' }, ...ticks(3)]).s;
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

/** Einsteigen am Ring und fahren, bis sie ausgestiegen ist; `press` drückt unterwegs alle paar Takte */
function ride(s: State, w: World, press = false): Run & { sky: string[]; took: number } {
  const r = blaseRoute(w)!;
  const { s: at, dir } = beside(s, w, r.stops.home, r.on);
  let cur = run(at, w, [{ type: 'move', dir, fresh: true }]);
  const events = [...cur.events];
  const sky: string[] = [];
  let took = 0;
  for (let i = 0; i < 2000 && (cur.s.ride || i === 0); i++) {
    const p = press && i > 25 && i % 7 === 0;
    cur = run(cur.s, w, [p ? { type: 'move', dir: 'n', fresh: true } : TICK]);
    events.push(...cur.events);
    if (cur.s.ride) took = i + 1;
    const { x, y } = cur.s.player;
    if (!cur.s.ride && standHeight(w, cur.s.openGates, x, y) === null) sky.push(`${key([x, y])} nach Takt ${i}`);
  }
  return { s: cur.s, events, sky, took };
}

describe('Glitzerblase: Eintrag', () => {
  it('eine Rundfahrt der Wolkenwelt in `RIDES` (Schleife, 20–30 s, ohne Wimpel und Halt auf der Lichtung, kein Tunnel), Signal eindeutig, im Paket', () => {
    expect(BLASE_SPEC).toMatchObject({ id: 'blase', gate: 'wolken', ticks: [200, 300], pace: 0.3, loop: true });
    expect(BLASE_SPEC.out).toBeUndefined();
    expect(BLASE_SPEC.pennant).toBeUndefined();
    expect(BLASE_SPEC.tunnel).toBeUndefined(); // Glitzi fliegt nebenher
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(WOLKEN_PACK.rules?.more).toContain(blase);
    expect(blase.spec).toBe(BLASE_SPEC);
    expect('ready' in blase).toBe(false); // sie erscheint über die Besuche (`blaseBump`)
  });
});

describe('Glitzerblase: Lage', () => {
  /** Felder auf einem kürzesten Weg zu Fuß von `a` nach `b` */
  function between(w: World, a: Point, b: Point): Set<string> {
    const steps = (from: Point) => {
      const d = new Map([[key(from), 0]]);
      const queue: Point[] = [from];
      for (let i = 0; i < queue.length; i++) {
        const p = queue[i]!;
        for (const [dx, dy] of Object.values(DIRS)) {
          const q: Point = [p[0] + dx, p[1] + dy];
          if (d.has(key(q)) || !canStep(w, OPEN, ...p, ...q)) continue;
          d.set(key(q), d.get(key(p))! + 1);
          queue.push(q);
        }
      }
      return d;
    };
    const [da, db] = [steps(a), steps(b)];
    const all = da.get(key(b))!;
    return new Set([...da].filter(([k, n]) => n + (db.get(k) ?? Infinity) === all).map(([k]) => k));
  }

  /** Ring und Zahlensteine: am Platz, begehbar, zu Fuß erreichbar, niemand wohnt dort, fern von Kissen und Weg */
  function placeFaults(w: World, halt: Point, stones: readonly Point[]): string[] {
    const bad: string[] = [];
    const at = wolkenField(w)!;
    if (stones.length !== 3) bad.push(`${stones.length} Zahlensteine`); // seit #76 drei
    if (key(halt) !== key(at(...WOLKEN.blase.halt))) bad.push('Ring nicht am Platz');
    const foot = new Set(reachable(w, [], w.homes.wolken.wake[0]!).map(key));
    const spawns = new Set([...w.spawns.values()].map(key));
    const cushion = cushionOf(w, 'wolken')!;
    const way = between(w, at(0, 1), w.homes.wolken.wake[0]!);
    for (const [i, p] of [halt, ...stones].entries()) {
      const c = w.cell(...p);
      const ok =
        c.deco === (i ? 'cloudstone' : 'bubblering') &&
        !c.solid &&
        c.region === 'wolken' &&
        c.note === (i || undefined);
      if (!ok) bad.push(`${i}: ${c.deco} ${c.note}`);
      if (!foot.has(key(p)) || spawns.has(key(p))) bad.push(`${i}: nicht zu Fuß oder dort wohnt ein Tier`);
      if (cheb(p, cushion) <= 2) bad.push(`${i}: am Kissen`); // Kissen samt Feldern zum Absteigen (`exitsAt`)
      if (way.has(key(p)) || c.garden || c.portal) bad.push(`${i}: auf dem Weg Mündung → Bett, im Garten, am Portal`);
    }
    return bad;
  }

  /** Die Strecke: vom Ring über Wulst und Himmel auf die Schleife, einmal herum, zurück an den Ring, in 20–30 s */
  function routeFaults(w: World, r: RideRoute, stones: readonly Point[]): string[] {
    const bad: string[] = [];
    const at = wolkenField(w)!;
    const halt = r.stops.home;
    const lane = lanePath().map((p) => at(...p));
    if (key(r.path[0]!) !== key(halt) || key(r.path.at(-1)!) !== key(halt)) bad.push('Enden');
    if (!lane.every((p) => r.on.has(key(p)))) bad.push('nicht die ganze Schleife');
    r.path.forEach((p, i) => {
      const q = r.path[i + 1];
      if (q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`Sprung bei ${i}`);
      if (w.realm(...p) !== 'wolken') bad.push(`${key(p)} nicht in der Wolkenwelt`);
      const c = w.cell(...p);
      if (i && i < r.path.length - 1 && c.ground !== 'sky' && c.deco !== 'cloudpuff') bad.push(`${key(p)} über Boden`);
    });
    for (const p of lane)
      if (w.cell(...p).ground !== 'sky' || w.cell(...p).lane?.ride !== BLASE) bad.push(`Schleife ${key(p)}`);
    if (!r.air || !r.loop || !r.solo) bad.push('fliegt nicht im Kreis');
    const n = lapTicks(r.path.length - 1);
    if (n < 200 || n > 300) bad.push(`${n} Takte`);
    if (r.seats.home.length < 2) bad.push('keine Warteplätze');
    const near = (q: Point) => cheb(q, halt) <= 3 && standHeight(w, [], ...q) !== null;
    for (const q of r.seats.home)
      if (!near(q) || stones.some((p) => key(p) === key(q))) bad.push(`Warteplatz ${key(q)}`);
    return bad;
  }

  function faults(w: World): string[] {
    const r = blaseRoute(w);
    if (!r) return ['keine Glitzerblase'];
    const stones = stonesIn(w);
    return [...placeFaults(w, r.stops.home, stones), ...routeFaults(w, r, stones)];
  }

  it.each(PLACES)(
    'Seed %i: Ring und Zahlensteine am Rand der Bettwolke, erreichbar, frei; die Strecke umrundet die Schleife in 25–38 s',
    (seed) => {
      expect(faults(worldFor(seed)), `Seed ${seed}`).toEqual([]);
    },
  );
});

describe('Glitzerblase: Besuche (`packs.wolken.gast`)', () => {
  const inside = { region: 'wolken' } as Cell;
  const outside = { region: 'lichtung' } as Cell;
  /** Ein Schritt von `here` nach `c` (zu Fuß), die Pakete danach */
  function stepTo(packs: Record<string, unknown>, here: Cell, c: Cell, walks = true) {
    const s = { packs } as State;
    blaseBump(s, c, 0, 0, { push: () => 0 }, { here, walks, cell: () => c });
    return s.packs;
  }

  it('erster Schritt hinein: erster Besuch (noch keine Blase); hinaus, dann wieder hinein: sie steht da; nie ein Halt', () => {
    let p = stepTo({}, outside, inside);
    expect(visitsOf(p)).toBe(1);
    expect(stageOf(p, BLASE)).toBeUndefined();
    p = stepTo(p, inside, inside);
    expect(visitsOf(p)).toBe(1); // drinnen bleibt es der erste
    p = stepTo(p, inside, outside);
    expect(visitsOf(p)).toBe(2);
    expect(stageOf(p, BLASE)).toBeUndefined();
    p = stepTo(p, outside, inside);
    expect(stageOf(p, BLASE)).toBe('bereit');
    // war das Paket draußen nicht geladen: der Schritt von draußen hinein zählt als Wiederkommen
    const q = stepTo({ wolken: { gast: 1 } }, outside, inside);
    expect([visitsOf(q), stageOf(q, BLASE)]).toEqual([2, 'bereit']);
    // nur gelaufen zählt; die Regel hält nie an
    expect(visitsOf(stepTo({}, outside, inside, false))).toBe(0);
    const s = { packs: {} } as State;
    expect(blaseBump(s, inside, 0, 0, { push: () => 0 }, { here: outside, walks: true, cell: () => inside })).toBe(
      false,
    );
  });

  it('wer schon vor #27 dort war (Brücke an, Wolkenhaufen gewachsen, Glitzis Bett dort), ist gleich Gast: Die Blase steht beim ersten Schritt da', () => {
    for (const wolken of [{ bruecken: ['b'] }, { schafe: [0, 2] }, { bett: 'wolken' }]) {
      const p = stepTo({ wolken }, inside, inside);
      expect([visitsOf(p), stageOf(p, BLASE)], JSON.stringify(wolken)).toEqual([2, 'bereit']);
      expect(p.wolken).toMatchObject(wolken); // die anderen Felder bleiben
    }
    const p = stepTo({ wolken: { bruecken: [], schafe: [0], bett: 'lichtung' } }, inside, inside);
    expect([visitsOf(p), stageOf(p, BLASE)]).toEqual([1, undefined]);
  });

  it('alte Stände ohne Eintrag: noch nie da; kaputte Einträge zählen nicht und werden ersetzt; kein neues Format', () => {
    for (const wolken of [undefined, null, 'kaputt', [1, 2], { gast: 3 }, { gast: '2' }, { gast: -1 }])
      expect(visitsOf({ wolken }), JSON.stringify(wolken)).toBe(0);
    expect(visitsOf({ wolken: { gast: 2, bett: 'eis' } })).toBe(2);
    const p = stepTo({ wolken: 'kaputt', eis: { v: 1 } }, outside, inside);
    expect(p).toEqual({ wolken: { gast: 1 }, eis: { v: 1 } });
    const q = stepTo({ wolken: { bett: 'eis', gast: 1 } }, inside, outside);
    expect(q.wolken).toEqual({ bett: 'eis', gast: 2 });
  });

  it('im Spiel: über den Steg hinein, durch den Gang hinaus und wieder hinein, dann steht sie am Ring', () => {
    const w = worldFor(1);
    const at = wolkenField(w)!;
    // vom Steg vor der Mündung zum Tor zurück bis ins Erste, was nicht mehr Wolkenwelt ist
    const line = Array.from({ length: 60 }, (_, i) => at(0, 1 - i));
    const out = line.findIndex((p) => w.cell(...p).region !== 'wolken' && standHeight(w, OPEN, ...p) !== null);
    expect(out).toBeGreaterThan(0);
    const [a, b] = [line[out]!, line[out - 1]!];
    const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
      ([, [dx, dy]]) => a[0] + dx === b[0] && a[1] + dy === b[1],
    )![0];
    const back = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
      ([, [dx, dy]]) => b[0] + dx === a[0] && b[1] + dy === a[1],
    )![0];
    const s0 = awake(w, {}); // aufgewacht im Wolkenbett: Aufstehen ist kein Schritt
    expect(visitsOf(s0.packs)).toBe(0);
    let s = { ...s0, player: { x: a[0], y: a[1], dir } };
    s = run(s, w, [{ type: 'move', dir, fresh: true }]).s;
    expect([visitsOf(s.packs), s.player.x, s.player.y]).toEqual([1, ...b]);
    expect(parked(BLASE_SPEC, blaseRoute(w)!, s, w)).toBeUndefined();
    s = run(s, w, [...ticks(3), { type: 'move', dir: back, fresh: true }]).s;
    expect(visitsOf(s.packs)).toBe(2);
    s = run(s, w, [...ticks(3), { type: 'move', dir, fresh: true }]).s;
    expect(stageOf(s.packs, BLASE)).toBe('bereit');
    expect(parked(BLASE_SPEC, blaseRoute(w)!, s, w)?.seat).toEqual(blaseRoute(w)!.stops.home);
  });
});

describe('Glitzerblase: fahren', () => {
  it.each(seedsFor(seedRange(1, 6)))(
    'Seed %i: einsteigen am Ring, einmal herum (20–30 s), aussteigen neben dem Ring; nie auf dem Himmel, auch bei Druck; die erste Fahrt gemerkt',
    (seed) => {
      const w = worldFor(seed);
      const bad: string[] = [];
      const s = awake(w);
      const r = blaseRoute(w)!;
      if (!parked(BLASE_SPEC, r, s, w)) bad.push('steht nicht am Ring');
      const done = ride(s, w, true);
      bad.push(...done.sky);
      const ev = done.events.flatMap((e) => (e.type === 'ride' && e.id === BLASE ? [e.what] : []));
      for (const what of ['board', 'go', 'wave', 'arrive', 'alight'] as const)
        if (!ev.includes(what)) bad.push(`ohne ${what}`);
      if (done.took < 200 || done.took > 300 + 60) bad.push(`${done.took} Takte`);
      if (cheb([done.s.player.x, done.s.player.y], r.stops.home) > 3) bad.push('nicht am Ring ausgestiegen');
      if (!ridden(done.s.packs, BLASE)) bad.push('erste Fahrt nicht gemerkt');
      if (!parked(BLASE_SPEC, r, done.s, w)) bad.push('danach nicht wieder am Ring');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('ein Zahlenstein wählt so viele Runden (Töne, nicht gespeichert); die Blase fährt sie am Stück', () => {
    const w = worldFor(2);
    const s0 = awake(w);
    const stones = stonesIn(w);
    const r = blaseRoute(w)!;
    const by = beside(s0, w, stones[2]!); // Stein 3, der letzte des kleinen Pfads
    const on = run(by.s, w, [{ type: 'move', dir: by.dir, fresh: true }]);
    const e = on.events.find((x) => x.type === 'cloudstone');
    expect(e).toMatchObject({ type: 'cloudstone', n: 3 });
    expect([on.s.player.x, on.s.player.y]).toEqual(stones[2]); // begehbar: die Figur steht darauf
    expect(on.s.laps?.[BLASE]).toBe(3);
    expect(on.s.packs).toEqual(by.s.packs);
    expect(stoneScore(3)).toHaveLength(3);
    const one = lapTicks(r.path.length - 1);
    const three = ride(on.s, w);
    expect(three.took).toBeGreaterThan(3 * one - 10);
    expect(three.took).toBeLessThan(3 * one + 80);
    expect(three.sky).toEqual([]);
  });

  it('seit #76 nur 1 bis 3: drei Steine mit 1, 2, 3; eine 4 aus einem Spiel davor fährt drei Runden, der Stern steht auf der 3', () => {
    const w = worldFor(1);
    const stones = stonesIn(w);
    expect(WOLKEN.blase.stones).toHaveLength(3);
    expect(stones.map((p) => w.cell(...p).note)).toEqual([1, 2, 3]);
    const s = { ...awake(w), laps: { [BLASE]: 4 } };
    expect(blase.laps!(s, w)).toBe(3);
    const star = blaseBodies(s, w, AT).find((b) => b.id === 'blase:wahl');
    expect(star).toMatchObject({ x: stones[2]![0], y: stones[2]![1] });
    const one = lapTicks(blaseRoute(w)!.path.length - 1);
    const done = ride(s, w); // nichts bricht: drei Runden am Stück, dann aussteigen am Ring
    expect(done.took).toBeGreaterThan(3 * one - 10);
    expect(done.took).toBeLessThan(3 * one + 80);
    expect(done.sky).toEqual([]);
  });

  it('Glitzi als Begleiter fliegt nebenher (kein Tunnel) und landet danach bei der Figur oder führt zu den Zahlensteinen', () => {
    const w = worldFor(1);
    const s0 = awake(w, withBett({ ...THERE, fahrt: { ...THERE.fahrt, wolken: { stage: 'offen' } } }, 'wolken'));
    expect(RIDES.find((r) => r.id === BLASE)?.tunnel).toBeUndefined();
    // er folgt, sobald er geweckt ist: die Figur steht neben ihm und läuft in ihn hinein
    const d0 = s0.animals.find((a) => a.id === DRACHE);
    expect(d0).toBeDefined();
    let s = s0;
    const by = beside(s, w, [d0!.x, d0!.y]);
    s = run(by.s, w, [{ type: 'move', dir: by.dir }, ...ticks(5)]).s;
    const r = blaseRoute(w)!;
    s = run(beside(s, w, r.stops.home, r.on).s, w, ticks(60)).s;
    const { s: at, dir } = beside(s, w, r.stops.home, r.on);
    const mid = run(at, w, [{ type: 'move', dir, fresh: true }, ...ticks(120)]).s;
    expect(mid.ride?.id).toBe(BLASE);
    const d = mid.animals.find((a) => a.id === DRACHE)!;
    expect(d.aloft).toBe(true);
    expect([d.x, d.y]).toEqual([mid.player.x, mid.player.y]);
    const after = ride(mid, w);
    const end = run(after.s, w, ticks(10)).s;
    const land = end.animals.find((a) => a.id === DRACHE)!;
    // gelandet bei der Figur, oder er fliegt schon voraus zu Neuem (nach der ersten Fahrt locken die Zahlensteine)
    if (land.aloft) expect(end.lure?.friend?.by).toBe(DRACHE);
    else expect(standHeight(w, end.openGates, land.x, land.y)).not.toBeNull();
  });
});

describe('Glitzerblase: Hinführen', () => {
  it('ihr Halt und die Zahlensteine stehen im Paket, ohne Vorrang (Brücke B bleibt das erste Ziel); die Zahlensteine erst nach der ersten Fahrt', () => {
    const ids = (WOLKEN_PACK.sights ?? []).map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining([haltSight(blase).id, STONES_SIGHT.id]));
    expect(SIGHT_OF.cloudstone).toBe(STONES_SIGHT.id);
    expect(SIGHT_OF.lapstone).toBe('grube:zahlensteine'); // Funkels Steine bleiben seine
    expect([haltSight(blase).first, STONES_SIGHT.first]).toEqual([undefined, undefined]);
    expect((WOLKEN_PACK.sights ?? []).find((x) => x.id === BRIDGE_SIGHTS[0]!.id)?.first).toBe(true);
    const w = worldFor(1);
    const s = awake(w);
    expect(haltSight(blase).cells(w, s)).toEqual([blaseRoute(w)!.stops.home]);
    expect(STONES_SIGHT.ready?.(s, w)).toBe(false);
    expect(STONES_SIGHT.ready?.({ ...s, packs: { fahrt: { blase: { stage: 'bereit', gefahren: true } } } }, w)).toBe(
      true,
    );
    expect(STONES_SIGHT.cells(w, s)).toEqual(stonesIn(w));
    expect(STONES_SIGHT.call(w, stonesIn(w)[1]!)).toMatchObject({ type: 'cloudstone', n: 2 });
    // vor dem zweiten Besuch steht sie nicht da, ihr Halt lockt nicht
    expect(haltSight(blase).cells(w, awake(w, { wolken: { gast: 1 } }))).toEqual([]);
  });
});

describe('Glitzerblase: Bild und Ton', () => {
  const GOLD = ['#ffd45a', '#f2b632', '#ffc83d'];
  it('Ring und Zahlensteine: fein, im Feld, flach, ohne Gold; Zahlensteine mit Ziffer', () => {
    const w = worldFor(1);
    const r = blaseRoute(w)!;
    const bad: string[] = [];
    for (const p of [r.stops.home, ...stonesIn(w)]) {
      const c = w.cell(...p);
      const boxes = blaseDeco(w, c, ...p, { now: 0, reduced: false, picked: {}, packs: {} }) ?? [];
      if (!boxes.some((b) => b[9]?.skin)) bad.push(`${c.deco}: nicht fein`);
      if (boxes.some((b) => GOLD.includes(b[6]) || GOLD.includes(b[7]))) bad.push(`${c.deco}: Gold`);
      for (const b of boxes)
        if (b[0] < p[0] || b[1] < p[1] || b[0] + b[3] > p[0] + 1 || b[1] + b[4] > p[1] + 1)
          bad.push(`${c.deco}: ragt heraus`);
        else if (b[2] + b[5] >= c.h + 0.25) bad.push(`${c.deco}: nicht flach`); // man läuft darüber
      if (c.deco === 'cloudstone' && boxes.length <= 5) bad.push(`Stein ${c.note}: ohne Ziffer`);
    }
    expect(bad).toEqual([]);
  });

  it('am Ring: Sitz und durchscheinende Hülle (schillernd, ruhig bei reduzierter Bewegung und `calm`), dazu der Regenbogenring und der Stern auf dem gewählten Stein', () => {
    const w = worldFor(1);
    const s = awake(w);
    const r = blaseRoute(w)!;
    const bodies = blaseBodies(s, w, AT);
    const seat = bodies.find((b) => b.id === `ride:${BLASE}`)!;
    const hull = bodies.find((b) => b.id === `ride:${BLASE}:huelle`)!;
    expect([seat.x, seat.y]).toEqual(r.stops.home);
    expect(seat.seat).toBeUndefined();
    expect(hull.sheer).toBe(true);
    expect(bodies.some((b) => b.id === 'blase:ring' && b.aloft)).toBe(true);
    expect(bodies.find((b) => b.id === 'blase:wahl')).toMatchObject({ x: stonesIn(w)[0]![0], y: stonesIn(w)[0]![1] });
    const all = bodies.flatMap((b) => b.parts);
    expect(all.some((p) => GOLD.includes(p[6]))).toBe(false);
    const keys = (at: object) =>
      new Set(
        [0, 500, 1000, 1500, 2000].map((now) => blaseBodies(s, w, { ...AT, ...at, now }).find((b) => b.sheer)!.key),
      );
    expect(keys({}).size).toBeGreaterThan(1); // sie schillert
    expect(keys({ reduced: true }).size).toBe(1);
    expect(keys({ calm: true }).size).toBe(1);
    // vor dem zweiten Besuch: nur der Regenbogenring, keine Blase, kein Stern
    expect(blaseBodies(awake(w, {}), w, AT).map((b) => b.id)).toEqual(['blase:ring']);
    // nach dem Aussteigen wird sie neu gepustet: kurz kleiner, bei reduzierter Bewegung gleich ganz
    const after = { ...s, alighted: { id: BLASE, at: s.tick } } as State;
    expect(blaseBodies(after, w, AT).find((b) => b.sheer)!.key).not.toBe(hull.key);
    expect(blaseBodies(after, w, { ...AT, reduced: true }).find((b) => b.sheer)!.key).toBe(`ride:${BLASE}:0:1`);
  });

  it('unterwegs: die Figur sitzt darin, hoch über dem Himmel (gut 3 bis 6,5), zur Sternwolke hin höher, an der Hüpfwolke tiefer; ruckweise bei reduzierter Bewegung', () => {
    const w = worldFor(1);
    const r = blaseRoute(w)!;
    const { s: at, dir } = beside(awake(w), w, r.stops.home, r.on);
    let cur = run(at, w, [{ type: 'move', dir, fresh: true }]);
    const zs: number[] = [];
    let seated = 0;
    const xs = new Set<number>();
    while (cur.s.ride) {
      cur = run(cur.s, w, [TICK]);
      if (!cur.s.ride || cur.s.ride.phase !== 'go') continue;
      const b = blaseBodies(cur.s, w, AT).find((x) => x.id === `ride:${BLASE}`)!;
      if (b.seat && b.aloft) seated++;
      if (w.cell(...r.path[Math.min(r.path.length - 1, Math.floor(cur.s.ride.pos))]!).lane) zs.push(b.z);
      const calm = blaseBodies(cur.s, w, { ...AT, reduced: true, frac: 0.5 }).find((x) => x.id === `ride:${BLASE}`)!;
      xs.add(calm.x * 1000 + calm.y);
    }
    expect(seated).toBeGreaterThan(200);
    expect(Math.min(...zs)).toBeGreaterThanOrEqual(3.2);
    expect(Math.max(...zs)).toBeLessThanOrEqual(6.6);
    expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(1.5); // Aufwind und tief vorbei
    expect(xs.size).toBeLessThan(r.path.length / 3); // in Sprüngen
  });

  it('Töne zu ihren Ereignissen; Ereignisse anderer Fahrzeuge gehören ihr nicht', () => {
    for (const what of ['board', 'go', 'wave', 'arrive', 'alight', 'nudge'] as const)
      expect(blaseFx({ type: 'ride', what, id: BLASE, x: 0, y: 0 })?.score.length, what).toBeGreaterThan(0);
    expect(blaseFx({ type: 'ride', what: 'alight', id: BLASE, x: 0, y: 0 })).toMatchObject({
      heart: true,
      who: 'player',
    });
    expect(blaseFx({ type: 'ride', what: 'board', id: 'wolken', x: 0, y: 0 })).toBeUndefined();
    expect(stoneScore(1)).toHaveLength(1);
    expect(stoneScore(3)).toHaveLength(3);
  });
});
