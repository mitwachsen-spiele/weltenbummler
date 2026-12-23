import { describe, expect, it } from 'vitest';
import type { Part } from '../../../lib/games/front';
import { cellAt, parsePlan } from './gang-plan';
import {
  CEIL_TOP,
  GANG_COLORS,
  GANG_SKINS,
  WALL_H,
  bandParts,
  ceilingParts,
  floorParts,
  lanternParts,
  poolOf,
  wallParts,
} from './gang-look';

const plan = parsePlan();
const top = (p: Part) => p[2] + p[5];

describe('Test-Gang: Aussehen', () => {
  it('Wände 2 Blöcke über dem höchsten Boden daneben, nur neben dem Gang; fein mit Muster, einfach ohne', () => {
    const fine = wallParts(plan, true);
    const plain = wallParts(plan, false);
    expect(fine).toHaveLength(plain.length);
    expect(fine.every((p) => p[9]?.skin === GANG_SKINS.wall)).toBe(true);
    expect(plain.every((p) => p[9] === undefined)).toBe(true);
    const at = (x: number, y: number) => fine.find((p) => p[0] === x && p[1] === y);
    expect(top(at(1, 18)!)).toBeCloseTo(WALL_H); // neben dem ersten Gang (Boden 0)
    expect(top(at(13, 7)!)).toBeCloseTo(1 + WALL_H); // neben dem erhöhten Gang
    expect(at(10, 7)).toBeUndefined(); // tief in der Wand: nicht zu sehen, nicht gebaut
    expect(fine.every((p) => cellAt(plan, p[0], p[1]).wall)).toBe(true);
  });

  it('Boden je Feld bis zu seiner Höhe, die Rampe als geneigtes Band', () => {
    const fine = floorParts(plan, true);
    const ramps = fine.filter((p) => p[10]);
    expect(ramps).toHaveLength(2);
    const band = ramps[0]![10]!;
    // vier Ecken: tiefer Rand (Höhe 0) im Westen, hoher Rand (1) im Osten
    const pts = band.pts;
    expect(pts.length).toBe(12);
    expect([pts[2], pts[5], pts[8], pts[11]]).toEqual([0, 0, 1, 1]);
    expect([pts[0], pts[3], pts[6], pts[9]]).toEqual([0, 0, 1, 1]);
    const raised = fine.find((p) => p[0] === 12 && p[1] === 2)!;
    expect(top(raised)).toBeCloseTo(1);
    expect(fine.every((p) => p[9]?.skin === GANG_SKINS.floor)).toBe(true);
    expect(floorParts(plan, false).every((p) => p[9] === undefined)).toBe(true);
  });

  it('Rampe nach Norden: Ecken entlang y', () => {
    const p = parsePlan(['###', '#^#', '#r#', '#.#', '###'], []);
    const band = floorParts(p, false).find((q) => q[10])![10]!;
    expect([band.pts[1], band.pts[4], band.pts[7], band.pts[10]]).toEqual([1, 1, 0, 0]);
  });

  it('Decke über jedem Boden-Feld, 2 Blöcke über dem Boden bis zur Oberkante', () => {
    const c = ceilingParts(plan, true);
    const floors = floorParts(plan, true).filter((p) => !p[10]);
    expect(c).toHaveLength(floors.length);
    const start = c.find((p) => p[0] === 2 && p[1] === 18)!;
    expect(start[2]).toBe(2);
    expect(top(start)).toBeCloseTo(CEIL_TOP);
    expect(c.find((p) => p[0] === 10 && p[1] === 2)![2]).toBe(3);
    expect(ceilingParts(plan, false).every((p) => p[9] === undefined)).toBe(true);
  });

  it('gemaltes Band an jeder Wandseite zum Gang, ohne Rot', () => {
    const band = bandParts(plan);
    expect(band.length).toBeGreaterThan(100);
    const red = (c: string) => {
      const n = parseInt(c.slice(1), 16);
      const [r, g] = [n >> 16, (n >> 8) & 255];
      return r > 180 && g < 90;
    };
    expect(band.some((p) => red(p[6]))).toBe(false);
    expect(Object.values(GANG_COLORS).some(red)).toBe(false);
    // jede Seite liegt flach an einer Wand: an der Kante ihres Feldes
    for (const p of band) expect(p[3] < 0.1 || p[4] < 0.1).toBe(true);
  });

  it('Laternen: Halter und Leuchtkörper an der Wand, Lichtfleck davor auf dem Boden', () => {
    for (const l of plan.lanterns) {
      const { bracket, lamp } = lanternParts(plan, l);
      expect(bracket).toHaveLength(2);
      expect(lamp).toHaveLength(1);
      expect(lamp[0]![6]).toBe(GANG_COLORS.lamp);
      const pool = poolOf(plan, l);
      expect(Math.abs(pool.x - (l.x + 0.5))).toBeLessThanOrEqual(0.25);
      expect(Math.abs(pool.y - (l.y + 0.5))).toBeLessThanOrEqual(0.25);
      expect(pool.z).toBeCloseTo(cellAt(plan, l.x, l.y).h + 0.015);
    }
    // jede Richtung einmal: Leuchtkörper liegt im Feld vor der Wand
    for (const to of ['n', 's', 'e', 'w'] as const) {
      const p = parsePlan(['#####', '#...#', '#...#', '#...#', '#####'], [{ x: 2, y: 2, to }]);
      const lamp = lanternParts(p, p.lanterns[0]!).lamp[0]!;
      expect(lamp[0]).toBeGreaterThanOrEqual(2);
      expect(lamp[0] + lamp[3]).toBeLessThanOrEqual(3);
      expect(lamp[1]).toBeGreaterThanOrEqual(2);
      expect(lamp[1] + lamp[4]).toBeLessThanOrEqual(3);
    }
    const onRamp = parsePlan(['#####', '#.r^#', '#####'], [{ x: 2, y: 1, to: 'n' }]);
    expect(lanternParts(onRamp, onRamp.lanterns[0]!).lamp[0]![2]).toBeCloseTo(0.5 + 1.25 - 0.1);
    expect(poolOf(onRamp, onRamp.lanterns[0]!).z).toBeCloseTo(0.515);
  });
});
