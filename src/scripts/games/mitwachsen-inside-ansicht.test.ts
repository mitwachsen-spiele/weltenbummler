// Ansicht drinnen (#234 P6), neutral in mitwachsen-inside-camera.ts, -look.ts und -turn.ts: die Kamera über der
// Schulter an kleinen Plänen, Drehen im Bild, die Pfeile drinnen, und an der gebauten Pyramide in der Wüste (beide
// Schalter nur hier an) die Kamera an jeder Ecke und jedem Treppenabsatz (Spieltest vom 24.12.2026, verbindlich): Sie
// blickt in Blickrichtung der Figur, und die Figur ist zu sehen. Dazu Boden, Wände, Laternen und keine Decke.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryInside, tryLive } from '../../data/games/mitwachsen-live';
import type { Dir } from '../../lib/games/front';
import {
  SHOULDER,
  blockers,
  follow,
  forward,
  shoulderOf,
  viewOf,
  type InsideCell,
  type InsideGrid,
  type InsidePose,
} from './mitwachsen-inside-camera';
import {
  STEP,
  bandParts,
  floorParts,
  insideGrid,
  lanternSpots,
  wallParts,
  wallsNear,
  type InsideLook,
  type LookGrid,
} from './mitwachsen-inside-look';
import { CLOCK, HALF_MS, MAX_TURN_DEG, QUARTER_MS } from './mitwachsen-inside-turn';
import { ShownTurn, shownAt, steerInside, turnShow } from './mitwachsen-inside-steer';
import type { InsideWay } from './mitwachsen-pack-types';
import { createWorld, type World } from './mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK } from './test-worlds';

/** Gitter aus Text: `#` Wand (Oberkante 2), `.` Boden 0, Ziffer Boden dieser Höhe */
function gridOf(rows: readonly string[]): InsideGrid {
  return (x, y) => {
    const ch = rows[y]?.[x] ?? '#';
    return ch === '#' ? { wall: true, h: 2 } : { wall: false, h: ch === '.' ? 0 : Number(ch) };
  };
}
const pose = (x: number, y: number, quarter: number, z = 0): InsidePose => ({ x, y, z, quarter });
/** Blickt die Kamera in Blickrichtung (waagrecht genau entlang, nie seitlich)? */
function alongFacing(eye: readonly number[], look: readonly number[], quarter: number) {
  const [fx, fz] = forward(quarter);
  const [dx, dz] = [look[0]! - eye[0]!, look[2]! - eye[2]!];
  return Math.abs(dx * fz - dz * fx) < 1e-9 && dx * fx + dz * fz > 0;
}
const mid = (p: InsidePose): [number, number, number] => [p.x + 0.5, p.z + SHOULDER.body, p.y + 0.5];

