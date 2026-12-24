// Buddelstellen der Wüstenwelt (#217 Aufgabe 11b, Wunsch von Jonas): Grundriss (5 bis 7 feste Stellen auf freiem Sand,
// weit genug auseinander, nicht an Wegen von Fahrzeugen, nicht im Wasser, nicht an der Pyramide und nicht in der freien
// Stelle für ihr Inneres), gebaut in den Seeds der Stichprobe (da, vom Zeltbett zu Fuß erreichbar, keine Strecke von
// Dattelbahn, Rutsche oder Sandsegler daran), Regeln (Buddeln, Halten, ein Fund je Stelle, einmal je Spieltag, am
// nächsten wieder), Spielstand (`packs.sand.buddel`, `packs.sand.funde`: speichern, laden, alte und kaputte Stände),
// Hinführen, Töne (ein sanfter Ton je Fund, Pentatonik, leise), 10 Minuten Stille, Bild (Wellen, Loch, Fund, Zuwehen,
// still bei reduzierter Bewegung, kein Rot, kein Gold), kniende Figur und die Funde in der Leiste.
// Bis Aufgabe 14 nur mit Schalter (`tryLive('sand')`); die Welt des Kindes prüft mitwachsen-sand-live.test.ts.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, LOOK, figureParts, hangingArm, type Point } from '../../../../data/games/mitwachsen';
import { digFigure } from '../../../../data/games/mitwachsen-dig-figure';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { SAND, inBlock, pyramidBlock } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { BUDDEL, BUDDEL_COLORS, FUNDE } from '../../../../data/games/worlds/sand/mitwachsen-sand-buddel';
import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { loadWorld, newWorld, progressFrom, saveWorld, withProgress, type Store } from '../../mitwachsen-save';
import { SANDORT_SIGHT } from '../../mitwachsen-sight';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import { SAND_PACK, reachable, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { duneAt, inShape, pathAt, placeAt, sandPlan, waterAt } from './mitwachsen-sand';
import {
  BUDDEL_KEY,
  BUDDEL_SIGHT,
  FUNDE_KEY,
  buddelHold,
  dugOn,
  forgetBuddel,
  fundeOf,
  spotsOf,
  withDug,
} from './mitwachsen-sand-buddel';
import { FUND_NOTES, buddelBodies, buddelFinds, buddelPose, buddelScore } from './mitwachsen-sand-buddel-look';
import { slideSpots } from './mitwachsen-sand-rutsche-place';
import { seglerRoute } from './mitwachsen-segler';
import { forgetOrte } from './mitwachsen-sand-orte';
import { forgetFackeln } from './mitwachsen-sand-fackeln';
import { view } from './view-2d';

const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
/** Seeds 1–20 im tiefen Lauf (alle Lagen der Wüste), sonst die üblichen; dazu Seeds neben dem Gang und ohne Platz */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), 140, 320])];

let W: World;
beforeAll(() => {
  tryLive('sand');
  W = sandWorld(1);
});
afterAll(() => tryLive('sand', false));
beforeEach(() => {
  forgetBuddel();
  forgetOrte();
  forgetFackeln();
});

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, [SAND_PACK]);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const sandort = (events: readonly GameEvent[]) =>
  events.filter((e): e is Extract<PackEvent, { type: 'sandort' }> => e.type === 'sandort');
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => ({ type: 'tick' }) as const);

/** Wach am Tag in der Wüste, ohne Tiere im Weg */
function awake(w: World, more: Partial<State> = {}): State {
  const [x, y] = w.homes.sand.bed;
  return {
    ...initialState(w),
    animals: [],
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    dayStart: 4000,
    day: 3,
    player: { x, y: y + 1, dir: 's' },
    ...more,
  };
}

