// Seil und Masten der Eichelgondel (#168 Aufgabe C2, Rückmeldung des Vaters vom 13.12.2026: „da fehlt das Seil
// rundherum“): Das Seil deckt die ganze Runde ohne Lücke, die Gondel hängt in jedem Bild daran (abgetastet je Bild wie
// beim Test „geschmeidig“, auch bei reduzierter Bewegung und auf der Station), die Masten stehen neben der Runde abseits
// der Wege, nie unter der Krone oder am Seilzug, das Seil läuft nie über die begehbare Krone; 2D und 3D zeigen dieselben
// Stücke, je Reihe bzw. je Mast; wenige Quader, kein Rot, kein Gold. Ganze Welten: Seeds der Stichprobe.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import type { Point } from '../../../../data/games/mitwachsen';
import { GONDEL_SIZE, ROPE } from '../../../../data/games/worlds/wald/mitwachsen-gondel-model';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell } from '../../mitwachsen-cell';
import { wideIn, wideRow } from '../../mitwachsen-crowns';
import { initialState, step, type Cmd, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { FAHRT_PACK, WALD_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { DIRS, projection, type Dir } from '../../../../lib/games/front';
import { heightOn } from '../../../../lib/games/ribbon';
import { KRONE, kroneRoute, stonesIn } from './mitwachsen-gondel';
import { KRONE_ID, gondelBodies } from './mitwachsen-gondel-look';
import { bare, placeGondel } from './mitwachsen-gondel-place';
import {
  GRID,
  MAST,
  SEIL_WIDE,
  THICK,
  mastBoxes,
  mastDeco,
  mastsOf,
  ropeAnchors,
  ropeAt,
  ropeAtAnchor,
  ropeBoxes,
  ropeWide,
  seilDeco3d,
} from './mitwachsen-gondel-seil-look';
import { crownDeck, shaftOf, waldAnchors } from './mitwachsen-wald-baum-look';
import { cellOf, waldPlan } from './mitwachsen-wald';
import { decoCells } from './mitwachsen-wald-orte';
import { view } from './view-2d';
import { view3d } from './view-3d';
import { pack } from '.';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

const SEEDS = seedsFor(seedRange(1, 20));
const waldWorld = (seed: number) => worldOf(seed, [WALD_PACK]);
const key = (x: number, y: number) => `${x},${y}`;
const cheb = (a: readonly number[], b: readonly number[]) => Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!));

/** Abstand eines Punkts (Feld-Koordinaten, Höhe) zu einem Quader (0: darin) */
function boxDist(b: Box, x: number, y: number, z: number): number {
  const d = (v: number, lo: number, size: number) => Math.max(lo - v, 0, v - (lo + size));
  return Math.hypot(d(x, b[0], b[3]), d(y, b[1], b[4]), d(z, b[2], b[5]));
}
const nearest = (boxes: readonly Box[], x: number, y: number, z: number) =>
  Math.min(...boxes.map((b) => boxDist(b, x, y, z)));

/** Rot überwiegt Grün nie deutlich; kein Gold (das Zeichen „noch nicht gefahren“ trägt nur der Hut) */
const notRed = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16) < 60;

