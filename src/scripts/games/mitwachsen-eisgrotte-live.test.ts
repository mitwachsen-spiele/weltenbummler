// Die Gegend der Eisgrotte (#255 X3b, der Geheimort der Eis-Welt an der Stelle weit weg, Plan docs/games/eisgrotte.md).
// Solange ihr Schalter `EISGROTTE_LIVE` aus ist, ändert sich an der Welt des Kindes nichts: dieselben Abdrücke wie in
// mitwachsen-garten-live.test.ts (auf origin/main 0833897 gemessen, seit #234 P11 mit der Pyramide), auch mit dem Paket
// der Eisgrotte in der Liste. Ändert eine
// Lieferung von X3 sie ohne Schalter, ist das ein Fehler, keine neue Zahl. Mit dem Schalter ändert sich draußen nur das
// Tal der Eis-Welt, und dort nur die zwei Felder des Spalts im Fuß des Eisfalls gleich hinter dem Eis-Portal (davor das
// gefrorene Becken, Boden geprüft); die Grotte selbst liegt im Platz weit weg.
// Seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen) steht die Tür
// auch ohne den Schalter in ihrer Welt (`TUEREN_LIVE`); die Abdrücke „ohne Schalter“ unten gelten darum wie vor #327 mit
// `withoutTueren` (sonst ändert sich nichts), was die verschlossene Tür ändert, prüft mitwachsen-tueren-live.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, gateOfRegion, roomOf, type Region } from '../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../data/games/mitwachsen-geheimorte';
import { EISGROTTE_LIVE, insideOn, tryInside, withoutTueren } from '../../data/games/mitwachsen-live';
import { ICE_PORTAL } from '../../data/games/mitwachsen-portals';
import { STAGE_PLACES } from '../../data/games/mitwachsen-stage';
import { KESSEL_COLORS } from '../../data/games/worlds/eis/mitwachsen-kessel';
import {
  BAHN_PACK,
  BUILT,
  EISGROTTE_PACK,
  EIS_PACK,
  GARTEN_PACK,
  LAVA_PACK,
  PACKS,
  PYRAMIDE_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  printOf,
  reachable,
  seedsFor,
} from './test-worlds';
import { createWorld, type World } from './mitwachsen-world';
import { SPALT, SPALT_CELL, isFall, spaltAt } from './worlds/eis/mitwachsen-eisgrotte-tuer';
import { spaltOf } from './worlds/eis/mitwachsen-eisgrotte-tuer-look';

afterEach(() => tryInside('eisgrotte', false));

const EISGROTTE = REGIONS.find((r) => r.id === 'eisgrotte') as Region;
const ALL = [
  ...PACKS,
  BAHN_PACK,
  WOLKEN_PACK,
  LAVA_PACK,
  WALD_PACK,
  SAND_PACK,
  PYRAMIDE_PACK,
  GARTEN_PACK,
  EISGROTTE_PACK,
] as const;
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;

describe('Gegend `eisgrotte` (Geheimort an der Stelle weit weg)', () => {
  it('liegt in der Eis-Welt, weit weg, ohne Tor, ohne Platz, ohne Tiere; ihr Schalter ist aus', () => {
    expect(EISGROTTE).toMatchObject({ within: 'eis', inside: 'eisgrotte', far: 'eisgrotte', herd: 0, animals: [] });
    expect([EISGROTTE.behind, EISGROTTE.room, roomOf(EISGROTTE)]).toEqual([undefined, undefined, undefined]);
    expect(EISGROTTE_LIVE).toBe(false);
    expect(insideOn('eisgrotte')).toBe(false);
    expect(gateOfRegion('eisgrotte')).toBe('eis');
    expect(STAGE_PLACES.find((p) => p.id === 'eisgrotte')).toMatchObject({ gate: 'eis', minAge: 4 });
    expect(FAR_SLOTS.eisgrotte.host).toBe('eis');
  });
});

