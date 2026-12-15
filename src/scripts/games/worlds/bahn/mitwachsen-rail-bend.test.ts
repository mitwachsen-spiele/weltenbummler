// Gleis der Höhlenbahn auf dem Bogen (#175 Aufgabe D2): reine Teile ohne Welt – die Treppe auf den Bogen legen
// (`bendRails`), die Proben je Feld (`along`), überstehende Schwellen (`footOk`) und das feine Gleis im Raster
// (`railTexels`). Ganze Welten prüft mitwachsen-line.test.ts
import { describe, expect, it } from 'vitest';
import { tightest } from '../../../../lib/games/bend';
import { roundPath } from '../../../../lib/games/curve';
import type { Point } from '../../../../data/games/mitwachsen';
import { GAUGE, SPOT_STEP, along, bendRails, footOk, railSheets, type RailGround } from './mitwachsen-rail-bend';

/** Eine Treppe: `n` Felder nach Osten, dann `m` nach Süden */
const corner = (n: number, m: number): Point[] => [
  ...Array.from({ length: n + 1 }, (_, i): Point => [i, 0]),
  ...Array.from({ length: m }, (_, i): Point => [n, i + 1]),
];
/** Boden ringsum frei und eben (Höhe 1), außer was `over` sagt */
function ground(g: readonly Point[], over: Partial<RailGround> = {}): RailGround {
  return {
    fixed: (i) => i < 6 || i >= g.length - 6,
    free: () => true,
    z: () => 1,
    h: () => 1,
    cut: true,
    ...over,
  };
}

describe('bendRails: die Treppe der Trassen-Suche als Bogen', () => {
  it('auf freiem Feld: weiter Bogen, feste Stücke genau gerade, Felder je ein Schritt, Punkte der Mittellinie je Feld', () => {
    const g = corner(24, 24);
    const lay = bendRails(g, ground(g))!;
    expect(lay.path[0]).toEqual(g[0]);
    expect(lay.path.at(-1)).toEqual(g.at(-1));
    lay.path
      .slice(1)
      .forEach((p, i) => expect(Math.abs(p[0] - lay.path[i]![0]) + Math.abs(p[1] - lay.path[i]![1])).toBe(1));
    expect(tightest(lay.curve)).toBeGreaterThan(2);
    // die ersten fünf Felder fest: genau auf der Reihe y = 0
    for (const spots of lay.spots.slice(0, 5)) for (const [, y] of spots) expect(y).toBe(0);
    // jedes Feld hat Punkte, die nah an ihm liegen; zusammen eine Linie ohne Lücke
    const all = lay.spots.flat();
    lay.path.forEach((p, i) =>
      lay.spots[i]!.forEach(([x, y]) => expect(Math.hypot(x - p[0], y - p[1])).toBeLessThan(0.8)),
    );
    all
      .slice(1)
      .forEach(([x, y], i) => expect(Math.hypot(x - all[i]![0], y - all[i]![1])).toBeLessThan(SPOT_STEP * 1.5));
    expect(lay.z.every((z) => z === 1)).toBe(true);
    // über den Rand ragende Schwellen: die Felder daneben mit der Höhe des Gleises
    expect(lay.foot.length).toBeGreaterThan(0);
    expect(lay.foot.every((f) => f.z === 1 && !lay.path.some((p) => p[0] === f.at[0] && p[1] === f.at[1]))).toBe(true);
  });

  it('wo innen an der Ecke nichts frei ist, bleibt der Bogen enger an der Treppe', () => {
    const g = corner(24, 24);
    const wide = bendRails(g, ground(g))!;
    const tight = bendRails(g, ground(g, { free: (x, y) => !(x > 14 && x < 24 && y > 0 && y < 10) }))!;
    expect(tightest(tight.curve)).toBeLessThan(tightest(wide.curve));
    expect(tight.path.every(([x, y]) => !(x > 14 && x < 24 && y > 0 && y < 10))).toBe(true);
  });

  it('Höhen: mit Einschnitt tiefer als das Gelände, in der Grotte genau auf dem Boden; zu dichte Stufen passen nicht', () => {
    const g = corner(24, 24);
    // ein Hügel innen an der Ecke: Mit Einschnitt geht der Bogen hindurch (das Gelände wird abgesenkt)
    const hill = (x: number, y: number) => (x > 16 && y < 8 ? 2 : 1);
    const cut = bendRails(g, ground(g, { h: hill }))!;
    expect(cut.z.every((z) => z === 1)).toBe(true);
    // in der Grotte liegt das Gleis auf dem Boden: Stufen nur mit genug Abstand, die Höhe folgt dem Boden
    const cave = bendRails(g, ground(g, { cut: false, h: hill }));
    if (cave) {
      cave.path.forEach((p, i) => expect(cave.z[i]).toBe(hill(...p)));
      const steps = cave.z.flatMap((z, i) => (i && z !== cave.z[i - 1] ? [i] : []));
      steps.slice(1).forEach((s, i) => expect(s - steps[i]!).toBeGreaterThanOrEqual(3));
    }
    // Wasser unter dem Bogen geht nur mit Damm (Lichtung)
    const pond = (x: number, y: number) => (x > 18 && y < 6 ? undefined : 1);
    expect(bendRails(g, ground(g, { h: pond }))).toBeDefined();
    const dry = bendRails(g, ground(g, { cut: false, h: pond }));
    expect(dry === undefined || dry.path.every(([x, y]) => !(x > 18 && y < 6))).toBe(true);
  });

  it('geht es gar nicht (alles neben der Treppe zu und ein Feld der Ecke fehlt), undefined', () => {
    const g = corner(10, 10);
    expect(
      bendRails(g, ground(g, { free: () => false, h: (x, y) => (x === 10 && y === 0 ? undefined : 1), cut: false })),
    ).toBeUndefined();
  });
});

