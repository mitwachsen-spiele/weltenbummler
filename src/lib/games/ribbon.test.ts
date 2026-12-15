// Glatte Feinteile (#188 F2, ribbon.ts): Proben, Streifen als Bänder je Feld (genau neben der Mittellinie, ohne Raster,
// an den Kanten der Felder geschnitten, über Nachbarn anderer Höhe auf deren Höhe, `clip`), gedrehte Rechtecke
// (Schwellen), Vereinfachen, Beschneiden und umschließender Quader
import { describe, expect, it } from 'vitest';
import { roundPath } from './curve';
import {
  FLAT,
  bounds,
  clampSheet,
  curveProbes,
  pairCount,
  pointProbes,
  rectSheets,
  simplify,
  stripSheets,
  type Sheet,
} from './ribbon';

type Cell = [number, number];

/** Ecken (x, y, z) aller Stücke in Feld-Koordinaten (Mitte eines Felds bei ganzen Zahlen) mit Streifen und Feld */
function corners(cells: readonly Cell[], sheets: readonly Sheet[][]) {
  return sheets.flatMap((list, k) =>
    list.flatMap((s) =>
      Array.from({ length: s.pts.length / 3 }, (_, i) => ({
        x: cells[k]![0] - 0.5 + s.pts[i * 3]!,
        y: cells[k]![1] - 0.5 + s.pts[i * 3 + 1]!,
        z: s.pts[i * 3 + 2]!,
        kind: s.kind,
        cell: k,
        // Ecke eines durchlaufenden Bands (nicht an einer Kante eines Felds geschnitten): Paare gleich breit
        on: isRun(s),
      })),
    ),
  );
}

/** Ein durchlaufendes Band (jedes Paar so breit wie der Streifen, 0,12), kein an einer Kante geschnittenes Stück */
const isRun = (s: Sheet) =>
  Array.from({ length: pairCount(s.pts) }, (_, i) =>
    Math.hypot(s.pts[i * 6 + 3]! - s.pts[i * 6]!, s.pts[i * 6 + 4]! - s.pts[i * 6 + 1]!),
  ).every((w) => Math.abs(w - 0.12) < 1e-6);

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

/** Felder unter einem Bogen in Reihe (je Probe das Feld darunter, ohne Wiederholung) */
function cellsUnder(c: ReturnType<typeof roundPath>): Cell[] {
  const out: Cell[] = [];
  for (const p of curveProbes(c, 1 / 32)) {
    const cell: Cell = [Math.round(p.x), Math.round(p.y)];
    if (!out.some((q) => q[0] === cell[0] && q[1] === cell[1])) out.push(cell);
  }
  return out;
}

const ARC = roundPath(
  [
    [0, 0],
    [8, 0],
    [8, 8],
  ],
  3,
);

describe('Proben', () => {
  it('curveProbes: Anfang und Ende genau, mit Kurs und Stelle', () => {
    const p = curveProbes(ARC, 1 / 8);
    expect(p[0]).toMatchObject({ x: 0, y: 0, yaw: 0, s: 0 });
    expect(p.at(-1)!.s).toBeCloseTo(ARC.length);
    expect(p.at(-1)!.x).toBeCloseTo(8);
  });

  it('pointProbes: Kurs aus den Nachbarn, Stelle aufsummiert, in einer Runde über den Anfang hinweg', () => {
    const open = pointProbes([
      [0, 0],
      [1, 0],
      [1, 1],
    ]);
    expect(open.map((p) => p.s)).toEqual([0, 1, 2]);
    expect(open[1]!.yaw).toBeCloseTo(Math.PI / 4);
    const loop = pointProbes(
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
      true,
    );
    expect(loop[0]!.yaw).toBeCloseTo(loop.at(-1)!.yaw); // Anfang und Ende gleich gerichtet
  });
});