/** Ein Feld neben `p`, auf dem man steht (ohne Ding), und die Richtung von dort zu `p` */
function besideOf(w: World, p: Point): [Point, Dir] {
  for (const [d, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const from: Point = [p[0] - dx, p[1] - dy];
    if (standHeight(w, [], ...from) !== null && !w.cell(...from).deco) return [from, d];
  }
  throw new Error(`kein Platz neben ${key(p)}`);
}
/** Hinstellen neben `p` und darauf laufen */
function onto(s: State, w: World, p: Point): Run {
  const [from, dir] = besideOf(w, p);
  return run({ ...s, player: { x: from[0], y: from[1], dir } }, w, [{ type: 'move', dir, fresh: true }]);
}

/** Abstand eines Punkts von der Strecke a–b */
function segDist([u, v]: readonly [number, number], a: readonly [number, number], b: readonly [number, number]) {
  const [du, dv] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv || 1)));
  return Math.hypot(u - a[0] - t * du, v - a[1] - t * dv);
}

describe('Grundriss: Buddelstellen', () => {
  const plan = sandPlan();

  it('5 bis 7 feste Stellen, je ein begehbares Feld weichen Sands mit ihrer Nummer, ein Fund je Stelle', () => {
    expect(SAND.buddel.length).toBeGreaterThanOrEqual(5);
    expect(SAND.buddel.length).toBeLessThanOrEqual(7);
    expect(FUNDE).toHaveLength(SAND.buddel.length);
    expect(new Set(FUNDE.map((f) => f.id)).size).toBe(FUNDE.length);
    SAND.buddel.forEach((p, n) => expect(plan.get(key(p)), key(p)).toMatchObject({ kind: 'soft', note: n }));
  });

  it('auf freiem Sand: nicht auf Weg, Düne, Pflaster, im Wasser, an der Pyramide, in der freien Stelle oder einem Lieblingsort', () => {
    for (const p of SAND.buddel) {
      const [u, v] = p;
      expect(inShape(u, v), key(p)).toBe(true);
      expect(pathAt(u, v) || duneAt(u, v) || waterAt(u, v), key(p)).toBe(false);
      expect(inBlock(SAND.forecourt, u, v, 1), key(p)).toBe(false);
      expect(inBlock(pyramidBlock(), u, v, 2), key(p)).toBe(false); // nicht am Fuß der Pyramide
      expect(inBlock(SAND.inner, u, v, SAND.innerGap), key(p)).toBe(false); // nicht in der Stelle für das Innere
      expect(placeAt(u, v), key(p)).toBeUndefined(); // kein Lieblingsort einer Art
      expect(Math.hypot(u - SAND.bed[0], v - SAND.bed[1]), key(p)).toBeGreaterThan(SAND.home + 2); // nicht im Zuhause
    }
  });

  it('mindestens `buddelGap` Felder auseinander und ringsum begehbar', () => {
    const { buddel, buddelGap } = SAND;
    for (const [i, a] of buddel.entries())
      for (const b of buddel.slice(i + 1))
        expect(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])), `${key(a)} – ${key(b)}`).toBeGreaterThanOrEqual(
          buddelGap,
        );
    for (const [u, v] of buddel)
      for (const [du, dv] of Object.values(DIRS)) {
        const c = plan.get(key([u + du, v + dv]));
        expect(c && ['floor', 'path', 'dune', 'plaza'].includes(c.kind), key([u + du, v + dv])).toBe(true);
      }
  });

  it('nicht an den Wegen der Fahrzeuge: Bohlengleis der Dattelbahn, Rutsche, Halte', () => {
    const { loop } = SAND.bahn;
    for (const p of SAND.buddel) {
      for (let i = 1; i < loop.length; i++) expect(segDist(p, loop[i - 1]!, loop[i]!), key(p)).toBeGreaterThan(3);
      for (const s of slideSpots()) expect(Math.hypot(p[0] - s[0], p[1] - s[1]), key(p)).toBeGreaterThan(3);
      for (const s of Object.values(SAND.stops))
        expect(Math.hypot(p[0] - s[0], p[1] - s[1]), key(p)).toBeGreaterThan(3);
    }
  });
});