describe('footOk: Schwellen über den Rand ihres Felds', () => {
  const base = ground([]);
  it('frei und gleich hoch; mit Einschnitt höher oder eine Stufe tiefer ohne tiefere Nachbarn; Wasser nur neben einem Damm', () => {
    expect(footOk(base, 0, 0, 1)).toBe(true);
    expect(footOk({ ...base, free: () => false }, 0, 0, 1)).toBe(false);
    expect(footOk({ ...base, h: () => 3 }, 0, 0, 1)).toBe(true);
    expect(footOk({ ...base, h: () => 3, cut: false }, 0, 0, 1)).toBe(false);
    expect(footOk({ ...base, h: () => 2, cut: false }, 0, 0, 1)).toBe(true); // in der Grotte eine Stufe
    expect(footOk(base, 0, 0, 2)).toBe(true); // eine tiefer, Nachbarn auf 1: aufschütten
    expect(footOk({ ...base, h: (x) => (x === 1 ? 0 : 1) }, 0, 0, 2)).toBe(false); // ein Nachbar noch tiefer
    expect(footOk(base, 0, 0, 3)).toBe(false); // zwei tiefer
    expect(footOk({ ...base, h: () => undefined }, 0, 0, 1)).toBe(true);
    expect(footOk({ ...base, h: () => undefined }, 0, 0, 2)).toBe(false);
    expect(footOk({ ...base, h: () => undefined, cut: false }, 0, 0, 1)).toBe(false);
  });
});

describe('along: Proben des Bogens und ihr Feld', () => {
  it('in Reihe der Felder, auch über eine Ecke hinweg; Anfang und Ende genau', () => {
    const c = roundPath(
      [
        [0, 0],
        [6, 0],
        [6, 6],
      ],
      2,
    );
    const path = corner(6, 6);
    const line = along(c, path, 0.25);
    expect(line[0]).toMatchObject({ x: 0, y: 0, k: 0 });
    expect(line.at(-1)).toMatchObject({ s: c.length });
    line.slice(1).forEach((q, i) => expect(q.k).toBeGreaterThanOrEqual(line[i]!.k));
    expect(line.at(-1)!.k).toBe(path.length - 1);
  });
});

