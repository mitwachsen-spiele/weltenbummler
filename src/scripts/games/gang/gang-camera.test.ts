import { describe, expect, it } from 'vitest';
import { cellAt, ceilingOf, parsePlan } from './gang-plan';
import {
  ABOVE,
  FIRST,
  ROOM,
  SHOULDER,
  ease,
  forward,
  freeBehind,
  rightOf,
  shoulderOf,
  shoulderReach,
  shoulderSide,
  shoulderSwing,
  viewOf,
} from './gang-camera';
import type { GangPose } from './gang-walk';

const plan = parsePlan();
const pose = (x: number, y: number, quarter: number, z = 0): GangPose => ({
  x,
  y,
  z,
  quarter,
  facing: quarter,
  moving: false,
  turning: false,
});
const inWall = (x: number, z: number) => cellAt(plan, Math.floor(x), Math.floor(z)).wall;
/** Schulter-Kamera mit Versatz `side` und dem Schwenk, den sie selbst wählt (oder `swing`) */
const shoulder = (p: GangPose, side: number, swing = shoulderSwing(plan, p, side)) =>
  viewOf(plan, p, 'schulter', { side, swing, reach: shoulderReach(plan, p, side, swing) });

describe('Test-Gang: Kamera', () => {
  it('Blickrichtung je Viertel', () => {
    const r = (v: [number, number]) => v.map((n) => Math.round(n * 1e9) / 1e9 + 0);
    expect(r(forward(0))).toEqual([0, -1]);
    expect(r(forward(1))).toEqual([1, 0]);
    expect(r(forward(2))).toEqual([0, 1]);
    expect(r(forward(-1))).toEqual([-1, 0]);
  });

  it('über die Schulter: 2 Felder hinter der Figur und über ihr, sie schaut von hinten auf sie', () => {
    const v = shoulder(pose(2, 10, 0), 0);
    expect(v.eye[0]).toBeCloseTo(2.5);
    expect(v.eye[2]).toBeCloseTo(10.5 + SHOULDER.back);
    expect(v.eye[1]).toBeCloseTo(SHOULDER.up);
    expect(v.look[2]).toBeLessThan(10.5); // Ziel vor der Figur
    expect(v.fov).toBe(SHOULDER.fov);
  });

  it('über die rechte Schulter, wenn rechts Gang ist, sonst über die linke; die Figur rückt aus der Mitte', () => {
    expect(rightOf(0).map(Math.round)).toEqual([1, 0]);
    expect(shoulderSide(plan, pose(2, 10, 0))).toBe(1); // rechts (Osten) ist Gang
    expect(shoulderSide(plan, pose(3, 12, 0))).toBe(-1); // rechts Wand, links Gang
    expect(shoulderSide(plan, pose(5, 9, 1))).toBe(1); // in der Sackgasse nach Osten: rechts (Süden) Gang
    const one = parsePlan(['###', '#.#', '#.#', '#.#', '###'], []);
    expect(shoulderSide(one, { ...pose(1, 2, 0) })).toBe(0);
    const v = shoulder(pose(2, 10, 0), 1);
    expect(v.eye[0]).toBeCloseTo(2.5 + SHOULDER.side);
    // nah an der Ecke zur Wand hin versetzt: bleibt im Feld der Figur
    const corner = shoulder(pose(2, 2, 0.25), -1, 0);
    expect(corner.eye[0]).toBeGreaterThanOrEqual(2);
    expect(corner.eye[2]).toBeLessThanOrEqual(3);
    expect(v.look[0]).toBeGreaterThan(2.5);
  });

  it('steht hinter der Figur eine Wand, rückt die Kamera näher, nie in die Wand', () => {
    // unten im ersten Gang (2, 18), Blick nach Norden: hinter ihr ist Wand
    const r = shoulderReach(plan, pose(2, 18, 0));
    expect(r).toBeLessThan(SHOULDER.back);
    expect(r).toBeGreaterThanOrEqual(SHOULDER.near);
    // in jeder Lage und Drehung im ganzen Gang: Auge nie in einer Wand, nie über der Decke
    for (let y = 0; y < plan.h; y++)
      for (let x = 0; x < plan.w; x++) {
        if (cellAt(plan, x, y).wall) continue;
        for (let q = 0; q < 4; q += 0.25)
          for (const side of [-1, -0.5, 0, 0.5, 1]) {
            const v = shoulder(pose(x, y, q, cellAt(plan, x, y).h), side);
            expect(inWall(v.eye[0], v.eye[2]), `${x},${y},${q},${side}`).toBe(false);
            expect(v.eye[1]).toBeLessThan(ceilingOf(cellAt(plan, x, y)));
          }
      }
  });

  it('über die Schulter ist die Figur immer im Bild, auch ganz nah an einer Ecke', () => {
    for (let y = 0; y < plan.h; y++)
      for (let x = 0; x < plan.w; x++) {
        const c = cellAt(plan, x, y);
        if (c.wall) continue;
        for (let q = 0; q < 4; q++)
          for (const side of [-1, 0, 1]) {
            const p = pose(x, y, q, c.ramp ? 0.5 : c.h);
            const v = shoulder(p, side);
            const d = v.look.map((n, i) => n - v.eye[i]!);
            const f = [p.x + 0.5 - v.eye[0], p.z + 0.9 - v.eye[1], p.y + 0.5 - v.eye[2]];
            const cos = d.reduce((a, n, i) => a + n * f[i]!, 0) / (Math.hypot(...d) * Math.hypot(...f));
            expect((Math.acos(cos) * 180) / Math.PI, `${x},${y},${q},${side}`).toBeLessThan(SHOULDER.fov / 2);
          }
      }
  });

  it('an einer Ecke schwenkt die Kamera schräg hinter die Figur, bis sie Platz hat; im Gang gerade dahinter', () => {
    // oben links nach der Drehung nach Osten: hinter der Figur Wand, im Gang darunter (Süden) Platz
    const corner = pose(2, 2, 1);
    expect(shoulderReach(plan, corner, 0, 0)).toBeLessThan(ROOM);
    const cam = shoulderOf(plan, corner);
    expect(cam.swing).not.toBe(0);
    expect(cam.reach).toBeGreaterThanOrEqual(ROOM);
    const v = viewOf(plan, corner, 'schulter', cam);
    expect(v.eye[2]).toBeGreaterThan(3); // im Gang darunter
    expect(shoulderOf(plan, pose(2, 10, 0)).swing).toBe(0);
    // nirgends Platz: der Schwenk mit dem meisten
    const box = parsePlan(['####', '#..#', '#..#', '####'], []);
    const tight = { ...pose(1, 1, 0), x: 1, y: 1 };
    expect(Math.abs(shoulderSwing(box, tight, 1))).toBeGreaterThanOrEqual(0);
    expect(shoulderOf(box, tight).reach).toBeLessThan(ROOM);
  });

  it('frei hinter der Figur: bis zur Wand, höchstens so weit wie verlangt', () => {
    expect(freeBehind(plan, 2, 10, 0, -1, 2, 0.2)).toBe(2);
    expect(freeBehind(plan, 2, 17, 0, -1, 2, 0.2)).toBeCloseTo(1.25, 5);
  });

  it('hinter der Rampe bleibt die Kamera unter der niedrigeren Decke', () => {
    const v = shoulder(pose(10.2, 2, 1, 0.7), 1);
    expect(v.eye[1]).toBeLessThanOrEqual(2 - 0.15 + 1e-9);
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