describe('gebaut: Buddelstellen in den Seeds', () => {
  it.each(SEEDS)('Seed %i: alle Stellen da, vom Zeltbett zu Fuß erreichbar, keine Strecke daran', (seed) => {
    const w = sandWorld(seed);
    const spots = spotsOf(w);
    expect(spots.map((p) => w.cell(...p).note)).toEqual(SAND.buddel.map((_, n) => n));
    const reach = new Set(reachable(w, [], w.homes.sand.wake[0]!).map(key));
    const route = seglerRoute(w);
    for (const p of spots) {
      const c = w.cell(...p);
      expect(c, key(p)).toMatchObject({ deco: 'buddelstelle', region: 'sand', solid: false, ground: 'sand' });
      expect(reach.has(key(p)), `Seed ${seed}: ${key(p)} nicht erreichbar`).toBe(true);
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const n = w.cell(p[0] + dx, p[1] + dy);
          expect(!!n.ride || n.deco === 'duenenrutsche' || n.deco === 'duenenkissen', key(p)).toBe(false);
          expect(route?.on.has(key([p[0] + dx, p[1] + dy])) ?? false, `Seed ${seed}: Segler an ${key(p)}`).toBe(false);
        }
    }
  });

  it.each(SEEDS)(
    'Seed %i: der runde Fleck (größer als ein Feld) liegt auf freiem, ebenem Sand: alle acht Nachbarn wie die Stelle',
    (seed) => {
      // der Fleck reicht ein Stück in die acht Nachbarfelder (#217 Aufgabe 11d): dort kein Weg, kein Pflaster, keine
      // Düne, kein Gleis, kein Wasser, keine Zierde und dieselbe Höhe, sonst schwebte er oder versänke
      const w = sandWorld(seed);
      for (const p of spotsOf(w)) {
        const c = w.cell(...p);
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const q: Point = [p[0] + dx, p[1] + dy];
            const n = w.cell(...q);
            const at = `Seed ${seed}: ${key(p)} → ${key(q)}`;
            expect(n.ground, at).toBe(c.ground);
            expect(Math.abs(n.h - c.h), at).toBeLessThanOrEqual(0.05);
            expect(n.deco, at).toBeNull();
            expect(!!n.ride || !!n.rail || !!n.trail || !!n.way || n.solid, at).toBe(false);
          }
      }
    },
  );
});

describe('Buddeln', () => {
  it('auf die Stelle laufen: die Figur buddelt, steht so lange, dann kommt ihr Fund einmal heraus', () => {
    const p = spotsOf(W)[0]!;
    let r = onto(awake(W), W, p);
    expect([r.s.player.x, r.s.player.y]).toEqual(p);
    expect(sandort(r.events).map((e) => [e.ort, e.n])).toEqual([['buddeln', 0]]);
    expect(buddelHold(r.s)).toBe(true);
    expect(buddelPose(r.s, 0, false)).toBeDefined();
    // solange gebuddelt wird, tut jeder Pfeil nichts
    const held = run(r.s, W, [{ type: 'move', dir: 'n', fresh: true }]);
    expect([held.s.player.x, held.s.player.y]).toEqual(p);
    r = run(held.s, W, ticks(BUDDEL.dig + 2));
    expect(sandort(r.events).map((e) => [e.ort, e.n])).toEqual([['fund', 0]]);
    expect(buddelHold(r.s)).toBe(false);
    expect(buddelPose(r.s, 0, false)).toBeUndefined();
    const more = run(r.s, W, ticks(BUDDEL.show + 20));
    expect(sandort(more.events)).toEqual([]); // nur ein Fund je Loch
  });

  it('gespeichert sofort: die Stelle am Spieltag, der Fund im Album; andere Einträge der Wüste bleiben', () => {
    const p = spotsOf(W)[3]!;
    const s = awake(W, { packs: { sand: { burg: 2 }, wald: { a: 1 } } });
    const r = onto(s, W, p);
    expect(r.s.packs).toEqual({
      sand: { burg: 2, [BUDDEL_KEY]: { tag: 3, heute: [3] }, [FUNDE_KEY]: [3] },
      wald: { a: 1 },
    });
  });

  it('am selben Spieltag stiebt nur still Sand, kein Fund; am nächsten Spieltag buddelt sie wieder', () => {
    const p = spotsOf(W)[1]!;
    let r = onto(awake(W), W, p);
    r = run(r.s, W, ticks(BUDDEL.dig + BUDDEL.show + 5));
    const again = onto(r.s, W, p);
    expect(sandort(again.events).map((e) => e.ort)).toEqual(['zu']);
    expect(buddelHold(again.s)).toBe(false);
    expect(buddelScore(sandort(again.events)[0]!)).toEqual([]); // still
    const later = run(again.s, W, ticks(BUDDEL.fill + 50));
    const tomorrow = onto({ ...later.s, day: later.s.day + 1 }, W, p);
    expect(sandort(tomorrow.events).map((e) => e.ort)).toEqual(['buddeln']);
    const done = run(tomorrow.s, W, ticks(BUDDEL.dig + 1));
    expect(sandort(done.events).map((e) => [e.ort, e.n])).toEqual([['fund', 1]]);
    expect([...fundeOf(done.s.packs)]).toEqual([1]); // der Fund zählt nur einmal
  });

  it('jede Stelle ihr eigener Fund', () => {
    let s = awake(W);
    const got: number[] = [];
    for (const p of spotsOf(W)) {
      const r = run(onto(s, W, p).s, W, ticks(BUDDEL.dig + 1));
      got.push(...sandort(r.events).flatMap((e) => (e.ort === 'fund' ? [e.n ?? -1] : [])));
      s = run(r.s, W, ticks(BUDDEL.show)).s;
    }
    expect(got).toEqual(SAND.buddel.map((_, n) => n));
    expect([...fundeOf(s.packs)]).toEqual(SAND.buddel.map((_, n) => n));
  });

  it('daneben laufen oder Ticks ohne Eingabe: nichts', () => {
    const r = run(awake(W), W, ticks(6000)); // 10 Minuten Stillstand am Zeltbett
    expect(sandort(r.events).filter((e) => ['buddeln', 'fund', 'zu'].includes(e.ort))).toEqual([]);
    expect(dugOn(r.s.packs, r.s.day).size).toBe(0);
  });
});

