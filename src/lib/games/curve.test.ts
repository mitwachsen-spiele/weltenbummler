// Geschwungene Fahrt (#96, Aufgabe 19 „Ballon geschmeidig“): Ecken als Kreisbögen (`roundPath`, kein Knick im Kurs),
// die Felder längs des Bogens (`cellsAlong`, Schritt für Schritt wie zu Fuß, die Stelle auf dem Bogen nie abnehmend).
import { describe, expect, it } from 'vitest';
import {
  arcAt,
  cellsAlong,
  isRound,
  radiusOf,
  reversePath,
  roundPath,
  spreadArcs,
  type Curve,
  type Spot,
} from './curve';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Größte Änderung von Lage und Kurs je Probe im Abstand `ds` längs des Bogens */
function jumps(c: Curve, ds = 0.05): { move: number; turn: number } {
  let [move, turn] = [0, 0];
  let prev = c.at(0);
  for (let s = ds; s <= c.length + ds; s += ds) {
    const p = c.at(s);
    move = Math.max(move, Math.hypot(p.x - prev.x, p.y - prev.y));
    turn = Math.max(turn, Math.abs(wrap(p.yaw - prev.yaw)));
    prev = p;
  }
  return { move, turn };
}

/** Zufällige Wegpunkte: Stücke von 4 bis 20 Feldern, Knicke höchstens 120° (Park–Miller, fest je Seed) */
function wiggly(seed: number, n: number): Spot[] {
  let r = seed;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const pts: Spot[] = [[0, 0]];
  let yaw = rnd() * 2 * Math.PI;
  for (let i = 0; i < n; i++) {
    yaw += (rnd() - 0.5) * ((4 * Math.PI) / 3);
    const len = 4 + rnd() * 16;
    const [x, y] = pts.at(-1)!;
    pts.push([x + Math.cos(yaw) * len, y + Math.sin(yaw) * len]);
  }
  return pts;
}

