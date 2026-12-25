// Pyramidenplatte und Eingang (#217 Aufgabe 11c, Wunsch des Vaters vom 24.12.2026): die goldene Platte mitten auf dem
// Vorplatz, der prächtige Eingang (Treppe, Vorhalle, Fassade mit Bildstreifen, Tür mit goldenem Rahmen) und die drei
// Pharaonenkatzen. Geprüft in jeder Lage der Wüste (Seeds mit Sandtor im Westen, Osten, Süden und Norden): Sekhmet steht
// immer links der Treppe, nichts steht dort, wo die Figur geht, jedes Stück zeichnen 2D und 3D, Gold nur an Tür und
// Platte; die Kamera dreht auf der Platte weich zum Eingang (dieselbe Drehung wie an den Torplatten), die Figur im
// unteren Drittel und der ganze Eingang im Bild; die Postkarte in 2D; die Katzen schauen her, blinzeln nie im Takt,
// glühen und gähnen erst, wenn alle Feuerschalen brennen, und stehen bei reduzierter Bewegung still; der Spielstand
// bleibt, wie er war. Nur mit Schalter (`tryLive('sand')`); die Welt des Kindes ohne ihn prüft mitwachsen-sand-live.test.ts.
import { PerspectiveCamera, Vector3 } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { EINGANG, EINGANG_COLORS, KATZEN } from '../../../../data/games/worlds/sand/mitwachsen-sand-eingang';
import { PYRAMIDE_COLORS, SAND_FIRE } from '../../../../data/games/worlds/sand/mitwachsen-sand-pyramide';
import { camPose } from '../../mitwachsen-camera';
import { TARGET_DEG, lageOf, type Lage } from '../../mitwachsen-turn-pace';
import { PlateTurn } from '../../mitwachsen-turn-3d';
import { SWAY_DEG } from '../../mitwachsen-turn';
import type { RideAt } from '../../mitwachsen-ride-view';
import { loadWorld, newWorld, progressFrom, saveWorld, withProgress, type Store } from '../../mitwachsen-save';
import { initialState, progressOf, step, type Cmd, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { standHeight, type World } from '../../mitwachsen-world';
import { anyContext } from '../../test-canvas';
import { SAND_PACK, worldOf } from '../../test-worlds';
import { sandPlan, walkable } from './mitwachsen-sand';
import { FACKELN_KEY, pyramidOf } from './mitwachsen-sand-fackeln';
import { FRONT_FRAME, frameOf, toMap } from './mitwachsen-sand-eingang-rahmen';
import {
  ENTRANCE,
  LANDING,
  PYRAMID_FRONT,
  PYRAMID_REACH,
  entranceOf,
  sandFronts,
  seeing,
  walkNear,
} from './mitwachsen-sand-eingang-look';
import { cardBowls, eingangCard } from './mitwachsen-sand-eingang-karte';
import { bowlBoxes, fackelBodies } from './mitwachsen-sand-feuer-look';
import {
  KATZE_IDS,
  SEATS,
  blinks,
  headParts,
  katzeAnchor,
  katzenBodies,
  poseOf,
  turnOf,
} from './mitwachsen-sand-katzen-look';
import { PYRAMID_WIDE } from './mitwachsen-sand-pyramide-look';
import { view } from './view-2d';
import { pack } from '.';

const ALL = [0, 1, 2, 3, 4, 5];
const FIRES = { sand: { [FACKELN_KEY]: ALL } };
const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
/**
 * Farbton (Grad), Helligkeit und Buntheit (0 … 1) einer Farbe `#rrggbb`: Buntheit als Abstand von hellstem und
 * dunkelstem Kanal (blasse Töne haben wenig davon, auch wenn ihr Farbton nah am Gold liegt)
 */
function hlc(col: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16) / 255) as [number, number, number];
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const c = hi - lo;
  let h = 0;
  if (c > 0) h = hi === r ? ((g - b) / c) % 6 : hi === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return [(h * 60 + 360) % 360, (hi + lo) / 2, c];
}
/**
 * Sieht eine Farbe aus wie das Aktionsgold? Farbton höchstens 7° daneben, Helligkeit höchstens 0,16 daneben und
 * mindestens halb so bunt (so liest ein Kind Gelbgold neben der Tür als Tür)
 */
function goldLike(col: string): boolean {
  const [h, l, c] = hlc(col);
  const [gh, gl, gc] = hlc(ACTION_GOLD);
  return Math.abs(h - gh) <= 7 && Math.abs(l - gl) <= 0.16 && c >= gc / 2;
}
/** Höhe der nahen Wurzeln der Wald-Welt (worlds/wald/mitwachsen-wald-look.ts): Darin verschwinden nur die Sohlen */
const SOLES = 0.18;

/** Seeds je Lage des Sandtors (gemessen): die Pyramide liegt im Bild links, rechts, unten und oben */
const LAGEN: readonly [number, Lage][] = [
  [1, 'W'],
  [2, 'O'],
  [3, 'S'],
  [6, 'N'],
];
const worlds = new Map<number, World>();
const sandWorld = (seed: number) => {
  let w = worlds.get(seed);
  if (!w) worlds.set(seed, (w = worldOf(seed, [SAND_PACK])));
  return w;
};

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