describe('Spielstand `packs.sand.buddel` und `packs.sand.funde`', () => {
  const memoryStore = (): Store => {
    const data = new Map<string, string>();
    return {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    };
  };

  it('Funde und gebuddelte Stellen überstehen Speichern und Laden; nach dem Schlafen wieder frei', () => {
    const store = memoryStore();
    let s = awake(W);
    for (const p of spotsOf(W).slice(0, 2)) s = run(onto(s, W, p).s, W, ticks(BUDDEL.dig + 1)).s;
    const saved = withProgress(newWorld('w', 1, 'Welt', 'Jonas'), progressOf(s));
    expect(saveWorld(store, saved)).toBe(true);
    const loaded = loadWorld(store, 'w')!;
    expect(loaded.packs.sand).toEqual({ [BUDDEL_KEY]: { tag: 3, heute: [0, 1] }, [FUNDE_KEY]: [0, 1] });
    forgetBuddel(); // neu geladen: kein Loch mehr im Gedächtnis
    const again = { ...awake(W), ...initialState(W, progressFrom(loaded)), animals: [], sleeping: false, day: 3 };
    expect([...fundeOf(again.packs)]).toEqual([0, 1]);
    expect([...dugOn(again.packs, 3)]).toEqual([0, 1]);
    const p0 = spotsOf(W)[0]!;
    const near = { ...again, player: { x: p0[0], y: p0[1] + 9, dir: 'n' as Dir } };
    // zugeweht: glatter Sand statt Wellen, kein Loch
    const keys = buddelBodies(near, W, AT).map((b) => b.key);
    expect(keys).toContain('sand:buddel:glatt');
    expect(keys.some((k) => k.startsWith('sand:loch'))).toBe(false);
    expect(sandort(onto(again, W, p0).events).map((e) => e.ort)).toEqual(['zu']);
    expect([...dugOn(again.packs, 4)]).toEqual([]); // am nächsten Spieltag wieder frei
  });

  it('alte Stände ohne Eintrag: nichts gefunden, nichts gebuddelt; Kaputtes fällt weg, andere Einträge bleiben', () => {
    expect([...fundeOf({})]).toEqual([]);
    expect([...dugOn({}, 0)]).toEqual([]);
    expect([...fundeOf({ sand: { [FUNDE_KEY]: 'alle' } })]).toEqual([]);
    expect([...fundeOf({ sand: { [FUNDE_KEY]: [2, 2, 9, -1, 1.5, '3', 0] } })]).toEqual([0, 2]);
    expect([...dugOn({ sand: { [BUDDEL_KEY]: { tag: 3, heute: [1, 'x', 7] } } }, 3)]).toEqual([1]);
    expect([...dugOn({ sand: { [BUDDEL_KEY]: [1, 2] } }, 3)]).toEqual([]);
    expect([...dugOn({ sand: { [BUDDEL_KEY]: { tag: 2, heute: [1] } } }, 3)]).toEqual([]);
    const more = withDug({ sand: { fackeln: [1], [FUNDE_KEY]: [4, 'x'] }, wald: { a: 1 } }, 2, 5);
    expect(more).toEqual({
      sand: { fackeln: [1], [BUDDEL_KEY]: { tag: 5, heute: [2] }, [FUNDE_KEY]: [2, 4] },
      wald: { a: 1 },
    });
    expect(withDug(more, 2, 5)).toEqual(more); // doppelt zählt nicht
  });
});

