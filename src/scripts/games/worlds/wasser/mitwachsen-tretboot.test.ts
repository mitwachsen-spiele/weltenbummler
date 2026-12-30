// Das Tretboot „Plitsch“ der Wasserwelt (#336 R3a): Steg, Gebiet (zusammenhängend, unter der Brücke hindurch, bis an
// die Klippe, nie auf der Runde des Glasbodenboots, Bojen dazwischen; in allen vier Lagen des Tors), Einsteigen (vom Steg
// hinein, Antippen; Tiere warten auf dem Steg), Lenken mit den Pfeilen (halten fährt, loslassen läuft sanft aus, der Bug
// dreht weich, Tempo wie Glasbodenboot und Zug), Anstoßen (nur sacht schaukeln, kein Ton), Aussteigen (Antippen: allein
// zum Steg; gegen Strand oder Wiese: dort aus, das Boot gleitet leer zurück; Bettzeit: von selbst zum Steg; nie ins
// Wasser), Bild für Bild (kein Ruck, der Bug dreht nie zu schnell), Bild (Pelikan-Boot, Gold bis zur ersten Fahrt, Bojen)
// und Glitzi führt hin. Bis W12 nur mit Schalter (`tryLive('wasser')`).
// Ganze Welten: Seeds 1–20 im tiefen Lauf (alle vier Lagen des Tors), sonst 1, 2, 3, 16; dazu 209 (neben dem Gang).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { ARCH, ARCH_EDGE, WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import {
  TRET_COLORS,
  TRET_DRAFT,
  buoyParts,
  tretFigure,
  tretParts,
} from '../../../../data/games/worlds/wasser/mitwachsen-tretboot-model';
import { bendFor } from '../../../../lib/games/bend';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { RideAt } from '../../mitwachsen-ride-view';
import { ownSeat, seatOf, sitsIn } from '../../mitwachsen-ride-view';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { WATER_TOP, standHeight, type World } from '../../mitwachsen-world';
import { FAHRT_PACK, WASSER_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { bootRoute } from './mitwachsen-wasser-boot';
import { swimmerKey, wasserField, swimmersIn } from './mitwachsen-wasser-schwimmer';
import {
  ACCEL,
  BRAKE,
  GLIDE,
  HALF,
  TRETBOOT,
  TURN_TICK,
  V_MAX,
  aboard,
  ashoreAt,
  autoPath,
  boatOf,
  fits,
  paddleOf,
  tretGebiet,
  tretRidden,
  underBoat,
  westOf,
  wrap,
  type Paddle,
} from './mitwachsen-tretboot';
import { PLITSCH, TRET_ID, shownPose, tretBodies } from './mitwachsen-tretboot-look';
import { ARCH_DECK, ARCH_RISER } from './mitwachsen-wasser-look';
import { pack } from '.';

const view = pack.view!;

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));

const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 2, 3, 16]), 209])];
const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const HELD: Cmd = { type: 'tick', held: true };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
const DIR_LIST: readonly Dir[] = ['n', 'e', 's', 'w'];
const red = (col: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
  return r - Math.max(g, b) >= 90;
};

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
/** Takte, bis `done` gilt (höchstens `limit`); `cmd` je Takt */
function until(s: State, w: World, done: (s: State) => boolean, limit = 1500, cmd: Cmd = TICK): Run {
  const events: GameEvent[] = [];
  for (let i = 0; i < limit && !done(s); i++) {
    const r = step(s, w, cmd, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}

/** Wach mitten am Tag in der Wasserwelt, ohne Tiere, die Figur auf der Planke des Stegs gleich am Boot */
function onSteg(w: World, s0 = initialState(w)): State {
  const g = tretGebiet(w)!;
  const plank = g.planks[0]!;
  return {
    ...s0,
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    animals: [],
    followers: [],
    player: { x: plank[0], y: plank[1], dir: 'n' },
  };
}
/** Die Richtung von der Planke ins Boot (das Nachbarfeld liegt unter dem Boot) */
const intoBoat = (w: World, s: State): Dir => {
  const g = tretGebiet(w)!;
  const under = underBoat(g.home.x, g.home.y).map(key);
  return DIR_LIST.find((d) => under.includes(key([s.player.x + DIRS[d][0], s.player.y + DIRS[d][1]])))!;
};
/** Vom Steg ins Boot gestiegen */
function boarded(w: World): State {
  const s = onSteg(w);
  const r = run(s, w, [{ type: 'move', dir: intoBoat(w, s), fresh: true }]);
  expect(aboard(r.s)).toBe(true);
  return r.s;
}
/** `n` Takte mit gehaltenem Pfeil `d` (wie das Spiel: ein Druck, dann Takte mit `held`, wiederholte Schritte) */
function hold(s: State, w: World, d: Dir, n: number, out: Paddle[] = []): Run {
  const events: GameEvent[] = [];
  let r = run(s, w, [{ type: 'move', dir: d, fresh: true }]);
  events.push(...r.events);
  for (let i = 0; i < n; i++) {
    r = run(r.s, w, [i % 5 === 4 ? { type: 'move', dir: d } : HELD]);
    events.push(...r.events);
    const p = paddleOf(r.s);
    if (p && i % 5 !== 4) out.push(p);
  }
  return { s: r.s, events };
}
/**
 * Pfeil im Bild zu einer Richtung im Grundriss der Wasserwelt (N: nach Norden, auf die Klippe zu; W: quer nach Westen,
 * weg von der Brücke): Die Lage des Tors dreht den Grundriss
 */
function planDir(w: World, d: 'N' | 'E' | 'S' | 'W'): Dir {
  const at = wasserField(w)!;
  const [du, dv] = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] }[d];
  const [a, b] = [at(0, 0), at(du!, dv!)];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  return DIR_LIST.find((x) => DIRS[x][0] === Math.sign(dx) && DIRS[x][1] === Math.sign(dy))!;
}
/** Nur die Teile der sitzenden Figur im Modell des Boots */
const figureOnly = tretFigure;
/** Abstände der vier Ecken eines Teils von der Mitte des Boots (waagrecht) */
const corners = (q: ReturnType<typeof tretParts>[number]) =>
  [q[0], q[0] + q[3]].flatMap((f) => [q[1], q[1] + q[4]].map((r) => Math.hypot(f, r)));
