// Kamera des Test-Gangs (#234 P0) – seit P6 die neutrale Kamera (mitwachsen-inside-camera.ts) auf dem Gitter des Gangs:
// genau hinter der Figur in Blickrichtung, an Ecken steiler von oben (der Test-Gang macht keine Wand durchsichtig), mit
// Decke darunter und dafür näher heran. Wie in P0: Auge nie in einer Wand, die Figur immer im Bild.
import { describe, expect, it } from 'vitest';
import { cellAt, ceilingOf, parsePlan } from './gang-plan';
import { ABOVE, FIRST, SHOULDER, blockers, ease, forward, gangGrid, shoulderOf, viewOf } from './gang-camera';
import type { GangPose } from './gang-walk';

const plan = parsePlan();
const grid = gangGrid(plan);
const pose = (x: number, y: number, quarter: number, z = 0): GangPose => ({
  x,
  y,
  z,
  quarter,
  facing: quarter,
  moving: false,
  turning: false,
});
/** Alle Boden-Felder in allen vier Richtungen (`step`: auch die Zwischenwinkel einer Drehung) */
const everywhere = (step = 1) => {
  const out: GangPose[] = [];
  for (let y = 0; y < plan.h; y++)
    for (let x = 0; x < plan.w; x++) {
      const c = cellAt(plan, x, y);
      if (!c.wall) for (let q = 0; q < 4; q += step) out.push(pose(x, y, q, c.ramp ? 0.5 : c.h));
    }
  return out;
};
/** Winkel zwischen Blick und der Linie vom Auge zu einem Punkt `up` über dem Boden der Figur (Grad) */
function offAxis(v: { eye: readonly number[]; look: readonly number[] }, p: GangPose, up: number) {
  const d = v.look.map((n, i) => n - v.eye[i]!);
  const f = [p.x + 0.5 - v.eye[0]!, p.z + up - v.eye[1]!, p.y + 0.5 - v.eye[2]!];
  const cos = d.reduce((a, n, i) => a + n * f[i]!, 0) / (Math.hypot(...d) * Math.hypot(...f));
  return (Math.acos(cos) * 180) / Math.PI;
}
/** Steckt das Auge in einer Wand (unter ihrer Oberkante)? */
const inWall = (v: { eye: readonly number[] }) => {
  const c = grid(Math.floor(v.eye[0]!), Math.floor(v.eye[2]!));
  return c.wall && v.eye[1]! < c.h;
};

