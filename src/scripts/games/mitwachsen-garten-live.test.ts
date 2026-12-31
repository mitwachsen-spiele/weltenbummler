// Die Gegend des Gartens oben (#255 X1b, der Geheimort der Grotte an der Stelle weit weg, Plan docs/games/garten-oben.md).
// Solange sein Schalter `GARTEN_LIVE` aus ist, ändert sich an der Welt des Kindes nichts: dieselben Abdrücke wie in
// mitwachsen-pyramide-live.test.ts (auf origin/main gemessen), auch mit dem Paket des Gartens in der Liste. Ändert eine
// Lieferung von X1 sie ohne Schalter, ist das ein Fehler, keine neue Zahl. Mit dem Schalter ändert sich draußen nur die
// Grotte, und dort nur die vier Felder der Wurzeltreppe, alle auf der Mooswiese am Bett (Boden geprüft); der Garten selbst
// liegt im Platz weit weg.
// Seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen) steht die Tür
// auch ohne den Schalter in ihrer Welt (`TUEREN_LIVE`); die Abdrücke „ohne Schalter“ unten gelten darum wie vor #327 mit
// `withoutTueren` (sonst ändert sich nichts), was die verschlossene Tür ändert, prüft mitwachsen-tueren-live.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, gateOfRegion, roomOf, type Region } from '../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../data/games/mitwachsen-geheimorte';
import { GARTEN_LIVE, insideOn, tryInside, withoutTueren } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES } from '../../data/games/mitwachsen-stage';
import {
  BAHN_PACK,
  BUILT,
  GARTEN_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  PACKS,
  PYRAMIDE_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  printOf,
  reachable,
} from './test-worlds';
import { createWorld } from './mitwachsen-world';
import { GARTEN_TUER, tuerCells } from './worlds/hoehle/mitwachsen-garten-tuer';

afterEach(() => tryInside('garten', false));

const GARTEN = REGIONS.find((r) => r.id === 'garten') as Region;
const ALL = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, PYRAMIDE_PACK, GARTEN_PACK] as const;

describe('Gegend `garten` (Geheimort an der Stelle weit weg)', () => {
  it('liegt in der Grotte, weit weg, ohne Tor, ohne Platz, ohne Tiere; ihr Schalter ist aus', () => {
    expect(GARTEN).toMatchObject({ within: 'hoehle', inside: 'garten', far: 'garten', herd: 0, animals: [] });
    expect([GARTEN.behind, GARTEN.room, roomOf(GARTEN)]).toEqual([undefined, undefined, undefined]);
    expect(GARTEN_LIVE).toBe(false);
    expect(insideOn('garten')).toBe(false);
    expect(gateOfRegion('garten')).toBe('hoehle');
    expect(STAGE_PLACES.find((p) => p.id === 'garten')).toMatchObject({ gate: 'hoehle', minAge: 4 });
    expect(FAR_SLOTS.garten.host).toBe('hoehle');
  });
});

describe('ohne GARTEN_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-pyramide-live.test.ts, hier dazu mit dem Paket des Gartens
  // seit #217 Aufgabe 14 mit freigeschalteter Wüste (vorher aba80184, 69d38e0c)
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher a3cf57cb)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 5d07e200)
    [1, '457d093d'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher b4c8fa1e)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher f2833ed9)
    [42, '581ab78a'],
  ])('Seed %i mit Eis-Welt, Grotte und dem Paket des Gartens', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...PACKS, GARTEN_PACK])))).toBe(print);
  });

  // dieselben Abdrücke wie „mit PYRAMIDE_LIVE und ihrem Paket“ in mitwachsen-pyramide-live.test.ts: seit #234 P11
  // (26.12.2026) ist die Pyramide an und mit ihrem Paket in der Liste gebaut (vorher 2c4f399f, 38ea1070, 279235b3; seit
  // #217 Aufgabe 14 mit freigeschalteter Wüste, davor 44cad025, f9ede629, 3ccce48d)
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
  ])('Seed %i mit allen Paketen samt Wüste, Pyramide und Garten, ganz gebautem Gleis', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, ALL, BUILT)))).toBe(print);
  });

  // die Welt, die das Kind wirklich hat (Stufe 3: das Paket der Pyramide kommt nie, `insideWanted`): mit dem Paket des
  // Gartens in der Liste dieselben Abdrücke wie vor #234 P11, also ändert der Garten ohne Schalter dort nichts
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
  ])('Seed %i wie beim Kind auf Stufe 3: alle Pakete samt Wüste und Garten, ohne Pyramide', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...CHILD, SAND_PACK, GARTEN_PACK], BUILT)))).toBe(print);
  });
});

