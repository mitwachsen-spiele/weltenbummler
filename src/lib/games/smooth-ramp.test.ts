import { describe, expect, it } from 'vitest';
import { smoothRamp } from './smooth-ramp';

/** Proben der Kurve je `d` von 0 bis zum letzten Wert */
const samples = (f: (t: number) => number, n: number, d = 0.05) =>
  Array.from({ length: Math.round(n / d) + 1 }, (_, k) => f(k * d));
/** Steigungen zwischen den Proben */
const slopes = (s: readonly number[], d = 0.05) => s.slice(1).map((v, i) => (v - s[i]!) / d);

describe('smoothRamp', () => {
  // wie die Winkel des Drehkrans: je Feld ungleich weit, mal gar nicht
  const STEPPY = [0, 1, 1, 3, 3.5, 3.5, 6, 7, 7, 9, 10];

  it('trifft Anfang und Ende genau und bleibt außerhalb dort', () => {
    const f = smoothRamp(STEPPY, 3);
    expect(f(0)).toBe(0);
    expect(f(10)).toBe(10);
    expect(f(-2)).toBe(0);
    expect(f(12)).toBe(10);
    expect(f(1e-9)).toBeCloseTo(0, 6);
    expect(f(10 - 1e-9)).toBeCloseTo(10, 6);
  });

  it('eine Gerade bleibt genau dieselbe Gerade (auch an den Enden: punktgespiegelt)', () => {
    const line = Array.from({ length: 9 }, (_, i) => 2 + 0.5 * i);
    const f = smoothRamp(line, 4);
    for (let t = 0; t <= 8; t += 0.125) expect(f(t)).toBeCloseTo(2 + 0.5 * t, 9);
  });

  it('glättet die Treppe: die Steigung ändert sich stetig und schwankt viel weniger; steigt nie ab', () => {
    const raw = slopes(samples(smoothRamp(STEPPY, 0), 10));
    const s = slopes(samples(smoothRamp(STEPPY, 3), 10));
    expect(Math.min(...raw)).toBe(0); // linear gelesen steht sie streckenweise still
    expect(Math.min(...s)).toBeGreaterThan(0.4);
    expect(Math.max(...s)).toBeLessThan(1.6);
    expect(Math.max(...s) - Math.min(...s)).toBeLessThan((Math.max(...raw) - Math.min(...raw)) / 2);
    // keine Sprünge der Steigung zwischen zwei Proben (stetig)
    expect(Math.max(...s.slice(1).map((v, i) => Math.abs(v - s[i]!)))).toBeLessThan(0.05);
  });

  it('bleibt nah an den Werten (höchstens so weit, wie die Folge über die Breite wandert)', () => {
    const f = smoothRamp(STEPPY, 2);
    STEPPY.forEach((v, i) => expect(Math.abs(f(i) - v), `bei ${i}`).toBeLessThan(1.5));
  });

  it('Breite über die Länge hinaus wird auf die Länge begrenzt; ohne Breite die Linie selbst, mit einem Wert fest', () => {
    const f = smoothRamp([0, 2, 3], 10);
    expect(f(0)).toBe(0);
    expect(f(2)).toBe(3);
    expect(Number.isFinite(f(1))).toBe(true);
    expect(smoothRamp([4], 2)(3)).toBe(4);
    expect(smoothRamp([], 2)(1)).toBe(0);
    expect(smoothRamp([0, 2, 3], 0)(0.5)).toBe(1);
    expect(smoothRamp([0, 2, 3], 0)(5)).toBe(3);
  });
});
