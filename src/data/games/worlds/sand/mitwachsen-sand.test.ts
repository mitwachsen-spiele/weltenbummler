// Raum der Wüstenwelt (#217 Aufgabe 0): Fläche, Sandberge, Pyramide und die freie Stelle für das Innere liegen im
// Platz `SAND_ROOM`, und die freie Stelle bleibt fern der Wüste. Plan: docs/games/wuestenwelt.md (Aufgabe 0)
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../mitwachsen';
import { SAND, SAND_ROOM, inBlock, inDesert, inSandRoom, pyramidBlock } from './mitwachsen-sand';

/** Alle Felder des Raums (Halbachsen samt Rand) */
const CELLS = Array.from({ length: 2 * SAND_ROOM.ry + 1 }, (_, j) =>
  Array.from({ length: 2 * SAND_ROOM.rx + 1 }, (_, i) => [i - SAND_ROOM.rx, j - SAND_ROOM.ry] as const),
).flat();

describe('Raum der Wüstenwelt (`SAND_ROOM`)', () => {
  it('ist der Platz der Gegend `sand` in `REGIONS`', () => {
    expect(REGIONS.find((r) => r.id === 'sand')?.room).toEqual(SAND_ROOM);
    expect(SAND_ROOM).toEqual({ rx: 51, ry: 95, gap: 2 });
  });

  it('die Wüste samt Sandbergen und Pyramide liegt ganz im Raum, ihr Südrand gleich an seinem', () => {
    const out = CELLS.filter(([x, y]) => inDesert(x, y) && !inSandRoom(x, y));
    expect(out).toEqual([]);
    const south = Math.min(...CELLS.filter(([x, y]) => inDesert(x, y)).map(([, y]) => y));
    expect(south).toBeLessThanOrEqual(-SAND_ROOM.ry + 2); // die Mündung des Gangs liegt gleich davor
    // Boden beginnt so viele Reihen hinter dem Rand des Raums, wie `Region.aside` sagt (gezählt wie beim Wald: `ry` des
    // Raums weniger Abstand der Fläche zur Mitte, plus eins)
    const floor = SAND.centre[1] - SAND.shape.ry;
    expect(SAND_ROOM.ry + floor + 1).toBe(REGIONS.find((r) => r.id === 'sand')?.aside);
  });

  it('die Pyramide ist 24 × 24 Felder, halb auf der Fläche, halb in den Sandbergen; die Welt wächst um 12 Reihen nach Norden', () => {
    const p = pyramidBlock();
    expect([p.x1 - p.x0 + 1, p.y1 - p.y0 + 1]).toEqual([24, 24]);
    const north = SAND.centre[1] + SAND.shape.ry;
    expect([north - p.y0 + 1, p.y1 - north]).toEqual([13, 11]); // vorn frei auf der Fläche (bis zum Nordrand), hinten in den Sandbergen
    // Nordrand der Wüste ohne und mit Pyramide
    const top = (f: (x: number, y: number) => boolean) =>
      Math.max(...CELLS.filter(([x, y]) => f(x, y)).map(([, y]) => y));
    const plain = (x: number, y: number) =>
      ((x - SAND.centre[0]) / (SAND.shape.rx + SAND.rim.side)) ** 2 +
        ((y - SAND.centre[1]) / (SAND.shape.ry + SAND.rim.north)) ** 2 <
      1;
    expect(top(inDesert) - top(plain)).toBe(SAND.north);
    expect(SAND.north).toBeGreaterThanOrEqual(10);
    expect(SAND.north).toBeLessThanOrEqual(12);
  });

  it('die freie Stelle für das Innere liegt im Raum, fern der Wüste, und ist so groß wie die drei Innenkarten', () => {
    const inner = CELLS.filter(([x, y]) => inBlock(SAND.inner, x, y));
    expect(inner.length).toBe(72 * 55);
    expect(inner.length).toBeGreaterThanOrEqual(30 * 30 + 44 * 44 + 30 * 36); // Eingangshalle, Irrgarten, Grabkammer
    expect(inner.filter(([x, y]) => !inSandRoom(x, y))).toEqual([]);
    expect(inner.filter(([x, y]) => inDesert(x, y, SAND.innerGap))).toEqual([]);
  });
});