describe('mit dem Schalter: nur die Wurzeltreppe in der Grotte, der Garten weit weg', () => {
  it.each([1, 42, 96])(
    'Seed %i: draußen ändern sich genau die vier Felder der Treppe, nah am Bett, davor frei',
    (seed) => {
      const before = withoutTueren(() => createWorld(seed, [HOEHLE_PACK])); // wie vor #327: ohne Tür
      tryInside('garten');
      const after = createWorld(seed, [HOEHLE_PACK, GARTEN_PACK]);
      const bed = after.homes.hoehle.bed;
      expect(bed).toEqual(before.homes.hoehle.bed);
      const door = new Set(tuerCells(bed).map(([x, y]) => `${x},${y}`));
      const changed: string[] = [];
      for (let y = bed[1] - 90; y <= bed[1] + 90; y++)
        for (let x = bed[0] - 90; x <= bed[0] + 90; x++) {
          const [a, b] = [before.cell(x, y), after.cell(x, y)];
          if (JSON.stringify(a) !== JSON.stringify(b)) changed.push(`${x},${y}`);
        }
      expect(changed.sort()).toEqual([...door].sort());
      // alle Felder der Tür und davor liegen auf der Mooswiese des Höhlenbetts (Boden wie am Bett), auch die hintere
      // Reihe; links daneben beginnt der Grottenfels: Die Treppe steht am Rand der Wiese, nicht darüber hinaus
      const meadow = before.cell(bed[0] + 1, bed[1] + 1).ground;
      expect(meadow).toBe('grass');
      const ground = (cells: readonly (readonly [number, number])[]) =>
        cells.map(([dx, dy]) => [before, after].map((w) => w.cell(bed[0] + dx, bed[1] + dy).ground).join('/'));
      const all = [...GARTEN_TUER.gate, ...GARTEN_TUER.back, ...GARTEN_TUER.porch];
      expect(ground(all)).toEqual(all.map(() => `${meadow}/${meadow}`));
      expect(ground([[GARTEN_TUER.gate[0][0] - 1, GARTEN_TUER.gate[0][1]]])).toEqual(['grotto/grotto']);
      for (const k of door) expect(after.cell(...(k.split(',').map(Number) as [number, number])).solid).toBe(true);
      // der Platz davor: begehbar, in der Grotte, vom Bett aus erreichbar, höchstens 6 Schritte vom Bett
      const reach = new Set(reachable(after, ['hoehle'], after.homes.hoehle.wake[0]!).map(([x, y]) => `${x},${y}`));
      for (const [dx, dy] of GARTEN_TUER.porch) {
        const p: [number, number] = [bed[0] + dx, bed[1] + dy];
        expect(after.cell(...p).solid).toBe(false);
        expect(after.realm(...p)).toBe('hoehle');
        expect(reach.has(`${p[0]},${p[1]}`)).toBe(true);
        expect(Math.abs(dx) + Math.abs(dy)).toBeLessThanOrEqual(7);
      }
      // die Tür meldet die Grotte, gebaut wird der Garten in seinem Platz
      const way = after.insides?.get('garten');
      expect(way?.gate).toEqual(GARTEN_TUER.gate.map(([dx, dy]) => [bed[0] + dx, bed[1] + dy]));
      const a = FAR_SLOTS.garten.area;
      expect(way?.landing.every(([x, y]) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1)).toBe(true);
    },
  );

  it('nichts der Tür liegt auf Bett, Aufwachplatz, Trog, Klangstein, Laterne, Unterstand oder Glitzis Kissen', () => {
    tryInside('garten');
    const w = createWorld(1, [HOEHLE_PACK, GARTEN_PACK]);
    const home = w.homes.hoehle;
    const bed = home.bed;
    const taken = new Set(
      [
        bed,
        ...home.wake,
        home.food,
        home.water,
        home.shelterStem,
        [bed[0] + 3, bed[1] + 1], // Laterne
        [bed[0] - 3, bed[1] + 1], // Klangstein
        [bed[0] + 3, bed[1] - 1], // Glitzis Kissen
      ].map(([x, y]) => `${x},${y}`),
    );
    for (let y = home.shelter.y0; y <= home.shelter.y1; y++)
      for (let x = home.shelter.x0; x <= home.shelter.x1; x++) taken.add(`${x},${y}`);
    for (const [dx, dy] of [...GARTEN_TUER.gate, ...GARTEN_TUER.back, ...GARTEN_TUER.porch])
      expect(taken.has(`${bed[0] + dx},${bed[1] + dy}`), `${dx},${dy}`).toBe(false);
    // nah am Bett (Radius 6 der Mooswiese); dass der Boden dort Wiese ist, prüft der Test davor je Seed
    for (const [dx, dy] of [...GARTEN_TUER.gate, ...GARTEN_TUER.back, ...GARTEN_TUER.porch])
      expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(6.5);
  });
});
