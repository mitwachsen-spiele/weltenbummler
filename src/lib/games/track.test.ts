import { describe, expect, it } from 'vitest';
import { flightPath, wrap, type Spot } from './flight';
import { RAIL, SOFT, rollAt, type TrackOpts } from './track';

/** Proben längs des Wegs, je `d` Felder */
const samples = (path: readonly Spot[], o: TrackOpts = {}, d = 0.05) =>
  Array.from({ length: Math.round((path.length - 1) / d) + 1 }, (_, k) => rollAt(path, k * d, o));
/** Größter Sprung des Kurses zwischen zwei Proben */
const worstTurn = (r: ReturnType<typeof samples>) =>
  Math.max(...r.slice(1).map((g, i) => Math.abs(wrap(g.yaw! - r[i]!.yaw!))));
/** Größter Sprung der Lage zwischen zwei Proben */
const worstStep = (r: ReturnType<typeof samples>) =>
  Math.max(...r.slice(1).map((g, i) => Math.hypot(g.x - r[i]!.x, g.y - r[i]!.y)));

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
/** Eine Treppe 1:1 nach Südosten */
const STAIR = flightPath([
  [0, 0],
  [8, 8],
]);
/** Eine Schleife: ein Rechteck 4 × 3, das letzte Feld ist wieder das erste */
const LOOP: Spot[] = flightPath([
  [0, 0],
  [4, 0],
  [4, 3],
  [0, 3],
  [0, 0],
]);

