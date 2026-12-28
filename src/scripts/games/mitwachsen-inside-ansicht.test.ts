// Ansicht drinnen (#234 P6), neutral in mitwachsen-inside-camera.ts, -look.ts und -turn.ts: die Kamera über der
// Schulter an kleinen Plänen, Drehen im Bild, die Pfeile drinnen, und an der gebauten Pyramide in der Wüste (beide
// Schalter nur hier an) die Kamera an jeder Ecke und jedem Treppenabsatz (Spieltest vom 24.12.2026, verbindlich): Sie
// blickt in Blickrichtung der Figur, die Figur ist im Bild und zu sehen (Wände dazwischen werden durchsichtig, höchstens
// zwei), die Kamera steht nie steiler als 60° über dem Kopf und nie in einer Wand; auch Bild für Bild beim Gehen und
// Drehen durch jede Ecke. Dazu Boden, Wände, Laternen und keine Decke.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryInside, tryLive } from '../../data/games/mitwachsen-live';
import type { Dir, Part } from '../../lib/games/front';
import {
  CAM_GLIDE_MS,
  CAM_REST,
  CUT_SLOTS,
  SHOULDER,
  blockers,
  boundsOf,
  crownedGrid,
  crownsOf,
  cutOf,
  follow,
  forward,
  glideCam,
  liftedView,
  shoulderOf,
  standZ,
  steepest,
  viewOf,
  type InsideCell,
  type InsideGrid,
  type InsidePose,
  type InsideView,
  type Shoulder,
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
  type InsideLook3D,
  type LookGrid,
} from './mitwachsen-inside-look';
import { CLOCK, HALF_MS, MAX_TURN_DEG, QUARTER_MS } from './mitwachsen-inside-turn';
import { ShownTurn, shownAt, steerInside, turnShow, type TurnShow } from './mitwachsen-inside-steer';
import { InsideEye } from './mitwachsen-inside-eye';
import { SIT_DEPTH, glideZ, restPose, restTarget } from './mitwachsen-tired';
import type { InsideWay } from './mitwachsen-pack-types';
import { createWorld, type World } from './mitwachsen-world';
import { GARTEN_PACK, HOEHLE_PACK, PYRAMIDE_PACK, SAND_PACK } from './test-worlds';
import { MeshBasicMaterial, Mesh, Scene, type BufferGeometry, type Group, type Object3D } from 'three';
import { modelGeometry } from './mitwachsen-3d';
import { CHUNK, chunkMesh, chunkParts } from './mitwachsen-inside-body-3d';
import { GARTEN_LOOK } from './worlds/garten/mitwachsen-garten-look';
import { PYRAMIDE_LOOK } from './worlds/pyramide/mitwachsen-pyramide-look';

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
const deg = (r: number) => (r * 180) / Math.PI;
/** Steilheit: Winkel über der Waagrechten vom Kopf der Figur zum Auge (Grad) */
const pitchOf = (v: InsideView, p: InsidePose) =>
  deg(Math.atan2(v.eye[1] - p.z - SHOULDER.head, Math.hypot(v.eye[0] - p.x - 0.5, v.eye[2] - p.y - 0.5)));
/** Winkel zwischen Blick und der Linie vom Auge zur Mitte der Figur (Grad; im Bild: unter dem halben Blickwinkel) */
function offAxis(v: InsideView, p: InsidePose) {
  const d = v.look.map((n, i) => n - v.eye[i]!);
  const f = [p.x + 0.5 - v.eye[0], p.z + SHOULDER.head / 2 - v.eye[1], p.y + 0.5 - v.eye[2]];
  return deg(Math.acos(d.reduce((a, n, i) => a + n * f[i]!, 0) / (Math.hypot(...d) * Math.hypot(...f))));
}
/** Steckt das Auge in einer Wand (unter ihrer Oberkante)? */
const inWall = (g: InsideGrid, v: InsideView) => {
  const c = g(Math.floor(v.eye[0]), Math.floor(v.eye[2]));
  return c.wall && v.eye[1] < c.h;
};
/**
 * Was an der Kamera `v` falsch wäre: Blick nicht in Blickrichtung, etwas Undurchsichtiges zwischen Auge und Figur (ein
 * Boden, eine Stufe; Wände werden durchsichtig, `cutOf`), mehr durchsichtige Wände als `most`, steiler als 60°, Figur
 * nicht im Bild, Auge in einer Wand
 */
