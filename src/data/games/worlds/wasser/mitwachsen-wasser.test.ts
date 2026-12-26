// Raum der Wasserwelt (#235 W0): Fläche und Riff liegen im Platz `WASSER_ROOM`, die freie Fläche für unter Wasser
// bleibt fern der Wasserwelt, und die andere Variante (ohne freie Fläche, `WASSER.plain`) trägt dieselbe Welt.
// Plan: docs/games/wasserwelt.md (W0)
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../mitwachsen';
import { WASSER_REGION } from '../../mitwachsen-wasser';
import { WASSER, WASSER_ROOM, inBlock, inWasserRoom, inWasserwelt } from './mitwachsen-wasser';

/** Alle Felder eines Raums (Halbachsen samt Rand) */
const cellsOf = (room: { rx: number; ry: number }) =>
  Array.from({ length: 2 * room.ry + 1 }, (_, j) =>
    Array.from({ length: 2 * room.rx + 1 }, (_, i) => [i - room.rx, j - room.ry] as const),
  ).flat();
const CELLS = cellsOf(WASSER_ROOM);

describe('Raum der Wasserwelt (`WASSER_ROOM`)', () => {
  it('ist der Platz der Gegend `wasser` in `REGIONS`', () => {
    expect(REGIONS.find((r) => r.id === 'wasser')).toBe(WASSER_REGION);
    expect(WASSER_REGION.room).toEqual(WASSER_ROOM);
    expect(WASSER_ROOM).toEqual({ rx: 48, ry: 74, gap: 2 });
  });

  it('Land etwa wie in der Wüste: ein Drittel der Fläche ist See, es bleiben 3 000 bis 3 500 Felder Land', () => {
    const area = Math.PI * WASSER.shape.rx * WASSER.shape.ry;
    expect(area * (2 / 3)).toBeGreaterThanOrEqual(3000);
    expect(area * (2 / 3)).toBeLessThanOrEqual(3500);
  });

  it('die Wasserwelt samt Riff liegt ganz im Raum, ihr Südrand gleich an seinem; der Boden beginnt `aside` Reihen dahinter', () => {
    expect(CELLS.filter(([x, y]) => inWasserwelt(x, y) && !inWasserRoom(x, y))).toEqual([]);
    const south = Math.min(...CELLS.filter(([x, y]) => inWasserwelt(x, y)).map(([, y]) => y));
    expect(south).toBeLessThanOrEqual(-WASSER_ROOM.ry + 2); // die Mündung des Gangs liegt gleich davor
    // gezählt wie bei Wald und Wüste: `ry` des Raums weniger Abstand der Fläche zur Mitte, plus eins
    const floor = WASSER.centre[1] - WASSER.shape.ry;
    expect(WASSER_ROOM.ry + floor + 1).toBe(WASSER_REGION.aside);
  });

  it('die freie Fläche für unter Wasser liegt im Raum, hinter der Klippe, mit Abstand zur Wasserwelt, 64 × 32 Felder', () => {
    const inner = CELLS.filter(([x, y]) => inBlock(WASSER.inner, x, y));
    expect(inner.length).toBe(64 * 32);
    expect(inner.length).toBeGreaterThanOrEqual(24 * 24 + 28 * 26); // Korallengarten und Muschelfeld (Konzept, Teil C)
    expect(inner.filter(([x, y]) => !inWasserRoom(x, y))).toEqual([]);
    expect(inner.filter(([x, y]) => inWasserwelt(x, y, WASSER.innerGap))).toEqual([]);
    // im Norden hinter der Klippe: ganz nördlich der Mitte der Fläche
    expect(WASSER.inner.y0).toBeGreaterThan(WASSER.centre[1] + WASSER.shape.ry);
  });

  it('ohne freie Fläche (die andere Variante der Messung) passt dieselbe Welt in den kleineren Raum, Südrand und `aside` gleich', () => {
    const { plain } = WASSER;
    const cells = cellsOf(plain);
    const inPlain = (x: number, y: number) => inWasserwelt(x, y, 0, plain.centre);
    expect(cells.filter(([x, y]) => inPlain(x, y) && !inWasserRoom(x, y, plain))).toEqual([]);
    expect(Math.min(...cells.filter(([x, y]) => inPlain(x, y)).map(([, y]) => y))).toBe(
      Math.min(...CELLS.filter(([x, y]) => inWasserwelt(x, y)).map(([, y]) => y)) + WASSER_ROOM.ry - plain.ry,
    );
    expect(plain.ry + plain.centre[1] - WASSER.shape.ry + 1).toBe(WASSER_REGION.aside);
    expect(plain.rx).toBeLessThan(WASSER_ROOM.rx);
    expect(plain.ry).toBeLessThan(WASSER_ROOM.ry);
  });
});
