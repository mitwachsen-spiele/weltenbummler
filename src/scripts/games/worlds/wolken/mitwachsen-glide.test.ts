// Glattes Bild der Flieger der Wolkenwelt (#65) auf den echten Strecken: Glitzi (erster Flug von jedem Bett, als
// Begleiter von Bett zu Bett, gerade aus Gletschertal und Grotte, Festfahrt), Trage-Wölkchen und Glitzerblase. Das Bild
// bleibt nah an den Feldern der Regeln, Start und Ziel genau, der Kurs dreht ohne Sprünge, 2D wechselt selten.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import type { RegionId } from '../../../../data/games/mitwachsen';
import { SWING, wrap } from '../../../../lib/games/flight';
import type { RideRoute } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { BAHN_PACK, BUILT, EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { blaseRoute } from './mitwachsen-blase';
import { FERRIES } from './mitwachsen-ferry';
import { buddyRoute, feastRoute, flightRoute } from './mitwachsen-flight';
import { glide, wayOf } from './mitwachsen-glide';

/**
 * Die längsten Flüge (aus `FLIGHT_SEEDS` und `AFAR_SEEDS` in mitwachsen-flight.test.ts: alle vier Lagen), Strecken mit
 * Kehre (42 Festfahrt, 221 gerade aus der Grotte) und Seed 1; im tiefen Lauf dazu 1–20
 */
const SEEDS = seedsFor(
  [...seedRange(1, 20), 48, 657, 107, 62, 26, 313, 42, 221],
  [1, 48, 657, 107, 62, 26, 313, 42, 221],
);
const BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle', 'wolken'];

beforeEach(() => tryWolken());
afterEach(() => tryWolken(false));

/** Alle Strecken der Flieger einer Welt, mit Namen */
function routesOf(w: World): [string, RideRoute][] {
  const out: [string, RideRoute | undefined][] = [
    ...BEDS.filter((b) => b !== 'wolken').map((b): [string, RideRoute | undefined] => [
      `erster Flug ${b}`,
      flightRoute(w, b),
    ]),
    ...BEDS.flatMap((b): [string, RideRoute | undefined][] => [
      [`Begleiter ${b}`, buddyRoute(w, b)],
      [`Begleiter ${b} gerade`, buddyRoute(w, b, true)],
    ]),
    ['Festfahrt', feastRoute(w)],
    ...FERRIES.map((f): [string, RideRoute | undefined] => [f.spec.id, f.route(w, {} as never)]),
    ['Glitzerblase', blaseRoute(w)],
  ];
  return out.filter((e): e is [string, RideRoute] => !!e[1]);
}

/** Abstand von (x, y) zur nächsten Feldmitte des Wegs */
const offCells = (way: readonly (readonly [number, number])[], x: number, y: number) =>
  Math.min(...way.map(([a, b]) => Math.hypot(x - a, y - b)));

describe('Glattes Fliegen auf den echten Strecken (#65)', () => {
  it.each(SEEDS)(
    'Seed %i: nah an den Feldern, Start und Ziel genau, Kurs ohne Sprünge, 2D ohne Hin und Her',
    (seed) => {
      tryWolken();
      const w = worldOf(seed, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK], BUILT);
      const bad: string[] = [];
      const routes = routesOf(w);
      expect(routes.length).toBeGreaterThan(5);
      for (const [name, r] of routes)
        for (const to of ['out', 'home'] as const) {
          if (to === 'home' && (r.loop || r.oneway)) continue;
          const way = wayOf(r, { to });
          const len = way.length - 1;
          const [s, e] = [glide(way, 0), glide(way, len)];
          if (s.x !== way[0]![0] || s.y !== way[0]![1] || e.x !== way[len]![0] || e.y !== way[len]![1])
            bad.push(`${name} ${to}: Start oder Ziel nicht genau`);
          let [prev, turns, worst, far] = [glide(way, 0), 0, 0, 0];
          for (let p = 0.25; p <= len; p += 0.25) {
            const g = glide(way, p);
            far = Math.max(far, offCells(way.slice(Math.max(0, Math.floor(p) - 3), Math.floor(p) + 4), g.x, g.y));
            worst = Math.max(worst, Math.abs(wrap(g.yaw! - prev.yaw!)));
            if (g.dir !== prev.dir) turns++;
            prev = g;
          }
          if (far >= 1) bad.push(`${name} ${to}: ${far.toFixed(2)} Felder neben der Strecke`);
          if (worst > SWING / 4 + 1e-9)
            bad.push(`${name} ${to}: Kurs springt um ${((worst * 180) / Math.PI).toFixed(0)}°`);
          // 2D: höchstens ein Wechsel je 4 Felder (die Treppe allein brächte einen je Feld)
          if (turns > len / 4 + 1) bad.push(`${name} ${to}: ${turns} Richtungswechsel auf ${len} Feldern`);
        }
      expect(bad).toEqual([]);
    },
  );
});
