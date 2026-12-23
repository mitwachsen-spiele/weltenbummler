import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  GangMeter,
  WARMUP,
  WINDOW,
  quantile,
  resultText,
  settingsLine,
  statsLine,
  sweep,
} from './gang-meter';

describe('Test-Gang: Messung', () => {
  it('Anteile einer Liste (nächster Rang)', () => {
    expect(quantile([], 0.5)).toBe(0);
    expect(quantile([5], 0.95)).toBe(5);
    expect(quantile([4, 1, 3, 2], 0.5)).toBe(2);
    expect(quantile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.95)).toBe(10);
    expect(quantile([1, 2, 3], 0)).toBe(1);
  });

  it('Bilder je Sekunde und Bildzeit nach dem Anlauf; die ersten Bilder zählen nicht', () => {
    const m = new GangMeter();
    let t = 1000;
    m.frame(t, false);
    for (let i = 0; i < WARMUP; i++) m.frame((t += 100), false); // langsamer Anlauf (Shader bauen)
    for (let i = 0; i < 100; i++) m.frame((t += i === 50 ? 50 : 20), false);
    const s = m.stats();
    expect(s.frames).toBe(100);
    expect(s.p50).toBe(20);
    expect(s.p95).toBe(20);
    expect(s.max).toBe(50);
    expect(s.fps).toBeCloseTo(100_000 / (99 * 20 + 50), 6);
    expect(s.input).toBeNull();
  });

  it('blickt höchstens `WINDOW` Bilder zurück', () => {
    const m = new GangMeter();
    let t = 0;
    for (let i = 0; i < WARMUP + WINDOW + 50; i++) m.frame((t += 16), false);
    expect(m.stats().frames).toBe(WINDOW);
  });

  it('Verzögerung der Eingabe: vom Tippen bis das erste bewegte Bild gezeigt ist (Beginn des nächsten Bildes)', () => {
    const m = new GangMeter();
    m.frame(100, false);
    m.input(110);
    m.input(115); // die erste wartende zählt
    m.begin(116);
    m.frame(120, false); // noch nichts bewegt
    m.begin(133);
    m.frame(150, true); // bewegt, gezeigt beim nächsten Bild
    m.begin(166);
    m.frame(180, true);
    expect(m.stats().input).toEqual({ n: 1, p50: 56, max: 56 });
    m.input(200);
    m.begin(201); // nichts gezeichnet: wartet weiter
    m.frame(210, true);
    m.begin(260);
    expect(m.stats().input).toEqual({ n: 2, p50: 56, max: 60 });
    for (let i = 0; i < 70; i++) {
      m.input(300 + i * 10);
      m.frame(302 + i * 10, true);
      m.begin(305 + i * 10);
    }
    expect(m.stats().input?.n).toBe(64);
    expect(m.stats().input?.max).toBe(5);
    m.input(1500);
    m.frame(1510, true);
    m.reset();
    m.begin(1520);
    expect(m.stats().input).toBeNull();
  });

  it('reset beginnt neu, mit Anlauf', () => {
    const m = new GangMeter();
    let t = 0;
    for (let i = 0; i < 60; i++) m.frame((t += 16), true);
    m.input(t);
    m.reset();
    for (let i = 0; i < WARMUP; i++) m.frame((t += 16), true);
    expect(m.stats().frames).toBe(0);
    expect(m.stats().fps).toBe(0);
    expect(m.stats().max).toBe(0);
  });

  it('Zeilen und Text zum Kopieren auf Deutsch, mit Gerät und allen Einstellungen', () => {
    expect(settingsLine(DEFAULT_SETTINGS)).toBe(
      'Schulter · Wände fein · Decke an · Pixel 1,0 · Schatten aus · Mitdrehen aus',
    );
    expect(settingsLine({ view: 'ich', fine: false, ceiling: false, dpr: 1.5, autoTurn: true })).toBe(
      'Ich-Sicht · Wände einfach · Decke aus · Pixel 1,5 · Schatten aus · Mitdrehen an',
    );
    expect(settingsLine({ ...DEFAULT_SETTINGS, view: 'oben' })).toMatch(/^von oben/);
    const stats = { frames: 10, fps: 58.24, p50: 16.6, p95: 18.1, max: 33.3, input: { n: 3, p50: 41.2, max: 80.6 } };
    expect(statsLine(stats)).toBe(
      '58,2 B/s · Bildzeit 16,6/18,1/33,3 ms (Median/95 %/max) · Eingabe 41 ms (max 81, n 3) · 10 Bilder',
    );
    expect(statsLine({ ...stats, input: null })).toContain('Eingabe – (n 0)');
    const text = resultText([{ settings: DEFAULT_SETTINGS, stats }], { ua: 'Tablet', w: 1024, h: 768, dpr: 2 });
    expect(text.split('\n')).toEqual([
      'Test-Gang Pyramide (#234 P0) · 1024×768 px, Gerät-Pixel 2,0 · Tablet',
      `- ${settingsLine(DEFAULT_SETTINGS)}: ${statsLine(stats)}`,
    ]);
  });

  it('Durchlauf: 16 Messungen, jede Kombination einmal, Mitdrehen bleibt', () => {
    const all = sweep({ ...DEFAULT_SETTINGS, autoTurn: true });
    expect(all).toHaveLength(16);
    expect(new Set(all.map((s) => JSON.stringify(s))).size).toBe(16);
    expect(all.every((s) => s.autoTurn && s.view !== 'oben')).toBe(true);
    expect(sweep()[0]).toEqual(DEFAULT_SETTINGS);
  });
});
