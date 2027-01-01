// Ein Streifen je Feld an dessen Kanten geschnitten (#352 F4, Rückschau): ein Stück je Feld, lückenlos, nur im Feld.
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“, Glatte Rutschen)
import { describe, expect, it } from 'vitest';
import { cellStrips, PAIR, stripArea } from './cell-strip';

/** Ein gerader Bogen von (x0, y0) mit Kurs `yaw`, `length` Felder lang */
const line = (x0: number, y0: number, yaw: number, length: number) => ({
  length,
  at: (s: number) => ({ x: x0 + Math.cos(yaw) * s, y: y0 + Math.sin(yaw) * s, yaw }),
});

/** Ein Viertelkreis um (cx, cy) mit Halbmesser `r` */
const arc = (cx: number, cy: number, r: number) => ({
  length: (Math.PI / 2) * r,
  at: (s: number) => {
    const a = s / r;
    return { x: cx + Math.sin(a) * r, y: cy - Math.cos(a) * r, yaw: a };
  },
});

const inCell = (strip: { cell: readonly [number, number]; pairs: readonly number[] }) => {
  const [cx, cy] = strip.cell;
  for (let k = 0; k < strip.pairs.length; k += PAIR)
    for (const j of [0, 2]) {
      const [x, y] = [strip.pairs[k + j]!, strip.pairs[k + j + 1]!];
      if (x < cx - 0.5 - 1e-9 || x > cx + 0.5 + 1e-9 || y < cy - 0.5 - 1e-9 || y > cy + 0.5 + 1e-9) return false;
    }
  return true;
};

describe('cellStrips', () => {
  it('gerade längs einer Reihe: je Feld genau ein Stück, zusammen die ganze Fläche', () => {
    const strips = cellStrips(line(0, 0, 0, 4), -0.4, 0.4, 1 / 8);
    expect(strips.map((s) => s.cell)).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ]);
    expect(strips.every(inCell)).toBe(true);
    const area = strips.reduce((a, s) => a + stripArea(s.pairs), 0);
    expect(area).toBeCloseTo(4 * 0.8, 9);
  });

  it.each([0.3, 0.7, Math.PI / 4, 1.2])(
    'schräg (Kurs %f): je Feld höchstens ein Stück, lückenlos, nur im Feld',
    (yaw) => {
      const strips = cellStrips(line(0.1, -0.2, yaw, 5), -0.38, 0.38, 1 / 8);
      const per = new Map<string, number>();
      for (const s of strips) per.set(s.cell.join(), (per.get(s.cell.join()) ?? 0) + 1);
      expect(Math.max(...per.values())).toBe(1);
      expect(strips.every(inCell)).toBe(true);
      const area = strips.reduce((a, s) => a + stripArea(s.pairs), 0);
      expect(area).toBeCloseTo(5 * 0.76, 6);
    },
  );

  it('im Bogen: lückenlos (Fläche wie der Streifen), jedes Stück im Feld, Stellen steigen', () => {
    const c = arc(0, 3, 3);
    const strips = cellStrips(c, -0.35, 0.35, 1 / 8);
    expect(strips.every(inCell)).toBe(true);
    const area = strips.reduce((a, s) => a + stripArea(s.pairs), 0);
    // der Streifen im Kreis: Fläche = Länge der Mitte × Breite; abgetastet alle 1/8 Feld, gerade dazwischen
    expect(area).toBeCloseTo(c.length * 0.7, 2);
    for (const s of strips)
      for (let k = PAIR; k < s.pairs.length; k += PAIR) expect(s.pairs[k + 4]!).toBeGreaterThanOrEqual(s.pairs[k - 1]!);
    expect(strips.length).toBeLessThan(20);
  });

  it('streift ein Feld nur an der Ecke: kein Stück ohne Fläche', () => {
    // die Kante des Streifens läuft genau durch die Ecke (0,5, 0,5)
    const strips = cellStrips(line(0, 0.1, 0, 0.4), -0.4, 0.4, 1 / 8);
    expect(strips.every((s) => stripArea(s.pairs) > 1e-9)).toBe(true);
    expect(strips.every((s) => s.pairs.length >= 2 * PAIR)).toBe(true);
  });
});