/** Felder mit dieser Deko in der Wüste (in der Nähe des Eingangs) */
function decoCells(w: World, deco: string): Point[] {
  const fr = frameOf(w)!;
  const [cx, cy] = toMap(fr, 0, -5);
  const out: Point[] = [];
  for (let y = Math.floor(cy) - 14; y <= cy + 14; y++)
    for (let x = Math.floor(cx) - 14; x <= cx + 14; x++) if (w.cell(x, y).deco === deco) out.push([x, y]);
  return out;
}

/** Wach am Tag auf der Platte, ohne Tiere */
function onPlate(w: World, more: Partial<State> = {}): State {
  const [x, y] = decoCells(w, 'pyramidenplatte')[0]!;
  return {
    ...initialState(w),
    animals: [],
    sleeping: false,
    wokeAt: -1000,
    tick: 5000,
    dayStart: 4000,
    player: { x, y, dir: 'n' },
    ...more,
  };
}

function run(s: State, w: World, cmds: readonly Cmd[]): State {
  for (const c of cmds) s = step(s, w, c, undefined, undefined, [SAND_PACK]).state;
  return s;
}

describe('Grundriss: Platte, Treppe, Sockel', () => {
  const plan = sandPlan();
  const at = (u: number, v: number) => plan.get(`${u},${v}`);
  const { plate, stairs, socles } = SAND.entrance;

  it('die goldene Platte liegt mitten auf dem Vorplatz zwischen den vier Feuerschalen am Weg, auf dem Weg zur Tür', () => {
    const rows = SAND.bowls.way.map(([, v]) => v);
    expect(plate.v).toBe((Math.min(...rows) + Math.max(...rows)) / 2);
    expect([plate.x0, plate.x1]).toEqual([SAND.bowls.walk.x0, SAND.bowls.walk.x1]);
    for (let u = plate.x0; u <= plate.x1; u++)
      expect(at(u, plate.v)).toMatchObject({ kind: 'plaza', plate: true, keep: true });
  });

  it('drei Stufen, vier Felder breit, zwischen den beiden großen Feuerschalen; der Absatz in der Nische; Sockel fest', () => {
    for (let v = stairs.y0; v <= stairs.y1; v++)
      for (let u = stairs.x0; u <= stairs.x1; u++)
        expect(at(u, v)).toMatchObject({ kind: 'plaza', step: v - stairs.y0 + 1 });
    expect(stairs.y1).toBe(SAND.forecourt.y1); // die oberste Stufe liegt an der Pyramide
    for (const [u, v] of SAND.bowls.door) {
      expect(v).toBe(stairs.y1);
      expect(u === stairs.x0 - 1 || u === stairs.x1 + 1).toBe(true);
    }
    for (const p of socles) {
      expect(at(...p)?.kind).toBe('socle');
      expect(walkable(at(...p))).toBe(false);
    }
    // alles spiegelgleich zur Mitte des Wegs (quer −1 und 0)
    const mirror = (u: number) => -1 - u;
    expect(new Set(socles.map(([u, v]) => key([mirror(u), v])))).toEqual(new Set(socles.map((p) => key(p))));
    expect(mirror(stairs.x0)).toBe(stairs.x1);
    expect(mirror(plate.x0)).toBe(plate.x1);
  });
});