function faults(g: InsideGrid, p: InsidePose, v: InsideView, most: number): string[] {
  const out: string[] = [];
  if (!alongFacing(v.eye, v.look, p.quarter)) out.push('seitlich');
  if (blockers(g, v.eye, mid(p)).some(([x, y]) => !g(x, y).wall)) out.push('verdeckt');
  if (cutOf(g, p, v.eye).length > most) out.push(`${cutOf(g, p, v.eye).length} Wände durchsichtig`);
  if (pitchOf(v, p) >= 60) out.push(`steil ${pitchOf(v, p).toFixed(0)}°`);
  if (offAxis(v, p) >= v.fov / 2) out.push('nicht im Bild');
  if (inWall(g, v)) out.push('in der Wand');
  return out;
}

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

  it('Wand gleich hinter der Figur: höher, nicht zur Seite, nie steiler als 60°, die Wand dazwischen wird durchsichtig', () => {
    const p = pose(3, 1, 2); // Blick nach Süden, hinten (Norden) gleich die Wand
    const q = pose(3, 6, 0); // Blick nach Norden, hinten die Südwand
    const v = viewOf(hall, q);
    const cam = shoulderOf(hall, q);
    expect(cam.up).toBeGreaterThan(SHOULDER.up);
    expect(cam.up).toBeLessThanOrEqual(SHOULDER.cap);
    expect(v.eye[0]).toBeCloseTo(3.5);
    expect(cutOf(hall, q, v.eye).length).toBeGreaterThan(0);
    expect(faults(hall, q, v, SHOULDER.cut)).toEqual([]);
    expect(faults(hall, p, viewOf(hall, p), SHOULDER.cut)).toEqual([]);
    // ohne durchsichtige Wände (Test-Gang) wie bisher: steil über die Wand, frei
    const steep = viewOf(hall, q, 'schulter', shoulderOf(hall, q, { cut: 0 }));
    expect(blockers(hall, steep.eye, mid(q))).toEqual([]);
    expect(pitchOf(steep, q)).toBeGreaterThan(pitchOf(v, q));
  });

  it('in jeder Lage und jedem Zwischenwinkel einer Drehung: in Blickrichtung, Figur im Bild und frei, flach genug, Auge nie in einer Wand', () => {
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
          for (const f of faults(maze, p, viewOf(maze, p), SHOULDER.cut)) bad.push(`${x},${y},${q}: ${f}`);
        }
      }
    expect(bad).toEqual([]);
  });

  it('Glätten: näher und höher sofort, zurück sanft; mit Grenzen nie in einer Wand, nie zu steil', () => {
    const cam = { back: 2, up: 3 };
    expect(follow(cam, { back: 1, up: 4 }, 0.016)).toEqual({ back: 1, up: 4 });
    const back = follow(cam, { back: 2.8, up: 2.15 }, 0.016);
    expect(back.back).toBeGreaterThan(2);
    expect(back.back).toBeLessThan(2.8);
    expect(back.up).toBeLessThan(3);
    expect(back.up).toBeGreaterThan(2.15);
    // näher heran sofort, die Höhe darf dabei nicht steiler werden als erlaubt
    const p = pose(3, 4, 2);
    const near = follow({ back: 2.8, up: 4.6 }, { back: 1, up: 2.2 }, 0.016, boundsOf(hall, p));
    expect(near.back).toBe(1);
    expect(near.up).toBeLessThanOrEqual(steepest(1) + 1e-9);
    // über einer Wand nie unter ihrer Oberkante: Blick nach Süden an der Nordwand, das Auge steht über ihr
    const wall = pose(3, 1, 2);
    const low = follow({ back: 1.2, up: 2.15 }, { back: 1.2, up: 1 }, 0.5, boundsOf(hall, wall));
    expect(low.up).toBeGreaterThanOrEqual(2 + SHOULDER.over - 1e-9);
  });

  it('sitzt die Figur (0,35 tiefer), rechnet die Kamera vom Boden aus: gewohnte Lage, nicht dicht über dem Kopf', () => {
    const room = gridOf(['#######', '#11111#', '#11111#', '#11111#', '#11111#', '#11111#', '#######']);
    const sitting = { x: 3, y: 2, z: 1 - 0.35 };
    // vom Sitzen aus wäre der Boden ringsum höher als die Füße: Die Kamera rückte dicht heran (#255 X3b Review)
    expect(shoulderOf(room, pose(3, 2, 0, sitting.z)).back).toBeLessThan(SHOULDER.back);
    expect(standZ(room, sitting)).toBe(1);
    expect(shoulderOf(room, pose(3, 2, 0, standZ(room, sitting)))).toEqual({ back: SHOULDER.back, up: SHOULDER.up });
    // stehend, auf einer Stufe gleitend oder über einer Wand: die Höhe der Figur selbst
    expect(standZ(room, { x: 3, y: 2, z: 1 })).toBe(1);
    expect(standZ(room, { x: 3, y: 2.4, z: 1.6 })).toBe(1.6);
    expect(standZ(room, { x: 0, y: 2, z: 0.5 })).toBe(0.5);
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

  it('#275: 95 s still (Bild für Bild, 50 ms): drinnen sitzt die Figur auf dem Boden, die Kamera bleibt; draußen im Gras', () => {
    // mit denselben Funktionen wie `glide` in larmic-mitwachsen.ts: Ruhehaltung nach der Zeit ohne Eingabe, Zielhöhe aus
    // `restTarget`, der Körper gleitet je Bild mit `glideZ` dorthin; die Kamera drinnen (`InsideEye`) rechnet Bild für Bild
    // von ihm aus. Dass `glide` sie ruft, prüft der Browser-Test „drinnen lange still …“
    const still = (at: { x: number; y: number }, dir: Dir) => {
      const ground = world.cell(at.x, at.y).h;
      const eye = new InsideEye();
      const body = { ...at, z: ground };
      const frames: { pose: string; z: number; eye: readonly number[] }[] = [];
      for (let t = 0; t <= 95_000; t += 50) {
        const pose = restPose({ sleeping: false }, false, t);
        body.z = glideZ(body.z, restTarget(world, at, ground, pose !== 'stand'), 0.05);
        frames.push({ pose, z: body.z, eye: eye.frame(grid.cell, body, dir, t, false, 'schulter').view.eye });
      }
      return { ground, frames };
    };
    const [x, y] = way.landing[0]!;
    const inside = still({ x, y }, way.inward);
    expect(world.insides!.has(world.realm(x, y))).toBe(true);
    expect(inside.frames.at(-1)!.pose).toBe('read'); // sie sitzt und liest
    expect(inside.frames.filter((f) => f.z !== inside.ground)).toEqual([]); // nie in die Platten
    const first = inside.frames[0]!.eye;
    expect(inside.frames.filter((f) => f.eye.some((v, i) => Math.abs(v - first[i]!) > 1e-9))).toEqual([]);
    // draußen vor der Tür (dort ist Sand, wie Gras): wie bisher `SIT_DEPTH` tiefer
    const [px, py] = way.porch[0]!;
    expect(world.insides!.has(world.realm(px, py))).toBe(false);
    const outside = still({ x: px, y: py }, 's');
    expect(outside.frames.at(-1)!.z).toBeCloseTo(outside.ground - SIT_DEPTH, 6);
  });

  it('an jeder Ecke und jedem Treppenabsatz: Kamera in Blickrichtung, die Figur frei zu sehen, auch beim Drehen', () => {
    const landings = [...way.landing, ...[...way.stairs.values()].map((s) => s.to)];
    const corners = grid.floors.filter(([x, y]) => {
      const n = CLOCK.filter((d) => open(x, y, d));
      return n.length === 2 && !(open(x, y, 'n') && open(x, y, 's')) && !(open(x, y, 'e') && open(x, y, 'w'));
    });
    expect(corners.length).toBeGreaterThan(20);
    const bad: string[] = [];
    let [steep, cut] = [0, 0];
    for (const [x, y] of [...corners, ...landings]) {
      const z = cell(x, y).h;
      for (let q = 0; q < 4; q += 0.25) {
        const p = pose(x, y, q, z);
        const cam = shoulderOf(grid.cell, p);
        const v = viewOf(grid.cell, p, 'schulter', cam);
        if (cam.up > SHOULDER.up) steep++;
        if (cutOf(grid.cell, p, v.eye).length) cut++;
        for (const f of faults(grid.cell, p, v, SHOULDER.cut)) bad.push(`${x},${y},${q}: ${f}`);
      }
    }
    // dazwischen (gleitend 0,3 neben der Mitte, schräg mitten in einer Drehung): nie zu steil, höchstens `CUT_SLOTS` Wände weg
    for (const [x, y] of [...corners, ...landings])
      for (let q = 0; q < 4; q += 0.125)
        for (const [ox, oy] of [
          [0.3, 0],
          [-0.3, 0],
          [0, 0.3],
          [0, -0.3],
        ] as const) {
          const p = pose(x + ox, y + oy, q, cell(x, y).h);
          for (const f of faults(grid.cell, p, viewOf(grid.cell, p), CUT_SLOTS)) bad.push(`${p.x},${p.y},${q}: ${f}`);
        }
    expect(bad).toEqual([]);
    expect(steep).toBeGreaterThan(0); // an Ecken fehlt hinten Platz: dort steiler von oben
    expect(cut).toBeGreaterThan(0); // und die Wand dahinter wird durchsichtig
  });

  it('überall in jeder Richtung: Figur im Bild und zu sehen, flach genug, Kamera nie tiefer als die Oberkante unter ihr', () => {
    const bad: string[] = [];
    for (const [x, y] of grid.floors)
      for (let q = 0; q < 4; q++) {
        const p = pose(x, y, q, cell(x, y).h);
        const v = viewOf(grid.cell, p);
        const under = cell(Math.floor(v.eye[0]), Math.floor(v.eye[2]));
        if (v.eye[1] <= under.h) bad.push(`${x},${y},${q}: unter der Oberkante`);
        for (const f of faults(grid.cell, p, v, SHOULDER.cut)) bad.push(`${x},${y},${q}: ${f}`);
      }
    expect(bad).toEqual([]);
  });

  it('Bild für Bild (16 ms) beim Gehen und Drehen durch jede Ecke und jeden Absatz, geglättet: nie verdeckt, nie zu steil', () => {
    const landings = [...way.landing, ...[...way.stairs.values()].map((s) => s.to)];
    const corners = grid.floors.filter(([x, y]) => {
      const n = CLOCK.filter((d) => open(x, y, d));
      return n.length === 2 && !(open(x, y, 'n') && open(x, y, 's')) && !(open(x, y, 'e') && open(x, y, 'w'));
    });
    const bad: string[] = [];
    const DT = 16;
    for (const [x, y] of [...corners, ...landings]) {
      const z = cell(x, y).h;
      const ways = CLOCK.filter((d) => open(x, y, d));
      const from = ways[0];
      const to = ways[1] ?? (from && CLOCK[(CLOCK.indexOf(from) + 2) % 4]);
      if (!from || !to) continue;
      // hinein (aus `from` kommend, Blick dagegen), auf der Stelle zu `to` drehen, hinaus nach `to`
      const inDir = CLOCK.indexOf(from) + 2;
      const outDir = CLOCK.indexOf(to);
      const by = ((((outDir - inDir) % 4) + 6) % 4) - 2;
      const [sx, sy] = [x + STEP[from][0], y + STEP[from][1]];
      const [tx, ty] = [x + STEP[to][0], y + STEP[to][1]];
      let cam: Shoulder | null = null;
      let turn: TurnShow | null = null;
      for (let t = 0; t <= 300 + 1100 + 300; t += DT) {
        let p: InsidePose;
        if (t < 300) p = pose(sx + ((x - sx) * t) / 300, sy + ((y - sy) * t) / 300, inDir, z);
        else if (t < 1400) {
          turn ??= turnShow(inDir, by || 2, 300);
          p = pose(x, y, shownAt(turn, t), z);
        } else p = pose(x + ((tx - x) * (t - 1400)) / 300, y + ((ty - y) * (t - 1400)) / 300, inDir + (by || 2), z);
        // auf der Treppe ändert sich die Höhe erst am Ziel: die Höhe des Felds, über dem die Figur gerade ist
        p.z = cell(Math.round(p.x), Math.round(p.y)).h;
        const aim = shoulderOf(grid.cell, p);
        cam = cam ? follow(cam, aim, DT / 1000, boundsOf(grid.cell, p)) : aim;
        const v = viewOf(grid.cell, p, 'schulter', cam);
        for (const f of faults(grid.cell, p, v, CUT_SLOTS)) bad.push(`${x},${y} ${t} ms: ${f}`);
      }
    }
    expect(bad.slice(0, 20)).toEqual([]);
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

describe('Stücke für die Ansicht (#255 X1e, `chunkParts`)', () => {
  it('jedes Teil in genau einem Stück, je Stück ein Block von 16 × 16 Feldern, die Reihe bleibt', () => {
    const parts: Part[] = Array.from({ length: 400 }, (_, i): Part => {
      const x = 1000 + ((i * 7) % 90);
      const y = -100 + ((i * 13) % 70);
      return [x, y, 0, 1, 1, 1, '#808080', '#808080'];
    });
    const chunks = chunkParts(parts);
    expect(chunks.flat()).toHaveLength(parts.length);
    expect(new Set(chunks.flat()).size).toBe(parts.length);
    for (const c of chunks) {
      const keys = new Set(c.map(([x, y]) => `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`));
      expect(keys.size).toBe(1);
      expect(c.map((p) => parts.indexOf(p))).toEqual([...c.map((p) => parts.indexOf(p))].sort((a, b) => a - b));
    }
    expect(chunks.length).toBeGreaterThan(20); // 90 × 70 Felder: viele Stücke
    expect(chunkParts([])).toEqual([]);
  });
});

describe('Stücke für die Ansicht: dasselbe Bild (#255 X1e, `chunkMesh`)', () => {
  /** Summe der Einträge eines Attributs über die Meshes einer Gruppe (Ecken, Farben, Dreiecke) */
  const total = (g: Group, name: 'position' | 'color' | 'normal' | 'index') =>
    g.children.reduce((a, m) => {
      const geo = (m as Mesh).geometry;
      return a + (name === 'index' ? geo.index!.count : geo.getAttribute(name).count);
    }, 0);
  const one = (parts: readonly Part[]) => modelGeometry(parts).geo;
  const same = (parts: readonly Part[]) => {
    const whole = one(parts);
    const g = chunkMesh(parts, new MeshBasicMaterial());
    expect(g.children.length).toBe(chunkParts(parts).length);
    expect(g.children.length).toBeGreaterThan(1);
    for (const name of ['position', 'color', 'normal'] as const)
      expect(total(g, name), name).toBe(whole.getAttribute(name).count);
    expect(total(g, 'index')).toBe(whole.index!.count);
    // je Stück dieselbe Geometrie wie `modelGeometry` aus seinen Teilen: Ecken und Farben in derselben Reihe
    const pos = (geo: BufferGeometry) => [...(geo.getAttribute('position').array as Float32Array)];
    const all = chunkParts(parts).flatMap((c) => pos(one(c)));
    expect(all.length).toBe(pos(whole).length);
    return g;
  };
  const build = (world: World, region: 'pyramide' | 'garten', look: InsideLook3D) => {
    const grid = insideGrid(world, world.insides!.get(region)!);
    const note = look.notes?.(world, grid);
    return {
      walls: [...wallParts(grid, look, true), ...bandParts(grid, look, true, note)],
      floor: floorParts(grid, look, true, note),
      plain: [...wallParts(grid, look, false), ...floorParts(grid, look, false, note)],
      things: look.things?.(world, grid) ?? [],
    };
  };

  it('Pyramide und Garten: so viele Ecken, Farben und Dreiecke wie ein Mesh aus allen Teilen', () => {
    tryLive('sand');
    tryInside('pyramide');
    tryInside('garten');
    try {
      const pyr = build(createWorld(1, [SAND_PACK, PYRAMIDE_PACK]), 'pyramide', PYRAMIDE_LOOK);
      const gar = build(createWorld(1, [HOEHLE_PACK, GARTEN_PACK]), 'garten', GARTEN_LOOK);
      for (const set of [pyr, gar]) for (const parts of Object.values(set)) if (parts.length > 50) same(parts);
    } finally {
      tryLive('sand', false);
      tryInside('pyramide', false);
      tryInside('garten', false);
    }
  });

  it('#255 X5b: ohne Teile eine leere Gruppe, ohne Warnung in der Konsole', () => {
    const warn = console.warn;
    const error = console.error;
    const said: unknown[] = [];
    console.warn = console.error = (...a: unknown[]) => said.push(a);
    try {
      expect(chunkMesh([], new MeshBasicMaterial()).children).toEqual([]);
    } finally {
      console.warn = warn;
      console.error = error;
    }
    expect(said).toEqual([]);
  });

  it('feine oder einfache Wände und Ausblenden: `visible` an der Gruppe gilt für jedes Mesh darin', () => {
    const parts: Part[] = Array.from({ length: 120 }, (_, i): Part => [
      (i * 5) % 70,
      (i * 3) % 50,
      0,
      1,
      1,
      2,
      '#808080',
    ]);
    const g = chunkMesh(parts, new MeshBasicMaterial());
    const scene = new Scene().add(g);
    const shown = () => {
      const out: Object3D[] = [];
      scene.traverseVisible((o) => o instanceof Mesh && out.push(o));
      return out.length;
    };
    expect(shown()).toBe(g.children.length);
    g.visible = false; // so schaltet die Szene die feinen und die einfachen Wände (`b.walls`)
    expect(shown()).toBe(0);
    g.visible = true;
    expect(shown()).toBe(g.children.length);
    // Wegräumen: jedes Mesh der Gruppe ist zu finden (`traverse` in `build`)
    let meshes = 0;
    g.traverse((o) => o instanceof Mesh && meshes++);
    expect(meshes).toBe(g.children.length);
  });
});

describe('gehobene Kamera eines Körpers, der die Figur trägt (#255 X5b, `CamHint`)', () => {
  const flat: InsideGrid = () => ({ wall: false, h: 1 });
  const hint = { floor: 1, lift: 1, back: 1 };

  it('mit Hinweis gehoben und zurückgezogen; danach gleitet sie in einer halben Sekunde sanft und stetig zurück', () => {
    let g = glideCam(CAM_REST, hint, 1000, false);
    expect(g).toMatchObject({ lift: 1, back: 1 });
    let last = g.lift;
    for (let t = 1000; t <= 1000 + CAM_GLIDE_MS + 50; t += 25) {
      g = glideCam(g, undefined, t, false);
      expect(g.lift).toBeLessThanOrEqual(last);
      expect(last - g.lift).toBeLessThan(0.12); // kein Satz von Bild zu Bild
      last = g.lift;
    }
    expect(g).toEqual(CAM_REST);
    // reduzierte Bewegung: nie gehoben
    expect(glideCam(CAM_REST, hint, 0, true)).toEqual(CAM_REST);
  });

  it('dreht und rollt nie: nur das Auge steigt ein Feld und rückt ein Feld zurück, genau hinter der Figur', () => {
    for (const quarter of [0, 1, 2, 3]) {
      const pose: InsidePose = { x: 4, y: 4, z: 1, quarter };
      const cam = shoulderOf(flat, pose);
      const a = viewOf(flat, pose, 'schulter', cam);
      const b = liftedView(flat, pose, cam, glideCam(CAM_REST, hint, 0, false));
      const [fx, fz] = forward(quarter);
      expect(b.eye[1]).toBeCloseTo(a.eye[1] + 1);
      // ein Feld weiter zurück, quer dazu genau wie vorher (kein Schwenk); Ziel und Blickwinkel bleiben (kein Drehen)
      expect((a.eye[0] - b.eye[0]) * fx + (a.eye[2] - b.eye[2]) * fz).toBeCloseTo(1);
      expect((b.eye[0] - a.eye[0]) * fz - (b.eye[2] - a.eye[2]) * fx).toBeCloseTo(0);
      expect(b.look).toEqual(a.look);
      expect(b.fov).toBe(a.fov);
    }
    // ohne Hebung dieselbe Ansicht
    const pose: InsidePose = { x: 4, y: 4, z: 1, quarter: 0 };
    const cam = shoulderOf(flat, pose);
    expect(liftedView(flat, pose, cam, CAM_REST)).toEqual(viewOf(flat, pose, 'schulter', cam));
  });
});

describe('Dinge auf Wänden zählen für die Kamera zur Wand (#255 X5c Review, `InsideLook3D.crowned`)', () => {
  it('je Wand-Feld die höchste Oberkante der Teile darauf; Boden und flache Teile bleiben, wie sie sind', () => {
    const grid: InsideGrid = (x, y) => ({ wall: x !== 1 || y < 0 || y > 9, h: x === 1 && y >= 0 && y <= 9 ? 0 : 2 });
    const parts: Part[] = [
      [0.2, 3.2, 2, 0.6, 0.6, 0.4, '#fff', '#fff'], // Zinne auf der Wand (0, 3)
      [0.1, 3.1, 2, 0.8, 0.8, 0.2, '#fff', '#fff'], // niedriger auf derselben Wand
      [1.2, 3.2, 0, 0.6, 0.6, 1.5, '#fff', '#fff'], // ein hohes Ding auf dem Boden: keine Wand
      [2.1, 5.1, 1, 0.5, 0.5, 0.5, '#fff', '#fff'], // in der Wand, unter ihrer Oberkante
    ];
    const crowns = crownsOf(grid, parts);
    expect([...crowns]).toEqual([['0,3', 2.4]]);
    const cam = crownedGrid(grid, crowns);
    expect(cam(0, 3)).toEqual({ wall: true, h: 2.4 });
    expect(cam(0, 4)).toEqual(grid(0, 4));
    expect(cam(1, 3)).toEqual(grid(1, 3));
    expect(crownedGrid(grid, new Map())).toBe(grid);
    // das Auge über der Schulter, mit dem Rücken zur gekrönten Wand (Blick nach Osten): nah dran über der Zinne
    const pose: InsidePose = { x: 1, y: 3, z: 0, quarter: 1 };
    expect(boundsOf(grid, pose)(0.9).lo).toBeCloseTo(2 + SHOULDER.over);
    expect(boundsOf(cam, pose)(0.9).lo).toBeCloseTo(2.4 + SHOULDER.over);
  });
});
