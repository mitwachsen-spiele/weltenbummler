// Das Glasbodenboot der Wasserwelt (#235 W8): Eintrag (Schleife mit Halten wie die Dattelbahn, schwimmt, Glitzi auf dem
// Sonnendach, Tempo wie Zug und Schlitten, keine feste Dauer, eigenes Signal), die Runde in jeder Lage des Tors (um den
// Möwenfelsen, nie über die Brücke und nie um die Insel, nur über freiem Wasser, ein halbes Feld vom Ufer, drei Halte an
// den Enden von langem Steg, Inselsteg und Buchtsteg), der Möwenfelsen, kein Schwimmer zu nah, das Bild (Boot am Halt, goldene Leiste bis zur ersten Fahrt, Dach über
// dem Kind durchscheinend, das Fenster unter Wasser nur mit dem Kind an Bord, weich auf und zu, nur über freiem Wasser,
// darin Grund, Fische, die Seekuh und das leuchtende Wesen) und die Töne (Glocke nur, wenn es zum wartenden Kind kommt).
// Fahren mit der echten Fahr-Engine, Bild für Bild und Glitzi: src/scripts/games/mitwachsen-glasboot.test.ts.
// Bis W12 nur mit Schalter (`tryLive('wasser')`).
// Ganze Welten: Seeds 1–20 im tiefen Lauf (alle vier Lagen des Tors), sonst 1, 2, 3, 16; dazu 209 (neben dem Gang).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { BOOT_COLORS, beingParts, bootParts } from '../../../../data/games/worlds/wasser/mitwachsen-glasboot-model';
import { arcOfBend, bendFor, tightest, type Bend } from '../../../../lib/games/bend';
import { rideTicks } from '../../../../lib/games/ramp';
import { WASSER_MAP, mapColor } from '../../mitwachsen-map';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { TAP_REACH, haltsOf } from '../../mitwachsen-ride-kit';
import type { RideAt } from '../../mitwachsen-ride-view';
import { vehiclesOf, type RideRoute } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { WATER_TOP, standHeight, type World } from '../../mitwachsen-world';
import { FAHRT_PACK, WASSER_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { islandAt, wasserPlan } from './mitwachsen-wasser';
import {
  BOOT_EASE,
  BOOT_HALTS,
  BOOT_SPEC,
  GLASBOOT,
  bootRoute,
  bootStops,
  glasboot,
  openWater,
} from './mitwachsen-wasser-boot';
import { ROCK_H, bootLaid, rockSpots } from './mitwachsen-wasser-boot-place';
import {
  BELL,
  BOOT_ID,
  JUMP,
  ROCK_DOME,
  ROUND_IN,
  WINDOW,
  bootBodies,
  bootFx,
  bootScores,
  floorOf,
  openOf,
  rockBoxes,
  rockDeco,
  signal,
  windowBodies,
} from './mitwachsen-wasser-boot-look';
import { wasserField } from './mitwachsen-wasser-schwimmer';
import { DRIFT } from './mitwachsen-wasser-schwimmer-look';
import { view3d } from './view-3d';
import { pack } from '.';

const view = pack.view!;

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));

/** Seeds 1–20 im tiefen Lauf, sonst je eine Lage des Tors; dazu 209 (die Wasserwelt liegt dort neben dem Gang) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 2, 3, 16]), 209])];
const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: readonly number[], b: readonly number[]) => Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!));
const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f / 2, f, f * 2, f * 4]);
const penta = (f: number) => PENTA.some((p) => Math.abs(p - f) < 0.05);
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
const FOUR: readonly Point[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const red = (col: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
  return r - Math.max(g, b) >= 90;
};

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
function until(cur: Run, w: World, done: (s: State) => boolean, limit = 3000, rules = RULES): Run {
  const events = [...cur.events];
  let s = cur.s;
  for (let i = 0; i < limit && !done(s); i++) {
    const r = run(s, w, [TICK], rules);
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

/** Länge der Runde (Felder) */
const cellsOf = (r: RideRoute) => r.path.length - 1;

/** Liegt (x, y) im Vieleck `poly` (Strahl nach rechts)? */
function inside(poly: readonly { x: number; y: number }[], x: number, y: number): boolean {
  let on = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = [poly[i]!, poly[j]!];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) on = !on;
  }
  return on;
}