describe('ohne EISGROTTE_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-garten-live.test.ts, hier dazu mit dem Paket der Eisgrotte
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher a3cf57cb)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 5d07e200)
    [1, '457d093d'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher b4c8fa1e)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher f2833ed9)
    [42, '581ab78a'],
  ])('Seed %i mit Eis-Welt, Grotte und dem Paket der Eisgrotte', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...PACKS, EISGROTTE_PACK])))).toBe(print);
  });

  // dieselben Abdrücke wie „mit allen Paketen“ in mitwachsen-garten-live.test.ts: seit #234 P11 (26.12.2026) ist die
  // Pyramide an und mit ihrem Paket in der Liste gebaut (vorher 2c4f399f, 38ea1070, 279235b3)
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 17e37781)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 4af8a0dc)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 1a5d9840)
    [7, '982be5fd'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher d02bdf4e)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 1d28f091)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher c5fa0768)
    [861, 'c18e35b8'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher f5f79232)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher dc3f66af)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 733749a3)
    [367, '37387645'],
  ])('Seed %i mit allen Paketen samt Wüste, Pyramide, Garten und Eisgrotte, ganz gebautem Gleis', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, ALL, BUILT)))).toBe(print);
  });

  // die Welt, die das Kind wirklich hat (Stufe 3: das Paket der Pyramide kommt nie, `insideWanted`): mit dem Paket der
  // Eisgrotte in der Liste dieselben Abdrücke wie vor #234 P11, also ändert die Eisgrotte ohne Schalter dort nichts
  const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK] as const;
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 2c4f399f)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 5e8a9f2a)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 8e5e9242)
    [7, '66665ae9'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 38ea1070)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher cf798f88)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 370f149d)
    [861, 'cb4ad62d'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 279235b3)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher b0b08978)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 044cb470)
    [367, '4f13030e'],
  ])('Seed %i wie beim Kind auf Stufe 3: alle Pakete samt Wüste und Eisgrotte, ohne Pyramide', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...CHILD, SAND_PACK, EISGROTTE_PACK], BUILT)))).toBe(print);
  });

  it('ohne Schalter kein Spalt, auch mit dem Paket: Die Eis-Welt meldet keine Tür', () => {
    const w = createWorld(1, [EIS_PACK, EISGROTTE_PACK]);
    expect(w.insides?.has('eisgrotte') ?? false).toBe(false);
  });
});

/** Felder, die sich zwischen zwei Welten im Umkreis `r` um `at` unterscheiden */
function changes(a: World, b: World, at: readonly [number, number], r: number): string[] {
  const out: string[] = [];
  for (let y = at[1] - r; y <= at[1] + r; y++)
    for (let x = at[0] - r; x <= at[0] + r; x++)
      if (JSON.stringify(a.cell(x, y)) !== JSON.stringify(b.cell(x, y))) out.push(`${x},${y}`);
  return out.sort();
}

