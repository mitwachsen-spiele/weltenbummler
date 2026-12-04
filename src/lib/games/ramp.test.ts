// Sanft anfahren und ankommen (#96, Aufgabe 19 „Ballon geschmeidig“): `ramp`, `rampBack`, `rampTicks`.
import { describe, expect, it } from 'vitest';
import { CRAWL, ramp, rampBack, rampTicks } from './ramp';

describe('ramp: sanft anfahren und ankommen', () => {
  it('am Start und am Ziel langsam, dazwischen voll, weich und gleich an beiden Enden; ohne `ease` immer voll', () => {
    expect(ramp(0, 100, 10)).toBeCloseTo(CRAWL);
    expect(ramp(100, 100, 10)).toBeCloseTo(CRAWL);
    expect(ramp(50, 100, 10)).toBe(1);
    expect(ramp(3, 100, 10)).toBeCloseTo(ramp(97, 100, 10));
    expect(ramp(0, 100, undefined)).toBe(1);
    expect(ramp(0, 100, 0)).toBe(1);
    for (let p = 0; p < 10; p += 0.5) {
      expect(ramp(p + 0.5, 100, 10)).toBeGreaterThanOrEqual(ramp(p, 100, 10));
      expect(ramp(p + 0.5, 100, 10) - ramp(p, 100, 10)).toBeLessThan(0.1); // kein Ruck
    }
  });

  it('rampBack findet den Fortschritt einen Takt zuvor; nie unter 0', () => {
    for (const p of [0, 0.4, 2, 7, 30, 95]) {
      const next = p + 0.7 * ramp(p, 100, 10);
      expect(rampBack(next, 100, 0.7, 10)).toBeCloseTo(p, 3);
    }
    expect(rampBack(0.05, 100, 0.7, 10)).toBe(0);
    expect(rampBack(10, 100, 0.7, undefined)).toBeCloseTo(9.3);
  });

  it('rampTicks: ohne `ease` Länge / Tempo, mit etwas länger; je Takt ändert sich das Tempo kaum', () => {
    expect(rampTicks(140, 0.7, undefined)).toBe(200);
    const eased = rampTicks(140, 0.7, 10);
    expect(eased).toBeGreaterThan(200);
    expect(eased).toBeLessThan(250); // je Ende gut 2 s länger
    let [pos, v] = [0, 0.7 * CRAWL];
    while (pos < 140) {
      const w = 0.7 * ramp(pos, 140, 10);
      expect(Math.abs(w - v)).toBeLessThan(0.7 * 0.15);
      v = w;
      pos += w;
    }
  });
});
