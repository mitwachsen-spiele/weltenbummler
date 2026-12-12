// Schalter der Wald-Welt „Der Baumwald“ (`WALD_LIVE`, aus bis Aufgabe 12 von #147, src/data/games/mitwachsen-live.ts).
// Solange der Schalter aus ist, ändert sich an der Welt des Kindes nichts: Der Abdruck je Seed ist derselbe wie in
// mitwachsen-wolken-live.test.ts und mitwachsen-lava-live.test.ts, dazu die ganze Welt des Kindes mit allen Paketen und
// ganz gebautem Gleis, auch mit dem Paket der Wald-Welt. Ändert eine Aufgabe von #147 ihn ohne Schalter, ist das ein
// Fehler, keine neue Zahl. Mit dem Schalter liegt seit Aufgabe 1 die Gegend `wald` vor `hoehle`: Die Grotte rückt in
// einem Teil der Seeds, Wolken- und Lava-Welt bleiben, wo sie sind (`Region.yields`; gemessen in Aufgabe 1).
// Plan: docs/games/waldwelt.md (Aufgabe 0)
import { afterEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, animalId, roomOf, type GateId, type Region } from '../../data/games/mitwachsen';
import { LAVA_LIVE, LIVE_IDS, WALD_LIVE, WOLKEN_LIVE, liveOn, tryLive } from '../../data/games/mitwachsen-live';
import { OPENING, allMet, unmet } from './mitwachsen-guide';
import { BAHN_PACK, BUILT, LAVA_PACK, PACKS, WALD_PACK, WOLKEN_PACK, bareOf, printOf, worldOf } from './test-worlds';
import { createWorld } from './mitwachsen-world';

afterEach(() => tryLive('wald', false));

/** Jede Art aller Gegenden getroffen (je das erste Tier) */
const ALL_MET = REGIONS.flatMap((r) => r.animals.map(({ species }) => animalId(r.id, species)));
const LAVA_MET = REGIONS.filter((r) => r.id === 'lava').flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
/** Eis-, Höhlen-, Wolken- und Lavator offen: der Stand, in dem die Wald-Welt kommen kann (Aufgabe 9) */
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken', 'lava'];
/** Die ganze Welt des Kindes: alle Pakete mit eigener Welt, die Bahn mit ganz gebautem Gleis */
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK] as const;

describe('Schalter WALD_LIVE (Aufgabe 0)', () => {
  it('ist aus, der Blick hinein schaltet ihn nur im Arbeitsspeicher an; Wolken- und Lava-Welt bleiben an', () => {
    expect(LIVE_IDS).toEqual(['wolken', 'lava', 'wald']);
    expect(WALD_LIVE).toBe(false);
    expect(liveOn('wald')).toBe(false);
    tryLive('wald');
    expect(liveOn('wald')).toBe(true);
    expect(liveOn('wolken')).toBe(WOLKEN_LIVE);
    expect(liveOn('lava')).toBe(LAVA_LIVE);
    tryLive('wald', false);
    expect(liveOn('wald')).toBe(false);
    expect(liveOn('lava')).toBe(true);
  });

  it('das Tor im Spechtbaum geht ohne Schalter nie auf, mit ihm öffnet es der alte Specht (Aufgabe 9); `wald` vor der Grotte', () => {
    expect(GATES.find((g) => g.id === 'wald')?.opens).toBe('never');
    tryLive('wald');
    expect(GATES.find((g) => g.id === 'wald')?.opens).toEqual({ key: 'specht', after: 'lava' });
    expect(REGIONS.map((r) => r.id).slice(-2)).toEqual(['wald', 'hoehle']);
    expect(REGIONS.find((r) => r.id === 'wald')?.live).toBe('wald');
  });

  it('die Gegend `wald` hat ohne Schalter keinen Platz, mit dem Blick hinein ihren `room` (Aufgabe 1)', () => {
    const wald = REGIONS.find((r) => r.id === 'wald') as Region;
    expect(roomOf(wald)).toBeUndefined();
    tryLive('wald');
    expect(roomOf(wald)).toEqual({ rx: 38, ry: 39, gap: 2 });
  });
});

