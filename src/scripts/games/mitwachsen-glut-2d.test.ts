// Block-Lava in 2D (#125, Aufgabe 1): Rechtecke auf ganzen Bildpunkten, je Reihe gesammelt, erst der Grund, dann die
// Flecken; die Flecken eines Bilds zusammengefasst wie im Raster.
import { describe, expect, it } from 'vitest';
import type { Projection } from '../../lib/games/front';
import { GLUT_FRAMES, ringColors } from './mitwachsen-glut-block';
import { GLUT_Z, GlutRow, RUNS, frontBelow } from './mitwachsen-glut-2d';
import { PLATTE_CELL } from './worlds/lava/mitwachsen-glutkueche-tuer';
import { STEAM } from './worlds/lava/mitwachsen-lava-damm';

/** Projektion ohne Tiefe: ein Feld 40,3 × 20,7 Punkte */
const P: Projection = (x, y) => [x * 40.3 + 5.2, y * 20.7 + 3.1];
const lake = {
  cell: (x: number, y: number) => ({ ground: x >= 0 && x < 9 && y >= 0 && y < 9 ? 'lava' : 'basalt' }),
} as never;

/** Zeichenfläche, die festhält, was gefüllt wird */
function recorder() {
  const log: { color: string; rect: [number, number, number, number] }[] = [];
  const ctx = {
    fillStyle: '',
    fillRect(x: number, y: number, w: number, h: number) {
      log.push({ color: ctx.fillStyle, rect: [x, y, w, h] });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, log };
}

describe('Block-Lava in 2D', () => {
  it('die Flecken eines Bilds sind die Zeichen des Rasters, nebeneinander gleiche als ein Rechteck', () => {
    RUNS.forEach((runs, f) => {
      const cells = new Set<string>();
      for (const r of runs) for (let i = r.i; i < r.i + r.n; i++) cells.add(`${i},${r.j},${r.light ? 'e' : 'd'}`);
      const want = new Set<string>();
      GLUT_FRAMES[f]!.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && want.add(`${i},${j},${ch}`)));
      expect(cells).toEqual(want);
    });
    expect(RUNS[2]!.some((r) => r.n === 2 && r.light)).toBe(true); // die Blase: zwei helle nebeneinander
  });

  it('je Feld der Grund und die Flecken auf ganzen Bildpunkten, erst gezeichnet, wenn die Reihe fertig ist', () => {
    const { ctx, log } = recorder();
    const row = new GlutRow();
    const at = { now: 0, reduced: true };
    for (let x = 2; x < 6; x++) row.add(P, lake, x, 4, at, 0, 2);
    expect(log).toEqual([]); // vorgemerkt, noch nichts gezeichnet
    row.flush(ctx);
    const pal = ringColors(2, 0, 0); // mitten im See: das Herz
    const bases = log.filter((e) => e.color === pal.base);
    // die vier Felder schließen ohne Fuge aneinander: ihr Grund ist ein Rechteck vom ersten bis zum letzten Feld
    expect(bases).toHaveLength(1);
    const [x0] = P(2, 4, GLUT_Z);
    const [x1] = P(6, 4, GLUT_Z);
    expect(bases[0]!.rect[0]).toBeCloseTo(Math.round(x0 * 2) / 2);
    expect(bases[0]!.rect[0] + bases[0]!.rect[2]).toBeCloseTo(Math.round(x1 * 2) / 2);
    const firstSpot = log.findIndex((e) => e.color !== pal.base);
    expect(firstSpot).toBe(1); // erst der Grund, dann die Flecken
    for (const { rect } of log) for (const v of rect) expect(Math.abs(v * 2 - Math.round(v * 2))).toBeLessThan(1e-9);
    const drawn = log.length;
    row.flush(ctx);
    expect(log).toHaveLength(drawn); // nach dem Zeichnen ist die Reihe leer
  });

  it('am Ufer der äußere Ring, nachts abgekühlt; reduziert bleibt das Bild stehen', () => {
    const { ctx, log } = recorder();
    const row = new GlutRow();
    row.add(P, lake, 0, 4, { now: 0, reduced: true }, 1, 1);
    row.flush(ctx);
    expect(log[0]!.color).toBe(ringColors(0, 0, 8).base);
    const again = recorder();
    row.add(P, lake, 0, 4, { now: 7777, reduced: true }, 1, 1);
    row.flush(again.ctx);
    expect(again.log).toEqual(log);
  });

  it('Vorderseite (#255 X4b): nur wo davor Boden tiefer als die Lava liegt (die Platten zur Ofenklappe), sonst keine', () => {
    const at = (front: Record<string, unknown>) =>
      ({ cell: (_x: number, y: number) => (y === 1 ? front : { ground: 'lava', h: 0 }) }) as never;
    expect(frontBelow(at(PLATTE_CELL), 0, 0)).toBe(0);
    expect(frontBelow(at({ ground: 'basalt', h: 1 }), 0, 0)).toBeNull(); // Saum und Ufer: eine Stufe höher
    expect(frontBelow(at(STEAM), 0, 0)).toBeNull(); // Dampfbank am Rand der Welt des Kindes: Höhe 0, aber keine Platte
    expect(frontBelow(at({ ...PLATTE_CELL, trail: undefined }), 0, 0)).toBeNull();
    expect(frontBelow(at({ ...PLATTE_CELL, solid: true }), 0, 0)).toBeNull();
    expect(frontBelow(at({ ground: 'lava', h: 0 }), 0, 0)).toBeNull();
    expect(frontBelow(at({ ground: 'water', h: 0 }), 0, 0)).toBeNull();
    expect(frontBelow(at({ ground: 'sky', h: 0 }), 0, 0)).toBeNull();
    // gezeichnet: unter dem Grund der Kachel ein Streifen in der dunklen Farbe bis hinab zum Boden davor
    const { ctx, log } = recorder();
    const tilted: Projection = (x, y, z = 0) => [x * 40, y * 20 - z * 30];
    const row = new GlutRow();
    row.add(tilted, at(PLATTE_CELL), 0, 0, { now: 0, reduced: true }, 0, 1);
    row.flush(ctx);
    const pal = ringColors(0, 0, 0);
    const face = log.find((l) => l.color === pal.dark && l.rect[1] === 20 - GLUT_Z * 30);
    expect(face?.rect).toEqual([0, 20 - GLUT_Z * 30, 40, GLUT_Z * 30]);
  });
});
