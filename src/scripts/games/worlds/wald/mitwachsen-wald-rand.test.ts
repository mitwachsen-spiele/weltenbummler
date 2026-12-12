// Rand der Wald-Welt (#147 Aufgabe 2 „Rand“): das Tannendickicht aus einfachen Quadern mit flacher Dachplatte,
// Moospolstern und Nebel, der Ringweg in seiner eigenen hellen Farbe aus Laub und Sand; Rand, Waldboden, Waldweg und
// Ringweg in 2D deutlich verschieden (relative Luminanz wie WCAG, wie #119 am Krustensaum und #124 an der Grotte); die
// freundliche Antwort beim Dagegenlaufen (zwei Blätter, weicher Rand-Ton, höchstens alle 1,5 s, nie ein Fehlerton);
// hinter dem Dickicht wird nichts Fremdes aufgedeckt. Bis Aufgabe 12 nur mit Schalter (`tryLive('wald')`), seitdem an.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PAL_GRASS } from '../../../../lib/voxel/textures';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { WALD_COLORS } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell } from '../../mitwachsen-cell';
import { EDGE_EVERY, edgeAnswer, edgeOf, type EdgeEvent } from '../../mitwachsen-edge';
import { Fog, REVEAL, hideOf } from '../../mitwachsen-fog';
import { LEAF_COLORS, LEAF_LIFE, edgeParticles, fly, leafFall, steamPuff } from '../../mitwachsen-glyphs';
import { WALD_RING, flatColors } from '../../mitwachsen-ground-2d';
import { WALD_MAP, mapColor } from '../../mitwachsen-map';
import { initialState, step, type GameEvent, type State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { kesselPlace, type World } from '../../mitwachsen-world';
import { WALD_PACK, worldOf } from '../../test-worlds';
import { THICKET, cellOf, ringAt, waldPlan } from './mitwachsen-wald';
import {
  LEAF,
  ROOF_D,
  ROOF_H,
  SIDES,
  WALD_AIR,
  front,
  leafBox,
  leafDot,
  openOf,
  ringOf,
  thicketBoxes,
  thicketDeco,
  type Open,
} from './mitwachsen-wald-rand-look';
import { view } from './view-2d';
import { pack } from '.';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

type Rgb = readonly [number, number, number];
const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
/** Relative Luminanz wie WCAG */
const lum = (c: Rgb) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [lum(rgbOf(a)), lum(rgbOf(b))];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** Abstand zweier Farben im RGB-Raum (Farbton und Helligkeit zusammen) */
const dist = (a: string, b: string) => Math.hypot(...rgbOf(a).map((v, i) => v - rgbOf(b)[i]!));
/** Kein Rot: In keiner Farbe überwiegt Rot deutlich vor Grün (wie in mitwachsen-wald.test.ts) */
const notRed = (hex: string) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16) < 60;

/** Waldboden in 2D: die Oberseite des Grasblocks (Hauptfarbe `G`, `PAL_GRASS`) */
const FLOOR_2D = PAL_GRASS.G![0]![0];
/** Waldweg in 2D: der Weg wie überall (Hauptfarbe von `PAL_PATH` in mitwachsen-render.ts) */
const PATH_2D = '#c9a46e';

const field = (h = 1): Cell => ({ ...THICKET, h });
const ALL: Open = { sides: [true, true, true, true], corner: true };
const NONE: Open = { sides: [false, false, false, false], corner: false };

/** Farbe, die man in 2D von oben an der Stelle (px, py) sieht: die Oberseite des höchsten Quaders dort */
function topAt(boxes: readonly Box[], px: number, py: number): string | null {
  let best: Box | null = null;
  for (const b of boxes)
    if (px >= b[0] && px < b[0] + b[3] && py >= b[1] && py < b[1] + b[4] && (!best || b[2] + b[5] > best[2] + best[5]))
      best = b;
  return best ? best[7] : null;
}
/** Anteil der Oberseite eines Felds (8 × 8 Stichproben), den man von oben dunkel sieht (Kontrast zum Boden ≥ 3) */
function darkShare(boxes: readonly Box[], x: number, y: number) {
  let dark = 0;
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 8; i++) {
      const c = topAt(boxes, x + (i + 0.5) / 8, y + (j + 0.5) / 8);
      if (c && contrast(c, FLOOR_2D) >= 3) dark++;
    }
  return dark / 64;
}

