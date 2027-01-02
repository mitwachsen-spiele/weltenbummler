// Die Gegend der Pyramide von innen (#234 P3, eine Gegend in einer Gegend, Bau-Notiz in docs/games/pyramide-innen.md).
// Ihr Schalter `PYRAMIDE_LIVE` ist seit P11 („Freischalten“, 26.12.2026) an. Mit Stufe 3 holt das Spiel ihr Paket nie
// (`insideWanted`), darum bleibt die Welt des Kindes Feld für Feld, wie sie ist: dieselben Abdrücke wie in
// mitwachsen-sand-live.test.ts. Ohne Schalter (`withoutInside`) gilt das auch mit ihrem Paket in der Liste, wie vor dem
// Freischalten; ändert eine Lieferung das, ist es ein Fehler, keine neue Zahl. Mit Schalter und Paket (Stufe 4) kommt
// nur die Gegend in der freien Stelle der Wüste dazu (neue Abdrücke, gesetzt beim Freischalten). Die Gegend hat kein Tor
// und keinen Platz: Sie verschiebt keine Welt (Messung über 900 Seeds im Plan).
import { afterEach, describe, expect, it } from 'vitest';
import { REGIONS, REGION_IDS, gateOfRegion, roomOf, type Region } from '../../data/games/mitwachsen';
import {
  PYRAMIDE_LIVE,
  insideOn,
  tryInside,
  tryLive,
  withoutInside,
  withoutLive,
} from '../../data/games/mitwachsen-live';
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
import {
  DOORS_KEY,
  awakeDoors,
  chainNext,
  doorAwake,
  markEntered,
  morningDoor,
  sleepBelow,
  wakeDoors,
} from './mitwachsen-stage-door';
import { insideWanted } from './mitwachsen-pack';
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
  it('liegt in der Wüste, ohne Tor, ohne Platz, ohne Tiere; ihr Schalter ist seit P11 an', () => {
    expect(REGION_IDS).toEqual([
      'lichtung',
      'eis',
      'wolken',
      'lava',
      'wald',
      'sand',
      'pyramide',
      'garten',
      'eisgrotte',
      'glutkueche',
      'wolkenschloss',
      'biberbau',
      'lichternetz', // seit #255 X7b
      'riff', // seit #255 X2b
      'wasser',
      'pilze', // seit #298 PZ0
      'hoehle',
    ]);
    expect(REGIONS.at(-1)?.room?.bend).toBe(true); // die Gegend mit `bend` bleibt die letzte
    expect(PYRAMIDE).toMatchObject({ within: 'sand', inside: 'pyramide', herd: 0, animals: [] });
    expect(PYRAMIDE.behind).toBeUndefined();
    expect(PYRAMIDE.room).toBeUndefined();
    expect(roomOf(PYRAMIDE)).toBeUndefined();
    expect(PYRAMIDE_LIVE).toBe(true); // P11 „Freischalten“, 26.12.2026
    expect(insideOn('pyramide')).toBe(true);
    expect(withoutInside('pyramide', () => insideOn('pyramide'))).toBe(false); // nur Tests halten ihn zurück
    expect(insideOn('pyramide')).toBe(true);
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

describe('Welt des Kindes mit Stufe 3: das Paket der Pyramide kommt nie, die Welt bleibt, wie sie ist (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-sand-live.test.ts: ohne das Paket der Pyramide, so wie Jonas spielt
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 2c4f399f)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 5e8a9f2a)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 4647774e)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 36638d40)
    [7, 'd691084b'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 38ea1070)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher cf798f88)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher d67a417d)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 8b90b4d4)
    [861, '891a0a68'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 279235b3)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher b0b08978)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 2479a087)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 0b20a1bb)
    [367, 'ba3de501'],
  ])('Seed %i mit allen Paketen samt Wüste, ohne das der Pyramide, ganz gebautem Gleis', (seed, print) => {
    expect(printOf(createWorld(seed, [...CHILD, SAND_PACK], BUILT))).toBe(print);
  });
});

