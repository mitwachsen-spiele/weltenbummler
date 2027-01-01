// Die Hutrutsche vom Weltenpilz ins Moospolster (#298 PZ8): Eintrag (nur bergab, Glitzi vorn im Blatt, Tempo wie die
// Dünenrutsche, keine feste Dauer, eigenes Signal), Lage in jeder Lage des Tors (Startplatz am Ostrand des Huts, über die
// Rampe eine Brücke mit Luft darunter, ein weiter Bogen mit Halbmesser mindestens 4 auf dem gemeinsamen Bogen-Modul, ein
// fester Rücken aus Moos, Landeplatz im Moospolster), begehbar ringsum (vom Bett erreicht man jedes Feld außer dem
// Moosrücken, die Rampe auch unter der Brücke, das ganze Moospolster, die Plätze zum Aussteigen), fahren (vom Hut ins
// Blatt, rund 4 bis 5 Sekunden hinab, im Moospolster aussteigen, auch bei Druck; von der Rampe unter dem Startplatz kein
// Einsteigen, nur die Kante), Glitzi (vorn im Blatt, landet nie auf dem Startplatz), Bild für Bild geschmeidig, Bild in 2D
// und 3D (dieselben Quader, Platten im Wechsel, über der Rampe ohne Rücken, kein Gold außer am Rand des Blatts bis zur
// ersten Fahrt, kein Rot) und Töne (nur das „pluff“ am Ende jeder Fahrt). Seit PZ15 ist der Schalter an; die Tests schalten ihn trotzdem ausdrücklich (`tryLive('pilze')`).
// Ganze Welten: Seeds 1–20 im tiefen Lauf (alle Lagen des Tors), sonst 1, 2, 3, 16; dazu 309 und 729 (dort rückt der
// Pilzwald die Grotte am weitesten, PZ0). Muster: worlds/wasser/mitwachsen-wasser-rutsche.test.ts (#235 W7).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, animalId, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { PILZE, PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { BLATT_COLORS, BLATT_SPARE, blattParts } from '../../../../data/games/worlds/pilze/mitwachsen-hutrutsche-model';
import { ROUND, bendFor, tightest } from '../../../../lib/games/bend';
import type { Dir } from '../../../../lib/games/front';
import { rideTicks } from '../../../../lib/games/ramp';
import { fineSinks, sinkOf } from '../../mitwachsen-fine-chunk-3d';
import { PILZE_MAP, mapColor } from '../../mitwachsen-map';
import { TAP_REACH, parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt } from '../../mitwachsen-ride-view';
import { vehiclesOf } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { FAHRT_PACK, PACKS, PILZE_PACK, WOLKEN_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { pilzField } from './mitwachsen-pilze-orte';
import { weltenpilzOf } from './mitwachsen-weltenpilz';
import {
  DEPART_SLIDE,
  EASE,
  HUTRUTSCHE,
  HUT_RUN,
  HUT_SPEC,
  hutCells,
  hutRoute,
  hutrutsche,
} from './mitwachsen-hutrutsche';
import { BED, HEADROOM, slideLaid } from './mitwachsen-hutrutsche-place';
import {
  BLATT_ID,
  HUTRUTSCHE_DECOS,
  JUMP,
  PLUFF,
  baeuscheOf,
  blattBodies,
  hutrutscheBoxes,
  hutrutscheFx,
  startBoxes,
  troughOf,
} from './mitwachsen-hutrutsche-look';
import { view3d } from './view-3d';
import { pack } from '.';

const view = pack.view!;

beforeAll(() => tryLive('pilze'));
afterAll(() => tryLive('pilze', false));

/** Seeds 1–20 im tiefen Lauf, sonst je eine Lage des Tors; dazu 309 und 729 (PZ0) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), [1, 2, 3, 16]), 309, 729])];
const RULES = [pack, FAHRT_PACK];
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f / 2, f, f * 2, f * 4]);
const penta = (f: number) => PENTA.some((p) => Math.abs(p - f) < 0.05);
const pilzWorld = (seed: number) => worldOf(seed, [PILZE_PACK]);
const FOUR: readonly Point[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
/**
 * So viele Takte gleitet es hinab mindestens und höchstens (Phase `go`; die Bahn ist in jeder Welt gleich, gemessen 41:
 * 4,1 s für 16 Felder Rinne vom Hut ins Moospolster, Konzept „etwa 4 bis 5 Sekunden“)
 */
const TRIP = [38, 46] as const;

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
const toward = (a: Point, b: Point): Dir => (b[0] > a[0] ? 'e' : b[0] < a[0] ? 'w' : b[1] > a[1] ? 's' : 'n');

/** Wach mitten am Tag im Pilzwald, beim ersten Besuch, die Figur am Pilzbett */
function awake(w: World): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.pilze.wake[0]!;
  return { ...s0, sleeping: false, wokeAt: -1000, tick: 5000, player: { x, y, dir: 's' } };
}

/** Das Feld des Huts gleich hinter dem Startplatz (in einer Linie mit dem Anfang der Rinne): Von dort steigt man ein */
function topOf(w: World): Point {
  const [a, b] = hutCells(w) as [Point, Point];
  return [2 * a[0] - b[0], 2 * a[1] - b[1]];
}

/** Oben auf dem Hut vor dem Startplatz, zu ihm schauend, ohne Tiere ringsum */
function atTop(w: World, s = awake(w)): { s: State; dir: Dir } {
  const top = topOf(w);
  const dir = toward(top, hutCells(w)[0]!);
  const animals = s.animals.filter((a) => cheb([a.x, a.y], top) > 12);
  return { s: { ...s, animals, player: { x: top[0], y: top[1], dir } }, dir };
}