describe('mit dem Schalter: nur der Spalt im Eisfall, die Grotte weit weg', () => {
  it.each([1, 42, 96, 7])(
    'Seed %i: draußen ändern sich genau die zwei Felder des Spalts, im Fuß des Eisfalls, davor frei',
    (seed) => {
      const before = withoutTueren(() => createWorld(seed, [EIS_PACK])); // wie vor #327: ohne Tür
      tryInside('eisgrotte');
      const after = createWorld(seed, [EIS_PACK, EISGROTTE_PACK]);
      const portal = after.portals.get(ICE_PORTAL)!;
      expect(portal).toEqual(before.portals.get(ICE_PORTAL));
      expect(after.homes.eis.bed).toEqual(before.homes.eis.bed);
      const way = after.insides!.get('eisgrotte')!;
      expect(way.gate).toHaveLength(2);
      // das ganze Tal samt Klippen liegt in 130 Feldern um das Portal am Talende
      expect(changes(before, after, portal.gate, 130)).toEqual(way.gate.map(key).sort());
      for (const p of way.gate) {
        expect(after.cell(...p)).toMatchObject(SPALT_CELL); // dazu nur der Farbfleck `shade`, den der Kern jedem Boden gibt
        // vorher Eis des Falls oder Eis des gefrorenen Beckens an seinem Fuß
        const was = before.cell(...p);
        expect(isFall(was) || (was.ground === 'ice' && !was.solid && was.region === 'eis'), key(p)).toBe(true);
      }
      // dahinter der Eisfall, davor das gefrorene Becken: begehbar, im Tal, vom Schneebett aus erreichbar
      const reach = new Set(reachable(after, ['eis'], after.homes.eis.wake[0]!).map(key));
      way.porch.forEach((p, i) => {
        const g = way.gate[i]!;
        const behind: [number, number] = [2 * g[0] - p[0], 2 * g[1] - p[1]];
        expect(isFall(after.cell(...behind)), `hinter ${key(g)}`).toBe(true);
        expect(after.cell(...p)).toMatchObject({ solid: false, ground: 'ice', region: 'eis', h: 1 });
        expect(after.realm(...p)).toBe('eis');
        expect(reach.has(key(p))).toBe(true);
        expect(after.cell(...p).portal).toBeUndefined();
      });
      // gerade hinter dem Portal: die Mitte des Tals und eins daneben, höchstens `SPALT.to` Felder vom Mittelfeld
      for (const g of way.gate) {
        const d = Math.abs(g[0] - portal.gate[0]) + Math.abs(g[1] - portal.gate[1]);
        expect(d).toBeGreaterThanOrEqual(SPALT.from);
        expect(d).toBeLessThanOrEqual(SPALT.to + 1);
      }
      // das Bild nimmt dieselbe Tür (`spaltOf`, Blick hinein gegen `outward`), und sie ist die Stelle, die `spaltAt` im
      // Tal sucht; gebaut wird die Grotte in ihrem Platz
      const s = spaltOf(after)!;
      expect(s).toMatchObject({ gate: way.gate, porch: way.porch });
      expect(spaltAt(portal.gate, portal.bed!, (x, y) => before.cell(x, y))).toEqual(s);
      const a = FAR_SLOTS.eisgrotte.area;
      expect(way.landing.every(([x, y]) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1)).toBe(true);
      expect(after.homes.eisgrotte.bed).not.toEqual(after.homes.eis.bed); // das Bett drinnen
    },
  );

  // in jedem Seed (tiefer Lauf: 1 bis 40, sonst die Stichprobe): Der Rand des Tals ist leicht gewellt, der Spalt sucht
  // seine Reihe je Seed; vor ihm liegt immer das gefrorene Becken, hinter ihm der Fall
  it.each(seedsFor(Array.from({ length: 40 }, (_, i) => i + 1)))(
    'Seed %i: zwei Felder Spalt im Fuß des Falls, davor zwei Felder Becken, nah hinter dem Portal',
    (seed) => {
      tryInside('eisgrotte');
      const w = createWorld(seed, [EIS_PACK, EISGROTTE_PACK]);
      const portal = w.portals.get(ICE_PORTAL)!.gate;
      const s = spaltOf(w)!;
      expect(s.gate).toHaveLength(2);
      s.porch.forEach((p, i) => {
        const g = s.gate[i]!;
        expect(w.cell(...g)).toMatchObject(SPALT_CELL);
        expect(isFall(w.cell(2 * g[0] - p[0], 2 * g[1] - p[1]))).toBe(true);
        expect(w.cell(...p)).toMatchObject({ solid: false, ground: 'ice', region: 'eis', h: 1 });
        expect(Math.abs(g[0] - portal[0]) + Math.abs(g[1] - portal[1])).toBeLessThanOrEqual(SPALT.to + 1);
      });
    },
  );

  it('der Spalt trägt die Farbe des Eisfalls, ist fest und so hoch wie das Becken davor', () => {
    expect(SPALT_CELL).toMatchObject({ solid: true, region: 'eis', h: 1, color: KESSEL_COLORS.fall, ground: 'ice' });
  });
});