describe('Glatte Fahrt auf Feldwegen (#75)', () => {
  it('auf gerader Strecke wie bisher: auf der Linie, Kurs und Blick längs', () => {
    for (const p of [0, 0.3, 1, 1.7, 2]) {
      const g = rollAt(L, p);
      expect(g.x).toBeCloseTo(p, 9);
      expect(g.y).toBeCloseTo(0, 9);
      expect(g.yaw).toBeCloseTo(0, 9);
      expect(g.dir).toBe('e');
    }
  });

  it('Start und Ziel genau auf ihren Feldern, hin wie rückwärts', () => {
    for (const width of [RAIL, SOFT])
      for (const back of [false, true]) {
        const [s, e] = [rollAt(L, 0, { width, back }), rollAt(L, L.length - 1, { width, back })];
        const [first, last] = back ? [L.at(-1)!, L[0]!] : [L[0]!, L.at(-1)!];
        expect([s.x, s.y]).toEqual(first);
        expect([e.x, e.y]).toEqual(last);
      }
  });

  it('rückwärts ist derselbe Weg umgedreht', () => {
    const rev = [...L].reverse();
    for (const p of [0, 0.4, 2.5, 3, 4.2, 6]) {
      const [a, b] = [rollAt(L, p, { back: true, width: SOFT }), rollAt(rev, p, { width: SOFT })];
      expect(a).toEqual(b);
    }
  });

  it('Schienen: im Eckfeld ein Viertelbogen, nah am gezeichneten Gleis, Kurs dreht stufenlos', () => {
    const g = rollAt(L, 3, { width: RAIL });
    // Mitte der Kurve: ein Achtel Feld in die Ecke hinein (das Gleis hat dort einen Viertelbogen um (2,5; 0,5))
    expect(g.x).toBeCloseTo(2.875, 9);
    expect(g.y).toBeCloseTo(0.125, 9);
    expect(g.yaw).toBeCloseTo(Math.PI / 4, 9);
    // nie mehr als 0,06 Felder neben dem Viertelbogen des Gleises (Radius 0,5 um die innere Ecke)
    const arc = samples(L, { width: RAIL }).slice(50, 71); // Fortschritt 2,5 … 3,5
    expect(Math.max(...arc.map((r) => Math.abs(Math.hypot(r.x - 2.5, r.y - 0.5) - 0.5)))).toBeLessThan(0.06);
    const all = samples(L, { width: RAIL });
    expect(worstTurn(all)).toBeLessThan(0.2); // 90° über ein Feld, in Proben je 0,05 Feld
    expect(worstStep(all)).toBeLessThan(0.06);
  });

  it('2D wechselt die Blickrichtung an einer Ecke genau einmal', () => {
    const dirs = samples(L, { width: RAIL }).map((g) => g.dir);
    expect(dirs.filter((d, i) => i > 0 && d !== dirs[i - 1]).length).toBe(1);
    expect([dirs[0], dirs.at(-1)]).toEqual(['e', 's']);
  });

  it('ohne Schienen wird eine Treppe 1:1 gerade: Kurs fest diagonal, 2D ohne Hin und Her', () => {
    const inner = samples(STAIR, { width: SOFT }).slice(20, -20);
    expect(Math.max(...inner.map((g) => Math.abs(g.yaw! - Math.PI / 4)))).toBeLessThan(1e-9);
    expect(Math.max(...inner.map((g) => Math.abs(g.x - g.y - 0.5)))).toBeLessThan(1e-9); // auf der Linie zwischen den Stufen
    expect(new Set(inner.map((g) => g.dir)).size).toBe(1);
    // nie mehr als ein halbes Feld neben einem Feld der Treppe
    const off = (g: { x: number; y: number }) => Math.min(...STAIR.map(([a, b]) => Math.hypot(g.x - a, g.y - b)));
    expect(Math.max(...samples(STAIR, { width: SOFT }).map(off))).toBeLessThanOrEqual(0.5 + 1e-9);
  });

  it('Schleife: ringsum ohne Naht, über das Ende hinaus weiter', () => {
    const len = LOOP.length - 1;
    for (const width of [RAIL, SOFT]) {
      const [a, b] = [rollAt(LOOP, 0, { loop: true, width }), rollAt(LOOP, len, { loop: true, width })];
      expect(b.x).toBeCloseTo(a.x, 9);
      expect(b.y).toBeCloseTo(a.y, 9);
      expect(wrap(b.yaw! - a.yaw!)).toBeCloseTo(0, 9);
      const c = rollAt(LOOP, len + 1.5, { loop: true, width });
      expect(c).toEqual(rollAt(LOOP, 1.5, { loop: true, width }));
      const before = rollAt(LOOP, -0.5, { loop: true, width });
      expect(before.x).toBeCloseTo(rollAt(LOOP, len - 0.5, { loop: true, width }).x, 9);
      expect(worstTurn(samples(LOOP, { loop: true, width }))).toBeLessThan(0.2);
    }
  });

  it('über das Ende einer Pendelstrecke hinaus geht es geradeaus weiter (dort läuft das Zugtier)', () => {
    const g = rollAt(L, L.length, { width: SOFT });
    expect(g.x).toBeCloseTo(3, 9);
    expect(g.y).toBeCloseTo(4, 9);
    expect(g.dir).toBe('s');
  });

  it('reduzierte Bewegung: wie bisher linear von Feld zu Feld, Blick je Feldschritt, ohne Kurs', () => {
    for (const p of [0, 1, 2.5, 3, 3.5, 6]) {
      const g = rollAt(L, p, { reduced: true });
      const i = Math.min(Math.floor(p), L.length - 2);
      const [a, b] = [L[i]!, L[i + 1]!];
      expect(g.x).toBeCloseTo(a[0] + (b[0] - a[0]) * (p - i), 9);
      expect(g.y).toBeCloseTo(a[1] + (b[1] - a[1]) * (p - i), 9);
      expect(g.dir).toBe(b[0] !== a[0] ? 'e' : 's');
      expect(g.yaw).toBeUndefined();
    }
  });

  it('ohne Weg, mit einem Feld und wo der Weg still steht', () => {
    expect(rollAt([], 3)).toEqual({ x: 0, y: 0, dir: 's' });
    expect(rollAt([[4, 5]], 0)).toEqual({ x: 4, y: 5, dir: 's' });
    const still: Spot[] = [
      [2, 2],
      [2, 2],
      [2, 2],
    ];
    const g = rollAt(still, 1);
    expect([g.x, g.y]).toEqual([2, 2]);
    expect(Number.isFinite(g.yaw)).toBe(true);
  });
});