describe.each(LAGEN)('Seed %i (Sandtor im %s)', (seed, lage) => {
  const w = () => sandWorld(seed);

  it('der Eingang schaut zum Tor; Sekhmet links und Mafdet rechts der Treppe, wie das Kind sie von der Platte sieht', () => {
    const W = w();
    const fr = frameOf(W)!;
    const g = W.gates.get('sand')!;
    expect(fr.F).toEqual(g.out);
    expect(lageOf(fr.F)).toBe(lage);
    const plate = decoCells(W, 'pyramidenplatte');
    expect(plate).toHaveLength(2);
    expect(new Set(plate.map(key))).toEqual(entranceOf(W)!.plate);
    const [a, b] = plate as [Point, Point];
    const p0 = [(a[0] + b[0]) / 2 + 0.5, (a[1] + b[1]) / 2 + 0.5] as const;
    const look = [fr.o[0] - p0[0], fr.o[1] - p0[1]] as const; // von der Platte zur Tür
    const left = [look[1], -look[0]] as const; // links davon (Karte: x nach Osten, y nach Süden)
    const side = (r: number, f: number) => {
      const [x, y] = toMap(fr, r, f);
      return Math.sign((x - p0[0]) * left[0] + (y - p0[1]) * left[1]);
    };
    expect(side(SEATS.sekhmet.r, SEATS.sekhmet.f)).toBe(1);
    expect(side(SEATS.mafdet.r, SEATS.mafdet.f)).toBe(-1);
    expect(Math.abs(Math.hypot(...look) - 8.5)).toBeLessThan(0.01); // neun Reihen vor der Tür
    // die Sockel stehen, wo der Grundriss sie fest macht
    for (const k of ['sekhmet', 'mafdet'] as const) {
      const [x, y] = toMap(fr, SEATS[k].r, -2.5);
      expect(W.cell(Math.floor(x), Math.floor(y)).deco).toBe('katzensockel');
    }
  });

  it('jedes Stück zeichnen 2D (je Reihe mit der Pyramide) und 3D (ganze Quader je Feld eines Dings des Eingangs)', async () => {
    const W = w();
    const e = entranceOf(W)!;
    const v3 = await pack.view3d!();
    const at = { picked: {}, packs: {} } as never;
    const OWN = new Set(['pyramide', 'pyramidentreppe', 'pyramidenplatte', 'katzensockel']);
    const deep: Box[] = [];
    for (const k of e.cells.keys()) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      const c = W.cell(x, y);
      expect(OWN.has(c.deco ?? ''), `${k} ${c.deco}`).toBe(true);
      deep.push(...(v3.decos[c.deco!]!(W, c, x, y, at) ?? []));
      if (c.deco !== 'pyramide') expect(view.decos[c.deco!]!(W, c, x, y, at)).toEqual([]); // 2D: je Reihe
    }
    const inDeep = new Set(deep);
    expect(e.boxes.every((b) => inDeep.has(b))).toBe(true); // 3D: ganze Quader (wenige, Bildrate)
    expect(e.pieces.length).toBeGreaterThanOrEqual(e.boxes.length);
    const flat = new Set(PYRAMID_WIDE.at(W).flatMap(([x, y]) => [...PYRAMID_WIDE.draw(W, x, y)!]));
    expect(e.pieces.every((b) => flat.has(b))).toBe(true);
    // je Stück eine Reihe (2D zeichnet je Reihe, die Vorderkante zählt)
    for (const b of e.pieces) expect(Math.floor(b[1] + 1e-6)).toBe(Math.ceil(b[1] + b[4] - 1e-6) - 1);
  });

  it('die Figur steht nie in einem Ding: über begehbaren Feldern nur flache Stufen und Platte, darüber erst der Sturz', () => {
    expect(LANDING).toBeLessThanOrEqual(SOLES); // Stufen und Absatz: es verschwinden nur die Sohlen
    const W = w();
    const bad: string[] = [];
    for (const b of entranceOf(W)!.pieces) {
      const [x0, y0, z, wd, dp, h] = b;
      for (let y = Math.floor(y0); y < y0 + dp - 1e-6; y++)
        for (let x = Math.floor(x0); x < x0 + wd - 1e-6; x++) {
          const ground = standHeight(W, [], x, y);
          if (ground === null) continue;
          // Stücke, die ein begehbares Feld nur am Rand streifen (Gesims, Fugen), zählen nicht
          const over =
            Math.min(x0 + wd, x + 1) - Math.max(x0, x) > 0.2 && Math.min(y0 + dp, y + 1) - Math.max(y0, y) > 0.2;
          if (over && z < ground + 2.6 && z + h > ground + SOLES + 0.02) bad.push(`${x},${y}: ${JSON.stringify(b)}`);
        }
    }
    expect(bad).toEqual([]);
  });

  it('die Tür: Steinflügel aus zwei Hälften mit Fuge auf dem Absatz, im goldenen Rahmen; das Ding der Tür zeichnet nichts', () => {
    const W = w();
    const fr = frameOf(W)!;
    const pyr = pyramidOf(W)!;
    const door = new Set(pyr.door.map(key));
    const cellOf = (b: Box) => key([Math.floor(b[0] + b[3] / 2), Math.floor(b[1] + b[4] / 2)]);
    const onDoor = entranceOf(W)!.boxes.filter((b) => door.has(cellOf(b)));
    const leaves = onDoor.filter((b) => b[6] === EINGANG_COLORS.leaf[0]);
    expect(leaves).toHaveLength(2);
    for (const b of leaves) {
      expect(b[5]).toBeCloseTo(EINGANG.door.tall);
      expect(b[2]).toBeCloseTo(fr.h + LANDING);
    }
    // quer zur Tür (`R`): die Fuge zwischen den Hälften
    const quer = fr.R[0] !== 0;
    const pos = (b: Box) => (quer ? b[0] : b[1]);
    const len = (b: Box) => (quer ? b[3] : b[4]);
    const [a, b] = leaves as [Box, Box];
    expect(Math.max(pos(a), pos(b)) - Math.min(pos(a) + len(a), pos(b) + len(b))).toBeGreaterThan(0);
    // der goldene Rahmen links, rechts und oben um beide Hälften
    const gold = onDoor.filter((q) => q[7] === ACTION_GOLD);
    expect(gold).toHaveLength(3);
    const lo = Math.min(...leaves.map(pos));
    const hi = Math.max(...leaves.map((q) => pos(q) + len(q)));
    expect(gold.some((q) => pos(q) + len(q) <= lo + 1e-6)).toBe(true);
    expect(gold.some((q) => pos(q) >= hi - 1e-6)).toBe(true);
    expect(gold.some((q) => q[2] >= fr.h + LANDING + EINGANG.door.tall - 1e-6)).toBe(true);
    // das Ding der Tür selbst zeichnet in 2D nichts (der Eingang zeichnet sie; Port ins Innere, #234, kommt hierher)
    for (const p of pyr.door) {
      expect(W.cell(...p)).toMatchObject({ deco: 'pyramide', note: 1 });
      expect(view.decos.pyramide!(W, W.cell(...p), ...p, { picked: {}, packs: {} } as never)).toEqual([]);
    }
  });

  it('Durchblick (`see`) nur, wo ein Teil zwischen Kamera und Figur stehen kann; Tür und Stufen nie', () => {
    const W = w();
    const fr = frameOf(W)!;
    const e = entranceOf(W)!;
    const near = walkNear(fr, (x, y) => standHeight(W, [], x, y) !== null);
    for (const b of e.boxes) expect(b[8] === 'see', JSON.stringify(b)).toBe(seeing(fr, b, near));
    const door = new Set(pyramidOf(W)!.door.map(key));
    const cellOf = (b: Box) => key([Math.floor(b[0] + b[3] / 2), Math.floor(b[1] + b[4] / 2)]);
    const leaves = e.boxes.filter((b) => door.has(cellOf(b)) && b[6] === EINGANG_COLORS.leaf[0]);
    // die Tür steht hinter der Figur, außer die Kamera schaut im Süden von hinten über die Pyramide
    for (const b of leaves) expect(b[8], lage).toBe(lage === 'S' ? 'see' : undefined);
    // flache Stufen verdecken nie etwas
    for (const b of e.boxes) if (b[2] + b[5] <= fr.h + LANDING) expect(b[8]).toBeUndefined();
    // die Pyramide im Bild oben (Tür nach Süden, zur Kamera): die Fassade neben der Nische und die Bildstreifen ohne
    // Durchblick (über der Nische steht die Fassade über der Figur: Die bleibt durchscheinend)
    if (lage === 'N') {
      const wall = e.boxes.filter((b) => b[6] === EINGANG_COLORS.facade[0] && b[2] === fr.h && b[5] > 4);
      expect(wall).toHaveLength(2);
      for (const b of [...wall, ...e.boxes.filter((q) => q[6] === EINGANG_COLORS.band[0])])
        expect(b[8]).toBeUndefined();
    }
  });

  it('kein Rot; Gold nur an der Tür (Rahmen) und auf der Platte', () => {
    const W = w();
    const e = entranceOf(W)!;
    const door = new Set(
      decoCells(W, 'pyramide')
        .filter(([x, y]) => W.cell(x, y).note === 1)
        .map(key),
    );
    for (const b of e.pieces) {
      const cell = key([Math.floor(b[0] + b[3] / 2), Math.floor(b[1] + b[4] / 2)]);
      for (const col of [b[6], b[7]]) {
        const [r, g, bl] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)) as [number, number, number];
        expect(r - Math.max(g, bl) < 90, col).toBe(true);
        if (col.toLowerCase() === ACTION_GOLD.toLowerCase() || goldLike(col))
          expect(door.has(cell) || e.plate.has(cell), `${cell} ${col}`).toBe(true);
      }
    }
    // auch die Köpfe der Katzen und aller Schmuck: kein Ton wie das Aktionsgold (nur die Platte ist Gold)
    for (const [name, v] of Object.entries(EINGANG_COLORS))
      if (name !== 'plate')
        for (const col of JSON.stringify(v).match(/#[0-9a-f]{6}/gi) ?? [])
          expect(goldLike(col), `${name} ${col}`).toBe(false);
    expect(goldLike(ACTION_GOLD)).toBe(true);
  });

  it('Blickplatte: die Front der Pyramide (Platte, Richtung, Feld der Tür), je Welt einmal', () => {
    const W = w();
    const [f] = sandFronts(W);
    expect(sandFronts(W)).toBe(sandFronts(W));
    expect(view.fronts?.(W)).toBe(sandFronts(W));
    expect(f?.id).toBe(PYRAMID_FRONT);
    expect(f!.out).toEqual(W.gates.get('sand')!.out);
    expect(new Set(f!.plate.map(key))).toEqual(entranceOf(W)!.plate);
    expect(W.cell(...f!.mid)).toMatchObject({ deco: 'pyramide', note: 1 });
    expect(f!.reach).toEqual(PYRAMID_REACH);
  });

  it('auf der Platte dreht die Kamera weich zum Eingang wie an den Torplatten, ganz zu sehen, die Figur im unteren Drittel', () => {
    const W = w();
    const [front] = sandFronts(W);
    const [px, py] = front!.plate[0]!;
    const turn = new PlateTurn(null);
    const s = onPlate(W, { player: { x: px, y: py, dir: 'n' }, still: 20 });
    const sc = (now: number, on: boolean) => ({
      now,
      reduced: false,
      plate: null,
      front: { id: front!.id, since: 0, on },
      fronts: [front!],
      bodies: new Map([['player', { x: px, y: py }]]),
    });
    let v = turn.frame(W, s, sc(0, true));
    for (let now = 50; now <= 6000; now += 50) v = turn.frame(W, s, sc(now, true));
    expect(Math.abs(v.yaw - TARGET_DEG[lage])).toBeLessThanOrEqual(SWAY_DEG + 0.5);
    expect(v.tilt).toBeCloseTo(PYRAMID_REACH.tilt);
    expect(v.dist).toBeCloseTo(PYRAMID_REACH.dist);
    expect(turn.to).toEqual(front!.out);
    // im Bild: die Figur im unteren Drittel (im Hochformat in der unteren Hälfte), der ganze Eingang darüber
    const fr = frameOf(W)!;
    const h = W.cell(px, py).h;
    const P = (r: number, f: number, z: number) => {
      const [x, y] = toMap(fr, r, f);
      return new Vector3(x, h + z, y);
    };
    const top = SEATS.bastet.z + 2 * SEATS.bastet.s;
    const corners = [
      P(-EINGANG.facade.half, -1, EINGANG.facade.tall),
      P(EINGANG.facade.half, -1, EINGANG.facade.tall),
      P(0, -1.45, top),
      P(-2, -5, 0),
      P(2, -5, 0),
      P(SEATS.sekhmet.r, SEATS.sekhmet.f, 1.5),
      P(SEATS.mafdet.r, SEATS.mafdet.f, 2.5),
    ];
    for (const aspect of [16 / 9, 4 / 3, 0.5]) {
      const k = Math.min(1.8, Math.max(1, 0.95 / aspect));
      const { eye, look } = camPose([px + 0.5, h, py + 0.5], v, k, turn.to);
      const cam = new PerspectiveCamera(34, aspect, 0.5, 140);
      cam.position.set(...eye);
      cam.lookAt(...look);
      cam.updateMatrixWorld();
      const me = new Vector3(px + 0.5, h, py + 0.5).project(cam);
      const down = (1 - me.y) / 2;
      expect(down, `${aspect}`).toBeGreaterThan(aspect < 1 ? 0.55 : 2 / 3);
      expect(down, `${aspect}`).toBeLessThan(0.9);
      // im Hochformat passt die ganze Fassade nicht in die Breite: dort Tor, Bastet, Treppe und die beiden Statuen
      for (const c of aspect < 1 ? corners.slice(2) : corners) {
        const p = c.clone().project(cam);
        expect(Math.abs(p.x), `${aspect} ${c.toArray().join()}`).toBeLessThan(1);
        expect(Math.abs(p.y), `${aspect} ${c.toArray().join()}`).toBeLessThan(1);
      }
    }
    // runter von der Platte: weich zurück
    for (let now = 6050; now <= 12000; now += 50) v = turn.frame(W, s, sc(now, false));
    expect(Math.abs(v.yaw)).toBeLessThan(0.01);
  });
});