describe('stripSheets: Streifen als glatte Bänder je Feld', () => {
  const RUNNERS = [
    { from: -0.24, to: -0.12, kind: 0 },
    { from: 0.12, to: 0.24, kind: 0 },
  ];

  it('gerade: je Feld und Streifen ein Band mit zwei Paaren, genau bis an die Kanten des Felds', () => {
    const c = roundPath(
      [
        [0, 0],
        [3, 0],
      ],
      1,
    );
    const cells: Cell[] = [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
    ];
    const sheets = stripSheets(curveProbes(c, 1 / 8), RUNNERS, cells);
    const mid = sheets[1]!;
    expect(mid).toHaveLength(2);
    for (const s of mid) {
      expect(pairCount(s.pts)).toBe(2);
      const xs = s.pts.filter((_, i) => i % 3 === 0);
      expect(Math.min(...xs)).toBeCloseTo(0, 9);
      expect(Math.max(...xs)).toBeCloseTo(1, 9);
    }
    const ys = mid.flatMap((s) => s.pts.filter((_, i) => i % 3 === 1)).map((y) => Math.round((y - 0.5) * 100) / 100);
    expect(new Set(ys)).toEqual(new Set([-0.24, -0.12, 0.12, 0.24]));
  });

  it('im Bogen: jede Ecke genau im Abstand ihres Streifens neben dem Bogen, nicht im Raster eines Achtels', () => {
    const cells = cellsUnder(ARC);
    const all = corners(cells, stripSheets(curveProbes(ARC, 1 / 8), RUNNERS, cells));
    const fine = curveProbes(ARC, 1 / 256);
    for (const v of all) {
      const d = Math.min(...fine.map((p) => Math.hypot(p.x - v.x, p.y - v.y)));
      // im Streifen (0,12 bis 0,24 daneben); an einer Kante eines Felds geschnittene Ecken auch dazwischen
      expect(d).toBeGreaterThan(0.12 - 0.002);
      expect(d).toBeLessThan(0.24 + 0.002);
      if (v.on) expect(Math.min(Math.abs(d - 0.12), Math.abs(d - 0.24))).toBeLessThan(0.002);
    }
    const onGrid = (v: number) => Math.abs(v * 8 - Math.round(v * 8)) < 1e-6;
    expect(all.filter((v) => !onGrid(v.x) || !onGrid(v.y)).length).toBeGreaterThan(all.length * 0.8);
  });

  it('im Bogen glatt: in einem durchlaufenden Band knicken aufeinander folgende Paare je höchstens um wenige Grad', () => {
    const cells = cellsUnder(ARC);
    const runs = stripSheets(curveProbes(ARC, 1 / 8), RUNNERS, cells)
      .flat()
      .filter(isRun);
    expect(runs.length).toBeGreaterThan(10);
    for (const s of runs) {
      const n = pairCount(s.pts);
      for (let i = 0; i + 2 < n; i++) {
        const dir = (k: number) =>
          Math.atan2(s.pts[(k + 1) * 6 + 1]! - s.pts[k * 6 + 1]!, s.pts[(k + 1) * 6]! - s.pts[k * 6]!);
        const turn = Math.abs(Math.atan2(Math.sin(dir(i + 1) - dir(i)), Math.cos(dir(i + 1) - dir(i))));
        expect(turn).toBeLessThan(0.1); // Halbmesser 3: je Achtel Feld 0,04
      }
    }
  });

  it('`clip` lässt Stücke über einem fremden Feld weg, genau an der Kante; fern jeder Linie nichts', () => {
    const c = roundPath(
      [
        [0, 0],
        [1, 0],
      ],
      1,
    );
    const cells: Cell[] = [
      [0, 0],
      [1, 0],
    ];
    const wide = [{ from: -0.6, to: 0.6, kind: 0 }];
    const all = corners(cells, stripSheets(curveProbes(c, 1 / 8), wide, cells));
    expect(all.some((v) => Math.abs(v.y) > 0.55)).toBe(true); // ragt über die Felder darüber und darunter
    const clipped = corners(
      cells,
      stripSheets(curveProbes(c, 1 / 8), wide, cells, { clip: (_x, y, own) => y === own[1] }),
    );
    expect(clipped.every((v) => Math.abs(v.y) <= 0.5 + 1e-9)).toBe(true);
    expect(clipped.some((v) => Math.abs(Math.abs(v.y) - 0.5) < 1e-9)).toBe(true); // bis genau an die Kante
    expect(stripSheets(curveProbes(c, 1 / 8), wide, [[10, 10]]).flat()).toEqual([]);
  });

  it('`height`: über einem Nachbarn anderer Höhe liegt das Stück auf ihm, an der Kante geschnitten', () => {
    const c = roundPath(
      [
        [0, 0],
        [2, 0],
      ],
      1,
    );
    const cells: Cell[] = [
      [0, 0],
      [1, 0],
      [2, 0],
    ];
    const wide = [{ from: -0.7, to: 0.7, kind: 0 }];
    const flat = corners(cells, stripSheets(curveProbes(c, 1 / 8), wide, cells));
    expect(flat.every((v) => v.z === 0)).toBe(true);
    const stepped = corners(
      cells,
      stripSheets(curveProbes(c, 1 / 8), wide, cells, { height: (_x, y) => (y === 1 ? 1 : 0) }),
    );
    const up = stepped.filter((v) => v.z === 1);
    expect(up.length).toBeGreaterThan(0);
    expect(up.every((v) => v.y >= 0.5 - 1e-9)).toBe(true); // nur über dem Feld darunter
  });

  it('`rise`: jede Ecke genau auf der Höhe ihrer Stelle, ohne Raster', () => {
    const line = roundPath(
      [
        [0, 0],
        [3, 0],
      ],
      0,
    );
    const cells: Cell[] = [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
    ];
    const rise = (s: number) => 2 - s / 2;
    for (const v of corners(
      cells,
      stripSheets(curveProbes(line, 1 / 8), [{ from: -0.25, to: 0.25, kind: 0 }], cells, { rise }),
    ))
      expect(v.z).toBeCloseTo(rise(v.x), 9);
  });

  it('je Feld nach Streifen geordnet: der höhere zuletzt', () => {
    const c = roundPath(
      [
        [0, 0],
        [2, 0],
      ],
      1,
    );
    const cells: Cell[] = [
      [0, 0],
      [1, 0],
      [2, 0],
    ];
    const strips = [
      { from: -0.1, to: 0.1, kind: 1 },
      { from: -0.4, to: 0.4, kind: 0 },
    ];
    for (const list of stripSheets(curveProbes(c, 1 / 8), strips, cells))
      expect(list.map((s) => s.kind)).toEqual([...list.map((s) => s.kind)].sort());
  });
});

