// Sanft anfahren und ankommen (#96, Aufgabe 19 „Ballon geschmeidig“): `ramp`, `rampTicks`, `seenRest`, `gait`; langsame
// Stellen unterwegs (#125 Aufgabe 3, das Topfboot): `dip`.
import { describe, expect, it } from 'vitest';
import { CRAWL, GAIT, SLOW, arriveRamp, brake, dip, gait, ramp, rampTicks, seenRest } from './ramp';

describe('ramp: sanft anfahren und ankommen', () => {
  it('am Start und am Ziel langsam, dazwischen voll, weich und gleich an beiden Enden; ohne `ease` immer voll', () => {
    expect(ramp(0, 100, 10)).toBeCloseTo(CRAWL);
    expect(ramp(100, 100, 10)).toBeCloseTo(CRAWL);
    expect(ramp(50, 100, 10)).toBe(1);
    expect(ramp(3, 100, 10)).toBeCloseTo(ramp(97, 100, 10));
    expect(ramp(97, 100, 10, true)).toBeCloseTo(arriveRamp(3, 10)); // mit `even` bremst es gleichmäßig (#210 J1)
    expect(ramp(3, 100, 10, true)).toBeCloseTo(ramp(3, 100, 10)); // angefahren wird gleich
    expect(ramp(0, 100, undefined)).toBe(1);
    expect(ramp(0, 100, 0)).toBe(1);
    for (let p = 0; p < 10; p += 0.5) {
      expect(ramp(p + 0.5, 100, 10)).toBeGreaterThanOrEqual(ramp(p, 100, 10));
      expect(ramp(p + 0.5, 100, 10) - ramp(p, 100, 10)).toBeLessThan(0.1); // kein Ruck beim Anfahren
      expect(ramp(100 - p - 0.5, 100, 10, true)).toBeGreaterThanOrEqual(ramp(100 - p, 100, 10, true));
    }
  });

  it('arriveRamp (#210 J1): gleichmäßig bremsen, ohne Kriechen am Ende, je Takt kein Ruck', () => {
    expect(arriveRamp(0, 5)).toBeCloseTo(CRAWL);
    expect(arriveRamp(5, 5)).toBe(1);
    expect(arriveRamp(9, 5)).toBe(1);
    expect(arriveRamp(0, undefined)).toBe(1);
    // Tempo² sinkt mit dem Weg gleichmäßig: das Tempo fällt je Zeit gleich stark (wie eine feste Bremse)
    const sq = (r: number) => arriveRamp(r, 5) ** 2;
    expect(sq(4) - sq(3)).toBeCloseTo(sq(2) - sq(1));
    // wie die Engine fährt (je Takt `speed · ramp`), der Zug mit 0,8 Feldern je Takt über `ease` 5: vorher (wie
    // `smoothstep` über den Weg) 11 Takte langsamer als halb so schnell, jetzt höchstens 4, und je Takt fällt das
    // Tempo höchstens um 0,1 des vollen Tempos (kein Ruck)
    const drive = (f: (rest: number) => number) => {
      let [pos, slow, drop, last] = [0, 0, 0, 1];
      while (pos < 40) {
        const r = f(40 - pos);
        drop = Math.max(drop, last - r);
        last = r;
        if (r < 0.5) slow++;
        pos = 40 - pos - 0.8 * r < 1e-6 ? 40 : pos + 0.8 * r;
      }
      return { slow, drop };
    };
    const smooth = (rest: number) => {
      const d = Math.min(1, rest / 5);
      return CRAWL + (1 - CRAWL) * d * d * (3 - 2 * d);
    };
    expect(drive(smooth).slow).toBe(11);
    expect(drive((rest) => ramp(100 - rest, 100, 5)).slow).toBe(11); // ohne `even` wie bisher
    const now = drive((rest) => ramp(100 - rest, 100, 5, true));
    expect(now.slow).toBeLessThanOrEqual(4);
    expect(now.drop).toBeLessThan(0.1);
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

  it('seenRest und gait: sichtbare Restlänge; je Feld so schnell, dass es im Bild gleichmäßig fährt', () => {
    const seen = [0, 1, 1.5, 2, 3]; // zwei Felder im Bild nur halb so lang
    expect(seenRest(seen, 0)).toBe(3);
    expect(seenRest(seen, 1.5)).toBeCloseTo(1.75);
    expect(seenRest(seen, 4)).toBe(0);
    expect(gait(seen, 0)).toBeCloseTo(0.75); // Mittel 0,75 je Feld, hier 1: langsamer über die Felder
    expect(gait(seen, 1.2)).toBeCloseTo(1.5); // hier 0,5: schneller
    expect(gait(seen, 4)).toBeCloseTo(0.75); // am Ziel das letzte Feld
    // im Bild gleichmäßig: Felder je Takt × Länge im Bild je Feld ist überall gleich
    for (const p of [0.5, 1.5, 2.5, 3.5]) {
      const i = Math.floor(p);
      expect(gait(seen, p) * (seen[i + 1]! - seen[i]!)).toBeCloseTo(0.75);
    }
    // höchstens um `GAIT`, ohne Länge im Bild gar nicht
    expect(gait([0, 0.01, 2], 0)).toBe(GAIT);
    expect(gait([0, 0.01, 0.02, 3], 2)).toBe(1 / GAIT);
    expect(gait([0, 0, 0], 0)).toBe(1);
    expect(gait([0], 0)).toBe(1);
    expect(gait(undefined, 3)).toBe(1);
  });
});

describe('brake: sanft ankommen und Langsamer an engen Stellen zählen nicht doppelt (#187 E1)', () => {
  it('das Langsamere gilt, nicht beides malgenommen', () => {
    expect(brake(1, 1)).toBe(1);
    expect(brake(1, SLOW)).toBe(SLOW);
    expect(brake(CRAWL, 1)).toBe(CRAWL);
    // am Ziel nach einer engen Kurve: nie langsamer als `CRAWL` (vorher CRAWL · SLOW, der Zug kroch in den Bahnhof)
    expect(brake(ramp(20, 20, 5), dip(20, [18], 5))).toBeCloseTo(CRAWL);
    expect(brake(ramp(20, 20, 5), dip(20, [18], 5))).toBeGreaterThan(ramp(20, 20, 5) * dip(20, [18], 5));
  });
});

describe('dip: langsame Stellen unterwegs', () => {
  it('an jeder Stelle `SLOW`, weich davor und danach, außerhalb voll; ohne Stellen immer voll; nie ganz still', () => {
    expect(dip(20, [20, 40], 5)).toBeCloseTo(SLOW);
    expect(dip(40, [20, 40], 5)).toBeCloseTo(SLOW);
    expect(dip(30, [20, 40], 5)).toBe(1);
    expect(dip(15, [20, 40], 5)).toBe(1);
    expect(dip(17, [20], 5)).toBeCloseTo(dip(23, [20], 5));
    // je Stelle so tief (#175 Aufgabe D4), sonst SLOW
    expect(dip(20, [20, 40], 5, [0.2, 0.3])).toBeCloseTo(0.2);
    expect(dip(40, [20, 40], 5, [0.2])).toBeCloseTo(SLOW);
    expect(dip(22, [20], 5, [0.2])).toBeLessThan(dip(22, [20], 5));
    expect(dip(20, undefined, 5)).toBe(1);
    expect(dip(20, [], 5)).toBe(1);
    expect(dip(20, [20], 0)).toBe(1);
    expect(SLOW).toBeGreaterThan(0);
    for (let p = 15; p < 20; p += 0.25) {
      expect(dip(p + 0.25, [20], 5)).toBeLessThanOrEqual(dip(p, [20], 5));
      expect(dip(p, [20], 5) - dip(p + 0.25, [20], 5)).toBeLessThan(0.06); // kein Ruck
    }
  });
});
