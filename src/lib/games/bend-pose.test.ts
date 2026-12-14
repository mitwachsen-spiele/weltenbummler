// Lage im Bild auf dem Bogen einer Strecke (bend-pose.ts, #175 Aufgabe D4)
import { describe, expect, it } from 'vitest';
import { heightUnder, poseOnBend } from './bend-pose';
import { roundPath } from './curve';
import type { Bend } from './bend';

const curve = roundPath(
  [
    [0, 0],
    [10, 0],
    [10, 10],
  ],
  3,
);
/** je Feld der Strecke die Stelle: gleichmäßig über den Bogen */
const bend: Bend = { curve, arcs: Array.from({ length: 21 }, (_, i) => (curve.length * i) / 20) };

describe('Lage auf dem Bogen (bend-pose.ts)', () => {
  it('vorwärts: genau auf dem Bogen, Kurs und Blick in Fahrtrichtung', () => {
    const a = poseOnBend(bend, 0);
    expect(a).toEqual({ x: 0, y: 0, yaw: 0, dir: 'e' });
    const end = poseOnBend(bend, 20);
    expect(end.x).toBeCloseTo(10);
    expect(end.y).toBeCloseTo(10);
    expect(end.yaw).toBeCloseTo(Math.PI / 2);
    expect(end.dir).toBe('s');
    const mid = poseOnBend(bend, 10);
    const q = curve.at(curve.length / 2);
    expect(mid.x).toBeCloseTo(q.x);
    expect(mid.yaw).toBeCloseTo(q.yaw);
  });

  it('rückwärts: vom Ende her, der Kurs zum Anfang des Bogens', () => {
    const b = poseOnBend(bend, 0, true);
    expect(b.x).toBeCloseTo(10);
    expect(b.y).toBeCloseTo(10);
    expect(b.yaw).toBeCloseTo(-Math.PI / 2);
    expect(b.dir).toBe('n');
    const e = poseOnBend(bend, 20, true);
    expect(e.x).toBeCloseTo(0);
    expect(Math.abs(e.yaw)).toBeCloseTo(Math.PI);
    expect(e.dir).toBe('w');
  });

  it('ein Stück voraus (das Zugtier), über das Ende hinaus geradeaus weiter', () => {
    const lead = poseOnBend(bend, 0, false, 1);
    expect(lead).toMatchObject({ y: 0, dir: 'e' });
    expect(lead.x).toBeCloseTo(1);
    const past = poseOnBend(bend, 20, false, 2);
    expect(past.x).toBeCloseTo(10);
    expect(past.y).toBeCloseTo(12);
    const home = poseOnBend(bend, 20, true, 1); // heim angekommen: voraus hinter dem Anfang
    expect(home.x).toBeCloseTo(-1);
    expect(home.dir).toBe('w');
  });

  it('die Blickrichtung in 2D wechselt mit Hysterese: erst deutlich nach 45°', () => {
    const dirs = Array.from({ length: 81 }, (_, i) => poseOnBend(bend, i / 4).dir);
    const change = dirs.indexOf('s');
    expect(change).toBeGreaterThan(0);
    const yaw = poseOnBend(bend, change / 4).yaw;
    expect(yaw).toBeGreaterThan(Math.PI / 4);
    expect(dirs.slice(change).every((d) => d === 's')).toBe(true);
  });
});

describe('Höhe unter einem Punkt (heightUnder)', () => {
  // Feld 0: Höhe 1, Feld 1: Höhe 2 (eine Stufe), Feld 2: Höhe 5 (eine Wand), Feld -1: Höhe 0 (tiefer)
  const h = (x: number) => ({ [-1]: 0, 0: 1, 1: 2, 2: 5 })[x] ?? 0;
  it('mitten im Feld seine Höhe, vor einer Stufe hinauf weich bis zu ihr, nie hinab, nie an eine Wand', () => {
    expect(heightUnder(h, 0, 0)).toBe(1);
    expect(heightUnder(h, 0.1, 0)).toBe(1); // noch nicht am Rand
    expect(heightUnder(h, 0.35, 0)).toBeGreaterThan(1);
    expect(heightUnder(h, 0.35, 0)).toBeLessThan(2);
    expect(heightUnder(h, 0.4999, 0)).toBeCloseTo(2, 3); // am Rand die Höhe der Stufe
    expect(heightUnder(h, 0.5001, 0)).toBeCloseTo(2, 3); // dahinter auf ihr: ohne Sprung
    expect(heightUnder(h, -0.45, 0)).toBe(1); // zum tieferen Nachbarn bleibt es oben
    expect(heightUnder(h, 1.45, 0)).toBe(2); // die Wand dahinter zählt nicht
    let last = heightUnder(h, 0, 0);
    for (let x = 0; x <= 1; x += 0.01) {
      const z = heightUnder(h, x, 0);
      expect(z).toBeGreaterThanOrEqual(last - 1e-9); // stetig hinauf
      expect(z - last).toBeLessThan(0.1);
      last = z;
    }
  });
});
