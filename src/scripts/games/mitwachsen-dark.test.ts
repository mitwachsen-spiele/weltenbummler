// Das gemeinsame Dunkel (#234 P8, aus der Dunkelmaske der Grotte gezogen, mitwachsen-dark.ts): neutral, Farbe, Stärke
// und Zeiten kommen als Werte. Dass die Grotte damit Bild für Bild zeichnet wie vorher, zeigt der Abdruck-Test
// (worlds/hoehle/mitwachsen-mask-abdruck.test.ts); die Grotte selbst prüft worlds/hoehle/mitwachsen-mask.test.ts, die
// Pyramide mitwachsen-inside-oben.test.ts.
import { describe, expect, it } from 'vitest';
import type { Projection } from '../../lib/games/front';
import { CAVE_KEY } from './mitwachsen-menu';
import {
  DARK_STORE,
  MASK_SCALE,
  brightOf,
  brightness,
  drawDark,
  fadeOf,
  hostOf,
  levelOf,
  maskFor,
  maskNow,
  mixRgb,
  rgbOf,
  runsOf,
  windowOf,
  type DarkFx,
  type MaskCanvas,
} from './mitwachsen-dark';

/** Zeichenfläche, die Aufrufe in Reihenfolge aufschreibt */
function recorder() {
  const calls: string[] = [];
  const ctx = {
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    imageSmoothingEnabled: false,
    fillStyle: '' as unknown,
    setTransform: () => {},
    clearRect: () => calls.push('clear'),
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    fill: () => calls.push(`fill:${ctx.globalCompositeOperation}:${String(ctx.fillStyle)}`),
    save: () => calls.push('save'),
    restore: () => calls.push('restore'),
    fillRect: () => calls.push(`rect:${ctx.globalCompositeOperation}`),
    createRadialGradient: () => {
      calls.push('gradient');
      return { addColorStop: () => {} };
    },
    drawImage: (...a: unknown[]) => calls.push(`image:${ctx.globalAlpha}:${a.slice(1).join(',')}`),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}
const P: Projection = (x, y, z) => [x * 10, (y - z) * 10];

describe('Gemeinsames Dunkel: Farben als Helligkeit', () => {
  it('Helligkeit nach sRGB; Mischen je Anteil; `maskFor` trifft die gesuchte Helligkeit mit der Farbe des Dunkels', () => {
    expect(brightness(rgbOf('#000000'))).toBe(0);
    expect(brightness(rgbOf('#ffffff'))).toBeCloseTo(1);
    expect(mixRgb([0, 100, 200], [200, 100, 0], 0.25)).toEqual([50, 100, 150]);
    const base = rgbOf('#b99263');
    const dark = rgbOf('#64503b');
    const m = maskFor(base, 0.12, dark);
    expect(brightness(mixRgb(base, dark, m))).toBeCloseTo(0.12, 3);
    expect(maskFor(dark, 0.12, base)).toBe(0); // schon so dunkel: nichts
  });
});

describe('Gemeinsames Dunkel: Stärke mit der Zeit', () => {
  it('Nacht nimmt es weg (bei `full` ganz), Ein- und Ausblenden zählt mit, nie unter 0', () => {
    expect(maskNow(0.8, 1, 0, 0.5)).toBeCloseTo(0.8);
    expect(maskNow(0.8, 1, 0.25, 0.5)).toBeCloseTo(0.4);
    expect(maskNow(0.8, 0.5, 0, 0.5)).toBeCloseTo(0.4);
    expect(maskNow(0.8, 1, 0.9, 0.5)).toBe(0);
    expect(maskNow(0.8, 2, -1, 0.5)).toBeCloseTo(0.8);
  });

  it('Ein- und Ausblenden in `ms`, vom Wert aus, den es gerade hat; beim ersten Bild gleich', () => {
    const f = {};
    expect(fadeOf(f, true, 0, 1000)).toBe(1);
    expect(fadeOf(f, false, 100, 1000)).toBe(1);
    expect(fadeOf(f, false, 600, 1000)).toBeCloseTo(0.5);
    expect(fadeOf(f, true, 600, 1000)).toBeCloseTo(0.5);
    expect(fadeOf(f, true, 850, 1000)).toBeCloseTo(0.75);
    expect(fadeOf(f, true, 5000, 1000)).toBe(1);
  });

  it('Gleiten nach dem Umlegen: die ganze Spanne in `ms`, halb hinüber zurück in der halben Zeit; reduziert sofort', () => {
    const l = {};
    expect(levelOf(l, 0.8, 0, false, 1000, 0.5)).toBe(0.8);
    expect(levelOf(l, 0.3, 100, false, 1000, 0.5)).toBe(0.8);
    expect(levelOf(l, 0.3, 600, false, 1000, 0.5)).toBeCloseTo(0.55);
    expect(levelOf(l, 0.8, 600, false, 1000, 0.5)).toBeCloseTo(0.55);
    expect(levelOf(l, 0.8, 850, false, 1000, 0.5)).toBeCloseTo(0.675);
    expect(levelOf(l, 0.8, 1100, false, 1000, 0.5)).toBeCloseTo(0.8);
    expect(levelOf(l, 0.3, 900, true, 1000, 0.5)).toBe(0.3);
  });
});

describe('Gemeinsames Dunkel: Elternschalter', () => {
  it('derselbe Schlüssel wie im Menü (das die Pakete nicht laden); „1“ heißt hell; die Spielfläche gilt vor dem Speicher', () => {
    expect(DARK_STORE).toBe(CAVE_KEY);
    const m: DarkFx = { fade: {} };
    expect(brightOf(m, { dataset: { cave: '1' } }, () => '0')).toBe(true);
    expect(brightOf(m, { dataset: { cave: '0' } }, () => '1')).toBe(false);
    let reads = 0;
    const stored = () => (reads++, '1');
    expect(brightOf(m, null, stored)).toBe(true);
    expect(brightOf(m, null, stored)).toBe(true);
    expect(reads).toBe(1); // einmal gelesen, gemerkt
    const locked: DarkFx = { fade: {} };
    expect(
      brightOf(locked, undefined, () => {
        throw new Error('gesperrt');
      }),
    ).toBe(false);
    expect(hostOf({} as CanvasRenderingContext2D)).toBeNull(); // ohne DOM keine Spielfläche
  });
});

describe('Gemeinsames Dunkel: Ausschnitt, Reihen, Zeichnen', () => {
  it('Reihen: zusammenhängend, solange das Feld dazugehört, mit der höchsten Oberkante', () => {
    const on = (x: number, y: number) => x !== 2 && y >= 0;
    const runs = runsOf(on, (x) => x, { cx: 2, cy: 0, side: 2, up: 1, down: 0 });
    expect(runs).toEqual([
      { y: 0, x0: 0, x1: 1, h: 1 },
      { y: 0, x0: 3, x1: 4, h: 4 },
    ]);
  });

  it('Ausschnitt um die Kamera: bis zum Rand, höchstens 40 Felder je Richtung; der Schlüssel wechselt mit ihm', () => {
    const a = windowOf(P, { width: 400, height: 300, cam: { x: 10.4, y: 5.6 } });
    expect(a.ppc).toBe(10);
    expect(a.win).toEqual({ cx: 10, cy: 6, side: 23, up: 38, down: 19 });
    expect(windowOf(P, { width: 4000, height: 3000, cam: { x: 0, y: 0 } }).win.side).toBe(40);
    expect(windowOf(P, { width: 400, height: 300, cam: { x: 11, y: 6 } }).key).not.toBe(a.key);
  });

  it('ein Viertel der Auflösung, die Felder in der Farbe des Pakets, was es dazugibt vor den Löchern, ein drawImage mit der Stärke', () => {
    const inner = recorder();
    const canvas = { width: 0, height: 0, getContext: () => inner.ctx } as unknown as MaskCanvas;
    const main = recorder();
    const order: string[] = [];
    const spots = drawDark(
      main.ctx,
      P,
      canvas,
      { width: 400, height: 300 },
      [{ y: 1, x0: 0, x1: 9, h: 1 }],
      [
        { x: 5, y: 5, z: 1, r: 3, open: 1 },
        { x: 1, y: 1, z: 1, r: 0.05, open: 1 }, // kleiner als ein Pixel: nichts
      ],
      0.82,
      '#64503b',
      () => order.push(`between:${inner.calls.length}`),
    );
    expect(MASK_SCALE).toBe(4);
    expect([canvas.width, canvas.height]).toEqual([100, 75]);
    expect(inner.calls.filter((c) => c.startsWith('fill:source-over'))).toEqual(['fill:source-over:#64503b']);
    // was das Paket dazugibt, kommt nach dem Füllen und vor den Löchern
    const fill = inner.calls.indexOf('fill:source-over:#64503b');
    const hole = inner.calls.indexOf('gradient');
    expect(order).toHaveLength(1);
    const between = Number(order[0]!.split(':')[1]);
    expect(between).toBeGreaterThan(fill);
    expect(between).toBeLessThanOrEqual(hole);
    expect(inner.calls.filter((c) => c === 'gradient')).toHaveLength(1);
    expect(main.calls.filter((c) => c.startsWith('image'))).toEqual(['image:0.82:0,0,100,75,0,0,400,300']);
    expect(spots[0]).toEqual({ cx: 50, cy: 40, r: 30 });
  });
});