describe('Postkarte des Eingangs (2D)', () => {
  it('neu gezeichnet nur, wenn Feuerschalen brennen oder die Tür wach wird; zeichnet von vorn', () => {
    const W = sandWorld(1);
    const s = onPlate(W);
    expect(eingangCard('sand:anderes', s)).toBeUndefined();
    const a = eingangCard(PYRAMID_FRONT, s)!;
    const b = eingangCard(PYRAMID_FRONT, { ...s, packs: FIRES })!;
    expect(a.key).not.toBe(b.key);
    expect(eingangCard(PYRAMID_FRONT, s)!.key).toBe(a.key);
    let drawn = 0;
    b.draw(
      anyContext(() => drawn++),
      240,
      180,
    );
    expect(drawn).toBeGreaterThan(100);
  });

  it('die Feuerschalen an der Tür wie im Spiel: gleich viele Bronzeringe und Flammenspitzen (#217 Aufgabe 11d)', () => {
    const W = sandWorld(1);
    const bronze = (boxes: readonly Box[]) =>
      boxes.filter((b) => b[6] === PYRAMIDE_COLORS.bronze[0] || b[6] === PYRAMIDE_COLORS.bronze[1]).length;
    const tips = (parts: readonly { 6: string }[]) => parts.filter((p) => p[6] === SAND_FIRE.tip).length;
    const pyr = pyramidOf(W)!;
    const door = pyr.bowls.find((b) => b.big && b.n === 0)!;
    const game = bowlBoxes(W.cell(...door.at), ...door.at);
    const flame = fackelBodies(onPlate(W, { packs: FIRES }), W, AT).find((b) => b.id === 'sand:flamme:0')!;
    const cold = cardBowls(new Set());
    const lit = cardBowls(new Set([0, 1]));
    expect(cold.flames).toHaveLength(0);
    expect(lit.flames).toHaveLength(2);
    expect(bronze(lit.boxes)).toBe(2 * bronze(game));
    expect(lit.boxes).toHaveLength(2 * game.length);
    for (const f of lit.flames) {
      expect(tips(f.parts)).toBe(tips(flame.parts));
      expect(f.parts).toHaveLength(flame.parts.length);
    }
  });
});