/** Punkte der Runde alle `step` Felder längs des Bogens */
const samples = (b: Bend, step = 0.1) =>
  Array.from({ length: Math.ceil(b.curve.length / step) + 1 }, (_, i) =>
    b.curve.at(Math.min(b.curve.length, i * step)),
  );

// ── Eintrag ─────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Glasbodenboot: Eintrag', () => {
  it('eine Schleife mit Halten in der Wasserwelt, immer da, Glitzi sitzt mit; Tempo wie Zug und Schlitten, keine feste Dauer; Signal eindeutig, pentatonisch; im Paket; Glitzi lockt bis zur ersten Fahrt', () => {
    expect(BOOT_SPEC).toMatchObject({ id: GLASBOOT, gate: 'wasser', loop: true, always: true, perch: true, pace: 0.8 });
    expect(BOOT_SPEC.signal).toHaveLength(3);
    expect(BOOT_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(vehiclesOf([pack]).map((v) => v.spec.id)).toEqual(['muschelboot', 'muschelrutsche', GLASBOOT]); // W10b davor
    expect(pack.rules?.more).toContain(glasboot);
    const w = wasserWorld(1);
    const sight = pack.sights!.find((x) => x.id === `halt:${GLASBOOT}`)!;
    const s = onSteg(w, 'lang');
    expect(sight.cells(w, s)).toEqual([bootStops(w)[0]!.seat]);
    expect(sight.done?.({ ...s, packs: { fahrt: { glasboot: { stage: 'offen' } } } })).toBe(true);
    // keine feste Dauer: eine Runde braucht weit weniger Takte als die Grenze
    const r = bootRoute(w)!;
    expect(rideTicks(BOOT_SPEC, cellsOf(r))).toBeLessThan(BOOT_SPEC.ticks[1] * 0.5);
  });

  it('Farben: Weiß, Meertürkis, Holz und helles, klares Wasser; kein Rot, kein Aktionsgold (Gold nur an der Leiste bis zur ersten Fahrt); Karte des Felsens', () => {
    const colors = JSON.stringify(BOOT_COLORS).match(/#[0-9a-f]{6}/gi) ?? [];
    expect(colors.length).toBeGreaterThan(20);
    expect(colors.filter(red)).toEqual([]);
    expect(colors.map((c) => c.toLowerCase())).not.toContain(ACTION_GOLD.toLowerCase());
    expect(colors.map((c) => c.toLowerCase())).not.toContain(GOLD.side.toLowerCase());
    const gold = (parts: ReturnType<typeof bootParts>) => parts.filter((p) => p[6] === GOLD.side).length;
    expect(gold(bootParts({ gold: true }))).toBe(2);
    expect(gold(bootParts({}))).toBe(0);
    expect(gold(bootParts({ rider: true }))).toBe(0);
    expect(bootParts({ rider: true }).length).toBeGreaterThan(bootParts({}).length); // das Kind sitzt darin
    expect(bootParts({ roofless: true }).length).toBeLessThan(bootParts({}).length);
    // das Wesen leuchtet, nichts daran ist dunkel außer Augen und Lächeln
    expect(beingParts().some((p) => p[9]?.halo)).toBe(true);
    const w = wasserWorld(1);
    const [x, y] = wasserField(w)!(...WASSER.boot.rock.at);
    expect(mapColor(w.cell(x, y))).toBe(WASSER_MAP.fels);
  });
});

