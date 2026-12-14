// Feld für Feld im Bild (#75; seit #175 D7 nur noch linear von Feld zu Feld, für reduzierte Bewegung und als Ersatz
// ohne Bogen): Lage, Blick je Feldschritt, rückwärts, Schleife, über das Ende hinaus.
import { describe, expect, it } from 'vitest';
import { type Spot } from './flight';
import { rollAt } from './track';

/** Ein L: drei Felder nach Osten, dann drei nach Süden (Ecke bei 3, 0) */
const L: Spot[] = [
  [0, 0],
  [1, 0],
  [2, 0],
  [3, 0],
  [3, 1],
  [3, 2],
  [3, 3],
];

describe('Feld für Feld im Bild (#75, #175 D7)', () => {
  it('linear von Feld zu Feld, Blick je Feldschritt', () => {
    for (const p of [0, 1, 2.5, 3, 3.5, 6]) {
      const g = rollAt(L, p);
      const i = Math.min(Math.floor(p), L.length - 2);
      const [a, b] = [L[i]!, L[i + 1]!];
      expect(g.x).toBeCloseTo(a[0] + (b[0] - a[0]) * (p - i), 9);
      expect(g.y).toBeCloseTo(a[1] + (b[1] - a[1]) * (p - i), 9);
      expect(g.dir).toBe(b[0] !== a[0] ? 'e' : 's');
      expect(Object.keys(g).sort()).toEqual(['dir', 'x', 'y']);
    }
  });

  it('rückwärts ist derselbe Weg umgedreht', () => {
    const g = rollAt(L, 1, { back: true });
    expect([g.x, g.y]).toEqual([3, 2]);
    expect(g.dir).toBe('n');
    expect(rollAt(L, 5.5, { back: true }).dir).toBe('w');
  });

  it('Schleife: ringsum ohne Naht, über das Ende hinaus weiter', () => {
    const loop: Spot[] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
      [0, 0],
    ];
    expect(rollAt(loop, 4, { loop: true })).toEqual(rollAt(loop, 0, { loop: true }));
    expect(rollAt(loop, 4).dir).toBe('n');
    expect(rollAt(loop, 5.5, { loop: true })).toEqual(rollAt(loop, 1.5, { loop: true }));
    expect(rollAt(loop, -0.5, { loop: true }).x).toBeCloseTo(0, 9);
    expect(rollAt(loop, -0.5, { loop: true }).y).toBeCloseTo(0.5, 9);
  });

  it('über das Ende einer Pendelstrecke hinaus geht es geradeaus weiter (dort läuft das Zugtier)', () => {
    const g = rollAt(L, L.length);
    expect(g.x).toBeCloseTo(3, 9);
    expect(g.y).toBeCloseTo(4, 9);
    expect(g.dir).toBe('s');
  });

  it('ohne Weg und mit einem Feld', () => {
    expect(rollAt([], 3)).toEqual({ x: 0, y: 0, dir: 's' });
    expect(rollAt([[4, 5]], 0)).toEqual({ x: 4, y: 5, dir: 's' });
  });
});