describe('Seil der Eichelgondel: durchgehend rund um die Runde', () => {
  it.each(SEEDS)('Seed %i: jeder Punkt der Runde liegt am Seil, die Runde ist geschlossen, wenige Quader', (seed) => {
    const w = waldWorld(seed);
    const r = kroneRoute(w)!;
    const len = r.path.length - 1;
    const boxes = ropeBoxes(w);
    // seit #188 F2 glatte Stücke, je Feld der Runde etwa eins (bis F1 gemessen 541 bis 545 Quader im Raster): billig,
    // je Welt einmal gebaut
    expect(boxes.length).toBeGreaterThan(len * 0.8);
    expect(boxes.length).toBeLessThan(len * 3);
    const bad: string[] = [];
    for (let i = 0; i <= len * 20; i++) {
      const a = ropeAt(w, i / 20)!;
      if (nearest(boxes, a.x, a.y, a.z) > 1e-9) bad.push(`${(i / 20).toFixed(2)}`);
      // genau auf dem Band: waagerecht darauf, in der Höhe in seiner Dicke (ohne Raster)
      const on = boxes.some((q) => {
        const z = q[10] && heightOn(q[10].pts, a.x - q[0], a.y - q[1]);
        return z !== undefined && Math.abs(q[2] + z + q[10]!.h / 2 - a.z) < q[10]!.h / 2;
      });
      if (!on) bad.push(`neben dem Band bei ${(i / 20).toFixed(2)}`);
    }
    expect(bad).toEqual([]);
    const [a, b] = [ropeAt(w, 0)!, ropeAt(w, len)!];
    expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeLessThan(1e-9);
    // dünn: jedes Band `THICK` breit, höchstens doppelt so dick
    for (const q of boxes) {
      const p = q[10]!.pts;
      expect(Math.hypot(p[3]! - p[0]!, p[4]! - p[1]!)).toBeCloseTo(THICK, 9);
      expect(q[10]!.h).toBeLessThanOrEqual(2 * THICK + 1e-9);
    }
  });

  it.each(SEEDS)('Seed %i: ohne Lücke: die Quader hängen Ecke an Ecke aneinander, eine einzige Kette', (seed) => {
    const w = waldWorld(seed);
    const boxes = ropeBoxes(w);
    const span = (b: Box, k: number) => [b[k] as number, (b[k] as number) + (b[k + 3] as number)] as const;
    const touch = (p: Box, q: Box) =>
      [0, 1, 2].every((k) => span(p, k)[0] <= span(q, k)[1] + 1e-9 && span(q, k)[0] <= span(p, k)[1] + 1e-9);
    const seen = new Set([0]);
    const todo = [0];
    while (todo.length) {
      const i = todo.pop()!;
      boxes.forEach((q, j) => {
        if (!seen.has(j) && touch(boxes[i]!, q)) {
          seen.add(j);
          todo.push(j);
        }
      });
    }
    expect(seen.size).toBe(boxes.length);
  });

  it.each(SEEDS)('Seed %i: nie über der begehbaren Krone, weit weg vom Seilzug', (seed) => {
    const w = waldWorld(seed);
    const r = kroneRoute(w)!;
    const len = r.path.length - 1;
    const deck = crownDeck(w)!;
    const shaft = shaftOf(w)!;
    let min = Infinity;
    let shaftMin = Infinity;
    for (let i = 0; i <= len * 10; i++) {
      const a = ropeAt(w, i / 10)!;
      for (const [x, y] of deck.cells)
        min = Math.min(min, Math.hypot(Math.max(x - a.x, 0, a.x - x - 1), Math.max(y - a.y, 0, a.y - y - 1)));
      shaftMin = Math.min(shaftMin, Math.hypot(a.x - shaft.at[0] - 0.5, a.y - shaft.at[1] - 0.5));
    }
    // gemessen: ein halbes Feld neben dem nächsten Feld der Krone
    expect(min).toBeGreaterThanOrEqual(0.4);
    expect(shaftMin).toBeGreaterThan(4);
  });
});

