// Die Muschelrutsche am Rutschfelsen der Wasserwelt (#235 W7): Eintrag (nur bergab, Glitzi auf dem Schoß, Tempo wie
// die Dünenrutsche, keine feste Dauer, eigenes Signal), Lage in jeder Lage des Tors (Startplatz oben auf dem Felsen,
// Spirale um den Felsen auf dem gemeinsamen Bogen-Modul, Halbmesser mindestens 4 wie die Dünenrutsche, Landeplatz im
// Planschbecken; Treppe aus Felsstufen), begehbar ringsum (vom Bett erreicht man jedes Feld außer Fels und Rinne, über
// die Treppe den Startplatz, das ganze Planschbecken; das Ende der Rutsche ist begehbar; Stufen höchstens eins), das
// Planschbecken (`bath`, flaches Wasser auf Sand: begehbar, kein Wasser zum Schöpfen), die Form der Rinne, fahren (über
// die Treppe hinauf, hinab, im Becken aussteigen und herauslaufen, auch bei Druck), Glitzi (auf dem Schoß, landet nie
// auf dem Startplatz), Bild für Bild geschmeidig, Bild in 2D und 3D (dieselben Quader je Feld, Platten im Wechsel, kein
// Gold außer am Rand der Schale, Spritzringe nur im Becken) und Töne (nur der Platsch am Ende jeder Fahrt). Der gemeinsame
// Weg der Rutschen (mitwachsen-ride-slide.ts) trägt auch die Dünenrutsche: ihre Tests (worlds/sand/) bleiben grün.
// Bis W12 nur mit Schalter (`tryLive('wasser')`).
// Ganze Welten: Seeds 1–20 im tiefen Lauf (alle vier Lagen des Tors), sonst 1, 2, 3, 16; dazu 209 (die Wasserwelt neben dem Gang).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, animalId, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import {
  MUSCHEL_COLORS,
  SCHALE_SPARE,
  schaleParts,
} from '../../../../data/games/worlds/wasser/mitwachsen-muschelrutsche-model';
import { ROUND, bendFor, tightest } from '../../../../lib/games/bend';
import type { Dir } from '../../../../lib/games/front';
import { rideTicks } from '../../../../lib/games/ramp';
import { WASSER_MAP, mapColor } from '../../mitwachsen-map';
import { TAP_REACH, parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt } from '../../mitwachsen-ride-view';
import { vehiclesOf } from '../../mitwachsen-rider';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import {
  FAHRT_PACK,
  PACKS,
  WASSER_PACK,
  WOLKEN_PACK,
  reachable,
  seedRange,
  seedsFor,
  worldOf,
} from '../../test-worlds';
import { wasserField } from './mitwachsen-wasser-schwimmer';
import {
  DEPART_SLIDE,
  EASE,
  MUSCHELRUTSCHE,
  MUSCHEL_RUN,
  MUSCHEL_SPEC,
  muschelCells,
  muschelRoute,
  muschelrutsche,
} from './mitwachsen-wasser-rutsche';
import { BED, CORE, SLAB, WATER, inPool, slideLaid, stairSpots } from './mitwachsen-wasser-rutsche-place';
import {
  JUMP,
  MUSCHEL_DECOS,
  PLATSCH,
  SCHALE_ID,
  muschelBodies,
  muschelBoxes,
  muschelFx,
  splashBodies,
  troughOf,
} from './mitwachsen-wasser-rutsche-look';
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
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f / 2, f, f * 2, f * 4]);
const penta = (f: number) => PENTA.some((p) => Math.abs(p - f) < 0.05);
const wasserWorld = (seed: number) => worldOf(seed, [WASSER_PACK]);
const FOUR: readonly Point[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
/**
 * So viele Takte gleitet sie hinab mindestens und höchstens (Phase `go`; die Bahn ist in jeder Welt gleich, gemessen 88:
 * 8,8 s für 37 Felder Spirale, im Tempo der Dünenrutsche, die 12 Felder in 3,7 s gleitet)
 */
const TRIP = [82, 94] as const;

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

/** Wach mitten am Tag in der Wasserwelt, beim ersten Besuch, die Figur am Bett im Pfahlhaus */
function awake(w: World): State {
  const s0 = initialState(w);
  const [x, y] = w.homes.wasser.wake[0]!;
  return { ...s0, sleeping: false, wokeAt: -1000, tick: 5000, player: { x, y, dir: 's' } };
}

/** Das oberste Feld der Treppe gleich hinter dem Startplatz (in einer Linie mit dem Anfang der Rinne): Von dort steigt man ein */
function topOf(w: World): Point {
  const [a, b] = muschelCells(w) as [Point, Point];
  return [2 * a[0] - b[0], 2 * a[1] - b[1]];
}

/** Oben auf der Treppe vor dem Startplatz, zu ihm schauend, ohne Tiere ringsum */
function atTop(w: World, s = awake(w)): { s: State; dir: Dir } {
  const top = topOf(w);
  const dir = toward(top, muschelCells(w)[0]!);
  const animals = s.animals.filter((a) => cheb([a.x, a.y], top) > 12);
  return { s: { ...s, animals, player: { x: top[0], y: top[1], dir } }, dir };
}

/** In die Schale (`dir` von oben) und hinab, bis die Figur ausgestiegen ist; `took`: Takte unterwegs (Phase `go`) */
function slide(s: State, w: World, dir: Dir, press = false, rules = RULES): Run & { took: number } {
  let cur = run(s, w, [{ type: 'move', dir, fresh: true }], rules);
  const events = [...cur.events];
  let took = 0;
  for (let i = 0; i < 400 && (cur.s.ride || i === 0); i++) {
    const p = press && i > 22 && i % 3 === 0;
    if (cur.s.ride?.phase === 'go' && !p) took++;
    cur = run(cur.s, w, [p ? { type: 'move', dir: 'n', fresh: true } : TICK], rules);
    events.push(...cur.events);
  }
  return { s: cur.s, events, took };
}

/** Zu Fuß von der Figur nach `goal` (Breitensuche über begehbare Felder der Wasserwelt), Schritt für Schritt */
function walkTo(s: State, w: World, goal: Point): Run {
  const from: Point = [s.player.x, s.player.y];
  const prev = new Map<string, Point | null>([[key(from), null]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length && !prev.has(key(goal)); i++)
    for (const [dx, dy] of FOUR) {
      const here = queue[i]!;
      const n: Point = [here[0] + dx, here[1] + dy];
      const c = w.cell(...n);
      if (prev.has(key(n)) || c.solid || c.ground === 'water' || w.realm(...n) !== 'wasser') continue;
      if (c.h - w.cell(...here).h > 1) continue;
      if (c.deco === 'muschelrutsche') continue; // nicht über den Startplatz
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
  events.flatMap((e) => (e.type === 'ride' && e.id === MUSCHELRUTSCHE ? [e] : []));

/** Was nach der Fahrt hinab nicht stimmt: Ereignisse, Dauer, unten im Planschbecken, gemerkt */
function slideBad(w: World, done: Run & { took: number }): string[] {
  const bad: string[] = [];
  const ev = own(done.events).map((e) => e.what);
  for (const what of ['board', 'go', 'arrive', 'alight'] as const) if (!ev.includes(what)) bad.push(`ohne ${what}`);
  if (done.took < TRIP[0] || done.took > TRIP[1]) bad.push(`hinab ${done.took} Takte`);
  if (done.s.ride) bad.push('noch in der Schale');
  const end = muschelRoute(w)!.stops.out;
  const at: Point = [done.s.player.x, done.s.player.y];
  if (cheb(at, end) !== 1) bad.push('nicht neben dem Landeplatz');
  if (w.cell(...at).deco !== 'planschbecken') bad.push('nicht im Planschbecken');
  if (key(at) !== key(MUSCHEL_RUN.seats(w)[0]!)) bad.push('nicht gerade weiter');
  if (!ridden(done.s.packs, MUSCHELRUTSCHE)) bad.push('erste Fahrt nicht gemerkt');
  return bad;
}

/** Ein Farbton ist rot (Rot deutlich über Grün und Blau) */
const red = (col: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
  return r - Math.max(g, b) >= 90;
};

describe('Muschelrutsche: Eintrag', () => {
  it('nur bergab in der Wasserwelt, Glitzi sitzt mit; Tempo wie die Dünenrutsche, keine feste Dauer; Signal eindeutig, pentatonisch; im Paket; Glitzi lockt bis zur ersten Fahrt', () => {
    expect(MUSCHEL_SPEC).toMatchObject({ id: MUSCHELRUTSCHE, gate: 'wasser', slide: true, perch: true });
    expect(MUSCHEL_SPEC.pace).toBe(RIDES.find((r) => r.id === 'duenenrutsche')!.pace); // „das Tempo ist dasselbe“
    expect(MUSCHEL_SPEC.ticks[0]).toBeLessThan(10);
    expect(MUSCHEL_SPEC.out ?? MUSCHEL_SPEC.pennant ?? MUSCHEL_SPEC.loop ?? MUSCHEL_SPEC.ferry).toBeUndefined();
    expect(MUSCHEL_SPEC.signal).toEqual([261.63, 659.25, 783.99]); // C4 → E5 → G5, der Platsch
    expect(MUSCHEL_SPEC.signal.every(penta)).toBe(true);
    const signals = RIDES.map((r) => r.signal.join());
    expect(new Set(signals).size).toBe(signals.length);
    expect(vehiclesOf([pack]).map((v) => v.spec.id)).toEqual(['muschelboot', MUSCHELRUTSCHE, 'glasboot']); // dazu das Muschelboot (W10b) und das Glasbodenboot (W8)
    expect(pack.rules?.more).toContain(muschelrutsche);
    expect([EASE, DEPART_SLIDE]).toEqual([2, 10]); // wie die Dünenrutsche seit dem Review der Wüste
    const w = wasserWorld(1);
    const sight = pack.sights!.find((x) => x.id === `halt:${MUSCHELRUTSCHE}`)!;
    expect(sight.cells(w, awake(w))).toEqual([muschelCells(w)[0]]);
    expect(sight.done?.({ ...awake(w), packs: { fahrt: { muschelrutsche: { stage: 'offen' } } } })).toBe(true);
  });

  it('Farben: Rosa, Perlmutt, Fels und helles Türkis; kein Aktionsgold (Gold nur am Rand der Schale bis zur ersten Fahrt), kein Rot; Karte gleich', () => {
    const colors = Object.values(MUSCHEL_COLORS).flat();
    expect(colors.filter(red)).toEqual([]);
    expect(colors.map((c) => c.toLowerCase())).not.toContain(ACTION_GOLD.toLowerCase());
    const gold = (parts: ReturnType<typeof schaleParts>) => parts.filter((p) => p[6] === GOLD.side).length;
    expect(gold(schaleParts({ gold: true }))).toBe(3);
    expect(gold(schaleParts({}))).toBe(0);
    expect(gold(schaleParts({ rider: true }))).toBe(0);
    expect(schaleParts({ rider: true }).length).toBeGreaterThan(schaleParts({}).length); // das Kind sitzt darin
    // Glitzi größer als in der Dünenrutsche (0,48)
    expect(SCHALE_SPARE.scale).toBeGreaterThan(0.48);
    expect(WASSER_MAP).toMatchObject({
      rutsche: MUSCHEL_COLORS.plate[1],
      fels: MUSCHEL_COLORS.ledge[1],
      stufe: MUSCHEL_COLORS.stair[1],
      becken: MUSCHEL_COLORS.pool[1],
    });
  });
});

describe('Muschelrutsche: Lage', () => {
  it.each(SEEDS)(
    'Seed %i: vom Startplatz oben auf dem Rutschfelsen in einer Spirale um den Felsen ins Planschbecken; Startplatz begehbar, Rinne fest, Landeplatz im Becken; Treppe hinauf',
    (seed) => {
      const w = wasserWorld(seed);
      const path = muschelCells(w);
      const at = wasserField(w)!;
      expect(path.length, `Seed ${seed}`).toBeGreaterThan(30);
      expect(path).toEqual(slideLaid(at).path); // in jeder Lage dieselbe Form
      const bad: string[] = [];
      const last = path.length - 1;
      path.forEach((p, i) => {
        const c = w.cell(...p);
        if (w.realm(...p) !== 'wasser' || c.biome !== 'wasser') bad.push(`Feld ${i}: nicht in der Wasserwelt`);
        if (i < last && (c.solid !== i > 0 || c.deco !== 'muschelrutsche' || c.note !== i))
          bad.push(`Feld ${i}: keine Rinne`);
        if (i === last && (c.solid || c.deco !== 'planschbecken' || !c.bath || c.h !== WASSER.floor))
          bad.push('kein Landeplatz im Becken');
      });
      expect(w.cell(...path[0]!).h).toBe(WASSER.floor + WASSER.slide.top);
      // die Treppe: oben gleich hoch wie der Startplatz, je Stufe eins tiefer, die unterste eins über dem Strand
      const stair = stairSpots().map(([u, v]) => at(u, v));
      expect(key(stair[0]!)).toBe(key(topOf(w)));
      stair.forEach((p, k) =>
        expect(w.cell(...p)).toMatchObject({ deco: 'felsstufe', h: WASSER.floor + WASSER.slide.top - k, solid: false }),
      );
      // der Rutschfelsen: der Kern ist Fels, fest, mit Höhe im Bild
      const rock = at(...WASSER.slide.rock);
      expect(w.cell(...rock)).toMatchObject({ deco: 'rutschfels', solid: true });
      expect(w.cell(...rock).note!).toBeGreaterThan(25);
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++)
          if (Math.hypot(dx, dy) < CORE - 0.5) expect(w.cell(rock[0] + dx, rock[1] + dy).deco).toBe('rutschfels');
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it.each(SEEDS)(
    'Seed %i: begehbar ringsum: vom Bett erreicht man jedes begehbare Feld rings um den Felsen, über die Treppe den Startplatz, das ganze Planschbecken (das Ende der Rutsche) und die Plätze zum Aussteigen; Stufen höchstens eins',
    (seed) => {
      const w = wasserWorld(seed);
      const path = muschelCells(w);
      const reach = new Set(reachable(w, [], w.homes.wasser.wake[0]!).map(key));
      const rock = wasserField(w)!(...WASSER.slide.rock);
      const bad: string[] = [];
      for (let dy = -12; dy <= 12; dy++)
        for (let dx = -12; dx <= 12; dx++) {
          const p: Point = [rock[0] + dx, rock[1] + dy];
          const c = w.cell(...p);
          if (c.solid || c.ground === 'water' || w.realm(...p) !== 'wasser') continue;
          if (!reach.has(key(p))) bad.push(`nicht erreicht ${dx},${dy} (${c.deco ?? c.ground})`);
          // vom Startplatz und von den Seiten der Treppe springt man hinab (herunter geht immer); sonst höchstens eins
          if (c.deco === 'muschelrutsche' || c.deco === 'felsstufe') continue;
          for (const [ex, ey] of FOUR) {
            const n = w.cell(p[0] + ex, p[1] + ey);
            if (
              !n.solid &&
              n.ground !== 'water' &&
              !n.deco?.match(/^(muschelrutsche|felsstufe)$/) &&
              Math.abs(n.h - c.h) > 1
            )
              bad.push(`Stufe bei ${dx},${dy}`);
          }
        }
      // die Treppe hinauf: je Stufe höchstens eins, von unten vom Strand aus
      const stair = stairSpots().map(([u, v]) => wasserField(w)!(u, v));
      const foot = wasserField(w)!(
        WASSER.slide.stair.from[0] + WASSER.slide.top * WASSER.slide.stair.step[0],
        WASSER.slide.stair.from[1] + WASSER.slide.top * WASSER.slide.stair.step[1],
      );
      [...stair, foot].forEach((p, k, all) => {
        if (k > 0 && w.cell(...all[k - 1]!).h - w.cell(...p).h !== 1) bad.push(`Treppe Stufe ${k}`);
      });
      expect(w.cell(...foot)).toMatchObject({ h: WASSER.floor, solid: false });
      expect(reach.has(key(path[0]!))).toBe(true);
      expect(reach.has(key(path.at(-1)!))).toBe(true);
      expect(MUSCHEL_RUN.seats(w).length).toBeGreaterThanOrEqual(3);
      for (const p of MUSCHEL_RUN.seats(w)) expect(reach.has(key(p))).toBe(true);
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('das Planschbecken ist flaches Wasser auf dem Strand: begehbar, `bath`, kein Wasser zum Schöpfen (Boden Sand); ein Kreis', () => {
    const w = wasserWorld(1);
    const at = wasserField(w)!;
    const [u0, v0] = WASSER.slide.pool.at;
    const onSlide = new Set(muschelCells(w).slice(0, -1).map(key));
    let n = 0;
    for (let v = v0 - 4; v <= v0 + 4; v++)
      for (let u = u0 - 4; u <= u0 + 4; u++) {
        const p = at(Math.round(u), Math.round(v));
        const c = w.cell(...p);
        if (!inPool(Math.round(u), Math.round(v)) || onSlide.has(key(p))) continue; // die Rinne läuft hinein
        n++;
        expect(c).toMatchObject({ deco: 'planschbecken', bath: true, ground: 'sand', solid: false, h: WASSER.floor });
      }
    expect(n).toBeGreaterThanOrEqual(16);
    expect(mapColor(w.cell(...muschelCells(w).at(-1)!))).toBe(WASSER_MAP.becken);
  });

  it('ohne Wasserwelt gibt es keine Rutsche (keine Strecke, keine Körper)', () => {
    const w = worldOf(1, PACKS);
    expect(muschelCells(w)).toEqual([]);
    expect(muschelRoute(w)).toBeUndefined();
    expect(muschelBodies(initialState(w), w, AT)).toEqual([]);
    expect(troughOf(w).size).toBe(0);
  });
});

describe('Muschelrutsche auf dem Bogen', () => {
  it('eine Spirale um den Felsen auf dem gemeinsamen Bogen-Modul: Halbmesser mindestens 4 (wie die Dünenrutsche, Guard 3), fast eine ganze Drehung in eine Richtung, Felder unter dem Bogen, gerader Anfang', () => {
    const w = wasserWorld(1);
    const r = muschelRoute(w)!;
    const b = bendFor(r)!;
    expect(tightest(b.curve)).toBeGreaterThanOrEqual(4.5);
    expect(ROUND).toBe(3);
    let turned = 0;
    let back = 0;
    for (let s = 0.25; s <= b.curve.length; s += 0.25) {
      const [p, q] = [b.curve.at(s - 0.25).yaw, b.curve.at(s).yaw];
      const t = Math.atan2(Math.sin(q - p), Math.cos(q - p));
      turned += t;
      if (Math.sign(t) !== Math.sign(turned) && Math.abs(t) > 0.01) back++;
    }
    expect(Math.abs(turned)).toBeGreaterThan(Math.PI * 1.5); // „windet sich um den Felsen“
    expect(back).toBe(0); // immer in dieselbe Richtung
    const path = r.path;
    for (let i = 1; i < path.length; i++) expect(cheb(path[i]!, path[i - 1]!)).toBe(1);
    expect(new Set(path.map(key)).size).toBe(path.length);
    const [a, c] = [path[0]!, path[2]!];
    expect(Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1])).toBe(2); // die ersten Felder in einer Linie
    expect(path.map(key)).not.toContain(key(topOf(w)));
  });

  it('die Schale gleitet genau auf dem Bogen, mit stufenlosem Kurs', () => {
    const w = wasserWorld(1);
    const b = MUSCHEL_RUN.bend(w)!;
    for (const p of [0, 3.5, 12, 20.25, 30, 40]) {
      const m = MUSCHEL_RUN.poseAt(w, p);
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

describe('Muschelrutsche: Strecke und Form', () => {
  it('vom Startplatz (`home`) ins Becken (`out`); oben auf der Platte, unten auf dem Wasser, nie bergauf, nirgends steiler als 30°; ein Sims aus Fels trägt die Rinne; sichtbare Länge samt Höhe', () => {
    const w = wasserWorld(1);
    const r = muschelRoute(w)!;
    const path = muschelCells(w);
    expect(r.stops).toEqual({ home: path[0], out: path.at(-1) });
    expect(r.solo).toBe(true);
    expect(r.ease).toBe(EASE);
    expect(r.atop ?? r.deck ?? r.loop).toBeUndefined();
    const b = MUSCHEL_RUN.bend(w)!;
    const zAt = (s: number) => MUSCHEL_RUN.zAt(w, s);
    expect(zAt(0)).toBeCloseTo(WASSER.floor + WASSER.slide.top + SLAB, 9);
    expect(zAt(b.curve.length)).toBeCloseTo(WASSER.floor + WATER, 9);
    let steep = 0;
    for (let s = 0.05; s <= b.curve.length; s += 0.05) {
      const d = zAt(s - 0.05) - zAt(s);
      expect(d).toBeGreaterThanOrEqual(-1e-12);
      steep = Math.max(steep, d / 0.05);
    }
    expect(steep).toBeLessThan(Math.tan(Math.PI / 6));
    expect(steep).toBeGreaterThan(0.1);
    path.slice(1, -1).forEach((p, k) => {
      const s = Math.min(b.curve.length, b.arcs[k + 1]! + 0.5);
      const h = w.cell(...p).h;
      expect(h === WASSER.floor || zAt(s) - h >= BED - 1e-9, `Feld ${k + 1}`).toBe(true);
      expect(zAt(s)).toBeGreaterThan(h);
    });
    expect(r.seen!.at(-1)!).toBeGreaterThan(b.arcs.at(-1)! - b.arcs[0]!);
    expect(r.seen!.every((v, i) => i === 0 || v >= r.seen![i - 1]!)).toBe(true);
    // keine feste Dauer: Die Fahrt nach ihrem Tempo bleibt weit unter der Grenze für Ausreißer (sonst kappte sie sie)
    expect(rideTicks(MUSCHEL_SPEC, r.seen!.at(-1)!)).toBeLessThanOrEqual(MUSCHEL_SPEC.ticks[1] * 0.75);
  });
});

describe('Muschelrutsche: fahren', () => {
  it.each(seedsFor(seedRange(1, 8), [1, 2, 16]))(
    'Seed %i: von oben in die Schale, um den Felsen, im Planschbecken aussteigen; auch bei Druck; die erste Fahrt gemerkt',
    (seed) => {
      const w = wasserWorld(seed);
      const a = atTop(w);
      const done = slide(run(a.s, w, [TICK]).s, w, a.dir, true);
      expect(slideBad(w, done), `Seed ${seed}`).toEqual([]);
    },
  );

  it('ganz vom Bett: über die Treppe hinauf, in die Schale, hinab, und aus dem Becken heraus an den Strand (kein Schwimmen)', () => {
    const w = wasserWorld(1);
    const s0 = awake(w);
    expect(parked(MUSCHEL_SPEC, muschelRoute(w)!, s0, w)?.end).toBe('home');
    const top = topOf(w);
    const there = walkTo(s0, w, top);
    expect(key([there.s.player.x, there.s.player.y])).toBe(key(top));
    expect(own(there.events)).toEqual([]); // zu Fuß hinauf klingt die Rutsche nicht
    const done = slide(there.s, w, toward(top, muschelCells(w)[0]!));
    expect(slideBad(w, done)).toEqual([]);
    // heraus: zu Fuß an ein Feld des Strands neben dem Becken
    const shore = [...MUSCHEL_RUN.seats(w), ...reachable(w, [], [done.s.player.x, done.s.player.y], 200)].find(
      (p) => !w.cell(...p).deco && w.cell(...p).ground === 'sand',
    )!;
    const out = walkTo(done.s, w, shore);
    expect(w.cell(out.s.player.x, out.s.player.y).deco).toBeNull();
    expect(own(out.events)).toEqual([]); // hinein- und herauslaufen ist still
  });

  it('in der ersten Sekunde wieder aussteigen; Antippen steigt ein (bis `TAP_REACH`); unterwegs steigt man nicht aus', () => {
    const w = wasserWorld(1);
    const a = atTop(w);
    let cur = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]);
    expect(cur.s.ride?.id).toBe(MUSCHELRUTSCHE);
    const back = toward(muschelCells(w)[0]!, topOf(w));
    cur = run(cur.s, w, [TICK, { type: 'move', dir: back, fresh: true }, TICK, TICK, TICK]);
    expect(cur.s.ride).toBeUndefined();
    // Antippen der Schale steigt ein, ein gehaltener Pfeil stupst nur an
    const tapped = run(a.s, w, [{ type: 'move', dir: a.dir, tap: true, ride: MUSCHELRUTSCHE }]);
    expect(tapped.s.ride?.id).toBe(MUSCHELRUTSCHE);
    const held = run(a.s, w, [{ type: 'move', dir: a.dir }]);
    expect(held.s.ride).toBeUndefined();
    expect(own(held.events).map((e) => e.what)).toEqual(['nudge']);
    const far = awake(w);
    expect(cheb([far.player.x, far.player.y], muschelCells(w)[0]!)).toBeGreaterThan(TAP_REACH);
    expect(run(far, w, [{ type: 'move', dir: 'n', tap: true, ride: MUSCHELRUTSCHE }]).s.ride).toBeUndefined();
    // unterwegs angetippt: Sie gleitet weiter bis ins Becken
    let on = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    for (let i = 0; i < 30; i++) on = run(on, w, [TICK]).s;
    expect(on.ride?.phase).toBe('go');
    const pos = on.ride!.pos;
    const tapOn = run(on, w, [{ type: 'move', dir: 'n', tap: true, ride: MUSCHELRUTSCHE }, TICK]);
    expect(tapOn.s.ride?.pos).toBeGreaterThan(pos);
    expect(tapOn.s.ride?.off).toBeUndefined();
  });

  it('unten antwortet sie still: gegen die Rinne stupst man an (Hüpfer, Herz) und bleibt stehen; ins Becken läuft man einfach hinein (kein Platsch)', () => {
    const w = wasserWorld(1);
    const path = muschelCells(w);
    const s0 = awake(w);
    // ein Feld neben der Rinne kurz vor dem Becken, auf dem man steht
    const i = path.length - 4;
    const side = FOUR.map(([dx, dy]): Point => [path[i]![0] + dx, path[i]![1] + dy]).find((p) => {
      const c = w.cell(...p);
      return !c.solid && !c.deco && c.ground !== 'water';
    })!;
    const s = { ...s0, animals: [], player: { x: side[0], y: side[1], dir: 's' as Dir } };
    const r = run(s, w, [{ type: 'move', dir: toward(side, path[i]!), fresh: true }, TICK]);
    expect(own(r.events).map((e) => e.what)).toContain('nudge');
    expect([r.s.player.x, r.s.player.y]).toEqual(side);
    // ins Becken: kein Ereignis der Rutsche
    const seat = MUSCHEL_RUN.seats(w).find((p) => w.cell(...p).deco === 'planschbecken')!;
    const from = FOUR.map(([dx, dy]): Point => [seat[0] + dx, seat[1] + dy]).find((p) => {
      const c = w.cell(...p);
      return !c.solid && !c.deco && c.ground === 'sand';
    });
    if (from) {
      const t = run({ ...s, player: { x: from[0], y: from[1], dir: 's' } }, w, [
        { type: 'move', dir: toward(from, seat), fresh: true },
        TICK,
      ]);
      expect([t.s.player.x, t.s.player.y]).toEqual(seat);
      expect(own(t.events)).toEqual([]);
    }
  });
});

describe('Muschelrutsche: Glitzi', () => {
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

  it('in der Schale sitzt er auf dem Schoß des Kinds (`aboard`, Platz `spare`) und rutscht mit; unten landet er wieder neben ihm; nie auf dem Startplatz', () => {
    const w = worldOf(1, [...PACKS, WOLKEN_PACK, WASSER_PACK]);
    const a = atTop(w);
    const start = muschelCells(w)[0]!;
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
    expect(cur.ride?.id).toBe(MUSCHELRUTSCHE);
    let going = 0;
    const bad: string[] = [];
    for (let i = 0; i < 160 && cur.ride; i++) {
      cur = run(cur, w, [TICK], GLITZI_RULES).s;
      if (cur.ride?.phase !== 'go') continue;
      going++;
      const g = glitzi(cur);
      const body = muschelBodies(cur, w, AT)[0]!;
      if (!g?.aboard || !g.aloft) bad.push(`Takt ${i}: Glitzi nicht in der Schale`);
      if (body.spare !== SCHALE_SPARE || !body.seat) bad.push(`Takt ${i}: kein Platz`);
    }
    expect(bad).toEqual([]);
    expect(going).toBeGreaterThanOrEqual(TRIP[0]);
    const after = run(cur, w, [TICK, TICK, TICK], GLITZI_RULES).s;
    expect(glitzi(after)!.aboard).toBeUndefined();
    expect(cheb([glitzi(after)!.x, glitzi(after)!.y], [after.player.x, after.player.y])).toBeLessThanOrEqual(2);
  });
});

describe('Muschelrutsche: Bild', () => {
  /** In die Schale und je Takt vier Bilder (alle 25 ms) der Schale abtasten, bis die Figur ausgestiegen ist */
  function frames(w: World, s: State, dir: Dir, reduced = false) {
    let cur = run(s, w, [{ type: 'move', dir, fresh: true }]).s;
    const out: { x: number; y: number; z: number; yaw?: number; go: boolean }[] = [];
    for (let k = 0; k < 200 && cur.ride; k++) {
      for (const frac of [0, 0.25, 0.5, 0.75]) {
        const b = muschelBodies(cur, w, { ...AT, now: k * 100 + frac * 100, frac, reduced }).find(
          (x) => x.id === SCHALE_ID,
        )!;
        out.push({ x: b.x, y: b.y, z: b.z, yaw: b.yaw, go: cur.ride.phase === 'go' });
      }
      cur = run(cur, w, [TICK]).s;
    }
    return { frames: out, s: cur };
  }

  it('Bild für Bild (wie die Dünenrutsche): hinab ohne Sprung und ohne Ruck, stufenlos, Kurs ohne Ruck, nur bergab', () => {
    const w = wasserWorld(1);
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
    const w = wasserWorld(1);
    const a = atTop(w);
    const { frames: all } = frames(w, run(a.s, w, [TICK]).s, a.dir, true);
    const going = all.filter((f) => f.go);
    const spots = new Set(going.map((f) => `${f.x.toFixed(4)},${f.y.toFixed(4)}`));
    expect(spots.size).toBeLessThanOrEqual(Math.ceil(muschelCells(w).length / JUMP) + 1);
    expect(going.every((f) => f.yaw === undefined)).toBe(true);
  });

  it('die Schale: oben auf der Platte mit goldenem Rand bis zur ersten Fahrt, dann ohne; unterwegs mit dem Kind (Sitz, die Kamera folgt in 2D); in einer anderen Gegend nicht zu sehen', () => {
    const w = wasserWorld(1);
    const a = atTop(w);
    const first = muschelBodies(a.s, w, AT).find((b) => b.id === SCHALE_ID)!;
    expect(first.parts.some((p) => p[6] === GOLD.side)).toBe(true);
    expect(first.z).toBeCloseTo(WASSER.floor + WASSER.slide.top + SLAB, 6);
    const after = { ...a.s, packs: { fahrt: { muschelrutsche: { stage: 'offen' as const } } } };
    expect(muschelBodies(after, w, AT)[0]!.parts.some((p) => p[6] === GOLD.side)).toBe(false);
    const riding = run(a.s, w, [{ type: 'move', dir: a.dir, fresh: true }]).s;
    expect(muschelBodies(riding, w, AT)[0]).toMatchObject({ seat: true, rise: true });
    const away = { ...a.s, player: { x: 0, y: 0, dir: 's' as Dir } };
    expect(muschelBodies(away, w, AT)).toEqual([]);
  });

  it.each(seedsFor(seedRange(1, 4), [1, 16]))(
    'Seed %i: 2D und 3D zeichnen dieselben Quader; jedes Stück der Rinne in seinem Feld, Platten im Wechsel rosa und hell, auf der Kurve der Fahrt; kein Gold',
    (seed) => {
      const w = wasserWorld(seed);
      const path = muschelCells(w);
      const bad: string[] = [];
      for (const d of MUSCHEL_DECOS) expect(view.decos[d] === view3d.decos[d], d).toBe(true);
      const colors = new Set<string>();
      path.slice(1, -1).forEach((p, i) => {
        const boxes = muschelBoxes(w, w.cell(...p), ...p) ?? [];
        if (!boxes.length) bad.push(`Feld ${i + 1}: leer`);
        for (const [x, y, , bw, bd, , side] of boxes) {
          colors.add(side);
          if (x < p[0] - 0.01 || y < p[1] - 0.01 || x + bw > p[0] + 1.01 || y + bd > p[1] + 1.01)
            bad.push(`Feld ${i + 1}: Stück außerhalb`);
        }
      });
      expect(colors.has(MUSCHEL_COLORS.plate[0])).toBe(true);
      expect(colors.has(MUSCHEL_COLORS.plateLight[0])).toBe(true);
      expect(colors.has(MUSCHEL_COLORS.lip[0])).toBe(true);
      expect(colors.has(MUSCHEL_COLORS.ledge[0])).toBe(true);
      expect(colors.has(GOLD.side)).toBe(false);
      // die Platten liegen auf der Höhe der Kurve: Oberseite so hoch wie die Rinne an ihrer Stelle
      const b = MUSCHEL_RUN.bend(w)!;
      const tops = [...troughOf(w).values()]
        .flat()
        .filter((bx) => bx[6] === MUSCHEL_COLORS.plate[0])
        .map((bx) => bx[2] + bx[5]);
      expect(Math.max(...tops)).toBeLessThanOrEqual(MUSCHEL_RUN.zAt(w, 0) + 0.05);
      expect(Math.min(...tops)).toBeGreaterThanOrEqual(MUSCHEL_RUN.zAt(w, b.curve.length) - 0.05);
      // der Sims bleibt unter dem Boden der Rinne in seinem Feld, auch in Kurven (keine Sockel daneben)
      const plate = new Set<string>([MUSCHEL_COLORS.plate[0], MUSCHEL_COLORS.plateLight[0]]);
      for (const [k, list] of troughOf(w)) {
        const floor = list.filter((bx) => plate.has(bx[6]));
        const [x0, y0] = [Math.min(...floor.map((bx) => bx[0])), Math.min(...floor.map((bx) => bx[1]))];
        const x1 = Math.max(...floor.map((bx) => bx[0] + bx[3]));
        const y1 = Math.max(...floor.map((bx) => bx[1] + bx[4]));
        for (const [x, y, , bw, bd, , side] of list)
          if (side === MUSCHEL_COLORS.ledge[0] && (x < x0 || y < y0 || x + bw > x1 + 1e-9 || y + bd > y1 + 1e-9))
            bad.push(`${k}: Sims neben der Rinne`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );

  it('der Rutschfelsen: runde Felsen wie im Riff (drei Lagen, nach oben schmaler), je Feld verschieden hoch, alle unter dem Startplatz', () => {
    const w = wasserWorld(1);
    const rock = wasserField(w)!(...WASSER.slide.rock);
    const heights = new Set<number>();
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const [x, y] = [rock[0] + dx, rock[1] + dy];
        const c = w.cell(x, y);
        if (c.deco !== 'rutschfels') continue;
        const boxes = muschelBoxes(w, c, x, y)!;
        expect(boxes.map((bx) => bx[3])).toEqual([...boxes.map((bx) => bx[3])].sort((a, b) => b - a));
        expect(boxes).toHaveLength(3);
        expect(boxes.every((bx) => bx[8] === 'see')).toBe(true);
        const top = Math.max(...boxes.map((bx) => bx[2] + bx[5]));
        expect(top).toBeLessThan(WASSER.floor + WASSER.slide.top);
        heights.add(Math.round(top * 10));
      }
    expect(heights.size).toBeGreaterThan(8);
  });

  it('Spritzringe um die Füße nur im Planschbecken (nicht während der Fahrt); bei reduzierter Bewegung still', () => {
    const w = wasserWorld(1);
    const seat = MUSCHEL_RUN.seats(w).find((p) => w.cell(...p).deco === 'planschbecken')!;
    const s = { ...awake(w), player: { x: seat[0], y: seat[1], dir: 's' as Dir } };
    const rings = splashBodies(s, w, { ...AT, now: 100 });
    expect(rings.length).toBeGreaterThanOrEqual(6);
    for (const r of rings) expect(Math.hypot(r.x - seat[0], r.y - seat[1])).toBeLessThan(0.5);
    const later = splashBodies(s, w, { ...AT, now: 900 });
    expect(later[0]!.x).not.toBeCloseTo(rings[0]!.x, 4);
    const still = [0, 900].map((now) => splashBodies(s, w, { ...AT, now, reduced: true })[0]!.x);
    expect(still[0]).toBeCloseTo(still[1]!, 9);
    expect(splashBodies(awake(w), w, AT)).toEqual([]);
  });

  it('die Dinge der Rutsche zeichnet die Wasserwelt in 2D und 3D', () => {
    for (const d of MUSCHEL_DECOS) {
      expect(view.decos[d], d).toBeDefined();
      expect(view3d.decos[d], d).toBeDefined();
    }
  });
});

describe('Muschelrutsche: Töne', () => {
  const at = (what: Parameters<typeof muschelFx>[0]['what']) =>
    muschelFx({ type: 'ride', what, id: MUSCHELRUTSCHE, x: 0, y: 0 });

  it('ein einziger Ton, der Platsch beim Ankommen im Becken: leises Rauschen, C4 sinkt, zwei leise Tropfen E5 und G5; dabei steigen Blasen auf; alles andere still', () => {
    expect(at('arrive')!.score).toBe(PLATSCH);
    expect(at('arrive')!.burst?.length).toBeGreaterThan(0);
    const tones = PLATSCH.filter((t) => t[2] === 'sine');
    expect(tones.map((t) => t[0])).toEqual(MUSCHEL_SPEC.signal);
    for (const [f] of tones) expect(penta(f)).toBe(true);
    for (const [, len, , gain] of PLATSCH) {
      expect(gain).toBeLessThanOrEqual(0.06);
      expect(len).toBeLessThanOrEqual(0.5);
    }
    for (const what of ['board', 'go', 'wave', 'alight', 'nudge', 'leave', 'shoo', 'stop', 'snore'] as const)
      expect(at(what)!.score, what).toEqual([]);
    expect(muschelFx({ type: 'ride', what: 'arrive', id: 'duenenrutsche', x: 0, y: 0 })).toBeUndefined();
    expect(
      view.rideFx?.({ type: 'ride', what: 'arrive', id: MUSCHELRUTSCHE, x: 0, y: 0 }, undefined as never)?.score,
    ).toBe(PLATSCH);
  });

  it('eine ganze Fahrt: ein Platsch am Ende, unterwegs still (nichts im Takt), auch bei Druck', () => {
    const w = wasserWorld(1);
    const a = atTop(w);
    const done = slide(run(a.s, w, [TICK]).s, w, a.dir, true);
    const sounding = own(done.events).filter((e) => (muschelFx(e)?.score.length ?? 0) > 0);
    expect(sounding.map((e) => e.what)).toEqual(['arrive']);
  });
});
