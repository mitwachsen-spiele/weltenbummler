// Dauer der Fahrt der Öffnung des Traktors (#175 Aufgabe D7; hier, weil sie Wald-Paket und Fahr-Engine zusammen
// braucht): Dass er sich je Bild höchstens um `TURN` dreht, holt er an den engsten Bögen mit Langsamer (`settleSlow`),
// nicht mit einer Kriechfahrt über die ganze Strecke: Die Ecken werden nur um die Stellen enger, an denen es klemmt
// (`bendLine` mit `local`, der enge Gang am Grottenbett), auf dem Waldweg bleiben sie weit. Ein Ereignis für ein
// kleines Kind darf nicht lange dauern (keine langen Wege bei Ereignissen).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Fahren auf dem Bogen“), docs/games/waldwelt.md (#175 D7)

import { describe, expect, it } from 'vitest';
import { bendFor } from '../../lib/games/bend';
import { RIDES } from '../../data/games/mitwachsen-rides';
import { emptyTicks } from './worlds/fahrt/mitwachsen-ride-pace';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  WALD_PACK,
  WOLKEN_PACK,
  seedRange,
  seedsFor,
  worldOf,
} from './test-worlds';
import { BEDS, torRoute } from './worlds/wald/mitwachsen-traktor-tor';
import { traktorRoute } from './worlds/wald/mitwachsen-traktor';
import { sharpAt } from './worlds/wald/mitwachsen-traktor-weg';

const ALL = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK];
/** Wie der Guard (mitwachsen-bogen-guard.test.ts): Stichprobe und Regressions-Seeds (darunter 233), tief 1–20 */
const SEEDS = seedsFor(seedRange(1, 20), [1, 7, 42]);
/**
 * So viel länger (Faktor) darf eine Fahrt der Öffnung durch das Langsamer an den engsten Bögen höchstens dauern als mit
 * dem gewöhnlichen Langsamer (`SLOW` an jeder engen Stelle, wie vor D7). Gemessen über Seeds 1–20 und die
 * Regressions-Seeds: höchstens 1,264 (Seed 233 vom Grottenbett, 53,0 → 67,0 s), sonst höchstens 1,115. Bis #187 E1
 * waren es 1,236 (59,2 → 73,2 s; vor #175 D7 64,5 s) und die Grenze 1,25: Seit E1 bremst das sanfte Anfahren am Bett
 * nicht mehr zusätzlich zum Langsamer (`brake`), beide Fahrten wurden kürzer, die gewöhnliche mehr (der enge Gang liegt
 * gleich am Bett, dort muss `settleSlow` das Langsamer nun selbst holen). Vor den örtlich engen Ecken waren es 1,725
 * (110 s)
 */
const LONGER = 1.28;
/**
 * So lange (Takte zu 100 ms) dauert eine Fahrt der Öffnung leer höchstens: gemessen höchstens 67,0 s (Seed 233 vom
 * Grottenbett, sonst bis 54,4 s; bis #187 E1 73,2 und 56,7 s); mit dem Bogen, der überall eng wurde, waren es dort 110 s
 */
const LONGEST = 800;

describe('Fahrt der Öffnung des Traktors: an den engsten Bögen langsam, nicht lang (#175 D7)', () => {
  const spec = RIDES.find((r) => r.id === 'traktor')!;

  it.each(SEEDS)('Seed %i: jede Fahrt höchstens LONGER länger als mit dem gewöhnlichen Langsamer', (seed) => {
    const w = worldOf(seed, ALL, { ...DUG, ...BUILT });
    for (const bett of BEDS) {
      const r = torRoute(w, bett, traktorRoute(w)?.stops.home);
      if (!r) continue;
      const b = bendFor(r)!;
      const base = { ...r, slow: r.slow && { at: sharpAt(b.curve, b.arcs), width: r.slow.width } };
      const [a, z] = [emptyTicks(spec, r), emptyTicks(spec, base)];
      expect(a, `Seed ${seed} vom Bett ${bett}: ${a / 10} s`).toBeLessThanOrEqual(LONGEST);
      expect(a / z, `Seed ${seed} vom Bett ${bett}: ${z / 10} → ${a / 10} s`).toBeLessThanOrEqual(LONGER);
    }
  });
});
