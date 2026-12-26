// See-Probe der Wasserwelt (#235 W0): nur mit dem Entwickler-Schalter, Größe wie im Konzept (ein Drittel der Fläche),
// still bei reduzierter Bewegung, wenige Modelle im Speicher, nichts im Gleichschritt. Plan: docs/games/wasserwelt.md
// (W0, Bildrate)
import { describe, expect, it } from 'vitest';
import { GAME_COLORS } from '../../../../data/games/mitwachsen';
import { WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState } from '../../mitwachsen-state';
import { worldOf } from '../../test-worlds';
import {
  SEE,
  glanzParts,
  halfRow,
  lakeCells,
  probeBodies,
  probeOf,
  schaumParts,
  shoreCells,
} from './mitwachsen-wasser-probe';
import { pack } from '.';

const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };
const SEE_ONLY = { glanz: false };
const GLANZ = { glanz: true };

describe('See-Probe der Wasserwelt', () => {
  it('nur mit `?entwickler=wasser&probe=…`; sonst zeichnet das Paket keine Probe', () => {
    expect(probeOf('')).toBeNull();
    expect(probeOf('?probe=glanz')).toBeNull(); // ohne die Wasserwelt im Entwickler-Schalter nie
    expect(probeOf('?entwickler=wasser')).toBeNull();
    expect(probeOf('?entwickler=wasser&probe=see')).toEqual(SEE_ONLY);
    expect(probeOf('?entwickler=sand,wasser&probe=glanz')).toEqual(GLANZ);
    expect(probeOf('?entwickler=sand&probe=see')).toBeNull();
    expect(probeOf('?entwickler=wasser&probe=x')).toBeNull();
    expect(probeBodies(null, 0, 0, AT)).toEqual([]);
    // im Test (ohne Adresse) ohne Probe: Seit W5 zeichnet das Paket immer seine Schwimmer, ohne Wasserwelt nichts
    const w = worldOf(1);
    expect(pack.view?.bodies?.(initialState(w, {}), w, AT)).toEqual([]);
    expect(pack).toMatchObject({ id: 'wasser', gate: 'wasser' }); // seit W1 mit eigener Welt (mitwachsen-wasser.test.ts)
  });

  it('der See ist ein Drittel der geplanten Fläche, rund um die Figur: das Bild voll Wasser, das Südufer unten', () => {
    const area = Math.PI * WASSER.shape.rx * WASSER.shape.ry;
    const cells = lakeCells().length;
    expect(cells).toBeGreaterThan(area * 0.3);
    expect(cells).toBeLessThan(area * 0.37);
    const rows = probeBodies(SEE_ONLY, 10, 50, AT);
    expect(rows).toHaveLength(2 * SEE.ry - 1); // je Reihe ein Streifen
    // die Figur steht im See (ihre Reihe gehört dazu), nach Norden reicht er weit über das Bild hinaus (dort zeigt die
    // Ansicht nur etwa 7 Reihen), das Südufer liegt gut 10 Reihen hinter ihr
    expect(rows.some((b) => b.y === 50)).toBe(true);
    expect(Math.min(...rows.map((b) => b.y))).toBeLessThan(50 - 20);
    expect(Math.max(...rows.map((b) => b.y))).toBeGreaterThanOrEqual(50 + 10);
    expect(rows.every((b) => b.flat && b.foot === 0 && b.x === 10)).toBe(true);
    // jede Reihe so breit wie die Ellipse, in den Farben des Kerns
    for (const b of rows) {
      const [, r, , , w, , color] = b.parts[0]!;
      expect(w).toBe(2 * halfRow(b.y - (50 - SEE.ahead)) + 1);
      expect(r).toBe(-w / 2);
      expect([GAME_COLORS.water, GAME_COLORS.waterLight]).toContain(color);
    }
  });

  it('mit Glanz: ein Licht auf etwa 27 Feldern See und Schaum auf jedem dritten Feld des Ufers, nie alle in derselben Stufe', () => {
    const all = probeBodies(GLANZ, 0, 0, AT);
    const glanz = all.filter((b) => b.id.startsWith('wasser:probe:glanz:'));
    const schaum = all.filter((b) => b.id.startsWith('wasser:probe:schaum:'));
    expect(glanz).toHaveLength(Math.round(lakeCells().length / SEE.per));
    expect(schaum).toHaveLength(Math.ceil(shoreCells().length / SEE.foamEvery));
    expect(new Set(glanz.map((b) => b.key)).size).toBeGreaterThan(1);
    expect(new Set(schaum.map((b) => b.key)).size).toBeGreaterThan(1);
    // Glanz und Schaum liegen auf dem See
    const lake = new Set(lakeCells().map(([x, y]) => `${x},${y - SEE.ahead}`));
    for (const b of [...glanz, ...schaum]) expect(lake.has(`${b.x},${b.y}`), b.id).toBe(true);
    expect(glanzParts(0)).toHaveLength(1);
    expect(schaumParts(0)).toHaveLength(2);
    // kein Gold, keine neue Farbe: nur Wasser und Weiß
    for (const b of all)
      for (const p of b.parts) expect([GAME_COLORS.water, GAME_COLORS.waterLight, '#ffffff']).toContain(p[6]);
  });

  it('bewegt sich in festen Stufen (wenige Modelle), bei reduzierter Bewegung und „Kamera bewegen: aus“ still', () => {
    const keys = new Set<string>();
    for (let now = 0; now < 20_000; now += 37)
      for (const b of probeBodies(GLANZ, 0, 0, { ...AT, now })) if (!b.id.includes(':see:')) keys.add(b.key);
    expect(keys.size).toBe(SEE.stages + SEE.foamStages);
    const at = (now: number, o: Partial<RideAt>) => probeBodies(GLANZ, 0, 0, { ...AT, now, ...o }).map((b) => b.key);
    expect(at(5000, { reduced: true })).toEqual(at(0, { reduced: true }));
    expect(at(5000, { calm: true })).toEqual(at(0, { calm: true }));
    expect(at(5000, {})).not.toEqual(at(0, {}));
    // die Streifen des Sees ändern sich nie (ein Modell je Breite und Farbe)
    const rows = (now: number) => probeBodies(SEE_ONLY, 0, 0, { ...AT, now }).map((b) => b.key);
    expect(rows(5000)).toEqual(rows(0));
  });
});