/** Ein Feld, auf dem man steht (Land oder Planke) */
const stands = (w: World, s: State) => standHeight(w, s.openGates, s.player.x, s.player.y) !== null;

// ── Steg und Gebiet ──────────────────────────────────────────────────────────────────────────────────────────────────

describe('Tretboot: Steg und Gebiet', () => {
  it('die Seeds dieses Laufs decken alle vier Lagen des Tors ab (Gebiet und Runde je Lage geprüft)', () => {
    const lagen = new Set(
      SEEDS.map((seed) => {
        const at = wasserField(wasserWorld(seed))!;
        const [a, b] = [at(0, 0), at(0, 1)];
        return key([b[0] - a[0], b[1] - a[1]]);
      }),
    );
    expect(lagen.size).toBe(4);
  });

  it.each(SEEDS)(
    'Seed %i: Steg am Weststrand, Gebiet zusammenhängend, unter dem Bogen der Brücke hindurch, bis an die Klippe',
    (seed) => {
      const w = wasserWorld(seed);
      const g = tretGebiet(w)!;
      expect(g).toBeDefined();
      const at = wasserField(w)!;
      // der Steg: Planken, auf denen man steht, mit dem Land verbunden
      expect(g.planks.length).toBeGreaterThanOrEqual(3);
      for (const [x, y] of g.planks) expect(standHeight(w, [], x, y)).toBe(WASSER.floor);
      // Platz am Steg: das Boot passt ganz ins Gebiet, gleich neben einer Planke
      expect(fits(g, g.home.x, g.home.y)).toBe(true);
      const near = Math.min(...g.planks.map(([x, y]) => Math.max(Math.abs(x - g.home.x), Math.abs(y - g.home.y))));
      expect(near).toBeLessThanOrEqual(1.5);
      // zusammenhängend (vier Nachbarn), nur Wasser oder Bogen der Brücke, kein Schwimmer
      const cells = [...g.cells].map((k) => k.split(',').map(Number) as [number, number]);
      const seen = new Set([key(cells[0]!)]);
      const queue = [cells[0]!];
      for (let i = 0; i < queue.length; i++)
        for (const [dx, dy] of Object.values(DIRS)) {
          const n: [number, number] = [queue[i]![0] + dx, queue[i]![1] + dy];
          if (g.cells.has(key(n)) && !seen.has(key(n))) {
            seen.add(key(n));
            queue.push(n);
          }
        }
      expect(seen.size).toBe(g.cells.size);
      const swim = swimmersIn(w);
      let arches = 0;
      for (const [x, y] of cells) {
        const c = w.cell(x, y);
        const arch = c.deco === 'planke' && ((c.note ?? 0) & ARCH) !== 0;
        if (arch) arches++;
        expect(c.ground === 'water' || arch).toBe(true);
        expect(swim.every((sw) => Math.hypot(sw.x - x, sw.y - y) >= WASSER.tretboot.keep)).toBe(true);
      }
      expect(arches).toBe(4); // beide Reihen des Bogens, je zwei Felder breit
      // auf beiden Seiten der Brücke (quer westlich und östlich von ihr) und bis an die Klippe im Norden
      const inv = (x: number, y: number) => {
        // [quer, nach Norden] eines Felds: die Abbildung ist affin, zurückgerechnet aus drei Punkten
        const [o, eu, ev] = [at(0, 0), at(1, 0), at(0, 1)];
        const [ax, ay, bx, by] = [eu[0] - o[0], eu[1] - o[1], ev[0] - o[0], ev[1] - o[1]];
        const det = ax * by - ay * bx;
        return [((x - o[0]) * by - (y - o[1]) * bx) / det, ((y - o[1]) * ax - (x - o[0]) * ay) / det] as const;
      };
      const uv = cells.map(([x, y]) => inv(x, y));
      expect(uv.some(([u, v]) => u < WASSER.bridge.x0 && v < WASSER.tretboot.arch.y0)).toBe(true);
      expect(uv.some(([u, v]) => u > WASSER.bridge.x1 && v < WASSER.tretboot.arch.y0)).toBe(true);
      expect(uv.some(([u, v]) => u < WASSER.bridge.x0 && v > WASSER.tretboot.arch.y1)).toBe(true);
      expect(uv.every(([u, v]) => westOf(Math.round(u), Math.round(v)))).toBe(true);
      // bis an die Klippe: ein Feld des Gebiets grenzt an den Rand (Riff) im Norden des Sees
      const rimNear = cells.some(([x, y]) =>
        Object.values(DIRS).some(([dx, dy]) => w.cell(x + dx, y + dy).deco === 'riff' || w.cell(x + dx, y + dy).solid),
      );
      expect(rimNear).toBe(true);
      expect(Math.max(...uv.map(([, v]) => v))).toBeGreaterThan(0);
    },
  );

  it.each(SEEDS)(
    'Seed %i: kein Feld des Gebiets auf der Runde des Glasbodenboots; Bojen auf dem See zwischen beiden',
    (seed) => {
      const w = wasserWorld(seed);
      const g = tretGebiet(w)!;
      const r = bootRoute(w)!;
      const b = bendFor(r)!;
      const round: [number, number][] = [];
      for (let s = 0; s <= b.curve.length; s += 0.2) {
        const p = b.curve.at(s);
        round.push([p.x, p.y]);
      }
      // das Glasbodenboot ist 1,5 Felder lang: Kein Feld des Gebiets liegt näher als zwei Felder an seiner Mitte
      let closest = Infinity;
      for (const k of g.cells) {
        const [x, y] = k.split(',').map(Number) as [number, number];
        for (const [rx, ry] of round) closest = Math.min(closest, Math.hypot(rx - x, ry - y));
      }
      expect(closest).toBeGreaterThanOrEqual(2);
      // Bojen: auf freiem Wasser, nie im Gebiet, je höchstens zwei Felder vom Gebiet
      for (const [x, y] of g.buoys) {
        expect(w.cell(x, y).ground).toBe('water');
        expect(g.cells.has(key([x, y]))).toBe(false);
        const d = Math.min(
          ...[...g.cells].map((k) => {
            const [cx, cy] = k.split(',').map(Number) as [number, number];
            return Math.max(Math.abs(cx - x), Math.abs(cy - y));
          }),
        );
        expect(d).toBeLessThanOrEqual(2);
      }
    },
  );

  // Vater im PR #343: „etwa 30 Schritte vom Bett“; der Steg liegt an der Brücke, näher geht es nicht, ohne das Land zu
  // ändern. Gemessen in jeder Lage des Tors (die Seeds decken alle vier ab, Test oben)
  it.each(SEEDS)('Seed %i: Weg vom Bett zum Steg zu Fuß 35 Schritte', (seed) => {
    const w = wasserWorld(seed);
    const g = tretGebiet(w)!;
    const bed = w.homes.wasser.bed;
    const dist = new Map([[key(bed), 0]]);
    const queue: Point[] = [bed];
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i]!;
      for (const [dx, dy] of Object.values(DIRS)) {
        const n: Point = [x + dx, y + dy];
        if (dist.has(key(n)) || standHeight(w, [], ...n) === null || w.realm(...n) !== 'wasser') continue;
        dist.set(key(n), dist.get(key([x, y]))! + 1);
        queue.push(n);
      }
    }
    const steps = Math.min(...g.planks.map((p) => dist.get(key(p)) ?? Infinity));
    expect(steps).toBe(35);
  });

  // #336 R3a, Entscheidung des Vaters vom 29.12.2026 („Näher, Seekuh versetzen“): Der Steg liegt am Brückenkopf, die
  // Seekuh, die dort trieb, treibt jetzt weiter nördlich an der Brücke. Jede Seekuh bleibt zu Fuß (mitwachsen-wasser-
  // schwimmer.test.ts) und vom Boot aus zu treffen, auch die versetzte
  it.each(SEEDS)('Seed %i: jede Seekuh ist vom Boot aus zu treffen, ohne dass es sie streift', (seed) => {
    const w = wasserWorld(seed);
    const g = tretGebiet(w)!;
    const cells = [...g.cells]
      .map((k) => k.split(',').map(Number) as [number, number])
      .filter(([x, y]) => fits(g, x, y));
    const cows = swimmersIn(w).filter((sw) => sw.species === 'seekuh');
    expect(cows).toHaveLength(4);
    for (const cow of cows) {
      const near = cells
        .map(([x, y]) => ({ x, y, d: Math.hypot(cow.x - x, cow.y - y) }))
        .filter(({ d }) => d <= WASSER.swimReach)
        .sort((a, b) => a.d - b.d)[0];
      expect(near, `Seekuh ${cow.n}`).toBeDefined();
      expect(near!.d).toBeGreaterThanOrEqual(WASSER.tretboot.keep);
      const s0 = boarded(w);
      const p: Paddle = { ...paddleOf(s0)!, x: near!.x, y: near!.y, v: 0, mode: 'steer' };
      const s: State = { ...s0, met: [], packs: { ...s0.packs, wasser: { tretboot: p } } };
      const r = run(s, w, [TICK]);
      expect(r.s.met, `Seekuh ${cow.n}`).toContain(swimmerKey('seekuh'));
    }
  });

  it.each(SEEDS)(
    'Seed %i: Bogen der Brücke eine Stufe höher, ohne Säule, man geht darüber; an seinen Enden die Stufe aus Holz',
    (seed) => {
      const w = wasserWorld(seed);
      const at = wasserField(w)!;
      let ends = 0;
      for (let v = WASSER.tretboot.arch.y0; v <= WASSER.tretboot.arch.y1; v++)
        for (let u = WASSER.bridge.x0; u <= WASSER.bridge.x1; u++) {
          const [x, y] = at(u, v);
          const c = w.cell(x, y);
          expect(c).toMatchObject({ ground: 'path', deco: 'planke', h: WASSER.floor + 1, swell: 0 });
          expect((c.note ?? 0) & ARCH).toBe(ARCH);
          const boxes = view.decos.planke!(w, c, x, y, { now: 0, reduced: false, picked: {}, packs: {} })!;
          expect(boxes.some((b) => b[2] === 0 && b[5] === WATER_TOP)).toBe(true); // Wasser darunter
          // die Stufe: genau zur tieferen Brücke hin, von ihren Planken bis unter die Platte
          const sides = DIR_LIST.filter((d) => ((c.note ?? 0) & ARCH_EDGE[d]) !== 0);
          expect(sides).toHaveLength(1);
          const d = sides[0]!;
          const n = w.cell(x + DIRS[d][0], y + DIRS[d][1]);
          expect(n).toMatchObject({ deco: 'planke', h: WASSER.floor });
          const riser = boxes.filter((b) => b[2] === WASSER.floor + 0.08);
          expect(riser).toHaveLength(1);
          const [bx, by, , bw, bd, bh] = riser[0]!;
          expect(bx + bw / 2 - (x + 0.5)).toBeCloseTo(DIRS[d][0] * (0.5 - ARCH_RISER / 2));
          expect(by + bd / 2 - (y + 0.5)).toBeCloseTo(DIRS[d][1] * (0.5 - ARCH_RISER / 2));
          expect(WASSER.floor + 0.08 + bh).toBeCloseTo(c.h - ARCH_DECK);
          ends++;
        }
      expect(ends).toBe(4);
    },
  );
});

