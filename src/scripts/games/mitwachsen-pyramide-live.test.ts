// Die Gegend der Pyramide von innen (#234 P3, eine Gegend in einer Gegend, Bau-Notiz in docs/games/pyramide-innen.md).
// Solange ihr Schalter `PYRAMIDE_LIVE` aus ist, ändert sich an der Welt des Kindes nichts: dieselben Abdrücke wie in
// mitwachsen-sand-live.test.ts (auf origin/main gemessen), auch mit dem Paket der Pyramide in der Liste, mit dem Paket
// der Wüste und mit deren Schalter. Ändert eine Lieferung von #234 sie ohne Schalter, ist das ein Fehler, keine neue
// Zahl. Die Gegend hat kein Tor und keinen Platz: Sie verschiebt keine Welt (Messung über 900 Seeds im Plan).
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, REGION_IDS, gateOfRegion, roomOf, type Region } from '../../data/games/mitwachsen';
import { PYRAMIDE_LIVE, insideOn, tryInside, tryLive, withoutLive } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES } from '../../data/games/mitwachsen-stage';
import {
  BAHN_PACK,
  BUILT,
  LAVA_PACK,
  PACKS,
  PYRAMIDE_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  printOf,
} from './test-worlds';
import { createWorld } from './mitwachsen-world';
import { startRealm } from './mitwachsen-home';
import { SAND } from '../../data/games/worlds/sand/mitwachsen-sand';
import { fitProblems, floorSize, type InsideFloor } from './mitwachsen-inside';
import { FLOOR_GAP, PYRAMIDE_FLOORS } from './worlds/pyramide/mitwachsen-pyramide';

afterEach(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

const PYRAMIDE = REGIONS.find((r) => r.id === 'pyramide') as Region;
/** Die ganze Welt des Kindes (wie mitwachsen-sand-live.test.ts) samt den Paketen von Wüste und Pyramide */
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK] as const;
const ALL = [...CHILD, SAND_PACK, PYRAMIDE_PACK] as const;

describe('Gegend `pyramide` (P3a: Gegend in einer Gegend)', () => {
  it('liegt in der Wüste, ohne Tor, ohne Platz, ohne Tiere; ihr Schalter ist aus', () => {
    expect(REGION_IDS).toEqual([
      'lichtung',
      'eis',
      'wolken',
      'lava',
      'wald',
      'sand',
      'pyramide',
      'garten',
      'wasser',
      'hoehle',
    ]);
    expect(REGIONS.at(-1)?.room?.bend).toBe(true); // die Gegend mit `bend` bleibt die letzte
    expect(PYRAMIDE).toMatchObject({ within: 'sand', inside: 'pyramide', herd: 0, animals: [] });
    expect(PYRAMIDE.behind).toBeUndefined();
    expect(PYRAMIDE.room).toBeUndefined();
    expect(roomOf(PYRAMIDE)).toBeUndefined();
    expect(PYRAMIDE_LIVE).toBe(false);
    expect(insideOn('pyramide')).toBe(false);
    expect(gateOfRegion('pyramide')).toBe('sand'); // hinter dem Tor ihrer äußeren Gegend
    expect(gateOfRegion('sand')).toBe('sand');
    expect(gateOfRegion('lichtung')).toBeUndefined();
    // derselbe Ort wie die Spielstufe (P2): Innenraum, Welt und Tor stimmen überein
    expect(STAGE_PLACES.find((p) => p.id === PYRAMIDE.inside)).toMatchObject({ world: 'sand', gate: 'sand' });
  });

  it('nur eine Gegend in einer Gegend, und sie liegt in einer Welt mit Tor', () => {
    for (const r of REGIONS.filter((g) => g.within)) {
      const host = REGIONS.find((g) => g.id === r.within);
      expect(host?.behind, r.id).toBeDefined();
      expect(host?.within, r.id).toBeUndefined();
      expect([r.behind, r.room, r.aside], r.id).toEqual([undefined, undefined, undefined]);
    }
  });

  it('wer drinnen war und das Tor der Wüste ist zu, wacht auf der Lichtung auf; offen bei Stufe 4 in der Pyramide (P5)', () => {
    const realms = { realm: () => 'pyramide' as const, homes: {} as never, worlds: [] };
    expect(startRealm(realms, [], [5, 5])).toBe('lichtung');
    expect(startRealm(realms, [], [5, 5], REGIONS, 4)).toBe('lichtung');
    expect(startRealm(realms, ['sand'], [5, 5], REGIONS, 4)).toBe('pyramide');
    // bei Stufe 3 (oder ohne Stufe) im Bett der äußeren Gegend, dem Zeltbett, wie hinter einem geschlossenen Tor
    expect(startRealm(realms, ['sand'], [5, 5], REGIONS, 3)).toBe('sand');
    expect(startRealm(realms, ['sand'], [5, 5])).toBe('sand');
    // eine Gegend ohne Innenraum bleibt, wie sie ist, gleich welche Stufe
    expect(startRealm({ ...realms, realm: () => 'sand' as const }, ['sand'], [5, 5], REGIONS, 3)).toBe('sand');
  });
});

