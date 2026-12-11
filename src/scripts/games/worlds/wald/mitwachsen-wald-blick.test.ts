// Der Riesenbaum aus der Kamera des Spiels (#147 Aufgabe 5, Rückmeldung des Vaters vom 11.12.2026: „Der Baum ist sehr
// groß, das ist schön, aber … man sieht auch nichts vom Baum, weil der so hoch ist“). Die Kamera schaut in Ruhe 55° von
// oben aus Süden (`CAM_REST`, Blickwinkel 34°), die 2D-Ansicht zeigt im Tablet-Fenster gut 18 Felder breit: Vor der
// Figur ist nur wenig Höhe im Bild. Steht die Figur vor dem Stamm, sind Wurzeln, die ganze Front des Stamms und die
// Front der Krone zugleich im Bild, in 3D (Tablet quer und hoch, Fenster der Browser-Tests) und in 2D. Das begrenzt die
// Höhe des Baums: Mit der Krone von früher (ab 5 Blöcken) lag schon ihr unteres Büschel vorn über dem Bild.
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { projection } from '../../../../lib/games/front';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { CAM_REST, camPose } from '../../mitwachsen-camera';
import { standHeight, type World } from '../../mitwachsen-world';
import { WALD_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { FRONT, TRUNK_H, trunkCorner } from './mitwachsen-wald-baum-look';
import { ROOT_TOP } from './mitwachsen-wald-look';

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
type P3 = readonly [number, number, number];

/** Die Figur auf (x, y): Liegt jeder Punkt [x, y, Höhe] der Welt im Bild? In 3D (Kamera in Ruhe) und in 2D */
function inView(world: World, [x, y]: readonly [number, number], pts: readonly P3[]) {
  const fz = world.cell(x, y).h;
  const out: string[] = [];
  for (const [W, H] of SCREENS) {
    const aspect = W / H;
    const k = Math.min(1.8, Math.max(1, 0.95 / aspect)); // wie die 3D-Ansicht (mitwachsen-3d.ts)
    const { eye, look } = camPose([x + 0.5, fz, y + 0.5], CAM_REST, k, [0, 0]);
    const cam = new PerspectiveCamera(34, aspect, 0.5, 140);
    cam.position.set(...eye);
    cam.lookAt(...look);
    cam.updateMatrixWorld();
    const zoom = Math.min(1.25, Math.max(0.5, W / (18 * 64))); // wie die 2D-Ansicht (larmic-mitwachsen.ts)
    const P = projection(x + 0.5, y + 0.5, W / 2, H / 2 + 30 * zoom, zoom);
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

describe('Riesenbaum aus der Kamera des Spiels (Aufgabe 5)', () => {
  it.each(SEEDS)(
    'Seed %i: vor dem Stamm sind Wurzeln, die ganze Front des Stamms und die Front der Krone im Bild, 2D und 3D',
    (seed) => {
      const w = worldOf(seed, [WALD_PACK]);
      const { x0, y0, h } = trunkOf(w);
      const n = WALD.tree.trunk;
      const [cx, cy] = [x0 + n / 2, y0 + n / 2];
      const base = h + TRUNK_H;
      const front = cy + n / 2 + FRONT;
      // die Front des Stamms (Fuß und Oberkante an beiden Ecken) und die Front der Krone: das untere Büschel und das der
      // zweiten Stufe bis zu ihrer Oberkante
      const tree: P3[] = [
        [x0, y0 + n, h],
        [x0 + n, y0 + n, h],
        [x0, y0 + n, base],
        [x0 + n, y0 + n, base],
        [cx - 1.4, front, base + 1.4],
        [cx + 1.4, front, base + 1.4],
        [cx, front, base + 2.3],
      ];
      const bad: string[] = [];
      // die Figur eine oder zwei Reihen vor der Front, in einer der mittleren Spalten (wo nicht der Wurzelbogen liegt)
      for (const d of [1, 2]) {
        const at = [2, 3, 1, 4]
          .map((c): [number, number] => [x0 + c, y0 + n - 1 + d])
          .find(([x, y]) => standHeight(w, [], x, y) !== null);
        if (!at) {
          bad.push(`d ${d}: kein Platz`);
          continue;
        }
        bad.push(...inView(w, at, tree).map((s) => `d ${d}: ${s}`));
        // mindestens eine Wurzel ganz im Bild
        const roots: P3[] = [];
        for (let y = y0 - 8; y <= y0 + n + 8; y++)
          for (let x = x0 - 8; x <= x0 + n + 8; x++)
            if (w.cell(x, y).deco === 'wurzel') roots.push([x + 0.5, y + 0.5, w.cell(x, y).h + ROOT_TOP]);
        if (!roots.some((r) => inView(w, at, [r]).length === 0)) bad.push(`d ${d}: keine Wurzel im Bild`);
      }
      expect(bad).toEqual([]);
    },
  );

  it('die Höhe ist begrenzt: Mit der Krone von früher (ab 5 Blöcken) läge schon ihr unteres Büschel vorn über dem Bild', () => {
    const w = worldOf(1, [WALD_PACK]);
    const { x0, y0, h } = trunkOf(w);
    const n = WALD.tree.trunk;
    const at: [number, number] = [x0 + 2, y0 + n + 1];
    expect(inView(w, at, [[x0, y0 + n, h + TRUNK_H]])).toEqual([]);
    expect(inView(w, at, [[x0 + n / 2, y0 + n, h + TRUNK_H + 1.4]])).toEqual([]);
    expect(inView(w, at, [[x0 + n / 2, y0 + n, h + 5 + 1.4]]).length).toBeGreaterThan(0);
    expect(TRUNK_H).toBeLessThan(WALD.tree.crown.top / 2); // die Krone ist mehr als die Hälfte des Baums
  });
});
