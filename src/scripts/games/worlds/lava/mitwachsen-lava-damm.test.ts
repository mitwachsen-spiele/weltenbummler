// Boden des Lava-Damms (#125 Aufgabe 2, Bett-Tor A), rein: gerade hinter dem Gang ein gerades Stück so breit wie der Gang;
// neben dem Gang wie der Steg mit Ecke, aber um die Ecken in Bögen, höchstens `BEND` Felder neben dessen Rechteck,
// zusammenhängend vom Ende des Gangs bis vor die Mündung. Die gebaute Welt prüft mitwachsen-lava.test.ts.
import { describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { stegOf } from '../../mitwachsen-behind';
import { BEND, DAM_TURN, GLUT, RIM, STEAM, damOf } from './mitwachsen-lava-damm';

const key = ([u, t]: Point) => `${u},${t}`;
const GANG = { end: 10, half: 2 };
const FOUR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Felder, die man vom Ende des Gangs aus über den Damm erreicht */
function walk(cells: readonly Point[], from: Point): Set<string> {
  const on = new Set(cells.map(key));
  const seen = new Set([key(from)]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const [u, t] = queue[i]!;
    for (const [du, dt] of FOUR) {
      const k = key([u + du, t + dt]);
      if (on.has(k) && !seen.has(k)) {
        seen.add(k);
        queue.push([u + du, t + dt]);
      }
    }
  }
  return seen;
}

describe('Lava-Damm (#125 Aufgabe 2)', () => {
  it('gerade hinter dem Gang: ein Rechteck so breit wie der Gang, vom Ende des Gangs bis vor die Mündung', () => {
    const cells = damOf(GANG, { side: 0, turn: 0 }, 16);
    expect(cells).toHaveLength(5 * 6);
    expect(cells.map(key).sort()).toEqual(stegOf(GANG, { centre: 0, side: 0, turn: 0 }, 16).map(key).sort());
  });

  it.each([12, -12, 30, -5])(
    'neben dem Gang (quer %i): in Bögen statt Ecken, nah am Steg, zusammenhängend bis vor die Mündung',
    (side) => {
      const turn = 20;
      const last = 30;
      const cells = damOf(GANG, { side, turn }, last);
      const steg = stegOf(GANG, { centre: 0, side, turn }, last);
      const near = (p: Point) => steg.some((q) => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) <= BEND);
      expect(cells.every(near)).toBe(true);
      expect(cells.every(([, t]) => t > GANG.end && t <= last)).toBe(true);
      const reach = walk(cells, [0, GANG.end + 1]);
      for (let u = side - 2; u <= side + 2; u++) expect(reach.has(key([u, last])), `${u}`).toBe(true);
      // keine Ecke: Die äußeren Ecken des Stegs (am Gang und vor der Mündung) gehören nicht mehr zum Damm
      const s = Math.sign(side);
      const r = Math.min(DAM_TURN, Math.abs(side) / 2);
      if (r >= 2) {
        expect(cells.map(key)).not.toContain(key([-s * GANG.half, turn + GANG.half]));
        expect(cells.map(key)).not.toContain(key([side + s * GANG.half, turn - GANG.half]));
      }
      expect(new Set(cells.map(key)).size).toBe(cells.length);
    },
  );

  it('neben dem Damm zwei Felder Lava der Lava-Welt, dahinter fester Dampf am Rand', () => {
    expect(RIM).toBe(3);
    expect(GLUT).toMatchObject({ ground: 'lava', h: 0, region: 'lava', solid: false });
    expect(STEAM).toMatchObject({ deco: 'dampfbank', solid: true, region: 'border', biome: 'lava' });
  });
});