describe('ohne PYRAMIDE_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-sand-live.test.ts, hier mit dem Paket der Pyramide in der Liste
  it.each([
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher aba80184)
    [1, 'a3cf57cb'],
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 69d38e0c)
    [42, 'b4c8fa1e'],
  ])('Seed %i mit Eis-Welt, Grotte und dem Paket der Pyramide', (seed, print) => {
    expect(printOf(createWorld(seed, [...PACKS, PYRAMIDE_PACK]))).toBe(print);
  });

  // #217 Aufgabe 14: Wüste freigeschaltet, ihre Welt kommt dazu (vorher 44cad025, f9ede629, 3ccce48d: die Welt ohne sie)
  it.each([
    [7, '2c4f399f'],
    [861, '38ea1070'],
    [367, '279235b3'],
  ])('Seed %i mit allen Paketen samt Wüste und Pyramide, ganz gebautem Gleis', (seed, print) => {
    expect(printOf(createWorld(seed, ALL, BUILT))).toBe(print);
  });

  it('auch der Schalter der Pyramide allein ändert nichts, solange die Wüste aus ist', () => {
    tryInside('pyramide');
    // seit #217 Aufgabe 14 ist die Wüste an: zum Vergleich hält `withoutLive` sie zurück, dann die Welt von vorher
    expect(withoutLive('sand', () => printOf(createWorld(7, ALL, BUILT)))).toBe('44cad025');
  });

  it('mit dem Blick in die Wüste, aber ohne den Schalter der Pyramide: dieselbe Welt wie ohne ihr Paket', () => {
    tryLive('sand');
    for (const seed of [1, 2]) {
      const sand = createWorld(seed, [SAND_PACK], BUILT);
      const both = createWorld(seed, [SAND_PACK, PYRAMIDE_PACK], BUILT);
      expect(printOf(both)).toBe(printOf(sand));
      expect(both.worlds).not.toContain('pyramide');
    }
  });
});

// Lage der Etagen hier, nicht im Paket: Die freie Stelle steht in den Daten der Wüste (`world-packs-stay-apart`)
describe('Lage der Etagen (P3a: als L in der freien Stelle 72 × 55)', () => {
  const rect = (id: keyof typeof PYRAMIDE_FLOORS): InsideFloor => {
    const { at: a, w, h } = PYRAMIDE_FLOORS[id];
    return { id, at: a, rows: Array.from({ length: h }, () => '#'.repeat(w)) };
  };
  it('Halle, Irrgarten und Grabkammer passen mit 3 Feldern Mauerwerk dazwischen in die freie Stelle', () => {
    const floors = (['halle', 'irrgarten', 'grabkammer'] as const).map(rect);
    expect(fitProblems(SAND.inner, floors, FLOOR_GAP)).toEqual([]);
    expect(SAND.inner.x1 - SAND.inner.x0 + 1).toBe(72);
    expect(SAND.inner.y1 - SAND.inner.y0 + 1).toBe(55);
    // die Größen der Konzeptseite, zusammen 2 220 Felder (ihre Zahl „2 700 bis 3 000 begehbare Felder“ passt nicht zu
    // diesen Größen; P4 darf die Etagen in der freien Stelle größer zeichnen, solange `fitProblems` leer bleibt)
    const area = floors.reduce((n, f) => n + floorSize(f).w * floorSize(f).h, 0);
    expect(area).toBe(24 * 24 + 34 * 30 + 24 * 26);
  });
});
