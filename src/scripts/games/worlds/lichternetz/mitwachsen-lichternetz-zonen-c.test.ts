// Lichternetz, Schritt c „Zonen 2 und 3“ (#255 X7c, Plan docs/games/lichternetz.md): Knollenkeller und Lamellensaal
// gebaut, über die Löcher `U` und `V` zu Fuß erreichbar (`W` ins Herz zu bis Schritt d), das Aussehen je Zone und Raum
// (Rosa-Grau, Creme, die Lamellen), die Dinge (offene Löcher, Mulden, Knollenlager, Lichtfenster, Streifen aus Licht,
// die Kante des Huts, die Knoten 2 und 3) und die Wesen mit ihren Antworten: je Zone ein Glimmer, der vorausgeht, und
// die sechs Knollos in ihren Mulden. Nur mit `tryInside('lichternetz')`; ohne Schalter prüft
// mitwachsen-lichternetz-live.test.ts den Abdruck.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { dirOf, insideGrid } from '../../mitwachsen-inside-look';
import { cellGroups, roundOnFloor, roundOnWall, wallFace, wallsBeside } from '../../mitwachsen-inside-stuecke';
import { planArea, zoneOf } from '../../mitwachsen-inside-zonen';
import type { RideAt } from '../../mitwachsen-ride-view';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { LICHTERNETZ_PACK, PILZE_PACK } from '../../test-worlds';
import { BED } from '../../mitwachsen-inside';
import { KNOTEN, LAMELLE, LICHTERNETZ_PLACE, MULDE, WALK } from './mitwachsen-lichternetz';
import { KNOLLENKELLER, LAMELLENSAAL } from './mitwachsen-lichternetz-zonen';
import { LICHTERNETZ_BUILT, cellOf } from './mitwachsen-lichternetz-bau';
import {
  HUTRAND,
  LICHTFENSTER,
  STREIFEN_AUSLAUF,
  hutrand,
  lamellenOf,
  lichtstreifen,
  muldeOpen,
  openHoleParts,
} from './mitwachsen-lichternetz-dinge';
import {
  LICHTERNETZ_LIFT,
  LICHTERNETZ_LOOK,
  LICHTERNETZ_NOTES,
  LICHTERNETZ_WALLS,
  lichternetzCells,
  lichternetzClutterSpots,
  lichternetzOrtAt,
  lichternetzThings,
  lichternetzWalls,
  ortOf,
} from './mitwachsen-lichternetz-look';
import { LICHTERNETZ_COLORS } from './mitwachsen-lichternetz-teile';
import {
  KNOLLO_NAH,
  LICHTERNETZ_ARTEN,
  LICHTERNETZ_WESEN_PLAN,
  glimmerHalte,
  lichternetzWesenOf,
} from './mitwachsen-lichternetz-wesen';
import {
  LICHTERNETZ_WESEN_TOENE,
  lichternetzWesenBodies,
  lichternetzWesenScore,
} from './mitwachsen-lichternetz-wesen-look';
import {
  KNOLLO_COLORS,
  KNOLLO_ROLLEN,
  KNOLLO_SIZE,
  knolloLage,
  knolloParts,
} from './mitwachsen-lichternetz-knollo-look';

beforeEach(() => tryInside('lichternetz'));
afterEach(() => tryInside('lichternetz', false));

const PACKS = [PILZE_PACK, LICHTERNETZ_PACK] as const;
const worlds = new Map<number, World>();
const world = (seed = 1) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = createWorld(seed, PACKS)));
  return w;
};
const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const zone = (w: World, p: Point) => zoneOf(w, 'lichternetz', LICHTERNETZ_PLACE, p);

/** Wach an Feld `p`, Stufe 4, die Klappe wach; `late`: Abend nach der Medienzeit */
function at(w: World, p: readonly [number, number], dir: State['player']['dir'] = 'n', late = false): State {
  const s = initialState(w, { openGates: ['pilze'], packs: { innen: { wach: ['lichternetz'] } } }, 1, 4);
  return { ...s, sleeping: false, wokeAt: -1000, late, player: { x: p[0], y: p[1], dir } };
}
function go(w: World, s: State, ...cmds: Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, PACKS);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const answers = (events: GameEvent[]) => events.filter((e) => e.type === 'innenwesen' && e.act === 'antwort');
const being = (w: World, id: string) => lichternetzWesenOf(w).find((b) => b.id === id)!;
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
const STEPS = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
const INTO = { n: 's', s: 'n', e: 'w', w: 'e' } as const;
/** Wo ein rollendes oder vorausgehendes Wesen gerade steht (Index auf seiner Bahn) */
const laneAt = (s: State, id: string) =>
  (s.packs.lichternetz as { wesen?: { roll?: Record<string, { i: number }> } } | undefined)?.wesen?.roll?.[id]?.i ?? 0;