describe('Wald-Welt, Rand: Tannendickicht aus einfachen Quadern', () => {
  it('tief im Dickicht ein einziger Quader bis unter die Dachplatte: von oben nur das flache, dunkle Dach', () => {
    const boxes = thicketBoxes(field(), 3, 4, NONE);
    expect(boxes).toHaveLength(1);
    const [b] = boxes as [Box];
    expect([b[0], b[1], b[3], b[4]]).toEqual([3, 4, 1, 1]);
    expect(b[2] + b[5]).toBeCloseTo(1 + ROOF_H + ROOF_D);
    expect([b[6], b[7]]).toEqual([...WALD_COLORS.roof]);
    expect(darkShare(boxes, 3, 4)).toBe(1);
  });

  it('die Dachplatte ist flach: überall gleich hoch über dem Boden, nur die Tannenspitzen der vordersten Reihe ragen darüber', () => {
    const roof = 1 + ROOF_H + ROOF_D;
    for (let x = 0; x < 40; x++) {
      const deep = thicketBoxes(field(), x, 7, NONE);
      expect(Math.max(...deep.map((b) => b[2] + b[5]))).toBeCloseTo(roof);
      const fir = thicketBoxes(field(), x, 7, { sides: [false, false, true, false], corner: false });
      const top = Math.max(...fir.map((b) => b[2] + b[5]));
      expect(top, `Feld ${x}`).toBeGreaterThan(roof); // die Spitze ragt über die Platte
      expect(top, `Feld ${x}`).toBeLessThan(roof + 0.8); // aber nicht hoch: kein Turm, der die Figur verdeckt
    }
  });

  it('vorderste Reihe: Tanne in Stufen auf dunklen Nadeln, an jeder offenen Seite ein helles Moospolster, oft ein Nebelschleier', () => {
    let mist = 0;
    for (let x = 0; x < 60; x++)
      for (const [i] of SIDES.entries()) {
        const open: Open = { sides: SIDES.map((_, k) => k === i), corner: false };
        const boxes = thicketBoxes(field(), x, 5, open);
        const moss = boxes.filter((b) => b[7] === WALD_COLORS.mossSeam);
        expect(moss, `Feld ${x}, Seite ${i}`).toHaveLength(1);
        // das Moos liegt an der offenen Seite, am Fuß
        const [m] = moss as [Box];
        const [dx, dy] = SIDES[i]!;
        if (dx === 1) expect(m[0] + m[3]).toBeCloseTo(x + 1);
        if (dx === -1) expect(m[0]).toBe(x);
        if (dy === 1) expect(m[1] + m[4]).toBeCloseTo(6);
        if (dy === -1) expect(m[1]).toBe(5);
        expect(m[2]).toBeLessThan(1.2);
        if (boxes.some((b) => b[7] === WALD_COLORS.mist)) mist++;
        expect(boxes.filter((b) => b[7] === WALD_COLORS.fir[1])).toHaveLength(4);
      }
    // Nebel in Schwaden: auf gut der Hälfte der Seiten, nie auf allen
    expect(mist / 240).toBeGreaterThan(0.4);
    expect(mist / 240).toBeLessThan(0.8);
    // nur eine Ecke offen: Tanne ohne Moos (es gibt keine Seite, an der man steht)
    const corner = thicketBoxes(field(), 2, 2, { sides: [false, false, false, false], corner: true });
    expect(corner.some((b) => b[7] === WALD_COLORS.fir[1])).toBe(true);
    expect(corner.some((b) => b[7] === WALD_COLORS.mossSeam)).toBe(false);
  });

  it('alles im eigenen Feld, nichts leuchtet, nie rot', () => {
    for (const open of [ALL, NONE, { sides: [true, false, false, true], corner: true }])
      for (let x = 0; x < 30; x++) {
        const boxes = thicketBoxes(field(2), x, 9, open);
        for (const b of boxes) {
          expect(b[0] >= x && b[1] >= 9 && b[0] + b[3] <= x + 1 + 1e-9 && b[1] + b[4] <= 10 + 1e-9).toBe(true);
          expect(b[2]).toBeGreaterThanOrEqual(2);
          expect(b[8]).toBeUndefined();
          expect(b[9]?.halo).toBeUndefined();
          expect(notRed(b[6]) && notRed(b[7]), `${b[6]} ${b[7]}`).toBe(true);
        }
      }
  });

  it('2D: Rand, Waldboden, Waldweg und Ringweg deutlich verschieden (wie #125 Punkt 1, wo der Rand wie ein Weg aussah)', () => {
    const ring = flatColors(cellOf({ u: 20, v: 0, kind: 'path', h: 1 }))!;
    expect(ring).toEqual([WALD_RING.side, WALD_RING.top]);
    const lines: string[] = [];
    // was man vom Rand von oben sieht: Dachplatte, Tannen, Nadeln – fast schwarz gegen jeden Boden
    for (const dark of [WALD_COLORS.roof[1], WALD_COLORS.fir[1], WALD_COLORS.needles])
      for (const [name, c] of [
        ['Waldboden', FLOOR_2D],
        ['Waldweg', PATH_2D],
        ['Ringweg', ring[1]],
      ] as const) {
        const k = contrast(dark, c);
        lines.push(`${dark} gegen ${name}: ${k.toFixed(2)}`);
        expect(k, `${dark} gegen ${name}`).toBeGreaterThanOrEqual(3);
      }
    // der Ringweg hell aus Laub und Sand: heller als Waldboden und Waldweg, und deutlich anders im Farbton
    for (const c of [FLOOR_2D, PATH_2D]) {
      expect(lum(rgbOf(ring[1])), c).toBeGreaterThan(lum(rgbOf(c)));
      expect(contrast(ring[1], c), c).toBeGreaterThanOrEqual(1.5);
      expect(dist(ring[1], c), c).toBeGreaterThan(60);
    }
    expect(lines).toHaveLength(9);
    // von oben ist jedes Feld des Rands fast ganz dunkel, auch vorn mit allen Seiten offen (Moos und Nebel nur als Saum)
    for (let x = 0; x < 30; x++) {
      expect(darkShare(thicketBoxes(field(), x, 3, NONE), x, 3)).toBe(1);
      expect(darkShare(thicketBoxes(field(), x, 3, ALL), x, 3), `Feld ${x}`).toBeGreaterThanOrEqual(0.7);
      const one: Open = { sides: [false, false, true, false], corner: true };
      expect(darkShare(thicketBoxes(field(), x, 3, one), x, 3), `Feld ${x}`).toBeGreaterThanOrEqual(0.85);
    }
  });

  it('Karte: Rand dunkel, Ringweg hell, Waldweg und Waldboden je eigene Farbe', () => {
    const plan = [...waldPlan().values()];
    const ringCell = cellOf(plan.find((c) => c.kind === 'path' && ringAt(c.u, c.v))!);
    const wayCell = cellOf(plan.find((c) => c.kind === 'path' && !ringAt(c.u, c.v))!);
    const floorCell = cellOf(plan.find((c) => c.kind === 'floor' && c.h === 1)!);
    expect(ringCell.trail).toBe(true);
    expect(wayCell.trail).toBeUndefined();
    const seen = [mapColor(THICKET), mapColor(ringCell), mapColor(wayCell), mapColor(floorCell)];
    expect(seen[0]).toBe(WALD_MAP.thicket);
    expect(seen[1]).toBe(WALD_RING.top);
    expect(new Set(seen).size).toBe(4);
  });
});

