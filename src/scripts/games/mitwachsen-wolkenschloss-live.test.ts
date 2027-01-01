// Die Gegend des Wolkenschlosses (#255 X5b, der Geheimort der Wolkenwelt an der Stelle weit weg, Plan
// docs/games/wolkenschloss.md). Solange ihr Schalter `WOLKENSCHLOSS_LIVE` aus ist, ändert sich an der Welt des Kindes
// nichts: dieselben Abdrücke wie in mitwachsen-glutkueche-live.test.ts, auch mit dem Paket des Wolkenschlosses in der
// Liste. Ändert eine Lieferung von X5 sie ohne Schalter, ist das ein Fehler, keine neue Zahl. Mit dem Schalter ändert
// sich draußen kein einziges Feld: Das Aufzug-Wölkchen sitzt als Bild auf zwei Feldern des Wulsts der Kuschelwolke; das
// Schloss selbst liegt im Platz weit weg.
// Seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen) steht die Tür
// auch ohne den Schalter in ihrer Welt (`TUEREN_LIVE`); die Abdrücke „ohne Schalter“ unten gelten darum wie vor #327 mit
// `withoutTueren` (sonst ändert sich nichts), was die verschlossene Tür ändert, prüft mitwachsen-tueren-live.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, gateOfRegion, roomOf, type Region } from '../../data/games/mitwachsen';
import { FAR_SLOTS } from '../../data/games/mitwachsen-geheimorte';
import { WOLKENSCHLOSS_LIVE, insideOn, tryInside, withoutTueren } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES } from '../../data/games/mitwachsen-stage';
import { WOLKEN } from '../../data/games/worlds/wolken/mitwachsen-wolken';
import {
  BAHN_PACK,
  BUILT,
  EISGROTTE_PACK,
  GARTEN_PACK,
  GLUTKUECHE_PACK,
  LAVA_PACK,
  PACKS,
  PYRAMIDE_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKENSCHLOSS_PACK,
  WOLKEN_PACK,
  printOf,
  reachable,
  seedsFor,
} from './test-worlds';
import { createWorld, type World } from './mitwachsen-world';
import { AUFZUG } from './worlds/wolken/mitwachsen-wolkenschloss-tuer';
import { aufzugBodies as aufzugBodiesAll, aufzugOf } from './worlds/wolken/mitwachsen-wolkenschloss-tuer-look';
import { isTor } from './mitwachsen-inside-tor';
import { initialState } from './mitwachsen-state';

/** Die Körper der kleinen Tür (seit #355 steht dazu das große Tor, `isTor`; geprüft in mitwachsen-tore-gross.test.ts) */
const aufzugBodies = (...a: Parameters<typeof aufzugBodiesAll>) => aufzugBodiesAll(...a).filter((b) => !isTor(b));

afterEach(() => tryInside('wolkenschloss', false));

const SCHLOSS = REGIONS.find((r) => r.id === 'wolkenschloss') as Region;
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
  GLUTKUECHE_PACK,
  WOLKENSCHLOSS_PACK,
] as const;
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;

describe('Gegend `wolkenschloss` (Geheimort an der Stelle weit weg)', () => {
  it('liegt in der Wolkenwelt, weit weg, ohne Tor, ohne Platz, ohne Tiere; ihr Schalter ist aus', () => {
    expect(SCHLOSS).toMatchObject({
      within: 'wolken',
      inside: 'wolkenschloss',
      far: 'wolkenschloss',
      herd: 0,
      animals: [],
    });
    expect([SCHLOSS.behind, SCHLOSS.room, roomOf(SCHLOSS)]).toEqual([undefined, undefined, undefined]);
    expect(WOLKENSCHLOSS_LIVE).toBe(false);
    expect(insideOn('wolkenschloss')).toBe(false);
    expect(gateOfRegion('wolkenschloss')).toBe('wolken');
    expect(STAGE_PLACES.find((p) => p.id === 'wolkenschloss')).toMatchObject({ gate: 'wolken', minAge: 4 });
    expect(FAR_SLOTS.wolkenschloss.host).toBe('wolken');
  });
});

