// Runde Linie über eine Treppe mit schrägen Stücken (bend-slant.ts, #197 H3, Gleis der Grubenbahn)
import { describe, expect, it } from 'vitest';
import { DROP_TOL, SLANT_FLOORS, SLANT_RADII, SLANT_TOL, laidRadii, slantLine, slantMarks } from './bend-slant';
import { tightest, type Faults, type Square } from './bend';

/** Treppe aus Stücken: je Stück Richtung (`e`, `s`, `w`, `n`) und Länge, ab (0, 0) */
function stair(...legs: [string, number][]): Square[] {
  const step: Record<string, Square> = { e: [1, 0], s: [0, 1], w: [-1, 0], n: [0, -1] };
  const out: Square[] = [[0, 0]];
  for (const [d, n] of legs)
    for (let i = 0; i < n; i++) {
      const [x, y] = out.at(-1)!;
      out.push([x + step[d]![0], y + step[d]![1]]);
    }
  return out;
}
const none: Faults = () => [];
const loose = () => false;
/** Abstand des Punkts (x, y) von der nächsten Mitte eines Felds der Treppe `g` */
const offStair = (g: readonly Square[], x: number, y: number) =>
  Math.min(...g.map(([a, b]) => Math.hypot(a - x, b - y)));
/** Die größte Abweichung der Linie von den Mitten der Treppe (abgetastet je Zehntel Feld) */
function farthest(g: readonly Square[], laid: NonNullable<ReturnType<typeof slantLine>>): number {
  let far = 0;
  for (let s = 0; s <= laid.curve.length; s += 0.1) {
    const p = laid.curve.at(s);
    far = Math.max(far, offStair(g, p.x, p.y));
  }
  return far;
}

describe('slantMarks', () => {
  it('Stufen einer Schräge werden eine Gerade: nur Anfang, Ende und die großen Ecken', () => {
    // Schräge 1 : 3, dann eine Ecke nach Süden
    const g = stair(['e', 3], ['s', 1], ['e', 3], ['s', 1], ['e', 3], ['s', 1], ['e', 3], ['s', 10]);
    const marks = slantMarks(g, loose);
    expect(marks[0]).toBe(0);
    expect(marks.at(-1)).toBe(g.length - 1);
    expect(marks.length).toBeLessThanOrEqual(4);
    // jede Mitte höchstens `SLANT_TOL` von der Linie aus Wegpunkten
    const pts = marks.map((i) => g[i]!);
    const segOff = ([x, y]: Square) =>
      Math.min(
        ...pts.slice(1).map((b, k) => {
          const a = pts[k]!;
          const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
          const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
          return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
        }),
      );
    expect(Math.max(...g.map(segOff))).toBeLessThanOrEqual(SLANT_TOL + 1e-9);
  });

  it('feste Stücke: ihre Enden sind Wegpunkte, ihr Inneres nie; auch für eine geschlossene Runde', () => {
    const g = stair(['e', 10], ['s', 6], ['w', 10], ['n', 6]);
    const fixed = (i: number) => i >= 2 && i <= 6;
    const marks = slantMarks(g, fixed);
    expect(marks).toContain(2);
    expect(marks).toContain(6);
    expect(marks.filter((i) => i > 2 && i < 6)).toEqual([]);
    expect(marks).toEqual(expect.arrayContaining([0, 10, 16, 26, 32]));
    expect(slantMarks([[0, 0]], loose)).toEqual([0]);
    expect(slantMarks([], loose)).toEqual([]);
  });
});

describe('laidRadii', () => {
  it('wie `roundPath` legt: frei der verlangte Halbmesser, zwischen zu nahen Knicken enger, an den Enden keiner', () => {
    const wide = laidRadii(
      [
        [0, 0],
        [10, 0],
        [10, 10],
      ],
      [8, 8, 8],
    );
    expect(wide[0]).toBe(Infinity);
    expect(wide[1]).toBeCloseTo(8);
    expect(wide[2]).toBe(Infinity);
    // zwei rechte Winkel 6 auseinander teilen die Gerade: je 3 Felder
    const turn = laidRadii(
      [
        [0, 0],
        [10, 0],
        [10, 6],
        [0, 6],
      ],
      [8, 8, 8, 8],
    );
    expect(turn[1]).toBeCloseTo(3);
    expect(turn[2]).toBeCloseTo(3);
    // ohne Knick kein Bogen
    expect(
      laidRadii(
        [
          [0, 0],
          [5, 0],
          [9, 0],
        ],
        [8, 8, 8],
      )[1],
    ).toBe(Infinity);
  });
});