describe('roundPath: Ecken als Kreisbögen', () => {
  it('eine Gerade bleibt gerade: Länge, Enden, Kurs', () => {
    const c = roundPath(
      [
        [0, 0],
        [10, 0],
        [20, 0],
      ],
      8,
    );
    expect(c.length).toBeCloseTo(20);
    expect(c.at(0)).toMatchObject({ x: 0, y: 0, yaw: 0 });
    expect(c.at(13)).toMatchObject({ x: 13, y: 0, yaw: 0 });
    expect(c.at(99)).toMatchObject({ x: 20, y: 0 });
  });

  it('eine rechtwinklige Ecke wird ein Viertelkreis mit dem Halbmesser: kürzer, ohne Sprung in Lage und Kurs', () => {
    const c = roundPath(
      [
        [0, 0],
        [20, 0],
        [20, 0], // doppelt: zählt einmal
        [20, 20],
      ],
      8,
    );
    expect(c.length).toBeCloseTo(40 - 16 + 4 * Math.PI);
    expect(c.at(0)).toMatchObject({ x: 0, y: 0 });
    expect(c.at(c.length)).toMatchObject({ x: 20, y: 20 });
    // Mitte des Bogens: 8 · (√2 − 1) Felder innen an der Ecke vorbei, Kurs 45° (nach Südosten)
    const mid = c.at(12 + 2 * Math.PI);
    expect(Math.hypot(mid.x - 20, mid.y)).toBeCloseTo(8 * (Math.SQRT2 - 1));
    expect(mid.yaw).toBeCloseTo(Math.PI / 4);
    const { move, turn } = jumps(c);
    expect(move).toBeLessThanOrEqual(0.05 + 1e-9);
    expect(turn).toBeLessThanOrEqual(0.05 / 8 + 1e-9); // Krümmung 1 / Halbmesser
    expect(c.at(39).yaw).toBeCloseTo(Math.PI / 2);
  });

  it('Linkskurve wie Rechtskurve; ohne Punkte oder mit einem die Länge 0', () => {
    const c = roundPath(
      [
        [0, 0],
        [20, 0],
        [20, -20],
      ],
      8,
    );
    expect(c.at(12 + 2 * Math.PI).yaw).toBeCloseTo(-Math.PI / 4);
    expect(jumps(c).turn).toBeLessThanOrEqual(0.05 / 8 + 1e-9);
    expect(roundPath([], 8)).toMatchObject({ length: 0 });
    expect(roundPath([[3, 4]], 8).at(5)).toMatchObject({ x: 3, y: 4 });
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])(
    'Seed %i: zufällige Wege ohne Knick, auch wo die Stücke für den Halbmesser zu kurz sind',
    (seed) => {
      const pts = wiggly(seed, 12);
      const c = roundPath(pts, 8);
      expect(c.at(0)).toMatchObject({ x: 0, y: 0 });
      const end = c.at(c.length);
      expect([end.x, end.y]).toEqual(pts.at(-1));
      const { move, turn } = jumps(c);
      expect(move).toBeLessThanOrEqual(0.05 + 1e-9);
      // Halbmesser nie unter 1 Feld: je 0,05 Felder höchstens 0,05 Bogenmaß (knapp 3°)
      expect(turn).toBeLessThanOrEqual(0.05 + 1e-9);
    },
  );

  it('radiusOf: der engste Bogen, Infinity ohne Bogen und für fremde Wege', () => {
    const corner: Spot[] = [
      [0, 0],
      [10, 0],
      [10, 10],
    ];
    expect(radiusOf(roundPath(corner, 4))).toBeCloseTo(4);
    expect(
      radiusOf(
        roundPath(
          [
            [0, 0],
            [5, 0],
          ],
          4,
        ),
      ),
    ).toBe(Infinity);
    expect(radiusOf({ length: 1, at: () => ({ x: 0, y: 0, yaw: 0 }) })).toBe(Infinity);
    // zu kurze Stücke: der Bogen wird enger, radiusOf sagt wie eng
    expect(
      radiusOf(
        roundPath(
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [2, 1],
          ] as Spot[],
          4,
        ),
      ),
    ).toBeLessThan(1);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])(
    'Seed %i: auf d Feldern dreht der Kurs höchstens um d / radiusOf (darauf verlässt sich der Haken-Schutz in bend.ts)',
    (seed) => {
      const pts = wiggly(seed, 40).map(([x, y]): Spot => [x / 6, y / 6]); // dicht: viele enge Bögen
      const c = roundPath(pts, 2);
      const r = radiusOf(c);
      expect(r).toBeLessThan(2);
      expect(jumps(c, 0.05).turn).toBeLessThanOrEqual(0.05 / r + 1e-9);
    },
  );

  it('at auf einem langen Weg mit vielen Stücken (halbiert gesucht): stetig, Enden genau', () => {
    const pts = wiggly(9, 300);
    const c = roundPath(pts, 3);
    let prev = c.at(0);
    for (let s = 0.37; s < c.length; s += 0.37) {
      const p = c.at(s);
      expect(Math.hypot(p.x - prev.x, p.y - prev.y)).toBeLessThanOrEqual(0.37 + 1e-9);
      prev = p;
    }
    expect(c.at(c.length)).toMatchObject({ x: pts.at(-1)![0], y: pts.at(-1)![1] });
    expect(c.at(-1)).toMatchObject({ x: 0, y: 0 });
  });
});

describe('roundPath: Halbmesser je Wegpunkt (#175 D7)', () => {
  // zwei Ecken weit auseinander: die erste eng (0,35), die zweite weit (3)
  const pts: Spot[] = [
    [0, 0],
    [10, 0],
    [10, 10],
    [20, 10],
  ];
  /** Halbmesser des Bogens nahe der Ecke (x, y): aus der Drehung auf einem kurzen Stück dort */
  const radiusNear = (c: Curve, x: number, y: number) => {
    let best = Infinity;
    for (let s = 0.01; s < c.length; s += 0.01) {
      const [p, q] = [c.at(s - 0.01), c.at(s)];
      if (Math.hypot(q.x - x, q.y - y) > 4) continue;
      const turn = Math.abs(wrap(q.yaw - p.yaw));
      if (turn > 1e-6) best = Math.min(best, 0.01 / turn);
    }
    return best;
  };

  it('jede Ecke mit ihrem eigenen Halbmesser; eine Zahl gilt für alle wie bisher', () => {
    const c = roundPath(pts, [4, 0.35, 3, 4]);
    expect(radiusNear(c, 10, 0)).toBeCloseTo(0.35, 1);
    expect(radiusNear(c, 10, 10)).toBeCloseTo(3, 1);
    expect(radiusOf(c)).toBeCloseTo(0.35);
    expect(roundPath(pts, [3, 3, 3, 3]).length).toBeCloseTo(roundPath(pts, 3).length);
  });

  it('gleiche Punkte hintereinander zählen einmal, auch mit Halbmesser je Punkt', () => {
    const twice: Spot[] = [pts[0]!, pts[1]!, pts[1]!, pts[2]!, pts[3]!];
    expect(roundPath(twice, [4, 0.35, 0.35, 3, 4]).length).toBeCloseTo(roundPath(pts, [4, 0.35, 3, 4]).length);
  });
});

