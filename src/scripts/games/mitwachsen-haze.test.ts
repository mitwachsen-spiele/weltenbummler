// Nebelrand der 2D-Ansicht (mitwachsen-haze.ts): Quader über dem Boden (glatter Hang der Wüste, #217 Review B) liegen
// unter demselben Schleier wie der Boden an derselben Stelle
import { describe, expect, it } from 'vitest';
import { HAZE, hazeAt, hazeFill, veilBoxes } from './mitwachsen-haze';
import type { Box } from './mitwachsen-view';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Die Füllung `fill` (rgba) über der Farbe `under` gemalt, wie die Leinwand es tut */
function over(fill: string, under: string): number[] {
  const m = /rgba\((\d+),(\d+),(\d+),([\d.]+)\)/.exec(fill)!;
  const a = Number(m[4]);
  return rgb(under).map((u, i) => u * (1 - a) + Number(m[i + 1]) * a);
}

describe('Nebelrand der 2D-Ansicht', () => {
  it('dichter, je mehr Nebel ringsum (5 × 5), höchstens 0,85; mitten im Erkundeten keiner', () => {
    expect(hazeAt({ explored: () => true }, 0, 0)).toBe(0);
    expect(hazeAt({ explored: () => false }, 0, 0)).toBe(0.85);
    expect(hazeAt({ explored: (x) => x < 2 }, 0, 0)).toBeCloseTo(5 / 14, 9);
  });

  it('die Füllung über dem Boden hat die Farbe des Nebels', () => {
    expect(hazeFill(0.5)).toBe(`rgba(${rgb(HAZE).join(',')},0.50)`);
  });

  it('Quader am Rand des Erkundeten: Seiten und Oberseite genau so verschleiert wie der Boden an derselben Stelle', () => {
    const box: Box = [3, 4, 1, 0.5, 0.5, 0.3, '#cdb57c', '#e1cc92', 'see'];
    for (const veil of [0.07, 5 / 14, 0.5, 0.85]) {
      const [b] = veilBoxes([box], veil);
      for (const i of [6, 7] as const) {
        const want = over(hazeFill(veil), box[i]);
        rgb(b![i]).forEach((v, k) => expect(Math.abs(v - want[k]!), `${veil} ${i}`).toBeLessThanOrEqual(0.5));
      }
      expect([...b!.slice(0, 6), b![8]]).toEqual([...box.slice(0, 6), box[8]]);
    }
  });

  it('ohne Dunst bleiben die Quader dieselben (kein neues Feld je Bild)', () => {
    const boxes: Box[] = [[0, 0, 0, 1, 1, 1, '#000000', '#ffffff']];
    expect(veilBoxes(boxes, 0)).toBe(boxes);
  });
});
