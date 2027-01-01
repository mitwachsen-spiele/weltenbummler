// Der Weltenpilz in der Mitte des Pilzwalds (#298 PZ5, Plan docs/games/pilzwelt.md; Konzept „Pilzwelt öffnen“ Nr. 3):
// Rampe aus Erdpfad außen um den Stiel in Stufen je eins, begehbarer Hut mit Kuppe, acht matte Flecken (noch ohne
// Rückblick). Geprüft im Grundriss (einmal, schnell: Hut rund um den Stiel, Rampe zwei Felder breit gegen den Uhrzeiger,
// je Stück eine Stufe, vom Fuß am Hauptweg bis auf den Hut, keine Falle, Flecken in der Reihenfolge der Reise), in der
// gebauten Welt (Seeds 1–20 im tiefen Lauf und 309, 729: Felder, Säule nur bis zum Moos, Mitte in jeder Lage des Tors,
// vom Bett zu Fuß auf die Kuppe), im Spiel (die Rampe hinauf und hinab, an jeder Kante stehen bleiben, nichts fällt) und
// im Bild (2D und 3D dieselben Quader, je Feld im eigenen Feld, rund, oben eben, der Stiel unter dem Hut, Flecken matt
// in den Farben ihrer Welten, kein Gold, kein Rot; was durchscheint und was fest bleibt).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { MEADOW_FLOWERS } from '../../../../data/games/mitwachsen-abbau';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { FLECKEN, PILZE, PILZE_COLORS, type Spot } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import { PILZE_MAP, mapColor } from '../../mitwachsen-map';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { CAM_REST, camPose } from '../../mitwachsen-camera';
import { seeCut } from '../../mitwachsen-crowns';
import type { Box } from '../../mitwachsen-view';
import { canWalk, kante, kesselPlace, standHeight, type World } from '../../mitwachsen-world';
import { PILZE_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import {
  antrittAt,
  aufstiegSpots,
  cellOf,
  glitzerBahn,
  glitzerSpots,
  glitzerWege,
  pilzPlan,
  placePilze,
  ringAt,
  walkable,
  weltenpilzAt,
  type PlanCell,
} from './mitwachsen-pilze';
import { rutscheBand } from './mitwachsen-hutrutsche-place';
import { orteBodies } from './mitwachsen-pilze-orte-bild';
import { orteOf } from './mitwachsen-pilze-orte';
import { kanteBump, weltenpilzOf } from './mitwachsen-weltenpilz';
import { WELTENPILZ_LOOK, disc, fleckTone, weltenpilzBoxes } from './mitwachsen-weltenpilz-look';
import { pack } from '.';
import { view3d } from './view-3d';
import { startBoxes } from './mitwachsen-hutrutsche-look';

beforeAll(() => tryLive('pilze'));
afterAll(() => tryLive('pilze', false));

const W = PILZE.weltenpilz;
const [MU, MV] = PILZE.stem.at;
const TOP = W.hut.top;
const key = (u: number, v: number) => `${u},${v}`;
type V3 = readonly [number, number, number];
const plan = pilzPlan();
const at = (u: number, v: number) => plan.get(key(u, v));
const cells = [...plan.values()];
const hut = cells.filter((c) => c.kind === 'hut');
const rampe = cells.filter((c) => c.kind === 'rampe');
const FOUR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
/** Winkel um die Mitte des Stiels (Grad gegen den Uhrzeiger, Osten 0°), ab dem Fuß der Rampe gezählt */
const angle = (u: number, v: number) => {
  const a = (Math.atan2(v - MV, u - MU) * 180) / Math.PI;
  return a < W.rampe.from ? a + 360 : a;
};
const dist = (u: number, v: number) => Math.hypot(u - MU, v - MV);

/**
 * Schritte zu Fuß im Grundriss von `from`, wie im Spiel: eine Stufe hinauf, eine hinab (mehr hinab hält die Kante des
 * Weltenpilzes auf, `kanteBump`)
 */
function steps(from: Spot): Map<string, number> {
  const out = new Map([[key(...from), 0]]);
  const queue: Spot[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [u, v] = queue[i]!;
    const here = at(u, v)!;
    for (const [du, dv] of FOUR) {
      const n = at(u + du, v + dv);
      if (!walkable(n) || out.has(key(n.u, n.v)) || Math.abs(n.h - here.h) > 1) continue;
      out.set(key(n.u, n.v), out.get(key(u, v))! + 1);
      queue.push([n.u, n.v]);
    }
  }
  return out;
}

describe('Weltenpilz im Grundriss', () => {
  it('der Hut: rund um den Stiel, begehbar oben, die Kuppe in der Mitte eine Stufe höher; der Stiel steht ganz darunter', () => {
    expect(hut.length).toBe(cells.filter((c) => dist(c.u, c.v) < W.hut.r).length);
    expect(hut.length).toBeGreaterThanOrEqual(60); // gemessen 69
    for (const c of hut) {
      expect(walkable(c)).toBe(true);
      expect(c.zone).toBe('mitte');
      expect(c.h, key(c.u, c.v)).toBe(dist(c.u, c.v) < W.hut.kuppe ? TOP + 1 : TOP);
    }
    expect(hut.filter((c) => c.h === TOP + 1).length).toBe(9); // die Kuppe 3 × 3
    // jedes Feld des Stiels ist ein Feld des Huts (der Stiel trägt ihn, man steht nie auf dem Boden darunter)
    const stiel = cells.filter((c) => dist(c.u, c.v) < PILZE.stem.r);
    expect(stiel.length).toBeGreaterThanOrEqual(16);
    expect(stiel.every((c) => c.kind === 'hut')).toBe(true);
    // das Höchste des Pilzwalds: vier Stufen über dem Moos, mit der Kuppe fünf
    expect(TOP - PILZE.floor).toBe(4);
  });

  it('die Rampe: Erdpfad zwei Felder breit außen um den Stiel, gegen den Uhrzeiger vom Fuß vor dem Hauptweg bis zum Hut', () => {
    expect(rampe.length).toBeGreaterThanOrEqual(45); // gemessen 52
    for (const c of rampe) {
      const d = dist(c.u, c.v);
      expect(d >= W.rampe.inner && d < W.rampe.outer, key(c.u, c.v)).toBe(true);
      expect(W.rampe.levels).toContain(c.h);
      expect(c.zone).toBe('mitte');
    }
    // zwei Felder breit: Jede Speiche (Winkel in Schritten von 10°) kreuzt die Rampe, fast jede in zwei Feldern (schräg
    // zum Raster trifft eine Speiche mal nur eins)
    let narrow = 0;
    for (let a = W.rampe.from + 5; a < W.rampe.to - 5; a += 10) {
      const r = (a * Math.PI) / 180;
      const hits = new Set<string>();
      for (let d = W.rampe.inner; d < W.rampe.outer; d += 0.05) {
        const [u, v] = [Math.round(MU + d * Math.cos(r)), Math.round(MV + d * Math.sin(r))];
        if (at(u, v)?.kind === 'rampe') hits.add(key(u, v));
      }
      expect(hits.size, `${a}°`).toBeGreaterThanOrEqual(1);
      if (hits.size < 2) narrow++;
    }
    expect(narrow).toBeLessThanOrEqual(4);
    // je Stück eine Stufe höher, in gleich langen Stücken gegen den Uhrzeiger: die Höhe wächst mit dem Winkel
    const sorted = [...rampe].sort((p, q) => angle(p.u, p.v) - angle(q.u, q.v));
    for (let i = 1; i < sorted.length; i++) expect(sorted[i]!.h).toBeGreaterThanOrEqual(sorted[i - 1]!.h);
    // das unterste Stück im Süden gerade vor dem Ende des Hauptwegs, das oberste im Norden: Von dort tritt man auf den Hut
    const low = rampe.filter((c) => c.h === W.rampe.levels[0]);
    expect(low.every((c) => c.v < MV)).toBe(true);
    expect(rampe.filter((c) => c.h === W.rampe.levels[2]).every((c) => c.v > MV)).toBe(true);
    const foot = steps([PILZE.way.x0, PILZE.way.y1]);
    expect(Math.min(...low.map((c) => foot.get(key(c.u, c.v)) ?? Infinity))).toBeLessThanOrEqual(4); // gemessen 3
    // im Westen keine Rampe: Dort liegt der Hut frei über dem Moos
    expect(rampe.filter((c) => c.u < MU && Math.abs(c.v - MV) <= 1)).toEqual([]);
  });

  it('keine Stufe höher als eins: von Stück zu Stück der Rampe, vom Moos auf den Fuß, vom obersten Stück auf den Hut, auf die Kuppe', () => {
    const levels = [PILZE.floor, ...W.rampe.levels, TOP, TOP + 1];
    for (let i = 1; i < levels.length; i++) expect(levels[i]! - levels[i - 1]!).toBe(1);
    // jedes Stück stößt an das nächste: Von jeder Höhe geht es auf die nächste
    for (let i = 1; i < levels.length; i++) {
      const up = cells.filter(
        (c) =>
          walkable(c) &&
          c.h === levels[i - 1] &&
          FOUR.some(([du, dv]) => walkable(at(c.u + du, c.v + dv)) && at(c.u + du, c.v + dv)!.h === levels[i]),
      );
      expect(up.length, `${levels[i - 1]} → ${levels[i]}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('zu Fuß ohne zu fallen: vom Bett die Rampe hinauf bis auf die Kuppe und von jedem Feld des Weltenpilzes wieder hinab', () => {
    const fromBed = steps([PILZE.bed[0] + 1, PILZE.bed[1]]);
    for (const c of [...hut, ...rampe]) expect(fromBed.has(key(c.u, c.v)), key(c.u, c.v)).toBe(true);
    const kuppe = Math.max(...hut.map((c) => fromBed.get(key(c.u, c.v))!));
    expect(kuppe).toBeLessThanOrEqual(78); // gemessen 62; Grenze des Konzepts 80
    // auf den Hut nur über die Rampe: ohne sie kein Feld des Huts
    const ohne = new Map(plan);
    for (const c of rampe) ohne.set(key(c.u, c.v), { ...c, kind: 'rim' });
    const blocked = (() => {
      const seen = new Set([key(PILZE.bed[0] + 1, PILZE.bed[1])]);
      const q: Spot[] = [[PILZE.bed[0] + 1, PILZE.bed[1]]];
      for (let i = 0; i < q.length; i++) {
        const [u, v] = q[i]!;
        const here = ohne.get(key(u, v))!;
        for (const [du, dv] of FOUR) {
          const n = ohne.get(key(u + du, v + dv));
          if (!walkable(n) || seen.has(key(n.u, n.v)) || Math.abs(n.h - here.h) > 1) continue;
          seen.add(key(n.u, n.v));
          q.push([n.u, n.v]);
        }
      }
      return seen;
    })();
    expect(hut.filter((c) => blocked.has(key(c.u, c.v)))).toEqual([]);
    // keine Falle: Von jedem Feld des Huts und der Rampe kommt man auf das Moos zurück
    for (const c of [...hut, ...rampe]) {
      const back = steps([c.u, c.v]);
      expect(back.has(key(PILZE.way.x0, PILZE.way.y1)), key(c.u, c.v)).toBe(true);
    }
  });

  it('acht Flecken auf dem Hut, einer je Welt in der Reihenfolge der Reise, gegen den Uhrzeiger wie die Rampe, nie auf der Kuppe', () => {
    expect(FLECKEN).toEqual(['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(W.flecken.length).toBe(FLECKEN.length);
    const spots = W.flecken.map(([u, v]) => at(u, v)!);
    spots.forEach((c, i) => {
      expect(c.kind, key(c.u, c.v)).toBe('hut');
      expect(c.fleck).toBe(i);
      expect(c.h).toBe(TOP);
    });
    expect(hut.filter((c) => c.fleck !== undefined).length).toBe(8);
    const angles = W.flecken.map(([u, v]) => angle(u, v));
    for (let i = 1; i < angles.length; i++) expect(angles[i]!).toBeGreaterThan(angles[i - 1]!);
    // alle 45° ab dem Fuß der Rampe; die ersten sieben neben ihr (dort leuchten sie später auf, PZ13), der letzte, der
    // Pilzwald, über dem freien Westen
    angles.forEach((a, i) => expect(a).toBeCloseTo(W.rampe.from + 45 * i, 0));
    for (const a of angles.slice(0, 7)) expect(a <= W.rampe.to).toBe(true);
    expect(W.flecken[7]![0]).toBeLessThan(MU);
  });

  it('der Fuß bleibt frei: Hauptweg und Hutklappe am Moos, ringsum Moos; `weltenpilzAt` weiß, was wohin gehört', () => {
    expect(at(0, PILZE.way.y1)?.kind).toBe('path');
    expect(at(...PILZE.places.hutklappe.at)?.kind).toBe('floor');
    expect(at(...PILZE.places.hutklappe.at)?.h).toBe(PILZE.floor);
    for (const c of cells.filter((c) => c.place === 'mitte'))
      expect(['floor', 'hut', 'rampe'], key(c.u, c.v)).toContain(c.kind);
    expect(weltenpilzAt(MU, MV)).toEqual({ kind: 'hut', h: TOP + 1 });
    expect(weltenpilzAt(MU + 3, MV)).toEqual({ kind: 'hut', h: TOP, fleck: 3 });
    expect(weltenpilzAt(MU, MV - 6)).toEqual({ kind: 'rampe', h: W.rampe.levels[0] });
    expect(weltenpilzAt(MU - 6, MV)).toBeUndefined(); // im Westen keine Rampe
    expect(weltenpilzAt(MU, MV + 20)).toBeUndefined();
    expect(weltenpilzAt(MU, MV - 8)).toBeUndefined(); // vorn zwischen Ende des Hauptwegs und Fuß der Rampe: Moos
  });
});

/** Seeds 1–20 im tiefen Lauf (alle Lagen des Tors), sonst die üblichen; dazu 309 und 729 (PZ0) */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20)), 309, 729])];
const pilzWorld = (seed: number) => worldOf(seed, [PILZE_PACK]);
const placeOf = (seed: number) => kesselPlace(seed, PILZE_PACK) as ReturnType<typeof placePilze>;

/** Schritte zu Fuß in der Welt wie im Spiel: eine Stufe hinauf, eine hinab */
function walk(w: World, from: readonly [number, number]): Map<string, number> {
  const out = new Map([[key(...from), 0]]);
  const queue: (readonly [number, number])[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    const h = standHeight(w, [], x, y)!;
    for (const [dx, dy] of FOUR) {
      const n = standHeight(w, [], x + dx, y + dy);
      if (n === null || out.has(key(x + dx, y + dy)) || Math.abs(n - h) > 1) continue;
      out.set(key(x + dx, y + dy), out.get(key(x, y))! + 1);
      queue.push([x + dx, y + dy]);
    }
  }
  return out;
}

describe('Weltenpilz in der gebauten Welt', () => {
  it.each(SEEDS)(
    'Seed %i: Hut und Rampe stehen so, die Säule nur bis zum Moos, Mitte in jeder Lage; vom Bett auf die Kuppe',
    (seed) => {
      const w = pilzWorld(seed);
      const { at: map } = placeOf(seed);
      const bad: string[] = [];
      for (const c of [...hut, ...rampe]) {
        const p = map(c.u, c.v);
        const cell = w.cell(...p);
        if (standHeight(w, [], ...p) !== c.h) bad.push(`${key(c.u, c.v)}: Stand ${standHeight(w, [], ...p)}`);
        if (c.kind === 'hut' && (cell.deco !== 'weltenpilz' || cell.swell !== PILZE.floor || cell.solid))
          bad.push(`${key(c.u, c.v)}: Hut ${cell.deco} ${cell.swell}`);
        if (c.kind === 'hut' && cell.note !== c.fleck) bad.push(`${key(c.u, c.v)}: Fleck ${cell.note}`);
        // über die Rampe führt die Hutrutsche als Brücke (PZ8): Das Feld bleibt begehbare Rampe
        const deco = cell.deco && cell.deco !== 'hutrutsche';
        if (c.kind === 'rampe' && (cell.ground !== 'path' || deco || cell.solid || cell.swell !== undefined))
          bad.push(`${key(c.u, c.v)}: Rampe ${cell.ground} ${cell.deco}`);
      }
      expect(bad, `Seed ${seed}`).toEqual([]);
      const pilz = weltenpilzOf(w)!;
      const [mx, my] = map(MU, MV);
      expect(pilz.mid).toEqual([mx + 0.5, my + 0.5]);
      expect(pilz.cells.length).toBe(hut.length);
      const way = walk(w, w.homes.pilze.wake[0]!);
      const far = Math.max(...hut.map((c) => way.get(key(...map(c.u, c.v))) ?? Infinity));
      expect(far, `Seed ${seed}`).toBeLessThanOrEqual(80);
      // kein Tier wohnt auf dem Hut
      expect(initialState(w).animals.filter((a) => w.cell(a.x, a.y).deco === 'weltenpilz')).toEqual([]);
    },
  );

  it('auf der Karte der Hut in hellem Lila wie oben, die Rampe als Erdpfad', () => {
    expect(PILZE_MAP.hut).toBe(PILZE_COLORS.weltenpilz.hut[1]);
    const c = cellOf({ ...hut[0]!, kind: 'hut' });
    expect(mapColor(c)).toBe(PILZE_MAP.hut);
    expect(cellOf(rampe[0]!).ground).toBe('path');
  });
});

const TICK: Cmd = { type: 'tick' };
type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, [PILZE_PACK]);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const move = (dir: Dir): Cmd => ({ type: 'move', dir, fresh: true });
const dirTo = (dx: number, dy: number) =>
  (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(([, d]) => d[0] === dx && d[1] === dy)![0];

describe.each([1, 2, 5, 16])('Weltenpilz im Spiel (Seed %i)', (seed) => {
  let w: World;
  let map: ReturnType<typeof placePilze>['at'];
  /** Wach, ohne Tiere, die Figur auf dem Feld [quer, nach Norden] des Grundrisses */
  const standAt = (u: number, v: number): State => {
    const s0 = initialState(w);
    const [x, y] = map(u, v);
    return {
      ...s0,
      animals: [],
      followers: [],
      sleeping: false,
      wokeAt: -1000,
      tick: 5000,
      player: { x, y, dir: 's' },
    };
  };
  beforeAll(() => {
    w = pilzWorld(seed);
    map = placeOf(seed).at;
  });

  it('vom Fuß die Rampe hinauf auf den Hut und die Kuppe, Schritt für Schritt im Spiel, und auf demselben Weg wieder hinab', () => {
    const low = rampe.filter((c) => c.h === W.rampe.levels[0]).sort((p, q) => angle(p.u, p.v) - angle(q.u, q.v))[0]!;
    // der Weg im Grundriss vom Fuß bis auf die Kuppe
    const goal = hut.find((c) => c.u === MU && c.v === MV)!;
    const prev = new Map<string, Spot | null>([[key(low.u, low.v), null]]);
    const queue: Spot[] = [[low.u, low.v]];
    for (let i = 0; i < queue.length && !prev.has(key(goal.u, goal.v)); i++) {
      const [u, v] = queue[i]!;
      for (const [du, dv] of FOUR) {
        const n = at(u + du, v + dv);
        if (!walkable(n) || prev.has(key(n.u, n.v)) || Math.abs(n.h - at(u, v)!.h) > 1) continue;
        prev.set(key(n.u, n.v), [u, v]);
        queue.push([n.u, n.v]);
      }
    }
    const path: Spot[] = [];
    for (let p: Spot | null = [goal.u, goal.v]; p; p = prev.get(key(...p)) ?? null) path.unshift(p);
    expect(path.length).toBeGreaterThan(20);
    let s = standAt(low.u, low.v);
    let climbs = 0;
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [map(...path[i - 1]!), map(...path[i]!)];
      const r = run(s, w, [move(dirTo(b[0] - a[0], b[1] - a[1])), TICK, TICK, TICK]);
      s = r.s;
      climbs += r.events.filter((e) => e.type === 'step' && e.climb === 1).length;
    }
    expect([s.player.x, s.player.y]).toEqual(map(goal.u, goal.v));
    expect(standHeight(w, [], s.player.x, s.player.y)).toBe(TOP + 1);
    expect(climbs).toBe(TOP + 1 - W.rampe.levels[0]); // je Stück eine Stufe, dann Hut und Kuppe
    for (let i = path.length - 1; i > 0; i--) {
      const [a, b] = [map(...path[i]!), map(...path[i - 1]!)];
      s = run(s, w, [move(dirTo(b[0] - a[0], b[1] - a[1])), TICK, TICK, TICK]).s;
    }
    expect([s.player.x, s.player.y]).toEqual(map(low.u, low.v));
  });

  it('an jeder Kante stehen bleiben: vom Rand des Huts und von der Rampe geht es nicht mehr als eine Stufe hinab, sanft angestoßen', () => {
    const edges: [PlanCell, PlanCell][] = [];
    for (const c of [...hut, ...rampe])
      for (const [du, dv] of FOUR) {
        const n = at(c.u + du, c.v + dv);
        if (walkable(n) && c.h - n.h > 1) edges.push([c, n]);
      }
    expect(edges.length).toBeGreaterThan(40);
    const bad: string[] = [];
    for (const [c, n] of edges) {
      const [a, b] = [map(c.u, c.v), map(n.u, n.v)];
      const r = run(standAt(c.u, c.v), w, [move(dirTo(b[0] - a[0], b[1] - a[1]))]);
      if (r.s.player.x !== a[0] || r.s.player.y !== a[1]) bad.push(`${key(c.u, c.v)} → ${key(n.u, n.v)}`);
      if (!r.events.some((e) => e.type === 'bump')) bad.push(`${key(c.u, c.v)}: kein Anstoßen`);
    }
    expect(bad).toEqual([]);
    // eine Stufe hinab geht wie überall: vom Fuß der Rampe auf das Moos
    const low = rampe.find(
      (c) => c.h === W.rampe.levels[0] && FOUR.some(([du, dv]) => at(c.u + du, c.v + dv)?.kind === 'floor'),
    )!;
    const [du, dv] = FOUR.find(([du, dv]) => at(low.u + du, low.v + dv)?.kind === 'floor')!;
    const [a, b] = [map(low.u, low.v), map(low.u + du, low.v + dv)];
    const r = run(standAt(low.u, low.v), w, [move(dirTo(b[0] - a[0], b[1] - a[1]))]);
    expect([r.s.player.x, r.s.player.y]).toEqual(b);
  });
});

/**
 * Tiere des Pilzwalds auf `starts` (je eins, in der Reihenfolge ihrer Kennung), die Figur wach am Bett, weit weg; dann
 * `ticks` Takte. Liefert jeden Schritt eines Tiers, der mehr als eine Stufe hinabging, und wie viele Tiere hoch genug
 * standen, dass es zum Moos mehr als eine Stufe hinabginge (damit der Lauf auch wirklich an die Kanten kommt)
 */
function wander(w: World, starts: readonly (readonly [number, number])[], ticks: number) {
  const s0 = initialState(w);
  const own = s0.animals.filter((a) => a.realm === 'pilze' && a.mode === 'wander');
  expect(own.length).toBeGreaterThanOrEqual(8);
  const animals = starts.map(([x, y], i) => ({ ...own[i % own.length]!, id: `kante-${i}`, x, y, rest: 1 + (i % 7) }));
  const [bx, by] = w.homes.pilze.wake[0]!;
  let s: State = { ...s0, animals, followers: [], sleeping: false, wokeAt: -1000, player: { x: bx, y: by, dir: 's' } };
  const drops: string[] = [];
  const high = new Set<string>();
  for (let t = 0; t < ticks; t++) {
    const before = new Map(s.animals.map((a) => [a.id, [a.x, a.y] as const]));
    s = step(s, w, TICK, undefined, undefined, [PILZE_PACK]).state;
    for (const a of s.animals) {
      const was = before.get(a.id);
      if (!was) continue;
      if (standHeight(w, [], a.x, a.y)! - PILZE.floor > 1) high.add(a.id);
      const drop = standHeight(w, [], ...was)! - standHeight(w, [], a.x, a.y)!;
      if (drop > 1) drops.push(`Takt ${t}: ${a.id} ${key(...was)} → ${key(a.x, a.y)} (${drop} Stufen)`);
    }
  }
  return { drops, high: high.size };
}

describe.each([1, 2, 5, 16])('Weltenpilz: Tiere fallen nicht (Seed %i)', (seed) => {
  let w: World;
  let map: ReturnType<typeof placePilze>['at'];
  beforeAll(() => {
    w = pilzWorld(seed);
    map = placeOf(seed).at;
  });

  it('ein Tier am Rand des Huts und auf der Rampe neben dem Moos geht nie mehr als eine Stufe hinab', () => {
    // jedes Feld oben an einer Kante (Hut, oberstes Stück der Rampe neben dem Moos), auf jedem ein Tier
    const tops = [...hut, ...rampe].filter((c) =>
      FOUR.some(([du, dv]) => {
        const n = at(c.u + du, c.v + dv);
        return walkable(n) && c.h - n.h > 1;
      }),
    );
    expect(tops.some((c) => c.kind === 'hut')).toBe(true);
    expect(tops.some((c) => c.kind === 'rampe' && c.h === W.rampe.levels[2])).toBe(true);
    const { drops, high } = wander(
      w,
      tops.map((c) => map(c.u, c.v)),
      1500,
    );
    expect(drops).toEqual([]);
    expect(high).toBeGreaterThan(0);
  });

  it('langer Lauf: Tiere vom Fuß der Rampe steigen hinauf, aber kein Schritt geht je mehr als eine Stufe hinab', () => {
    const foot = rampe.filter((c) => c.h === W.rampe.levels[0]).map((c) => map(c.u, c.v));
    const { drops, high } = wander(w, foot, 5000);
    expect(drops).toEqual([]);
    expect(high, 'kein Tier stieg über die erste Stufe, der Lauf prüft keine Kante').toBeGreaterThan(0);
  });
});

describe('kante und canWalk: die Kante im Kern', () => {
  const cell = (h: number, region: Cell['region'] = 'pilze'): Cell => ({
    h,
    ground: 'moss',
    deco: null,
    region,
    solid: false,
  });
  it('nur im Pilzwald und nur mehr als eine Stufe hinab; anderswo bleibt jeder Schritt, wie er war', () => {
    expect(kante(cell(5), cell(1))).toBe(true);
    expect(kante(cell(4), cell(2))).toBe(true);
    expect(kante(cell(3), cell(2))).toBe(false);
    expect(kante(cell(1), cell(2))).toBe(false);
    for (const region of ['lichtung', 'eis', 'sand', 'wasser', 'wald', 'wolken', 'lava', 'hoehle'] as const)
      expect(kante(cell(5, region), cell(1, region)), region).toBe(false);
    const w = { cell: (x: number) => cell(x === 0 ? 5 : x === 1 ? 1 : 4) } as unknown as World;
    expect(canWalk(w, [], 0, 0, 1, 0)).toBe(false); // vom Hut auf das Moos
    expect(canWalk(w, [], 0, 0, 2, 0)).toBe(true); // eine Stufe hinab
    expect(canWalk(w, [], 1, 0, 0, 0)).toBe(false); // hinauf geht ohnehin nur eine Stufe
  });
});

describe('kanteBump: die Regel an der Kante', () => {
  const cell = (h: number, region: Cell['region'] = 'pilze'): Cell => ({
    h,
    ground: 'moss',
    deco: null,
    region,
    solid: false,
  });
  const ask = (here: Cell, to: Cell, walks = true) => {
    const events: { type: string }[] = [];
    const out = kanteBump({} as never, to, 0, 0, events, { here, walks, cell: () => to });
    return { out, events };
  };
  it('mehr als eine Stufe hinab im Pilzwald: stehen bleiben und anstoßen; sonst geht es weiter wie immer', () => {
    expect(ask(cell(5), cell(1))).toEqual({ out: true, events: [{ type: 'bump' }] });
    expect(ask(cell(4), cell(2))).toEqual({ out: true, events: [{ type: 'bump' }] });
    expect(ask(cell(3), cell(2))).toEqual({ out: false, events: [] });
    expect(ask(cell(1), cell(2))).toEqual({ out: false, events: [] });
    expect(ask(cell(5), cell(1), false)).toEqual({ out: false, events: [] }); // ginge ohnehin nicht: der Kern stößt an
    expect(ask(cell(5, 'grass' as never), cell(1))).toEqual({ out: false, events: [] }); // nur im Pilzwald
  });
});

describe('Weltenpilz im Bild', () => {
  let w: World;
  let pilz: NonNullable<ReturnType<typeof weltenpilzOf>>;
  const deco = { picked: {}, packs: {} } as never;
  const all = () =>
    pilz.cells.map(([x, y]) => ({ x, y, c: w.cell(x, y), boxes: weltenpilzBoxes(w, w.cell(x, y), x, y) }));
  beforeAll(() => {
    w = pilzWorld(1);
    pilz = weltenpilzOf(w)!;
  });
  const EPS = 1e-9;

  it('2D und 3D dieselben Quader, je Feld nur im eigenen Feld; ohne Weltenpilz nichts', async () => {
    const v3 = await pack.view3d!();
    expect(v3).toBe(view3d);
    for (const { x, y, c, boxes } of all()) {
      // auf dem Startplatz der Hutrutsche dazu ihr Moospolster (PZ8, mitwachsen-hutrutsche.test.ts)
      const both = [...boxes, ...startBoxes(w, c, x, y)];
      expect(pack.view!.decos.weltenpilz!(w, c, x, y, deco)).toEqual(both);
      expect(view3d.decos.weltenpilz!(w, c, x, y, deco)).toEqual(both);
      for (const [bx, by, , bw, bd] of boxes)
        expect(bx >= x - EPS && bx + bw <= x + 1 + EPS && by >= y - EPS && by + bd <= y + 1 + EPS).toBe(true);
    }
    const fake = {
      cell: () => ({ h: 1, ground: 'moss', deco: null }),
      homes: {},
      realm: () => 'pilze',
    } as unknown as World;
    expect(weltenpilzBoxes(fake, w.cell(...pilz.cells[0]!), 0, 0)).toEqual([]);
    // das Paket fragt zuerst die Orte, die antworten (PZ7), dann die Kante: vom Hut hinab ins Moos bleibt die Figur stehen
    const here = w.cell(...pilz.cells[0]!);
    const down = { ...here, h: PILZE.floor, deco: null, swell: undefined };
    const move = { here, walks: true, cell: (x: number, y: number) => w.cell(x, y) };
    expect(kanteBump(initialState(w), down, 0, 0, [], move)).toBe(true);
    expect(pack.rules!.bump(initialState(w), down, 0, 0, [], move)).toBe(true);
  });

  it('rund und oben eben: die Decke liegt genau auf der Höhe jedes Felds des Huts, jede Feldmitte auf dem Hut, der Rand rund', () => {
    const decke = (boxes: readonly Box[], z: number) => boxes.filter((b) => Math.abs(b[2] + b[5] - z) < EPS);
    for (const { x, y, c, boxes } of all()) {
      const top = decke(boxes, c.h);
      expect(top.length, `${x},${y}`).toBeGreaterThan(0);
      // die Mitte des Felds liegt unter der Decke: dort steht die Figur
      expect(
        top.some((b) => b[0] <= x + 0.5 && b[0] + b[3] >= x + 0.5 && b[1] <= y + 0.5 && b[1] + b[4] >= y + 0.5),
      ).toBe(true);
      // nichts ragt über die Decke hinaus außer den flachen Flecken
      for (const b of boxes) expect(b[2] + b[5]).toBeLessThanOrEqual(c.h + WELTENPILZ_LOOK.fleck.h + EPS);
    }
    // rund: alles innerhalb des Rands, und an der Diagonale reicht der Hut so weit wie an der Achse (je ein Viertel)
    const [mx, my] = pilz.mid;
    const reach = (dx: number, dy: number) => {
      let r = 0;
      for (const { boxes } of all())
        for (const b of boxes) {
          const corners = [
            [b[0], b[1]],
            [b[0] + b[3], b[1]],
            [b[0], b[1] + b[4]],
            [b[0] + b[3], b[1] + b[4]],
          ];
          for (const [px, py] of corners) {
            const d = Math.hypot(px! - mx, py! - my);
            if (Math.abs((px! - mx) * dy - (py! - my) * dx) < 0.3 * d && (px! - mx) * dx + (py! - my) * dy > 0)
              r = Math.max(r, d);
          }
        }
      return r;
    };
    const axis = reach(1, 0);
    const diag = reach(1, 1);
    expect(axis).toBeLessThanOrEqual(WELTENPILZ_LOOK.rand + Math.SQRT2 / WELTENPILZ_LOOK.grid + EPS);
    expect(Math.abs(axis - diag)).toBeLessThan(0.5);
  });

  it('der Stiel unter dem Hut, Luft unter dem Rand; alles durchscheinend wie die Hüte der Riesenpilze', () => {
    const [mx, my] = pilz.mid;
    const under = PILZE.floor + 0.5;
    for (const { x, y, boxes } of all()) {
      const low = boxes.filter((b) => b[2] < under);
      const d = Math.hypot(x + 0.5 - mx, y + 0.5 - my);
      if (d > WELTENPILZ_LOOK.knolle.r + 0.8) expect(low, `${x},${y}`).toEqual([]); // unter dem Rand Luft
      for (const b of boxes) expect(b[8], `${x},${y} ${b[2]}`).toBe('see');
    }
    // der Stiel ist eine Wand wie ein Rohr: ringsum ohne Lücke, auf dem Moos bis unter den Hut; innen nichts
    const L = WELTENPILZ_LOOK;
    const hutUnder = PILZE.weltenpilz.hut.top - L.dick;
    const at = (px: number, py: number) =>
      all()
        .find(({ x, y }) => x === Math.floor(px) && y === Math.floor(py))!
        .boxes.filter((b) => px >= b[0] && px <= b[0] + b[3] && py >= b[1] && py <= b[1] + b[4]);
    const gaps: number[] = [];
    for (let deg = 0; deg < 360; deg += 2) {
      const r = L.stiel - L.wand / 2;
      const [px, py] = [mx + r * Math.cos((deg * Math.PI) / 180), my + r * Math.sin((deg * Math.PI) / 180)];
      const here = at(px, py);
      const foot = Math.min(...here.map((b) => b[2]));
      const stem = here.some((b) => b[2] < PILZE.floor + 1 && b[2] + b[5] >= hutUnder - EPS);
      if (foot !== PILZE.floor || !stem) gaps.push(deg);
    }
    expect(gaps, 'Lücke in der Wand des Stiels').toEqual([]);
    expect(at(mx, my).every((b) => b[2] >= hutUnder - EPS)).toBe(true); // innen nichts, nur der Hut darüber
  });

  // Punkte oben auf den Quadern (Mitte und Ecken der Oberseite), wie in 3D: x, Höhe, z
  const tops = (boxes: readonly Box[]): V3[] =>
    boxes.flatMap(([bx, by, bz, bw, bd, bh]) =>
      [
        [0.5, 0.5],
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ].map(([i, j]): V3 => [bx + i! * bw, bz + bh, by + j! * bd]),
    );
  const eyeOf = (x: number, y: number, z: number, k: number) => camPose([x + 0.5, z, y + 0.5], CAM_REST, k, [0, 0]).eye;

  it('3D: Steht die Figur auf dem Hut oder der Kuppe, lässt der Durchblick vor ihr den Boden unter ihr ganz', () => {
    let checked = 0;
    const bad: string[] = [];
    const points = all().flatMap((o) => tops(o.boxes));
    for (const { x, y, c } of all())
      for (const k of [1, 1.8]) {
        const eye = eyeOf(x, y, c.h, k);
        const chest: V3 = [x + 0.5, c.h + 0.9, y + 0.5]; // Ziel des Durchblicks vor der Figur (`mwTarget`)
        const floor = points.filter((q) => q[1] <= c.h + WELTENPILZ_LOOK.fleck.h + EPS);
        checked += floor.length;
        bad.push(...floor.filter((p) => seeCut(eye, chest, p) > 0).map((p) => `${x},${y} k ${k}: ${p.join(',')}`));
      }
    expect(checked).toBeGreaterThan(10000);
    expect(bad.slice(0, 10)).toEqual([]);
  });

  it('3D: Hinter dem Hut auf dem Moos sieht die Kamera durch ihn auf die Figur', () => {
    const [mx, my] = pilz.mid;
    const boxes = all().flatMap((o) => o.boxes);
    let behind = 0;
    for (let y = Math.floor(my) - 7; y <= Math.floor(my) - 5; y++)
      for (let x = Math.floor(mx) - 2; x <= Math.floor(mx) + 2; x++) {
        if (standHeight(w, [], x, y) !== PILZE.floor) continue;
        const z = PILZE.floor;
        const cut = tops(boxes).some((p) => seeCut(eyeOf(x, y, z, 1), [x + 0.5, z + 0.9, y + 0.5], p) > 0);
        expect(cut, `${x},${y}`).toBe(true);
        behind++;
      }
    expect(behind).toBeGreaterThan(0);
  });

  it('die Flecken matt in den Farben ihrer Welten (die Blumen der Welten, halb im Lila des Huts), nie golden, nichts rot', () => {
    const spots = all().filter(({ c }) => c.note !== undefined);
    expect(spots.map(({ c }) => c.note).sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    for (const { c, boxes } of spots) {
      const tone = fleckTone(c.note!);
      expect(boxes.filter((b) => b[6] === tone[0] && b[7] === tone[1]).length).toBeGreaterThan(0);
    }
    // matt: jeder Fleck liegt zwischen der Farbe seiner Welt und dem Lila des Huts, weniger kräftig als die Welt
    const sat = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return Math.max(r!, g!, b!) - Math.min(r!, g!, b!);
    };
    FLECKEN.forEach((g, i) => {
      const [, top] = fleckTone(i);
      expect(top).not.toBe(MEADOW_FLOWERS[g][0]);
      expect(sat(top)).toBeLessThanOrEqual(Math.max(sat(MEADOW_FLOWERS[g][0]), sat(PILZE_COLORS.weltenpilz.hut[1])));
    });
    expect(new Set(FLECKEN.map((_, i) => fleckTone(i)[1])).size).toBe(8); // jede Welt eine eigene Farbe
    const golds = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light, '#e0b23c', '#ffd98a'].map((c) => c.toLowerCase());
    for (const { boxes } of all())
      for (const b of boxes)
        for (const col of [b[6], b[7]]) {
          expect(golds.includes(col.toLowerCase()), col).toBe(false);
          const [r, g, bl] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
          expect(r - Math.max(g, bl) < 90, col).toBe(true); // kein Rot (nur auf Hüten der Riesenpilze)
        }
  });

  it('`disc`: ein Feld ganz im Kreis ist ein Quader, am Rand nur die Stücke darin, zusammengefasst', () => {
    expect(disc(0, 0, [0.5, 0.5], 3, 1, 1, ['#000000', '#000000'])).toEqual([
      [0, 0, 1, 1, 1, 1, '#000000', '#000000', undefined, undefined],
    ]);
    expect(disc(5, 5, [0.5, 0.5], 1, 1, 1, ['#000000', '#000000'])).toEqual([]);
    const edge = disc(0, 0, [-0.5, 0.5], 1.2, 0, 1, ['#000000', '#000000']);
    const area = edge.reduce((a, b) => a + b[3] * b[4], 0);
    expect(area).toBeGreaterThan(0);
    expect(area).toBeLessThan(1);
    expect(edge.length).toBeLessThanOrEqual(WELTENPILZ_LOOK.grid);
  });
});

describe('Aufstieg auf den Weltenpilz sichtbar (#352 F3)', () => {
  // Rückmeldung 31.12.2026: „Auf den Pilz mit der Rutsche kommen ist nicht einfach. Man sieht den Weg nicht.“
  it('kein Riesenpilz näher als `frei` am Weltenpilz: kein Hut verdeckt Rampe und Antritt vom Ringweg und von der Lichtung aus', () => {
    const riesen = cells.filter((c) => c.kind === 'riese');
    expect(riesen.length).toBeGreaterThan(20);
    expect(riesen.filter((c) => dist(c.u, c.v) <= W.frei)).toEqual([]);
    // der breiteste Hut reicht nicht bis an den äußeren Rand der Rampe und lässt den Ringweg davor frei
    const half = Math.max(...PILZE.riesen.sizes.map((z) => z.half));
    expect(W.frei - half).toBeGreaterThan(W.rampe.outer + 2);
  });

  const EIGHT = [-1, 0, 1].flatMap((dv) => [-1, 0, 1].map((du) => [du, dv] as const)).filter(([du, dv]) => du || dv);
  const near = (u: number, v: number, f: (u: number, v: number) => boolean) =>
    EIGHT.some(([du, dv]) => f(u + du, v + dv));
  const foot = Math.min(...W.rampe.levels);

  it('Glitzerspur vom Ringweg: jeder Weg beginnt gleich neben dem Ringweg und reicht ohne Lücke bis an den Antritt oder das unterste Stück der Rampe', () => {
    // Rückmeldung: „Die Rampe muss vom Ringweg und von der Lichtung aus zu sehen sein“; vom Ringweg (19 bis 21 Felder)
    // liegt der Weltenpilz außerhalb des Bilds, der Anfang der Spur aber im Bild, wo immer ein Weg abzweigt
    const wege = glitzerWege();
    expect(wege).toHaveLength(W.glitzer.wege.length);
    const band = rutscheBand();
    const bahn = glitzerBahn();
    // im Süden, Westen, Norden und Osten (Winkel des Anfangs um den Weltenpilz)
    const sides = new Set(
      wege.map(
        ([[u, v] = [0, 0]]) => Math.round((((Math.atan2(v - MV, u - MU) * 180) / Math.PI + 360) % 360) / 90) % 4,
      ),
    );
    expect(sides).toEqual(new Set([0, 1, 2, 3]));
    for (const weg of wege) {
      const [first, last] = [weg[0]!, weg.at(-1)!];
      expect(near(...first, ringAt), `Anfang ${key(...first)}`).toBe(true);
      expect(
        near(...last, antrittAt) || near(...last, (u, v) => weltenpilzAt(u, v)?.h === foot),
        `Ende ${key(...last)}`,
      ).toBe(true);
      for (let i = 0; i < weg.length; i++) {
        const [u, v] = weg[i]!;
        // auf freiem Moos neben dem Weg, nicht auf dem Erdpfad, nicht unter der Hutrutsche, kein Pilz auf dem Feld
        expect(at(u, v)?.kind, key(u, v)).toBe('floor');
        expect(at(u, v)?.klein, key(u, v)).toBeUndefined();
        expect(band.has(key(u, v)), key(u, v)).toBe(false);
        if (!i) continue;
        // keine Lücke: höchstens `schritt` Felder bis zum nächsten (dazu das Runden aufs Feld, schräg √2), dazwischen
        // nur begehbares Moos oder Erdpfad
        const [pu, pv] = weg[i - 1]!;
        const d = Math.hypot(u - pu, v - pv);
        expect(d, `${key(pu, pv)} → ${key(u, v)}`).toBeLessThanOrEqual(W.glitzer.schritt + Math.SQRT2);
        for (let t = 0; t <= 1; t += 0.1) {
          const c = at(Math.round(pu + (u - pu) * t), Math.round(pv + (v - pv) * t));
          expect(c?.kind, `${key(pu, pv)} → ${key(u, v)}`).toMatch(/^(floor|path)$/);
        }
      }
    }
    // kein Riesenpilz, dessen Hut über die Spur reicht
    const half = Math.max(...PILZE.riesen.sizes.map((z) => z.half));
    for (const r of cells.filter((c) => c.kind === 'riese'))
      for (const k of bahn) {
        const [u, v] = k.split(',').map(Number) as [number, number];
        expect(Math.hypot(r.u - u, r.v - v), `Riesenpilz ${key(r.u, r.v)} über ${k}`).toBeGreaterThan(half + 0.5);
      }
    // zuerst die beiden am Antritt, kein Feld doppelt
    const all = glitzerSpots();
    expect(all.slice(0, 2)).toEqual([...W.glitzer.an]);
    for (const [u, v] of W.glitzer.an) expect(at(u, v)?.kind).toBe('floor');
    expect(new Set(all.map(([u, v]) => key(u, v))).size).toBe(all.length);
  });

  it('Glanzpunkte auf der Rampe: auf ihrem äußeren Rand von unten bis hinauf, nie unter der Hutrutsche', () => {
    const up = aufstiegSpots();
    expect(up.length).toBeGreaterThanOrEqual(8);
    const band = rutscheBand();
    for (const [u, v] of up) {
      expect(weltenpilzAt(u, v)?.kind, key(u, v)).toBe('rampe');
      expect(dist(u, v)).toBeGreaterThan(W.rampe.inner + 0.5); // außen, wo man sie sieht
      expect(band.has(key(u, v))).toBe(false);
    }
    // der Reihe nach hinauf: Winkel steigt, Höhe fällt nie, alle drei Stücke, der letzte oben am Hut
    const angles = up.map(([u, v]) => angle(u, v));
    expect(angles).toEqual([...angles].sort((a, b) => a - b));
    const hs = up.map(([u, v]) => weltenpilzAt(u, v)!.h);
    expect(hs).toEqual([...hs].sort((a, b) => a - b));
    expect(new Set(hs)).toEqual(new Set(W.rampe.levels));
    expect(W.rampe.to - angles.at(-1)!).toBeLessThan(W.glitzer.every);
    // eine Spur: keiner weiter als `every` Grad vom nächsten
    for (let i = 1; i < angles.length; i++)
      expect(angles[i]! - angles[i - 1]!).toBeLessThanOrEqual(W.glitzer.every + 20);
  });

  it.each([1, 309])(
    'Seed %i: Glitzerpilze und Glanzpunkte stehen als stille Körper auf ihren Feldern, in Silber und Rosa, nie golden; auf der Rampe flach',
    (seed) => {
      const w = pilzWorld(seed);
      const o = orteOf(w)!;
      expect(o.glitzer.length).toBe(glitzerSpots().length);
      expect(o.aufstieg.length).toBe(aufstiegSpots().length);
      const s = initialState(w);
      const all = orteBodies(s, w, { now: 0, frac: 0, reduced: false, lit: false });
      const pilze = all.filter((b) => b.id.startsWith('pilze:glitzer:'));
      const glanz = all.filter((b) => b.id.startsWith('pilze:aufstieg:'));
      expect(pilze.map((b) => [b.x, b.y])).toEqual(o.glitzer.map((p) => [...p]));
      expect(glanz.map((b) => [b.x, b.y])).toEqual(o.aufstieg.map((p) => [...p]));
      for (const b of [...pilze, ...glanz]) {
        expect(b.z).toBeCloseTo(w.cell(b.x, b.y).h, 1); // auf dem Moos, auf der Rampe auf ihrer Stufe
        expect(b.parts.some((p) => p[6] === GOLD.side || p[7] === GOLD.top || p[7] === ACTION_GOLD)).toBe(false);
        expect(b.parts.some((p) => p[7] === PILZE_COLORS.orte.silber[1] || p[7] === PILZE_COLORS.orte.rosa[1])).toBe(
          true,
        );
      }
      // auf der Rampe flach (höchstens ein paar Hundertstel hoch): Man geht darüber, kein Pilz steht im Weg
      for (const b of glanz) expect(Math.max(...b.parts.map((p) => p[2] + p[5]))).toBeLessThan(0.05);
      // Glitzerpilze auf dem Moos, Glanzpunkte auf der Rampe: jedes Feld bleibt begehbar
      for (const [x, y] of [...o.glitzer, ...o.aufstieg]) expect(standHeight(w, [], x, y)).not.toBeNull();
      for (const [x, y] of o.glitzer) expect(w.cell(x, y)).toMatchObject({ ground: 'moss', h: PILZE.floor });
    },
  );
});
