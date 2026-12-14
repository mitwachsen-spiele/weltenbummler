// Feines Gleis auf einem Bogen (#175 D2/D3): Proben je Feld (`along`), Schienen und Schwellen (`railMarks`) und die
// Quader je Feld im Raster eines Achtels (`railTexels`), offen mit Verlängerung an den Enden und als geschlossene Runde,
// Schwellen über verbotenen Feldern kürzer (`clip`)
import { describe, expect, it } from 'vitest';
import { roundPath } from './curve';
import { TEXEL, along, railMarks, railTexels, texelOf, type RailGauge } from './rail-fine';

const WIDE: RailGauge = { gauge: 0.3125, sleeper: { half: 0.44, depth: 0.2, every: 0.5, first: 0.25 } };
const NARROW: RailGauge = { gauge: 0.1875, sleeper: { half: 0.34, depth: 0.16, every: 0.5, first: 0.25 } };

/** Eine gerade Linie von (0, 0) nach (n, 0): Felder und je Feld die Punkte der Mittellinie (je ein Achtel) */
function straight(n: number) {
  const cells = Array.from({ length: n + 1 }, (_, i): [number, number] => [i, 0]);
  const spots = cells.map(([x]) =>
    Array.from({ length: 8 }, (_, k): [number, number] => [x - 0.5 + (k + 0.5) / 8, 0]).filter(
      ([sx]) => sx >= 0 && sx <= n,
    ),
  );
  return { cells, spots };
}

describe('along: Proben des Bogens je Feld der Treppe', () => {
  it('Anfang und Ende genau, je Probe das Feld darunter, auch über eine Ecke hinweg', () => {
    const c = roundPath(
      [
        [0, 0],
        [4, 0],
        [4, 4],
      ],
      1,
    );
    const path: [number, number][] = [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
      [4, 1],
      [4, 2],
      [4, 3],
      [4, 4],
    ];
    const line = along(c, path, 0.125);
    expect(line[0]).toMatchObject({ x: 0, y: 0, s: 0, k: 0 });
    expect(line.at(-1)).toMatchObject({ x: 4, y: 4, k: path.length - 1 });
    line.slice(1).forEach((q, i) => expect(q.k).toBeGreaterThanOrEqual(line[i]!.k));
  });
});

describe('railMarks und railTexels', () => {
  it('auf einer Geraden: die Schienen in Zeile 1 und 6 (breit) oder 2 und 5 (schmal), zwei Schwellen je Feld', () => {
    const { cells, spots } = straight(6);
    for (const [g, cols] of [
      [WIDE, [1, 6]],
      [NARROW, [2, 5]],
    ] as const) {
      const fine = railTexels(cells, spots, () => 1, g);
      const mid = fine[3]!;
      const rails = mid.filter((f) => f[4] === 1);
      // Schienen als Streifen längs der Linie (eine Zeile tief, das Feld lang), Schwellen quer
      expect(new Set(rails.map((f) => f[1]))).toEqual(new Set(cols));
      expect(rails.every((f) => f[3] === 1 && f[2] === 8)).toBe(true);
      expect(mid.filter((f) => f[4] === 0).length).toBe(2);
    }
  });

  it('geschlossene Runde: kein Stück über die Enden hinaus, Schwellen gleichmäßig, nie zwei übereinander', () => {
    const pts: [number, number][] = [
      [0, 0],
      [6, 0],
      [6, 6],
      [0, 6],
      [0, 0],
    ];
    const c = roundPath(pts, 2);
    const cells: [number, number][] = [];
    const spots: [number, number][][] = [];
    for (let s = 0; s < c.length; s += 0.125) {
      const p = c.at(s);
      const cell: [number, number] = [Math.round(p.x), Math.round(p.y)];
      if (!cells.length || cells.at(-1)![0] !== cell[0] || cells.at(-1)![1] !== cell[1]) {
        cells.push(cell);
        spots.push([]);
      }
      spots.at(-1)!.push([p.x, p.y]);
    }
    spots.at(-1)!.push([0, 0]);
    const loop = railTexels(cells, spots, () => 1, NARROW, true);
    const open = railTexels(cells, spots, () => 1, NARROW);
    const sleepers = (f: typeof loop) => f.flat().filter((b) => b[4] === 0).length;
    // offen ragt es an beiden Enden ein halbes Feld weiter (dort steht sonst ein Prellbock), die Runde nicht
    expect(sleepers(loop)).toBeLessThanOrEqual(sleepers(open));
    // jedes Feld zeichnet etwas (das erste ist auch das letzte: dort zeichnet es einmal)
    expect(loop.filter((f) => f.length).length).toBeGreaterThanOrEqual(cells.length - 1);
  });

  it('clip: Schwellen über einem verbotenen Feld neben der Linie enden kürzer, Schienen bleiben', () => {
    const c = roundPath(
      [
        [0, 0],
        [6, 6],
      ],
      1,
    );
    const cells: [number, number][] = [];
    const spots: [number, number][][] = [];
    for (let s = 0; s <= c.length; s += 0.125) {
      const p = c.at(s);
      const cell: [number, number] = [Math.round(p.x), Math.round(p.y)];
      if (!cells.length || cells.at(-1)![0] !== cell[0] || cells.at(-1)![1] !== cell[1]) {
        cells.push(cell);
        spots.push([]);
      }
      spots.at(-1)!.push([p.x, p.y]);
    }
    const all = railTexels(cells, spots, () => 1, WIDE);
    const clipped = railTexels(
      cells,
      spots,
      () => 1,
      WIDE,
      false,
      () => false,
    );
    const count = (f: typeof all, layer: 0 | 1) =>
      f
        .flat()
        .filter((b) => b[4] === layer)
        .reduce((n, b) => n + b[2] * b[3], 0);
    expect(count(clipped, 0)).toBeLessThan(count(all, 0));
    expect(count(clipped, 1)).toBe(count(all, 1));
  });

  it('Texel: Ursprung an der linken oberen Ecke von Feld 0, 0; Marken der Schienen genau neben der Mittellinie', () => {
    expect(texelOf(-0.5, -0.5)).toEqual([0, 0]);
    expect(texelOf(0, 0)).toEqual([4, 4]);
    expect(texelOf(0.49, 0)).toEqual([7, 4]);
    const line = [
      { x: 0, y: 0, yaw: 0, s: 0, k: 0 },
      { x: 1, y: 0, yaw: 0, s: 1, k: 1 },
    ];
    const marks = railMarks(line, NARROW, 0, TEXEL);
    const rails = marks.filter((m) => m.layer === 1);
    expect(new Set(rails.map((m) => m.y))).toEqual(new Set([-0.1875, 0.1875]));
    expect(railMarks(line.slice(0, 1), NARROW)).toEqual([]);
  });
});