describe('Ansicht drinnen: Kamera über der Schulter', () => {
  const hall = gridOf(['########', '#......#', '#......#', '#......#', '#......#', '#......#', '#......#', '########']);

  it('mit Platz hinten: gewohnte Lage, gerade hinter der Figur', () => {
    expect(shoulderOf(hall, pose(3, 4, 2))).toEqual({ back: SHOULDER.back, up: SHOULDER.up });
    const v = viewOf(hall, pose(3, 4, 2)); // Blick nach Süden, hinten drei Felder Halle
    expect(v.eye[0]).toBeCloseTo(3.5);
    expect(v.eye[1]).toBe(SHOULDER.up);
    expect(v.eye[2]).toBeCloseTo(4.5 - SHOULDER.back);
    expect(alongFacing(v.eye, v.look, 2)).toBe(true);
  });

  it('Wand gleich hinter der Figur: steiler von oben, nicht zur Seite, die Linie zur Figur geht über die Wand', () => {
    const p = pose(3, 1, 2); // Blick nach Süden, hinten (Norden) gleich die Wand
    const v = viewOf(hall, pose(3, 6, 0)); // Blick nach Norden, hinten die Südwand
    const cam = shoulderOf(hall, pose(3, 6, 0));
    expect(cam.up).toBeGreaterThan(SHOULDER.up);
    expect(cam.up).toBeLessThanOrEqual(SHOULDER.cap);
    expect(v.eye[0]).toBeCloseTo(3.5);
    expect(alongFacing(v.eye, v.look, 0)).toBe(true);
    expect(blockers(hall, v.eye, mid(pose(3, 6, 0)))).toEqual([]);
    expect(blockers(hall, viewOf(hall, p).eye, mid(p))).toEqual([]);
  });

  it('in jeder Lage und jedem Zwischenwinkel einer Drehung: in Blickrichtung, Figur frei, Auge nie in einer Wand', () => {
    const maze = gridOf([
      '##########',
      '#..#######',
      '#..#######',
      '#........#',
      '#........#',
      '####11####',
      '####11####',
      '####..####',
      '##########',
    ]);
    const bad: string[] = [];
    for (let y = 0; y < 9; y++)
      for (let x = 0; x < 10; x++) {
        const c = maze(x, y);
        if (c.wall) continue;
        for (let q = 0; q < 4; q += 0.125) {
          const p = pose(x, y, q, c.h);
          const v = viewOf(maze, p);
          const e = maze(Math.floor(v.eye[0]), Math.floor(v.eye[2]));
          if (!alongFacing(v.eye, v.look, q) || blockers(maze, v.eye, mid(p)).length || v.eye[1] < e.h)
            bad.push(`${x},${y},${q}`);
        }
      }
    expect(bad).toEqual([]);
  });

  it('Glätten: näher und höher sofort, zurück sanft', () => {
    const cam = { back: 2, up: 3 };
    expect(follow(cam, { back: 1, up: 4 }, 0.016)).toEqual({ back: 1, up: 4 });
    const back = follow(cam, { back: 2.8, up: 2.15 }, 0.016);
    expect(back.back).toBeGreaterThan(2);
    expect(back.back).toBeLessThan(2.8);
    expect(back.up).toBeLessThan(3);
    expect(back.up).toBeGreaterThan(2.15);
  });

  it('Sichtlinie: eine Wand dazwischen wird gefunden', () => {
    const g = gridOf(['#####', '#.#.#', '#####']);
    expect(blockers(g, [1.5, 0.6, 1.5], [3.5, 0.6, 1.5])).toEqual([[2, 1]]);
    expect(blockers(g, [1.5, 6.5, 1.5], [3.5, 0.6, 1.5])).toEqual([]); // steil von oben über die Wand
  });
});

