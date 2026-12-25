// Böden der Welten in der 2D-Ansicht: Der Kern hält Schneebett und Eis der Eis-Welt als eigene Kopie, damit die Farben
// ohne Welt-Paket zeichnen. Diese Tests halten die Kopie gleich mit `ICE_COLORS` aus dem Paket (2D passt zu 3D und Iglu).
import { describe, expect, it } from 'vitest';
import { ICE_COLORS } from '../../data/games/worlds/eis/mitwachsen-ice-colors';
import { BED_SNOW, SAND_TRAIL, TRAIL, TRAIL_SEAM, flatColors, trailTop } from './mitwachsen-ground-2d';
import type { Cell } from './mitwachsen-world';

const cell = (c: Partial<Cell>) => c as Cell;

describe('Böden hinter den Toren (2D)', () => {
  it('Schneebett hat die Farben des Welt-Pakets', () => {
    expect(BED_SNOW).toEqual(ICE_COLORS.snow);
  });

  it('Eisklippe: Eis an der Seite, Schnee obenauf', () => {
    expect(flatColors(cell({ biome: 'eis', region: 'border', ground: 'snow' }))).toEqual([
      ICE_COLORS.ice[0],
      '#f4f8fb',
    ]);
  });

  it('gefärbte Klippe und Stufe des Eisbergs: Seite in ihrer Farbe, glattes Eis obenauf', () => {
    expect(flatColors(cell({ biome: 'eis', region: 'border', ground: 'snow', color: '#5b8def' }))).toEqual([
      '#5b8def',
      ICE_COLORS.ice[1],
    ]);
    expect(flatColors(cell({ biome: 'eis', ground: 'ice', color: '#8ec5ff' }))).toEqual(['#8ec5ff', ICE_COLORS.ice[1]]);
  });

  it('glattes Eis hat die Farben des Welt-Pakets', () => {
    expect(flatColors(cell({ ground: 'ice' }))).toEqual(ICE_COLORS.ice);
  });

  it('Böden ohne Eintrag zeichnet die Ansicht mit Texturen', () => {
    expect(flatColors(cell({ ground: 'grass' }))).toBeUndefined();
    expect(flatColors(cell({ ground: 'path' }))).toBeUndefined();
  });
});

describe('heller Pfad der Wüste ohne Fuge (#217 Review B)', () => {
  /** Leinwand als Attrappe: merkt jede Füllung als Farbe und Rechteck */
  const canvas = () => {
    const rects: { color: string; x: number; y: number; w: number; h: number }[] = [];
    const ctx = {
      fillStyle: '',
      fillRect(x: number, y: number, w: number, h: number) {
        rects.push({ color: ctx.fillStyle, x, y, w, h });
      },
    };
    return { ctx: ctx as unknown as CanvasRenderingContext2D, rects };
  };
  // krumme Maße wie im Spiel: Die Kanten der Felder liegen zwischen den Bildpunkten
  const P = (x: number, y: number, z: number): [number, number] => [x * 41.37, y * 29.61 - z * 17.3];
  const pfad = cell({ ground: 'sand', biome: 'sand', h: 1, trail: true });
  const sand = cell({ ground: 'sand', biome: 'sand', h: 1 });

  it('die Kante zu einem Nachbarn auf dem Pfad (rechts, vorn) liegt ganz in `SAND_TRAIL.top`, keine Fuge', () => {
    const { ctx, rects } = canvas();
    trailTop(ctx, P, () => pfad, 3, 4);
    expect(rects).toHaveLength(1);
    const [r] = rects;
    expect(r!.color).toBe(SAND_TRAIL.top);
    // die Kante zum rechten und zum vorderen Nachbarn: der Bildpunkt darauf ist ganz gedeckt
    const [ex, fy] = [P(4, 4, 1)[0], P(3, 5, 1)[1]];
    expect(r!.x + r!.w).toBeGreaterThanOrEqual(Math.ceil(ex));
    expect(r!.y + r!.h).toBeGreaterThanOrEqual(Math.ceil(fy));
    expect(r!.x).toBe(P(3, 4, 1)[0]);
  });

  it('neben Sand, höherem Pfad oder einem anderen Rundweg genau bis zur Kante', () => {
    for (const n of [sand, cell({ ...pfad, h: 2 }), cell({ ...pfad, biome: 'lava' })]) {
      const { ctx, rects } = canvas();
      trailTop(ctx, P, (x, y) => (x === 3 && y === 4 ? pfad : n), 3, 4);
      const [r] = rects;
      expect(r!.x + r!.w).toBeCloseTo(P(4, 4, 1)[0], 9);
      expect(r!.y + r!.h).toBeCloseTo(P(3, 5, 1)[1], 9);
    }
  });

  it('nur der Pfad der Wüste: Rundwege anderer Welten behalten ihre Platten', () => {
    expect(TRAIL_SEAM).toBeGreaterThanOrEqual(1);
    expect(flatColors(cell({ ground: 'basalt', biome: 'lava', trail: true }))).toEqual([TRAIL.side, TRAIL.top]);
  });
});
