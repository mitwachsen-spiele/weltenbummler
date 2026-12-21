// Bildraten-Probe der Wüstenwelt (#217 Aufgabe 0): nur mit dem Entwickler-Schalter, Größe wie im Entwurf, still bei
// reduzierter Bewegung, wenige Modelle im Speicher. Seit Aufgabe 2b nur noch die Sturmglocke (die Sandfahnen sind echt,
// mitwachsen-sand-berg.test.ts). Plan: docs/games/wuestenwelt.md (Aufgabe 0, Bildrate)
import { describe, expect, it } from 'vitest';
import type { RideAt } from '../../mitwachsen-ride-view';
import { GLOCKE, glockeParts, probeBodies, probeOf } from './mitwachsen-sand-probe';
import { pack } from '.';

const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: false };

describe('Bildraten-Probe der Wüstenwelt', () => {
  it('nur mit `?entwickler=sand&probe=sturm`; sonst zeichnet das Paket keine Körper der Probe', () => {
    expect(probeOf('')).toBeNull();
    expect(probeOf('?probe=sturm')).toBeNull(); // ohne die Wüste im Entwickler-Schalter nie
    expect(probeOf('?entwickler=sand')).toBeNull();
    expect(probeOf('?entwickler=sand&probe=sturm')).toEqual({ glocke: true });
    expect(probeOf('?entwickler=wald,sand&probe=sturm')).toEqual({ glocke: true });
    expect(probeOf('?entwickler=sand&probe=fahnen')).toBeNull(); // seit Aufgabe 2b echt auf den Sandbergen
    expect(probeOf('?entwickler=sand&probe=x')).toBeNull();
    expect(probeBodies(null, 0, 0, AT)).toEqual([]);
    expect('build' in pack).toBe(true); // seit Aufgabe 2 mit eigener Welt (Grundriss)
  });

  it('Sturmglocke: ein Objekt mit 48 Bändern, 12 Körnchen und Haube, 34 Felder breit, 14 hoch, vor der Figur im Norden', () => {
    const [g, ...rest] = probeBodies({ glocke: true }, 10, 20, AT);
    expect(rest).toEqual([]);
    expect(g).toMatchObject({ x: 10, y: 20 - GLOCKE.ahead, landmark: true });
    const parts = glockeParts(0);
    expect(parts).toHaveLength(64);
    const reach = Math.max(
      ...parts.map(([f, r, , l, w]) => Math.max(Math.abs(f), Math.abs(f + l), Math.abs(r), Math.abs(r + w))),
    );
    expect(reach).toBeGreaterThan(16);
    expect(reach).toBeLessThan(19);
    expect(Math.max(...parts.map(([, , z, , , h]) => z + h))).toBeCloseTo(GLOCKE.tall - 2 + 3 * 0.6 + 0.6, 5);
  });

  it('dreht in festen Stufen (wenige Modelle), bei reduzierter Bewegung und „Kamera bewegen: aus“ still', () => {
    const keys = new Set<string>();
    for (let now = 0; now < 20_000; now += 37)
      for (const b of probeBodies({ glocke: true }, 0, 0, { ...AT, now })) keys.add(b.key);
    expect(keys.size).toBe(GLOCKE.stages);
    const at = (now: number, o: Partial<RideAt>) =>
      probeBodies({ glocke: true }, 0, 0, { ...AT, now, ...o }).map((b) => b.key);
    expect(at(5000, { reduced: true })).toEqual(at(0, { reduced: true }));
    expect(at(5000, { calm: true })).toEqual(at(0, { calm: true }));
    expect(at(5000, {})).not.toEqual(at(0, {}));
  });
});