describe('Ansicht drinnen: Drehen im Bild und Pfeile', () => {
  it('Drehung im Bild: Viertel in QUARTER_MS, umdrehen in HALF_MS, nie schneller als MAX_TURN_DEG', () => {
    const t = turnShow(0, 1, 1000);
    expect(t.ms).toBe(QUARTER_MS);
    expect(shownAt(t, 1000)).toBe(0);
    expect(shownAt(t, 1000 + QUARTER_MS)).toBe(1);
    expect(turnShow(0, -2, 0).ms).toBe(HALF_MS);
    let peak = 0;
    for (const by of [1, -1, 2]) {
      const u = turnShow(0, by, 0);
      for (let ms = 0; ms < u.ms; ms += 5)
        peak = Math.max(peak, (Math.abs(shownAt(u, ms + 5) - shownAt(u, ms)) * 90) / 0.005);
    }
    expect(peak).toBeLessThanOrEqual(MAX_TURN_DEG + 1);
  });

  it('der Blick im Bild folgt den Regeln sanft, den kurzen Weg; sofort bei reduzierter Bewegung', () => {
    const s = new ShownTurn();
    expect(s.at('n', 0)).toBe(0);
    expect(s.turning).toBe(false);
    const half = s.at('w', 100); // links herum
    expect(half).toBe(0);
    expect(s.turning).toBe(true);
    expect(s.at('w', 100 + QUARTER_MS / 2)).toBeLessThan(0);
    expect(s.at('w', 100 + QUARTER_MS)).toBe(-1);
    expect(s.turning).toBe(false);
    expect(s.at('e', 2000, true)).toBe(1); // umdrehen, sofort
    expect(s.at('s', 3000)).toBe(1);
    expect(s.at('s', 3000 + QUARTER_MS)).toBe(2);
  });

  it('Pfeile drinnen: hoch vor, links und rechts drehen nur bei neuem Druck, runter umdrehen, nie während einer Drehung', () => {
    const m = (dir: Dir, fresh = true) => ({ type: 'move' as const, dir, ...(fresh ? { fresh: true as const } : {}) });
    expect(steerInside(m('n'), 'e', false)).toEqual({ type: 'move', dir: 'e', fresh: true });
    expect(steerInside(m('n', false), 'e', true)).toEqual({ type: 'move', dir: 'e' }); // gehalten läuft weiter
    expect(steerInside(m('w'), 'e', false)).toEqual({ type: 'move', dir: 'n', turn: true, fresh: true });
    expect(steerInside(m('e'), 'e', false)).toEqual({ type: 'move', dir: 's', turn: true, fresh: true });
    expect(steerInside(m('s'), 'e', false)).toEqual({ type: 'move', dir: 'w', turn: true, fresh: true });
    expect(steerInside(m('w', false), 'e', false)).toBeNull(); // gehalten dreht nichts
    expect(steerInside(m('e'), 'e', true)).toBeNull(); // das Bild dreht noch
    const tap = { type: 'move' as const, dir: 'w' as Dir, tap: true as const };
    expect(steerInside(tap, 'e', false)).toBe(tap);
  });
});

/** Aussehen ohne Bezug zu einem Ort (die Farben bringt das Paket) */
const LOOK: InsideLook = {
  colors: {
    wall: '#cfa66c',
    wallTop: '#a98656',
    floor: '#b98f58',
    floorTop: '#c9a26c',
    band: '#b97f45',
    bandDot: '#ecd08a',
    lamp: '#ffd98a',
    bracket: '#6b4a30',
  },
  skins: { wall: 'eisblock', floor: 'stoff' },
  bottom: 0.6,
};