describe('ohne WOLKENSCHLOSS_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-glutkueche-live.test.ts, hier dazu mit dem Paket des Wolkenschlosses
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher a3cf57cb)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 5d07e200)
    [1, '457d093d'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher b4c8fa1e)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher f2833ed9)
    [42, '581ab78a'],
  ])('Seed %i mit Eis-Welt, Grotte und dem Paket des Wolkenschlosses', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...PACKS, WOLKENSCHLOSS_PACK])))).toBe(print);
  });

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
  ])('Seed %i mit allen Paketen samt Geheimorten und Wolkenschloss, ganz gebautem Gleis', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, ALL, BUILT)))).toBe(print);
  });

  // die Welt, die das Kind wirklich hat: mit dem Paket des Wolkenschlosses in der Liste dieselben Abdrücke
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
  ])('Seed %i wie beim Kind auf Stufe 3: alle Pakete samt Wüste und Wolkenschloss, ohne Pyramide', (seed, print) => {
    expect(printOf(withoutTueren(() => createWorld(seed, [...CHILD, SAND_PACK, WOLKENSCHLOSS_PACK], BUILT)))).toBe(
      print,
    );
  });

  it('seit #327 ohne Schalter: das Wölkchen schläft, auch wenn der Spielstand es wach nennt; kein Schloss', () => {
    const w = createWorld(1, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]);
    expect(w.insides?.has('wolkenschloss') ?? false).toBe(false);
    expect(aufzugOf(w)).toBeDefined();
    const s = initialState(w, { openGates: ['eis', 'wolken'], packs: { innen: { wach: ['wolkenschloss'] } } }, 1, 4);
    expect(w.doors?.get('wolkenschloss')?.open(s.packs, 4)).toBe(false);
    const ids = aufzugBodies(s, w, { now: 0, frac: 0, reduced: false, lit: true }).map((b) => b.id);
    expect(ids).toEqual(['wolken:aufzug']); // kein Wach-Stern
  });

  it('wie vor #327 (`withoutTueren`) ohne Schalter kein Aufzug-Wölkchen: keine Tür, das Bild zeigt nichts', () => {
    const w = withoutTueren(() => createWorld(1, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]));
    expect(w.insides?.has('wolkenschloss') ?? false).toBe(false);
    expect(aufzugOf(w)).toBeUndefined();
    const s = initialState(w, { openGates: ['eis', 'wolken'], packs: { innen: { wach: ['wolkenschloss'] } } }, 1, 4);
    expect(aufzugBodies(s, w, { now: 0, frac: 0, reduced: false, lit: true })).toEqual([]);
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

describe('mit dem Schalter: das Aufzug-Wölkchen am Rand der Kuschelwolke, das Schloss weit weg', () => {
  it.each([1, 42, 96, 7])('Seed %i: draußen ändert sich kein Feld; die Tür liegt im Wulst, davor Wolke', (seed) => {
    const before = withoutTueren(() => createWorld(seed, [WOLKEN_PACK])); // wie vor #327: ohne Tür
    tryInside('wolkenschloss');
    const after = createWorld(seed, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]);
    const bed = after.homes.wolken.bed;
    expect(bed).toEqual(before.homes.wolken.bed);
    expect(changes(before, after, bed, 40)).toEqual([]);
    const way = after.insides!.get('wolkenschloss')!;
    expect(way.gate).toHaveLength(2);
    for (const g of way.gate) expect(after.cell(...g)).toMatchObject({ deco: 'cloudpuff', solid: true });
    // davor Boden der Kuschelwolke, vom Bett aus zu Fuß erreichbar, auf der Höhe der Insel
    const reach = new Set(reachable(after, ['wolken'], after.homes.wolken.wake[0]!).map(key));
    for (const p of way.porch) {
      expect(after.cell(...p)).toMatchObject({ solid: false, h: WOLKEN.isles.kuschel.h });
      expect(reach.has(key(p)), key(p)).toBe(true);
    }
    // nah am Bett (Hub-Seite: am Rand der Kuschelwolke), nicht auf den Plätzen von Futter, Wasser und Aufwachen
    for (const g of way.gate)
      expect(Math.max(Math.abs(g[0] - bed[0]), Math.abs(g[1] - bed[1]))).toBeLessThanOrEqual(10);
    const keep = [...after.homes.wolken.wake, after.homes.wolken.food, after.homes.wolken.water].map(key);
    for (const p of way.porch) expect(keep).not.toContain(key(p));
    // gebaut wird das Schloss in seinem Platz; seit Schritt c mit dem Himmelbett drinnen (das Wolkenbett bleibt draußen)
    const a = FAR_SLOTS.wolkenschloss.area;
    const inSlot = ([x, y]: readonly [number, number]) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1;
    expect(way.landing.every(inSlot)).toBe(true);
    expect(inSlot(after.homes.wolkenschloss.bed)).toBe(true);
    // das Bild nimmt dieselbe Tür
    expect(aufzugOf(after)).toMatchObject({ gate: way.gate, porch: way.porch });
  });

  // in jedem Seed (tiefer Lauf: 1 bis 40, sonst die Stichprobe): Die Kuschelwolke liegt je Seed gedreht, das Zuhause
  // nicht; die Suche findet immer zwei Felder Wulst mit Himmel dahinter
  it.each(seedsFor(Array.from({ length: 40 }, (_, i) => i + 1)))(
    'Seed %i: zwei Felder Wulst, dahinter Himmel',
    (seed) => {
      tryInside('wolkenschloss');
      const w = createWorld(seed, [WOLKEN_PACK, WOLKENSCHLOSS_PACK]);
      const t = aufzugOf(w)!;
      expect(t.gate).toHaveLength(2);
      expect(AUFZUG.sides).toContain(t.inward);
      t.gate.forEach((g, i) => {
        const p = t.porch[i]!;
        expect(w.cell(...g)).toMatchObject({ deco: 'cloudpuff' });
        expect(w.cell(...p).solid).toBe(false);
        expect(w.cell(2 * g[0] - p[0], 2 * g[1] - p[1]).ground).toBe('sky');
      });
    },
  );
});
