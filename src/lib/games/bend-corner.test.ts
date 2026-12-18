// Runde Ecken auf einer Treppe (bend-corner.ts, #197 H2, Gleis der Höhlenbahn)
import { describe, expect, it } from 'vitest';
import { CORNER_RADII, cornerLine, cornerMarks } from './bend-corner';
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

describe('cornerMarks', () => {
  it('Wegpunkte: Anfang, jede Ecke, jedes Ende eines festen Stücks, Ende; dazu die Ecken allein', () => {
    const g = stair(['e', 6], ['s', 6], ['e', 6]);
    expect(cornerMarks(g, loose)).toEqual({ marks: [0, 6, 12, 18], corners: [6, 12] });
    // fest die ersten drei Felder: Ihr Ende ist ein Wegpunkt (dort beginnt der Bogen frühestens)
    expect(cornerMarks(g, (i) => i < 3).marks).toEqual([0, 2, 6, 12, 18]);
  });
});

describe('cornerLine', () => {
  it('jede Ecke ein Kreisbogen, so weit wie die Geraden es zulassen: lang und frei der erste Schritt', () => {
    const laid = cornerLine(stair(['e', 12], ['s', 12]), none, loose)!;
    expect(tightest(laid.curve)).toBeGreaterThan(CORNER_RADII[0] * 0.9);
    expect(laid.path[0]).toEqual([0, 0]);
    expect(laid.path.at(-1)).toEqual([12, 12]);
  });

  it('zwei Ecken 6 Felder auseinander: zwei Bögen von 3 Feldern, die Gerade dazwischen geteilt', () => {
    const laid = cornerLine(stair(['e', 8], ['s', 6], ['e', 8]), none, loose)!;
    const r = tightest(laid.curve);
    expect(r).toBeGreaterThan(2.75); // `tightest` misst Bögen aus Punkten je 0,4 Felder etwas enger
    expect(r).toBeLessThan(3.2);
  });

  it('wo es klemmt, wird die nächste Ecke Schritt für Schritt enger, je Durchgang höchstens einen Schritt', () => {
    const g = stair(['e', 10], ['s', 10]);
    const seen: number[] = [];
    // zwei Stellen klemmen an der Ecke, solange ihr Bogen weiter als 3 Felder ist
    const faults: Faults = (_, curve) => {
      seen.push(tightest(curve));
      return tightest(curve) > 3.2 ? [9, 11] : [];
    };
    const laid = cornerLine(g, faults, loose)!;
    // 6, 5, 4, 3.5, 3: kein Schritt übersprungen, obwohl zwei Stellen klemmen
    expect(seen.length).toBe(5);
    expect(tightest(laid.curve)).toBeGreaterThan(2.75);
  });

  it('nie enger als der letzte Schritt: klemmt es dann noch, passt die Linie nicht', () => {
    expect(cornerLine(stair(['e', 10], ['s', 10]), () => [10], loose)).toBeUndefined();
    expect(cornerLine([[0, 0]], none, loose)).toBeUndefined();
  });

  it('eine Ecke auf einem festen Feld: keine Linie (dort gäbe es nur einen Knick), daneben fest geht', () => {
    const g = stair(['e', 10], ['s', 10]);
    expect(cornerLine(g, none, (i) => i === 10)).toBeUndefined();
    // etwa das letzte Feld des Gangs in der Grotte, wenn die Trasse genau dort abbiegt
    expect(cornerLine(g, none, (i) => i <= 10)).toBeUndefined();
    const laid = cornerLine(g, none, (i) => i <= 7)!;
    expect(tightest(laid.curve)).toBeGreaterThan(2.75);
  });

  it('`cap` begrenzt eine Ecke (etwa bis zur nächsten Stufe), die anderen bleiben weit', () => {
    const g = stair(['e', 12], ['s', 12], ['e', 12]);
    const capped = cornerLine(g, none, loose, (i) => (i === 24 ? 3 : Infinity))!;
    expect(tightest(capped.curve)).toBeGreaterThan(2.75);
    expect(tightest(capped.curve)).toBeLessThan(3.2);
    // unter dem letzten Schritt gibt es nichts: Dann gilt der letzte Schritt
    const tiny = cornerLine(g, none, loose, () => 1)!;
    expect(tightest(tiny.curve)).toBeGreaterThan(CORNER_RADII.at(-1)! * 0.9);
  });
});