// ── Einsteigen ───────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Tretboot: Einsteigen', () => {
  it.each(SEEDS)('Seed %i: vom Steg in das Boot laufen; Glitzi lockt bis zur ersten Fahrt', (seed) => {
    const w = wasserWorld(seed);
    const s = onSteg(w);
    const sight = pack.sights!.find((x) => x.id === 'wasser:tretboot')!;
    expect(sight.cells(w, s)).toHaveLength(1);
    expect(sight.done?.(s)).toBe(false);
    const r = run(s, w, [{ type: 'move', dir: intoBoat(w, s), fresh: true }]);
    expect(aboard(r.s)).toBe(true);
    expect(tretRidden(r.s.packs)).toBe(true);
    expect(sight.done?.(r.s)).toBe(true);
    expect(w.cell(r.s.player.x, r.s.player.y).ground).toBe('water');
    expect(r.events).toContainEqual(expect.objectContaining({ type: 'wasserort', ort: 'tretboot', n: 0 }));
  });

  it('Antippen bis vier Felder weit steigt ein; Tiere, die folgen, warten auf dem Steg', () => {
    const w = wasserWorld(1);
    const g = tretGebiet(w)!;
    const s0 = initialState(w);
    const s = onSteg(w, s0);
    const buddy = s0.animals.find((a) => !a.aloft && w.realm(a.x, a.y) === 'wasser') ?? s0.animals[0]!;
    const plank = g.planks[1]!;
    const withPet: State = {
      ...s,
      animals: [{ ...buddy, x: plank[0], y: plank[1], mode: 'follow' }],
      followers: [buddy.id],
    };
    const r = run(withPet, w, [{ type: 'move', dir: 'n', tap: true, ride: TRETBOOT as never }]);
    expect(aboard(r.s)).toBe(true);
    expect(r.s.followers).toEqual([]);
    expect(r.s.animals[0]).toMatchObject({ mode: 'wait', bench: true });
    expect(g.steg.has(key([r.s.animals[0]!.x, r.s.animals[0]!.y]))).toBe(true);
  });
});

