// Blickrahmen (mitwachsen-frame.ts): nur so weit zurück und zur Seite wie nötig, mit der echten Kamera geprüft
import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { projection } from '../../lib/games/front';
import { CAM_REST, camPose } from './mitwachsen-camera';
import { FRAME_IN, FRAME_MAX, FOV_DEG, figurePts, fit2d, fit3d, type P3 } from './mitwachsen-frame';

const [W, H] = [1180, 820];
const ZOOM = 1.02;

function ndc3d(fig: P3, f: { out: number; shift: readonly [number, number] }, pts: readonly P3[], aspect = W / H) {
  const { eye, look } = camPose(
    [fig[0] + f.shift[0], fig[2], fig[1] + f.shift[1]],
    { ...CAM_REST, dist: CAM_REST.dist * f.out },
    1,
    [0, 0],
  );
  const cam = new PerspectiveCamera(FOV_DEG, aspect, 0.5, 200);
  cam.position.set(...eye);
  cam.lookAt(...look);
  cam.updateMatrixWorld();
  return pts.map(([x, y, h]) => new Vector3(x, h, y).project(cam));
}

describe('Blickrahmen', () => {
  it('ohne Punkte oder mit w = 0 wie immer', () => {
    expect(fit2d(3, 4, [], W, H, ZOOM)).toEqual({ x: 3, y: 4, zoom: ZOOM });
    expect(fit2d(3, 4, [[30, 40, 1]], W, H, ZOOM, 0)).toEqual({ x: 3, y: 4, zoom: ZOOM });
    expect(fit3d([3.5, 4.5, 1], [], W / H, 1)).toEqual({ out: 1, shift: [0, 0] });
    expect(fit3d([3.5, 4.5, 1], [[30, 40, 1]], W / H, 1, 0)).toEqual({ out: 1, shift: [0, 0] });
  });

  it('liegt alles schon im Bild, rührt sich nichts', () => {
    const pts: P3[] = [[4, 3, 1], ...figurePts(3, 4, 1)];
    expect(fit2d(3, 4, pts, W, H, ZOOM)).toEqual({ x: 3, y: 4, zoom: ZOOM });
    expect(fit3d([3.5, 4.5, 1], pts, W / H, 1)).toEqual({ out: 1, shift: [0, 0] });
  });

  it('ein Baum 25 Reihen weiter hinten: zurück, bis Figur und Baum im Bild liegen, in 2D und 3D', () => {
    const tree: P3[] = [
      [3, -21, 2],
      [3, -21, 8],
      [-2, -21, 4],
      [8, -21, 4],
    ];
    const pts = [...tree, ...figurePts(3, 4, 1)];
    const f2 = fit2d(3, 4, pts, W, H, ZOOM);
    expect(f2.zoom).toBeLessThan(ZOOM);
    expect(f2.zoom).toBeGreaterThan(ZOOM / FRAME_MAX);
    const P = projection(f2.x + 0.5, f2.y + 0.5, W / 2, H / 2 + 30 * f2.zoom, f2.zoom);
    for (const p of pts) {
      const [sx, sy] = P(...p);
      expect(Math.abs((2 * sx) / W - 1)).toBeLessThanOrEqual(FRAME_IN.x + 1e-6);
      expect(Math.abs((2 * sy) / H - 1)).toBeLessThanOrEqual(FRAME_IN.y + 1e-6);
    }
    const f3 = fit3d([3.5, 4.5, 1], pts, W / H, 1);
    expect(f3.out).toBeGreaterThan(1);
    for (const v of ndc3d([3.5, 4.5, 1], f3, pts)) {
      expect(Math.abs(v.x)).toBeLessThanOrEqual(FRAME_IN.x + 1e-3);
      expect(Math.abs(v.y)).toBeLessThanOrEqual(FRAME_IN.y + 1e-3);
    }
    // knapp: etwas näher läge ein Punkt draußen (nur so weit zurück wie nötig)
    const nearer = ndc3d([3.5, 4.5, 1], { ...f3, out: f3.out * 0.97 }, pts);
    expect(nearer.some((v) => Math.abs(v.x) > FRAME_IN.x || Math.abs(v.y) > FRAME_IN.y)).toBe(true);
  });

  it('w blendet weich: halb so viel Gewicht, halb so weit gerückt', () => {
    const pts = [[3, -21, 8] as P3, ...figurePts(3, 4, 1)];
    const full = fit3d([3.5, 4.5, 1], pts, W / H, 1, 1);
    const half = fit3d([3.5, 4.5, 1], pts, W / H, 1, 0.5);
    expect(half.out - 1).toBeCloseTo((full.out - 1) / 2, 6);
    expect(half.shift[1]).toBeCloseTo(full.shift[1] / 2, 6);
  });

  it('nie weiter als FRAME_MAX', () => {
    const pts = [[3, -400, 8] as P3, ...figurePts(3, 4, 1)];
    expect(fit3d([3.5, 4.5, 1], pts, W / H, 1).out).toBeCloseTo(FRAME_MAX, 6);
    expect(fit2d(3, 4, pts, W, H, ZOOM).zoom).toBeCloseTo(ZOOM / FRAME_MAX, 6);
  });
});
