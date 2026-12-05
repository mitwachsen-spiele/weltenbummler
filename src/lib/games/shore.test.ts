// Runde Ufer (#96, Aufgabe 16 „Feinere Lava“): Ecken werden nur gefüllt, wo zwei gleiche Ränder um ein Eck stehen und
// schräg dahinter kein Boden liegt; der Bogen liegt ganz im Feld, im Abstand des Halbmessers um seine Mitte; der Abstand
// zum Ufer ist an jeder Kante zu Rand 0, in der Mitte offener Flächen 1 und an der Kante zweier Böden gleich, von
// welchem Feld aus auch gerechnet.
import { describe, expect, it } from 'vitest';
import {
  FILLET_R,
  filletArc,
  filletCentre,
  fillets,
  localFillets,
  shoreDistance,
  type Around,
  type Fillet,
} from './shore';

/** Nachbarn aus einer kleinen Karte um das Feld (Mitte 1, 1): `.` Boden, Buchstabe Rand dieser Art, `_` nichts */
function aroundOf(rows: readonly string[]): Around {
  const at = (dx: number, dy: number) => rows[1 + dy]?.[1 + dx] ?? '_';
  return {
    open: (dx, dy) => at(dx, dy) === '.',
    rim: (dx, dy) => (/[a-z]/.test(at(dx, dy)) ? at(dx, dy) : null),
  };
}

describe('Runde Ufer: gefüllte Ecken', () => {
  it('füllt ein Eck zwischen zwei gleichen Rändern, schräg dahinter kein Boden', () => {
    const fs = fillets(10, 20, aroundOf(['bb.', 'b..', '...']));
    expect(fs).toEqual([{ k: [10, 20], s: [-1, -1], r: FILLET_R }]);
  });

  it('kein Eck bei verschiedenem Rand, offenem Feld daneben oder Boden schräg dahinter', () => {
    expect(fillets(0, 0, aroundOf(['ab.', 'a..', '...']))).toEqual([]); // Rand anders hoch oder anders
    expect(fillets(0, 0, aroundOf(['.b.', 'b..', '...']))).toEqual([]); // schräg dahinter Boden: dort fließt es weiter
    expect(fillets(0, 0, aroundOf(['b..', '...', '...']))).toEqual([]); // eine Seite offen
    expect(fillets(0, 0, aroundOf(['___', '_._', '___']))).toEqual([]); // ringsum nichts, an dem gefüllt wird
  });

  it('ein Feld ganz in Rand bekommt alle vier Ecken, je in die richtige Richtung', () => {
    const fs = fillets(3, 4, aroundOf(['aaa', 'a.a', 'aaa']), 0.4);
    expect(fs.map((f) => [f.k, f.s])).toEqual([
      [
        [3, 4],
        [-1, -1],
      ],
      [
        [4, 4],
        [1, -1],
      ],
      [
        [3, 5],
        [-1, 1],
      ],
      [
        [4, 5],
        [1, 1],
      ],
    ]);
    for (const f of fs) {
      // Mitte des Bogens im Feld, um den Halbmesser vom Eck weg
      const [ox, oy] = filletCentre(f);
      expect(Math.abs(ox - f.k[0])).toBeCloseTo(0.4);
      expect(Math.abs(oy - f.k[1])).toBeCloseTo(0.4);
      expect(ox > 3 && ox < 4 && oy > 4 && oy < 5).toBe(true);
    }
  });

  it('der Bogen läuft von Kante zu Kante, jeder Punkt im Halbmesser um die Mitte und im Feld', () => {
    for (const s of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      const f: Fillet = { k: [5 + (s[0] > 0 ? 1 : 0), 7 + (s[1] > 0 ? 1 : 0)], s, r: FILLET_R };
      const arc = filletArc(f, 8);
      expect(arc).toHaveLength(9);
      const [ox, oy] = filletCentre(f);
      // Anfang auf der Kante des Ecks quer (y = k.y), Ende auf der Kante längs (x = k.x)
      expect(arc[0]![1]).toBeCloseTo(f.k[1]);
      expect(arc[8]![0]).toBeCloseTo(f.k[0]);
      for (const [x, y] of arc) {
        expect(Math.hypot(x - ox, y - oy)).toBeCloseTo(FILLET_R);
        expect(x >= 5 - 1e-9 && x <= 6 + 1e-9 && y >= 7 - 1e-9 && y <= 8 + 1e-9).toBe(true);
      }
    }
    expect(filletArc({ k: [0, 0], s: [-1, -1], r: 1 })).toHaveLength(7); // sechs Stücke ohne Angabe
  });
});