describe('ohne PYRAMIDE_LIVE: die Welt bleibt, wie sie ist, auch mit ihrem Paket (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-sand-live.test.ts, hier mit dem Paket der Pyramide in der Liste; seit P11 hält
  // `withoutInside` den Schalter zum Vergleich zurück
  it.each([
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher aba80184)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher a3cf57cb)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 5d07e200)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 598611f1)
    [1, 'dcb1b6b0'],
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 69d38e0c)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher b4c8fa1e)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher f2833ed9)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 878068a0)
    [42, '10117023'],
  ])('Seed %i mit Eis-Welt, Grotte und dem Paket der Pyramide', (seed, print) => {
    expect(withoutInside('pyramide', () => printOf(createWorld(seed, [...PACKS, PYRAMIDE_PACK])))).toBe(print);
  });

  // #217 Aufgabe 14: Wüste freigeschaltet, ihre Welt kommt dazu (vorher 44cad025, f9ede629, 3ccce48d: die Welt ohne sie)
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 2c4f399f)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 5e8a9f2a)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 4647774e)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 36638d40)
    [7, 'd691084b'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 38ea1070)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher cf798f88)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher d67a417d)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 8b90b4d4)
    [861, '891a0a68'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 279235b3)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher b0b08978)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 2479a087)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 0b20a1bb)
    [367, 'ba3de501'],
  ])('Seed %i mit allen Paketen samt Wüste und Pyramide, ganz gebautem Gleis', (seed, print) => {
    expect(withoutInside('pyramide', () => printOf(createWorld(seed, ALL, BUILT)))).toBe(print);
  });

  it('auch der Schalter der Pyramide allein ändert nichts, solange die Wüste aus ist', () => {
    // seit #217 Aufgabe 14 ist die Wüste an: zum Vergleich hält `withoutLive` sie zurück, dann die Welt von vorher (seit
    // #235 W12 auch die Wasserwelt, seit #298 PZ15 der Pilzwald, die erst danach kamen)
    const before = () =>
      withoutLive('pilze', () =>
        withoutLive('wasser', () => withoutLive('sand', () => printOf(createWorld(7, ALL, BUILT)))),
      );
    expect(before()).toBe(
      // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 44cad025)
      '1b9a01d1',
    );
  });

  it('mit dem Blick in die Wüste, aber ohne den Schalter der Pyramide: dieselbe Welt wie ohne ihr Paket', () => {
    tryLive('sand');
    withoutInside('pyramide', () => {
      for (const seed of [1, 2]) {
        const sand = createWorld(seed, [SAND_PACK], BUILT);
        const both = createWorld(seed, [SAND_PACK, PYRAMIDE_PACK], BUILT);
        expect(printOf(both)).toBe(printOf(sand));
        expect(both.worlds).not.toContain('pyramide');
      }
    });
  });
});

describe('mit PYRAMIDE_LIVE und ihrem Paket (Stufe 4): nur die Gegend in der freien Stelle kommt dazu (Abdruck)', () => {
  // P11 „Freischalten“ (26.12.2026): bewusst neu gesetzt; vorher die Abdrücke ohne Schalter oben (2c4f399f, 38ea1070,
  // 279235b3). Dazu kommt nur die Gegend `pyramide`; dass jedes Feld außerhalb ihrer Stelle bleibt, prüft
  // worlds/pyramide/mitwachsen-pyramide.test.ts („die Gegend liegt ganz in der freien Stelle der Wüste …“)
  it.each([
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 17e37781)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 4af8a0dc)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 9a2b7b10)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 209bd02a)
    [7, '652ff78b'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher d02bdf4e)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 1d28f091)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher caa6eaae)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher f640926f)
    [861, '583579db'],
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher f5f79232)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher dc3f66af)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 37710602)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher d47f6d3a)
    [367, '4695a034'],
  ])('Seed %i mit allen Paketen samt Wüste und Pyramide, ganz gebautem Gleis', (seed, print) => {
    const world = createWorld(seed, ALL, BUILT);
    expect(world.worlds).toContain('pyramide');
    expect(printOf(world)).toBe(print);
  });

  it('kommt das Paket erst im Spiel (Stufe 4 gestellt), baut `attach` dieselbe Welt wie gleich mit ihm (Seed 7)', () => {
    const before = createWorld(7, [...CHILD, SAND_PACK], BUILT);
    expect(before.insides?.has('pyramide')).toBeFalsy();
    const { world, chunks } = before.attach(PYRAMIDE_PACK);
    expect(world.worlds).toContain('pyramide');
    expect(world.insides?.has('pyramide')).toBe(true);
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 17e37781)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 4af8a0dc)
    // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 9a2b7b10)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 209bd02a)
    expect(printOf(world)).toBe('652ff78b');
    expect(chunks.length).toBeGreaterThan(0); // nur die Stücke der freien Stelle werden neu berechnet
    expect(world.attach(PYRAMIDE_PACK).world).toBe(world); // ein zweites Mal: nichts
  });
});