describe('Bau: Knollenkeller und Lamellensaal (#255 X7c)', () => {
  it('gebaut sind seit Schritt c Knollenkeller und Lamellensaal; U und V offen (seit Schritt d auch W)', () => {
    // #255 X7d: vier Zonen (vorher drei, ohne das Herz)
    expect(LICHTERNETZ_BUILT.map((f) => f.id)).toEqual(['fadengaenge', 'knollenkeller', 'lamellensaal', 'herz']);
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    expect(way.stairs.size).toBe(12); // #255 X7d: U, V und W, je 2 Felder in beiden Zonen (vorher 8, ohne W)
    for (const ch of ['U', 'V', 'W']) {
      // #255 X7d: auch W (vorher nur U und V; W lag zu und fest nur im Lamellensaal)
      expect(lichternetzCells(w, ch), ch).toHaveLength(4);
      for (const p of lichternetzCells(w, ch)) expect(way.stairs.has(key(p)), `${ch} ${key(p)}`).toBe(true);
    }
    // begehbar wie im Plan, gezählt über Knollenkeller und Lamellensaal
    const grid = insideGrid(w, way);
    const open = grid.floors.filter(([x, y]) => !w.cell(x, y).solid);
    const walk = (ch: string) => WALK.has(ch) && ch !== BED; // #255 X7d: mit W (vorher ohne W)
    const inZone = (id: string) => open.filter((p) => zone(w, p) === id).length;
    expect(inZone('knollenkeller')).toBe(planArea(KNOLLENKELLER, walk));
    expect(inZone('lamellensaal')).toBe(planArea(LAMELLENSAAL, walk));
  });

  it('über die Löcher zu Fuß hinab und wieder hinauf, mit kurzem Abblenden, bis in den Lamellensaal', () => {
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    const zones = new Set<string>();
    for (const [cell, arrival] of way.stairs) {
      const [sx, sy] = cell.split(',').map(Number) as [number, number];
      const front = [...way.stairs.values()].find((v) => Math.abs(v.to[0] - sx) + Math.abs(v.to[1] - sy) === 1);
      expect(front, cell).toBeDefined();
      const d = dirOf(front!.to, [sx, sy])!;
      const { s, events } = go(w, at(w, front!.to, d), { type: 'move', dir: d });
      expect(
        events.find((e) => e.type === 'inside'),
        cell,
      ).toMatchObject({ what: 'stair', region: 'lichternetz' });
      expect([s.player.x, s.player.y]).toEqual([...arrival.to]);
      expect(zone(w, arrival.to)).not.toBe(zone(w, front!.to));
      zones.add(zone(w, arrival.to)!);
    }
    // #255 X7d: bis ins Herz (vorher ['fadengaenge', 'knollenkeller', 'lamellensaal'])
    expect([...zones].sort()).toEqual(['fadengaenge', 'herz', 'knollenkeller', 'lamellensaal']);
  });

  it('Mulden fest auf der Höhe des Bodens davor (eine Nische), Lamellen Wand, Knoten und Funde Boden', () => {
    const w = world();
    const mulden = lichternetzCells(w, MULDE);
    expect(mulden).toHaveLength(6);
    const floor = w.cell(...lichternetzCells(w, '4')[0]!).h;
    for (const p of mulden)
      expect(w.cell(...p), key(p)).toMatchObject({ solid: true, h: floor, region: 'lichternetz' });
    expect(cellOf(MULDE, 0)).toMatchObject({ h: 1, solid: true, region: 'lichternetz' });
    const lam = lichternetzCells(w, LAMELLE);
    expect(lam.length).toBeGreaterThan(40);
    for (const p of lam) expect(w.cell(...p), key(p)).toMatchObject({ solid: true, region: 'border' });
    expect(lichternetzCells(w, KNOTEN)).toHaveLength(12); // drei Knoten zu je 2 × 2
    for (const ch of [KNOTEN, 'C', 'D', '4', '5', '6', '7'])
      for (const p of lichternetzCells(w, ch)) expect(w.cell(...p).solid, `${ch} ${key(p)}`).toBe(false);
  });

  it('Raus aus Keller, Kammer, Saal und Nebenräumen: sofort vor die Klappe; Mond-Knopf am Abend ins Moosnest', () => {
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    for (const p of ['4', '5', '6', '7', 'C', 'D'].map((ch) => lichternetzCells(w, ch)[0]!)) {
      const { s, events } = go(w, at(w, p), { type: 'raus' });
      expect(events.find((e) => e.type === 'inside')).toMatchObject({ what: 'raus' });
      expect(w.realm(s.player.x, s.player.y), key(p)).toBe('pilze');
      expect(way.porch.some((q) => q[0] === s.player.x && q[1] === s.player.y)).toBe(true);
    }
    const { s } = go(w, at(w, lichternetzCells(w, '7')[0]!, 'n', true), { type: 'mond' });
    expect(s.sleeping).toBe(true);
    expect([s.player.x, s.player.y]).toEqual([...w.homes.lichternetz.bed]);
    const morning = go(w, { ...s, tick: s.tick + SLEEP_LOCK + 1 }, { type: 'move', dir: 's' }).s;
    expect(w.realm(morning.player.x, morning.player.y)).toBe('lichternetz');
  });
});