/** Ins Blatt (`dir` vom Hut) und hinab, bis die Figur ausgestiegen ist; `took`: Takte unterwegs (Phase `go`) */
function slide(s: State, w: World, dir: Dir, press = false, rules = RULES): Run & { took: number } {
  let cur = run(s, w, [{ type: 'move', dir, fresh: true }], rules);
  const events = [...cur.events];
  let took = 0;
  for (let i = 0; i < 300 && (cur.s.ride || i === 0); i++) {
    const p = press && i > 22 && i % 3 === 0;
    if (cur.s.ride?.phase === 'go' && !p) took++;
    cur = run(cur.s, w, [p ? { type: 'move', dir: 'n', fresh: true } : TICK], rules);
    events.push(...cur.events);
  }
  return { s: cur.s, events, took };
}

/** Zu Fuß von der Figur nach `goal` (Breitensuche über begehbare Felder des Pilzwalds, Stufen höchstens eins) */
function walkTo(s: State, w: World, goal: Point): Run {
  const from: Point = [s.player.x, s.player.y];
  const start = key(hutCells(w)[0]!);
  const prev = new Map<string, Point | null>([[key(from), null]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length && !prev.has(key(goal)); i++)
    for (const [dx, dy] of FOUR) {
      const here = queue[i]!;
      const n: Point = [here[0] + dx, here[1] + dy];
      const c = w.cell(...n);
      if (prev.has(key(n)) || c.solid || c.ground === 'water' || w.realm(...n) !== 'pilze') continue;
      if (Math.abs(c.h - w.cell(...here).h) > 1 || key(n) === start) continue; // nicht über den Startplatz
      prev.set(key(n), here);
      queue.push(n);
    }
  const path: Point[] = [];
  for (let p: Point | null | undefined = goal; p; p = prev.get(key(p))) path.unshift(p);
  let cur: Run = { s: { ...s, animals: [] }, events: [] };
  for (let i = 1; i < path.length; i++) {
    const r = run(cur.s, w, [{ type: 'move', dir: toward(path[i - 1]!, path[i]!), fresh: true }, TICK, TICK]);
    cur = { s: r.s, events: [...cur.events, ...r.events] };
  }
  return cur;
}

const own = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'ride' && e.id === HUTRUTSCHE ? [e] : []));

/** Was nach der Fahrt hinab nicht stimmt: Ereignisse, Dauer, unten im Moospolster, gemerkt */
function slideBad(w: World, done: Run & { took: number }): string[] {
  const bad: string[] = [];
  const ev = own(done.events).map((e) => e.what);
  for (const what of ['board', 'go', 'arrive', 'alight'] as const) if (!ev.includes(what)) bad.push(`ohne ${what}`);
  if (done.took < TRIP[0] || done.took > TRIP[1]) bad.push(`hinab ${done.took} Takte`);
  if (done.s.ride) bad.push('noch im Blatt');
  const end = hutRoute(w)!.stops.out;
  const at: Point = [done.s.player.x, done.s.player.y];
  if (cheb(at, end) !== 1) bad.push('nicht neben dem Landeplatz');
  if (w.cell(...at).deco !== 'moospolster') bad.push('nicht im Moospolster');
  if (key(at) !== key(HUT_RUN.seats(w)[0]!)) bad.push('nicht gerade weiter');
  if (!ridden(done.s.packs, HUTRUTSCHE)) bad.push('erste Fahrt nicht gemerkt');
  return bad;
}

/**
 * Ein Farbton ist rot: kräftig und im Farbkreis näher als 15° an Rot (das Orange der Rinne liegt bei 20° bis 25°, wie die
 * orangen Glocken am Tanzkreis)
 */
const red = (col: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (hi !== r || hi - lo < 90) return false;
  const hue = (60 * (g - b)) / (hi - lo);
  return hue < 15 && hue > -15;
};

