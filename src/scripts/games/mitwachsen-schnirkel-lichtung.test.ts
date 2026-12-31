// Schnirkel, Traktor, Sandsegler und Muschelboot auf der Lichtung (#298 PZ10): Die Pakete kennen einander nicht, darum
// rechnet Schnirkel über das gemeinsame Pendel (mitwachsen-ride-pendel.ts, `LICHTUNG_ORDER`) die Plätze nach, die
// Traktor, Segler und Muschelboot für ihren Halt am Portalstein versuchen (`triesOf`, nach ihrer Regel), und meidet sie
// alle samt ihrer Linie zum Tor. Hier gegen die echten Halte aus den Paketen: Der Halt jedes früheren Fahrzeugs ist einer
// der Plätze, die Schnirkel für es nachrechnet. Im Kern, weil es die Pakete aller vier Welten braucht (wie
// mitwachsen-muschelboot-lichtung.test.ts). Drei Seeds aus der Stichprobe. Seit PZ15 ist der Schalter an; die Tests schalten ihn trotzdem ausdrücklich.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Point } from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import { LICHTUNG_ORDER } from './mitwachsen-ride-pendel';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  PILZE_PACK,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  worldOf,
} from './test-worlds';
import { seglerRoute } from './worlds/sand/mitwachsen-segler';
import { traktorStop } from './worlds/wald/mitwachsen-traktor';
import { muschelbootRoute, triesOf as muschelTries } from './worlds/wasser/mitwachsen-muschelboot';
import { otherStands, schnirkelRoute, triesOf } from './worlds/pilze/mitwachsen-schnirkel';

const ALL = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK, PILZE_PACK];
const LIVE = ['lava', 'wald', 'sand', 'wasser', 'pilze'] as const;
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

beforeAll(() => LIVE.forEach((g) => tryLive(g)));
afterAll(() => {
  LIVE.forEach((g) => tryLive(g, false));
  forgetWorlds();
});
afterEach(() => forgetWorlds(1));

describe('Schnirkel, Traktor, Sandsegler und Muschelboot auf der Lichtung', () => {
  it('die Reihenfolge der Bodenfahrzeuge auf der Lichtung: Traktor, Segler, Muschelboot, Schnirkel', () => {
    expect(LICHTUNG_ORDER.map((o) => o.gate)).toEqual(['wald', 'sand', 'wasser', 'pilze']);
  });

  it.each([1, 7, 42])(
    'Seed %i: Schnirkel rechnet die Plätze von Traktor, Segler und Muschelboot nach wie ihre Pakete und meidet sie samt ihrem Halt',
    (seed) => {
      const w = worldOf(seed, ALL, { ...DUG, ...BUILT });
      // dieselben Plätze, die das Muschelboot für die früheren rechnet, und die echten Halte sind darunter
      expect(triesOf(w, 'wald')).toEqual(muschelTries(w, 'wald'));
      expect(triesOf(w, 'sand')).toEqual(muschelTries(w, 'sand'));
      expect(triesOf(w, 'wald').map(key)).toContain(key(traktorStop(w)!));
      expect(triesOf(w, 'sand').map(key)).toContain(key(seglerRoute(w)!.stops.out));
      expect(triesOf(w, 'wasser').map(key)).toContain(key(muschelbootRoute(w)!.stops.out));
      const r = schnirkelRoute(w)!;
      for (const p of [...triesOf(w, 'wald'), ...triesOf(w, 'sand'), ...triesOf(w, 'wasser')]) {
        expect(otherStands(w, p)).toBe(true);
        expect(cheb(p, r.stops.out)).toBeGreaterThan(2);
      }
    },
  );
});