describe('Aussehen: Knollenkeller Rosa-Grau, Lamellensaal Creme (#255 X7c)', () => {
  it('Räume je Zone: Vorraum, Kammern, Keller, Knotenkammer, Lager; Saal, Lamellen, Hutraum, Lichtfenster', () => {
    expect(ortOf(19, 19, 'knollenkeller')).toBe('keller');
    expect(ortOf(19, 9, 'knollenkeller')).toBe('knotenkammer');
    expect(ortOf(6, 17, 'knollenkeller')).toBe('kammer');
    expect(ortOf(33, 17, 'knollenkeller')).toBe('kammer');
    expect(ortOf(19, 27, 'knollenkeller')).toBe('vorraum');
    expect(ortOf(28, 26, 'knollenkeller')).toBe('lager');
    expect(ortOf(21, 24, 'lamellensaal')).toBe('saal');
    expect(ortOf(21, 17, 'lamellensaal')).toBe('lamellen');
    expect(ortOf(21, 8, 'lamellensaal')).toBe('hutraum');
    expect(ortOf(1, 26, 'lamellensaal')).toBe('fenster');
    expect(ortOf(1, 24, 'lamellensaal')).toBe('fenster'); // der Erker mit dem Fenster
    const w = world();
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    const ort = (ch: string) => lichternetzOrtAt(w, grid, lichternetzCells(w, ch)[0]!);
    expect(['4', '5', 'C', '6', '7', 'D'].map(ort)).toEqual([
      'keller',
      'knotenkammer',
      'lager',
      'saal',
      'hutraum',
      'fenster',
    ]);
    // die Fadengänge wie in Schritt b
    expect(ort('1')).toBe('eingang');
    expect(ort('3')).toBe('knotenraum');
  });

  it('Wände je Zone: Keller Rosa-Grau, Saal Creme, die Lamellen heller mit feinen Linien; Fadengänge wie bisher', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    const walls = lichternetzWalls(w);
    const wallNear = (p: Point) =>
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]
        .map(([dx, dy]): Point => [p[0] + dx!, p[1] + dy!])
        .find((q) => grid.cell(...q).wall && !lichternetzCells(w, LAMELLE).some((l) => key(l) === key(q)))!;
    expect(walls(...wallNear(lichternetzCells(w, 'C')[0]!))).toEqual(LICHTERNETZ_WALLS.knollenkeller);
    expect(walls(...wallNear(lichternetzCells(w, 'D')[0]!))).toEqual(LICHTERNETZ_WALLS.lamellensaal);
    expect(walls(...wallNear(lichternetzCells(w, 'S')[0]!))).toBeUndefined();
    expect(walls(...lichternetzCells(w, LAMELLE)[0]!)).toEqual(LICHTERNETZ_WALLS.lamelle);
    expect(LICHTERNETZ_WALLS.lamelle.skin).toBe('holz');
    expect(LICHTERNETZ_LOOK.walls?.(w, grid)(...lichternetzCells(w, LAMELLE)[0]!)).toEqual(LICHTERNETZ_WALLS.lamelle);
  });

  it('der Saal heller als der Keller, die Fadengänge am dämmrigsten; nirgends Gold', () => {
    const w = world();
    const lift = (ch: string) => LICHTERNETZ_LOOK.lift!(w, ...lichternetzCells(w, ch)[0]!);
    expect(lift('1')).toBe(LICHTERNETZ_LIFT.fadengaenge); // #255 X7e: Licht je Zone (vorher 0)
    expect(lift('4')).toBeGreaterThan(lift('1'));
    expect(lift('4')).toBe(LICHTERNETZ_LIFT.knollenkeller);
    expect(lift('6')).toBe(LICHTERNETZ_LIFT.lamellensaal);
    expect(lift('4')).toBeGreaterThan(0);
    expect(lift('6')).toBeGreaterThan(lift('4'));
    expect(lift('6')).toBeLessThan(0.5); // dämmrig, nicht taghell: die Fäden bringen später mehr Licht
    const all = [
      ...Object.values(LICHTERNETZ_COLORS),
      ...Object.values(LICHTERNETZ_NOTES).flatMap((n) => [n.band, ...n.floor]),
      ...Object.values(LICHTERNETZ_WALLS).flatMap((n) => [n.color, n.top]),
      ...Object.values(KNOLLO_COLORS),
    ];
    for (const g of GOLDS) expect(all).not.toContain(g);
  });

  it('Dinge: offene Löcher, Mulden, Knollenlager, Lichtfenster, Knoten 2 und 3, das Loch W mit Netz', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    const parts = lichternetzThings(w, grid);
    const near = (cx: number, cy: number, r: number) =>
      parts.filter(([x, y, , pw, pd]) => x - r <= cx + 1 && x + pw + r >= cx && y - r <= cy + 1 && y + pd + r >= cy);
    const colorsNear = (cx: number, cy: number, r = 1) => new Set(near(cx, cy, r).flatMap((p) => [p[6], p[7]]));
    const C = LICHTERNETZ_COLORS;
    for (const ch of ['U', 'V', 'W'])
      for (const p of lichternetzCells(w, ch)) expect(colorsNear(...p).has(C.hole), ch).toBe(true);
    for (const p of lichternetzCells(w, MULDE)) expect(colorsNear(...p, 0).has(C.nook), key(p)).toBe(true);
    for (const p of lichternetzCells(w, 'C')) expect(colorsNear(...p, 0).has(C.knolle)).toBe(true);
    for (const p of lichternetzCells(w, 'D')) {
      const here = colorsNear(...p, 0.2);
      expect(here.has(C.water) && here.has(C.waterLight) && here.has(C.root)).toBe(true);
      // das Fenster hängt an der Wand, in Augenhöhe
      const high = near(...p, 0.2).filter((q) => q[6] === C.water);
      expect(Math.min(...high.map((q) => q[2]))).toBeGreaterThan(w.cell(...p).h + 0.2);
    }
    expect(LICHTFENSTER.r).toBeLessThan(1);
    // #255 X7c Review: Das Fenster hängt in der Nordwand eines Erkers, nicht in der Westwand dicht über der Südwand (in 2D
    // deckt eine Wand bis zu zwei Reihen nördlich von ihr): Norden ist Wand, die nächste Wand im Süden mindestens drei
    // Reihen weg, und das Bild des Fensters liegt an der Nordseite des Felds, quer über gut ein Feld
    for (const [x, y] of lichternetzCells(w, 'D')) {
      expect(grid.cell(x, y - 1).wall).toBe(true);
      for (const k of [1, 2]) expect(grid.cell(x, y + k).wall, `${x},${y + k}`).toBe(false);
      const frame = near(x, y, 0.2).filter((q) => q[6] === C.root);
      expect(frame.length).toBeGreaterThan(0);
      for (const [, fy, , , fd] of frame) {
        expect(fy).toBeCloseTo(y); // am Nordrand des Felds
        expect(fd).toBeLessThanOrEqual(0.1);
      }
      const xs = frame.flatMap(([fx, , , fw]) => [fx, fx + fw]);
      expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(1.5); // entlang der Wand, von oben breit zu sehen
    }
    for (const g of cellGroups(lichternetzCells(w, KNOTEN))) {
      expect(g).toHaveLength(4);
      expect(colorsNear(...g[0]!).has(C.knot)).toBe(true);
    }
    expect(
      openHoleParts(
        [
          [0, 0],
          [1, 0],
        ],
        1,
      ).every((p) => p[2] >= 1),
    ).toBe(true);
  });

  it('Lamellen: acht dünne Wände; Streifen aus Licht in jedem Gang dazwischen, nur auf Boden, nach Süden schmaler', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    const lam = lamellenOf(w);
    expect(lam).toHaveLength(8);
    const stripes = lichtstreifen(w, grid);
    expect(stripes.length).toBeGreaterThan(40);
    for (const [x, y, , sw, sd, dz, color] of stripes) {
      expect(color).toBe(LICHTERNETZ_COLORS.stripe);
      expect(dz).toBeLessThan(0.05); // flach am Boden
      expect(sd).toBe(1);
      expect(grid.cell(Math.floor(x), y).wall || grid.cell(Math.floor(x + sw - 0.001), y).wall).toBe(false);
    }
    // in jedem der sieben Gänge zwischen zwei Lamellen ein Streifen
    for (let i = 0; i + 1 < lam.length; i++) {
      const mid = (lam[i]![0]![0] + 1 + lam[i + 1]![0]![0]) / 2;
      expect(stripes.some(([x, , , sw]) => Math.abs(x + sw / 2 - mid) < 1e-9)).toBe(true);
    }
    // südlich der Lamellen laufen sie aus: schmaler, höchstens STREIFEN_AUSLAUF Felder weit
    const foot = Math.max(...lam.flat().map(([, y]) => y));
    const beyond = stripes.filter(([, y]) => y > foot);
    expect(beyond.length).toBeGreaterThan(0);
    for (const [, y, , sw] of beyond) {
      expect(y - foot).toBeLessThanOrEqual(STREIFEN_AUSLAUF);
      expect(sw).toBeLessThan(0.34);
    }
  });

  it('die Kante des Huts oben auf den Wänden am Rand des Saals, nie auf einer Lamelle, nie im Keller', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    const rim = hutrand(w, grid);
    expect(rim.length).toBeGreaterThan(20);
    const lam = new Set(lichternetzCells(w, LAMELLE).map(key));
    for (const [x, y, z, pw, pd, dz, color] of rim) {
      expect(color).toBe(LICHTERNETZ_COLORS.cap);
      expect(dz).toBe(HUTRAND.dz);
      // liegt auf einer Wand (oben auf ihr), im Lamellensaal
      const wall = [
        [x + 0.5, y + 0.5],
        [x + pw - 0.5, y + pd - 0.5],
      ].map(([a, b]) => [Math.floor(a!), Math.floor(b!)] as Point);
      const onWall = wall.find((p) => grid.cell(...p).wall)!;
      expect(onWall).toBeDefined();
      expect(lam.has(key(onWall))).toBe(false);
      expect(z).toBe(grid.cell(...onWall).h);
      expect(zone(w, onWall)).toBe('lamellensaal');
    }
  });

  it('nichts an die Wand vor Mulden, Lager, Fenster und an keine Lamelle', () => {
    const w = world();
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    const spots = lichternetzClutterSpots(w, grid);
    const lam = new Set(lichternetzCells(w, LAMELLE).map(key));
    const kept = [MULDE, 'C', 'D'].flatMap((ch) => lichternetzCells(w, ch));
    for (const s of spots) {
      expect(lam.has(key([s.x + STEPS[s.to][0], s.y + STEPS[s.to][1]])), `${s.x},${s.y}`).toBe(false);
      for (const k of kept) expect(Math.max(Math.abs(k[0] - s.x), Math.abs(k[1] - s.y))).toBeGreaterThan(1);
    }
    // die Zonen 2 und 3 haben auch ihre kleinen Dinge
    expect(spots.some((s) => zone(w, [s.x, s.y]) === 'knollenkeller')).toBe(true);
    expect(spots.some((s) => zone(w, [s.x, s.y]) === 'lamellensaal')).toBe(true);
  });

  it('neutrale Helfer: Stücke von Feldern, Wände neben einem Feld, eine Fläche an der Wand, runde Flecken an Wand und Boden', () => {
    expect(
      cellGroups([
        [0, 0],
        [5, 5],
        [1, 0],
        [5, 6],
      ]).map((g) => g.length),
    ).toEqual([2, 2]);
    const grid = {
      floors: [[0, 0]] as [number, number][],
      cell: (x: number, y: number) => ({ wall: !(x === 0 && y === 0), h: 1 }),
    };
    expect(wallsBeside(grid, 0, 0)).toEqual(['w', 'e', 'n', 's']);
    const face = wallFace([[0, 0]], 'n');
    expect(face(0.2, 0.8, 1, 0.5, 0.1, '#111111', '#222222')).toEqual([
      0.2,
      0,
      1,
      0.6000000000000001,
      0.1,
      0.5,
      '#111111',
      '#222222',
      undefined,
      undefined,
    ]);
    // ein runder Fleck an der Wand: Reihe für Reihe übereinander, in der Mitte am breitesten, alle an der Wand
    const round = roundOnWall(face, 0.5, 1, 0.4, 4, 0.1, '#111111', '#222222');
    expect(round).toHaveLength(4);
    const widths = round.map((p) => p[3]);
    expect(widths[1]).toBeGreaterThan(widths[0]!);
    expect(widths[1]).toBeCloseTo(widths[2]!);
    for (const p of round) {
      expect(p[0] + p[3] / 2).toBeCloseTo(0.5);
      expect([p[1], p[4], p[5]]).toEqual([0, 0.1, 0.2]);
    }
    expect(round[0]![2]).toBeCloseTo(0.6);
    expect(round[3]![2] + round[3]![5]).toBeCloseTo(1.4);
    // eine runde Scheibe am Boden: Streifen nebeneinander, flach, in der Mitte am breitesten, nie breiter als 2 rx
    const disc = roundOnFloor(3, 4, 0.5, 0.25, 1, 0.02, 5, '#333333', '#444444');
    expect(disc).toHaveLength(5);
    for (const [x, y, z, dw, dd, dz] of disc) {
      expect(x + dw / 2).toBeCloseTo(3);
      expect([z, dz, dd]).toEqual([1, 0.02, 0.1]);
      expect(dw).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(3.75 - 1e-9);
      expect(y + dd).toBeLessThanOrEqual(4.25 + 1e-9);
    }
    expect(disc[2]![3]).toBeCloseTo(1);
  });
});