describe('Die Pharaonenkatzen', () => {
  const T = KATZEN.turnMs;

  it('in Ruhe verschlafen zur Seite; auf der Platte drehen sie die Köpfe zum Kind und wachen auf', () => {
    for (const k of KATZE_IDS) {
      const rest = poseOf(k, false, { k: 0, since: null }, 0, false);
      expect(rest).toMatchObject({ look: SEATS[k].rest, eyes: 'schlaf', yawn: 0 });
      const there = poseOf(k, false, { k: 1, since: 0 }, KATZEN.blinkAfter[0] - 50, false); // vor dem ersten Blinzeln
      expect(there.eyes).toBe('offen');
      expect(Math.sign(there.look) === Math.sign(-SEATS[k].r), k).toBe(true); // zur Mitte, wo das Kind steht
      expect(there.down).toBe(1);
    }
  });

  it('drehen langsam (in `turnMs`) hin und wieder zurück, je Welt; ohne Platte keine Drehung', () => {
    const W = sandWorld(2);
    expect(turnOf(W, false, 0)).toEqual({ k: 0, since: null });
    expect(turnOf(W, true, 1000).k).toBe(0);
    expect(turnOf(W, true, 1000 + T / 2).k).toBeCloseTo(0.5);
    expect(turnOf(W, true, 1000 + T * 2)).toEqual({ k: 1, since: 1000 });
    expect(turnOf(W, false, 5000).k).toBe(1);
    expect(turnOf(W, false, 5000 + T / 4).k).toBeCloseTo(0.75);
  });

  it('blinzeln eins nach dem anderen, danach selten und nie im Takt', () => {
    const starts = KATZE_IDS.map((_, i) => {
      const out: number[] = [];
      for (let t = 0, was = false; t < 120_000; t += 20) {
        const now = blinks(i, t);
        if (now && !was) out.push(t);
        was = now;
      }
      return out;
    });
    expect(starts.map((s) => s[0])).toEqual([...KATZEN.blinkAfter]);
    for (const s of starts) {
      const gaps = new Set(s.slice(1).map((t, j) => t - s[j]!));
      expect(gaps.size).toBeGreaterThan(3); // kein fester Abstand
      expect(s.length).toBeLessThan(120_000 / 2000); // selten
    }
  });

  it('glühen warm und Bastet gähnt einmal je Besuch erst, wenn alle Feuerschalen brennen; bei reduzierter Bewegung still', () => {
    const at = (t: number, lit: boolean, k: 'bastet' | 'mafdet' = 'bastet') =>
      poseOf(k, lit, { k: 1, since: 0 }, t, false);
    const [from, long] = KATZEN.yawn;
    expect(at(from + long / 2, false).yawn).toBe(0);
    expect(at(from + long / 2, true).yawn).toBe(2);
    expect(at(from + long / 2, true, 'mafdet').yawn).toBe(0);
    expect(at(from + long + 10_000, true).yawn).toBe(0); // einmal je Besuch
    expect(at(KATZEN.blinkAfter[0] - 100, true).eyes).toBe('glut');
    expect(at(KATZEN.blinkAfter[0] - 100, false).eyes).toBe('offen');
    for (let t = 0; t < 30_000; t += 50) {
      const still = poseOf('bastet', true, { k: 0, since: 0 }, t, true);
      expect(still).toEqual({ look: SEATS.bastet.rest, down: 0, eyes: 'glut', yawn: 0 });
    }
  });

  it('Köpfe als Körper in 2D und 3D: fest (machen den Stein nicht durchsichtig), je Haltung ein Modell', () => {
    const W = sandWorld(3);
    const plate = entranceOf(W)!.plate;
    const s = onPlate(W, { packs: FIRES });
    const keys = new Set<string>();
    for (let now = 0; now < 8000; now += 100)
      for (const b of katzenBodies(s, W, { ...AT, now }, plate)) keys.add(b.key);
    const bs = katzenBodies(s, W, { ...AT, now: 9000 }, plate);
    expect(bs.map((b) => b.id)).toEqual(KATZE_IDS.map((k) => `sand:katze:${k}`));
    expect(bs.every((b) => b.fixed && b.foot === 0)).toBe(true);
    expect(view.bodies!(s, W, { ...AT, now: 9000 }).filter((b) => b.id.startsWith('sand:katze:'))).toHaveLength(3);
    expect(keys.size).toBeGreaterThan(6); // drehen, blinzeln, gähnen
    expect(keys.size).toBeLessThan(80); // wenige Modelle
  });
});