describe('Die Gondel hängt in jedem Bild am Seil', () => {
  const TICK: Cmd = { type: 'tick' };
  const RULES = [pack, FAHRT_PACK];

  function awake(w: World): State {
    const s0 = initialState(w);
    const [x, y] = w.homes.wald.bed;
    return {
      ...s0,
      sleeping: false,
      wokeAt: -1000,
      tick: 5000,
      player: { x, y: y + 1, dir: 's' },
      laps: { [KRONE]: 2 },
    };
  }

  /** An der Station einsteigen: von einem freien Nachbarfeld hineinlaufen */
  function board(s: State, w: World): State {
    const r = kroneRoute(w)!;
    const p = r.stops.home;
    for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
      const [x, y] = [p[0] - dx, p[1] - dy];
      if (r.on.has(key(x, y)) || standHeight(w, s.openGates, x, y) === null) continue;
      if (!canStep(w, s.openGates, x, y, p[0], p[1])) continue;
      const animals = s.animals.filter((a) => a.aloft || a.buddy || cheb([a.x, a.y], p) > 1);
      return step(
        { ...s, animals, player: { x, y, dir } },
        w,
        { type: 'move', dir, fresh: true },
        undefined,
        undefined,
        RULES,
      ).state;
    }
    throw new Error('kein Platz an der Station');
  }

  /** Der Punkt, an dem der Bügel greift (Mitte der Klemme), und sein Abstand zum Seil */
  const grip = (w: World, b: { x: number; y: number; z: number }) =>
    nearest(ropeBoxes(w), b.x + 0.5, b.y + 0.5, b.z + ROPE.z);

  it.each([1, 7, 42])(
    'Seed %i: zwei Runden Bild für Bild (auch zwischen den Takten und bei reduzierter Bewegung)',
    (seed) => {
      const w = waldWorld(seed);
      let cur = board(awake(w), w);
      expect(cur.ride?.id).toBe(KRONE);
      let worst = 0;
      let frames = 0;
      for (let k = 0; k < 800 && cur.ride; k++) {
        for (const frac of [0, 0.25, 0.5, 0.75])
          for (const reduced of [false, true]) {
            const b = gondelBodies(cur, w, { now: k * 50, frac, reduced, lit: false }).find((x) => x.id === KRONE_ID)!;
            worst = Math.max(worst, grip(w, b));
            frames++;
          }
        cur = step(cur, w, TICK, undefined, undefined, RULES).state;
      }
      expect(cur.ride).toBeUndefined();
      expect(frames).toBeGreaterThan(2000);
      // die Klemme (Kantenlänge `ROPE.clamp`) umschließt das Seil in jedem Bild
      expect(worst).toBeLessThan(ROPE.clamp / 2 - THICK / 2);
      // und auf der Station, bevor und nachdem sie fährt
      const parked = gondelBodies(cur, w, { now: 0, frac: 1, reduced: false, lit: false }).find(
        (x) => x.id === KRONE_ID,
      )!;
      expect(grip(w, parked)).toBeLessThan(ROPE.clamp / 2 - THICK / 2);
    },
  );

  it('der Bügel reicht vom Stiel bis an das Seil, die Klemme sitzt genau darauf', () => {
    expect(ROPE.z).toBeGreaterThan(GONDEL_SIZE.stem);
    expect(ROPE.clamp).toBeGreaterThan(GRID + THICK); // größer als das Raster: das Seil liegt immer in ihr
  });
});