describe('rectSheets: gedrehtes Rechteck (Schwelle)', () => {
  const cells: Cell[] = [
    [0, 0],
    [1, 0],
  ];
  it('ganz in einem Feld: ein Stück mit zwei Paaren, genau gedreht', () => {
    const [q] = rectSheets({ x: 0, y: 0, yaw: Math.PI / 6, along: 0.1, across: 0.3 }, 0, 0, cells, {});
    expect(q!.own).toBe(0);
    expect(pairCount(q!.sheet.pts)).toBe(2);
    expect(areaOf(q!.sheet)).toBeCloseTo(0.2 * 0.6, 9);
    const [ax, ay, , bx, by] = q!.sheet.pts;
    expect(Math.hypot(bx! - ax!, by! - ay!)).toBeCloseTo(0.6, 9); // quer: links und rechts
  });

  it('über den Rand: über einem freien Nachbarn derselben Reihe ganz, über einem verbotenen genau an der Kante gekürzt', () => {
    const one: Cell[] = [[0, 0]];
    const rect = { x: 0, y: 0, yaw: Math.PI / 2, along: 0.1, across: 0.7 }; // quer in x: über die Felder links und rechts
    const free = rectSheets(rect, 0, 0, one, {});
    expect(free).toHaveLength(1);
    expect(areaOf(free[0]!.sheet)).toBeCloseTo(0.2 * 1.4, 9);
    const cut = rectSheets(rect, 0, 0, one, { clip: () => false });
    expect(cut.reduce((a, q) => a + areaOf(q.sheet), 0)).toBeCloseTo(0.2 * 1, 9);
    // über einem höheren Nachbarn: dort auf seiner Höhe
    const up = rectSheets(rect, 0, 0, one, { height: (x) => (x ? 1 : 0) });
    expect(new Set(up.flatMap((q) => q.sheet.pts.filter((_, i) => i % 3 === 2)))).toEqual(new Set([0, 1]));
    // über drei Reihen: je Reihe ein Stück (2D zeichnet je Reihe)
    expect(rectSheets({ ...rect, yaw: 0 }, 0, 0, one, {})).toHaveLength(3);
  });
});