describe('Hinführen', () => {
  it('Glitzi führt zu Stellen, deren Fund fehlt und die heute frei sind; fertig, wenn alle sechs im Album sind', () => {
    const s = awake(W);
    expect(BUDDEL_SIGHT.cells(W, s)).toEqual(spotsOf(W));
    const some = { ...s, packs: withDug(withDug({}, 0, 3), 4, 2) };
    expect(BUDDEL_SIGHT.cells(W, some).map((p) => W.cell(...p).note)).toEqual([1, 2, 3, 5]);
    expect(BUDDEL_SIGHT.done?.(some)).toBe(false);
    const all = { ...s, packs: { sand: { [FUNDE_KEY]: SAND.buddel.map((_, n) => n) } } };
    expect(BUDDEL_SIGHT.done?.(all)).toBe(true);
    const p = spotsOf(W)[2]!;
    expect(BUDDEL_SIGHT.call(W, p)).toEqual({ type: 'sandort', x: p[0], y: p[1], ort: 'fund', n: 2 });
    expect(SANDORT_SIGHT.buddeln).toBeNull();
    expect(SANDORT_SIGHT.fund).toBeNull();
    expect(SANDORT_SIGHT.zu).toBeNull();
    expect(BUDDEL_SIGHT.color.toLowerCase()).not.toBe(ACTION_GOLD.toLowerCase());
  });
});

describe('Töne', () => {
  const PENTA = [261.63, 293.66, 329.63, 392, 440].flatMap((f) => [f, f * 2, f * 4]).map((f) => Math.round(f));
  const ev = (ort: 'fund' | 'buddeln' | 'zu', n = 0): PackEvent => ({ type: 'sandort', x: 0, y: 0, ort, n });

  it('ein sanfter Ton je Fund, jeder anders: C-Pentatonik, leise, kurz, alles in den ersten 0,25 s', () => {
    const tunes = FUNDE.map((_, n) => buddelScore(ev('fund', n))!);
    expect(new Set(tunes.map((t) => JSON.stringify(t))).size).toBe(FUNDE.length);
    for (const t of tunes) {
      expect(t.length).toBeGreaterThan(0);
      for (const [f, len, wave, gain, slide, delay] of t) {
        expect(PENTA).toContain(Math.round(f));
        expect([wave, slide]).toEqual(['sine', 1]);
        expect(gain).toBeLessThanOrEqual(0.06);
        expect(len).toBeLessThanOrEqual(0.9);
        expect(delay).toBeLessThanOrEqual(0.25);
      }
    }
    expect(FUND_NOTES).toHaveLength(FUNDE.length);
  });

  it('Buddeln und eine heute schon gebuddelte Stelle sind still; andere Orte gehen weiter', () => {
    expect(buddelScore(ev('buddeln'))).toEqual([]);
    expect(buddelScore(ev('zu'))).toEqual([]);
    expect(buddelScore({ type: 'sandort', x: 0, y: 0, ort: 'krug', n: 0 })).toBeUndefined();
    expect(view.score?.(ev('fund', 3))).toEqual(buddelScore(ev('fund', 3)));
  });
});