describe('Auslöser der späten Welten mit der Wald-Welt (`OPENING`, Entscheidung 4)', () => {
  it('für den alten Specht zählen Wolken- und Lava-Arten mit, nur die Wald-Welt nicht', () => {
    expect(OPENING.wald).toEqual(['wald']);
    expect(allMet({ openGates: OPEN, met: ALL_MET }, OPENING.wald)).toBe(true);
    const first = LAVA_MET[0]!;
    const without = ALL_MET.filter((id) => id !== first);
    expect(unmet({ openGates: OPEN, met: without }, OPENING.wald)).toBe(first.split(':')[1]);
    // getroffen wie die Leiste: ein Tier zu Hause zählt auch
    expect(allMet({ openGates: OPEN, met: without, garden: [{ id: first }] }, OPENING.wald)).toBe(true);
  });

  it('Glitzi und Pünktchen fragen nie nach Wald-Arten: dieselbe Bedingung wie vor #147', () => {
    expect(OPENING.wolken).toEqual(['wolken', 'lava', 'wald']);
    expect(OPENING.lava).toEqual(['lava', 'wald']);
    const noLava = ALL_MET.filter((id) => !LAVA_MET.includes(id));
    expect(allMet({ openGates: ['eis', 'hoehle', 'wolken'], met: noLava }, OPENING.lava)).toBe(true);
    expect(allMet({ openGates: OPEN, met: noLava }, OPENING.wald)).toBe(false);
  });
});

describe('ohne WALD_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-wolken-live.test.ts und mitwachsen-lava-live.test.ts
  it.each([
    [1, '2e381fc0'],
    [42, '13fdbe93'],
    [48, '2b12b6c4'],
    [123, 'f32cc31d'],
  ])('Seed %i mit Eis-Welt und Grotte', (seed, print) => {
    expect(printOf(worldOf(seed, PACKS))).toBe(print);
  });

  it.each([[7, '7eec5614']])('Seed %i ohne Pakete', (seed, print) => {
    expect(printOf(bareOf(seed))).toBe(print);
  });

  it.each([[1, '776d65da']])('Seed %i mit Eis-Welt, Grotte und Lava-Welt', (seed, print) => {
    expect(printOf(worldOf(seed, [...PACKS, LAVA_PACK]))).toBe(print);
  });

  // die ganze Welt des Kindes, Gleis der Höhlenbahn eingeschlossen, in Seeds, die eine Gegend `wald` vor `hoehle` ändert
  // (Messung in Aufgabe 0, docs/games/waldwelt.md): In 7 und 339 rücken Grotte und Gleis (339 am weitesten, der Weg vom
  // Gang zum Höhlenbett von 34 auf 242 Schritte), in 16 rückt die Wolkenwelt, in 588 die Lava-Welt neben ihren Gang.
  // Ohne Schalter muss jede von ihnen bleiben, wie sie ist (auf origin/main gemessen, gleich)
  it.each([
    [7, 'dc164e3e'],
    [16, '07146c7c'],
    [339, '8749267d'],
    [588, '29fa11a7'],
  ])('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(printOf(worldOf(seed, CHILD, BUILT))).toBe(print);
  });

  it('auch mit dem Paket der Wald-Welt: ohne Schalter baut es nichts, die Welt des Kindes bleibt Feld für Feld', () => {
    // ungespeichert gebaut: Der Speicher der Welten kennt den Schalter nicht
    expect(printOf(createWorld(7, [...CHILD, WALD_PACK], BUILT))).toBe('dc164e3e');
    expect(printOf(createWorld(1, [...PACKS, WALD_PACK]))).toBe('2e381fc0');
  });

  it('mit dem Blick hinein baut das Paket den Wald hinter dem Tor im Spechtbaum (Aufgabe 1)', () => {
    const before = printOf(worldOf(7, CHILD, BUILT));
    tryLive('wald');
    const w = createWorld(7, [...CHILD, WALD_PACK], BUILT);
    expect(w.worlds).toContain('wald');
    expect(w.cell(...w.homes.wald.bed).deco).toBe('bed');
    expect(printOf(w)).not.toBe(before);
  });
});