describe('Test-Gang: Kamera', () => {
  it('Blickrichtung je Viertel', () => {
    const r = (v: [number, number]) => v.map((n) => Math.round(n * 1e9) / 1e9 + 0);
    expect(r(forward(0))).toEqual([0, -1]);
    expect(r(forward(1))).toEqual([1, 0]);
    expect(r(forward(2))).toEqual([0, 1]);
    expect(r(forward(-1))).toEqual([-1, 0]);
  });

  it('über die Schulter im langen Gang: gerade hinter der Figur und über ihr, sie schaut von hinten auf sie', () => {
    const v = viewOf(plan, pose(2, 10, 0));
    expect(v.eye[0]).toBeCloseTo(2.5);
    expect(v.eye[2]).toBeCloseTo(10.5 + SHOULDER.back);
    expect(v.eye[1]).toBeCloseTo(SHOULDER.up);
    expect(v.look[0]).toBeCloseTo(2.5);
    expect(v.look[2]).toBeLessThan(10.5); // Ziel vor der Figur
    expect(v.fov).toBe(SHOULDER.fov);
  });

  it('überall und in jeder Richtung: Blick in Blickrichtung, nie seitlich, die Figur frei zu sehen', () => {
    const bad: string[] = [];
    for (const p of everywhere()) {
      const v = viewOf(plan, p);
      const [fx, fz] = forward(p.quarter);
      const [dx, dz] = [v.look[0] - v.eye[0], v.look[2] - v.eye[2]];
      const side = Math.abs(dx * fz - dz * fx);
      const mid: [number, number, number] = [p.x + 0.5, p.z + SHOULDER.body, p.y + 0.5];
      if (side > 1e-9 || dx * fx + dz * fz <= 0 || blockers(grid, v.eye, mid).length)
        bad.push(`${p.x},${p.y},${p.quarter}`);
    }
    expect(bad).toEqual([]);
  });

  it('in jeder Lage und jedem Zwischenwinkel einer Drehung: Auge nie in einer Wand, die Figur immer im Bild', () => {
    const bad: string[] = [];
    for (const p of everywhere(0.25))
      for (const ceiling of [false, true]) {
        const v = viewOf(plan, p, 'schulter', shoulderOf(plan, p, ceiling));
        const at = `${p.x},${p.y},${p.quarter}${ceiling ? ' Decke' : ''}`;
        if (inWall(v)) bad.push(`${at}: in der Wand`);
        if (offAxis(v, p, SHOULDER.head / 2) >= SHOULDER.fov / 2) bad.push(`${at}: nicht im Bild`);
      }
    expect(bad).toEqual([]);
  });

  it('an der Ecke steht die Kamera hinter der Figur und steiler über ihr, statt seitlich auszuweichen', () => {
    // unten im ersten Gang (2, 18), Blick nach Norden: hinter der Figur ist gleich Wand
    const corner = shoulderOf(plan, pose(2, 18, 0));
    expect(corner.up).toBeGreaterThan(SHOULDER.up);
    const v = viewOf(plan, pose(2, 18, 0), 'schulter', corner);
    expect(v.eye[0]).toBeCloseTo(2.5);
    expect(v.eye[2]).toBeGreaterThan(18.5);
    // oben links nach der Drehung nach Osten: hinter der Figur Wand, die Kamera bleibt auf der Linie nach Westen
    const east = viewOf(plan, pose(2, 2, 1));
    expect(east.eye[2]).toBeCloseTo(2.5);
    expect(east.eye[0]).toBeLessThan(2.5);
  });

  it('mit Decke: unter ihr, dafür näher heran; der Kopf der Figur bleibt frei zu sehen', () => {
    const hidden: string[] = [];
    for (const p of everywhere()) {
      const cam = shoulderOf(plan, p, true);
      const roof = ceilingOf(cellAt(plan, Math.round(p.x), Math.round(p.y)));
      expect(p.z + cam.up, `${p.x},${p.y},${p.quarter}`).toBeLessThanOrEqual(roof - 0.15 + 1e-9);
      expect(cam.back).toBeGreaterThanOrEqual(0.3 - 1e-9); // unter der Decke bis in das Feld der Figur, nie in die Wand
      const v = viewOf(plan, p, 'schulter', cam);
      if (blockers(grid, v.eye, [p.x + 0.5, p.z + SHOULDER.head, p.y + 0.5]).length)
        hidden.push(`${p.x},${p.y},${p.quarter}`);
    }
    expect(hidden).toEqual([]);
    // ohne Decke höher, mit Decke näher
    expect(shoulderOf(plan, pose(2, 18, 0), true).back).toBeLessThan(shoulderOf(plan, pose(2, 18, 0)).back + 1e-9);
  });

  it('Ich-Sicht: Augenhöhe eines kleinen Kindes, leicht hinter der Feldmitte, weiter Blick, leicht nach unten', () => {
    const v = viewOf(plan, pose(2, 10, 1), 'ich');
    expect(v.eye).toEqual([2.5 - FIRST.back, FIRST.eye, 10.5]);
    expect(v.look[0]).toBeGreaterThan(v.eye[0]);
    expect(v.look[1]).toBeLessThan(v.eye[1]);
    expect(v.fov).toBe(70);
  });

  it('von oben: schräg von oben, dreht nicht mit', () => {
    const a = viewOf(plan, pose(2, 10, 0), 'oben');
    const b = viewOf(plan, pose(2, 10, 3), 'oben');
    expect(a).toEqual(b);
    expect(a.eye[1]).toBe(ABOVE.up);
    expect(a.eye[2]).toBeGreaterThan(a.look[2]);
  });

  it('Glätten: nähert sich, springt nie darüber hinaus', () => {
    expect(ease(0, 1, 0, 0.2)).toBe(0);
    expect(ease(0, 1, 0.2, 0.2)).toBeCloseTo(1 - Math.exp(-1));
    expect(ease(0, 1, 10, 0.2)).toBeLessThanOrEqual(1);
    expect(ease(0, 1, -1, 0.2)).toBe(0);
  });
});