describe('Wald-Welt, Rand: Ringweg aus Laub und Sand', () => {
  it('jedes Feld des Ringwegs ist Rundweg (`trail`), sonst kein Weg; der Waldweg der Ankunft bleibt braun', () => {
    const plan = [...waldPlan().values()];
    // die Baumscheiben des Zahlenpfads liegen auf dem Ringweg (Aufgabe 5)
    const way = (c: { kind: string }) => c.kind === 'path' || c.kind === 'zahl';
    const ring = plan.filter((c) => way(c) && ringAt(c.u, c.v));
    expect(ring.length).toBeGreaterThan(300);
    for (const c of plan) expect(!!cellOf(c).trail, `${c.u},${c.v}`).toBe(way(c) && ringAt(c.u, c.v));
  });

  it('auf gut jedem dritten Feld ein Blatt in Gold oder Ocker, im Feld, in 2D und 3D an derselben Stelle', () => {
    let n = 0;
    for (let y = 0; y < 30; y++)
      for (let x = 0; x < 30; x++) {
        const dot = leafDot(x, y);
        const c = { ...cellOf({ u: 20, v: 0, kind: 'path', h: 1 }) };
        const box = leafBox(c, x, y);
        const ground = ringOf(x, y);
        expect([ground.top, ground.side]).toEqual([WALD_RING.top, WALD_RING.side]);
        if (!dot) {
          expect(box).toBeNull();
          expect(ground.inlay).toBeUndefined();
          continue;
        }
        n++;
        expect(WALD_RING.leaf as readonly string[]).toContain(dot.color);
        expect(notRed(dot.color)).toBe(true);
        expect(box).toEqual([x + dot.at[0], y + dot.at[1], 1, LEAF * 2, LEAF, 0.02, dot.color, dot.color]);
        expect(ground.inlay).toEqual({ color: dot.color, rect: [dot.at[0], dot.at[1], LEAF * 2, LEAF] });
        expect(dot.at[0] + LEAF * 2).toBeLessThanOrEqual(1);
        expect(dot.at[1] + LEAF).toBeLessThanOrEqual(1);
      }
    expect(n / 900).toBeGreaterThan(0.25);
    expect(n / 900).toBeLessThan(0.42);
    expect(leafBox(cellOf({ u: 0, v: -30, kind: 'path', h: 1 }), 0, 0)).toBeNull(); // kein Blatt auf dem Waldweg
  });

  it('3D: Ringweg in denselben Farben, Luft der Wald-Welt hell und nie rot; das Dickicht wie in 2D', async () => {
    const v3 = await pack.view3d!();
    const ringCell = cellOf({ u: 20, v: 0, kind: 'path', h: 1 });
    expect(v3.ground(ringCell, [], 3, 4)).toEqual(ringOf(3, 4));
    expect(v3.ground(cellOf({ u: 0, v: -30, kind: 'path', h: 1 }), [], 3, 4)).toBeNull();
    expect(v3.ground({ ...ringCell, biome: 'lava' }, [], 3, 4)).toBeNull(); // der Rundweg der Lava-Welt bleibt ihrer
    expect(v3.air).toEqual(WALD_AIR);
    for (const c of [WALD_AIR.sky, WALD_AIR.mist]) {
      expect(lum(rgbOf(c))).toBeGreaterThan(0.6);
      expect(notRed(c)).toBe(true);
    }
    expect(v3.decos.dickicht).toBe(thicketDeco);
    expect(view.decos.dickicht).toBe(thicketDeco);
  });
});