describe('Hutrutsche: Eintrag', () => {
  it('nur bergab im Pilzwald, Glitzi sitzt mit; Tempo wie die Dünenrutsche, keine feste Dauer; Signal eindeutig, pentatonisch; im Paket; Glitzi lockt bis zur ersten Fahrt', () => {
    expect(HUT_SPEC).toMatchObject({ id: HUTRUTSCHE, gate: 'pilze', slide: true, perch: true });
    expect(HUT_SPEC.pace).toBe(RIDES.find((r) => r.id === 'duenenrutsche')!.pace);
    expect(HUT_SPEC.ticks[0]).toBeLessThan(10);
    expect(HUT_SPEC.out ?? HUT_SPEC.pennant ?? HUT_SPEC.loop ?? HUT_SPEC.ferry).toBeUndefined();
    expect(HUT_SPEC.signal).toEqual([196, 293.66, 392]); // G3 → D4 → G4, das „pluff“
    expect(HUT_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    // Schnirkel (PZ10) davor, das Karussell (PZ9), die Schneckenbahn (#352 F5) und der Schirmchenflug (#352 F6) danach
    expect(vehiclesOf([pack]).map((v) => v.spec.id)).toEqual([
      'schnirkel',
      HUTRUTSCHE,
      'karussell',
      'schneckenbahn',
      'schirmchen',
    ]);
    expect(pack.rules?.more).toContain(hutrutsche);
    expect([EASE, DEPART_SLIDE]).toEqual([2, 10]); // wie Dünen- und Muschelrutsche
    const w = pilzWorld(1);
    const sight = pack.sights!.find((x) => x.id === `halt:${HUTRUTSCHE}`)!;
    expect(sight.cells(w, awake(w))).toEqual([hutCells(w)[0]]);
    expect(sight.done?.({ ...awake(w), packs: { fahrt: { hutrutsche: { stage: 'offen' } } } })).toBe(true);
  });

  it('Farben: Orange, Moos in Lila und ein grünes Blatt; kein Aktionsgold (Gold nur am Rand des Blatts bis zur ersten Fahrt), kein Rot; Karte gleich', () => {
    const colors = [...Object.values(PILZE_COLORS.rutsche).flat(), ...Object.values(BLATT_COLORS).flat()];
    expect(colors.filter(red)).toEqual([]);
    expect(colors.map((c) => c.toLowerCase())).not.toContain(ACTION_GOLD.toLowerCase());
    const gold = (parts: ReturnType<typeof blattParts>) => parts.filter((p) => p[6] === GOLD.side).length;
    expect(gold(blattParts({ gold: true }))).toBe(5);
    expect(gold(blattParts({}))).toBe(0);
    expect(gold(blattParts({ rider: true }))).toBe(0);
    expect(blattParts({ rider: true }).length).toBeGreaterThan(blattParts({}).length); // das Kind sitzt darin
    expect(BLATT_SPARE.scale).toBeGreaterThan(0.48); // Glitzi größer als in der Dünenrutsche
    expect(PILZE_MAP).toMatchObject({
      rutsche: PILZE_COLORS.rutsche.rinne[1],
      polster: PILZE_COLORS.rutsche.polster[1],
    });
  });
});

describe('Hutrutsche: Lage', () => {
  it.each(SEEDS)(
    'Seed %i: vom Ostrand des Huts über die Rampe (Brücke, darunter Luft) und auf einem Moosrücken ins Moospolster; Startplatz ein Feld des Huts',
    (seed) => {
      const w = pilzWorld(seed);
      const path = hutCells(w);
      const at = pilzField(w)!;
      expect(path.length, `Seed ${seed}`).toBeGreaterThan(12);
      expect(path).toEqual(slideLaid(at).path); // in jeder Lage dieselbe Form
      const bad: string[] = [];
      const last = path.length - 1;
      const hut = new Set(weltenpilzOf(w)!.cells.map(key));
      let bridge = 0;
      path.forEach((p, i) => {
        const c = w.cell(...p);
        if (w.realm(...p) !== 'pilze' || c.biome !== 'pilze') bad.push(`Feld ${i}: nicht im Pilzwald`);
        if (i === 0 && (!hut.has(key(p)) || c.solid || c.h !== PILZE.weltenpilz.hut.top)) bad.push('Startplatz');
        if (i > 0 && i < last) {
          if (c.deco !== 'hutrutsche' || c.note !== i) bad.push(`Feld ${i}: keine Rinne`);
          // über der Rampe: Erdpfad, begehbar, mit Luft bis unter die Rinne; sonst ein fester Rücken aus Moos
          const s = HUT_RUN.bend(w)!.arcs[i]!;
          if (!c.solid) {
            bridge++;
            if (c.ground !== 'path') bad.push(`Feld ${i}: Brücke nicht über der Rampe`);
            const low = Math.min(HUT_RUN.zAt(w, s - 0.5), HUT_RUN.zAt(w, s + 0.5)) - BED;
            if (low - c.h < HEADROOM) bad.push(`Feld ${i}: unter der Brücke nur ${(low - c.h).toFixed(2)}`);
          } else if (c.ground !== 'moss' || HUT_RUN.zAt(w, s + 0.5) - c.h < BED - 1e-9)
            bad.push(`Feld ${i}: Rücken ${c.ground} ${c.h}`);
        }
        if (i === last && (c.solid || c.deco !== 'moospolster' || c.h !== PILZE.floor))
          bad.push('kein Landeplatz im Moospolster');
      });
      expect(bridge, `Seed ${seed}: Brücke`).toBeGreaterThanOrEqual(1);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: begehbar ringsum: vom Bett erreicht man jedes begehbare Feld um die Rutsche, die Rampe auch unter der Brücke, den Startplatz, das ganze Moospolster und die Plätze zum Aussteigen',
    (seed) => {
      const w = pilzWorld(seed);
      const path = hutCells(w);
      const reach = new Set(reachable(w, [], w.homes.pilze.wake[0]!).map(key));
      const end = path.at(-1)!;
      const bad: string[] = [];
      for (let dy = -10; dy <= 10; dy++)
        for (let dx = -10; dx <= 10; dx++) {
          const p: Point = [end[0] + dx, end[1] + dy];
          const c = w.cell(...p);
          if (c.solid || c.ground === 'water' || w.realm(...p) !== 'pilze') continue;
          if (!reach.has(key(p))) bad.push(`nicht erreicht ${dx},${dy} (${c.deco ?? c.ground})`);
        }
      for (const p of path) if (!w.cell(...p).solid && !reach.has(key(p))) bad.push(`Bahn nicht erreicht ${key(p)}`);
      expect(reach.has(key(path[0]!))).toBe(true);
      expect(reach.has(key(end))).toBe(true);
      expect(HUT_RUN.seats(w).length).toBeGreaterThanOrEqual(3);
      for (const p of HUT_RUN.seats(w)) expect(reach.has(key(p))).toBe(true);
      // das Moospolster: ringsum begehbar, gleich hoch wie das Moos
      let pad = 0;
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const c = w.cell(end[0] + dx, end[1] + dy);
          if (c.deco !== 'moospolster') continue;
          pad++;
          expect(c).toMatchObject({ solid: false, h: PILZE.floor, ground: 'moss' });
        }
      expect(pad).toBeGreaterThanOrEqual(12);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('auf der Karte: die Rinne orange, das Moospolster hell; die Brücke über der Rampe bleibt begehbar (Stand auf der Rampe)', () => {
    const w = pilzWorld(1);
    const path = hutCells(w);
    expect(mapColor(w.cell(...path.at(-1)!))).toBe(PILZE_MAP.polster);
    expect(mapColor(w.cell(...path.at(-3)!))).toBe(PILZE_MAP.rutsche);
    for (const p of path.slice(1, -1).filter((q) => !w.cell(...q).solid))
      expect(standHeight(w, [], ...p)).toBe(w.cell(...p).h);
  });

  it('ohne Pilzwald gibt es keine Rutsche (keine Strecke, keine Körper)', () => {
    const w = worldOf(1, PACKS);
    expect(hutCells(w)).toEqual([]);
    expect(hutRoute(w)).toBeUndefined();
    expect(blattBodies(initialState(w), w, AT)).toEqual([]);
    expect(troughOf(w).size).toBe(0);
  });
});

describe('Hutrutsche auf dem Bogen', () => {
  it('ein weiter Bogen auf dem gemeinsamen Bogen-Modul: Halbmesser mindestens 4 (Konzept), in eine Richtung, Felder unter dem Bogen, gerader Anfang', () => {
    const w = pilzWorld(1);
    const r = hutRoute(w)!;
    const b = bendFor(r)!;
    expect(tightest(b.curve)).toBeGreaterThanOrEqual(4);
    expect(ROUND).toBe(3);
    let turned = 0;
    for (let s = 0.25; s <= b.curve.length; s += 0.25) {
      const [p, q] = [b.curve.at(s - 0.25).yaw, b.curve.at(s).yaw];
      turned += Math.atan2(Math.sin(q - p), Math.cos(q - p));
    }
    expect(Math.abs(turned)).toBeCloseTo(Math.PI / 2, 1); // von Osten nach Süden
    const path = r.path;
    for (let i = 1; i < path.length; i++) expect(cheb(path[i]!, path[i - 1]!)).toBe(1);
    expect(new Set(path.map(key)).size).toBe(path.length);
    const [a, c] = [path[0]!, path[2]!];
    expect(Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1])).toBe(2); // die ersten Felder in einer Linie
    expect(path.map(key)).not.toContain(key(topOf(w)));
  });

  it('das Blatt gleitet genau auf dem Bogen, mit stufenlosem Kurs', () => {
    const w = pilzWorld(1);
    const b = HUT_RUN.bend(w)!;
    for (const p of [0, 2.5, 6, 9.25, 13]) {
      const m = HUT_RUN.poseAt(w, p);
      let d = Infinity;
      for (let s = 0; s <= b.curve.length; s += 0.01) {
        const q = b.curve.at(s);
        d = Math.min(d, Math.hypot(q.x - m.x, q.y - m.y));
      }
      expect(d).toBeLessThan(0.02);
      expect(Number.isFinite(m.yaw)).toBe(true);
    }
  });
});

describe('Hutrutsche: Strecke und Form', () => {
  it('vom Startplatz (`home`) ins Moospolster (`out`); oben auf dem Polster des Startplatzes, unten auf dem Moospolster, nie bergauf, nirgends steiler als 30°; sichtbare Länge samt Höhe', () => {
    const w = pilzWorld(1);
    const r = hutRoute(w)!;
    const path = hutCells(w);
    expect(r.stops).toEqual({ home: path[0], out: path.at(-1) });
    expect(r.solo).toBe(true);
    expect(r.ease).toBe(EASE);
    expect(r.atop ?? r.deck ?? r.loop).toBeUndefined();
    const b = HUT_RUN.bend(w)!;
    const zAt = (s: number) => HUT_RUN.zAt(w, s);
    expect(zAt(0)).toBeCloseTo(PILZE.weltenpilz.hut.top + PILZE.rutsche.seat, 9);
    expect(zAt(b.curve.length)).toBeCloseTo(PILZE.floor + PILZE.rutsche.cushion, 9);
    let steep = 0;
    for (let s = 0.05; s <= b.curve.length; s += 0.05) {
      const d = zAt(s - 0.05) - zAt(s);
      expect(d).toBeGreaterThanOrEqual(-1e-12);
      steep = Math.max(steep, d / 0.05);
    }
    expect(steep).toBeLessThan(Math.tan(Math.PI / 6));
    expect(steep).toBeGreaterThan(0.1);
    expect(r.seen!.at(-1)!).toBeGreaterThan(b.arcs.at(-1)! - b.arcs[0]!);
    expect(r.seen!.every((v, i) => i === 0 || v >= r.seen![i - 1]!)).toBe(true);
    // keine feste Dauer: Die Fahrt nach ihrem Tempo bleibt weit unter der Grenze für Ausreißer (sonst kappte sie sie)
    expect(rideTicks(HUT_SPEC, r.seen!.at(-1)!)).toBeLessThanOrEqual(HUT_SPEC.ticks[1] * 0.75);
  });
});

describe('Hutrutsche: fahren', () => {
  it.each(seedsFor(seedRange(1, 8), [1, 2, 16]))(
    'Seed %i: vom Hut ins Blatt, hinab, im Moospolster aussteigen; auch bei Druck; die erste Fahrt gemerkt',
    (seed) => {
      const w = pilzWorld(seed);
      const a = atTop(w);
      const done = slide(run(a.s, w, [TICK]).s, w, a.dir, true);
      expect(slideBad(w, done), `Seed ${seed}`).toEqual([]);
    },
  );

  it('ganz vom Bett: die Rampe hinauf (unter der Brücke durch), auf dem Hut ins Blatt, hinab und aus dem Moospolster ins Moos', () => {
    const w = pilzWorld(1);
    const s0 = awake(w);
    expect(parked(HUT_SPEC, hutRoute(w)!, s0, w)?.end).toBe('home');
    const top = topOf(w);
    const there = walkTo(s0, w, top);
    expect(key([there.s.player.x, there.s.player.y])).toBe(key(top));
    expect(own(there.events)).toEqual([]); // zu Fuß hinauf klingt die Rutsche nicht
    const done = slide(there.s, w, toward(top, hutCells(w)[0]!));
    expect(slideBad(w, done)).toEqual([]);
    const moss = reachable(w, [], [done.s.player.x, done.s.player.y], 200).find(
      (p) => !w.cell(...p).deco && w.cell(...p).ground === 'moss',
    )!;
    const out = walkTo(done.s, w, moss);
    expect(w.cell(out.s.player.x, out.s.player.y).deco).toBeNull();
    expect(own(out.events)).toEqual([]); // hinein- und herauslaufen ist still
  });

  it('unter der Brücke geht man die Rampe weiter, still; von der Rampe unter dem Startplatz stößt man an die Kante des Huts und steigt nicht ein', () => {
    const w = pilzWorld(1);
    const path = hutCells(w);
    const bridge = path.slice(1, -1).filter((p) => !w.cell(...p).solid);
    const s0 = { ...awake(w), animals: [] };
    for (const p of bridge) {
      const from = FOUR.map(([dx, dy]): Point => [p[0] + dx, p[1] + dy]).find((q) => {
        const c = w.cell(...q);
        return (
          !c.solid && c.ground === 'path' && Math.abs(c.h - w.cell(...p).h) <= 1 && !path.some((x) => key(x) === key(q))
        );
      })!;
      const r = run({ ...s0, player: { x: from[0], y: from[1], dir: 's' } }, w, [
        { type: 'move', dir: toward(from, p), fresh: true },
        TICK,
      ]);
      expect([r.s.player.x, r.s.player.y]).toEqual(p);
      expect(own(r.events)).toEqual([]);
      expect(r.s.ride).toBeUndefined();
    }
    // vom ersten Feld der Brücke (zwei Stufen unter dem Hut) gegen den Startplatz: anstoßen, kein Blatt
    const under = path[1]!;
    expect(w.cell(...path[0]!).h - w.cell(...under).h).toBeGreaterThan(1);
    const r = run({ ...s0, player: { x: under[0], y: under[1], dir: 'w' } }, w, [
      { type: 'move', dir: toward(under, path[0]!), fresh: true },
      TICK,
    ]);
    expect(r.s.ride).toBeUndefined();
    expect([r.s.player.x, r.s.player.y]).toEqual(under);
    expect(r.events.some((e) => e.type === 'bump')).toBe(true);
  });

  it('in der ersten Sekunde wieder aussteigen; Antippen steigt ein (bis `TAP_REACH`); unterwegs steigt man nicht aus', () => {
    const w = pilzWorld(1);
    const a = atTop(w);
    let cur = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]);
    expect(cur.s.ride?.id).toBe(HUTRUTSCHE);
    const back = toward(hutCells(w)[0]!, topOf(w));
    cur = run(cur.s, w, [TICK, { type: 'move', dir: back, fresh: true }, TICK, TICK, TICK]);
    expect(cur.s.ride).toBeUndefined();
    const tapped = run(a.s, w, [{ type: 'move', dir: a.dir, tap: true, ride: HUTRUTSCHE }]);
    expect(tapped.s.ride?.id).toBe(HUTRUTSCHE);
    const held = run(a.s, w, [{ type: 'move', dir: a.dir }]);
    expect(held.s.ride).toBeUndefined();
    expect(own(held.events).map((e) => e.what)).toEqual(['nudge']);
    const far = awake(w);
    expect(cheb([far.player.x, far.player.y], hutCells(w)[0]!)).toBeGreaterThan(TAP_REACH);
    expect(run(far, w, [{ type: 'move', dir: 'n', tap: true, ride: HUTRUTSCHE }]).s.ride).toBeUndefined();
    let on = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    for (let i = 0; i < 20; i++) on = run(on, w, [TICK]).s;
    expect(on.ride?.phase).toBe('go');
    const pos = on.ride!.pos;
    const tapOn = run(on, w, [{ type: 'move', dir: 'n', tap: true, ride: HUTRUTSCHE }, TICK]);
    expect(tapOn.s.ride?.pos).toBeGreaterThan(pos);
    expect(tapOn.s.ride?.off).toBeUndefined();
  });

  it('unten antwortet sie still: gegen den Moosrücken stupst man an (Hüpfer, Herz) und bleibt stehen; ins Moospolster läuft man einfach hinein (kein „pluff“)', () => {
    const w = pilzWorld(1);
    const path = hutCells(w);
    const s0 = { ...awake(w), animals: [] };
    const i = path.length - 3;
    expect(w.cell(...path[i]!).solid).toBe(true);
    const side = FOUR.map(([dx, dy]): Point => [path[i]![0] + dx, path[i]![1] + dy]).find((p) => {
      const c = w.cell(...p);
      return !c.solid && c.ground === 'moss' && c.h === PILZE.floor;
    })!;
    const s = { ...s0, player: { x: side[0], y: side[1], dir: 's' as Dir } };
    const r = run(s, w, [{ type: 'move', dir: toward(side, path[i]!), fresh: true }, TICK]);
    expect(own(r.events).map((e) => e.what)).toContain('nudge');
    expect([r.s.player.x, r.s.player.y]).toEqual(side);
    const seat = HUT_RUN.seats(w).find((p) => w.cell(...p).deco === 'moospolster')!;
    const from = FOUR.map(([dx, dy]): Point => [seat[0] + dx, seat[1] + dy]).find((p) => {
      const c = w.cell(...p);
      return !c.solid && c.ground === 'moss' && !path.some((q) => key(q) === key(p));
    })!;
    const t = run({ ...s, player: { x: from[0], y: from[1], dir: 's' } }, w, [
      { type: 'move', dir: toward(from, seat), fresh: true },
      TICK,
    ]);
    expect([t.s.player.x, t.s.player.y]).toEqual(seat);
    expect(own(t.events)).toEqual([]);
  });
});

