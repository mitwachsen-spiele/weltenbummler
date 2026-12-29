// Pilz-Probe des Pilzwalds (#298 PZ0): nur mit dem Entwickler-Schalter, Dichte wie geplant, wenige Modelle im Speicher,
// kein Gold, nichts bewegt sich, die Figur bleibt frei. Muster: die See-Probe der Wasserwelt (#235 W0).
// Plan: docs/games/pilzwelt.md (PZ0, Bildrate)
import { describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { GOLD as PLATE_GOLD } from '../../../../data/games/mitwachsen-portals';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { initialState } from '../../mitwachsen-state';
import { worldOf } from '../../test-worlds';
import { HAIN, HUETE, kleinPartsOf, probeBodies, probeOf, riesePartsOf, spotsOf } from './mitwachsen-pilze-probe';
import { pack } from '.';

const PILZE_ONLY = { dicht: false };
const DICHT = { dicht: true };
/** Gold der Aktionen (Knöpfe, Einstieg, Torplatten): kommt in der Probe nie vor */
const GOLDS: readonly string[] = [ACTION_GOLD, PLATE_GOLD.top, PLATE_GOLD.side, PLATE_GOLD.light];

describe('Pilz-Probe des Pilzwalds', () => {
  it('nur mit `?entwickler=pilze&probe=…`; sonst zeichnet das Paket keine Probe', () => {
    expect(probeOf('')).toBeNull();
    expect(probeOf('?probe=dicht')).toBeNull(); // ohne den Pilzwald im Entwickler-Schalter nie
    expect(probeOf('?entwickler=pilze')).toBeNull();
    expect(probeOf('?entwickler=pilze&probe=pilze')).toEqual(PILZE_ONLY);
    expect(probeOf('?entwickler=wasser,pilze&probe=dicht')).toEqual(DICHT);
    expect(probeOf('?entwickler=wasser&probe=pilze')).toBeNull();
    expect(probeOf('?entwickler=pilze&probe=x')).toBeNull();
    const w = worldOf(1);
    expect(probeBodies(null, w, 0, 0)).toEqual([]);
    // im Test (ohne Adresse) ohne Probe: Das Paket zeichnet keine Körper der Probe; ohne Pilzwald auch keine Orte (PZ7)
    expect(pack.view?.bodies?.(initialState(w, {}), w, { now: 0, frac: 0, reduced: false, lit: false })).toEqual([]);
    expect(pack).toMatchObject({ id: 'pilze', gate: 'pilze' });
    expect(pack).toHaveProperty('place'); // seit PZ1 mit eigener Welt (Grundriss, mitwachsen-pilze.test.ts)
    expect(initialState(w, {}).player).toBeDefined();
  });

  it('ein Hain so groß wie die Fläche des Pilzwalds: ein Riesenpilz auf etwa 36 Feldern, mit `dicht` auf etwa 16', () => {
    const area = Math.PI * PILZE.shape.rx * PILZE.shape.ry;
    const loose = spotsOf(HAIN.every, HAIN.jitter, 1);
    const dense = spotsOf(HAIN.denseEvery, HAIN.jitter, 1);
    expect(area / loose.length).toBeGreaterThan(30);
    expect(area / loose.length).toBeLessThan(42);
    expect(area / dense.length).toBeGreaterThan(13);
    expect(area / dense.length).toBeLessThan(19);
    // alle Stellen in der Fläche, um die Figur zwei Felder frei, keine doppelt
    for (const [dx, dy] of [...loose, ...dense]) {
      expect((dx / PILZE.shape.rx) ** 2 + (dy / PILZE.shape.ry) ** 2).toBeLessThan(1);
      expect(Math.max(Math.abs(dx), Math.abs(dy))).toBeGreaterThan(HAIN.clear);
    }
    expect(new Set(loose.map(String)).size).toBe(loose.length);
  });

  it('rund um die Figur, nie auf festen Feldern, auf der Höhe des Bodens; mit `dicht` mehr Riesenpilze und kleine Pilze', () => {
    const w = worldOf(1);
    const [x, y] = w.homes.lichtung.bed;
    const few = probeBodies(PILZE_ONLY, w, x, y + 1);
    const many = probeBodies(DICHT, w, x, y + 1);
    expect(few.length).toBeGreaterThan(60);
    expect(many.filter((b) => b.id.includes(':riese:')).length).toBeGreaterThan(few.length * 1.8);
    expect(many.some((b) => b.id.includes(':klein:'))).toBe(true);
    for (const b of many) {
      const cell = w.cell(b.x, b.y);
      expect(cell.solid, b.id).toBe(false);
      expect(b.z).toBe(cell.h);
      expect(b.foot).toBe(0);
    }
    expect(new Set(many.map((b) => b.id)).size).toBe(many.length);
  });

  it('wenige Modelle (je Größe und Farbe eines), drei Lagen je Hut, kein Gold, nichts bewegt sich', () => {
    const w = worldOf(1);
    const keys = new Set(probeBodies(DICHT, w, 0, 0).map((b) => b.key));
    expect(keys.size).toBeLessThanOrEqual(3 * HUETE.length + HUETE.length);
    for (let size = 0; size < 3; size++)
      for (let color = 0; color < HUETE.length; color++) {
        const parts = riesePartsOf(size, color);
        expect(parts).toHaveLength(4); // Stiel und drei Lagen
        // die Figur (etwa 1,3 Felder hoch) geht unter jedem Hut durch
        expect(parts[1]![2]).toBeGreaterThan(1.6);
        for (const p of parts) expect(GOLDS).not.toContain(p[6]);
      }
    for (const p of kleinPartsOf(0)) expect(GOLDS).not.toContain(p[6]);
    // ohne Zeit: Jedes Bild zeichnet dieselben Körper an denselben Stellen
    expect(probeBodies(DICHT, w, 0, 0)).toEqual(probeBodies(DICHT, w, 0, 0));
  });
});
