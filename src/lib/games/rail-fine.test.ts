// Feines Gleis auf einem Bogen (#175 D2/D3): Proben je Feld (`along`), Schienen und Schwellen (`railMarks`, für die
// Regeln) und seit #188 F2 die glatten Stücke je Feld (`railSheets`: Schienen als Bänder, Schwellen als gedrehte
// Rechtecke, ohne Raster), offen mit Verlängerung an den Enden und als geschlossene Runde, Schwellen über verbotenen
// Feldern kürzer (`clip`)
import { describe, expect, it } from 'vitest';
import { roundPath } from './curve';
import { RAIL_HALF, TEXEL, along, railMarks, railSheets, texelOf, type RailGauge } from './rail-fine';
import { pairCount, type Sheet } from './ribbon';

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

/** Fläche eines Stücks (Summe der Vierecke zwischen den Paaren, waagerecht) */
function areaOf(s: Sheet): number {
  let a = 0;
  for (let i = 0; i + 1 < pairCount(s.pts); i++) {
    const q = [i * 6, (i + 1) * 6, (i + 1) * 6 + 3, i * 6 + 3].map((k) => [s.pts[k]!, s.pts[k + 1]!] as const);
    let t = 0;
    for (let j = 0; j < 4; j++) t += q[j]![0] * q[(j + 1) % 4]![1] - q[(j + 1) % 4]![0] * q[j]![1];
    a += Math.abs(t) / 2;
  }
  return a;
}

/** Felder und Punkte der Mittellinie (je ein Achtel längs) unter dem Bogen `c` */
function laid(c: ReturnType<typeof roundPath>, upto = c.length) {
  const cells: [number, number][] = [];
  const spots: [number, number][][] = [];
  for (let s = 0; s <= upto + 1e-9; s += 0.125) {
    const p = c.at(Math.min(s, c.length));
    const cell: [number, number] = [Math.round(p.x), Math.round(p.y)];
    if (!cells.length || cells.at(-1)![0] !== cell[0] || cells.at(-1)![1] !== cell[1]) {
      cells.push(cell);
      spots.push([]);
    }
    spots.at(-1)!.push([p.x, p.y]);
  }
  return { cells, spots };
}

describe('railMarks und railSheets', () => {
  it('auf einer Geraden: zwei Schienen als Bänder genau neben der Mittellinie, zwei Schwellen je Feld', () => {
    const { cells, spots } = straight(6);
    for (const g of [WIDE, NARROW]) {
      const fine = railSheets(cells, spots, () => 1, g);
      const mid = fine[3]!;
      const rails = mid.filter((f) => f.kind === 1);
      // Schienen über das ganze Feld (zusammen genau ein Feld lang je Seite), quer genau bei 0,5 ± Spur ± halbe Breite
      const ys = new Set(rails.flatMap((f) => f.pts.filter((_, i) => i % 3 === 1).map((y) => +(y - 0.5).toFixed(6))));
      expect(ys).toEqual(
        new Set(
          [-g.gauge - RAIL_HALF, -g.gauge + RAIL_HALF, g.gauge - RAIL_HALF, g.gauge + RAIL_HALF].map(
            (v) => +v.toFixed(6),
          ),
        ),
      );
      expect(rails.reduce((a, f) => a + areaOf(f), 0)).toBeCloseTo(2 * 2 * RAIL_HALF, 6);
      const sleepers = mid.filter((f) => f.kind === 0);
      expect(sleepers).toHaveLength(2);
      for (const f of sleepers) expect(areaOf(f)).toBeCloseTo(g.sleeper.depth * 2 * g.sleeper.half, 6);
    }
  });

  it('im Bogen: Schienen glatt genau im Abstand der Spur, Schwellen quer zum Bogen, nicht im Raster eines Achtels', () => {
    const c = roundPath(
      [
        [0, 0],
        [8, 0],
        [8, 8],
      ],
      3,
    );
    const { cells, spots } = laid(c);
    const fine = railSheets(cells, spots, () => 1, WIDE);
    const probes = Array.from({ length: 2049 }, (_, i) => c.at((c.length * i) / 2048));
    let off = 0;
    let all = 0;
    fine.forEach((list, k) =>
      list
        .filter((f) => f.kind === 1)
        .forEach((f) => {
          for (let i = 0; i < f.pts.length; i += 3) {
            const [x, y] = [cells[k]![0] - 0.5 + f.pts[i]!, cells[k]![1] - 0.5 + f.pts[i + 1]!];
            const d = Math.min(...probes.map((p) => Math.hypot(p.x - x, p.y - y)));
            // die Verlängerung an den Enden liegt gerade weiter: dort nur innerhalb der Linie messen
            if (x < 0 || y > 8) continue;
            // in der Schiene (an einer Kante eines Felds geschnittene Ecken auch zwischen ihren Rändern)
            expect(d).toBeGreaterThan(WIDE.gauge - RAIL_HALF - 0.003);
            expect(d).toBeLessThan(WIDE.gauge + RAIL_HALF + 0.003);
            if (x < 5.2 || y > 2.8) continue; // im Bogen (auf den Geraden liegen die Ränder auch auf Achteln)
            all++;
            if (Math.abs(x * 8 - Math.round(x * 8)) > 1e-6 || Math.abs(y * 8 - Math.round(y * 8)) > 1e-6) off++;
          }
        }),
    );
    expect(off).toBeGreaterThan(all * 0.8);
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
    const loop = railSheets(cells, spots, () => 1, NARROW, true);
    const open = railSheets(cells, spots, () => 1, NARROW);
    // Schwellen: je Stück an seiner Mitte (über den Rand geteilte zählen einmal)
    const sleepers = (f: typeof loop) =>
      f
        .flat()
        .filter((b) => b.kind === 0)
        .reduce((a, b) => a + areaOf(b), 0);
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
    const { cells, spots } = laid(c);
    const all = railSheets(cells, spots, () => 1, WIDE);
    const clipped = railSheets(
      cells,
      spots,
      () => 1,
      WIDE,
      false,
      () => false,
    );
    const area = (f: typeof all, kind: 0 | 1) =>
      f
        .flat()
        .filter((b) => b.kind === kind)
        .reduce((n, b) => n + areaOf(b), 0);
    expect(area(clipped, 0)).toBeLessThan(area(all, 0));
    expect(area(clipped, 1)).toBeCloseTo(area(all, 1), 9);
  });

  it('über einem Nachbarn anderer Höhe: Schwelle dort auf seiner Höhe', () => {
    const { cells, spots } = straight(4);
    // die Felder unter der Linie (y 1) eine Stufe höher: die langen Schwellen ragen dorthin
    const long: RailGauge = { ...WIDE, sleeper: { ...WIDE.sleeper, half: 0.7 } };
    const fine = railSheets(cells, spots, (_x, y) => (y === 1 ? 2 : 1), long);
    const zs = new Set(fine[2]!.filter((f) => f.kind === 0).flatMap((f) => f.pts.filter((_, i) => i % 3 === 2)));
    expect(zs).toEqual(new Set([0, 1]));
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