// ── Die Runde ─────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Glasbodenboot: die Runde', () => {
  it('im Grundriss: um den Möwenfelsen, nicht um die Insel, nur über dem See, ein halbes Feld vom Ufer außer am Halt; Bögen mindestens 3', () => {
    const plan = wasserPlan();
    const laid = bootLaid((u, v) => [u, v]);
    expect(laid.path[0]).toEqual(laid.path.at(-1));
    expect(tightest(laid.curve)).toBeGreaterThanOrEqual(2.99);
    const poly = samples({ curve: laid.curve, arcs: laid.arcs }, 0.25);
    expect(inside(poly, ...WASSER.boot.rock.at)).toBe(true); // um den Möwenfelsen
    expect(inside(poly, ...WASSER.island.at)).toBe(false); // nicht um die Insel: So kreuzt sie nie den Weg auf die Insel
    const rock = new Set(rockSpots().map(key));
    for (const p of laid.path) {
      const c = plan.get(key(p));
      expect(c?.kind, key(p)).toBe('water');
      expect(c?.grass, key(p)).toBeUndefined();
      expect(rock.has(key(p)), key(p)).toBe(false);
    }
    // Abstand zu allem, was nicht freies Wasser ist (Ufer, Planken, Brücke, Fels, so rund, wie er gezeichnet ist):
    // mindestens ein halbes Feld; weniger als 0,7 nur am Halt, wo es am Steg anlegt
    const blocked = [...plan.values()].filter((c) => c.kind !== 'water' || c.grass || rock.has(key([c.u, c.v])));
    const seats = Object.values(WASSER.boot.halts);
    const tight: string[] = [];
    for (const q of poly) {
      let best = Infinity;
      for (const c of blocked) {
        const half = rock.has(key([c.u, c.v])) ? 0.5 - ROUND_IN : 0.5; // der Fels tritt zum Wasser zurück
        const d = Math.hypot(Math.max(0, Math.abs(q.x - c.u) - half), Math.max(0, Math.abs(q.y - c.v) - half));
        best = Math.min(best, d);
      }
      const halt = seats.some(([u, v]) => Math.hypot(q.x - u, q.y - v) < 2.5);
      if (best < 0.49 || (best < 0.7 && !halt)) tight.push(`${q.x.toFixed(1)},${q.y.toFixed(1)}: ${best.toFixed(2)}`);
    }
    expect(tight).toEqual([]);
    // die Brücke liegt ganz westlich der Insel, die Runde ganz östlich
    expect(Math.min(...poly.map((q) => q.x))).toBeGreaterThan(WASSER.bridge.x1 + 1);
    expect(poly.every((q) => !islandAt(Math.round(q.x), Math.round(q.y)))).toBe(true);
  });

  it('drei Halte an den Enden der Stege, je ein Sitz auf dem Wasser gleich neben der Planke am Ende; mindestens 8 Felder auseinander', () => {
    const plan = wasserPlan();
    const laid = bootLaid((u, v) => [u, v]);
    const at = Object.fromEntries(
      BOOT_HALTS.map((h) => [
        h,
        laid.path.findIndex((p, i) => (h === 'lang' ? i === 0 : i > 0) && key(p) === key(WASSER.boot.halts[h])),
      ]),
    );
    expect(at.lang).toBe(0);
    expect(at.insel).toBeGreaterThan(0);
    expect(at.bucht).toBeGreaterThan(at.insel!);
    const len = laid.path.length - 1;
    expect([at.insel! - at.lang!, at.bucht! - at.insel!, len - at.bucht!].every((d) => d >= 8)).toBe(true);
    for (const h of BOOT_HALTS) {
      const [u, v] = WASSER.boot.halts[h];
      // neben einer Planke dieses Stegs, und zwar an seinem Ende (dort ist ringsum Wasser)
      const planks = FOUR.map(([du, dv]) => plan.get(key([u + du, v + dv]))).filter(
        (c) => c?.kind === 'steg' && c.steg === h,
      );
      expect(planks.length, h).toBeGreaterThan(0);
      const { x0, y0, x1, y1 } = WASSER.stegs[h];
      const p = planks[0]!;
      const end = h === 'lang' ? p.v === y1 : h === 'insel' ? p.u === x1 : p.u === x0;
      expect(end, h).toBe(true);
      expect(x0 <= p.u && p.u <= x1 && y0 <= p.v && p.v <= y1).toBe(true);
    }
  });

  it.each(SEEDS)(
    'Seed %i: die Runde liegt in der gebauten Welt auf freiem Wasser, drei Halte, der Möwenfelsen steht',
    (seed) => {
      const w = wasserWorld(seed);
      const r = bootRoute(w)!;
      expect(r).toBeDefined();
      expect(r.loop && r.air && r.solo).toBe(true);
      expect(r.path.every((p) => openWater(w, p))).toBe(true);
      expect(r.ease).toBe(BOOT_EASE);
      const stops = bootStops(w);
      expect(stops.map((s) => s.halt)).toEqual([...BOOT_HALTS]);
      expect(haltsOf(r)).toEqual(stops.map((s) => s.at));
      for (const s of stops) {
        expect(key(r.path[s.at]!)).toBe(key(s.seat));
        // aussteigen nur auf Planken dieses Stegs, die nächste gleich neben dem Sitz
        expect(cheb(s.planks[0]!, s.seat)).toBe(1);
        expect(FOUR.some(([dx, dy]) => key([s.seat[0] + dx, s.seat[1] + dy]) === key(s.planks[0]!))).toBe(true);
        for (const p of s.planks) {
          expect(w.cell(...p).deco).toBe('steg');
          expect(standHeight(w, [], ...p)).not.toBeNull();
        }
      }
      // Warteplätze am ersten Halt: Felder, auf denen man steht, nie Wasser
      expect(r.seats.home.length).toBeGreaterThan(0);
      expect(r.seats.home.every((p) => standHeight(w, [], ...p) !== null)).toBe(true);
      // der Möwenfelsen: fest, im Wasser, in der Mitte am höchsten
      const at = wasserField(w)!;
      const rock = rockSpots().map(([u, v]) => at(u, v));
      expect(rock).toHaveLength(9);
      for (const p of rock) {
        const c = w.cell(...p);
        expect(c).toMatchObject({ deco: 'moewenfels', solid: true, ground: 'water' });
      }
      expect(w.cell(...at(...WASSER.boot.rock.at)).note).toBe(Math.round(ROCK_H.top * 10));
    },
  );

  it('kein Schwimmer zu nah an der Runde: Boot und Schwimmer berühren sich nie; der Delfin vor dem langen Steg ist vom Boot aus in Treffweite', () => {
    const laid = bootLaid((u, v) => [u, v]);
    const poly = samples({ curve: laid.curve, arcs: laid.arcs }, 0.1);
    const near = (u: number, v: number) => Math.min(...poly.map((q) => Math.hypot(q.x - u, q.y - v)));
    for (const sp of ['seekuh', 'delfin'] as const)
      for (const [u, v] of WASSER.swimmers[sp])
        expect(near(u, v), `${sp} ${u},${v}`).toBeGreaterThan(DRIFT[sp].r + 1.5);
    expect(WASSER.swimmers.delfin.some(([u, v]) => near(u, v) <= WASSER.swimReach)).toBe(true);
  });
});