describe('Wesen in Knollenkeller und Lamellensaal (#255 X7c)', () => {
  it('je Zone ein Glimmer an ihren Halten; sechs Knollos, je einer in einer Mulde, der Blick in die Kammer', () => {
    const w = world();
    expect(LICHTERNETZ_WESEN_PLAN.map((p) => p.id)).toEqual([
      'glimmer-fadengaenge',
      'glimmer-knollenkeller',
      'knollo-1',
      'knollo-2',
      'knollo-3',
      'knollo-4',
      'knollo-5',
      'knollo-6',
      'glimmer-lamellensaal',
      'glimmer-herz', // #255 X7d (vorher nicht da)
      'schleierdame', // #255 X7d (vorher nicht da)
    ]);
    expect(glimmerHalte('knollenkeller')).toEqual([
      [19, 19],
      [19, 9],
    ]);
    expect(glimmerHalte('lamellensaal')).toEqual([
      [21, 24],
      [21, 8],
    ]);
    const all = lichternetzWesenOf(w);
    expect(all).toHaveLength(11); // #255 X7d: mit Glimmer im Herz und der Schleierdame (vorher 9)
    const mulden = new Set(lichternetzCells(w, MULDE).map(key));
    const grid = insideGrid(w, w.insides!.get('lichternetz')!);
    const knollos = all.filter((b) => b.kind === 'knollo');
    expect(knollos).toHaveLength(6);
    for (const b of knollos) {
      expect(b.cells).toHaveLength(1);
      expect(mulden.has(key(b.cells[0]!)), b.id).toBe(true);
      expect(b.dir).toBe(muldeOpen(grid, ...b.cells[0]!));
      const [dx, dy] = STEPS[b.dir];
      const front: Point = [b.cells[0]![0] + dx, b.cells[0]![1] + dy];
      expect(w.cell(...front).solid, b.id).toBe(false);
      expect(lichternetzOrtAt(w, grid, front)).toBe('kammer');
    }
    // je drei in jeder Kammer, links und rechts des Kellers
    const four = lichternetzCells(w, '4')[0]!;
    expect(knollos.filter((b) => b.cells[0]![0] < four[0])).toHaveLength(3);
    expect(knollos.filter((b) => b.cells[0]![0] > four[0])).toHaveLength(3);
    // in 2D deckt eine Südwand die zwei Reihen davor zu: kein Wesen, das dort sitzt
    for (const b of all)
      for (const [x, y] of b.lane ?? b.cells)
        expect(grid.cell(x, y + 1).wall || grid.cell(x, y + 2).wall, `${b.id} hinter einer Vorderwand`).toBe(false);
  });

  it('der Weg bleibt frei: mit allen Wesen an ihrem Platz kommt man von der Klappe überall hin', () => {
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    const grid = insideGrid(w, way);
    const held = new Set(
      lichternetzWesenOf(w)
        .filter((b) => !LICHTERNETZ_ARTEN[b.kind as keyof typeof LICHTERNETZ_ARTEN].steppedOn)
        .flatMap((b) => b.cells.map(key)),
    );
    const open = new Set(grid.floors.filter((p) => !w.cell(...p).solid && !held.has(key(p))).map(key));
    const seen = new Set([key(way.landing[0]!)]);
    const todo: Point[] = [way.landing[0]!];
    while (todo.length) {
      const [x, y] = todo.pop()!;
      for (const [dx, dy] of Object.values(STEPS)) {
        const k = key([x + dx, y + dy]);
        if (open.has(k) && !seen.has(k)) {
          seen.add(k);
          todo.push([x + dx, y + dy]);
        }
        const st = way.stairs.get(k);
        if (st && !seen.has(key(st.to))) {
          seen.add(key(st.to));
          todo.push(st.to);
        }
      }
    }
    for (const k of open) expect(seen.has(k), k).toBe(true);
  });

  it.each([
    ['knollenkeller', 'V'],
    ['lamellensaal', 'W'],
  ] as const)('Glimmer im %s wartet am ersten Halt, hüpft voraus zum Knoten, nie zurück', (z, next) => {
    const w = world();
    const way = w.insides!.get('lichternetz')!;
    const id = `glimmer-${z}`;
    const g = being(w, id);
    expect(g.lane).toHaveLength(2);
    // die Ankunft im Loch der Zone: Glimmer wartet sichtbar am ersten Halt
    const arrival = [...way.stairs.values()].find((v) => zone(w, v.to) === z && zone(w, v.to) !== undefined)!;
    let s = go(w, at(w, arrival.to), { type: 'tick' }, { type: 'tick' }).s;
    expect(laneAt(s, id)).toBe(0);
    // nach Norden den Hauptweg hinauf: er hüpft zum zweiten Halt und wartet dort
    const seen: number[] = [];
    for (let i = 0; i < 22; i++) {
      s = go(w, s, { type: 'move', dir: 'n' }, { type: 'tick' }, { type: 'tick' }, { type: 'tick' }).s;
      seen.push(laneAt(s, id));
    }
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(seen.at(-1)).toBe(1);
    // der zweite Halt liegt beim Knoten, von dort sieht man das nächste Loch
    const knot = cellGroups(lichternetzCells(w, KNOTEN, z))[0]!;
    const [hx, hy] = g.lane![1]!;
    expect(Math.min(...knot.map(([x, y]) => Math.max(Math.abs(x - hx), Math.abs(y - hy))))).toBeLessThanOrEqual(4);
    expect(lichternetzCells(w, next, z).length).toBe(2);
  });

  it('Knollo rollt sich um, wenn Jonas vorbeigeht: einmal je Besuch, stumm; ohne Jonas nichts', () => {
    const w = world();
    const k = being(w, 'knollo-2');
    const [dx, dy] = STEPS[k.dir];
    const front: Point = [k.cells[0]![0] + dx, k.cells[0]![1] + dy];
    // weit weg im Keller (4): nichts
    let s = at(w, lichternetzCells(w, '4')[0]!);
    for (let i = 0; i < 20; i++) {
      const t = go(w, s, { type: 'tick' });
      s = t.s;
      expect(t.events.filter((e) => e.type === 'innenwesen' && e.who === 'knollo')).toEqual([]);
    }
    // zwei Felder vor der Mulde in der Kammer: er meldet sich einmal (nah), stumm
    const r = go(w, at(w, [front[0] + dx, front[1] + dy]), { type: 'tick' }, { type: 'tick' }, { type: 'tick' });
    const nah = r.events.filter((e) => e.type === 'innenwesen' && e.act === 'nah' && e.who === 'knollo');
    expect(nah.length).toBeGreaterThanOrEqual(1);
    expect(nah.length).toBeLessThanOrEqual(3); // die drei Knollos einer Kammer, jeder höchstens einmal
    for (const e of nah) expect(lichternetzWesenScore(e as never)).toEqual([]);
    const again = go(w, r.s, { type: 'tick' }, { type: 'tick' });
    expect(again.events.filter((e) => e.type === 'innenwesen' && e.act === 'nah')).toEqual([]);
    expect(KNOLLO_NAH).toBeGreaterThanOrEqual(3);
  });

  it('Hineinlaufen: Jonas läuft in die Mulde, der Knollo kichert einmal; gehaltener Pfeil bleibt still', () => {
    const w = world();
    const k = being(w, 'knollo-5');
    const [x, y] = k.cells[0]!;
    const [dx, dy] = STEPS[k.dir];
    const from: Point = [x + dx, y + dy];
    const into = INTO[k.dir];
    const first = go(w, at(w, from, into), { type: 'move', dir: into });
    expect(answers(first.events)).toEqual([{ type: 'innenwesen', x, y, who: 'knollo', act: 'antwort' }]);
    expect([first.s.player.x, first.s.player.y]).toEqual(from);
    expect(answers(go(w, first.s, { type: 'move', dir: into }).events)).toEqual([]);
  });

  it('Töne: Knollo kichert leise, Sinus, aus der C-Pentatonik; das Umrollen ist stumm', () => {
    const score = lichternetzWesenScore({ type: 'innenwesen', x: 0, y: 0, who: 'knollo', act: 'antwort' })!;
    expect(score).toEqual([...LICHTERNETZ_WESEN_TOENE.knollo]);
    expect(score.every(([, len, wave, gain]) => wave === 'sine' && len < 0.2 && gain <= 0.02)).toBe(true);
    expect(Math.max(...score.map(([, len, , , , t]) => t + len))).toBeLessThan(0.3);
    expect(lichternetzWesenScore({ type: 'innenwesen', x: 0, y: 0, who: 'knollo', act: 'nah' })).toEqual([]);
    const PENTA = new Set([0, 2, 4, 7, 9]);
    const pitch = (f: number) => ((Math.round(12 * Math.log2(f / 261.63)) % 12) + 12) % 12;
    for (const notes of Object.values(LICHTERNETZ_WESEN_TOENE))
      for (const [f, , , , slide] of notes) {
        expect(PENTA.has(pitch(f)), String(f)).toBe(true);
        expect(PENTA.has(pitch(f * slide)), `${f} → ${f * slide}`).toBe(true);
      }
  });

  it('Bild der Knollos: rund und braun mit Keim und Gesicht, liegt in der Mulde; umgerollt der Bauch vorn; kein Gold', () => {
    const ruht = knolloParts('ruht', { eyes: 'zu', smile: false });
    const um = knolloParts('um', { eyes: 'zu', smile: false });
    const kichert = knolloParts('ruht', { eyes: 'auf', smile: true }, 0, 0.1);
    const colors = (ps: typeof ruht) => new Set(ps.flatMap((p) => [p[6], p[7]]));
    expect(colors(ruht).has(KNOLLO_COLORS.skin)).toBe(true);
    expect(colors(ruht).has(KNOLLO_COLORS.sprout)).toBe(true);
    expect(colors(ruht).has(KNOLLO_COLORS.belly)).toBe(false);
    expect(colors(um).has(KNOLLO_COLORS.belly)).toBe(true);
    expect(colors(kichert).has(KNOLLO_COLORS.smile)).toBe(true);
    for (const g of GOLDS) for (const ps of [ruht, um, kichert]) expect(colors(ps).has(g)).toBe(false);
    // passt in die Mulde: nicht breiter als ein Feld, nicht höher als die Wand
    for (const ps of [ruht, um, kichert]) {
      expect(Math.max(...ps.map((p) => p[0] + p[3])) - Math.min(...ps.map((p) => p[0]))).toBeLessThan(1);
      expect(Math.max(...ps.map((p) => p[1] + p[4])) - Math.min(...ps.map((p) => p[1]))).toBeLessThan(1);
      expect(Math.max(...ps.map((p) => p[2] + p[5]))).toBeLessThan(1);
    }
    expect(Math.max(...um.map((p) => p[2] + p[5]))).toBeLessThan(Math.max(...ruht.map((p) => p[2] + p[5])));
    expect(KNOLLO_SIZE.w).toBeLessThan(0.8);
    // umrollen: erst noch liegen, dann gekippt, dann auf der anderen Seite; still gleich umgerollt
    expect(knolloLage({}, { tick: 5 }, AT)).toBe('ruht');
    expect(knolloLage({ near: 5 }, { tick: 5 }, AT)).toBe('ruht');
    expect(knolloLage({ near: 5 }, { tick: 5 + KNOLLO_ROLLEN / 2 }, AT)).toBe('kippt');
    expect(knolloLage({ near: 5 }, { tick: 5 + KNOLLO_ROLLEN }, AT)).toBe('um');
    expect(knolloLage({ near: 5 }, { tick: 5 }, { ...AT, reduced: true })).toBe('um');
  });

  it('im Bild: alle Wesen, die Knollos in ihren Mulden auf dem Polster, Glimmer glimmt', () => {
    const w = world();
    const s = at(w, lichternetzCells(w, '4')[0]!);
    const bodies = lichternetzWesenBodies(s, w, AT);
    expect(bodies).toHaveLength(11); // #255 X7d: mit Glimmer im Herz und der Schleierdame (vorher 9)
    for (const b of bodies.filter((x) => x.id.startsWith('innen:knollo'))) {
      const plan = being(w, b.id.slice('innen:'.length));
      expect([b.x, b.y]).toEqual([...plan.cells[0]!]);
      expect(b.z).toBe(w.cell(b.x, b.y).h);
      expect(b.dir).toBe(plan.dir);
      expect(b.beacon).toBeUndefined();
    }
    for (const b of bodies.filter((x) => x.id.startsWith('innen:glimmer'))) expect(b.beacon).toBe(true);
    // kichert: ein Bild mit Lächeln; still ohne Wackeln
    const k = being(w, 'knollo-1');
    const said: State = {
      ...s,
      tick: 12,
      packs: { ...s.packs, lichternetz: { wesen: { roll: {}, said: { 'knollo-1': 10 }, quiet: [], near: {} } } },
    };
    const body = lichternetzWesenBodies(said, w, AT).find((b) => b.id === 'innen:knollo-1')!;
    expect(body.parts.some((p) => p[6] === KNOLLO_COLORS.smile)).toBe(true);
    const calm = lichternetzWesenBodies(said, w, { ...AT, reduced: true }).find((b) => b.id === 'innen:knollo-1')!;
    expect(calm.key).toContain(':0.00');
    expect(k.kind).toBe('knollo');
  });
});