describe('Wald-Welt, Rand: in der gebauten Welt', () => {
  const world = (): World => worldOf(1, [WALD_PACK]);
  /** Alle Felder Dickicht der Wald-Welt (um ihren Platz herum gesucht, samt dem Dickicht am Waldweg) */
  const thickets = (w: World) => {
    const cells = kesselPlace(1, WALD_PACK).cells;
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const out: [number, number][] = [];
    for (let y = Math.min(...ys) - 30; y <= Math.max(...ys) + 30; y++)
      for (let x = Math.min(...xs) - 30; x <= Math.max(...xs) + 30; x++)
        if (w.cell(x, y).deco === 'dickicht' && w.realm(x, y) === 'wald') out.push([x, y]);
    return out;
  };

  it('Seed 1: jedes Feld am Dickicht, auf dem man steht, sieht Tannen mit Moos; dahinter nur das flache Dach; Zahl der Quader', () => {
    const w = world();
    const all = thickets(w);
    let [fronts, boxes] = [0, 0];
    const at = { now: 0, reduced: false, picked: {}, packs: {} };
    for (const [x, y] of all) {
      const open = openOf(w, x, y);
      const got = thicketDeco(w, w.cell(x, y), x, y, at)!;
      boxes += got.length;
      if (front(open)) fronts++;
      // an jeder Seite, an der man in der Wald-Welt steht, ein Moospolster; zur Landschaft draußen hin keins
      SIDES.forEach(([dx, dy], i) => {
        const n = w.cell(x + dx, y + dy);
        const stand = !n.solid && n.ground !== 'water' && n.deco !== 'dickicht' && !n.gate;
        expect(open.sides[i], `${x},${y} Seite ${i}`).toBe(stand && w.realm(x + dx, y + dy) === 'wald');
      });
      expect(got.filter((b) => b[7] === WALD_COLORS.mossSeam)).toHaveLength(open.sides.filter(Boolean).length);
      // keine Tanne und kein Moos zeigt auf ein Feld außerhalb der Wald-Welt: Liegt dort keins der Wald-Welt, auf dem man
      // steht (auch schräg), ist das Feld tiefes Dach (ein Quader)
      const inner = [-1, 0, 1].some((dx) =>
        [-1, 0, 1].some((dy) => {
          const n = w.cell(x + dx, y + dy);
          const stand = !n.solid && n.ground !== 'water' && n.deco !== 'dickicht' && !n.gate;
          return stand && w.realm(x + dx, y + dy) === 'wald';
        }),
      );
      if (!inner) {
        expect(front(open), `${x},${y}`).toBe(false);
        expect(got, `${x},${y}`).toHaveLength(1);
      }
    }
    // gemessen Seed 1: 846 Felder Dickicht samt dem am Waldweg, 291 davon vorn zur Wald-Welt hin (auch schräg), 2 462 Quader
    // (2,91 je Feld; der Platzhalter aus Aufgabe 1 hatte 3 je Feld, 2 538): einfache Quader, wenige je Feld, tief im
    // Dickicht und an der äußeren Reihe zur Landschaft draußen nur einer. Grenze: gemessen + 10 %
    expect(all.length).toBeGreaterThan(700);
    expect(fronts / all.length).toBeGreaterThan(0.25);
    expect(fronts / all.length).toBeLessThan(0.45);
    expect(boxes / all.length).toBeLessThan(3.2);
  });

  it('hinter dem Dickicht wird nichts Fremdes aufgedeckt: an jedem Feld am Rand nur Felder der Wald-Welt', () => {
    const w = world();
    const edgeFields = new Set<string>();
    for (const [x, y] of thickets(w))
      for (const [dx, dy] of SIDES) {
        const c = w.cell(x + dx, y + dy);
        if (!c.solid && c.ground !== 'water' && c.deco !== 'dickicht' && w.realm(x + dx, y + dy) === 'wald')
          edgeFields.add(`${x + dx},${y + dy}`);
      }
    expect(edgeFields.size).toBeGreaterThan(150);
    let outside = 0;
    for (const k of [...edgeFields].filter((_, i) => i % 4 === 0)) {
      const [x, y] = k.split(',').map(Number) as [number, number];
      const fog = new Fog();
      fog.reveal(x, y, REVEAL, hideOf(w, x, y));
      for (let dy = -REVEAL; dy <= REVEAL; dy++)
        for (let dx = -REVEAL; dx <= REVEAL; dx++)
          if (fog.has(x + dx, y + dy) && w.realm(x + dx, y + dy) !== 'wald') outside++;
      expect(fog.has(x, y)).toBe(true);
    }
    expect(outside).toBe(0);
  });
});

