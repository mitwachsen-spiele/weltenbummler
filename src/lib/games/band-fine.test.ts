// Feine Spur auf einem Bogen (band-fine.ts, #175 Aufgabe D4): Streifen quer zur Mittellinie im Raster von einem Achtel
import { describe, expect, it } from 'vitest';
import { BAND_TEXEL, bandProbes, bandTexels, type BandBox, type Strip } from './band-fine';
import { roundPath } from './curve';

/** Mitten der Texel aller Quader (Felder, Mitte eines Felds bei ganzen Zahlen) mit ihrem Streifen */
function centres(cells: readonly (readonly [number, number])[], boxes: readonly BandBox[][]) {
  const out: { x: number; y: number; kind: number }[] = [];
  boxes.forEach((list, k) => {
    const [cx, cy] = cells[k]!;
    for (const [col, row, w, d, kind] of list)
      for (let i = 0; i < w; i++)
        for (let j = 0; j < d; j++)
          out.push({ x: cx - 0.5 + (col + i + 0.5) * BAND_TEXEL, y: cy - 0.5 + (row + j + 0.5) * BAND_TEXEL, kind });
  });
  return out;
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
    expect(p).toHaveLength(33);
    expect(p[0]).toMatchObject({ x: 0, y: 0, yaw: 0 });
    expect(p.at(-1)!.x).toBeCloseTo(4);
    expect(bandProbes(c, 1)).toHaveLength(5);
  });

  it('gerade: zwei Kufen je ein Texel breit, längs des Felds zu einem Quader vereint, je Feld der Linie', () => {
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
    const boxes = bandTexels(c, RUNNERS, cells);
    expect(boxes).toHaveLength(3);
    // im mittleren Feld: zwei Streifen über das ganze Feld, je ein Texel tief, in Zeile 2 und 5
    expect([...boxes[1]!].sort((a, b) => a[1] - b[1])).toEqual([
      [0, 2, 8, 1, 0],
      [0, 5, 8, 1, 0],
    ]);
    for (const t of centres(cells, boxes)) expect(Math.abs(Math.abs(t.y) - 0.1875)).toBeLessThan(0.07);
  });

  it('im Bogen: jede Kufe liegt im Abstand der Streifen neben der Mittellinie, auch über den Rand eines Felds', () => {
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
    const all = centres(cells, bandTexels(c, RUNNERS, cells));
    expect(all.length).toBeGreaterThan(100);
    const probes = bandProbes(c, 1 / 32);
    for (const t of all) {
      const d = Math.min(...probes.map((p) => Math.hypot(p.x - t.x, p.y - t.y)));
      // 0,18 neben der Mittellinie, im Raster bis ein Texel daneben (halbe Diagonale und halbe Breite der Kufe)
      expect(Math.abs(d - 0.18)).toBeLessThan(BAND_TEXEL);
    }
    // die Ecke [6, 0] liegt nicht unter dem Bogen, ihre Texel zeichnen die Felder daneben
    expect(all.some((t) => Math.round(t.x) === 6 && Math.round(t.y) === 0)).toBe(false);
  });

  it('der höhere Streifen gewinnt ein Texel; `clip` lässt Texel über einem fremden Feld weg; fern jeder Linie nichts', () => {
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
    const boxes = bandTexels(c, wide, cells);
    const kinds = new Map<string, number>();
    for (const t of centres(cells, boxes)) kinds.set(`${t.x},${t.y}`, t.kind);
    expect(kinds.get(`${0.5 - 0.5 + 0.0625},0.0625`)).toBe(1); // Mitte: der schmale Streifen
    expect([...kinds.values()].filter((k) => k === 0).length).toBeGreaterThan(0);
    // über die Felder darüber und darunter (y ±1) ragt der breite Streifen hinaus …
    expect(centres(cells, boxes).some((t) => Math.round(t.y) !== 0)).toBe(true);
    // … außer `clip` verbietet es
    const clipped = bandTexels(c, wide, cells, (_x, y, own) => y === own[1]);
    expect(centres(cells, clipped).every((t) => Math.round(t.y) === 0)).toBe(true);
    // ohne Feld der Linie in der Nähe: nichts
    expect(bandTexels(c, wide, [[10, 10]]).flat()).toEqual([]);
  });
});

describe('feine Spur über Stufen (band-fine.ts, `height`)', () => {
  it('über einem Nachbarn anderer Höhe liegt das Texel auf ihm (Höhenunterschied im Quader)', () => {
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
    const flat = bandTexels(c, wide, cells);
    expect(flat.flat().every((b) => b[5] === undefined)).toBe(true);
    // die Felder darunter (y 1) eine Stufe höher
    const stepped = bandTexels(c, wide, cells, undefined, (_x, y) => (y === 1 ? 1 : 0));
    const up = stepped.flat().filter((b) => b[5] === 1);
    expect(up.length).toBeGreaterThan(0);
    expect(up.every((b) => b[1] >= 8)).toBe(true); // nur Texel über dem Feld darunter
  });

  it('rise (#175 D5): jeder Texel auf der Höhe der Probe, die seiner Mitte am nächsten liegt; gleiche Höhen zu einem Quader', () => {
    // eine gerade Rinne nach Osten über drei Felder, die je Feld um einen halben Block fällt (gerastert auf ein Achtel)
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
    const rise = (s: number) => Math.round((2 - s / 2) * 8) / 8;
    const boxes = bandTexels(line, [{ from: -0.25, to: 0.25, kind: 0 }], cells, undefined, undefined, rise);
    for (const [k, list] of boxes.entries())
      for (const [col, , w, , , dz = 0] of list) {
        expect(w).toBeLessThanOrEqual(2); // die Höhe ändert sich längs alle zwei Texel: nie längere Quader
        for (let i = 0; i < w; i++) {
          const x = cells[k]![0] - 0.5 + (col + i + 0.5) * BAND_TEXEL;
          expect(Math.abs(dz - rise(x))).toBeLessThanOrEqual(BAND_TEXEL + 1e-9);
        }
      }
    // quer zur Rinne liegen die Texel einer Spalte in einem Quader (vier Texel breit)
    expect(boxes[1]!.every((b) => b[3] === 4)).toBe(true);
    expect(new Set(boxes[1]!.map((b) => b[5])).size).toBeGreaterThanOrEqual(4); // ein halber Block in Achteln
    // ohne `rise` wie bisher: ein Quader je Feld
    expect(bandTexels(line, [{ from: -0.25, to: 0.25, kind: 0 }], cells)[1]).toHaveLength(1);
  });
});