describe('railSheets: Schienen und Schwellen glatt auf dem Bogen (#188 F2)', () => {
  const straight = (n: number): [Point[], [number, number][][]] => {
    const cells = Array.from({ length: n }, (_, i): Point => [0, i]);
    const spots = cells.map(([, y]) =>
      Array.from({ length: 8 }, (_, k): [number, number] => [0, y - 0.5 + (k + 0.5) / 8]),
    );
    return [cells, spots];
  };
  /** Werte der Achse k (0 x, 1 y, 2 z) aller Ecken eines Stücks */
  const axis = (pts: readonly number[], k: number) => pts.filter((_, i) => i % 3 === k);

  it('gerade von Nord nach Süd: je Feld zwei Schienen bei 0,5 ± Spur über die ganze Tiefe, Schwellen quer', () => {
    const [cells, spots] = straight(4);
    const fine = railSheets(cells, spots, () => 1);
    for (const sheets of fine.slice(1, -1)) {
      const rails = sheets.filter((b) => b.kind === 1);
      expect(rails).toHaveLength(2);
      const mids = rails.map((b) => axis(b.pts, 0).reduce((a, v) => a + v, 0) / (b.pts.length / 3)).sort();
      expect(mids[0]).toBeCloseTo(0.5 - GAUGE);
      expect(mids[1]).toBeCloseTo(0.5 + GAUGE);
      for (const b of rails) {
        expect(Math.min(...axis(b.pts, 1))).toBeCloseTo(0);
        expect(Math.max(...axis(b.pts, 1))).toBeCloseTo(1);
      }
      const sleepers = sheets.filter((b) => b.kind === 0);
      expect(sleepers.length).toBeGreaterThanOrEqual(2);
      for (const b of sleepers) {
        const [xs, ys] = [axis(b.pts, 0), axis(b.pts, 1)];
        expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(0.8); // quer
        expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.3); // flach längs
      }
      expect(sheets.every((b) => axis(b.pts, 2).every((z) => z === 0))).toBe(true); // gleich hoch
    }
    expect(GAUGE).toBeCloseTo(0.3125);
  });

  it('schräg: glatt, nicht als Treppe; über den Rand ragende gehören einem Feld der Linie; Höhe eines Nachbarn', () => {
    const cells: Point[] = [];
    for (let i = 0; i < 6; i++) cells.push([i, i], [i + 1, i]);
    const spots = cells.map(() => [] as [number, number][]);
    for (let s = 0; s <= 6 * Math.SQRT2; s += 0.125) {
      const [x, y] = [s / Math.SQRT2, s / Math.SQRT2];
      const k = cells.findIndex((p) => p[0] === Math.round(x) && p[1] === Math.round(y));
      spots[Math.max(0, k)]!.push([x, y]);
    }
    const fine = railSheets(cells, spots, (x, y) => (x === 2 && y === 3 ? 2 : 1));
    const sheets = fine.flat();
    // die Schienen laufen diagonal: Ihre Ränder liegen nicht auf dem Raster eines Achtels
    const rails = sheets.filter((b) => b.kind === 1);
    expect(rails.length).toBeGreaterThan(0);
    const off = rails.flatMap((b) => axis(b.pts, 0)).filter((v) => Math.abs(v * 8 - Math.round(v * 8)) > 1e-6);
    expect(off.length).toBeGreaterThan(0);
    expect(sheets.some((b) => axis(b.pts, 2).some((z) => z === 1))).toBe(true); // über dem höheren Feld (2, 3)
    expect(railSheets([[0, 0]], [[[0, 0]]], () => 1)).toEqual([[]]); // ein Punkt: keine Linie
  });
});