describe('Feinschliff (#217 Aufgabe 11d)', () => {
  const lum = (hex: string) => [1, 3, 5].reduce((n, i) => n + parseInt(hex.slice(i, i + 2), 16), 0) / 3;

  it('die geflügelte Sonnenscheibe: rund, mit weit gespreizten Flügeln, deren Schwungfedern nach außen in Stufen kürzer werden', () => {
    // vorn am Sturz (Bernstein gibt es auch an Säulen und in den Bildstreifen)
    const { z, tall } = EINGANG.lintel;
    const front = ENTRANCE.filter((q) => q[1] < -1.9 && q[2] >= z - 0.01 && q[2] < z + tall);
    const sun = front.filter((q) => q[6] === EINGANG_COLORS.sun[0]);
    // rund: fünf Quader über Kreuz (zwei flach, einer quadratisch, zwei hoch), zusammen so breit wie hoch
    expect(sun).toHaveLength(5);
    expect(sun.filter((q) => Math.abs(q[3] - q[5]) > 0.1)).toHaveLength(4);
    expect(front.filter((q) => q[6] === EINGANG_COLORS.sunRim)).toHaveLength(5);
    const wide = Math.max(...sun.map((q) => q[0] + q[3])) - Math.min(...sun.map((q) => q[0]));
    const high = Math.max(...sun.map((q) => q[2] + q[5])) - Math.min(...sun.map((q) => q[2]));
    expect(Math.abs(wide - high)).toBeLessThan(0.02);
    expect(wide).toBeCloseTo(2 * EINGANG.sun.r, 1);
    expect(front.some((q) => q[6] === EINGANG_COLORS.sunRim)).toBe(true);
    // Flügel zu beiden Seiten weit gespreizt, aber deutlich vor dem Ende des Sturzes: Der dunkle Fries rahmt ihren Umriss
    const [cover, deep] = EINGANG_COLORS.wing;
    const wing = front.filter((q) => q[6] === cover || q[6] === deep);
    expect(Math.max(...wing.map((q) => q[0] + q[3]))).toBeGreaterThan(EINGANG.sun.wing - 0.05);
    expect(Math.min(...wing.map((q) => q[0]))).toBeLessThan(-EINGANG.sun.wing + 0.05);
    expect(EINGANG.sun.wing).toBeGreaterThan(3 * EINGANG.sun.r);
    expect(EINGANG.lintel.half - EINGANG.sun.wing).toBeGreaterThan(0.3);
    // die Deckfedern: nach außen jede eine Stufe höher und schmaler (der Flügel schwingt nach oben aus)
    for (const side of [-1, 1]) {
      const covers = front
        .filter((q) => q[6] === cover && Math.sign(q[0] + q[3] / 2) === side)
        .sort((a, b) => side * (a[0] - b[0]));
      expect(covers).toHaveLength(EINGANG.sun.feathers);
      for (let i = 1; i < covers.length; i++) {
        expect(covers[i]![2] + covers[i]![5]).toBeGreaterThan(covers[i - 1]![2] + covers[i - 1]![5] + 0.02);
        expect(covers[i]![5]).toBeLessThan(covers[i - 1]![5]);
      }
    }
    for (const side of [-1, 1]) {
      const feathers = front
        .filter((q) => q[6] === deep && Math.sign(q[0] + q[3] / 2) === side)
        .sort((a, b) => side * (a[0] - b[0]));
      expect(feathers).toHaveLength(EINGANG.sun.feathers);
      for (let i = 1; i < feathers.length; i++) {
        expect(feathers[i]![5]).toBeLessThan(feathers[i - 1]![5]); // kürzer nach außen
        expect(feathers[i]![2]).toBeGreaterThan(feathers[i - 1]![2]); // die Unterkante steigt
      }
    }
    // Wunsch des Vaters vom 24.12.2026: Die Flügel muss man sehen. Lang (fast über den ganzen Sturz), in drei Reihen
    // (Deckfedern, Vanille, Schwungfedern), jede deutlich heller als der Fries dahinter, und hoch genug; die Scheibe
    // größer als vorher (0,4)
    expect(EINGANG.sun.wing).toBeGreaterThan(0.8 * EINGANG.lintel.half);
    expect(EINGANG.sun.r).toBeGreaterThan(0.4);
    for (const col of EINGANG_COLORS.wing) expect(lum(col), col).toBeGreaterThan(lum(EINGANG_COLORS.frieze) + 60);
    const rows = EINGANG_COLORS.wing.map((col) => front.filter((q) => q[6] === col));
    for (const row of rows) expect(row).toHaveLength(2 * EINGANG.sun.feathers);
    const inner = rows.map((row) =>
      row.reduce((a, q) => (Math.abs(q[0] + q[3] / 2) < Math.abs(a[0] + a[3] / 2) ? q : a)),
    );
    const span = Math.max(...inner.map((q) => q[2] + q[5])) - Math.min(...inner.map((q) => q[2]));
    expect(span, 'innen über die halbe Höhe des Sturzes').toBeGreaterThan(0.6 * tall);
    // alles auf dem Sturz: nicht höher als er
    for (const q of [...sun, ...wing]) {
      expect(q[2]).toBeGreaterThanOrEqual(z - 0.01);
      expect(q[2] + q[5]).toBeLessThanOrEqual(z + tall + 0.01);
    }
  });

  it('die Katzen heben sich von der Wand ab: heller Kalkstein auf dunklerem Sockel, Augen in Bernstein mit dunklem Strich', () => {
    expect(lum(EINGANG_COLORS.stone[0])).toBeGreaterThan(lum(EINGANG_COLORS.facade[0]) + 40);
    expect(lum(EINGANG_COLORS.stone[1])).toBeGreaterThan(lum(EINGANG_COLORS.facade[1]) + 25);
    expect(lum(EINGANG_COLORS.plinth[1])).toBeLessThan(lum(EINGANG_COLORS.stone[0]) - 60);
    const socles = ENTRANCE.filter((q) => q[6] === EINGANG_COLORS.plinth[0]);
    expect(socles).toHaveLength(2);
    const fr = frameOf(sandWorld(1))!;
    for (const k of KATZE_IDS) {
      const parts = headParts(fr, k, { look: 0, down: 0, eyes: 'offen', yawn: 0 });
      expect(parts.filter((p) => p[6] === EINGANG_COLORS.eye)).toHaveLength(2);
      expect(parts.filter((p) => p[6] === EINGANG_COLORS.dark).length).toBeGreaterThanOrEqual(4); // Pupillen, Striche
      const sleepy = headParts(fr, k, { look: 0, down: 0, eyes: 'schlaf', yawn: 0 });
      expect(sleepy.filter((p) => p[6] === EINGANG_COLORS.eye)).toHaveLength(2); // verschlafen, aber zu sehen
    }
  });

  it('Sekhmet wirkt wie Mafdet: großer Kopf mit Mähne, oben eine kleine Sonnenscheibe', () => {
    const fr = frameOf(sandWorld(1))!;
    const pose = { look: 0, down: 0, eyes: 'offen', yawn: 0 } as const;
    const size = (k: 'sekhmet' | 'mafdet') => {
      const parts = headParts(fr, k, pose);
      const zs = parts.flatMap((p) => [p[2], p[2] + p[5]]);
      return Math.max(...zs) - Math.min(...zs);
    };
    expect(size('sekhmet')).toBeGreaterThan(1.3 * size('mafdet'));
    const sek = headParts(fr, 'sekhmet', pose);
    expect(sek.filter((p) => p[6] === EINGANG_COLORS.mane).length).toBeGreaterThanOrEqual(4);
    expect(sek.some((p) => p[6] === EINGANG_COLORS.maneSoft)).toBe(true);
    const disc = sek.filter((p) => p[6] === EINGANG_COLORS.sun[0]);
    expect(disc).toHaveLength(3);
    const top = Math.max(...sek.map((p) => p[2] + p[5]));
    const rim = sek.filter((p) => p[6] === EINGANG_COLORS.sunRim);
    expect(Math.max(...rim.map((p) => p[2] + p[5]))).toBeCloseTo(top, 5); // ganz oben, im dunkleren Ring
    // ihr Kopf reicht fast so hoch wie Mafdets
    const z = (k: 'sekhmet' | 'mafdet') => SEATS[k].z + SEATS[k].head[2] * SEATS[k].s;
    const sekTop = z('sekhmet') + top;
    const mafTop = z('mafdet') + Math.max(...headParts(fr, 'mafdet', pose).map((p) => p[2] + p[5]));
    expect(sekTop).toBeGreaterThan(0.75 * mafTop);
  });

  it('Sekhmets Kopf steht frei neben der Feuerschale an der Tür: in keinem Blick in der Spalte ihrer Schale', () => {
    // die Schale links der Treppe steht im Feld `u` des Grundrisses, quer von u bis u + 1 (wie `r` des Eingangs)
    const [u] = SAND.bowls.door.find(([x]) => x < 0)!;
    const [ar] = katzeAnchor('sekhmet');
    const fr = FRONT_FRAME; // quer = x der Karte
    for (let i = -8; i <= 8; i++)
      for (const down of [0, 0.5, 1])
        for (const eyes of ['schlaf', 'offen', 'zu', 'glut'] as const) {
          const parts = headParts(fr, 'sekhmet', { look: i / 8, down, eyes, yawn: 0 });
          const right = Math.max(...parts.map((p) => ar + p[1] + p[4]));
          expect(right, `Blick ${i / 8}`).toBeLessThan(u - 0.05);
        }
    // und die Mähne rahmt das Gesicht: vorn, zwischen Gesicht und Backen (nicht hinter dem Kopf)
    const sek = headParts(fr, 'sekhmet', { look: 0, down: 0, eyes: 'offen', yawn: 0 });
    const front = (c: string) => Math.max(...sek.filter((p) => p[6] === c).map((p) => -p[0])); // vorn = −f = y
    const s = SEATS.sekhmet.hs!;
    expect(front(EINGANG_COLORS.mane)).toBeGreaterThan(0.16 * s);
    expect(front(EINGANG_COLORS.mane)).toBeLessThan(0.235 * s);
    expect(lum(EINGANG_COLORS.maneSoft)).toBeLessThan(lum(EINGANG_COLORS.stone[0]) - 60);
  });
});