describe('Ansicht drinnen: die gebaute Pyramide', () => {
  const RULES = [SAND_PACK, PYRAMIDE_PACK];
  let world: World;
  let way: InsideWay;
  let grid: LookGrid;
  beforeAll(() => {
    tryLive('sand');
    tryInside('pyramide');
    world = createWorld(1, RULES);
    way = world.insides!.get('pyramide')!;
    grid = insideGrid(world, way);
  });
  afterAll(() => {
    tryLive('sand', false);
    tryInside('pyramide', false);
  });
  const cell = (x: number, y: number): InsideCell => grid.cell(x, y);
  const open = (x: number, y: number, d: Dir) => !cell(x + STEP[d][0], y + STEP[d][1]).wall;

  it('Gitter: jedes Feld der Gegend ist Boden (alle drei Etagen), alles andere Wand mit Oberkante 2 über dem Boden', () => {
    const floors = new Set(grid.floors.map(([x, y]) => `${x},${y}`));
    expect(floors.size).toBe(grid.floors.length);
    expect(grid.floors.every(([x, y]) => world.cell(x, y).region === 'pyramide')).toBe(true);
    expect(floors.size).toBeGreaterThanOrEqual(1102); // begehbar 384 + 412 + 306, dazu Bett und Sarkophag
    for (const t of [...way.landing, ...[...way.stairs.values()].map((s) => s.to)])
      expect(floors.has(`${t[0]},${t[1]}`)).toBe(true);
    const low = wallsNear(grid).filter(([x, y]) => {
      const near = CLOCK.map((d) => cell(x + STEP[d][0], y + STEP[d][1])).filter((c) => !c.wall);
      return near.some((c) => cell(x, y).h < c.h + 2);
    });
    expect(low).toEqual([]);
  });

  it('an jeder Ecke und jedem Treppenabsatz: Kamera in Blickrichtung, die Figur frei zu sehen, auch beim Drehen', () => {
    const landings = [...way.landing, ...[...way.stairs.values()].map((s) => s.to)];
    const corners = grid.floors.filter(([x, y]) => {
      const n = CLOCK.filter((d) => open(x, y, d));
      return n.length === 2 && !(open(x, y, 'n') && open(x, y, 's')) && !(open(x, y, 'e') && open(x, y, 'w'));
    });
    expect(corners.length).toBeGreaterThan(20);
    const bad: string[] = [];
    let steep = 0;
    for (const [x, y] of [...corners, ...landings]) {
      const z = cell(x, y).h;
      for (let q = 0; q < 4; q += 0.25) {
        const p = pose(x, y, q, z);
        const cam = shoulderOf(grid.cell, p);
        const v = viewOf(grid.cell, p, 'schulter', cam);
        if (cam.up > SHOULDER.up) steep++;
        if (!alongFacing(v.eye, v.look, q) || blockers(grid.cell, v.eye, mid(p)).length) bad.push(`${x},${y},${q}`);
      }
    }
    expect(bad).toEqual([]);
    expect(steep).toBeGreaterThan(0); // an Ecken fehlt hinten Platz: dort steiler von oben
  });

  it('überall in jeder Richtung: Figur frei zu sehen, Kamera nie tiefer als die Oberkante unter ihr', () => {
    const bad: string[] = [];
    for (const [x, y] of grid.floors)
      for (let q = 0; q < 4; q++) {
        const p = pose(x, y, q, cell(x, y).h);
        const v = viewOf(grid.cell, p);
        const under = cell(Math.floor(v.eye[0]), Math.floor(v.eye[2]));
        if (blockers(grid.cell, v.eye, mid(p)).length || v.eye[1] <= under.h) bad.push(`${x},${y},${q}`);
      }
    expect(bad).toEqual([]);
  });

  it('Teile: Boden je Feld, Wände nur am Gang, keine Decke, Band an den Wänden, kein Rot', () => {
    const floor = floorParts(grid, LOOK, true);
    expect(floor).toHaveLength(grid.floors.length);
    const walls = wallParts(grid, LOOK, true);
    const topOf = (p: (typeof walls)[number]) => p[2] + p[5];
    const highest = Math.max(...walls.map(topOf));
    // nichts liegt über den Gängen höher als die Wände: keine Decke
    expect([...floor, ...bandParts(grid, LOOK)].every((p) => p[2] + p[5] <= highest)).toBe(true);
    expect(walls.every((p) => p[9]?.skin === 'eisblock')).toBe(true);
    expect(wallParts(grid, LOOK, false).every((p) => p[9] === undefined)).toBe(true);
  });

  it('Laternen: an Ankunft und Treppen zuerst, dann verteilt, je mindestens den Abstand voneinander, an einer Wand', () => {
    const first = [...way.landing, ...[...way.stairs.values()].map((s) => s.to)];
    const ls = lanternSpots(grid, 6, first);
    expect(ls.length).toBeGreaterThan(20);
    expect(ls[0]).toMatchObject({ x: first[0]![0], y: first[0]![1] });
    for (const [i, a] of ls.entries()) {
      expect(cell(a.x + STEP[a.to][0], a.y + STEP[a.to][1]).wall).toBe(true);
      for (const b of ls.slice(i + 1))
        expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThanOrEqual(6);
    }
    // in jeder Etage Licht: jedes Feld höchstens 9 Felder (Schachbrett) von einer Laterne
    const far = grid.floors.filter(([x, y]) => ls.every((l) => Math.max(Math.abs(l.x - x), Math.abs(l.y - y)) > 9));
    expect(far).toEqual([]);
  });
});
