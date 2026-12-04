// Schalter der Lava-Welt (`LAVA_LIVE`, aus bis Aufgabe 12 von #96, src/data/games/mitwachsen-live.ts) und ihr Auslöser
// (Entscheidung 0: alle Wolken-Arten getroffen, dann in irgendeinem Bett schlafen; `lavaWanted`, `OPENING.lava`).
// Solange der Schalter aus ist, ändert sich an der Welt des Kindes nichts: Der Abdruck je Seed ist derselbe wie in
// mitwachsen-wolken-live.test.ts. Ändert eine Aufgabe von #96 ihn ohne Schalter, ist das ein Fehler, keine neue Zahl.
// Plan: docs/games/lavawelt.md (Aufgabe 0)
import { afterEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, animalId, roomOf, type GateId, type SpeciesId } from '../../data/games/mitwachsen';
import { LAVA_LIVE, LIVE_IDS, WOLKEN_LIVE, liveOn, tryLive, wolkenOn } from '../../data/games/mitwachsen-live';
import { OPENING, allMet, unmet } from './mitwachsen-guide';
import { lavaWanted, wolkenWanted } from './mitwachsen-pack';
import { createWorld } from './mitwachsen-world';
import { blaseRoute } from './worlds/wolken/mitwachsen-blase';
import { LAVA_PACK, PACKS, WOLKEN_PACK, bareOf, printOf, worldOf } from './test-worlds';

afterEach(() => tryLive('lava', false));

/** Jede Art von Lichtung, Eis-Welt, Wolkenwelt und Höhlenwelt getroffen (je das erste Tier) */
const ALL_MET = REGIONS.flatMap((r) => r.animals.map(({ species }) => animalId(r.id, species)));
const WOLKEN_MET = REGIONS.filter((r) => r.id === 'wolken').flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
/** Eistor, Höhlentor und Wolkentor offen: der Stand, in dem die Lava-Welt kommen kann */
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken'];

describe('Schalter LAVA_LIVE', () => {
  it('ist aus, der Blick hinein schaltet ihn nur im Arbeitsspeicher an; die Wolkenwelt bleibt an', () => {
    expect(LIVE_IDS).toEqual(['wolken', 'lava']);
    expect(LAVA_LIVE).toBe(false);
    expect(liveOn('lava')).toBe(false);
    tryLive('lava');
    expect(liveOn('lava')).toBe(true);
    expect(liveOn('wolken')).toBe(WOLKEN_LIVE);
    tryLive('lava', false);
    expect(liveOn('lava')).toBe(false);
    expect(wolkenOn()).toBe(true);
  });

  it('das Lavator hat nur mit Schalter einen Schlüssel (Pünktchen, seit Aufgabe 5); die Gegend `lava` (Aufgabe 1) hat nur mit Schalter Platz', () => {
    const lava = REGIONS.find((r) => r.id === 'lava');
    expect(lava?.live).toBe('lava');
    expect(roomOf(lava)).toBeUndefined();
    expect(GATES.find((g) => g.id === 'lava')?.opens).toBe('never');
    tryLive('lava');
    expect(GATES.find((g) => g.id === 'lava')?.opens).toEqual({ key: 'salamander', after: 'wolken' });
    expect(roomOf(lava)).toEqual(lava?.room);
    // vor der Höhlenwelt: Die Gegend, deren Gang biegen darf, bleibt die letzte
    expect(REGIONS.map((r) => r.id)).toEqual(['lichtung', 'eis', 'wolken', 'lava', 'hoehle']);
  });
});

describe('ohne LAVA_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-wolken-live.test.ts (Welt des Kindes seit der Freischaltung der Wolkenwelt)
  it.each([
    [1, '926f2695'],
    [42, '20ee5a17'],
  ])('Seed %i mit Eis-Welt und Grotte', (seed, print) => {
    expect(printOf(worldOf(seed, PACKS))).toBe(print);
  });

  it.each([[7, 'ab27a77d']])('Seed %i ohne Pakete', (seed, print) => {
    expect(printOf(bareOf(seed))).toBe(print);
  });

  it('mit dem Paket der Lava-Welt, aber ohne Schalter: derselbe Abdruck, kein Feld der Lava-Welt (Aufgabe 1)', () => {
    const w = createWorld(1, [...PACKS, LAVA_PACK]);
    expect(printOf(w)).toBe('926f2695');
    expect(w.worlds).not.toContain('lava');
  });
});

describe('Auslöser der Lava-Welt (Entscheidung 0)', () => {
  it('ohne Schalter nie, auch wenn alles getroffen ist', () => {
    expect(lavaWanted({ openGates: OPEN, met: ALL_MET })).toBe(false);
  });

  it('mit Schalter: Wolkentor offen, Lavator zu, jede Art getroffen, die Wolken-Arten eingeschlossen', () => {
    tryLive('lava');
    expect(lavaWanted({ openGates: OPEN, met: ALL_MET })).toBe(true);
    expect(lavaWanted({ openGates: ['eis', 'hoehle'], met: ALL_MET })).toBe(false); // Wolkentor zu
    expect(lavaWanted({ openGates: [...OPEN, 'lava'], met: ALL_MET })).toBe(false); // schon offen
    const first = WOLKEN_MET[0]!;
    const withoutCloud = ALL_MET.filter((id) => id !== first);
    expect(lavaWanted({ openGates: OPEN, met: withoutCloud })).toBe(false);
    const species = first.split(':')[1] as SpeciesId;
    expect(unmet({ openGates: OPEN, met: withoutCloud }, OPENING.lava)).toBe(species);
    // getroffen wie die Leiste: ein Tier zu Hause zählt auch
    expect(lavaWanted({ openGates: OPEN, met: withoutCloud, garden: [{ id: first, species }] })).toBe(true);
  });

  it('für Glitzi zählen die Wolken-Arten weiter nicht: dieselbe Bedingung wie vor #96', () => {
    const noClouds = ALL_MET.filter((id) => !WOLKEN_MET.includes(id));
    expect(allMet({ openGates: OPEN, met: noClouds }, OPENING.wolken)).toBe(true);
    expect(allMet({ openGates: OPEN, met: noClouds }, OPENING.lava)).toBe(false);
    expect(wolkenWanted({ openGates: OPEN, met: noClouds })).toBe(true);
  });

  it('die Lage der Wolkenwelt neben ihrem Gang folgt dem Schalter, auch nach einer Welt ohne ihn (Seed 5: Glitzerblase)', () => {
    // Die Lage (`asideFor`) ist je Lage der Tore gemerkt; was nach ihr kommt, hängt am Schalter der Lava-Welt
    const packs = [...PACKS, WOLKEN_PACK, LAVA_PACK];
    createWorld(5, packs);
    tryLive('lava');
    expect(blaseRoute(createWorld(5, packs))).toBeDefined();
  });
});