describe('Spielstand', () => {
  const memoryStore = (): Store => {
    const data = new Map<string, string>();
    return {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => void data.set(k, v),
      removeItem: (k) => void data.delete(k),
    };
  };

  it('Platte, Treppe und Katzen speichern nichts; über Speichern und Laden glühen die Augen, wenn alle Schalen brennen', () => {
    const W = sandWorld(1);
    const fr = frameOf(W)!;
    const s0 = onPlate(W, { packs: FIRES });
    // auf der Platte stehen, zur Tür hinauf, gegen die Sockel laufen
    const toDoor = (['n', 'e', 's', 'w'] as const).find((d) => {
      const [dx, dy] = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[d];
      return dx === fr.F[0] && dy === fr.F[1];
    })!;
    const cmds: Cmd[] = [
      ...Array.from({ length: 30 }, (): Cmd => ({ type: 'tick' })),
      ...Array.from({ length: 9 }, (): Cmd => ({ type: 'move', dir: toDoor, fresh: true })),
    ];
    const s1 = run(s0, W, cmds);
    expect(s1.packs).toEqual(s0.packs);
    expect([s1.player.x, s1.player.y]).not.toEqual([s0.player.x, s0.player.y]); // die Treppe hinauf bis an die Tür
    const store = memoryStore();
    const saved = withProgress(newWorld('w', 1, 'Welt', 'Jonas'), progressOf(s1));
    expect(saveWorld(store, saved)).toBe(true);
    const loaded = loadWorld(store, 'w')!;
    expect(loaded.packs).toEqual(FIRES);
    expect(JSON.stringify(loaded)).not.toMatch(/katze|platte|treppe|eingang/i);
    const again = initialState(W, progressFrom(loaded));
    const plate = entranceOf(W)!.plate;
    const [x, y] = [...plate][0]!.split(',').map(Number) as [number, number];
    const here = { ...again, sleeping: false, player: { x, y, dir: 'n' as const } };
    katzenBodies(here, W, { ...AT, now: 100_000 }, plate);
    const heads = katzenBodies(here, W, { ...AT, now: 100_000 + 2 * KATZEN.turnMs }, plate);
    expect(heads.every((b) => /:glut:|:zu:/.test(b.key))).toBe(true);
  });
});
