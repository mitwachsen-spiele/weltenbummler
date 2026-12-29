// Muschelboot, Traktor und Sandsegler auf der Lichtung (#235 W10b): Die Pakete kennen einander nicht, darum rechnet das
// Muschelboot über das gemeinsame Pendel (mitwachsen-ride-pendel.ts, `LICHTUNG_ORDER`) die Plätze nach, die Traktor und
// Segler für ihren Halt am Portalstein versuchen (`triesOf`, nach ihrer Regel), und meidet sie alle samt ihrer Linie zum
// Tor. Hier gegen die echten Halte aus den Paketen: Der Halt des Traktors (`traktorStop`) ist einer der nachgerechneten
// Plätze, und es sind dieselben, die der Segler für ihn rechnet (`traktorTries`); der Halt des Seglers (sein Pendel) ist
// einer der Plätze, die das Muschelboot für ihn nachrechnet. Im Kern, weil es die Pakete aller drei Welten braucht (wie
// mitwachsen-segler-traktor-1.test.ts). Drei Seeds aus der Stichprobe. Bis W12 nur mit Schalter.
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
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  worldOf,
} from './test-worlds';
import { seglerRoute, traktorTries } from './worlds/sand/mitwachsen-segler';
import { traktorStop } from './worlds/wald/mitwachsen-traktor';
import { muschelbootRoute, otherStands, triesOf } from './worlds/wasser/mitwachsen-muschelboot';

const ALL = [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK];
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

beforeAll(() => {
  tryLive('lava');
  tryLive('wald');
  tryLive('sand');
  tryLive('wasser');
});
afterAll(() => {
  tryLive('wasser', false);
  tryLive('sand', false);
  tryLive('wald', false);
  tryLive('lava', false);
  forgetWorlds();
});
afterEach(() => forgetWorlds(1));

describe('Muschelboot, Traktor und Sandsegler auf der Lichtung', () => {
  it('die Reihenfolge der Bodenfahrzeuge auf der Lichtung: Traktor, Segler, Muschelboot', () => {
    // danach Schnirkel des Pilzwalds (#298 PZ10, mitwachsen-schnirkel-lichtung.test.ts): Er meidet das Muschelboot
    expect(LICHTUNG_ORDER.map((o) => o.gate)).toEqual(['wald', 'sand', 'wasser', 'pilze']);
  });

  it.each([1, 7, 42])(
    'Seed %i: das Muschelboot rechnet die Plätze von Traktor und Segler nach wie ihre Pakete und meidet sie samt ihrem Halt',
    (seed) => {
      const w = worldOf(seed, ALL, { ...DUG, ...BUILT });
      // dieselben Plätze, die der Segler für den Traktor rechnet, und der echte Halt des Traktors ist darunter
      expect(triesOf(w, 'wald')).toEqual(traktorTries(w));
      expect(triesOf(w, 'wald').map(key)).toContain(key(traktorStop(w)!));
      // der echte Halt des Seglers ist einer der Plätze, die das Muschelboot für ihn nachrechnet
      expect(triesOf(w, 'sand').map(key)).toContain(key(seglerRoute(w)!.stops.out));
      const r = muschelbootRoute(w)!;
      for (const p of [...triesOf(w, 'wald'), ...triesOf(w, 'sand')]) {
        expect(otherStands(w, p)).toBe(true);
        expect(cheb(p, r.stops.out)).toBeGreaterThan(2);
      }
    },
  );
});
