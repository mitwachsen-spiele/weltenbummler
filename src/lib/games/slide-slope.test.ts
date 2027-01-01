import { describe, expect, it } from 'vitest';
import { roundPath, type Curve } from './curve';
import { SLOPE_PROBE, easeSlope, slopeSteps, stairSlope } from './slide-slope';

/** Proben einer Höhe je `d` Felder längs des Bogens */
const samples = (f: (s: number) => number, length: number, d = 0.05) =>
  Array.from({ length: Math.floor(length / d) + 1 }, (_, k) => f(Math.min(length, k * d)));

/** Eine Gerade nach Osten von (0, 0) bis (n, 0) */
const east = (n: number): Curve =>
  roundPath(
    [
      [0, 0],
      [n, 0],
    ],
    0,
  );

/** Stufen einer Treppe nach Osten: Höhe je Feld (x ganz), rechts davon der Landeplatz */
const stairs =
  (heights: readonly number[]) =>
  (x: number): number =>
    heights[Math.max(0, Math.min(heights.length - 1, x))]!;

describe('easeSlope', () => {
  it('oben `top`, unten `foot`, dazwischen geschwungen wie die Rinne vor #352 (oben und unten flach)', () => {
    expect(easeSlope(5, 1, 10, 0)).toBe(5);
    expect(easeSlope(5, 1, 10, 10)).toBe(1);
    expect(easeSlope(5, 1, 10, 5)).toBeCloseTo(3, 12);
    // die Formel vor #352 F4 (`profileAt` in mitwachsen-ride-slide.ts, die Baumrutsche mit eigener Kopie)
    const old = (s: number) => {
      const q = Math.max(0, Math.min(1, s / 10));
      return 1 + 4 * (1 - q * q * (3 - 2 * q));
    };
    for (let s = -1; s <= 11; s += 0.25) expect(easeSlope(5, 1, 10, s)).toBeCloseTo(old(s), 12);
    expect(easeSlope(5, 1, 0, 0)).toBe(1);
  });
});

describe('stairSlope', () => {
  // wie der Rodelberg: Stufen ungleich lang, je ein Block hinab, unten ein langer Auslauf
  const HEIGHTS = [7, 7, 6, 5, 5, 5, 4, 3, 3, 2, 2, 2, 2];
  const curve = east(HEIGHTS.length - 1);
  const h = (x: number) => stairs(HEIGHTS)(x);
  const slope = stairSlope(curve, (x) => h(x));
  const L = curve.length;

  it('oben genau auf dem Startfeld, unten genau auf dem Landeplatz, dort flach', () => {
    expect(slope.top).toBe(7);
    expect(slope.foot).toBe(2);
    expect(slope.at(0)).toBe(7);
    expect(slope.at(L)).toBe(2);
    expect(slope.at(0.2)).toBe(7);
    expect(slope.at(L - 0.2)).toBeCloseTo(2, 2);
  });

  it('nie in einer Stufe (auf oder über dem Feld darunter), nie bergauf, höchstens zwei Blöcke darüber', () => {
    const z = samples((s) => slope.at(s), L, SLOPE_PROBE / 2);
    z.forEach((v, k) => {
      const x = Math.round(Math.min(L, k * (SLOPE_PROBE / 2)));
      expect(v).toBeGreaterThanOrEqual(h(x) - 1e-9);
      expect(v - h(x)).toBeLessThanOrEqual(2);
      if (k) expect(v).toBeLessThanOrEqual(z[k - 1]! + 1e-9);
    });
  });

  it('glatt: keine Stufe, Neigung und Krümmung begrenzt (Stufe für Stufe sprang sie um einen Block)', () => {
    const d = 0.05;
    const z = samples((s) => slope.at(s), L, d);
    const s = slopeSteps(z);
    expect(s.step / d).toBeLessThan(1.2); // Blöcke je Feld
    expect(s.jerk / (d * d)).toBeLessThan(2.5); // Blöcke je Feld²
    // dieselbe Treppe Stufe für Stufe (Feld für Feld gelesen): ein Sprung um einen Block
    const raw = slopeSteps(samples((t) => h(Math.round(t)), L, d));
    expect(raw.step).toBe(1);
  });

  it('eine gleichmäßige Treppe wird eine gleichmäßige Rampe: in der Mitte fast gerade', () => {
    const even = [8, 7, 6, 5, 4, 3, 2, 1, 0, 0, 0, 0];
    const c = east(even.length - 1);
    const f = stairSlope(c, (x) => stairs(even)(x));
    const d = 0.05;
    const mid = samples((s) => f.at(s), c.length, d).slice(Math.round(3 / d), Math.round(7 / d));
    const k = mid.slice(1).map((v, i) => (v - mid[i]!) / d);
    expect(Math.max(...k) - Math.min(...k)).toBeLessThan(0.05);
    expect(k[0]).toBeCloseTo(-1, 1);
  });

  it('ohne Stufe eben auf der Höhe des Startfelds', () => {
    const flat = stairSlope(east(6), () => 3);
    expect(flat.at(0)).toBe(3);
    expect(flat.at(2.5)).toBe(3);
    expect(flat.at(6)).toBe(3);
  });

  it('ein kurzer Landeplatz: das Mittel wird schmaler, die Enden bleiben genau, nie in einer Stufe', () => {
    const short = [5, 5, 5, 4, 3, 2];
    const c = east(short.length - 1);
    const f = stairSlope(c, (x) => stairs(short)(x));
    expect(f.at(c.length)).toBe(2);
    expect(f.at(0)).toBe(5);
    for (let s = 0; s <= c.length; s += 0.02)
      expect(f.at(s)).toBeGreaterThanOrEqual(stairs(short)(Math.round(s)) - 1e-9);
  });
});

describe('slopeSteps', () => {
  it('größter Schritt und größte Änderung des Schritts, Winkel über ±π hinweg', () => {
    expect(slopeSteps([0, 1, 3, 3])).toEqual({ step: 2, jerk: 2 });
    expect(slopeSteps([5])).toEqual({ step: 0, jerk: 0 });
    const a = slopeSteps([Math.PI - 0.1, -Math.PI + 0.1], true);
    expect(a.step).toBeCloseTo(0.2, 12);
  });
});