describe('Bild', () => {
  const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light].map((g) => g.toLowerCase());
  const red = (hex: string) =>
    parseInt(hex.slice(1, 3), 16) - Math.max(parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
  const colorsOf = (bodies: readonly RideBody[]) =>
    [...new Set(bodies.flatMap((b) => b.parts.flatMap((p) => [p[6], p[7]])))].filter((c): c is string => !!c);
  const at = (now: number, more: Partial<RideAt> = {}): RideAt => ({ ...AT, now, ...more });

  /** Die Figur buddelt an Stelle `n`; Zustand nach `after` Takten */
  function digging(n: number, after: number): State {
    forgetBuddel(); // jedes Mal ein neues Spiel ab Takt 5000
    const r = onto(awake(W), W, spotsOf(W)[n]!);
    return run(r.s, W, ticks(after)).s;
  }

  it('gewellt, solange heute nicht gebuddelt; das Loch wächst, Sand fliegt; der Fund zeigt sich; der Wind weht zu', () => {
    const s0 = awake(W);
    const p = spotsOf(W)[0]!;
    const near = { ...s0, player: { x: p[0] + 3, y: p[1], dir: 'w' as Dir } };
    expect(buddelBodies(near, W, AT).map((b) => b.key)).toContain('sand:buddel:welle');
    const early = digging(0, 3);
    const keys = (s: State, a = at(500)) => buddelBodies(s, W, a).map((b) => b.key);
    expect(keys(early).some((k) => k.startsWith('sand:loch:'))).toBe(true);
    expect(keys(early).some((k) => k.startsWith('sand:buddel:korn'))).toBe(true);
    expect(keys(early)).toContain('sand:buddel:glatt'); // gebuddelt: keine Wellen mehr
    const show = digging(0, BUDDEL.dig + 10);
    expect(keys(show).some((k) => k.startsWith('sand:fund:0'))).toBe(true);
    const filling = digging(0, BUDDEL.dig + BUDDEL.show + BUDDEL.fill / 2);
    const half = keys(filling).find((k) => k.startsWith('sand:loch:'));
    expect(half).toBeDefined();
    const full = keys(digging(0, BUDDEL.dig + 1)).find((k) => k.startsWith('sand:loch:'));
    expect(Number(half!.split(':')[2])).toBeLessThan(Number(full!.split(':')[2])); // kleiner beim Zuwehen
    const closed = digging(0, BUDDEL.dig + BUDDEL.show + BUDDEL.fill + 5);
    expect(keys(closed).some((k) => k.startsWith('sand:loch:'))).toBe(false);
  });

  it('der Skarabäus krabbelt davon, die Quelle sprudelt, das Loch steht voll Wasser', () => {
    const crawl = FUNDE.findIndex((f) => f.way === 'krabbelt');
    const s1 = digging(crawl, BUDDEL.dig + Math.round(BUDDEL.show * 0.4));
    const s2 = digging(crawl, BUDDEL.dig + Math.round(BUDDEL.show * 0.85));
    const pos = (s: State) => buddelBodies(s, W, AT).find((b) => b.id === `sand:fund:${crawl}`)!;
    const [a, b] = [pos(s1), pos(s2)];
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(0.5);
    const spring = FUNDE.findIndex((f) => f.way === 'quelle');
    const wet = buddelBodies(digging(spring, BUDDEL.dig + 8), W, at(300));
    expect(wet.filter((b) => b.key === 'sand:quelle').length).toBeGreaterThan(1);
    expect(wet.some((b) => b.key.startsWith('sand:loch:') && b.key.endsWith(':true'))).toBe(true);
  });

  it('still bei reduzierter Bewegung: kein fliegender Sand, keine Körner im Wind, der Fund steht ruhig', () => {
    const quiet = at(500, { reduced: true });
    const keys = (s: State, a: RideAt) => buddelBodies(s, W, a).map((b) => b.key);
    expect(keys(digging(0, 3), quiet).some((k) => k.startsWith('sand:buddel:korn'))).toBe(false);
    const mid = digging(0, BUDDEL.dig + BUDDEL.show + 40);
    expect(keys(mid, quiet).some((k) => k.startsWith('sand:buddel:korn'))).toBe(false);
    const s = digging(0, BUDDEL.dig + 5);
    const one = buddelBodies(s, W, quiet).find((b) => b.id === 'sand:fund:0')!;
    const two = buddelBodies(s, W, { ...quiet, now: 2000 }).find((b) => b.id === 'sand:fund:0')!;
    expect([one.x, one.y, one.z]).toEqual([two.x, two.y, two.z]);
    const pose = digging(0, 2);
    expect(buddelPose(pose, 0, true)).toBe(buddelPose(pose, 900, true));
    expect(new Set([0, 170, 340, 510].map((t) => buddelPose(pose, t, false))).size).toBe(4);
  });

  it('der Fund ist gut zu sehen: seitlich vor der Figur, mit Schatten auf dem Sand, die Sandrose mit dunkleren Seiten', () => {
    const s = digging(0, BUDDEL.dig + Math.round(BUDDEL.show * 0.5));
    const bodies = buddelBodies(s, W, at(1500));
    const fund = bodies.find((b) => b.id === 'sand:fund:0')!;
    const shadow = bodies.find((b) => b.id === 'sand:fund:schatten:0')!;
    const { x, y } = s.player;
    // weg vom Kopf der Figur: zur Kamera hin und zur Seite (Körper liegen mit -0,5 an der Mitte)
    expect(fund.y + 0.5 - (y + 0.5)).toBeGreaterThan(0.4);
    expect(Math.abs(fund.x + 0.5 - (x + 0.5))).toBeGreaterThan(0.3);
    expect([shadow.x, shadow.y]).toEqual([fund.x, fund.y]);
    expect(shadow.z).toBeLessThan(fund.z);
    // die Seiten der schwebenden Sandrose sind dunkler als der weiche Sand, ihre Oberseiten bleiben wie im Album
    const lum = (hex: string) => [1, 3, 5].reduce((n, i) => n + parseInt(hex.slice(i, i + 2), 16), 0);
    const soft = Math.min(...[...BUDDEL_COLORS.soft].map(lum));
    const sides = FUNDE[0]!.show!.map((p) => lum(p[6]));
    expect(Math.max(...sides.slice(0, -1))).toBeLessThan(soft - 120);
    expect(FUNDE[0]!.show!.map((p) => p[7])).toEqual(FUNDE[0]!.parts.map((p) => p[7]));
    expect(FUNDE[0]!.show!.some((p) => p[9]?.halo)).toBe(false); // kein heller Schimmer am Tag
    // und das Glitzern ist zu sehen, sobald er oben ist
    expect(bodies.filter((b) => b.id.startsWith('sand:fund:glitzer:0'))).toHaveLength(3);
  });

  it('kein Rot, kein Gold, in jeder Lage des Buddelns und an jeder Stelle; in 2D und 3D dieselben Körper', () => {
    const bad: string[] = [];
    for (const [n] of SAND.buddel.entries())
      for (const after of [2, BUDDEL.dig + 5, BUDDEL.dig + 20, BUDDEL.dig + BUDDEL.show + 100]) {
        const s = digging(n, after);
        for (const c of colorsOf(buddelBodies(s, W, at(after * 100)))) {
          if (GOLDS.includes(c.toLowerCase())) bad.push(`${n} Gold ${c}`);
          if (red(c) > 90) bad.push(`${n} rot ${c}`);
        }
        forgetBuddel();
      }
    expect(bad).toEqual([]);
    const s = digging(2, 3);
    const mine = buddelBodies(s, W, at(100)).map((b) => b.id);
    const all = view.bodies!(s, W, at(100)).map((b) => b.id);
    for (const id of mine) expect(all).toContain(id); // die 3D-Ansicht zeichnet `View2D.bodies` ebenso
  });

  it('der Fleck ist rund und größer als ein Feld, das Loch eine runde Mulde mit Häufchen rundum (#217 Aufgabe 11d)', () => {
    /** Ausdehnung der Teile um die Mitte des Körpers und ob ein Punkt (Felder, quer und vorn) von einem Teil bedeckt ist */
    const span = (parts: readonly Part[]) => {
      const xs = parts.flatMap((p) => [p[1], p[1] + p[4]]);
      const ys = parts.flatMap((p) => [-p[0] - p[3], -p[0]]);
      return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)] as const;
    };
    const covers = (parts: readonly Part[], x: number, y: number) =>
      parts.some((p) => x >= p[1] && x <= p[1] + p[4] && y >= -p[0] - p[3] && y <= -p[0]);
    const s0 = awake(W);
    const p = spotsOf(W)[0]!;
    const near = { ...s0, player: { x: p[0] + 3, y: p[1], dir: 'w' as Dir } };
    const patch = buddelBodies(near, W, AT).find((b) => b.key === 'sand:buddel:welle')!.parts;
    const [w, d] = span(patch);
    expect(w).toBeGreaterThan(1.2);
    expect(Math.abs(w - d)).toBeLessThan(0.02);
    // rund: die Ecken des umschließenden Quadrats bleiben frei, die Mitte der Seiten nicht
    const r = w / 2;
    for (const [sx, sy] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ])
      expect(covers(patch, sx! * r * 0.8, sy! * r * 0.8)).toBe(false);
    for (const [sx, sy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ])
      expect(covers(patch, sx! * r * 0.95, sy! * r * 0.95)).toBe(true);
    // das fertige Loch: rund, mit Häufchen aus Aushub rundum (eigene Farbe), innen dunkel
    const hole = buddelBodies(digging(0, BUDDEL.dig + 1), W, AT).find((b) => b.key.startsWith('sand:loch:1:'))!.parts;
    const [hw] = span(hole);
    expect(hw).toBeGreaterThan(0.7);
    expect(covers(hole, (hw / 2) * 0.85, (hw / 2) * 0.85)).toBe(false);
    expect(hole.filter((q) => q[6] === BUDDEL_COLORS.haufen).length).toBeGreaterThanOrEqual(6);
    expect(hole.some((q) => q[6] === BUDDEL_COLORS.loch[1])).toBe(true);
    // beim Zuwehen flacher: die Häufchen sinken
    const half = buddelBodies(digging(0, BUDDEL.dig + BUDDEL.show + BUDDEL.fill / 2), W, AT).find((b) =>
      b.key.startsWith('sand:loch:'),
    )!.parts;
    const top = (parts: readonly Part[]) => Math.max(...parts.map((q) => q[2] + q[5]));
    expect(top(half)).toBeLessThan(top(hole));
  });

  it('die Funde in der Leiste: nur in der Wüste, gefunden in Farbe', () => {
    expect(buddelFinds(awake(W), 'lichtung')).toBeUndefined();
    const s = awake(W, { packs: withDug({}, 4, 3) });
    const finds = buddelFinds(s, 'sand')!;
    expect(finds.map((f) => f.id)).toEqual(FUNDE.map((f) => f.id));
    expect(finds.map((f) => f.found)).toEqual(FUNDE.map((_, n) => n === 4));
    expect(view.finds?.(s, 'sand')).toEqual(finds);
  });

  it('die Figur kniet beim Buddeln: zwei Hände, keine hängenden Arme, tiefer als im Stehen, die Hände wechseln', () => {
    const stand = figureParts(LOOK);
    const top = (parts: readonly Part[]) => Math.max(...parts.map((p) => p[2] + p[5]));
    const hands = (parts: readonly Part[]) => parts.filter((p) => p[6] === LOOK.skin && p[2] < 0.3);
    for (let f = 0; f < 4; f++) {
      const dig = digFigure(LOOK, f);
      expect(top(dig)).toBeLessThan(top(stand) - 0.1);
      expect(dig.filter(hangingArm)).toEqual([]);
      expect(hands(dig)).toHaveLength(2);
    }
    const lows = [0, 2].map((f) => hands(digFigure(LOOK, f)).map((p) => p[2]));
    expect(lows[0]).not.toEqual(lows[1]);
  });
});
