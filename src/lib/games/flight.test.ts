import { describe, expect, it } from 'vitest';
import {
  ARC,
  BANK,
  HYST,
  CLEAR,
  axisOf,
  bankAt,
  courseAt,
  courses,
  faceAt,
  faceFrom,
  faces,
  flightPath,
  flightTop,
  flightZ,
  smoothAt,
  SWING,
  yawAt,
  wrap,
  type Spot,
} from './flight';

const show = (p: Spot | undefined) => (p ? `${p[0]},${p[1]}` : '–');
const manhattan = (a: Spot, b: Spot) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

/** Fehler eines Feldwegs: Lücken, Sprünge, verpasste Wegpunkte, Abstand zur geraden Linie über drei Viertel eines Felds */
function faults(points: readonly Spot[], hover = 0): string[] {
  const path = flightPath(points, hover);
  const out: string[] = [];
  const moves = path.slice(hover);
  for (let i = 1; i < moves.length; i++)
    if (manhattan(moves[i - 1]!, moves[i]!) !== 1)
      out.push(`Sprung bei ${i}: ${show(moves[i - 1])} → ${show(moves[i])}`);
  let at = 0;
  for (let w = 1; w < points.length; w++) {
    const [a, b] = [points[w - 1]!, points[w]!];
    const next = moves.findIndex((p, i) => i >= at && p[0] === b[0] && p[1] === b[1]);
    if (next < 0) {
      out.push(`Wegpunkt ${w} (${show(b)}) verpasst`);
      break;
    }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const [x, y] of moves.slice(at, next + 1)) {
      const d = Math.abs((x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])) / len;
      if (d > 0.75) out.push(`(${x},${y}) liegt ${d.toFixed(2)} neben ${show(a)} → ${show(b)}`);
    }
    at = next;
  }
  return out;
}

describe('Flugstrecke: Feldweg durch Wegpunkte (`flightPath`)', () => {
  it('ohne Wegpunkte leer, mit einem nur das Feld (samt Aufstieg)', () => {
    expect(flightPath([])).toEqual([]);
    expect(flightPath([[3, -2]])).toEqual([[3, -2]]);
    expect(flightPath([[3, -2]], 2)).toEqual([
      [3, -2],
      [3, -2],
      [3, -2],
    ]);
  });

  it('jedes Feld neben dem vorigen, durch alle Wegpunkte in ihrer Reihe, dicht an der geraden Linie', () => {
    const routes: Spot[][] = [
      [
        [0, 0],
        [7, 3],
      ],
      [
        [0, 0],
        [-5, 12],
        [9, 20],
      ],
      [
        [4, -6],
        [4, 10],
        [-12, 10],
        [-13, 31],
      ],
      [
        [-20, 44],
        [18, -7],
      ],
      [
        [2, 2],
        [2, 2],
        [5, 1],
      ],
    ];
    expect(routes.flatMap((r) => faults(r).map((f) => `${JSON.stringify(r)}: ${f}`))).toEqual([]);
  });

  it('so lang wie die Schritte zu Fuß samt Aufstieg; der Aufstieg bleibt auf dem ersten Feld', () => {
    const points: Spot[] = [
      [1, 1],
      [-4, 9],
      [6, 9],
    ];
    const path = flightPath(points, 4);
    expect(path).toHaveLength(1 + 4 + manhattan(points[0]!, points[1]!) + manhattan(points[1]!, points[2]!));
    expect(path.slice(0, 5).every(([x, y]) => x === 1 && y === 1)).toBe(true);
    expect(path.at(-1)).toEqual([6, 9]);
    expect(flightPath(points, -3)).toEqual(flightPath(points)); // kein Aufstieg unter null
  });

  it('immer derselbe Weg (bei Gleichstand zuerst in x)', () => {
    const points: Spot[] = [
      [0, 0],
      [3, 3],
    ];
    expect(flightPath(points)).toEqual(flightPath(points));
    expect(flightPath(points)[1]).toEqual([1, 0]);
  });
});

