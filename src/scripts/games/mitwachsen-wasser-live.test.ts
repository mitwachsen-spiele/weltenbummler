// Freischaltung der Wasserwelt (`WASSER_LIVE` an seit W12 von #235, 28.12.2026, src/data/games/mitwachsen-live.ts;
// vom Vater am 27.12.2026 entschieden: „wasserwelt komplett bauen und anschalten“). Damit ändert sich die Welt des Kindes
// bewusst: Hinter dem Muscheltor liegen jetzt ihr Gang und ihr Platz (ohne Paket eine Klippe), die Grotte rückt in den
// 15 Seeds der Grotten-Liste aus W1 (docs/games/wasserwelt.md), Eis-, Wolken-, Lava-, Wald- und Wüstenwelt bleiben, wo
// sie sind (`Region.yields`), und nichts anderes liegt in ihrem Platz; die freie Fläche für unter Wasser liegt ganz in
// ihrem Land und bleibt Feld für Feld wie ohne Pakete, auch mit dem Paket der Wasserwelt. Bis W11 hielt dieser Test die
// Welt ohne den Schalter fest; diese Abdrücke (`CHILD_PRINTS`, auf origin/main gemessen) prüft er weiter mit
// `withoutLive`: Zurückgehalten ist die Wasserwelt wieder ganz weg, auch mit ihrem Paket. Die Seeds ohne Platz (209, 745,
// 851) und die Grotte ohne Platz (660) aus W0 sind seit W1 gelöst (`Region.rescues`): Dort liegt die Wasserwelt neben
// ihrem Gang, fern der früheren Welten, und die Grotte rückt; sie bleibt zu Fuß erreichbar. Ändert sich ein Abdruck, dann
// nur mit Absicht und Begründung.
// Muster: mitwachsen-sand-live.test.ts (#217 Aufgaben 0 und 14), mit denselben Helfern (`roomFrame`, `roomFields`).
// Plan: docs/games/wasserwelt.md (W0, W1, W12)
import { describe, expect, it, vi } from 'vitest';
import {
  GATES,
  REGIONS,
  animalId,
  gateOfKey,
  keyOf,
  roomOf,
  type GateId,
  type Point,
  type Region,
} from '../../data/games/mitwachsen';
import {
  LAVA_LIVE,
  LIVE_IDS,
  SAND_LIVE,
  WALD_LIVE,
  WASSER_LIVE,
  WOLKEN_LIVE,
  liveOn,
  tryLive,
  withoutLive,
  withoutTueren,
} from '../../data/games/mitwachsen-live';
import { WASSER, WASSER_ROOM } from '../../data/games/worlds/wasser/mitwachsen-wasser';
import { OPENING, allMet } from './mitwachsen-guide';
import {
  BAHN_PACK,
  BUILT,
  LAVA_PACK,
  PACKS,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  printOf,
  roomFields,
  roomFrame,
  stepsNear,
} from './test-worlds';
import { createWorld, type World } from './mitwachsen-world';

/** Jede Art aller Gegenden getroffen (je das erste Tier) */
const ALL_MET = REGIONS.flatMap((r) => r.animals.map(({ species }) => animalId(r.id, species)));
/** Alle Tore offen, die heute aufgehen können: der Stand, in dem die Otter kommen können (W11) */
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'];
/** Die ganze Welt des Kindes: alle Pakete mit eigener Welt samt Wald und Wüste, die Bahn mit ganz gebautem Gleis */
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK] as const;
/** Die ganze Welt des Kindes samt dem Paket der Wasserwelt (seit W1 mit Grundriss) */
const WITH_WASSER = [...CHILD, WASSER_PACK] as const;
/** Die Welten vor der Wasserwelt (und die Lichtung): Sie liegen mit dem Schalter, wo sie ohne ihn liegen */
const EARLIER = ['lichtung', 'eis', 'wolken', 'lava', 'wald', 'sand'] as const;
/**
 * Abdrücke der ganzen Welt des Kindes ohne den Schalter (bis W11; seitdem mit `withoutLive`), gemessen auf origin/main
 * (3006523, mit dem Garten oben #255 X1b; dieselben wie auf e5e12cf) vor W0: 1, 2, 7 und 861 wie in den Tests der Wüste;
 * 48, 660 und 874: Dort rückt die Grotte mit der Wasserwelt (660 am weitesten); 209: Dort fand die Wasserwelt in W0 keinen
 * freien Platz (Messung in W0)
 */