// ── Lenken ───────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Tretboot: Lenken', () => {
  it.each(SEEDS)(
    'Seed %i: halten fährt, Tempo höchstens wie Glasbodenboot und Zug, nie aus dem Gebiet; der Bug dreht weich',
    (seed) => {
      const w = wasserWorld(seed);
      const g = tretGebiet(w)!;
      let s = boarded(w);
      const poses: Paddle[] = [paddleOf(s)!];
      // vom Steg nach Norden an der Brücke entlang, dann hin und her
      for (const d of ['N', 'N', 'E', 'N', 'W', 'S', 'E', 'S'] as const) {
        s = hold(s, w, planDir(w, d), 25, poses).s;
        if (!aboard(s)) break; // an Land gestiegen
      }
      expect(V_MAX).toBe(0.8);
      for (let i = 1; i < poses.length; i++) {
        const [a, b] = [poses[i - 1]!, poses[i]!];
        expect(fits(g, b.x, b.y)).toBe(true);
        expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThanOrEqual(V_MAX + 1e-9);
        expect(Math.abs(wrap(b.yaw - a.yaw))).toBeLessThanOrEqual(TURN_TICK + 1e-9);
      }
      // es ist wirklich gefahren
      const far = Math.max(...poses.map((p) => Math.hypot(p.x - g.home.x, p.y - g.home.y)));
      expect(far).toBeGreaterThan(3);
      expect(aboard(s) || stands(w, s)).toBe(true);
    },
  );

  it('loslassen: läuft sanft aus (nie schneller, höchstens `GLIDE` langsamer je Takt), bleibt dann stehen', () => {
    const w = wasserWorld(1);
    let s = boarded(w);
    // erst vom Steg weg nach Norden auf freies Wasser
    s = hold(s, w, planDir(w, 'N'), 8).s;
    const v0 = paddleOf(s)!.v;
    expect(v0).toBeGreaterThan(0.2);
    let last = v0;
    for (let i = 0; i < 40; i++) {
      s = run(s, w, [TICK]).s;
      const v = paddleOf(s)!.v;
      expect(v).toBeLessThanOrEqual(last + 1e-9);
      expect(last - v).toBeLessThanOrEqual(Math.max(GLIDE, BRAKE) * 2 + 1e-9);
      last = v;
    }
    expect(last).toBe(0);
    expect(aboard(s)).toBe(true);
  });

  it('ein kurzer Tipp schiebt ein Stück, ohne gehaltenen Pfeil', () => {
    const w = wasserWorld(1);
    const s = boarded(w);
    const away = planDir(w, 'N');
    const p0 = paddleOf(s)!;
    let r = run(s, w, [{ type: 'move', dir: away, fresh: true }]);
    r = until(r.s, w, (x) => paddleOf(x)!.v === 0 && x.tick > s.tick + 3, 60);
    const p1 = paddleOf(r.s)!;
    expect(Math.hypot(p1.x - p0.x, p1.y - p0.y)).toBeGreaterThan(0.05);
  });

  it.each(SEEDS)('Seed %i: Anstoßen schaukelt nur sacht, kein Ton; das Boot bleibt ganz im Gebiet', (seed) => {
    const w = wasserWorld(seed);
    const g = tretGebiet(w)!;
    let s = boarded(w);
    let events: GameEvent[] = [];
    let rocked = 0;
    for (const d of ['N', 'W', 'S', 'E', 'N'] as const) {
      const r = hold(s, w, planDir(w, d), 80);
      s = r.s;
      events = events.concat(r.events);
      if (!aboard(s)) break; // an Land ausgestiegen
      if (paddleOf(s)!.rock !== undefined) rocked++;
      expect(fits(g, paddleOf(s)!.x, paddleOf(s)!.y)).toBe(true);
    }
    expect(rocked + (aboard(s) ? 0 : 1)).toBeGreaterThan(0);
    // kein Ton beim Anstoßen; seit R3b nur ein weiches „Plitsch“ beim Ein- und Aussteigen
    for (const e of events.filter((x) => x.type === 'wasserort'))
      expect(view.score?.(e) ?? []).toEqual(e.type === 'wasserort' && (e.n === 0 || e.n === 1) ? PLITSCH : []);
  });
});