// ── Bild ────────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Glasbodenboot: Bild', () => {
  it('am Halt: das Boot auf dem Wasser, goldene Leiste bis zur ersten Fahrt; ohne die Figur in der Wasserwelt nicht', () => {
    const w = wasserWorld(1);
    const s = onSteg(w, 'lang');
    const [boat] = bootBodies(s, w, AT);
    expect(boat).toMatchObject({ id: BOOT_ID, foot: 0 });
    const seat = bootStops(w)[0]!.seat;
    expect(Math.hypot(boat!.x - seat[0], boat!.y - seat[1])).toBeLessThan(0.6);
    expect(boat!.parts.some((p) => p[6] === GOLD.side)).toBe(true);
    expect(boat!.z).toBeLessThan(0.8); // im Wasser
    const done = { ...s, packs: { fahrt: { glasboot: { stage: 'offen' } } } };
    expect(bootBodies(done, w, AT)[0]!.parts.some((p) => p[6] === GOLD.side)).toBe(false);
    // ohne das Fenster, ohne Dach als eigener Körper
    expect(bootBodies(s, w, AT)).toHaveLength(1);
    const away = { ...s, player: { x: 0, y: 0, dir: 's' as const } };
    expect(bootBodies(away, w, AT)).toEqual([]);
  });

  it('unterwegs mit dem Kind: das Dach durchscheinend über ihm, das Fenster unter Wasser öffnet sich weich, nur über freiem Wasser, am Rand durchscheinend; leer ohne Fenster', () => {
    const w = wasserWorld(1);
    const start = onSteg(w, 'lang');
    let cur = run(start, w, [{ type: 'move', dir: start.player.dir, fresh: true }]);
    cur = until(cur, w, (s) => (s.ride?.pos ?? 0) > 10);
    const s = cur.s;
    const bodies = bootBodies(s, w, { ...AT, now: 5000 });
    const roof = bodies.find((b) => b.id === `${BOOT_ID}:dach`)!;
    expect(roof.sheer).toBe(true);
    const cells = bodies.filter((b) => b.id.startsWith(`${GLASBOOT}:fenster:`));
    expect(cells.length).toBeGreaterThan(8);
    for (const b of cells) {
      expect(openWater(w, [Math.round(b.x), Math.round(b.y)])).toBe(true);
      expect(b.flat).toBe(true);
    }
    const boat = bodies.find((b) => b.id === BOOT_ID)!;
    const rim = cells.filter((b) => b.sheer);
    const core = cells.filter((b) => !b.sheer);
    expect(rim.length).toBeGreaterThan(0);
    expect(core.length).toBeGreaterThan(0);
    const dist = (b: { x: number; y: number }) => Math.hypot(b.x - boat.x, b.y - boat.y);
    expect(Math.max(...core.map(dist))).toBeLessThan(Math.min(...rim.map(dist)) + 1e-9);
    // weich: nach außen in zwei Stufen durchscheinender (erst Schleier, dann durchscheinend)
    const veil = rim.filter((b) => b.veil);
    const sheer = rim.filter((b) => !b.veil);
    expect([veil.length > 0, sheer.length > 0]).toEqual([true, true]);
    expect(Math.max(...veil.map(dist))).toBeLessThan(Math.min(...sheer.map(dist)) + 1e-9);
    // rund: Am Rand liegen Viertel der Felder, deren Mitte im Kreis liegt (kein Kreuz aus ganzen Feldern)
    const quarters = cells.filter((b) => b.key.endsWith(':viertel'));
    expect(quarters.length).toBeGreaterThan(8);
    expect(Math.max(...quarters.map(dist))).toBeLessThanOrEqual(WINDOW.r + 1e-9);
    for (const b of cells.filter((c) => !quarters.includes(c)))
      expect(dist(b) + Math.SQRT1_2).toBeLessThanOrEqual(WINDOW.r * WINDOW.veil + 1e-9);
    // auf offenem See: die Fläche des Fensters (ganze Felder 1, Viertel 1/4) nahe an der des Kreises
    const lake = bootRoute(w)!.path.find(([x, y]) => {
      for (let dy = -4; dy <= 4; dy++)
        for (let dx = -4; dx <= 4; dx++) if (!openWater(w, [x + dx, y + dy])) return false;
      return true;
    })!;
    const far = windowBodies(s, w, { ...AT, now: 5000 }, { x: lake[0] + 0.3, y: lake[1] + 0.1 }, s.ride!).filter((b) =>
      b.id.includes(':fenster:'),
    );
    const area = far.reduce((a, b) => a + (b.key.endsWith(':viertel') ? 0.25 : 1), 0);
    expect(Math.abs(area / (Math.PI * WINDOW.r ** 2) - 1)).toBeLessThan(0.15);
    // in 2D zuerst das Fenster, dann das Boot
    expect(bodies.findIndex((b) => b.id === BOOT_ID)).toBeGreaterThan(bodies.findIndex((b) => b === cells[0]));
    // weich auf und zu
    expect(openOf({ phase: 'seated', at: 100 }, 100, 0, false)).toBe(0);
    expect(openOf({ phase: 'go', at: 100 }, 100 + WINDOW.open / 2, 0, false)).toBeCloseTo(0.5);
    expect(openOf({ phase: 'go', at: 100 }, 100 + WINDOW.open * 2, 0, false)).toBe(1);
    expect(openOf({ phase: 'arrive', at: 300 }, 300 + WINDOW.open / 2, 0, false)).toBeCloseTo(0.5);
    expect(openOf({ phase: 'go', at: 100 }, 100, 0, true)).toBe(1); // reduziert: gleich offen
    // was auf dem Grund liegt, hängt nur am Feld
    expect(floorOf(3, 4)).toBe(floorOf(3, 4));
  });

  it('im Fenster: die Seekuh am Grund östlich des Möwenfelsens und das leuchtende Wesen an der Wasserfallbucht; bei reduzierter Bewegung still', () => {
    const w = wasserWorld(1);
    const r = bootRoute(w)!;
    const b = bendFor(r)!;
    const at = wasserField(w)!;
    const start = onSteg(w, 'lang');
    let cur = run(start, w, [{ type: 'move', dir: start.player.dir, fresh: true }]);
    let cow = false;
    let being = false;
    let still = true;
    for (let i = 0; i < 3000 && cur.s.ride; i++) {
      cur = run(cur.s, w, [TICK]);
      if (!cur.s.ride) break;
      const ids = bootBodies(cur.s, w, { ...AT, now: i * 100 }).map((x) => x.id);
      cow ||= ids.includes(`${GLASBOOT}:seekuh`);
      being ||= ids.includes(`${GLASBOOT}:wesen`);
      if (i % 40 === 0) {
        const a = bootBodies(cur.s, w, { ...AT, now: 0, reduced: true }).filter((x) => x.id.includes('fisch'));
        const c = bootBodies(cur.s, w, { ...AT, now: 9000, reduced: true }).filter((x) => x.id.includes('fisch'));
        still &&= JSON.stringify(a.map((x) => [x.x, x.y])) === JSON.stringify(c.map((x) => [x.x, x.y]));
      }
    }
    expect([cow, being, still]).toEqual([true, true, true]);
    // das Wesen ist am Halt am Buchtsteg zu sehen
    const bucht = bootStops(w).find((s) => s.halt === 'bucht')!;
    const p = b.curve.at(arcOfBend(b, bucht.at));
    const [bx, by] = at(...WASSER.boot.being);
    expect(Math.hypot(p.x - bx, p.y - by)).toBeLessThan(WINDOW.r - 0.3);
  });

  it('bei reduzierter Bewegung in festen Bildern, am Halt genau dort', () => {
    const w = wasserWorld(1);
    const start = onSteg(w, 'lang');
    let cur = run(start, w, [{ type: 'move', dir: start.player.dir, fresh: true }]);
    cur = until(cur, w, (s) => (s.ride?.pos ?? 0) > JUMP + 2);
    const r = bootRoute(w)!;
    const b = bendFor(r)!;
    const boat = bootBodies(cur.s, w, { ...AT, reduced: true }).find((x) => x.id === BOOT_ID)!;
    const q = b.curve.at(arcOfBend(b, Math.floor(cur.s.ride!.pos / JUMP) * JUMP));
    expect([boat.x, boat.y].map((v) => +v.toFixed(6))).toEqual([q.x, q.y].map((v) => +v.toFixed(6)));
    expect(boat.yaw).toBeUndefined();
  });

  it('der Möwenfelsen: in 2D und 3D dieselben Quader, über der Wasserlinie, rund statt eckig, ohne Rot', () => {
    const w = wasserWorld(1);
    const at = wasserField(w)!;
    expect(view.decos?.moewenfels).toBe(rockDeco);
    expect(view3d.decos?.moewenfels).toBe(rockDeco);
    for (const [u, v] of rockSpots()) {
      const [x, y] = at(u, v);
      const boxes = rockBoxes(w, w.cell(x, y), x, y);
      expect(boxes.length).toBeGreaterThan(3);
      expect(Math.max(...boxes.map((b) => b[2] + b[5]))).toBeGreaterThan(1.05);
      expect(boxes.flatMap((b) => [b[6], b[7]]).filter(red)).toEqual([]);
      // eine Ecke tritt zu zwei Seiten zurück, die Mitte zu keiner
      const [base] = boxes;
      const corner = u !== WASSER.boot.rock.at[0] && v !== WASSER.boot.rock.at[1];
      const middle = u === WASSER.boot.rock.at[0] && v === WASSER.boot.rock.at[1];
      if (corner) expect(base![3] * base![4]).toBeLessThan(0.6);
      if (middle) expect(base![3] * base![4]).toBeCloseTo(1);
    }
  });

  it('der Möwenfelsen ist ein Fels, nicht neun: Lagen ohne Spalt zum Nachbarn, in einem Ton, zur Mitte eine Kuppel, warmgrau', () => {
    const w = wasserWorld(1);
    const at = wasserField(w)!;
    const [cu, cv] = WASSER.boot.rock.at;
    // Höhe über der Mitte eines Felds
    const top = (u: number, v: number) => {
      const [x, y] = at(u, v);
      const [mx, my] = [x + 0.5, y + 0.5];
      const over = rockBoxes(w, w.cell(x, y), x, y).filter(
        (b) => b[0] <= mx && mx <= b[0] + b[3] && b[1] <= my && my <= b[1] + b[4],
      );
      return Math.max(...over.map((b) => b[2] + b[5]));
    };
    // eine Kuppel: Mitte höher als die Seiten, Seiten höher als die Ecken
    expect(top(cu, cv)).toBeCloseTo(ROCK_H.top);
    expect(top(cu + 1, cv)).toBeLessThan(top(cu, cv));
    expect(top(cu + 1, cv + 1)).toBeLessThan(top(cu + 1, cv));
    // je Lage: An jeder Seite zu einem Feld des Felsens reicht sie bis an die Kante (kein Spalt), dort hat der Nachbar
    // dieselbe Lage in derselben Höhe und demselben Ton
    const gaps: string[] = [];
    for (const [u, v] of rockSpots()) {
      const [x, y] = at(u, v);
      const layers = rockBoxes(w, w.cell(x, y), x, y).filter((b) => b[2] > WATER_TOP);
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ] as const) {
        if (w.cell(x + dx, y + dy).deco !== 'moewenfels') continue;
        const other = rockBoxes(w, w.cell(x + dx, y + dy), x + dx, y + dy).filter((b) => b[2] > WATER_TOP);
        for (const b of layers) {
          const edge = dx ? b[0] + b[3] : b[1] + b[4];
          if (Math.abs(edge - (dx ? x + 1 : y + 1)) > 1e-9) continue; // diese Lage endet vor der Kante (oben schmaler)
          const meets = other.some(
            (o) =>
              Math.abs(o[2] - b[2]) < 1e-9 &&
              Math.abs((dx ? o[0] : o[1]) - (dx ? x + 1 : y + 1)) < 1e-9 &&
              Math.abs((dx ? o[1] : o[0]) - (dx ? b[1] : b[0])) < 1e-9 &&
              Math.abs((dx ? o[4] : o[3]) - (dx ? b[4] : b[3])) < 1e-9 &&
              o[5] === b[5] &&
              o[6] === b[6] &&
              o[7] === b[7],
          );
          if (!meets) gaps.push(`${u},${v} → ${dx},${dy} bei ${b[2].toFixed(2)}`);
        }
      }
    }
    expect(gaps).toEqual([]);
    expect(ROCK_DOME.map(([, , h]) => h)).toEqual([...ROCK_DOME.map(([, , h]) => h)].sort((a, b) => a - b));
    // warmgrau, wärmer als die Kuppen des Riffs (mehr Rot als Blau), nicht fast weiß
    const [x, y] = at(cu, cv);
    for (const b of rockBoxes(w, w.cell(x, y), x, y).filter((q) => q[2] > WATER_TOP + 0.05)) {
      const [r, , bl] = [1, 3, 5].map((i) => parseInt(String(b[7]).slice(i, i + 2), 16));
      expect(r! - bl!).toBeGreaterThan(15);
      expect(r).toBeLessThan(0xd6);
    }
  });
});

