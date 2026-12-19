// Sanft an einem Halt unterwegs (#147 Aufgabe 9): davor weich langsamer bis `CRAWL`, danach weich wieder an
import { describe, expect, it } from 'vitest';
import { holdRamp } from './hold-ramp';
import { CRAWL, arriveRamp, ramp } from './ramp';

describe('holdRamp', () => {
  it('sanft am Halt unterwegs (`holdRamp`): davor weich bis `CRAWL`, danach weich wieder an; ohne `ease` immer 1', () => {
    expect(holdRamp(10, 30, undefined, 8)).toBe(1);
    expect(holdRamp(30, 30, undefined, 8)).toBeCloseTo(CRAWL);
    expect(holdRamp(26, 30, undefined, 8)).toBeCloseTo(ramp(4, Infinity, 8));
    expect(holdRamp(30, undefined, 30, 8)).toBeCloseTo(CRAWL);
    expect(holdRamp(50, undefined, 30, 8)).toBe(1);
    expect(holdRamp(29, 30, 20, 8)).toBeCloseTo(Math.min(ramp(1, Infinity, 8), ramp(9, Infinity, 8)));
    expect(holdRamp(30, 30, undefined, undefined)).toBe(1);
    expect(holdRamp(30, 30, undefined, 0)).toBe(1);
    // mit `even` (#210 J1, der Zug): davor gleichmäßig wie am Ziel, danach weich wie bisher
    expect(holdRamp(26, 30, undefined, 8, true)).toBeCloseTo(arriveRamp(4, 8));
    expect(holdRamp(30, 30, undefined, 8, true)).toBeCloseTo(CRAWL);
    expect(holdRamp(31, undefined, 30, 8, true)).toBeCloseTo(holdRamp(31, undefined, 30, 8));
    for (let p = 22; p < 30; p += 0.25) {
      expect(holdRamp(p + 0.25, 30, undefined, 8)).toBeLessThanOrEqual(holdRamp(p, 30, undefined, 8));
      expect(holdRamp(p, 30, undefined, 8) - holdRamp(p + 0.25, 30, undefined, 8)).toBeLessThan(0.06); // kein Ruck
    }
  });
});