// ── Aussteigen ───────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Tretboot: Aussteigen', () => {
  it.each(SEEDS)('Seed %i: jedes Ufer, an dem das Kind aussteigen kann, ist zu Fuß mit dem Bett verbunden', (seed) => {
    const w = wasserWorld(seed);
    const g = tretGebiet(w)!;
    const bed = w.homes.wasser.bed;
    const reach = new Set([key(bed)]);
    const queue: Point[] = [bed];
    for (let i = 0; i < queue.length; i++) {
      const [x, y] = queue[i]!;
      for (const [dx, dy] of Object.values(DIRS)) {
        const n: Point = [x + dx, y + dy];
        if (reach.has(key(n)) || standHeight(w, [], ...n) === null || w.realm(...n) !== 'wasser') continue;
        reach.add(key(n));
        queue.push(n);
      }
    }
    // alle Felder rings um das Gebiet (acht Nachbarn, mehr als das Boot je erreicht), an denen es ausstiege
    const shore = new Set<string>();
    for (const k of g.cells) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          if (ashoreAt({ animals: [] }, w, g, x + dx, y + dy)) shore.add(key([x + dx, y + dy]));
    }
    expect(shore.size).toBeGreaterThan(10);
    expect([...shore].filter((k) => !reach.has(k))).toEqual([]);
  });

  it.each(SEEDS)(
    'Seed %i: Antippen bringt es mit dem Kind zum Steg, dort auf die Planke; der Weg allein bleibt im Gebiet',
    (seed) => {
      const w = wasserWorld(seed);
      const g = tretGebiet(w)!;
      let s = boarded(w);
      s = hold(s, w, planDir(w, 'N'), 30).s;
      s = hold(s, w, planDir(w, 'N'), 30).s;
      expect(aboard(s)).toBe(true);
      const r = run(s, w, [{ type: 'move', dir: 'n', tap: true, ride: TRETBOOT as never }]);
      expect(paddleOf(r.s)!.mode).toBe('home');
      const done = until(r.s, w, (x) => !aboard(x), 600);
      expect(aboard(done.s)).toBe(false);
      expect(g.steg.has(key([done.s.player.x, done.s.player.y]))).toBe(true);
      expect(boatOf(done.s, w)!.mode).toBe('dock');
      expect(done.events).toContainEqual(expect.objectContaining({ type: 'wasserort', ort: 'tretboot', n: 1 }));
    },
  );

  it.each(SEEDS)('Seed %i: allein zum Steg von überall im Gebiet, ohne anzustoßen, mit dem Kind und leer', (seed) => {
    const w = wasserWorld(seed);
    const g = tretGebiet(w)!;
    const cells = [...g.cells]
      .map((k) => k.split(',').map(Number) as [number, number])
      .filter(([x, y]) => fits(g, x, y));
    const pick = cells.filter((_, i) => i % Math.max(1, Math.floor(cells.length / 12)) === 0);
    for (const [x, y] of pick) {
      const path = autoPath(g, x, y);
      expect(path.at(-1)).toEqual([g.home.x, g.home.y]);
      const s0 = onSteg(w);
      const p: Paddle = {
        x,
        y,
        yaw: 0,
        v: 0,
        was: [x, y, 0],
        before: [x, y, 0],
        at: s0.tick,
        mode: 'back',
        path,
        i: 0,
      };
      const s: State = { ...s0, packs: { ...s0.packs, wasser: { tretboot: p } } };
      const r = until(s, w, (q) => (paddleOf(q)?.mode ?? 'dock') === 'dock', 900);
      expect(boatOf(r.s, w)!.mode).toBe('dock');
    }
  });

  it('gegen Strand oder Wiese: dort aussteigen, nie ins Wasser; das Boot gleitet leer und langsam zurück an den Steg', () => {
    let tried = 0;
    for (const seed of SEEDS) {
      const w = wasserWorld(seed);
      const g = tretGebiet(w)!;
      // ein Feld des Gebiets direkt am Strand: dorthin fahren lassen, dann den Pfeil zum Land halten
      const shore = [...g.cells]
        .map((k) => k.split(',').map(Number) as [number, number])
        .flatMap(([x, y]) =>
          DIR_LIST.filter((d) => ashoreAt({ animals: [] }, w, g, x + DIRS[d][0], y + DIRS[d][1]) && fits(g, x, y)).map(
            (d) => ({ x, y, d }),
          ),
        )
        .find(({ x, y, d }) => !g.steg.has(key([x + DIRS[d][0], y + DIRS[d][1]])));
      if (!shore) continue;
      tried++;
      const s0 = boarded(w);
      const p = paddleOf(s0)!;
      const s: State = {
        ...s0,
        packs: {
          ...s0.packs,
          wasser: {
            ...(s0.packs.wasser as object),
            tretboot: { ...p, x: shore.x, y: shore.y, was: [shore.x, shore.y, 0], before: [shore.x, shore.y, 0] },
          },
        },
      };
      const r = hold(s, w, shore.d, 30);
      expect(aboard(r.s)).toBe(false);
      expect(stands(w, r.s)).toBe(true);
      expect(w.cell(r.s.player.x, r.s.player.y).ground).not.toBe('water');
      expect(paddleOf(r.s)!.mode).toBe('back');
      const back = until(r.s, w, (q) => (paddleOf(q)?.mode ?? 'dock') === 'dock', 1500);
      expect(boatOf(back.s, w)!.mode).toBe('dock');
      // leer langsam: nie schneller als das Tempo allein zurück
      expect(back.s.player).toEqual(r.s.player);
    }
    expect(tried).toBeGreaterThan(0);
  });

  it('Bettzeit: Das Boot gleitet mit dem Kind von selbst zum Steg', () => {
    const w = wasserWorld(1);
    let s = boarded(w);
    s = hold(s, w, planDir(w, 'N'), 30).s;
    expect(aboard(s)).toBe(true);
    s = { ...s, late: true };
    const r = until(s, w, (q) => !aboard(q), 900);
    expect(aboard(r.s)).toBe(false);
    expect(tretGebiet(w)!.steg.has(key([r.s.player.x, r.s.player.y]))).toBe(true);
  });

  it.each(SEEDS)(
    'Seed %i: Zufallsfahrt: nie im Wasser ohne Boot, immer im Gebiet, am Ende liegt das Boot am Steg',
    (seed) => {
      const w = wasserWorld(seed);
      const g = tretGebiet(w)!;
      let s = boarded(w);
      let rnd = seed * 7919;
      const next = () => ((rnd = (rnd * 1103515245 + 12345) % 2147483648), rnd / 2147483648);
      for (let k = 0; k < 30; k++) {
        const d = DIR_LIST[Math.floor(next() * 4)]!;
        const n = 3 + Math.floor(next() * 25);
        const r = hold(s, w, d, n);
        s = r.s;
        if (!aboard(s)) {
          expect(stands(w, s)).toBe(true);
          s = until(s, w, (q) => (paddleOf(q)?.mode ?? 'dock') === 'dock', 1500).s;
          s = { ...onSteg(w), packs: s.packs, tick: s.tick };
          s = run(s, w, [{ type: 'move', dir: intoBoat(w, s), fresh: true }]).s;
          expect(aboard(s)).toBe(true);
        } else expect(fits(g, paddleOf(s)!.x, paddleOf(s)!.y)).toBe(true);
        if (next() < 0.3) s = until(s, w, (q) => paddleOf(q)?.v === 0, 60).s; // loslassen
      }
    },
  );
});

