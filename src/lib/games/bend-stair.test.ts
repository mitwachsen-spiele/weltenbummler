// Eine Treppe auf dem Bogen (bend-stair.ts, #175 Aufgabe D4): Glätten mit festen Stücken, freie Felder, Tempo je Feld
import { describe, expect, it } from 'vitest';
import { CRAWL_LOW, bendStair, denseAt, paceOf, type StairGround } from './bend-stair';
import { SLOW } from './ramp';
import { PROBE } from './bend';
import { cellsAlong, roundPath } from './curve';
import { wrap } from './facing';

/** Treppe: 12 Felder nach Osten, dann 12 nach Süden */
const L: [number, number][] = [
  ...Array.from({ length: 12 }, (_, i): [number, number] => [i, 0]),
  ...Array.from({ length: 12 }, (_, i): [number, number] => [11, i + 1]),
];
const open: StairGround = { fixed: () => false, free: () => true, step: () => true };
/** engster Halbmesser des Bogens */
const tightest = (c: { length: number; at(s: number): { yaw: number } }) => {
  let k = 0;
  for (let s = PROBE; s <= c.length; s += PROBE) k = Math.max(k, Math.abs(wrap(c.at(s).yaw - c.at(s - PROBE).yaw)));
  return PROBE / k;
};

describe('Treppe auf dem Bogen (bend-stair.ts)', () => {
  it('frei: weit gerundet, beginnt und endet auf den Enden der Treppe, Felder je ein Schritt', () => {
    const laid = bendStair(L, open)!;
    expect(laid.path[0]).toEqual([0, 0]);
    expect(laid.path.at(-1)).toEqual([11, 12]);
    for (let i = 1; i < laid.path.length; i++) {
      const [a, b] = [laid.path[i - 1]!, laid.path[i]!];
      expect(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])).toBe(1);
    }
    expect(tightest(laid.curve)).toBeGreaterThan(2);
    expect(bendStair([[0, 0]], open)).toBeUndefined();
  });

  it('nur auf der Treppe (kein Feld daneben frei): genau auf ihren Feldern, die Ecke eng', () => {
    const laid = bendStair(L, { ...open, free: () => false })!;
    const stair = new Set(L.map((p) => p.join()));
    expect(laid.path.every((p) => stair.has(p.join()))).toBe(true);
    expect(tightest(laid.curve)).toBeLessThan(1.5);
  });

  it('ein fester Punkt bleibt auf seinem Feld; ein Schritt, der nicht geht, kommt nicht vor', () => {
    const near = (laid: NonNullable<ReturnType<typeof bendStair>>) => {
      let best = Infinity;
      for (let s = 0; s <= laid.curve.length; s += 0.05) {
        const q = laid.curve.at(s);
        best = Math.min(best, Math.hypot(q.x - 11, q.y));
      }
      return best;
    };
    // die Ecke fest: Der Bogen kommt ihr viel näher als frei (dort rundet er weit)
    expect(near(bendStair(L, { ...open, fixed: (i) => i === 11 })!)).toBeLessThan(0.6);
    expect(near(bendStair(L, open)!)).toBeGreaterThan(2);
    const noDiag = bendStair(L, { ...open, step: (a, b) => !(a[0] === 10 && b[1] === 1) })!;
    for (let i = 1; i < noDiag.path.length; i++)
      expect(noDiag.path[i - 1]![0] === 10 && noDiag.path[i]![1] === 1).toBe(false);
  });

  it('Tempo je Feld: in engen Bögen langsamer, an sehr engen tiefer (nie unter CRAWL_LOW), nah am Halt nur, was fehlt', () => {
    // eine enge Ecke (Halbmesser 0,4), die Felder darunter wie `cellsAlong`
    const curve = roundPath(L, 0.4);
    const tight = { curve, arcs: cellsAlong(curve).arcs };
    const p = paceOf(tight, 1, 2.4);
    expect(p.seen.length).toBe(tight.arcs.length);
    expect(p.slow!.at.length).toBeGreaterThan(0);
    expect(p.slow!.low!.some((l) => l < SLOW)).toBe(true);
    expect(Math.min(...p.slow!.low!)).toBeGreaterThanOrEqual(CRAWL_LOW);
    expect(p.slow!.width).toBe(5);
    // weit gerundet: keine tieferen Stellen
    const wide = paceOf(bendStair(L, open)!, 1, 2.4, 3);
    expect(wide.slow?.low).toBeUndefined();
    // sanft anfahren über die ganze Strecke: keine Stelle mehr nötig
    const eased = paceOf(tight, 1, 2.4, 5, 100);
    expect(eased.slow?.at.length ?? 0).toBeLessThan(p.slow!.at.length);
  });

  it('eine Runde mehrmals gelegt (`period`): Felder dürfen sich wiederholen, jede Runde gleich geglättet; `more` meldet weitere Stellen', () => {
    // ein Quadrat 8 × 8 (28 Felder), dreimal und zurück zum Anfang
    const ring: [number, number][] = [
      ...Array.from({ length: 7 }, (_, i): [number, number] => [i, 0]),
      ...Array.from({ length: 7 }, (_, i): [number, number] => [7, i]),
      ...Array.from({ length: 7 }, (_, i): [number, number] => [7 - i, 7]),
      ...Array.from({ length: 7 }, (_, i): [number, number] => [0, 7 - i]),
    ];
    const n = ring.length;
    const g = [...ring, ...ring, ...ring, ring[0]!];
    // ohne `period` gelten die wiederholten Felder als doppelt: So passt keine Linie
    expect(bendStair(g, open)).toBeUndefined();
    const laps = bendStair(g, { ...open, period: n })!;
    expect(tightest(laps.curve)).toBeGreaterThan(0.5); // jede Ecke gerundet
    // die mittlere Runde: am Anfang und eine Runde später führt der Bogen gleich nah an der Ecke [0, 0] vorbei
    const per = laps.curve.length / (g.length - 1);
    const nearest = (c: typeof laps.curve, from: number) => {
      let best = Infinity;
      for (let s = from - 6; s <= from + 6; s += 0.01) best = Math.min(best, Math.hypot(c.at(s).x, c.at(s).y));
      return best;
    };
    expect(Math.abs(nearest(laps.curve, n * per) - nearest(laps.curve, 2 * n * per))).toBeLessThan(0.02);
    // `more`: eine Stelle, die immer klemmt (die Ecke soll näher), macht das Fenster dort schmal, in jeder Runde
    const far = nearest(laps.curve, n * per);
    const pinned = bendStair(g, { ...open, period: n, more: (pts) => (Math.hypot(...pts[n]!) > far / 2 ? [n] : []) })!;
    const per2 = pinned.curve.length / (g.length - 1);
    expect(nearest(pinned.curve, n * per2)).toBeLessThan(far);
    expect(Math.abs(nearest(pinned.curve, n * per2) - nearest(pinned.curve, 2 * n * per2))).toBeLessThan(0.02);
  });

  it('denseAt: zwischen zwei Stellen im Abstand von zwei Feldern eine mehr', () => {
    expect(denseAt([2, 4, 8, 10, 11])).toEqual([2, 3, 4, 8, 9, 10, 11]);
    expect(denseAt([])).toEqual([]);
  });
});