const CHILD_PRINTS: readonly (readonly [number, string])[] = [
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher b5558289)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 25507358)
  [1, '97b086a8'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 0c5099a5)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 14a27a39)
  [2, 'f0b9568f'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 2c4f399f)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 0b1e4eb3)
  [7, '5db9c881'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 38ea1070)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 11633813)
  [861, '6a0365bd'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 8aa008b4)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher fabde363)
  [48, '812cf772'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 67040e34)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 40b25c3f)
  [660, '2a2f3cb2'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 7d9bc44c)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 3baf75f1)
  [874, 'cba881fd'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher be13151f)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher aa0cd489)
  [209, '53b9cf72'],
];
/**
 * Seeds für den Platz mit Schalter: 1 gerade hinter dem Gang, 2 daneben, 48 und 660 mit gerückter Grotte (Messung); 209,
 * 745 und 851 rückt die Rettung (`Region.rescues`) neben den Gang: Auch dort bleiben die früheren Welten, wo sie sind
 */
const MOVED_SEEDS = [1, 2, 48, 660, 209, 745, 851] as const;
/**
 * Abdrücke der ganzen Welt des Kindes mit dem Schalter (seit W12, 28.12.2026), ohne das Paket der Wasserwelt: dieselben
 * Seeds wie `CHILD_PRINTS`. In allen kommen Gang und Platz der Wasserwelt dazu (ohne Paket 27 Felder Klippe am Ende des
 * Gangs, alle in ihrem Land, und `wasser` in `World.worlds`); in 48, 660, 874 und 209 rückt dazu die Grotte samt Gleis
 * (Grotten-Liste aus W1). Feld für Feld nachgeprüft beim Freischalten: sonst ändert sich kein Feld
 */
const CHILD_LIVE: readonly (readonly [number, string])[] = [
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher f7581b5c)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 61fc013b)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher d37646ab)
  [1, '192f3224'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 7c50889a)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher c734a5fa)
  // #298 PZ15: Pilzwald freigeschaltet, dazu rückt die Grotte samt Gleis (vorher 21c0bd60)
  [2, 'a6209d6b'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 5e8a9f2a)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 4647774e)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 36638d40)
  [7, 'd691084b'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher cf798f88)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher d67a417d)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 8b90b4d4)
  [861, '891a0a68'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 35ef7571)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher e5afd39b)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 2a9006a8)
  [48, 'eb96fd3e'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher eeecdfaf)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher f1cc992f)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher b224a880)
  [660, '02334366'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 36f58f17)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 843f4b04)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 1ad3ffa8)
  [874, '9a7d7734'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 2c14d15d)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 0a01a5f4)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher e335d2f2)
  [209, '1b1acdc9'],
];
/** Dieselbe Welt samt dem Paket der Wasserwelt (ihre Welt mit See, Insel, Pfahlhaus und Riff): 1, 660 und 209 (gerettet) */
const WASSER_LIVE_PRINTS: readonly (readonly [number, string])[] = [
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 4e31a113)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher fd20a8b5)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 976416e5)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher e814fef6)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 0c112801)
  [1, 'c63c6d0c'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher ae93ad73)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher e314d703)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 12e70c78)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher e4b85c66)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher f79ea8d0)
  [660, 'c0170163'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 089814e5)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 9524593a)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 12f2cbf4)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher e583eb76)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher f79c329f)
  [209, 'a228cdcc'],
];
/**
 * Dieselbe Welt ohne die Türen (`withoutTueren`: Türen wie vor #327 nur mit dem Schalter ihres Orts, so auch ohne den
 * Tauchsteg von #255 X2b): gemessen vor dem Steg (feat/255-riff-a, 4d69f20a) und mit ihm gleich. So bleibt geprüft, dass
 * der Steg sonst nichts ändert; was er ändert, prüft mitwachsen-riff-live.test.ts
 */
const WASSER_OHNE_TUEREN: readonly (readonly [number, string])[] = [
  [1, '8e245dff'],
  [660, 'e70f2655'],
  [209, '72ab162c'],
];

/**
 * Die Welt von vor der Freischaltung der Wasserwelt: sie und der spätere Pilzwald (#298 PZ15) zurückgehalten; der
 * Pilzwald auch im Vergleich Feld für Feld, so zählt nur, was die Wasserwelt ändert
 */
const before = <T>(run: () => T): T => withoutLive('pilze', () => withoutLive('wasser', run));