describe('Masten: neben der Runde, abseits der Wege', () => {
  it.each(SEEDS)('Seed %i: alle Masten stehen, fest, neben der Runde, nicht auf Wegen, Station oder Krone', (seed) => {
    const w = waldWorld(seed);
    const r = kroneRoute(w)!;
    const cells = decoCells(w, 'gondelmast');
    expect(cells).toHaveLength(WALD.gondel.masts.length);
    const deck = crownDeck(w)!;
    const shaft = shaftOf(w)!;
    const stones = stonesIn(w);
    const seats = new Set(r.seats.home.map(([x, y]) => key(x, y)));
    for (const m of mastsOf(w)) {
      const [x, y] = m.at;
      const c = w.cell(x, y);
      expect(c.solid).toBe(true);
      expect(c.trail, `Mast ${key(x, y)} auf dem Ringweg`).toBeFalsy();
      expect(c.ground, `Mast ${key(x, y)} auf dem Waldweg`).not.toBe('path');
      expect(r.on.has(key(x, y)), `Mast ${key(x, y)} unter der Runde`).toBe(false);
      expect(seats.has(key(x, y))).toBe(false);
      expect(cheb(m.at, r.stops.home)).toBeGreaterThan(1); // die Station bleibt ringsum frei
      for (const s of stones) expect(cheb(m.at, s)).toBeGreaterThanOrEqual(1);
      expect(Math.min(...deck.cells.map((d) => cheb(d, m.at)))).toBeGreaterThanOrEqual(2);
      expect(cheb(m.at, shaft.at)).toBeGreaterThanOrEqual(3);
      // die Gondel (halbe Breite samt Hut) streift den Pfosten nie, der Arm bleibt kurz (gemessen 0,92 bis 1,34)
      const d = Math.hypot(m.rope.x - x - 0.5, m.rope.y - y - 0.5);
      expect(d).toBeGreaterThan(GONDEL_SIZE.hw + MAST.post / 2 + 0.1);
      expect(d).toBeLessThan(1.6);
      // die Rolle am Ende des Arms umschließt das Seil, der Arm liegt darüber
      const boxes = mastBoxes(w, c, x, y);
      expect(nearest(boxes, m.rope.x, m.rope.y, m.rope.z)).toBe(0);
      // nie genau auf der Höhe der Ebene der Krone (2D hielte ihn sonst für ihren Boden)
      for (const b of boxes) expect(Math.abs(b[2] + b[5] - deck.z)).toBeGreaterThan(1e-6);
    }
    // um jeden Mast herum bleibt alles begehbar, was es vorher war: Die Wege prüft mitwachsen-wald.test.ts
    // („vom Bett aus zu Fuß jedes begehbare Feld des Grundrisses“, nur die Masten ausgenommen)
  });

  it('jeder Seed: alle Masten stehen auf freiem Boden des Grundrisses, nie auf Ringweg oder Waldweg', () => {
    // Die Masten setzt der Bau gleich nach dem Grundriss (`placeGondel`), vor allem, was vom Seed abhängt; der Seed
    // dreht und verschiebt den Grundriss nur (`at`). Was hier steht, gilt also für jeden Seed
    const plan = waldPlan();
    const map = new Map([...plan.values()].map((c) => [key(c.u, c.v), cellOf(c)]));
    for (const [u, v] of WALD.gondel.masts) {
      const c = map.get(key(u, v));
      expect(bare(c), `Mast ${key(u, v)}`).toBe(true);
      expect(c!.trail).toBeFalsy();
      expect(c!.ground).not.toBe('path');
    }
    const put = (p: Point, c: Cell) => map.set(key(...p), c);
    placeGondel((u, v) => [u, v], map, put);
    for (const [u, v] of WALD.gondel.masts)
      expect(map.get(key(u, v))).toMatchObject({ deco: 'gondelmast', solid: true });
    // ein Mast auf einem Waldweg bliebe weg (und der Test „alle Masten stehen“ schlüge an)
    const [mu, mv] = WALD.gondel.masts[0]!;
    const onPath = new Map([...plan.values()].map((c) => [key(c.u, c.v), cellOf(c)]));
    onPath.set(key(mu, mv), { ...onPath.get(key(mu, mv))!, ground: 'path' });
    placeGondel(
      (u, v) => [u, v],
      onPath,
      (p, c) => onPath.set(key(...p), c),
    );
    expect(onPath.get(key(mu, mv))!.deco).not.toBe('gondelmast');
  });

  it.each(SEEDS)('Seed %i: Masten verteilt über die Runde, nie mehr als 30 Felder ohne Halt', (seed) => {
    const w = waldWorld(seed);
    expect(mastsOf(w)).toHaveLength(WALD.gondel.masts.length);
    const len = kroneRoute(w)!.path.length - 1;
    const ps = [0, ...mastsOf(w).map((m) => m.p)].sort((a, b) => a - b);
    const gaps = ps.map((p, i) => (ps[i + 1] ?? ps[0]! + len) - p);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(30);
  });
});