const DIRS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] } as const;
type Dir = keyof typeof DIRS;

/** Schritt vom freien Feld (x, y) der Wald-Welt (nicht auf der Wiese) gegen das Dickicht, sonst undefined */
function againstThicket(w: World, x: number, y: number) {
  const c = w.cell(x, y);
  if (c.solid || c.ground === 'water' || w.realm(x, y) !== 'wald' || c.garden) return undefined;
  const hit = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
    ([, [dx, dy]]) => w.cell(x + dx, y + dy).deco === 'dickicht',
  );
  return hit && { x, y, dir: hit[0], tx: x + hit[1][0], ty: y + hit[1][1] };
}
/** Das nächste Feld am Dickicht, nah an `from` gesucht */
function besideThicket(w: World, [fx, fy]: readonly [number, number]) {
  for (let d = 1; d < 40; d++)
    for (let y = fy - d; y <= fy + d; y++)
      for (let x = fx - d; x <= fx + d; x++) {
        const hit = againstThicket(w, x, y);
        if (hit) return hit;
      }
  throw new Error('kein Dickicht');
}

describe('Wald-Welt, Rand: freundliche Antwort beim Dagegenlaufen', () => {
  const edges = (events: readonly GameEvent[]) => events.filter((e): e is EdgeEvent => e.type === 'edge');

  it('das Tannendickicht ist ein Rand (`wald`): weicher Rand-Ton, zwei Blätter fallen, auch bei reduzierter Bewegung (still)', () => {
    expect(edgeOf(THICKET)).toBe('wald');
    expect(edgeOf({ ...THICKET, deco: 'rock' })).toBeNull(); // die Klippe hinter einem Tor ohne Paket bleibt, was sie ist
    expect(edgeOf({ ...THICKET, deco: 'tree', region: 'wald' })).toBeNull(); // ein Baum im Wald: das gewöhnliche Anstoßen
    expect(edgeAnswer('wald', THICKET, false)).toEqual({ sound: 'soft', warm: false, show: 'leaves' });
    expect(edgeAnswer('wald', THICKET, true)).toEqual({ sound: 'soft', warm: false, show: 'leaves' });
  });

  it('im Spiel: `edge` statt Anstoßen, die Figur bleibt stehen, höchstens alle 1,5 s', () => {
    const w = worldOf(1, [WALD_PACK]);
    const b = besideThicket(w, w.homes.wald.bed);
    const s0 = initialState(w, {});
    const s: State = { ...s0, sleeping: false, wokeAt: -100, player: { x: b.x, y: b.y, dir: b.dir }, animals: [] };
    const first = step(s, w, { type: 'move', dir: b.dir, fresh: true });
    expect(edges(first.events)).toEqual([{ type: 'edge', kind: 'wald', x: b.tx, y: b.ty }]);
    expect(first.events.some((e) => e.type === 'bump')).toBe(false);
    expect(first.state.player).toMatchObject({ x: b.x, y: b.y });
    const again = step(first.state, w, { type: 'move', dir: b.dir, fresh: true });
    expect(again.events.filter((e) => e.type === 'edge' || e.type === 'bump')).toEqual([]);
    let t = first.state;
    for (let i = 0; i < EDGE_EVERY; i++) t = step(t, w, { type: 'tick' }).state;
    expect(edges(step(t, w, { type: 'move', dir: b.dir, fresh: true }).events)).toHaveLength(1);
  });

  it('zwei Blätter in Gold und Moosgrün fallen langsam und gleichmäßig, pendeln sacht und verblassen; still bei reduzierter Bewegung', () => {
    const fall = leafFall([100, 50], 1, false);
    expect(fall.map((p) => p.color)).toEqual([...LEAF_COLORS]);
    for (const c of LEAF_COLORS) expect(notRed(c)).toBe(true);
    for (const p0 of fall) {
      const p = { ...p0, leaf: { ...p0.leaf! } };
      let [x, y] = [p.x, p.y];
      const [minX, maxX] = [p.x - 10, p.x + 10];
      let swayed = false;
      for (let i = 0; i < 200 && fly([p], 1 / 60).length; i++) {
        expect(p.y).toBeGreaterThan(y); // fällt
        expect(p.vy).toBe(p0.vy); // gleichmäßig, ohne Schwerkraft
        expect(p.x).toBeGreaterThan(minX);
        expect(p.x).toBeLessThan(maxX);
        if (p.x !== x) swayed = true;
        [x, y] = [p.x, p.y];
      }
      expect(swayed).toBe(true);
      expect(p.y - p0.y).toBeLessThan(60); // langsam: nicht weit
    }
    let all = leafFall([0, 0], 1, false);
    for (let i = 0; i < LEAF_LIFE + 1; i++) all = fly(all, 1 / 60);
    expect(all).toEqual([]);
    // am Rand: die Blätter oben am Dickicht (2 Blöcke über dem Boden), der Dampf der Lava knapp darüber, sonst nichts
    const at = (dz: number) => [10, 100 - dz * 10] as const;
    expect(edgeParticles('leaves', at, 1, false)).toEqual(leafFall([10, 80], 1, false));
    expect(edgeParticles('leaves', at, 1, true)).toEqual(leafFall([10, 80], 1, true));
    expect(edgeParticles('steam', at, 1, false)).toEqual(steamPuff([10, 94], 1));
    for (const show of ['glint', 'puffs', 'bird', null]) expect(edgeParticles(show, at, 1, false)).toEqual([]);
    // reduzierte Bewegung: still an ihrem Platz, kurz
    const still = leafFall([100, 50], 1, true);
    expect(still).toHaveLength(2);
    let s = still.map((p) => ({ ...p }));
    s = fly(s, 1 / 60);
    expect(s.map((p) => [p.x, p.y])).toEqual(still.map((p) => [p.x, p.y]));
  });
});