describe('reversePath: derselbe Weg vom anderen Ende her', () => {
  it('Punkt für Punkt derselbe Weg, der Kurs umgedreht, rund wie das Vorbild mit demselben engsten Bogen', () => {
    const c = roundPath(wiggly(3, 60), 1.5);
    const b = reversePath(c);
    expect(b.length).toBe(c.length);
    expect(isRound(b)).toBe(true);
    expect(radiusOf(b)).toBe(radiusOf(c));
    for (let s = 0; s <= c.length; s += 0.13) {
      const [p, q] = [c.at(s), b.at(c.length - s)];
      expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeLessThan(1e-9);
      expect(Math.abs(wrap(p.yaw + Math.PI - q.yaw))).toBeLessThan(1e-9);
    }
    // außerhalb an den Enden wie das Vorbild
    expect(b.at(-1)).toMatchObject({ x: c.at(c.length).x, y: c.at(c.length).y });
    expect(b.at(c.length + 1)).toMatchObject({ x: c.at(0).x, y: c.at(0).y });
    expect(isRound(reversePath({ length: 1, at: () => ({ x: 0, y: 0, yaw: 0 }) }))).toBe(false);
  });
});

describe('cellsAlong: die Felder unter dem Bogen', () => {
  it.each([1, 2, 3, 4])(
    'Seed %i: Schritt für Schritt, kein Hin und Zurück, Stelle auf dem Bogen nie abnehmend',
    (seed) => {
      const c = roundPath(wiggly(seed, 10), 8);
      const { path, arcs } = cellsAlong(c);
      expect(path).toHaveLength(arcs.length);
      expect(path[0]).toEqual([0, 0]);
      const end = c.at(c.length);
      expect(path.at(-1)).toEqual([Math.round(end.x), Math.round(end.y)]);
      for (let i = 1; i < path.length; i++) {
        const [[ax, ay], [bx, by]] = [path[i - 1]!, path[i]!];
        expect(Math.abs(bx - ax) + Math.abs(by - ay)).toBe(1);
        if (i > 1) expect(path[i - 2]).not.toEqual(path[i]);
        expect(arcs[i]!).toBeGreaterThanOrEqual(arcs[i - 1]!);
      }
      expect(arcs[0]).toBe(0);
      expect(arcs.at(-1)).toBe(c.length);
      // das Bild bleibt nah an den Feldern: die Stelle auf dem Bogen höchstens 2 Felder vom Feld
      path.forEach(([x, y], i) => {
        const p = c.at(arcs[i]!);
        expect(Math.hypot(p.x - x, p.y - y)).toBeLessThan(2);
      });
    },
  );

  it('arcAt: linear zwischen den Feldern, außerhalb am Ende', () => {
    const arcs = [0, 1, 3, 4];
    expect(arcAt(arcs, 1.5)).toBeCloseTo(2);
    expect(arcAt(arcs, -2)).toBe(0);
    expect(arcAt(arcs, 9)).toBe(4);
    expect(arcAt([], 1)).toBe(0);
    expect(arcAt([2], 1)).toBe(2);
  });

  it('ein Feld knapp links der 0 heißt 0, nicht -0', () => {
    const c = roundPath(
      [
        [-0.3, -0.2],
        [-0.3, 3],
      ],
      1,
    );
    const { path } = cellsAlong(c);
    expect(path[0]).toEqual([0, 0]);
    expect(path.flat().some((v) => Object.is(v, -0))).toBe(false);
  });
});

describe('spreadArcs: Stellen je Feld aus den Strecken über ihm', () => {
  it('Mitten, zweimal gemittelt, Anfang 0 und Ende genau die Länge, nie abnehmend; wie cellsAlong', () => {
    const spans: [number, number][] = [
      [0, 0.5],
      [0.5, 1.5],
      [1.5, 1.7],
      [1.7, 3],
      [3, 3.2],
    ];
    const arcs = spreadArcs(spans, 3.2);
    expect(arcs[0]).toBe(0);
    expect(arcs.at(-1)).toBe(3.2);
    arcs.slice(1).forEach((v, i) => expect(v).toBeGreaterThanOrEqual(arcs[i]!));
    expect(spreadArcs([[0, 0]], 0)).toEqual([0]);
    const c = roundPath(
      [
        [0, 0],
        [6, 0],
        [6, 6],
      ],
      3,
    );
    expect(cellsAlong(c).arcs.at(-1)).toBeCloseTo(c.length);
  });
});
