// Das Pilztor in 2D (#298 PZ11 Review): Torplatte als blauer Pilzhut wie in 3D, Ranken auf dem Torbogen, die sich beim
// Öffnen von der Mitte her zu den Pfosten hin aufrollen
import { describe, expect, it } from 'vitest';
import { PILZHUT_PLATE } from '../../mitwachsen-plate';
import { plate } from '../../mitwachsen-gate-pilze';
import { ARCH_TOP, HUETCHEN, RANKEN, rankenBoxes } from './mitwachsen-pilztor-2d';
import { viewWith } from './view-2d';

/** Ein Tor im Westen (Tür entlang y) und eins im Norden (Tür entlang x), Mitte bei (10, 20) */
const WEST = { mid: [10, 20] as const, out: [-1, 0] as const };
const NORTH = { mid: [10, 20] as const, out: [0, -1] as const };
const US = [-2, -1, 0, 1, 2];
const cellOf = (g: typeof WEST | typeof NORTH, u: number) =>
  g.out[1] !== 0 ? ([g.mid[0] + u, g.mid[1]] as const) : ([g.mid[0], g.mid[1] + u] as const);
const at = (g: typeof WEST | typeof NORTH, u: number, open: number) => {
  const [x, y] = cellOf(g, u);
  return rankenBoxes(g, x, y, 1, open);
};

describe('Pilztor in 2D', () => {
  it('die Torplatte ist in 2D derselbe blaue Pilzhut wie in 3D', () => {
    expect(viewWith(null).plate).toBe(PILZHUT_PLATE);
    expect(plate).toBe(PILZHUT_PLATE);
  });

  it('das Paket legt die Ranken auf die Tür (Haken `gate`)', () => {
    expect(viewWith(null).gate?.(WEST, 10, 18, 1, 0.4)).toEqual(rankenBoxes(WEST, 10, 18, 1, 0.4));
  });

  it.each([WEST, NORTH])(
    'zu: Ranken auf jedem Feld der Tür, auf dem Torbogen, mit leuchtender Spitze nur dort, wo sie enden',
    (g) => {
      for (const u of US) {
        const boxes = at(g, u, 0);
        expect(boxes.length, `u ${u}`).toBeGreaterThan(0);
        for (const [x, y, z, w, d] of boxes) {
          const [cx, cy] = cellOf(g, u);
          expect(x).toBeGreaterThanOrEqual(cx - 1e-9);
          expect(y).toBeGreaterThanOrEqual(cy - 1e-9);
          expect(x + w).toBeLessThanOrEqual(cx + 1 + 1e-9);
          expect(y + d).toBeLessThanOrEqual(cy + 1 + 1e-9);
          expect(z).toBeGreaterThanOrEqual(1 + ARCH_TOP);
        }
      }
      // zu reichen die Ranken über die Mitte hinaus: keine Spitze im Bild (sie stecken im Gewirr)
      expect(US.flatMap((u) => at(g, u, 0)).filter((b) => b[8] === 'glow')).toEqual([]);
    },
  );

  it.each([WEST, NORTH])(
    'beim Öffnen rollen sie sich von der Mitte her zu den Pfosten auf, offen ist der Bogen frei',
    (g) => {
      const covered = (open: number) => US.filter((u) => at(g, u, open).length > 0);
      expect(covered(0)).toEqual(US);
      expect(covered(0.4)).toEqual([-2, -1, 1, 2]);
      expect(covered(0.75)).toEqual([-2, 2]);
      expect(covered(1)).toEqual([]);
      // je weiter offen, desto weniger Ranke
      const amount = (open: number) =>
        US.flatMap((u) => at(g, u, open)).reduce((n, [, , , w, d]) => n + Math.max(w, d), 0);
      expect(amount(0.2)).toBeLessThan(amount(0));
      expect(amount(0.6)).toBeLessThan(amount(0.2));
      // unterwegs leuchten die Spitzen, wo die Ranken gerade enden: je Pfosten zwei
      expect(US.flatMap((u) => at(g, u, 0.4)).filter((b) => b[8] === 'glow')).toHaveLength(4);
    },
  );

  it('Farben wie die Ranken in 3D: rosa, weiß, türkis, lila Hütchen; kein Gold, kein Rot', () => {
    const colors: string[] = [...RANKEN.flatMap((r) => [r.side, r.top, r.tip]), ...HUETCHEN.hat, HUETCHEN.stem];
    for (const c of colors) {
      const [r, gr, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(r! - Math.max(gr!, b!), c).toBeLessThan(90);
    }
    const used = new Set(US.flatMap((u) => at(WEST, u, 0)).flatMap((b) => [b[6], b[7]]));
    for (const c of used) expect(colors).toContain(c);
  });
});