describe('Runde Ufer: Abstand zum Ufer', () => {
  it('offen ringsum: überall 1 (weiter weg zählt nicht)', () => {
    const open = aroundOf(['...', '...', '...']).open;
    for (const [u, v] of [
      [0, 0],
      [0.5, 0.5],
      [1, 1],
    ] as const)
      expect(shoreDistance(u, v, open)).toBe(1);
  });

  it('gerade Kanten zu Rand: Abstand bis zur Kante; schräge Ecke: bis zum Eck', () => {
    const open = aroundOf(['aaa', 'a..', 'a..']).open;
    expect(shoreDistance(0, 0.5, open)).toBe(0);
    expect(shoreDistance(0.3, 0.6, open)).toBeCloseTo(0.3);
    expect(shoreDistance(0.6, 0.2, open)).toBeCloseTo(0.2);
    const corner = aroundOf(['a..', '...', '...']).open; // nur schräg links hinten Rand
    expect(shoreDistance(0.3, 0.4, corner)).toBeCloseTo(0.5);
    expect(shoreDistance(0, 0, corner)).toBe(0);
    const right = aroundOf(['...', '..a', '..a']).open;
    expect(shoreDistance(0.9, 0.5, right)).toBeCloseTo(0.1);
    const below = aroundOf(['...', '...', 'aaa']).open;
    expect(shoreDistance(0.5, 0.75, below)).toBeCloseTo(0.25);
  });

  it('runde Ecke: 0 auf dem Bogen, davor wächst der Abstand; daneben zählt sie nicht', () => {
    const around = aroundOf(['aa.', 'a..', '...']);
    const fs = localFillets(fillets(8, 9, around), 8, 9);
    expect(fs).toEqual([{ k: [0, 0], s: [-1, -1], r: FILLET_R }]);
    const r = FILLET_R;
    const onArc = r - r * Math.SQRT1_2; // auf der Diagonale
    expect(shoreDistance(onArc, onArc, around.open, fs)).toBeCloseTo(0);
    expect(shoreDistance(0.1, 0.1, around.open, fs)).toBe(0); // im gefüllten Eck: Rand
    const near = shoreDistance(0.3, 0.3, around.open, fs);
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(0.3); // näher als ohne Bogen (dort 0,3 bis zur Kante)
    expect(shoreDistance(0.5, 0.5, around.open, fs)).toBeCloseTo(FILLET_R); // in der Mitte des Bogens
    // weit vom Eck auf der anderen Seite der Mitte: die Kante ist näher als der Bogen
    expect(shoreDistance(0.05, 0.9, around.open, fs)).toBeCloseTo(0.05);
  });

  it('an der Kante zweier Böden derselbe Abstand, von beiden Feldern aus gerechnet', () => {
    // zwei Felder Boden nebeneinander, darüber Rand: der Abstand an der gemeinsamen Kante stimmt überein
    const left = aroundOf(['aaa', 'a..', 'a..']).open;
    const right = aroundOf(['aaa', '...', '...']).open;
    for (const v of [0, 0.2, 0.5, 0.9]) expect(shoreDistance(1, v, left)).toBeCloseTo(shoreDistance(0, v, right));
  });

  it('Lagen der Ecken relativ zum Feld', () => {
    const f: Fillet = { k: [12, 7], s: [1, -1], r: 0.5 };
    expect(localFillets([f], 11, 7)).toEqual([{ k: [1, 0], s: [1, -1], r: 0.5 }]);
  });
});
