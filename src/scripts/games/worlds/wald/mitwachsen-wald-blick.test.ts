// Der Riesenbaum aus der Kamera des Spiels (#147 Aufgabe 5, Rückmeldung des Vaters vom 11.12.2026: „Der Baum ist sehr
// groß, das ist schön, aber … man sieht auch nichts vom Baum, weil der so hoch ist“). Die Kamera schaut in Ruhe 55° von
// oben aus Süden (`CAM_REST`, Blickwinkel 34°), die 2D-Ansicht zeigt im Tablet-Fenster gut 18 Felder breit: Vor der
// Figur ist nur wenig Höhe im Bild. In der Wald-Welt nimmt die Kamera den Baum mit ins Bild (Blickrahmen,
// mitwachsen-wald-blick.ts und mitwachsen-frame.ts), genau so, wie das Spiel sie stellt: Vom Waldbett, vom Ringweg rundum
// und vor dem Stamm sind Wurzeln, die Front des Stamms und die ganze Krone samt Spitze zugleich mit der Figur im Bild, in
// 3D (Tablet quer und hoch, Fenster der Browser-Tests) und in 2D. Das begrenzt auch die Höhe des Baums.
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { projection } from '../../../../lib/games/front';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { CAM_REST, camPose } from '../../mitwachsen-camera';
import { FRAME_MAX, figurePts, fit2d, fit3d, type P3 } from '../../mitwachsen-frame';
import { standHeight, type World } from '../../mitwachsen-world';
import { WALD_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { FRONT, TRUNK_H, trunkCorner } from './mitwachsen-wald-baum-look';
import { ROOT_TOP } from './mitwachsen-wald-look';
import { FRAME_FULL, FRAME_TO, waldFrame } from './mitwachsen-wald-blick';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

const SEEDS = seedsFor(seedRange(1, 20));
/** Fenster: Tablet quer (Messungen der Aufgabe 3) und hoch, Fenster der Browser-Tests im Projekt `3d` */
const SCREENS = [
  [1180, 820],
  [820, 1180],
  [960, 540],
] as const;
/** So weit (Bildkoordinaten −1 … 1) muss ein Punkt im Bild liegen: nicht ganz am Rand */
const IN = 0.98;

/** Kamera wie im Spiel (larmic-mitwachsen.ts und mitwachsen-3d.ts), samt Blickrahmen der Wald-Welt */
function cameras(world: World, [x, y]: readonly [number, number], W: number, H: number, framed = true) {
  const fz = world.cell(x, y).h;
  const aspect = W / H;
  const k = Math.min(1.8, Math.max(1, 0.95 / aspect)); // wie die 3D-Ansicht (mitwachsen-3d.ts)
  const zoom = Math.min(1.25, Math.max(0.5, W / (18 * 64))); // wie die 2D-Ansicht (larmic-mitwachsen.ts)
  const wish = framed ? waldFrame(world, x, y) : null;
  const pts = wish ? [...wish.pts, ...figurePts(x, y, fz)] : [];
  const f3 = wish ? fit3d([x + 0.5, y + 0.5, fz], pts, aspect, k, wish.w) : { out: 1, shift: [0, 0] as const };
  const f2 = wish ? fit2d(x, y, pts, W, H, zoom, wish.w) : { x, y, zoom };
  const { eye, look } = camPose(
    [x + 0.5 + f3.shift[0], fz, y + 0.5 + f3.shift[1]],
    { ...CAM_REST, dist: CAM_REST.dist * f3.out },
    k,
    [0, 0],
  );
  const cam = new PerspectiveCamera(34, aspect, 0.5, 140);
  cam.position.set(...eye);
  cam.lookAt(...look);
  cam.updateMatrixWorld();
  const P = projection(f2.x + 0.5, f2.y + 0.5, W / 2, H / 2 + 30 * f2.zoom, f2.zoom);
  return { cam, P, f2, f3, zoom };
}

/** Die Figur auf (x, y): Welche Punkte [x, y, Höhe] der Welt liegen nicht im Bild? In 3D (Kamera in Ruhe) und in 2D */
function outOfView(
  world: World,
  at: readonly [number, number],
  pts: readonly P3[],
  framed = true,
  screens: readonly (readonly [number, number])[] = SCREENS,
) {
  const out: string[] = [];
  for (const [W, H] of screens) {
    const { cam, P } = cameras(world, at, W, H, framed);
    for (const [px, py, pz] of pts) {
      const p = new Vector3(px, pz, py).project(cam);
      if (Math.abs(p.x) > IN || Math.abs(p.y) > IN) out.push(`3D ${W}×${H}: ${px},${py},${pz.toFixed(1)}`);
      const [sx, sy] = P(px, py, pz);
      if (Math.abs((2 * sx) / W - 1) > IN || Math.abs((2 * sy) / H - 1) > IN)
        out.push(`2D ${W}×${H}: ${px},${py},${pz.toFixed(1)}`);
    }
  }
  return out;
}

/** Stamm des Riesenbaums: Ecke oben links, Höhe des Hügels */
function trunkOf(world: World) {
  const [bx, by] = world.homes.wald.bed;
  for (let y = by - 90; y <= by + 90; y++)
    for (let x = bx - 90; x <= bx + 90; x++)
      if (world.cell(x, y).deco === 'riesenstamm') {
        const [x0, y0] = trunkCorner(world, x, y);
        return { x0, y0, h: world.cell(x0, y0).h };
      }
  throw new Error('kein Riesenbaum');
}

/**
 * Was vom Baum im Bild sein muss: eine Wurzel (die nächste vor der Figur, die im Bild liegt, prüft der Aufrufer), die
 * Front des Stamms an Fuß und Oberkante, die Front der Krone, ihre Seiten und die Spitze
 */
function treePts(world: World) {
  const { x0, y0, h } = trunkOf(world);
  const n = WALD.tree.trunk;
  const [cx, cy] = [x0 + n / 2, y0 + n / 2];
  const base = h + TRUNK_H;
  const front = cy + n / 2 + FRONT;
  const pts: P3[] = [
    [x0, y0 + n, h],
    [x0 + n, y0 + n, h],
    [x0, y0 + n, base],
    [x0 + n, y0 + n, base],
    [cx - 1.4, front, base + 1.4],
    [cx + 1.4, front, base + 1.4],
    [cx, front, base + 2.3],
    [cx - 5, cy, base + 1],
    [cx + 5, cy, base + 1],
    [cx, cy, h + WALD.tree.crown.top], // die Spitze
  ];
  const roots: P3[] = [];
  for (let y = y0 - 8; y <= y0 + n + 8; y++)
    for (let x = x0 - 8; x <= x0 + n + 8; x++)
      if (world.cell(x, y).deco === 'wurzel') roots.push([x + 0.5, y + 0.5, world.cell(x, y).h + ROOT_TOP]);
  return { x0, y0, n, cx, cy, h, pts, roots };
}

/** Alles vom Baum und die Figur im Bild, dazu mindestens eine Wurzel; sonst die Liste der Fehler */
function seesTree(world: World, at: readonly [number, number], label: string) {
  const { pts, roots } = treePts(world);
  const fz = world.cell(at[0], at[1]).h;
  const bad = outOfView(world, at, [...pts, ...figurePts(at[0], at[1], fz)]).map((s) => `${label}: ${s}`);
  for (const [W, H] of SCREENS)
    if (!roots.some((r) => outOfView(world, at, [r], true, [[W, H]]).length === 0))
      bad.push(`${label}: keine Wurzel im Bild ${W}×${H}`);
  return bad;
}

/** Felder des Ringwegs in acht Richtungen um den Stamm (das nächste begehbare an jeder Richtung) */
function ringSpots(world: World, cx: number, cy: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    let best: [number, number] | null = null;
    let bestD = Infinity;
    for (let r = WALD.ring.r - 1.5; r <= WALD.ring.r + 1.5; r += 0.5) {
      const [x, y] = [Math.floor(cx + Math.cos(a) * r), Math.floor(cy + Math.sin(a) * r)];
      const c = world.cell(x, y);
      const d = Math.abs(Math.hypot(x + 0.5 - cx, y + 0.5 - cy) - WALD.ring.r);
      if (c.trail && c.biome === 'wald' && standHeight(world, [], x, y) !== null && d < bestD)
        [best, bestD] = [[x, y], d];
    }
    if (best) out.push(best);
  }
  return out;
}

