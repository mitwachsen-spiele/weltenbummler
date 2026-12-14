// Feine Spur auf einem Bogen (band-fine.ts, #175 Aufgabe D4, seit #188 F2 glatt): Streifen quer zur Mittellinie als
// glatte Bänder je Feld, genau längs des Bogens, über den Rand eines Felds, über Stufen und in die Höhe (`rise`)
import { describe, expect, it } from 'vitest';
import { BAND_PROBE, bandProbes, bandSheets, type Sheet, type Strip } from './band-fine';
import { roundPath } from './curve';

/** Ecken aller Stücke (Felder, Mitte eines Felds bei ganzen Zahlen) mit Höhe und Streifen */
function corners(cells: readonly (readonly [number, number])[], sheets: readonly Sheet[][]) {
  return sheets.flatMap((list, k) =>
    list.flatMap((s) =>
      Array.from({ length: s.pts.length / 3 }, (_, i) => ({
        x: cells[k]![0] - 0.5 + s.pts[i * 3]!,
        y: cells[k]![1] - 0.5 + s.pts[i * 3 + 1]!,
        z: s.pts[i * 3 + 2]!,
        kind: s.kind,
      })),
    ),
  );
}

const RUNNERS: Strip[] = [
  { from: -0.24, to: -0.12, kind: 0 },
  { from: 0.12, to: 0.24, kind: 0 },
];

describe('feine Spur auf einem Bogen (band-fine.ts)', () => {
  it('Proben alle Achtel Feld, Anfang und Ende genau, mit Kurs', () => {
    const c = roundPath(
      [
        [0, 0],
        [4, 0],
      ],
      1,
    );
    const p = bandProbes(c);
    expect(p).toHaveLength(4 / BAND_PROBE + 1);
    expect(p[0]).toMatchObject({ x: 0, y: 0, yaw: 0 });
    expect(p.at(-1)!.x).toBeCloseTo(4);
    expect(bandProbes(c, 1)).toHaveLength(5);
  });

  it('gerade: zwei Kufen je Feld als Bänder über das ganze Feld, genau neben der Mittellinie', () => {
    const cells: [number, number][] = [
      [0, 0],
      [1, 0],
      [2, 0],
    ];
    const c = roundPath(
      [
        [0, 0],
        [2, 0],
      ],
      1,
    );
    const sheets = bandSheets(c, RUNNERS, cells);
    expect(sheets).toHaveLength(3);
    expect(sheets[1]).toHaveLength(2);
    for (const t of corners(cells, sheets)) expect([0.12, 0.24]).toContain(Math.round(Math.abs(t.y) * 100) / 100);
  });

  it('im Bogen: jede Kufe genau im Abstand der Streifen neben der Mittellinie, auch über den Rand eines Felds', () => {
    const c = roundPath(
      [
        [0, 0],
        [6, 0],
        [6, 6],
      ],
      3,
    );
    const cells: [number, number][] = [];
    for (let x = 0; x <= 6; x++) cells.push([x, 0]);
    for (let y = 1; y <= 6; y++) cells.push([6, y]);
    const all = corners(cells, bandSheets(c, RUNNERS, cells));
    expect(all.length).toBeGreaterThan(20);
    const probes = bandProbes(c, 1 / 256);
    for (const t of all) {
      const d = Math.min(...probes.map((p) => Math.hypot(p.x - t.x, p.y - t.y)));
      // im Streifen (an einer Kante eines Felds geschnittene Ecken auch zwischen 0,12 und 0,24)
      expect(d).toBeGreaterThan(0.12 - 0.002);
      expect(d).toBeLessThan(0.24 + 0.002);
    }
    // die Ecke [6, 0] liegt nicht unter dem Bogen, ihre Stücke zeichnen die Felder daneben
    expect(bandSheets(c, RUNNERS, cells)[6]!.length).toBe(0);
  });

  it('`clip` lässt Stücke über einem fremden Feld weg; fern jeder Linie nichts; höherer Streifen zuletzt', () => {
    const cells: [number, number][] = [
      [0, 0],
      [1, 0],
    ];
    const c = roundPath(
      [
        [0, 0],
        [1, 0],
      ],
      1,
    );
    const wide: Strip[] = [
      { from: -0.6, to: 0.6, kind: 0 },
      { from: -0.1, to: 0.1, kind: 1 },
    ];
    const sheets = bandSheets(c, wide, cells);
    expect(sheets[0]!.at(-1)!.kind).toBe(1);
    expect(corners(cells, sheets).some((t) => Math.abs(t.y) > 0.5)).toBe(true);
    const clipped = bandSheets(c, wide, cells, (_x, y, own) => y === own[1]);
    expect(corners(cells, clipped).every((t) => Math.abs(t.y) <= 0.5 + 1e-9)).toBe(true);
    expect(bandSheets(c, wide, [[10, 10]]).flat()).toEqual([]);
  });
});

describe('feine Spur über Stufen (band-fine.ts, `height`, `rise`)', () => {
  it('über einem Nachbarn anderer Höhe liegt das Stück auf ihm', () => {
    const c = roundPath(
      [
        [0, 0],
        [2, 0],
      ],
      1,
    );
    const cells: [number, number][] = [
      [0, 0],
      [1, 0],
      [2, 0],
    ];
    const wide: Strip[] = [{ from: -0.7, to: 0.7, kind: 0 }];
    expect(corners(cells, bandSheets(c, wide, cells)).every((t) => t.z === 0)).toBe(true);
    const up = corners(
      cells,
      bandSheets(c, wide, cells, undefined, (_x, y) => (y === 1 ? 1 : 0)),
    ).filter((t) => t.z === 1);
    expect(up.length).toBeGreaterThan(0);
    expect(up.every((t) => t.y >= 0.5 - 1e-9)).toBe(true);
  });

  it('rise (#175 D5): jede Ecke genau auf der Höhe ihrer Stelle, glatt ohne Stufen', () => {
    const line = roundPath(
      [
        [0, 0],
        [3, 0],
      ],
      0,
    );
    const cells: [number, number][] = [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
    ];
    const rise = (s: number) => 2 - s / 2;
    const sheets = bandSheets(line, [{ from: -0.25, to: 0.25, kind: 0 }], cells, undefined, undefined, rise);
    for (const t of corners(cells, sheets)) expect(t.z).toBeCloseTo(rise(t.x), 9);
    // gleichmäßig fallend: ein Band je Feld mit zwei Paaren
    expect(sheets[1]).toHaveLength(1);
    expect(sheets[1]![0]!.pts.length).toBe(12);
  });
});