describe('Hutrutsche: Glitzi', () => {
  const GLITZI_RULES = [...PACKS, WOLKEN_PACK, pack];
  const DRACHE = animalId('wolken', 'drache');
  const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);
  const withGlitzi = (s: State, at: Point): State => ({
    ...s,
    openGates: [...new Set([...s.openGates, 'wolken' as const])],
    packs: { ...s.packs, fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } },
    animals: [
      ...s.animals,
      {
        id: DRACHE,
        species: 'drache',
        x: at[0],
        y: at[1],
        dir: 's',
        mode: 'herald',
        home: { kind: 'region', region: 'wolken' },
        realm: 'wolken',
        spawn: at,
        rest: 200,
        buddy: true,
        solo: true,
        aloft: true,
      } as unknown as State['animals'][number],
    ],
  });

  it('im Blatt sitzt er vorn (`aboard`, Platz `spare`) und rutscht mit; unten landet er wieder neben dem Kind; nie auf dem Startplatz', () => {
    const w = worldOf(1, [...PACKS, WOLKEN_PACK, PILZE_PACK]);
    const a = atTop(w);
    const start = hutCells(w)[0]!;
    let cur = run(withGlitzi(a.s, [a.s.player.x, a.s.player.y]), w, [TICK], GLITZI_RULES).s;
    const landed: string[] = [];
    for (let i = 0; i < 30; i++) {
      cur = run(cur, w, [TICK], GLITZI_RULES).s;
      const g = glitzi(cur)!;
      if (!g.aloft && g.x === start[0] && g.y === start[1]) landed.push(`Takt ${i}`);
    }
    expect(landed).toEqual([]);
    cur = { ...cur, player: { ...a.s.player } };
    cur = run(cur, w, [{ type: 'move', dir: a.dir, fresh: true }], GLITZI_RULES).s;
    expect(cur.ride?.id).toBe(HUTRUTSCHE);
    let going = 0;
    const bad: string[] = [];
    for (let i = 0; i < 120 && cur.ride; i++) {
      cur = run(cur, w, [TICK], GLITZI_RULES).s;
      if (cur.ride?.phase !== 'go') continue;
      going++;
      const g = glitzi(cur);
      const body = blattBodies(cur, w, AT)[0]!;
      if (!g?.aboard || !g.aloft) bad.push(`Takt ${i}: Glitzi nicht im Blatt`);
      if (body.spare !== BLATT_SPARE || !body.seat) bad.push(`Takt ${i}: kein Platz`);
    }
    expect(bad).toEqual([]);
    expect(going).toBeGreaterThanOrEqual(TRIP[0]);
    const after = run(cur, w, [TICK, TICK, TICK], GLITZI_RULES).s;
    expect(glitzi(after)!.aboard).toBeUndefined();
    expect(cheb([glitzi(after)!.x, glitzi(after)!.y], [after.player.x, after.player.y])).toBeLessThanOrEqual(2);
  });
});