describe('simplify, clampSheet, bounds', () => {
  it('simplify: eine Gerade behält zwei Paare, ein Bogen so viele, dass nichts mehr als FLAT abweicht', () => {
    const line = Array.from({ length: 9 }, (_, i) => [i / 8, 0, 0, i / 8, 0.1, 0]).flat();
    expect(pairCount(simplify(line))).toBe(2);
    const arc = Array.from({ length: 129 }, (_, i) => {
      const t = (i / 128) * (Math.PI / 2);
      return [3 * Math.cos(t), 3 * Math.sin(t), 0, 3.1 * Math.cos(t), 3.1 * Math.sin(t), 0];
    }).flat();
    const kept = simplify(arc);
    expect(pairCount(kept)).toBeLessThan(129);
    expect(pairCount(kept)).toBeGreaterThan(4);
    // jede Ecke des Bogens liegt nahe an der vereinfachten Linie
    for (let i = 0; i < 129; i++) {
      const [x, y] = [arc[i * 6]!, arc[i * 6 + 1]!];
      let best = Infinity;
      for (let k = 0; k + 1 < pairCount(kept); k++) {
        const [ax, ay, bx, by] = [kept[k * 6]!, kept[k * 6 + 1]!, kept[(k + 1) * 6]!, kept[(k + 1) * 6 + 1]!];
        const t = Math.max(
          0,
          Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)),
        );
        best = Math.min(best, Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y));
      }
      expect(best).toBeLessThanOrEqual(FLAT + 1e-9);
    }
  });

  it('clampSheet: auf einer Achse beschnitten; nichts übrig: undefined', () => {
    const s: Sheet = { kind: 1, pts: [-0.5, 0.2, 0, -0.5, 0.3, 0, 1.5, 0.2, 0, 1.5, 0.3, 0] };
    expect(clampSheet(s, 0, 0, 1)!.pts).toEqual([0, 0.2, 0, 0, 0.3, 0, 1, 0.2, 0, 1, 0.3, 0]);
    expect(clampSheet(s, 0, 2, 3)).toBeUndefined();
  });

  it('bounds: kleinste Ecke, Größe, Ecken relativ', () => {
    const b = bounds([1, 2, 0.5, 3, 1, 0.25]);
    expect(b.lo).toEqual([1, 1, 0.25]);
    expect(b.size).toEqual([2, 1, 0.25]);
    expect(b.rel).toEqual([0, 1, 0.25, 2, 0, 0]);
  });
});

describe('echte Enden der Stücke (`caps`): 2D zeigt dort die Kante zur Kamera', () => {
  const line = roundPath(
    [
      [0, 0],
      [3, 0],
    ],
    1,
  );
  const cells: Cell[] = [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ];
  const RAIL = [{ from: 0.1, to: 0.2, kind: 1 }];

  it('ein offenes Gleis (`ends`): Kappe nur am Anfang und Ende der Linie, dazwischen grenzt das nächste Stück an', () => {
    const sheets = stripSheets(curveProbes(line, 1 / 8), RAIL, cells, { ends: true });
    expect(sheets.map((list) => list.map((s) => s.caps))).toEqual([
      [[true, false]],
      [undefined],
      [undefined],
      [[false, true]],
    ]);
    // eine Runde oder ein Band ohne echte Enden: nirgends
    const open = stripSheets(curveProbes(line, 1 / 8), RAIL, cells);
    expect(open.flat().every((s) => s.caps === undefined)).toBe(true);
  });

  it('an den Kanten der Felder geschnittene Stücke und Schwellen stehen für sich: beide Enden echt', () => {
    // schräg über die Ecke eines Felds: Stücke, die nicht quer von Kante zu Kante reichen, bleiben einzeln
    const diag = roundPath(
      [
        [0, 0],
        [2, 2],
      ],
      1,
    );
    const cut = stripSheets(
      curveProbes(diag, 1 / 8),
      [{ from: -0.3, to: 0.3, kind: 0 }],
      [
        [0, 0],
        [1, 1],
        [2, 2],
      ],
    );
    expect(cut.flat().some((s) => s.caps?.[0] && s.caps[1])).toBe(true);
    const [q] = rectSheets({ x: 0, y: 0, yaw: 0, along: 0.05, across: 0.3 }, 0, 0, [[0, 0]], {});
    expect(q!.sheet.caps).toEqual([true, true]);
    // beschnitten am Prellbock bleiben sie
    expect(clampSheet(q!.sheet, 0, 0.5, 1)?.caps).toEqual([true, true]);
  });
});