// ── Töne ──────────────────────────────────────────────────────────────────────────────────────────────────────────────

describe('Glasbodenboot: Töne', () => {
  const ev = (what: RideEvent['what'], more: Partial<RideEvent> = {}): RideEvent => ({
    type: 'ride',
    what,
    id: GLASBOOT,
    x: 0,
    y: 0,
    ...more,
  });
  it('Signal beim Losfahren und Anstoßen; die Glocke nur, wenn es leer zum wartenden Kind kommt; am Halt unterwegs still; alles pentatonisch, leise, kurz', () => {
    expect(bootScores(ev('go'))).toEqual(signal());
    expect(bootScores(ev('nudge'))).toEqual(signal());
    expect(bootScores(ev('halt'), { ride: undefined, player: { x: 20, y: 0 } as never })).toEqual([]);
    expect(bootScores(ev('halt'), { ride: undefined, player: { x: TAP_REACH, y: 0 } as never })).toEqual([...BELL]);
    expect(bootScores(ev('halt'), { ride: {} as Ride, player: { x: 0, y: 1 } as never })).toEqual([]);
    expect(bootScores(ev('onward'))).toEqual([]);
    expect(bootFx(ev('go'))).toBeDefined();
    expect(bootFx({ ...ev('go'), id: 'dattelbahn' })).toBeUndefined();
    for (const what of ['go', 'board', 'arrive', 'leave', 'alight', 'snore'] as const)
      for (const [f, dur, , gain] of bootScores(ev(what))) {
        expect(penta(f), `${what} ${f}`).toBe(true);
        expect(dur).toBeLessThanOrEqual(0.5);
        expect(gain).toBeLessThanOrEqual(0.06);
      }
    for (const [f, , , gain] of BELL) expect([penta(f), gain <= 0.05]).toEqual([true, true]);
  });
});
