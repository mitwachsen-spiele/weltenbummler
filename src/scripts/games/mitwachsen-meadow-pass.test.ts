// Auf dem Weg an den eigenen Platz an Wartenden vorbei (`passBy`, `makeWay` in mitwachsen-meadow.ts, #197 H1)
import { describe, expect, it } from 'vitest';
import { NEAR_SPOT, makeWay, meadowSpots, passBy } from './mitwachsen-meadow';
import { worldOf } from './test-worlds';

const world = worldOf(1);
const open = [] as const;
/** Zwei Felder der Wiese der Lichtung nebeneinander (von a nach Osten zu b), beide begehbar */
const pair = (() => {
  const spots = new Set(meadowSpots(world, 'lichtung').map(([x, y]) => `${x},${y}`));
  const [x, y] = meadowSpots(world, 'lichtung').find(([x, y]) => spots.has(`${x + 1},${y}`))!;
  return { a: [x, y] as const, b: [x + 1, y] as const };
})();
const walker = (id: string, [x, y]: readonly [number, number], spawn: readonly [number, number], mode = 'home') => ({
  id,
  x,
  y,
  dir: 's' as const,
  realm: 'lichtung' as const,
  mode,
  spawn,
});

describe('passBy: auf dem Weg an seinen Platz an Wartenden vorbei', () => {
  it('steht auf dem nächsten Feld ein Tier nah an seinem Platz, tauschen beide die Felder', () => {
    const a = walker('a', pair.a, [pair.a[0] + 7, pair.a[1]]);
    const b = walker('b', pair.b, pair.b);
    expect(passBy({ openGates: open, animals: [a, b] }, world, a, 'e')).toBe(true);
    expect([a.x, a.y, b.x, b.y]).toEqual([...pair.b, ...pair.a]);
    expect(a.dir).toBe('e');
  });

  it('nicht mit einem Tier fern von seinem Platz, einem in anderem Zustand, ohne Richtung oder auf ein leeres Feld', () => {
    const a = walker('a', pair.a, [pair.a[0] + 7, pair.a[1]]);
    const far = walker('b', pair.b, [pair.b[0] + NEAR_SPOT + 1, pair.b[1]]);
    expect(passBy({ openGates: open, animals: [a, far] }, world, a, 'e')).toBe(false);
    const following = walker('b', pair.b, pair.b, 'follow');
    expect(passBy({ openGates: open, animals: [a, following] }, world, a, 'e')).toBe(false);
    expect(passBy({ openGates: open, animals: [a, walker('b', pair.b, pair.b)] }, world, a, undefined)).toBe(false);
    expect(passBy({ openGates: open, animals: [a] }, world, a, 'e')).toBe(false);
    expect([a.x, a.y]).toEqual(pair.a);
  });

  it('makeWay: auf dem Weg an den Platz tauscht es, sonst nicht (ohne Platz im Iglu)', () => {
    const a = walker('a', pair.a, [pair.a[0] + 7, pair.a[1]]);
    const b = walker('b', pair.b, pair.b);
    const s = { openGates: open, animals: [a, b] };
    expect(makeWay(s, world, a, 'e', new Map(), false)).toBe(false);
    expect(makeWay(s, world, a, 'e', new Map(), true)).toBe(true);
    expect([a.x, a.y]).toEqual(pair.b);
  });
});
