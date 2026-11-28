import { describe, expect, it } from 'vitest';
import { ARC, CLEAR, flightPath, flightTop, flightZ, type Spot } from './flight';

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
