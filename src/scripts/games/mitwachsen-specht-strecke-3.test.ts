// Traktor zum Spechtbaum, Strecke über viele Seeds (#147 Aufgabe 9, die übrigen Tests in mitwachsen-specht.test.ts): jede
// Welt hat an jedem Bett Platz für den Traktor und eine Strecke bis ans Waldbett, sonst schliefe das Kind dort ein, und
// nichts antwortete (kein Blatt, kein Traktor). Im tiefen Lauf Seeds 1–100. Die Seeds liegen reihum in drei Dateien
// (`mitwachsen-specht-strecke-1` bis `-3`, sonst gleich): je Seed eine ganze Welt mit allen Paketen, zusammen gut 100 Welten
// (auf dem Runner bis 390 s am Stück in einer Datei); so laufen sie in der Pipeline auf mehreren Workern und in gates:ci
// in zwei Teilen (`DEEP_CUTS` in vitest.config.ts)
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import type { World } from './mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  LAVA_PACK,
  PACKS,
  WALD_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from './test-worlds';
import { footRoute } from './worlds/wolken/mitwachsen-flight';
import { traktorRoute } from './worlds/wald/mitwachsen-traktor';
import { BEDS, seatAt, torRoute } from './worlds/wald/mitwachsen-traktor-tor';

/** Diese Datei: Block `BLOCK` von `BLOCKS` der Seeds, reihum verteilt */
const BLOCK = 3;
const BLOCKS = 3;
const SEEDS = seedsFor(seedRange(1, 100)).filter((_, i) => i % BLOCKS === BLOCK - 1);

afterEach(() => {
  tryLive('wald', false);
  tryLive('lava', false);
});
afterAll(() => forgetWorlds());

/** Welt eines Seeds mit allen Paketen, ganz gebautem Gleis, Wolken-, Lava- und Wald-Welt bei eingeschalteten Schaltern */
function worldFor(seed: number): World {
  tryLive('lava');
  tryLive('wald');
  return worldOf(seed, [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK], BUILT);
}

describe('Mit dem Traktor zum Spechtbaum: Strecke', () => {
  it.each(SEEDS)('Seed %i: an jedem Bett Platz für den Traktor und eine Strecke', (seed) => {
    const w = worldFor(seed);
    const halt = traktorRoute(w)?.stops.home;
    expect(halt, 'Halt am Waldbett').toBeDefined();
    expect(footRoute(w), 'Glitzis Flug zum Fuß der Treppe').toBeDefined();
    for (const bett of BEDS) {
      expect(seatAt(w, bett), `Platz am Bett ${bett}`).not.toBeNull();
      expect(torRoute(w, bett, halt), `Strecke vom Bett ${bett}`).toBeDefined();
    }
    forgetWorlds(1);
  });
});
