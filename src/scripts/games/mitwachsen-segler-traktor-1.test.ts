// Sandsegler und Traktor auf der Lichtung (#217 Aufgabe 9, Prüfung zu #231): Die Pakete kennen einander nicht, darum
// rechnet der Segler die Plätze nach, die der Traktor für seinen Halt am Portalstein des Waldes versucht (`traktorTries`
// in worlds/sand/mitwachsen-segler.ts, mit dem Weg des Traktors auf der Lichtung), und meidet sie alle. Hier gegen den
// echten Halt des Traktors (`traktorStop`, der erste Platz, von dem seine Strecke geht, #199): Er ist immer einer der
// nachgerechneten Plätze, über Seeds 1–30 (im tiefen Lauf 1–100) und die großen Seeds des Traktors, darunter 204429183,
// wo er nicht der erste ist. Dazu: Beide Halte des Seglers sind ganz eben (der Wagen steht flach auf ihnen). Im Kern,
// weil es die Pakete beider Welten braucht. Bis Aufgabe 14 nur mit Schalter. Die Seeds liegen reihum in drei Dateien
// (`mitwachsen-segler-traktor-1` bis `-3`, sonst gleich): je Seed eine ganze Welt mit allen Paketen, am Stück in einer
// Datei auf dem Runner bis 433 s im tiefen Lauf; so laufen sie in der Pipeline auf mehreren Workern (`DEEP_CUTS` und
// `COV_CUTS` in vitest.config.ts)
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import { standHeight } from './mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  SAND_PACK,
  TRAKTOR_SEEDS,
  WALD_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from './test-worlds';
import { seglerRoute, traktorTries } from './worlds/sand/mitwachsen-segler';
import { padOf } from './worlds/sand/mitwachsen-segler-weg';
import { traktorStop } from './worlds/wald/mitwachsen-traktor';

const PACKS_ALL = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK];
const SAVED = { ...DUG, ...BUILT };
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
/** Diese Datei: Block `BLOCK` von `BLOCKS` der Seeds, reihum verteilt */
const BLOCK = 1;
const BLOCKS = 3;
const SEEDS = [...seedsFor(seedRange(1, 100), seedRange(1, 30)), ...TRAKTOR_SEEDS].filter(
  (_, i) => i % BLOCKS === BLOCK - 1,
);

beforeAll(() => {
  tryLive('lava');
  tryLive('wald');
  tryLive('sand');
});
afterAll(() => {
  tryLive('sand', false);
  tryLive('wald', false);
  tryLive('lava', false);
  forgetWorlds();
});
afterEach(() => forgetWorlds(1));

describe('Sandsegler und Traktor auf der Lichtung', () => {
  it.each(SEEDS)(
    'Seed %i: der Halt des Traktors ist einer der Plätze, die der Segler meidet; beide Halte des Seglers sind eben',
    (seed) => {
      const w = worldOf(seed, PACKS_ALL, SAVED);
      const at = traktorStop(w);
      expect(at).toBeDefined();
      expect(traktorTries(w).map(key)).toContain(key(at!));
      if (seed === 204429183) expect(key(traktorTries(w)[0]!)).not.toBe(key(at!)); // der Fall aus #199
      const r = seglerRoute(w)!;
      expect(r).toBeDefined();
      for (const stop of [r.stops.home, r.stops.out]) {
        const hs = padOf(stop).map((p) => standHeight(w, ['sand'], ...p));
        expect(new Set(hs).size, `Halt ${key(stop)}`).toBe(1);
      }
    },
  );
});