describe('Flugstrecke: Höhe im Bild (`flightZ`, `flightTop`)', () => {
  const at = { from: 1, top: 7, to: 2, rise: 6, sink: 8 };
  const len = 60;
  const zs = Array.from({ length: len * 4 + 1 }, (_, i) => flightZ(i / 4, len, at));

  it('Reisehöhe: CLEAR über dem höchsten Feld unter der Strecke', () => {
    expect(flightTop([1, 4, 2, 3])).toBe(4 + CLEAR);
    expect(flightTop([])).toBe(CLEAR);
  });

  it('beginnt am Boden des Starts, endet am Boden des Ziels, außerhalb am nächsten Ende', () => {
    expect(flightZ(0, len, at)).toBe(at.from);
    expect(flightZ(len, len, at)).toBe(at.to);
    expect(flightZ(-5, len, at)).toBe(at.from);
    expect(flightZ(len + 5, len, at)).toBe(at.to);
    expect(flightZ(0, 0, at)).toBe(at.from);
  });

  it('steigen, Bogen, sinken: zwischen Aufstieg und Landung nie unter der Reisehöhe, höchstens ARC darüber', () => {
    const cruise = zs.filter((_, i) => i / 4 >= at.rise && i / 4 <= len - at.sink);
    expect(Math.min(...cruise)).toBeCloseTo(at.top, 9);
    expect(Math.max(...zs)).toBeCloseTo(at.top + ARC, 2);
    expect(flightZ(at.rise + (len - at.rise - at.sink) / 2, len, at)).toBeCloseTo(at.top + ARC, 9);
  });

  it('steigt im Aufstieg nur, sinkt in der Landung nur, ohne Sprung', () => {
    const up = zs.slice(0, at.rise * 4 + 1);
    const down = zs.slice((len - at.sink) * 4);
    expect(up.every((z, i) => i === 0 || z >= up[i - 1]!)).toBe(true);
    expect(down.every((z, i) => i === 0 || z <= down[i - 1]!)).toBe(true);
    const jumps = zs.slice(1).map((z, i) => Math.abs(z - zs[i]!));
    expect(Math.max(...jumps)).toBeLessThan(0.5);
  });

  it('kurze Strecke: Aufstieg und Landung teilen sie im selben Verhältnis, ohne Bogen', () => {
    const short = { from: 5, top: 8, to: 6, rise: 3, sink: 3 };
    expect(flightZ(2, 4, short)).toBeCloseTo(8, 9); // Mitte: der Gipfel, kein Bogen darüber
    expect(flightZ(0, 4, short)).toBe(5);
    expect(flightZ(4, 4, short)).toBe(6);
    expect(Math.max(...Array.from({ length: 41 }, (_, i) => flightZ(i / 10, 4, short)))).toBeLessThanOrEqual(8);
  });
});