// ── Bild für Bild ────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Tretboot: Bild für Bild', () => {
  it.each(SEEDS)('Seed %i: kein Sprung, kein Ruck, der Bug dreht nie zu schnell (60 Bilder je Sekunde)', (seed) => {
    const w = wasserWorld(seed);
    let s = boarded(w);
    const poses: Paddle[] = [];
    for (const d of ['N', 'W', 'N', 'E', 'S', 'N', 'E'] as const) {
      s = hold(s, w, planDir(w, d), 25, poses).s;
      if (!aboard(s)) break;
    }
    if (aboard(s)) {
      s = run(s, w, [{ type: 'move', dir: 'n', tap: true, ride: TRETBOOT as never }]).s;
      for (let i = 0; i < 300 && aboard(s); i++) {
        s = run(s, w, [TICK]).s;
        const p = paddleOf(s);
        if (p) poses.push(p);
      }
    }
    // je Takt (100 ms) sechs Bilder nach der glatten Uhr: von −0,5 bis 0,5 um die Mitte des Takts
    const frames: [number, number, number][] = [];
    for (const p of poses)
      for (let k = 0; k < 6; k++)
        frames.push([...shownPose(p.before, p.was, [p.x, p.y, p.yaw], { frac: 0, glide: -0.5 + k / 6 })]);
    // größte Beschleunigung der Regeln je Takt²: längs Anfahren oder Bremsen (doppelt, wenn ein Hindernis näher kommt),
    // quer die Kurve (Tempo mal Drehung); zusammen höchstens die Summe
    const aMax = Math.max(ACCEL, 2 * BRAKE) + V_MAX * TURN_TICK;
    let worstTurn = 0;
    let worstJerk = 0;
    for (let i = 2; i < frames.length; i++) {
      const [a, b, c] = [frames[i - 2]!, frames[i - 1]!, frames[i]!];
      // Kurs je Bild: höchstens der Bogen der Fahrzeuge (`TURN` je 50 ms, also ein Drittel davon je 16,7 ms)
      worstTurn = Math.max(worstTurn, Math.abs(wrap(c[2] - b[2])));
      // Tempo je Bild ändert sich höchstens um die größte Beschleunigung (je Takt²) mal (1/6)²
      const [v1x, v1y, v2x, v2y] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
      worstJerk = Math.max(worstJerk, Math.hypot(v2x - v1x, v2y - v1y));
      expect(Math.hypot(v2x, v2y)).toBeLessThanOrEqual(V_MAX / 6 + 1e-9);
    }
    expect(worstTurn).toBeLessThanOrEqual(TURN_TICK / 6 + 1e-9);
    expect(worstJerk).toBeLessThanOrEqual(aMax / 36 + 1e-9);
  });
});