describe('Riesenbaum aus der Kamera des Spiels (Aufgabe 5)', () => {
  it.each(SEEDS)(
    'Seed %i: vom Waldbett, vom Ringweg rundum und vor dem Stamm sind Wurzeln, Stamm und ganze Krone im Bild, 2D und 3D',
    (seed) => {
      const w = worldOf(seed, [WALD_PACK]);
      const { x0, y0, n, cx, cy } = treePts(w);
      const bad: string[] = [];
      bad.push(...seesTree(w, w.homes.wald.bed, 'Bett'));
      const ring = ringSpots(w, cx, cy);
      expect(ring.length).toBe(8);
      for (const r of ring) bad.push(...seesTree(w, r, `Ring ${r.join(',')}`));
      // die Figur eine oder zwei Reihen vor der Front, in einer der mittleren Spalten (wo nicht der Wurzelbogen liegt)
      for (const d of [1, 2]) {
        const at = [2, 3, 1, 4]
          .map((c): [number, number] => [x0 + c, y0 + n - 1 + d])
          .find(([x, y]) => standHeight(w, [], x, y) !== null);
        if (!at) bad.push(`d ${d}: kein Platz`);
        else bad.push(...seesTree(w, at, `vor dem Stamm ${d}`));
      }
      expect(bad).toEqual([]);
    },
  );

  it('ohne Blickrahmen sähe man vom Bett und vom Ringweg den Baum nicht (darum gibt es ihn)', () => {
    const w = worldOf(1, [WALD_PACK]);
    const { pts, cx, cy } = treePts(w);
    expect(outOfView(w, w.homes.wald.bed, pts, false).length).toBeGreaterThan(0);
    expect(ringSpots(w, cx, cy).some((r) => outOfView(w, r, pts, false).length > 0)).toBe(true);
  });

  it('die Höhe ist begrenzt: vor dem Stamm passt die Spitze der Krone fast ohne Zurückrücken ins Bild', () => {
    // Steht die Figur gleich vor dem Stamm, rückt die Kamera mit Rahmen in keinem Fenster mehr als ein Viertel zurück. Wäre die Krone höher (`crown.top`) oder setzte sie höher
    // an (`crown.base`), läge die Spitze darüber, und der Rahmen müsste weiter zurück (anderthalb Blöcke mehr: Test)
    for (const seed of [1, 2, 3, 42]) {
      const w = worldOf(seed, [WALD_PACK]);
      const { x0, y0, n, cx, cy, h } = treePts(w);
      const at: [number, number] = [x0 + 2, y0 + n + 1];
      const fz = w.cell(...at).h;
      const tip: P3 = [cx, cy, h + WALD.tree.crown.top];
      for (const [W, H] of SCREENS) {
        const { f2, f3, zoom } = cameras(w, at, W, H);
        expect(f3.out).toBeLessThan(1.25);
        expect(zoom / f2.zoom).toBeLessThan(1.25);
        // derselbe Rahmen mit einer um anderthalb Blöcke höheren Spitze
        const wish = waldFrame(w, ...at)!;
        const taller = [
          ...wish.pts.map((p): P3 => (p[2] === tip[2] ? [p[0], p[1], p[2] + 1.5] : p)),
          ...figurePts(...at, fz),
        ];
        const k = Math.min(1.8, Math.max(1, 0.95 / (W / H)));
        const out = fit3d([at[0] + 0.5, at[1] + 0.5, fz], taller, W / H, k, wish.w).out;
        expect(out).toBeGreaterThan(f3.out);
      }
    }
    expect(TRUNK_H).toBeLessThan(WALD.tree.crown.top / 2); // die Krone ist mehr als die Hälfte des Baums
  });

  it('der Rahmen rückt höchstens so weit zurück wie nötig und nie über FRAME_MAX, am Bett messbar', () => {
    for (const seed of SEEDS) {
      const w = worldOf(seed, [WALD_PACK]);
      for (const [W, H] of SCREENS) {
        const { f2, f3, zoom } = cameras(w, w.homes.wald.bed, W, H);
        expect(f3.out).toBeGreaterThanOrEqual(1);
        expect(f3.out).toBeLessThan(FRAME_MAX);
        expect(zoom / f2.zoom).toBeLessThan(FRAME_MAX);
      }
    }
  });

  it('stetig: Ein Zehntel Feld weiter bewegt die Kamera nur wenig, auch am Rand des Bereichs', () => {
    const w = worldOf(1, [WALD_PACK]);
    const { cx, cy } = treePts(w);
    const [bx, by] = w.homes.wald.bed;
    const fz = w.cell(bx, by).h;
    // auf der Linie vom Stamm durch das Bett hinaus bis hinter den Bereich
    const [ux, uy] = [
      (bx + 0.5 - cx) / Math.hypot(bx + 0.5 - cx, by + 0.5 - cy),
      (by + 0.5 - cy) / Math.hypot(bx + 0.5 - cx, by + 0.5 - cy),
    ];
    let prev: { out: number; z: number; sx: number; sy: number } | null = null;
    for (let d = 8; d <= FRAME_TO + 2; d += 0.1) {
      const [x, y] = [cx + ux * d - 0.5, cy + uy * d - 0.5];
      const wish = waldFrame(w, x, y);
      const pts = wish ? [...wish.pts, ...figurePts(x, y, fz)] : [];
      const f3 = wish ? fit3d([x + 0.5, y + 0.5, fz], pts, 1180 / 820, 1, wish.w) : { out: 1, shift: [0, 0] };
      const f2 = wish ? fit2d(x, y, pts, 1180, 820, 1.02, wish.w) : { x, y, zoom: 1.02 };
      const cur = { out: f3.out, z: f2.zoom, sx: f3.shift[0] + x, sy: f3.shift[1] + y };
      if (prev) {
        expect(Math.abs(cur.out - prev.out)).toBeLessThan(0.06);
        expect(Math.abs(cur.z - prev.z)).toBeLessThan(0.03);
        expect(Math.hypot(cur.sx - prev.sx, cur.sy - prev.sy)).toBeLessThan(0.5);
      }
      prev = cur;
    }
    expect(FRAME_FULL).toBeGreaterThan(WALD.ring.r + WALD.ring.wide / 2);
    for (const seed of SEEDS) {
      const v = worldOf(seed, [WALD_PACK]);
      expect(waldFrame(v, ...v.homes.wald.bed)?.w).toBe(1);
    }
  });

  it('ohne Wald-Welt, weiter als FRAME_TO vom Stamm und fern vom Bett kein Rahmen', () => {
    expect(waldFrame(worldOf(1, []), 0, 0)).toBeNull();
    const w = worldOf(1, [WALD_PACK]);
    const { cx, cy } = treePts(w);
    expect(waldFrame(w, cx + FRAME_TO, cy)).toBeNull();
    expect(waldFrame(w, cx, cy - FRAME_TO - 1)).toBeNull();
    expect(waldFrame(w, cx, cy + 20)?.w).toBe(1);
  });
});