describe('slantLine', () => {
  it('eine Ecke mit langen Geraden: ein weiter Bogen (der erste Schritt), Anfang und Ende genau auf der Treppe', () => {
    const g = stair(['e', 12], ['s', 12]);
    const laid = slantLine(g, none, loose)!;
    expect(tightest(laid.curve)).toBeGreaterThan(SLANT_RADII[0] * 0.9);
    expect(laid.path[0]).toEqual([0, 0]);
    expect(laid.path.at(-1)).toEqual([12, 12]);
  });

  it('Stufen von einem Feld werden keine Haken: Schräge mit Ecke danach bleibt weit und nah an den Feldern', () => {
    const g = stair(
      ['e', 2],
      ['s', 1],
      ['e', 2],
      ['s', 1],
      ['e', 2],
      ['s', 1],
      ['e', 2],
      ['s', 1],
      ['e', 6],
      ['s', 10],
    );
    const laid = slantLine(g, none, loose)!;
    expect(tightest(laid.curve)).toBeGreaterThan(SLANT_FLOORS[0] * 0.9);
    expect(farthest(g, laid)).toBeLessThan(DROP_TOL);
  });

  it('eine Stufe zurück fällt weg: die Linie läuft gerade darüber, statt in zwei engen Bögen', () => {
    const g = stair(['e', 8], ['s', 1], ['e', 8], ['n', 1], ['e', 8]);
    const laid = slantLine(g, none, loose)!;
    expect(tightest(laid.curve)).toBeGreaterThan(SLANT_FLOORS[0] * 0.9);
    expect(farthest(g, laid)).toBeLessThanOrEqual(DROP_TOL + 0.05);
  });

  it('eine Kehre 6 Felder breit: zwei Bögen von 3 Feldern; 4 breit: Bögen von 2 (die letzte Untergrenze)', () => {
    const six = slantLine(stair(['e', 10], ['s', 6], ['w', 10]), none, loose)!;
    expect(tightest(six.curve)).toBeGreaterThan(2.75); // `tightest` misst Bögen aus Punkten je 0,4 Felder etwas enger
    expect(tightest(six.curve)).toBeLessThan(3.2);
    const four = slantLine(stair(['e', 10], ['s', 4], ['w', 10]), none, loose)!;
    expect(tightest(four.curve)).toBeGreaterThan(1.85);
    expect(tightest(four.curve)).toBeLessThan(2.2);
    // 2 breit: Bögen von 1 Feld wären zu eng, und ohne eine der Ecken wiche die Linie zu weit ab
    expect(slantLine(stair(['e', 10], ['s', 2], ['w', 10]), none, loose)).toBeUndefined();
  });

  it('fest bleibt fest: auf dem festen Stück genau auf den Feldern, der Bogen beginnt erst an seinem Ende', () => {
    const g = stair(['e', 11], ['s', 12]);
    const laid = slantLine(g, none, (i) => i <= 8)!;
    for (let s = 0; s <= 8; s += 0.25) expect(laid.curve.at(s).y).toBeCloseTo(0, 9);
    // 3 Felder bis zur Ecke: ein Bogen von 3
    expect(tightest(laid.curve)).toBeGreaterThan(2.75);
    expect(tightest(laid.curve)).toBeLessThan(3.2);
  });

  it('wo es klemmt, wird der nächste Bogen Schritt für Schritt enger, nie unter der letzten Untergrenze', () => {
    const g = stair(['e', 10], ['s', 10]);
    const seen: number[] = [];
    const faults: Faults = (_, curve) => {
      seen.push(tightest(curve));
      return tightest(curve) > 3.2 ? [9, 11] : [];
    };
    const laid = slantLine(g, faults, loose)!;
    // 8, 6, 5, 4, 3,5, 3: kein Schritt übersprungen, obwohl zwei Stellen klemmen
    expect(seen.length).toBe(6);
    expect(tightest(laid.curve)).toBeGreaterThan(2.75);
    // klemmt es immer, passt die Linie nicht
    expect(slantLine(g, () => [10], loose)).toBeUndefined();
    // ohne Knick gibt es nichts enger zu machen
    expect(slantLine(stair(['e', 10]), () => [5], loose)).toBeUndefined();
    expect(slantLine([[0, 0]], none, loose)).toBeUndefined();
  });

  it('die Linie beginnt und endet auf dem ersten und letzten Feld der Treppe, Felder je ein Schritt', () => {
    const g = stair(['e', 6], ['s', 6], ['w', 6], ['n', 6]);
    const laid = slantLine(g, none, (i) => i <= 2 || i >= g.length - 3)!;
    expect(laid.path[0]).toEqual(g[0]);
    expect(laid.path.at(-1)).toEqual(g.at(-1));
    laid.path
      .slice(1)
      .forEach((p, i) => expect(Math.abs(p[0] - laid.path[i]![0]) + Math.abs(p[1] - laid.path[i]![1])).toBe(1));
  });
});