describe('Schalter WASSER_LIVE (Freischaltung, W12)', () => {
  it('ist an, wie die Schalter der Welten davor; der Blick hinein ändert daran nichts', () => {
    expect(LIVE_IDS).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(WASSER_LIVE).toBe(true);
    expect(liveOn('wasser')).toBe(true);
    tryLive('wasser', false);
    expect(liveOn('wasser')).toBe(true);
    expect([liveOn('wolken'), liveOn('lava'), liveOn('wald'), liveOn('sand')]).toEqual([
      WOLKEN_LIVE,
      LAVA_LIVE,
      WALD_LIVE,
      SAND_LIVE,
    ]);
  });

  it('nur zum Vergleich in Tests (`withoutLive`): während `run` ist sie aus, danach wieder an', () => {
    const wasser = REGIONS.find((r) => r.id === 'wasser') as Region;
    const off = withoutLive('wasser', () => ({
      wasser: liveOn('wasser'),
      sand: liveOn('sand'),
      room: roomOf(wasser),
      opens: GATES.find((g) => g.id === 'wasser')?.opens,
      key: keyOf('wasser'),
    }));
    expect(off).toEqual({ wasser: false, sand: true, room: undefined, opens: 'never', key: undefined });
    expect(liveOn('wasser')).toBe(true);
  });

  it('die Gegend `wasser` steht hinter Pyramide und Garten vor der Grotte und hat ihren Platz `WASSER_ROOM`', () => {
    const ids = REGIONS.map((r) => r.id);
    expect(ids.slice(ids.indexOf('sand'))).toEqual([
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
    const wasser = REGIONS.find((r) => r.id === 'wasser') as Region;
    expect(wasser).toMatchObject({
      name: 'Wasserwelt',
      behind: 'wasser',
      live: 'wasser',
      aside: 5,
      asideFrom: 4,
      yields: true,
      wayClear: true,
    });
    // seit W5 die acht Arten, je vier; die Schwimmer laufen nie an Land (ihr Paket zeichnet sie)
    expect(wasser.animals.map((a) => a.species)).toEqual([
      'reiher',
      'pelikan',
      'krabbe',
      'seestern',
      'zwergflusspferd',
      'moewe',
      'seekuh',
      'delfin',
    ]);
    expect(wasser.herd).toBe(4);
    expect(roomOf(wasser)).toEqual(WASSER_ROOM);
  });

  it('das Muscheltor öffnen die Otter nach der Wüste (W11); bis W11 ging es nie auf', () => {
    expect(GATES.find((g) => g.id === 'wasser')?.opens).toEqual({ key: 'otter', after: 'sand' });
    expect(keyOf('wasser')).toBe('otter');
    expect(gateOfKey('otter')).toBe('wasser');
    expect(withoutLive('wasser', () => GATES.find((g) => g.id === 'wasser')?.opens)).toBe('never');
    expect(withoutLive('wasser', () => gateOfKey('otter'))).toBeUndefined();
  });
});

describe('Auslöser der späten Welten mit der Wasserwelt (`OPENING`)', () => {
  it('kein früherer Bote fragt nach Arten der Wasserwelt; für die Otter (W11) zählt jede Welt außer ihr', () => {
    expect(OPENING.wolken).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(OPENING.lava).toEqual(['lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(OPENING.wald).toEqual(['wald', 'sand', 'wasser', 'pilze']);
    expect(OPENING.sand).toEqual(['sand', 'wasser', 'pilze']);
    expect(OPENING.wasser).toEqual(['wasser', 'pilze']);
    expect(allMet({ openGates: OPEN, met: ALL_MET }, OPENING.wasser)).toBe(true);
  });
});

describe('mit WASSER_LIVE (Freischaltung, W12): die Welt des Kindes, bewusst neu gesetzt (Abdruck)', () => {
  // die ganze Welt des Kindes samt Wald, Wüste und ganz gebautem Gleis, ohne das Paket der Wasserwelt (hinter dem
  // Muscheltor dann die Klippe) und mit ihm (ihre Welt); vorher die Abdrücke in `CHILD_PRINTS`
  it.each(CHILD_LIVE)('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(printOf(createWorld(seed, CHILD, BUILT))).toBe(print);
  });

  it.each(WASSER_LIVE_PRINTS)('Seed %i mit allen Paketen samt dem der Wasserwelt', (seed, print) => {
    expect(printOf(createWorld(seed, WITH_WASSER, BUILT))).toBe(print);
  });

  it.each(WASSER_OHNE_TUEREN)(
    'Seed %i samt dem Paket der Wasserwelt, wie vor #255 X2b (`withoutTueren`)',
    (seed, print) => {
      expect(withoutTueren(() => printOf(createWorld(seed, WITH_WASSER, BUILT)))).toBe(print);
    },
  );
});

describe('ohne WASSER_LIVE (nur zum Vergleich, `withoutLive`): die Welt von vor der Freischaltung, Feld für Feld', () => {
  // die Abdrücke bis W11, auf origin/main gemessen; zurückgehalten ist die Wasserwelt wieder ganz weg
  it.each(CHILD_PRINTS)('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(before(() => printOf(createWorld(seed, CHILD, BUILT)))).toBe(print);
  });

  // das Paket der Wasserwelt ändert ohne Schalter nichts: Es baut nur, wenn die Gegend Platz hat (W1)
  it.each(CHILD_PRINTS.filter(([seed]) => [1, 660, 209].includes(seed)))(
    'Seed %i mit allen Paketen samt dem der Wasserwelt: derselbe Abdruck',
    (seed, print) => {
      expect(before(() => printOf(createWorld(seed, WITH_WASSER, BUILT)))).toBe(print);
    },
  );

  /** Gehört das Feld zur Grotte: ihr Land oder das Gleis der Höhlenbahn, das ihr folgt? */
  const grotte = (w: World, x: number, y: number) => w.realm(x, y) === 'hoehle' || w.cell(x, y).ride === 'hoehle';
  // Feld für Feld (so weit, wie `printOf` schaut): Was sich ändert, liegt im Land der Wasserwelt (in einer typischen Welt
  // die 27 Felder Klippe am Ende ihres Gangs; in 48 dazu, wo vorher die Grotte lag) oder gehört zur Grotte, die in 48
  // samt Gleis rückt (Grotten-Liste aus W1)
  it.each([
    [7, 27],
    [48, 1128],
  ])('Seed %i: Felder ändern sich nur im Land der Wasserwelt (%i) und, wo sie rückt, in der Grotte', (seed, inLand) => {
    const off = before(() => createWorld(seed, CHILD, BUILT));
    const on = withoutLive('pilze', () => createWorld(seed, CHILD, BUILT));
    const land = on.gates.get('wasser')!.land!;
    let mine = 0;
    const other: string[] = [];
    for (let y = -320; y <= 320; y++)
      for (let x = -320; x <= 320; x++) {
        if (JSON.stringify(on.cell(x, y)) === JSON.stringify(off.cell(x, y))) continue;
        if (land(x, y)) mine++;
        else if (!grotte(on, x, y) && !grotte(off, x, y))
          other.push(`${x},${y} ${off.realm(x, y)} → ${on.realm(x, y)}`);
      }
    expect(mine).toBe(inLand);
    expect(other).toEqual([]);
    expect(on.worlds).toEqual(['eis', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'hoehle']);
    expect(off.worlds).toEqual(['eis', 'wolken', 'lava', 'wald', 'sand', 'hoehle']);
    for (const r of EARLIER) expect(on.homes[r], r).toEqual(off.homes[r]);
  });

  it('die Freischaltung ändert die früheren Welten nicht, nur hinter dem Muscheltor liegt ihr Platz', () => {
    const bare = before(() => createWorld(1, CHILD, BUILT));
    const on = withoutLive('pilze', () => createWorld(1, CHILD, BUILT));
    for (const r of [...EARLIER, 'hoehle'] as const) expect(on.homes[r].bed, r).toEqual(bare.homes[r].bed);
    expect(on.gates.get('wasser')?.land).toBeDefined();
    expect(bare.gates.get('wasser')?.land).toBeUndefined();
  });
});

/** Lage des Raums der Wasserwelt im Raster ihres Gangs (`roomFrame` in test-worlds.ts) */
const wasserFrame = (seed: number) => roomFrame(seed, 'wasser', WASSER_ROOM);
/** Felder im Land der Wasserwelt (`roomFields`, jedes zweite, im ganzen Raum samt Steg) */
const wasserFields = (w: World) => roomFields(w, 'wasser', WASSER_ROOM);

/** Felder anderer Welten im Land der Wasserwelt, als Meldung */
const clashes = (w: World) =>
  wasserFields(w)
    .filter(([x, y]) => w.realm(x, y) !== 'lichtung' && w.realm(x, y) !== 'wasser')
    .map(([x, y]) => `${w.seed}: ${x},${y} ${w.realm(x, y)}`);

/** Die freie Fläche für unter Wasser (`WASSER.inner`) als Felder der Welt */
function innerFields(seed: number): Point[] {
  const { at } = wasserFrame(seed);
  const out: Point[] = [];
  const { x0, y0, x1, y1 } = WASSER.inner;
  for (let q = x0; q <= x1; q++) for (let n = y0; n <= y1; n++) out.push(at([q, n]));
  return out;
}

describe('mit dem Schalter: Platz der Wasserwelt samt freier Fläche für unter Wasser', () => {
  it.each(MOVED_SEEDS)(
    'Seed %i: frühere Welten liegen wie ohne die Wasserwelt, nichts anderes liegt in ihrem Platz',
    (seed) => {
      const off = withoutLive('wasser', () => createWorld(seed, CHILD, BUILT));
      const on = createWorld(seed, WITH_WASSER, BUILT);
      expect(on.worlds).toContain('wasser');
      for (const r of EARLIER) expect(on.homes[r].bed, `${seed} ${r}`).toEqual(off.homes[r].bed);
      expect(clashes(on)).toEqual([]);
    },
  );

  it.each(MOVED_SEEDS)(
    'Seed %i: die freie Fläche liegt ganz im Land der Wasserwelt, im Suchfeld, und kein Paket legt dort etwas hin',
    (seed) => {
      const on = createWorld(seed, WITH_WASSER, BUILT);
      const bare = createWorld(seed, []);
      const land = on.gates.get('wasser')!.land!;
      const inner = innerFields(seed);
      // Das Suchfeld von `clashes` trifft die freie Fläche (jedes zweite Feld, also mindestens eines ihrer Felder)
      const seen = new Set(wasserFields(on).map(([x, y]) => `${x},${y}`));
      expect(inner.some(([x, y]) => seen.has(`${x},${y}`))).toBe(true);
      for (const [x, y] of inner) {
        expect(land(x, y), `${seed}: ${x},${y} im Land`).toBe(true);
        expect(on.realm(x, y), `${seed}: ${x},${y}`).toBe('lichtung');
        // Feld für Feld wie ganz ohne Pakete: keine Welt, kein Gleis, kein Weg, keine Deko eines Pakets, auch nicht der Wasserwelt
        expect(on.cell(x, y), `${seed}: ${x},${y}`).toEqual(bare.cell(x, y));
      }
    },
  );
});

/**
 * Fälle ohne Platz (Messung in W0, docs/games/wasserwelt.md „Fälle ohne Platz“): Mit dem Schalter fand die Wasserwelt in
 * 209, 745 und 851 weder gerade hinter noch neben ihrem Gang (Suche bis `WAY_REACH`, `WAY_SIDE` in mitwachsen-behind.ts)
 * eine Lage fern der früheren Welten und der Grotte (`Aside.touches`); gerade dahinter führte ihr Steg durch die Wüste
 * (209) oder die Eis-Welt (745, 851), zwischen ihnen und der Grotte war kein Platz, auch nicht mit weiterer Suche (bis 520
 * Felder Steg, 170 quer). Seit W1 (`Region.rescues`, `rescueOf`): Sie rückt neben ihren Gang, fern nur der früheren
 * Welten, und die Grotte meidet ihr Land und rückt; die Grotte hat dabei immer Platz (`fitsAfter` in mitwachsen-world.ts)
 */
describe('mit dem Schalter: Fälle ohne Platz aus W0 (gelöst in W1)', () => {
  it.each([209, 745, 851])(
    'Seed %i: neben dem Gang, kein Feld einer früheren Welt im Land der Wasserwelt, die Grotte zu Fuß erreichbar',
    (seed) => {
      expect(wasserFrame(seed).gang.aside).not.toHaveProperty('touches');
      expect(wasserFrame(seed).gang.aside?.side).not.toBe(0);
      const on = createWorld(seed, WITH_WASSER, BUILT);
      expect(on.worlds).toContain('wasser');
      expect(clashes(on)).toEqual([]);
      const g = on.gates.get('hoehle')!;
      const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
      expect(stepsNear(on, OPEN, end, on.homes.hoehle.bed, 60_000)).toBeDefined();
    },
  );
});

/**
 * Grotte ohne Platz (Messung in W0): Mit der freien Fläche lag die Wasserwelt in Seed 660 gerade hinter ihrem Gang, und
 * der Grotte blieb zwischen ihr und der Eis-Welt kein Platz: Sie rückte 734 Felder weit, ohne Weg dorthin (ohne die freie
 * Fläche 266 Felder, 194 Schritte vom Gang). Seit W1 (`Region.rescues`): Lässt die Lage gerade dahinter der Grotte keinen
 * Platz, rückt die Wasserwelt mindestens um ihre eigene Breite neben den Gang, so weit, dass die Grotte Platz hat
 * (gemessen: 50 Felder quer, die Grotte 180 Schritte vom Ende ihres Gangs, vorher 124)
 */
describe('mit dem Schalter: die Grotte bleibt erreichbar (gelöst in W1)', () => {
  it('Seed 660: vom Ende des Höhlengangs führt ein Weg zu Fuß zum Höhlenbett', () => {
    const on = createWorld(660, WITH_WASSER, BUILT);
    expect(on.worlds).toContain('wasser');
    expect(Math.abs(wasserFrame(660).gang.aside?.side ?? 0)).toBeGreaterThanOrEqual(WASSER_ROOM.rx + WASSER_ROOM.gap);
    const g = on.gates.get('hoehle')!;
    const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
    // derselbe Weg zu Fuß wie in den anderen Tests (`stepsNear` in test-worlds.ts): bis gleich neben das Bett
    expect(stepsNear(on, OPEN, end, on.homes.hoehle.bed, 60_000)).toBeDefined();
    expect(clashes(on)).toEqual([]);
  });
});

/**
 * Die Rettung fragt die Grotte mit einer Lage zur Probe (`trial` in mitwachsen-world.ts); was der Kern sich dabei merkt
 * (`asides`), darf keine Welt verschieben, die danach gebaut wird. Jede Reihenfolge ergibt dieselbe Welt: in frisch
 * geladenen Modulen (`vi.resetModules`, ohne Gedächtnis) 660 allein, 660 nach 209 und 209 nach 660. Jede Reihenfolge
 * ist ein eigener Test mit eigener Frist (#351: alle drei in einem Test brauchten mit Abdeckung 45 bis 65 s von 60 s);
 * jede wird nur einmal gebaut und von den Tests danach geteilt (`printsOf`), auch einzeln gestartet prüft jeder alles
 */
describe('mit dem Schalter: die Rettung hängt nicht an der Reihenfolge (#235 W1 Review)', () => {
  /** Abdrücke der Seeds `seeds` in dieser Reihenfolge, in frisch geladenen Modulen */
  async function printsInOrder(seeds: readonly number[]): Promise<Map<number, string>> {
    vi.resetModules();
    const live = await import('../../data/games/mitwachsen-live');
    const tw = await import('./test-worlds');
    const { createWorld: build } = await import('./mitwachsen-world');
    const packs = [...tw.PACKS, tw.BAHN_PACK, tw.WOLKEN_PACK, tw.LAVA_PACK, tw.WALD_PACK, tw.SAND_PACK, tw.WASSER_PACK];
    expect(live.liveOn('wasser')).toBe(true); // seit W12 an, frisch geladen ohne Blick hinein
    return new Map(seeds.map((seed) => [seed, tw.printOf(build(seed, packs, tw.BUILT))]));
  }
  /** Je Reihenfolge einmal gebaut (`printsInOrder`), geteilt von den Tests dieser Gruppe */
  const orders = new Map<string, Map<number, string>>();
  async function printsOf(seeds: readonly number[]): Promise<Map<number, string>> {
    const k = seeds.join();
    const got = orders.get(k) ?? (await printsInOrder(seeds));
    orders.set(k, got);
    return got;
  }

  it('Seed 660 allein: ein Abdruck', async () => {
    expect((await printsOf([660])).get(660)).toBeDefined();
  });
  it('Seed 660 nach 209: derselbe Abdruck wie allein', async () => {
    const [alone, after] = [await printsOf([660]), await printsOf([209, 660])];
    expect(after.get(660)).toBe(alone.get(660));
  });
  it('Seed 660 vor 209: derselbe Abdruck wie allein, ebenso 209 wie nach 660', async () => {
    const [alone, after, before] = [await printsOf([660]), await printsOf([209, 660]), await printsOf([660, 209])];
    expect(before.get(660)).toBe(alone.get(660));
    expect(before.get(209)).toBe(after.get(209));
  });
});