describe('Hutrutsche: Bild', () => {
  /** Ins Blatt und je Takt vier Bilder (alle 25 ms) des Blatts abtasten, bis die Figur ausgestiegen ist */
  function frames(w: World, s: State, dir: Dir, reduced = false) {
    let cur = run(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const out: { x: number; y: number; z: number; yaw?: number; go: boolean }[] = [];
    for (let k = 0; k < 150 && cur.ride; k++) {
      for (const frac of [0, 0.25, 0.5, 0.75]) {
        const b = blattBodies(cur, w, { ...AT, now: k * 100 + frac * 100, frac, reduced }).find(
          (x) => x.id === BLATT_ID,
        )!;
        out.push({ x: b.x, y: b.y, z: b.z, yaw: b.yaw, go: cur.ride.phase === 'go' });
      }
      cur = run(cur, w, [TICK]).s;
    }
    return { frames: out, s: cur };
  }

  it('Bild für Bild (wie die Dünenrutsche): hinab ohne Sprung und ohne Ruck, stufenlos, Kurs ohne Ruck, nur bergab', () => {
    const w = pilzWorld(1);
    const a = atTop(w);
    const { frames: all } = frames(w, run(a.s, w, [TICK]).s, a.dir);
    const going = all.filter((f) => f.go);
    const steps = going.slice(1).map((f, i) => Math.hypot(f.x - going[i]!.x, f.y - going[i]!.y, f.z - going[i]!.z));
    expect(Math.max(...steps)).toBeLessThan(0.25);
    const jerk = steps.slice(1).map((d, i) => Math.abs(d - steps[i]!));
    expect(2 * Math.max(...jerk)).toBeLessThan(0.08);
    for (let i = 1; i < going.length; i++) expect(going[i]!.z).toBeLessThanOrEqual(going[i - 1]!.z + 1e-9);
    const turns = going
      .slice(1)
      .map((f, i) => Math.abs(Math.atan2(Math.sin(f.yaw! - going[i]!.yaw!), Math.cos(f.yaw! - going[i]!.yaw!))));
    expect(Math.max(...turns)).toBeLessThan(0.06); // je 25 ms (Guard: 0,12 je 50 ms)
  });

  it('bei reduzierter Bewegung in festen Bildern (alle `JUMP` Felder)', () => {
    const w = pilzWorld(1);
    const a = atTop(w);
    const { frames: all } = frames(w, run(a.s, w, [TICK]).s, a.dir, true);
    const going = all.filter((f) => f.go);
    const spots = new Set(going.map((f) => `${f.x.toFixed(4)},${f.y.toFixed(4)}`));
    expect(spots.size).toBeLessThanOrEqual(Math.ceil(hutCells(w).length / JUMP) + 1);
    expect(going.every((f) => f.yaw === undefined)).toBe(true);
  });

  it('das Blatt: oben auf dem Moospolster des Startplatzes mit goldenem Rand bis zur ersten Fahrt, dann ohne; unterwegs mit dem Kind (Sitz, die Kamera folgt in 2D); außerhalb des Pilzwalds nicht zu sehen', () => {
    const w = pilzWorld(1);
    const a = atTop(w);
    const first = blattBodies(a.s, w, AT).find((b) => b.id === BLATT_ID)!;
    expect(first.parts.some((p) => p[6] === GOLD.side)).toBe(true);
    expect(first.z).toBeCloseTo(PILZE.weltenpilz.hut.top + PILZE.rutsche.seat, 6);
    const after = { ...a.s, packs: { fahrt: { hutrutsche: { stage: 'offen' as const } } } };
    expect(blattBodies(after, w, AT)[0]!.parts.some((p) => p[6] === GOLD.side)).toBe(false);
    const riding = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    expect(blattBodies(riding, w, AT)[0]).toMatchObject({ seat: true, rise: true });
    const away = { ...a.s, player: { x: 0, y: 0, dir: 's' as Dir } };
    expect(blattBodies(away, w, AT)).toEqual([]);
    expect(view.bodies!(a.s, w, AT)).toContainEqual(first);
  });

  it('das Moospolster liest sich nicht wie ein Pflaster: je Feld eins bis drei gewölbte Bäusche verschiedener Größe, gestreut, im Feld innerhalb des Rands (Review PZ14)', () => {
    const w = pilzWorld(1);
    const pad: [number, number][] = [];
    const end = HUT_RUN.cells(w).at(-1)!;
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++)
        if (w.cell(end[0] + dx, end[1] + dy).deco === 'moospolster') pad.push([end[0] + dx, end[1] + dy]);
    expect(pad.length).toBeGreaterThanOrEqual(12);
    const lagen = new Set(pad.map((p) => JSON.stringify(baeuscheOf(...p))));
    expect(lagen.size).toBeGreaterThanOrEqual(3);
    const counts = new Set(pad.map((p) => baeuscheOf(...p).length));
    expect(counts.size).toBeGreaterThanOrEqual(2);
    for (const p of pad) {
      const c = w.cell(...p);
      const boxes = hutrutscheBoxes(w, c, ...p)!;
      const R = PILZE_COLORS.rutsche;
      const base = boxes.filter((b) => b[6] === R.kissen[0]);
      const domes = boxes.filter((b) => b[6] === R.kuppe[0]);
      expect(base).toHaveLength(baeuscheOf(...p).length);
      expect(domes).toHaveLength(baeuscheOf(...p).length);
      // im Feld; zu Nachbarn ohne Moospolster hinter dem Saum, sonst bis an den Rand (dort gehen sie ineinander über)
      const rim = ([dx, dy]: [number, number]) => (w.cell(p[0] + dx, p[1] + dy).deco === 'moospolster' ? 0 : 0.14);
      const eps = 1e-9;
      for (const [x, y, , bw, bd] of [...base, ...domes]) {
        expect(x).toBeGreaterThanOrEqual(p[0] + rim([-1, 0]) - eps);
        expect(y).toBeGreaterThanOrEqual(p[1] + rim([0, -1]) - eps);
        expect(x + bw).toBeLessThanOrEqual(p[0] + 1 - rim([1, 0]) + eps);
        expect(y + bd).toBeLessThanOrEqual(p[1] + 1 - rim([0, 1]) + eps);
        expect(Math.min(bw, bd)).toBeGreaterThan(0);
      }
      const inner = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ].every(([dx, dy]) => rim([dx!, dy!]) === 0);
      if (inner) {
        // kein Pflaster: große Bäusche (zusammen mindestens ein Drittel des Felds), mindestens einer bis an den Rand
        expect(base.reduce((a, b) => a + b[3] * b[4], 0)).toBeGreaterThanOrEqual(1 / 3);
        expect(
          base.some(
            ([x, y, , bw, bd]) =>
              x <= p[0] + eps || y <= p[1] + eps || x + bw >= p[0] + 1 - eps || y + bd >= p[1] + 1 - eps,
          ),
        ).toBe(true);
      }
      // gewölbt: auf jedem Bausch eine kleinere, höhere Kuppe
      for (const d of domes) {
        expect(d[2]).toBeCloseTo(base[0]![2] + base[0]![5], 5);
        expect(d[5]).toBeGreaterThan(base[0]![5]);
      }
    }
  });

  it('die Bäusche des Moospolsters haben keinen dunklen Saum: Seite so hell wie die Oberseite oder heller, die Kuppe heller als der Bausch, der Bausch heller als das Polster (Review PZ14)', () => {
    const R = PILZE_COLORS.rutsche;
    const lum = (hex: string) => [1, 3, 5].reduce((a, i) => a + parseInt(hex.slice(i, i + 2), 16), 0) / 3;
    for (const [side, top] of [R.kissen, R.kuppe]) {
      expect(lum(side)).toBeGreaterThanOrEqual(lum(top));
      expect(lum(side) - lum(top)).toBeLessThanOrEqual(12);
    }
    expect(lum(R.kissen[1])).toBeGreaterThan(lum(R.polster[1]));
    expect(lum(R.kuppe[1]) - lum(R.kissen[1])).toBeGreaterThanOrEqual(10);
  });

  it.each(seedsFor(seedRange(1, 4), [1, 16]))(
    'Seed %i: 2D und 3D zeichnen dieselben Quader; jedes Stück in seinem Feld, Platten im Wechsel orange und hell, auf der Kurve der Fahrt; über der Rampe kein Rücken; kein Gold, kein Rot',
    (seed) => {
      const w = pilzWorld(seed);
      const path = hutCells(w);
      const bad: string[] = [];
      const deco = { picked: {}, packs: {} } as never;
      const colors = new Set<string>();
      const C = PILZE_COLORS.rutsche;
      path.forEach((p, i) => {
        const c = w.cell(...p);
        const d = c.deco!;
        const a = view.decos[d]!(w, c, ...p, deco);
        expect(view3d.decos[d]!(w, c, ...p, deco), `Feld ${i}`).toEqual(a);
        const boxes = i === 0 ? startBoxes(w, c, ...p) : (hutrutscheBoxes(w, c, ...p) ?? []);
        if (!boxes.length) bad.push(`Feld ${i}: leer`);
        for (const bx of boxes) expect(a).toContainEqual(bx);
        for (const [x, y, , bw, bd, , side, top] of boxes) {
          colors.add(side).add(top);
          if (x < p[0] - 0.01 || y < p[1] - 0.01 || x + bw > p[0] + 1.01 || y + bd > p[1] + 1.01)
            bad.push(`Feld ${i}: Stück außerhalb`);
          if (!c.solid && i > 0 && side === C.ruecken[0]) bad.push(`Feld ${i}: Rücken über der Rampe`);
        }
      });
      for (const col of [C.rinne[0], C.rinneHell[0], C.rand[0], C.ruecken[0], C.polster[0]])
        expect(colors.has(col), col).toBe(true);
      expect(colors.has(GOLD.side)).toBe(false);
      expect([...colors].filter(red)).toEqual([]);
      // die Platten liegen auf der Höhe der Kurve
      const b = HUT_RUN.bend(w)!;
      const tops = [...troughOf(w).values()]
        .flat()
        .filter((bx) => bx[6] === C.rinne[0])
        .map((bx) => bx[2] + bx[5]);
      expect(Math.max(...tops)).toBeLessThanOrEqual(HUT_RUN.zAt(w, 0) + 0.05);
      expect(Math.min(...tops)).toBeGreaterThanOrEqual(HUT_RUN.zAt(w, b.curve.length) - 0.05);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(seedsFor(seedRange(1, 4), [1, 16]))(
    'Seed %i: Rinne und Rücken scheinen überall vor der Figur durch (`see`), auch über der Rampe und gleich danach: in 3D liegen sie in der Geometrie des Durchblicks',
    (seed) => {
      const w = pilzWorld(seed);
      const path = hutCells(w);
      const sinks = fineSinks();
      const bad: string[] = [];
      let bridge = 0;
      path.slice(1, -1).forEach((p, j) => {
        const c = w.cell(...p);
        const boxes = view3d.decos[c.deco!]!(w, c, ...p, { picked: {}, packs: {} } as never) ?? [];
        if (!c.solid) bridge++;
        // über der Rampe und auf dem Feld danach liegt die Rinne vor einer Figur auf der Rampe
        if (!boxes.length) bad.push(`Feld ${j + 1}: leer`);
        for (const bx of boxes)
          if (bx[8] !== 'see' || sinkOf(sinks, bx) !== sinks.see) bad.push(`Feld ${j + 1}: nicht durchscheinend`);
      });
      expect(bridge, `Seed ${seed}: Brücke`).toBeGreaterThanOrEqual(1);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('die Dinge der Rutsche zeichnet der Pilzwald in 2D und 3D', () => {
    for (const d of HUTRUTSCHE_DECOS) {
      expect(view.decos[d], d).toBeDefined();
      expect(view3d.decos[d], d).toBeDefined();
    }
  });
});

describe('Hutrutsche: Töne', () => {
  const at = (what: Parameters<typeof hutrutscheFx>[0]['what']) =>
    hutrutscheFx({ type: 'ride', what, id: HUTRUTSCHE, x: 0, y: 0 });

  it('ein einziger Ton, das „pluff“ beim Ankommen im Moospolster: dumpfes Rauschen, G3 sinkt, leise D4 und G4; dabei stieben Moosflocken auf; alles andere still', () => {
    expect(at('arrive')!.score).toBe(PLUFF);
    expect(at('arrive')!.burst?.length).toBeGreaterThan(0);
    const tones = PLUFF.filter((t) => t[2] === 'sine');
    expect(tones.map((t) => t[0])).toEqual(HUT_SPEC.signal);
    for (const [f] of tones) expect(penta(f)).toBe(true);
    for (const [, len, , gain] of PLUFF) {
      expect(gain).toBeLessThanOrEqual(0.06);
      expect(len).toBeLessThanOrEqual(0.5);
    }
    for (const what of ['board', 'go', 'wave', 'alight', 'nudge', 'leave', 'shoo', 'stop', 'snore'] as const)
      expect(at(what)!.score, what).toEqual([]);
    expect(hutrutscheFx({ type: 'ride', what: 'arrive', id: 'duenenrutsche', x: 0, y: 0 })).toBeUndefined();
    expect(view.rideFx?.({ type: 'ride', what: 'arrive', id: HUTRUTSCHE, x: 0, y: 0 }, undefined as never)?.score).toBe(
      PLUFF,
    );
  });

  it('eine ganze Fahrt: ein „pluff“ am Ende, unterwegs still (nichts im Takt), auch bei Druck', () => {
    const w = pilzWorld(1);
    const a = atTop(w);
    const done = slide(run(a.s, w, [TICK]).s, w, a.dir, true);
    const sounding = own(done.events).filter((e) => (hutrutscheFx(e)?.score.length ?? 0) > 0);
    expect(sounding.map((e) => e.what)).toEqual(['arrive']);
  });
});