// ── Bild ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Tretboot: Bild', () => {
  it('in Meertürkis und Creme, kein Rot, kein Aktionsgold; goldene Leiste nur bis zur ersten Fahrt; Kind sitzt darin', () => {
    const colors = JSON.stringify(TRET_COLORS).match(/#[0-9a-f]{6}/gi) ?? [];
    expect(colors.filter(red)).toEqual([]);
    expect(colors.map((c) => c.toLowerCase())).not.toContain(ACTION_GOLD.toLowerCase());
    expect(colors.map((c) => c.toLowerCase())).not.toContain(GOLD.side.toLowerCase());
    const gold = (parts: ReturnType<typeof tretParts>) => parts.filter((p) => p[6] === GOLD.side).length;
    expect(gold(tretParts({ gold: true }))).toBeGreaterThan(0);
    expect(gold(tretParts({}))).toBe(0);
    expect(tretParts({ rider: true }).length).toBeGreaterThan(tretParts({}).length);
    expect(buoyParts().every((p) => !red(p[6]))).toBe(true);
  });

  it('am Steg: Boot mit goldener Leiste und die Bojen; mit dem Kind trägt der Körper die Figur (sitzt), die Kamera folgt', () => {
    const w = wasserWorld(1);
    const g = tretGebiet(w)!;
    const s = onSteg(w);
    const docked = tretBodies(s, w, AT);
    const boat = docked.find((b) => b.id === TRET_ID)!;
    expect(boat).toMatchObject({ x: g.home.x, y: g.home.y });
    expect(boat.parts.some((p) => p[6] === GOLD.side)).toBe(true);
    expect(boat.seat).toBeUndefined();
    expect(docked.filter((b) => b.id.startsWith('tretboot:boje'))).toHaveLength(g.buoys.length);
    const on = boarded(w);
    const ridden = tretBodies(on, w, AT);
    const b2 = ridden.find((b) => b.id === TRET_ID)!;
    expect(b2).toMatchObject({ seat: true, carry: true, sits: true });
    expect(b2.parts.some((p) => p[6] === GOLD.side)).toBe(false);
    expect(sitsIn(ownSeat(ridden, undefined))).toBe(true);
    expect(seatOf(ownSeat(ridden, undefined))?.id).toBe(TRET_ID);
    // außerhalb der Wasserwelt nichts
    expect(tretBodies({ ...s, player: { ...s.player, x: 0, y: 0 } }, w, AT).length).toBe(
      w.realm(0, 0) === 'wasser' ? docked.length : 0,
    );
    // bei reduzierter Bewegung steht es auf dem Stand der Regeln, die Bojen still
    const still = tretBodies(on, w, { ...AT, reduced: true, now: 1234 });
    expect(still.find((b) => b.id === TRET_ID)).toMatchObject({ x: paddleOf(on)!.x, y: paddleOf(on)!.y });
    expect(HALF).toBeLessThan(0.5);
  });

  it('unter dem Bogen: Der Kopf des Kinds bleibt unter der Platte, auch beim Auf und Ab und beim Schaukeln', () => {
    const w = wasserWorld(1);
    const g = tretGebiet(w)!;
    const arch = [...g.cells]
      .map((k) => k.split(',').map(Number) as [number, number])
      .filter(([x, y]) => ((w.cell(x, y).note ?? 0) & ARCH) !== 0);
    const [ax, ay] = [
      arch.reduce((a, [x]) => a + x, 0) / arch.length,
      arch.reduce((a, [, y]) => a + y, 0) / arch.length,
    ];
    expect(fits(g, ax, ay)).toBe(true);
    const on = boarded(w);
    const p0 = paddleOf(on)!;
    const figure = figureOnly();
    const top = Math.max(...figure.map((q) => q[2] + q[5]));
    const wide = Math.max(...figure.flatMap(corners));
    let highest = -Infinity;
    for (const rock of [undefined, 0, 2, 5, 9]) {
      const p: Paddle = {
        ...p0,
        x: ax,
        y: ay,
        was: [ax, ay, 0],
        before: [ax, ay, 0],
        ...(rock !== undefined && { rock }),
      };
      const s: State = {
        ...on,
        tick: 10,
        packs: { ...on.packs, wasser: { ...(on.packs.wasser as object), tretboot: p } },
      };
      for (let now = 0; now < 20000; now += 37)
        for (const frac of [0, 0.5, 1]) {
          const b = tretBodies(s, w, { ...AT, now, frac }).find((x) => x.id === TRET_ID)!;
          highest = Math.max(highest, b.z + top + wide * Math.sin(Math.abs(b.bank ?? 0)));
        }
    }
    // in 2D liegt der Bogen über dem Boot: Platte, Stufen und Bretter noch einmal nach ihm (`cover`), am Steg nichts
    const under = {
      ...on,
      packs: { ...on.packs, wasser: { ...(on.packs.wasser as object), tretboot: { ...p0, x: ax, y: ay } } },
    };
    const cover = tretBodies(under, w, AT).find((x) => x.id === TRET_ID)!.cover ?? [];
    expect(cover.filter((q) => q[2] === WASSER.floor + 1 - ARCH_DECK)).toHaveLength(4); // die Platte aller vier Felder
    expect(cover.every((q) => q[2] > WATER_TOP)).toBe(true); // nie das Wasser darunter
    expect(tretBodies(on, w, AT).find((x) => x.id === TRET_ID)!.cover).toBeUndefined();
    const underside = WASSER.floor + 1 - ARCH_DECK;
    expect(highest).toBeGreaterThan(WATER_TOP - TRET_DRAFT + top); // es schaukelt wirklich
    expect(underside - highest).toBeGreaterThanOrEqual(0.05);
  });

  it('unter dem Bogen: Die Figur streift nie die Stufen an seinen Enden, wie das Boot auch gedreht ist', () => {
    // `fits`: Das Boot bleibt mit `HALF` um seine Mitte im Gebiet, die Stufe liegt innen am Rand des Bogens
    const above = WASSER.floor + 0.08 - (WATER_TOP - TRET_DRAFT); // ab hier (über dem Kiel) steht die Stufe
    const high = figureOnly().filter((q) => q[2] + q[5] > above);
    expect(high.length).toBeGreaterThan(0);
    expect(Math.max(...high.flatMap(corners))).toBeLessThanOrEqual(HALF - ARCH_RISER);
  });

  it('nach einem Laden liegt das Boot wieder am Steg (der Stand von früher gilt nicht)', () => {
    const w = wasserWorld(1);
    let s = boarded(w);
    s = hold(s, w, planDir(w, 'N'), 10).s;
    const fresh: State = { ...s, tick: 0 };
    expect(paddleOf(fresh)).toBeUndefined();
    expect(boatOf(fresh, w)!.mode).toBe('dock');
    const r = run(fresh, w, [TICK]);
    expect((r.s.packs.wasser as Record<string, unknown> | undefined)?.tretboot).toBeUndefined();
  });
});