// P11 „Freischalten“ (26.12.2026): Die Tür öffnet erst Stufe 4, die die Eltern von Hand stellen. Mit Stufe 3 (Jonas)
// schläft sie, nichts kommt auf ihn zu; die Tür-Kette (#255 K2) beginnt mit der Pyramide, alle anderen Orte bleiben aus
describe('freigeschaltet (P11): Stufe 3 bleibt, wie sie war; Stufe 4 weckt über Schlaf nur die Pyramide', () => {
  const FIRES = { sand: { fackeln: [0, 1, 2, 3, 4, 5] } };
  /** Alle Tore offen, alle Leisten voll: Nichts außer der Stufe und den Schaltern hält eine Tür zurück */
  const OPEN = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser'] as const;
  const FULL = ['lichtung', 'eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'] as const;

  it('Stufe 3: kein Paket, keine wache Tür, kein Morgen-Ruf; der Spielstand der Pakete bleibt dasselbe Objekt', () => {
    tryInside('pyramide', false); // nur der echte Schalter, kein Blick hinein
    expect(insideOn('pyramide')).toBe(true);
    expect(insideWanted('pyramide', { openGates: [...OPEN], age: 3 })).toBe(false);
    expect(insideWanted('pyramide', { openGates: [...OPEN] })).toBe(false); // alte Stände ohne Stufe gelten als 3
    expect(wakeDoors(FIRES, 3, OPEN, FULL)).toBe(FIRES);
    expect(chainNext(FIRES, 3, OPEN, FULL)).toBeUndefined();
    // stand die Tür schon wach (Stufe heruntergestellt), schläft sie mit Stufe 3, Nacht für Nacht
    const woke = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'] } };
    expect(doorAwake(woke, 'pyramide', 3)).toBe(false);
    expect(awakeDoors(sleepBelow(woke, 3))).toEqual([]);
    expect(awakeDoors(wakeDoors(woke, 3, OPEN, FULL))).toEqual([]);
  });

  it('Stufe 4: das Paket kommt mit offenem Sandtor; die Tür wacht erst über Schlaf, als erste der Kette, mit Morgen-Ruf', () => {
    tryInside('pyramide', false);
    expect(insideWanted('pyramide', { openGates: [...OPEN], age: 4 })).toBe(true);
    expect(insideWanted('pyramide', { openGates: ['eis', 'hoehle'], age: 4 })).toBe(false); // Sandtor zu
    expect(doorAwake(FIRES, 'pyramide', 4)).toBe(false); // hochgestellt, aber noch nicht geschlafen
    expect(wakeDoors({}, 4, OPEN, FULL)).toEqual({}); // ohne die sechs Feuerschalen: Sturm, keine Tür
    const night1 = wakeDoors(FIRES, 4, OPEN, FULL);
    expect(night1[DOORS_KEY]).toEqual({ wach: ['pyramide'], morgen: 'pyramide' });
    expect(doorAwake(night1, 'pyramide', 4)).toBe(true);
    expect(morningDoor(night1)).toBe('pyramide');
    // jede andere Tür bleibt zu, auch nach dem Betreten der Pyramide: Ihre Schalter sind aus
    const entered = markEntered(night1, 'pyramide');
    expect(morningDoor(entered)).toBeUndefined();
    expect(chainNext(entered, 4, OPEN, FULL)).toBeUndefined();
    expect(awakeDoors(wakeDoors(entered, 4, OPEN, FULL))).toEqual(['pyramide']);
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
