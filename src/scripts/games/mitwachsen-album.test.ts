// Lage der Leiste unten (albumLayout): Mit den Funden der Buddelstellen passt sie auch aufs schmale Handy
import { describe, expect, it } from 'vitest';
import { albumLayout, type Bar } from './mitwachsen-album';

const bar = (width: number, height = 640): Bar => ({ width, height, zoom: 1, now: 0, reduced: false, bottomInset: 0 });

describe('Leiste unten mit Funden', () => {
  it('passt bei 320 px mit acht Arten, Zeichen der Gegend und sechs Funden ganz ins Bild', () => {
    const sc = bar(320);
    const l = albumLayout(sc, 9, 1, 6);
    expect(l.x).toBeGreaterThanOrEqual(0);
    expect(l.x + l.total).toBeLessThanOrEqual(sc.width);
    expect(l.size).toBeGreaterThanOrEqual(26);
    // die Funde stehen als eigene Reihe darüber, ohne die Arten zu berühren
    const f = l.findsAt!;
    expect(f.x).toBeGreaterThanOrEqual(0);
    expect(f.x + f.total).toBeLessThanOrEqual(sc.width);
    expect(f.y + l.small + 3).toBeLessThan(l.y - 3);
    expect(f.total).toBe(6 * l.small + 5 * 6);
  });

  it('passt bei 320 px auch ohne Zeichen der Gegend', () => {
    const l = albumLayout(bar(320), 8, 0, 6);
    expect(l.x).toBeGreaterThanOrEqual(0);
    expect(l.x + l.total).toBeLessThanOrEqual(320);
    expect(l.findsAt!.x + l.findsAt!.total).toBeLessThanOrEqual(320);
  });

  it('hält die Funde auf breitem Bild in derselben Reihe', () => {
    const l = albumLayout(bar(1280, 800), 9, 1, 6);
    expect(l.findsAt).toBeUndefined();
    expect(l.x).toBeGreaterThanOrEqual(12);
    expect(l.x + l.total).toBeLessThanOrEqual(1280 - 12);
  });

  it('bleibt ohne Funde wie bisher', () => {
    const l = albumLayout(bar(320), 9, 1, 0);
    expect(l.findsAt).toBeUndefined();
    expect(l.size).toBe(26);
    expect(l.x + l.total).toBeLessThanOrEqual(320);
  });
});