describe('Seil und Masten im Bild', () => {
  it.each(SEEDS)(
    'Seed %i: 2D: das Seil in Stücken je Reihe, jedes in seiner Reihe, zusammen genau das Seil',
    (seed) => {
      const w = waldWorld(seed);
      const anchors = ropeAnchors(w);
      const at = view.wide!.at(w);
      // je Welt dieselben Listen (jedes Bild fragt danach), kein Feld doppelt, keins auf Krone oder Baumhaus
      expect(view.wide!.at(w)).toBe(at);
      expect(ropeAnchors(w)).toBe(anchors);
      expect(SEIL_WIDE.at(w)).toBe(anchors);
      expect(at).toEqual([...waldAnchors(w), ...anchors]);
      expect(new Set(at.map(([x, y]) => key(x, y))).size).toBe(at.length);
      const crown = new Set(waldAnchors(w).map(([x, y]) => key(x, y)));
      const all: Box[] = [];
      for (const [x, y] of anchors) {
        expect(crown.has(key(x, y))).toBe(false);
        const boxes = ropeWide(w, x, y)!;
        expect(view.wide!.draw(w, x, y)).toBe(boxes); // so zeichnet es 2D wirklich
        expect(wideRow(y, boxes)).toBe(y);
        all.push(...boxes);
      }
      expect(all.length).toBe(ropeBoxes(w).length);
      expect(new Set(all)).toEqual(new Set(ropeBoxes(w)));
    },
  );

  it('2D: die Stücke kommen ins Bild, im Nebel nichts; die Masten als Ding ihres Felds', () => {
    const w = waldWorld(1);
    const anchors = ropeAnchors(w);
    // mit allem bekannt kommen die Stücke ins Bild, die darin liegen
    const r = kroneRoute(w)!;
    const [hx, hy] = r.stops.home;
    const P = projection(hx + 0.5, hy + 0.5, 960, 540);
    const shown = wideIn([view], w, { width: 1920, height: 1080, explored: () => true }, P);
    expect(shown.some((d) => anchors.some(([x, y]) => d.key === `wide|${x},${y}`))).toBe(true);
    // im Nebel nichts
    expect(wideIn([{ wide: SEIL_WIDE }], w, { width: 1920, height: 1080, explored: () => false }, P)).toEqual([]);
    expect(view.decos.gondelmast).toBe(mastDeco);
    const [mx, my] = mastsOf(w)[0]!.at;
    expect(mastDeco(w, w.cell(mx, my), mx, my, {} as never)).toEqual(mastBoxes(w, w.cell(mx, my), mx, my));
  });

  it.each(SEEDS)('Seed %i: 3D: jedes Stück des Seils hängt an genau einem Mast oder der Station', (seed) => {
    const w = waldWorld(seed);
    const r = kroneRoute(w)!;
    const holds = [r.stops.home, ...mastsOf(w).map((m) => m.at)];
    const all = holds.flatMap(([x, y]) => ropeAtAnchor(w, x, y));
    expect(all.length).toBe(ropeBoxes(w).length);
    expect(new Set(all)).toEqual(new Set(ropeBoxes(w)));
    expect(view3d.decos.gondelmast).toBe(seilDeco3d);
    for (const [x, y] of holds.slice(1))
      expect(seilDeco3d(w, w.cell(x, y), x, y, {} as never)).toEqual([
        ...mastBoxes(w, w.cell(x, y), x, y),
        ...ropeAtAnchor(w, x, y),
      ]);
    // jedes Stück nah an seinem Halt: 3D baut es im Stück dieses Felds (5 × 5 Stücke um die Figur)
    for (const [x, y] of holds)
      for (const b of ropeAtAnchor(w, x, y)) expect(Math.hypot(b[0] - x, b[1] - y)).toBeLessThan(24);
  });

  it('Farben: dunkles Seil, Holz und Rinde, ein Stein; kein Rot, kein Gold', () => {
    const w = waldWorld(1);
    const colors = [...ropeBoxes(w), ...mastsOf(w).flatMap((m) => mastBoxes(w, w.cell(...m.at), ...m.at))].flatMap(
      (b) => [b[6], b[7]],
    );
    expect(colors.filter((c) => !notRed(c))).toEqual([]);
    expect(colors).not.toContain('#f0a531');
  });
});
