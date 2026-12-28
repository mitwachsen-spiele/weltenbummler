// Raum des Pilzwalds (#298 PZ0, PZ1): Fläche und Pilzwall liegen im Platz `PILZE_ROOM`, begehbar etwa so viel wie die Wüste.
// Muster: der Raum der Wasserwelt (worlds/wasser/mitwachsen-wasser.test.ts).
// Plan: docs/games/pilzwelt.md (PZ0)
import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../mitwachsen';
import { PILZE_REGION } from '../../mitwachsen-pilze';
import { PILZE, PILZE_ROOM, inPilzeRoom, inPilzwald } from './mitwachsen-pilze';

/** Alle Felder eines Raums (Halbachsen samt Rand) */
const cellsOf = (room: { rx: number; ry: number }) =>
  Array.from({ length: 2 * room.ry + 1 }, (_, j) =>
    Array.from({ length: 2 * room.rx + 1 }, (_, i) => [i - room.rx, j - room.ry] as const),
  ).flat();
const CELLS = cellsOf(PILZE_ROOM);

describe('Raum des Pilzwalds (`PILZE_ROOM`)', () => {
  it('ist der Platz der Gegend `pilze` in `REGIONS`', () => {
    expect(REGIONS.find((r) => r.id === 'pilze')).toBe(PILZE_REGION);
    expect(PILZE_REGION.room).toEqual(PILZE_ROOM);
    expect(PILZE_ROOM).toEqual({ rx: 37, ry: 42, gap: 2 });
  });

  // Was davon begehbar bleibt (ohne Tauteich, Stiel des Weltenpilzes und die hinteren Ecken für die Grenze von 80
  // Schritten), zählt seit PZ1 der Grundriss (worlds/pilze/mitwachsen-pilze-plan.test.ts: 3 000 bis 3 500)
  it('begehbar etwa wie die Wüste: Fläche ohne Tauteich mindestens 3 000 Felder, der Teich kleiner als ein Zehntel', () => {
    const area = Math.PI * PILZE.shape.rx * PILZE.shape.ry;
    const pond = Math.PI * PILZE.pond.rx * PILZE.pond.ry;
    expect(area - pond).toBeGreaterThanOrEqual(3000);
    expect(pond / area).toBeLessThan(0.1);
    // gezählt auf dem Raster: die Fläche selbst, ohne Pilzwall
    const flat = CELLS.filter(([x, y]) => {
      const [cx, cy] = PILZE.centre;
      return ((x - cx) / PILZE.shape.rx) ** 2 + ((y - cy) / PILZE.shape.ry) ** 2 < 1;
    }).length;
    expect(Math.abs(flat - area) / area).toBeLessThan(0.02);
  });

  it('der Pilzwald samt Pilzwall liegt ganz im Raum, sein Südrand gleich an seinem; der Boden beginnt `aside` Reihen dahinter', () => {
    expect(CELLS.filter(([x, y]) => inPilzwald(x, y) && !inPilzeRoom(x, y))).toEqual([]);
    const south = Math.min(...CELLS.filter(([x, y]) => inPilzwald(x, y)).map(([, y]) => y));
    expect(south).toBeLessThanOrEqual(-PILZE_ROOM.ry + 2); // die Mündung des Gangs liegt gleich davor
    // gezählt wie bei Wald, Wüste und Wasserwelt: `ry` des Raums weniger Abstand der Fläche zur Mitte, plus eins
    const floor = PILZE.centre[1] - PILZE.shape.ry;
    expect(PILZE_ROOM.ry + floor + 1).toBe(PILZE_REGION.aside);
  });

  it('der Pilzwall ist im Norden am tiefsten, im Süden am Tor am schmalsten (Konzept, Teil B „Rand“)', () => {
    const { north, south, side } = PILZE.rim;
    expect(north).toBeGreaterThan(side);
    expect(side).toBeGreaterThan(south);
    // er umschließt die Fläche ganz: jedes Feld der Fläche liegt im Pilzwald, mit einem Feld Rand ringsum
    for (const [x, y] of CELLS) {
      const [cx, cy] = PILZE.centre;
      if (((x - cx) / PILZE.shape.rx) ** 2 + ((y - cy) / PILZE.shape.ry) ** 2 < 1)
        expect(inPilzwald(x, y, -1), `${x},${y}`).toBe(true);
    }
  });
});