/** Abstand des Punkts (x, y) zum Feldweg als Linienzug durch die Mitten seiner Felder */
function offPath(path: readonly Spot[], [x, y]: readonly [number, number]): number {
  let best = Infinity;
  for (let i = 0; i < path.length; i++) {
    const [a, b] = [path[i]!, path[Math.min(i + 1, path.length - 1)]!];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
    best = Math.min(best, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
  }
  return best;
}

/** Wegpunkte zum Prüfen: schräge Linien, Ecken, Zickzack, Schleife, Aufstieg, dazu eine feste Stichprobe */
const WAYS: { points: Spot[]; hover?: number }[] = [
  {
    points: [
      [0, 0],
      [9, 4],
    ],
  },
  {
    points: [
      [0, 0],
      [-7, 7],
    ],
  },
  {
    points: [
      [0, 0],
      [12, 0],
      [12, 9],
    ],
  },
  {
    points: [
      [0, 0],
      [3, 0],
      [3, 1],
      [0, 1],
      [0, 2],
    ],
  },
  {
    points: [
      [0, 0],
      [5, 2],
      [0, 4],
      [5, 6],
      [0, 8],
    ],
  },
  {
    points: [
      [0, 0],
      [6, -6],
      [12, 0],
      [6, 6],
      [0, 0],
    ],
  },
  {
    points: [
      [2, 2],
      [2, -10],
      [-8, -14],
    ],
    hover: 3,
  },
  ...Array.from({ length: 40 }, (_, k) => {
    let seed = k * 7919 + 17;
    const rnd = () => ((seed = (seed * 48271) % 2147483647) % 25) - 12;
    return { points: Array.from({ length: 2 + (k % 5) }, (): Spot => [rnd(), rnd()]) };
  }),
];

/** Größter Wert von `f` über die Proben `from`, `from + step` … bis `to` (ein `expect` statt einer Schleife voller) */
function most(from: number, to: number, step: number, f: (p: number) => number): number {
  let m = -Infinity;
  for (let p = from; p <= to + 1e-9; p += step) m = Math.max(m, f(p));
  return m;
}

/** Kehrt der Weg an einem Wegpunkt um (mehr als 135°)? Dort dreht auch das Bild um, wie es soll */
const turnsBack = (points: readonly Spot[]) =>
  points.some((b, i) => {
    const [a, c] = [points[i - 1], points[i + 1]];
    if (!a || !c) return false;
    const [u, v] = [Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(c[1] - b[1], c[0] - b[0])];
    return Math.abs(wrap(v - u)) > (3 * Math.PI) / 4;
  });

describe('Flugstrecke: glattes Bild (`smoothAt`, `courseAt`, `bankAt`, `faces`, #65)', () => {
  it('die Bildposition bleibt weniger als ein Feld neben der Feldstrecke, Start und Ziel genau auf ihren Feldern', () => {
    for (const { points, hover } of WAYS) {
      const path = flightPath(points, hover);
      const len = path.length - 1;
      expect(smoothAt(path, 0)).toEqual(path[0]);
      expect(smoothAt(path, len)).toEqual(path[len]);
      expect(smoothAt(path, -3)).toEqual(path[0]);
      expect(smoothAt(path, len + 3)).toEqual(path[len]);
      expect(most(0, len, 0.1, (p) => offPath(path, smoothAt(path, p)))).toBeLessThan(1);
    }
    expect(smoothAt([], 2)).toEqual([0, 0]);
    expect(smoothAt([[4, 5]], 2)).toEqual([4, 5]);
  });

  it('über denselben Fortschritt: ohne Sprünge, auf geraden Stücken genau auf der Linie, im Aufstieg auf dem Fleck', () => {
    for (const { points, hover } of WAYS) {
      const path = flightPath(points, hover);
      const step = (p: number) => {
        const [[x0, y0], [x1, y1]] = [smoothAt(path, p - 0.05), smoothAt(path, p)];
        return Math.hypot(x1 - x0, y1 - y0);
      };
      expect(most(0.05, path.length - 1, 0.05, step)).toBeLessThanOrEqual(0.05 + 1e-9);
    }
    const straight = flightPath([
      [0, 3],
      [10, 3],
    ]);
    expect(most(0, 10, 0.25, (p) => offPath([[p, 3]], smoothAt(straight, p)))).toBe(0);
    const lift = flightPath(
      [
        [1, 1],
        [6, 1],
      ],
      4,
    );
    expect(most(0, 1.5, 0.5, (p) => offPath([[1, 1]], smoothAt(lift, p)))).toBe(0); // bis das Mittel den Flug erreicht
  });

  it('Kurs ohne 90°-Sprünge: auf schrägen Strecken nahe der Linie, je Zehntelfeld höchstens wenig Drehung', () => {
    for (const { points, hover } of WAYS.filter((w) => !turnsBack(w.points))) {
      const path = flightPath(points, hover);
      const turn = (p: number) => Math.abs(wrap(courseAt(path, p) - courseAt(path, p - 0.1)));
      expect(most(0.1, path.length - 1, 0.1, turn)).toBeLessThan(Math.PI / 4);
    }
    for (const [tx, ty] of [
      [9, 4],
      [-7, 7],
      [5, -8],
      [-6, -6],
    ] as const) {
      const path = flightPath([
        [0, 0],
        [tx, ty],
      ]);
      const line = Math.atan2(ty, tx);
      expect(most(2, path.length - 3, 0.1, (p) => Math.abs(wrap(courseAt(path, p) - line)))).toBeLessThan(Math.PI / 6);
    }
    // der nachgeführte Kurs (`courses`, `yawAt`) dreht nie mehr als SWING je Feld, auch wo die Strecke umkehrt
    for (const { points, hover } of WAYS) {
      const c = courses(flightPath(points, hover));
      const len = (c.length - 1) / 4;
      const turn = (p: number) => Math.abs(wrap(yawAt(c, p) - yawAt(c, p - 0.05)));
      expect(most(0.05, len, 0.05, turn)).toBeLessThanOrEqual(SWING * 0.05 + 1e-9);
    }
    const back = courses(
      flightPath([
        [0, 0],
        [6, 0],
        [0, 0],
      ]),
    );
    expect(yawAt(back, 2)).toBeCloseTo(0);
    expect(Math.abs(yawAt(back, 11))).toBeCloseTo(Math.PI);
    expect(yawAt([], 3)).toBeCloseTo(Math.PI / 2);
    // senkrechter Aufstieg: schaut schon dorthin, wohin er gleich fliegt
    expect(
      courseAt(
        flightPath(
          [
            [1, 1],
            [1, -6],
          ],
          4,
        ),
        0,
      ),
    ).toBeCloseTo(-Math.PI / 2);
    expect(courseAt([[2, 2]], 0)).toBeCloseTo(Math.PI / 2);
  });

  it('Neigung: höchstens BANK, auf geraden Strecken keine, in einer Rechtskurve nach rechts', () => {
    for (const { points, hover } of WAYS) {
      const path = flightPath(points, hover);
      const c = courses(path);
      expect(most(0, path.length - 1, 0.25, (p) => Math.abs(bankAt(c, p)))).toBeLessThanOrEqual(BANK);
    }
    const straight = flightPath([
      [0, 0],
      [0, 9],
    ]);
    const flat = courses(straight);
    expect(most(0, 9, 0.5, (p) => Math.abs(bankAt(flat, p)))).toBeCloseTo(0);
    // nach Osten, dann nach Süden (y wächst nach Süden): rechts herum
    const right = flightPath([
      [0, 0],
      [8, 0],
      [8, 8],
    ]);
    expect(bankAt(courses(right), 8)).toBeGreaterThan(0.1);
    expect(
      bankAt(
        courses(
          flightPath([
            [0, 0],
            [8, 0],
            [8, -8],
          ]),
        ),
        8,
      ),
    ).toBeLessThan(-0.1);
  });

  it('2D: Blickrichtung wechselt nur bei echtem Hauptrichtungswechsel (Hysterese), nie hin und her', () => {
    const changes = (path: readonly Spot[]) => {
      const f = faces(courses(path));
      return f.filter((d, i) => i > 0 && d !== f[i - 1]).length;
    };
    // schräge Strecken, auch genau diagonal: eine Richtung die ganze Zeit
    for (const [tx, ty] of [
      [9, 4],
      [7, 7],
      [-7, 7],
      [5, -8],
      [-6, -6],
      [12, 11],
    ] as const)
      expect(
        changes(
          flightPath([
            [0, 0],
            [tx, ty],
          ]),
        ),
      ).toBe(0);
    // Ecke: genau ein Wechsel, von Ost nach Süd
    const corner = flightPath([
      [0, 0],
      [10, 0],
      [10, 10],
    ]);
    expect(changes(corner)).toBe(1);
    expect(faceAt(faces(courses(corner)), 2)).toBe('e');
    expect(faceAt(faces(courses(corner)), 18)).toBe('s');
    expect(faceAt(faces(courses(corner)), -1)).toBe('e');
    expect(faceAt(faces(courses(corner)), 99)).toBe('s');
    // Zickzack um die Diagonale: bleibt bei einer Richtung
    expect(
      changes(
        flightPath([
          [0, 0],
          [4, 3],
          [7, 7],
          [11, 10],
          [14, 14],
        ]),
      ),
    ).toBe(0);
    // die Hysterese selbst
    expect(faceFrom('e', Math.PI / 4 + HYST - 0.05)).toBe('e');
    expect(faceFrom('e', Math.PI / 4 + HYST + 0.05)).toBe('s');
    expect(faceFrom('n', Math.PI)).toBe('w');
    expect(axisOf('s')).toBeCloseTo(Math.PI / 2);
    expect(faceAt([], 0)).toBe('s');
  });
});
