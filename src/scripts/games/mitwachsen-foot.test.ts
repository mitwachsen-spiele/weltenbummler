// Sonderfall Wolkenbett für jedes Fahrzeug der Öffnung (mitwachsen-foot.ts, #217 Aufgabe 1): der Fuß der Treppe, der Weg
// am Boden aus einer Welt hinaus, ob ein Fahrzeug dort wartet und ob Glitzi das Kind gerade dort absetzt. Bis Aufgabe 1
// lag das im Paket der Wald-Welt (Traktor und Specht) und der Wolkenwelt (Glitzis Flug zum Fuß der Treppe).
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryLive } from '../../data/games/mitwachsen-live';
import { FLOWN, FOOT_NEAR, GLITZI, footOf, landsAtFoot, waitsAtFoot, wheelsOut } from './mitwachsen-foot';
import { spechtWaits, withSpecht } from './mitwachsen-specht-save';
import { wayOut } from './mitwachsen-way-out';
import type { World } from './mitwachsen-world';
import { BUILT, LAVA_PACK, PACKS, WOLKEN_PACK, forgetWorlds, worldOf } from './test-worlds';

beforeEach(() => {
  tryLive('lava');
  tryLive('wald');
});
afterEach(() => {
  tryLive('wald', false);
  tryLive('lava', false);
});
afterAll(() => forgetWorlds());

const world = () => worldOf(7, [...PACKS, WOLKEN_PACK, LAVA_PACK], BUILT);
const OPEN = ['eis', 'hoehle', 'wolken', 'lava'] as const;

describe('Fuß der Treppe und Weg hinaus', () => {
  it('der Fuß der Treppe ist das Ende des Wegs aus der Wolkenwelt hinaus; ohne Wolkentor keiner', () => {
    const w = world();
    expect(FLOWN).toBe('wolken');
    expect(footOf(w)).toEqual(wayOut(w, 'wolken')!.at(-1));
    expect(w.realm(...footOf(w)!)).toBe('lichtung');
    const none: World = { ...w, gates: new Map() };
    expect(footOf(none)).toBeNull();
  });

  it('am Boden: aus jeder Welt der Weg hinaus, vom Wolkenbett keiner (es beginnt am Fuß der Treppe)', () => {
    const w = world();
    expect(wheelsOut(w, FLOWN)).toEqual([]);
    expect(wheelsOut(w, 'lichtung')).toEqual([]);
    for (const bett of ['eis', 'hoehle', 'lava'] as const) expect(wheelsOut(w, bett), bett).toEqual(wayOut(w, bett));
  });
});

describe('Wartet ein Fahrzeug am Fuß der Treppe?', () => {
  it('heute der Traktor mit dem alten Specht: genau, wenn er wach wartet', () => {
    const due = withSpecht({}, { stage: 'faellig' });
    const cases = [
      [due, [...OPEN]],
      [due, [...OPEN, 'wald']],
      [withSpecht({}, { stage: 'faellig', schlaeft: true }), [...OPEN]],
      [withSpecht({}, { stage: 'offen' }), [...OPEN]],
      [{}, [...OPEN]],
      [due, ['eis', 'hoehle', 'wolken']], // Lavator zu: Schlüssel noch nicht im Spiel
    ] as const;
    for (const [packs, open] of cases) expect(waitsAtFoot(packs, open)).toBe(spechtWaits(packs, open));
    expect(waitsAtFoot(due, [...OPEN])).toBe(true);
    expect(waitsAtFoot({}, [...OPEN])).toBe(false);
  });
});

describe('Glitzi setzt das Kind am Fuß der Treppe ab (`landsAtFoot`)', () => {
  const seat = [10, 20] as const;
  const alight = { type: 'ride', what: 'alight', id: GLITZI };
  const other = (more: { what?: string; id?: string }) => [{ ...alight, ...more }];

  it('nur am Wolkenbett, nah beim Platz des Fahrzeugs und nur mit dem Aussteigen aus Glitzis Sattel', () => {
    expect(landsAtFoot(FLOWN, { x: 12, y: 14 }, seat, [alight])).toBe(true);
    expect(landsAtFoot(FLOWN, { x: 10 + FOOT_NEAR, y: 20 }, seat, [alight])).toBe(true);
    expect(landsAtFoot(FLOWN, { x: 11 + FOOT_NEAR, y: 20 }, seat, [alight])).toBe(false);
    expect(landsAtFoot('eis', { x: 12, y: 14 }, seat, [alight])).toBe(false);
    expect(landsAtFoot(FLOWN, { x: 12, y: 14 }, seat, [])).toBe(false);
    expect(landsAtFoot(FLOWN, { x: 12, y: 14 }, seat, other({ id: 'traktor' }))).toBe(false);
    expect(landsAtFoot(FLOWN, { x: 12, y: 14 }, seat, other({ what: 'board' }))).toBe(false);
  });
});
