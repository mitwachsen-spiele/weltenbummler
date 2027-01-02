// Freischaltung des Pilzwalds (`PILZ_LIVE` an seit PZ15 von #298, src/data/games/mitwachsen-live.ts; vom Vater am
// 29.12.2026 entschieden: „bau die pilzwelt bitte fertig. wenn diese fertig ist, dann öffnen“). Damit ändert sich die
// Welt des Kindes bewusst: Hinter dem Pilztor liegen jetzt sein Gang und sein Platz (ohne Paket eine Klippe), die Grotte
// rückt in den 21 Seeds der Grotten-Liste aus PZ0 (docs/games/pilzwelt.md), Eis-, Wolken-, Lava-, Wald-, Wüsten- und
// Wasserwelt bleiben, wo sie sind (`Region.yields`), und nichts anderes liegt in seinem Platz. In den 4 Seeds ohne Platz
// (592, 672, 700, 706) bleibt das Pilztor zu (`Region.staysShut`, Möglichkeit 1 aus PZ1): Dort ist die Welt Feld für
// Feld die ohne den Pilzwald. Bis PZ14 hielt dieser Test die Welt ohne den Schalter fest; diese Abdrücke (`CHILD_PRINTS`,
// auf origin/main gemessen) prüft er weiter mit `withoutLive`. Ändert sich ein Abdruck, dann nur mit Absicht und
// Begründung.
// Muster: mitwachsen-wasser-live.test.ts (#235 W0 und W12), mit denselben Helfern (`roomFrame`, `roomFields`, `stepsNear`).
// Plan: docs/games/pilzwelt.md (PZ0, PZ1, PZ15)
import { afterEach, describe, expect, it } from 'vitest';
import {
  GATES,
  REGIONS,
  animalId,
  gateOfKey,
  keyInPlay,
  keyOf,
  roomOf,
  type GateId,
  type Point,
  type Region,
} from '../../data/games/mitwachsen';
import {
  LAVA_LIVE,
  LIVE_IDS,
  PILZ_LIVE,
  SAND_LIVE,
  WALD_LIVE,
  WASSER_LIVE,
  WOLKEN_LIVE,
  liveOn,
  shutLive,
  tryLive,
  withoutLive,
  withoutTueren,
} from '../../data/games/mitwachsen-live';
import { PILZE_ROOM } from '../../data/games/worlds/pilze/mitwachsen-pilze';
import { OPENING, allMet } from './mitwachsen-guide';
import {
  BAHN_PACK,
  BUILT,
  LAVA_PACK,
  PACKS,
  PILZE_PACK,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  printOf,
  roomFields,
  roomFrame,
  stepsNear,
} from './test-worlds';
import { createWorld, settleLive, shutIn, type World } from './mitwachsen-world';

/** Jede Art aller Gegenden getroffen (je das erste Tier) */
const ALL_MET = REGIONS.flatMap((r) => r.animals.map(({ species }) => animalId(r.id, species)));
/** Alle Tore offen, die heute aufgehen können: der Stand, in dem Schnirkel kommen kann (PZ11) */
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser'];
/** Die ganze Welt des Kindes: alle Pakete mit eigener Welt samt Wald, Wüste und Wasserwelt, die Bahn mit ganz gebautem Gleis */
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK] as const;
/** Dazu das Paket des Pilzwalds (seit PZ1 mit Grundriss, bis PZ14 ohne Schalter ohne Bau) */
const WITH_PILZE = [...CHILD, PILZE_PACK] as const;
/** Die Welten vor dem Pilzwald (und die Lichtung): Sie liegen mit dem Schalter, wo sie ohne ihn liegen */
const EARLIER = ['lichtung', 'eis', 'wolken', 'lava', 'wald', 'sand', 'wasser'] as const;
/** Die Seeds ohne Platz aus PZ0 und PZ1: Dort bleibt das Pilztor zu (`Region.staysShut`, PZ15) */
const NO_ROOM = [592, 672, 700, 706] as const;
/**
 * Abdrücke der ganzen Welt des Kindes ohne den Schalter (bis PZ14; seitdem mit `withoutLive`), gemessen auf origin/main
 * (5f4db55, mit dem Biberbau #255 X6b) vor PZ0: 1, 2, 7 und 861 wie in den Tests der Wüste und der Wasserwelt (Seed 1
 * derselbe wie dort mit dem Paket der Wasserwelt); 309 und 729: Dort rückt die Grotte mit dem Pilzwald am weitesten (2
 * rückt sie auch); 672 und 700: Dort findet der Pilzwald keinen freien Platz; 39: Dort steht mit ihm nur eine Klippe
 * hinter dem Pilztor (Messung in PZ0)
 */
const CHILD_PRINTS: readonly (readonly [number, string])[] = [
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 4e31a113)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher fd20a8b5)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 976416e5)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher e814fef6)
  [1, '51779bb3'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher cadf9a15)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher ce5b5c3d)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 9687e40f)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 75f8cbcc)
  [2, '4815d432'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 0a2e040e)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher e3322f36)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 6f3ebb24)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 33b79743)
  [7, '50b38f1e'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher c0381b1f)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher ee8e05f4)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 8d4ae59f)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 5b238437)
  [861, '73e8148a'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 7b787ff2)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 544a4fcf)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher a46e4af9)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 4142736f)
  [309, '3b5d9b19'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 08a304cd)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher dd17bcda)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher cf33aa13)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 38d22977)
  [729, '1a893210'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 151c8064)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 4be4f1a5)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 28dd2219)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 8d686cde)
  [672, '07456f35'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher f0d1c7ce)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher ead10f55)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 1276ac51)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 30a665c8)
  [700, 'ad9f7d8c'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher ef73c19a)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 968d279c)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 22150120)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher b657fcba)
  [39, '8e4b4e3d'],
];
/**
 * Abdrücke der ganzen Welt des Kindes mit dem Schalter (seit PZ15), ohne das Paket des Pilzwalds: dieselben Seeds wie
 * `CHILD_PRINTS`. In 1, 7, 861 und 39 kommen Gang und Platz des Pilzwalds dazu (ohne Paket die Klippe am Ende des Gangs,
 * alle Felder in seinem Land, und `pilze` in `World.worlds`); in 2, 309 und 729 rückt dazu die Grotte samt Gleis
 * (Grotten-Liste aus PZ0). In 672 und 700 bleibt das Pilztor zu: derselbe Abdruck wie ohne Schalter. Feld für Feld
 * nachgeprüft beim Freischalten (unten)
 */
const CHILD_LIVE: readonly (readonly [number, string])[] = [
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher e814fef6)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 0c112801)
  [1, 'c63c6d0c'],
  // #298 PZ15: Pilzwald freigeschaltet, dazu rückt die Grotte samt Gleis (vorher 75f8cbcc)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 5e676947)
  [2, '0d446541'],
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 33b79743)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher ab4cb49a)
  [7, '3b22650b'],
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 5b238437)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 72b0e26b)
  [861, '4b7e5ce2'],
  // #298 PZ15: Pilzwald freigeschaltet, dazu rückt die Grotte samt Gleis (vorher 4142736f)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 316f3d25)
  [309, '8cf2a16b'],
  // #298 PZ15: Pilzwald freigeschaltet, dazu rückt die Grotte samt Gleis (vorher 38d22977)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher b3b08a7d)
  [729, '5f88a620'],
  // #298 PZ15: kein Platz, das Pilztor bleibt zu (`Region.staysShut`): unverändert
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 8d686cde)
  [672, '07456f35'],
  // #298 PZ15: kein Platz, das Pilztor bleibt zu (`Region.staysShut`): unverändert
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 30a665c8)
  [700, 'ad9f7d8c'],
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher b657fcba)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 78b7ce6b)
  [39, '1a5b3afc'],
];
/** Dieselbe Welt samt dem Paket des Pilzwalds (seine ganze Welt): 1, 309 (die Grotte rückt) und 672 (bleibt zu) */
const PILZ_LIVE_PRINTS: readonly (readonly [number, string])[] = [
  // #352 F6: der große Pustepilz des Schirmchenflugs am Pustepilzhain, ein festes Feld (vorher 684b1b6c). #352 F5 (auf
  // x64 und arm64 gleich): die Moosbahn der Schneckenbahn (`Cell.ride`), kein Riesenpilz nah an ihr, kein
  // kleiner Pilz auf ihr (vorher 7ed9d0d0). #352 F2/F3: Glockenpilze um einen halben Schritt gedreht (Lücke vor dem Einstieg des Karussells), Antritt
  // zur Rampe des Weltenpilzes, kein Riesenpilz nah an ihr und auf den Wegen der Glitzerspur hinauf (vorher 6459b0c7;
  // davor mit der Hutklappe #255 X7, vorher a4729a89)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 952c891e)
  [1, '888d6789'],
  // #352 F6 wie oben (vorher 42b31a1d); #352 F5 wie oben (vorher 3b7bd440); #352 F2/F3 (vorher 78643ff4; davor mit der Hutklappe #255 X7, vorher 104bf926)
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher fea5b379)
  [309, '0441bfa7'],
  // kein Platz, das Pilztor bleibt zu: auch mit dem Paket derselbe Abdruck wie ohne Schalter
  // #255 X2: Tauchsteg zum Riff am Südufer der Bucht in der Wasserwelt, verschlossen (zwei feste Planken; vorher 8d686cde)
  [672, '07456f35'],
];
/**
 * Dieselbe Welt ohne die Türen (`withoutTueren`: Türen wie vor #327 nur mit dem Schalter ihres Orts, so auch ohne die
 * Hutklappe von #255 X7b): gemessen vor der Klappe (feat/255-lichternetz-a, a6109be2) und mit ihr gleich. So bleibt
 * geprüft, dass die Klappe sonst nichts ändert; was sie ändert, prüft mitwachsen-lichternetz-live.test.ts
 */
const PILZ_OHNE_TUEREN: readonly (readonly [number, string])[] = [
  [1, '88fe5e1c'], // #352 F6: der große Pustepilz (vorher 5d812a92); #352 F5: Moosbahn (vorher 18135a3b); #352 F2/F3: Glockenpilze, Antritt, Glitzerspur (vorher f64e2b3f)
  [309, '9e3a54f2'], // #352 F6 (vorher c4965f4a); #352 F5 (vorher ef665abb); #352 F2/F3 (vorher 8bfd567d)
  [672, '16db29b1'],
];
/**
 * Seeds für den Platz mit Schalter (Messung in PZ0): 1 neben dem Gang, ohne dass etwas rückt; 2, 309 und 729 mit
 * gerückter Grotte (309 und 729 am weitesten, 218 und 207 Felder)
 */
const MOVED_SEEDS = [1, 2, 309, 729] as const;

describe('Schalter PILZ_LIVE (Freischaltung, PZ15)', () => {
  it('ist an, wie die Schalter der Welten davor; der Blick hinein ändert daran nichts', () => {
    expect(LIVE_IDS).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(PILZ_LIVE).toBe(true);
    expect(liveOn('pilze')).toBe(true);
    tryLive('pilze', false);
    expect(liveOn('pilze')).toBe(true);
    expect([liveOn('wolken'), liveOn('lava'), liveOn('wald'), liveOn('sand'), liveOn('wasser')]).toEqual([
      WOLKEN_LIVE,
      LAVA_LIVE,
      WALD_LIVE,
      SAND_LIVE,
      WASSER_LIVE,
    ]);
  });

  it('nur zum Vergleich in Tests (`withoutLive`): während `run` ist er aus, danach wieder an', () => {
    const pilze = REGIONS.find((r) => r.id === 'pilze') as Region;
    const off = withoutLive('pilze', () => ({
      pilze: liveOn('pilze'),
      wasser: liveOn('wasser'),
      room: roomOf(pilze),
      opens: GATES.find((g) => g.id === 'pilze')?.opens,
      key: keyOf('pilze'),
    }));
    expect(off).toEqual({ pilze: false, wasser: true, room: undefined, opens: 'never', key: undefined });
    expect(liveOn('pilze')).toBe(true);
  });

  it('die Gegend `pilze` steht hinter der Wasserwelt vor der Grotte und hat ihren Platz `PILZE_ROOM`', () => {
    const ids = REGIONS.map((r) => r.id);
    expect(ids.slice(ids.indexOf('wasser'))).toEqual(['wasser', 'pilze', 'hoehle']);
    const pilze = REGIONS.find((r) => r.id === 'pilze') as Region;
    expect(pilze).toMatchObject({
      name: 'Pilzwald',
      behind: 'pilze',
      live: 'pilze',
      herd: 4,
      aside: 5,
      asideFrom: 4,
      yields: true,
      wayClear: true,
      rescues: true,
      staysShut: true,
    });
    // seit PZ6 die acht Arten, je vier, alle an Land
    expect(pilze.animals.map((a) => a.species)).toEqual([
      'kristallschnecke',
      'spitzmaus',
      'marienkaefer',
      'rotkehlchen',
      'kroete',
      'hirschkaefer',
      'huetchen',
      'pustling',
    ]);
    expect(roomOf(pilze)).toEqual(PILZE_ROOM);
    // keine andere Gegend bleibt ohne Platz zu: Wüste und Wasserwelt finden ihn in jedem gemessenen Seed (#217, #235 W1)
    expect(REGIONS.filter((r) => r.staysShut).map((r) => r.id)).toEqual(['pilze']);
  });

  it('das Pilztor öffnet Schnirkel nach der Wasserwelt (PZ11); bis PZ14 ging es nie auf', () => {
    expect(GATES.find((g) => g.id === 'pilze')?.opens).toEqual({ key: 'schnirkel', after: 'wasser' });
    expect(keyOf('pilze')).toBe('schnirkel');
    expect(gateOfKey('schnirkel')).toBe('pilze');
    expect(withoutLive('pilze', () => GATES.find((g) => g.id === 'pilze')?.opens)).toBe('never');
    expect(withoutLive('pilze', () => gateOfKey('schnirkel'))).toBeUndefined();
  });
});

describe('Auslöser der späten Welten mit dem Pilzwald (`OPENING`)', () => {
  it('kein früherer Bote fragt nach Arten des Pilzwalds; für Schnirkel (PZ11) zählt jede Welt außer ihm', () => {
    expect(OPENING.wolken).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(OPENING.lava).toEqual(['lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(OPENING.wald).toEqual(['wald', 'sand', 'wasser', 'pilze']);
    expect(OPENING.sand).toEqual(['sand', 'wasser', 'pilze']);
    expect(OPENING.wasser).toEqual(['wasser', 'pilze']);
    expect(OPENING.pilze).toEqual(['pilze']);
    expect(allMet({ openGates: OPEN, met: ALL_MET }, OPENING.pilze)).toBe(true);
  });
});

describe('mit PILZ_LIVE (Freischaltung, PZ15): die Welt des Kindes, bewusst neu gesetzt (Abdruck)', () => {
  // die ganze Welt des Kindes samt Wald, Wüste, Wasserwelt und ganz gebautem Gleis, ohne das Paket des Pilzwalds (hinter
  // dem Pilztor dann die Klippe) und mit ihm (seine Welt); vorher die Abdrücke in `CHILD_PRINTS`
  it.each(CHILD_LIVE)('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(printOf(createWorld(seed, CHILD, BUILT))).toBe(print);
  });

  it.each(PILZ_LIVE_PRINTS)('Seed %i mit allen Paketen samt dem des Pilzwalds', (seed, print) => {
    expect(printOf(createWorld(seed, WITH_PILZE, BUILT))).toBe(print);
  });

  it.each(PILZ_OHNE_TUEREN)(
    'Seed %i samt dem Paket des Pilzwalds, wie vor #255 X7b (`withoutTueren`)',
    (seed, print) => {
      expect(withoutTueren(() => printOf(createWorld(seed, WITH_PILZE, BUILT)))).toBe(print);
    },
  );
});

describe('ohne PILZ_LIVE (nur zum Vergleich, `withoutLive`): die Welt von vor der Freischaltung, Feld für Feld', () => {
  // die Abdrücke bis PZ14, auf origin/main gemessen; zurückgehalten ist der Pilzwald wieder ganz weg
  it.each(CHILD_PRINTS)('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(withoutLive('pilze', () => printOf(createWorld(seed, CHILD, BUILT)))).toBe(print);
  });

  // das Paket des Pilzwalds ändert ohne Schalter nichts: Es baut nur, wenn die Gegend Platz hat (PZ1)
  it.each(CHILD_PRINTS.filter(([seed]) => [1, 309, 672].includes(seed)))(
    'Seed %i mit allen Paketen samt dem des Pilzwalds: derselbe Abdruck',
    (seed, print) => {
      expect(withoutLive('pilze', () => printOf(createWorld(seed, WITH_PILZE, BUILT)))).toBe(print);
    },
  );

  /** Gehört das Feld zur Grotte: ihr Land oder das Gleis der Höhlenbahn, das ihr folgt? */
  const grotte = (w: World, x: number, y: number) => w.realm(x, y) === 'hoehle' || w.cell(x, y).ride === 'hoehle';
  // Feld für Feld (so weit, wie `printOf` schaut): Was sich ändert, liegt im Land des Pilzwalds (in einer typischen Welt
  // die 27 Felder Klippe am Ende seines Gangs; in 2 und 309 dazu, wo vorher die Grotte lag) oder gehört zur Grotte, die
  // in 2 und 309 samt Gleis rückt (Grotten-Liste aus PZ0). Einzige gemessene Ausnahme (19 Seeds verglichen, PZ15): In 660
  // liegen 6 der 27 Felder Klippe knapp außerhalb seines Landes, wo vorher Moos der Pilz-Gegend der Lichtung lag
  const OUTSIDE_660 = ['-63,71', '-55,71', '-63,72', '-55,72', '-63,73', '-55,73'];
  it.each([
    [7, 27, []],
    [309, 5012, []],
    [2, 4691, []],
    [660, 21, OUTSIDE_660],
  ])(
    'Seed %i: Felder ändern sich nur im Land des Pilzwalds (%i) und, wo sie rückt, in der Grotte',
    (seed, inLand, outside) => {
      const off = withoutLive('pilze', () => createWorld(seed, CHILD, BUILT));
      const on = createWorld(seed, CHILD, BUILT);
      const land = on.gates.get('pilze')!.land!;
      let mine = 0;
      const other: string[] = [];
      for (let y = -320; y <= 320; y++)
        for (let x = -320; x <= 320; x++) {
          if (JSON.stringify(on.cell(x, y)) === JSON.stringify(off.cell(x, y))) continue;
          if (land(x, y)) mine++;
          else if (!grotte(on, x, y) && !grotte(off, x, y)) other.push(`${x},${y}`);
        }
      expect(mine).toBe(inLand);
      expect(other).toEqual(outside);
      // die Felder außerhalb sind Klippe (Rand), wo vorher begehbares Moos lag
      for (const xy of outside) {
        const [x, y] = xy.split(',').map(Number) as [number, number];
        expect(on.cell(x, y), xy).toMatchObject({ region: 'border', solid: true });
        expect(off.cell(x, y), xy).toMatchObject({ ground: 'moss', region: 'wild' });
      }
      expect(on.worlds).toEqual(['eis', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze', 'hoehle']);
      expect(off.worlds).toEqual(['eis', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'hoehle']);
      for (const r of EARLIER) expect(on.homes[r], r).toEqual(off.homes[r]);
    },
  );

  it('die Freischaltung ändert die früheren Welten nicht, nur hinter dem Pilztor liegt sein Platz', () => {
    const bare = withoutLive('pilze', () => createWorld(1, CHILD, BUILT));
    const on = createWorld(1, CHILD, BUILT);
    for (const r of [...EARLIER, 'hoehle'] as const) expect(on.homes[r].bed, r).toEqual(bare.homes[r].bed);
    expect(on.gates.get('pilze')?.land).toBeDefined();
    expect(bare.gates.get('pilze')?.land).toBeUndefined();
  });
});

/** Die früheren Welten ohne die Lichtung: Keine davon darf im Land des Pilzwalds liegen */
const BEFORE = new Set<string>(EARLIER.filter((r) => r !== 'lichtung'));
/**
 * Felder anderer Welten im Land des Pilzwalds (`roomFields` in der Welt mit Schalter `on`, jedes zweite, im ganzen Raum
 * samt Weg), als Meldung. Das Paket schreibt seinen Grundriss in die Karte und überdeckt dabei, was dort lag: Darum zählt
 * auch die Welt ohne Schalter `off` (dieselben Pakete). Dort darf keine frühere Welt liegen; die Grotte darf es, sie
 * rückt mit dem Schalter (Messung in PZ0)
 */
const clashes = (on: World, off: World) =>
  roomFields(on, 'pilze', PILZE_ROOM)
    .filter(([x, y]) => !['lichtung', 'pilze'].includes(on.realm(x, y)) || BEFORE.has(off.realm(x, y)))
    .map(([x, y]) => `${on.seed}: ${x},${y} ${off.realm(x, y)} → ${on.realm(x, y)}`);

describe('mit dem Schalter: Platz des Pilzwalds', () => {
  it.each(MOVED_SEEDS)(
    'Seed %i: frühere Welten liegen wie ohne den Pilzwald, nichts anderes liegt in seinem Platz',
    (seed) => {
      const off = withoutLive('pilze', () => createWorld(seed, WITH_PILZE, BUILT));
      const on = createWorld(seed, WITH_PILZE, BUILT);
      expect(on.worlds).toContain('pilze');
      for (const r of EARLIER) expect(on.homes[r].bed, `${seed} ${r}`).toEqual(off.homes[r].bed);
      expect(clashes(on, off)).toEqual([]);
    },
  );

  it.each(MOVED_SEEDS)('Seed %i: vom Ende des Höhlengangs führt ein Weg zu Fuß zum Höhlenbett', (seed) => {
    const on = createWorld(seed, WITH_PILZE, BUILT);
    const g = on.gates.get('hoehle')!;
    const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
    // derselbe Weg zu Fuß wie in den anderen Tests (`stepsNear` in test-worlds.ts): bis gleich neben das Bett
    expect(stepsNear(on, OPEN, end, on.homes.hoehle.bed, 60_000)).toBeDefined();
  });

  it('die Lage: neben dem Gang, fern der früheren Welten (Seed 1), wie die Messung sie fand', () => {
    const { gang } = roomFrame(1, 'pilze', PILZE_ROOM);
    expect(gang.aside?.side).not.toBe(0);
    expect(gang.aside?.touches).toBeFalsy();
  });
});

/**
 * Fälle ohne Platz (Messung in PZ0, nachgemessen in PZ1, docs/games/pilzwelt.md „Fälle ohne Platz“): Mit dem Schalter
 * findet der Pilzwald in 592, 672, 700 und 706 weder gerade hinter noch neben seinem Gang eine Lage fern der früheren
 * Welten, auch nicht mit der Rettung (`Region.rescues`); gerade hinter dem Gang führte sein Land durch die Eis-Welt (672,
 * 700, 706; in 592 berührt nur sein Abstand eine frühere Welt). Seit PZ15 (Möglichkeit 1 aus PZ1, die Empfehlung an den
 * Vater): Dort bleibt das Pilztor zu (`Region.staysShut`, `shutIn` in mitwachsen-world.ts). Der Schalter gilt in dieser
 * Welt als aus (`shutLive`): Schnirkel kommt nie, das Paket wird nie geholt, und die Welt ist Feld für Feld die ohne den
 * Pilzwald; keine frühere Welt ändert sich
 */
describe('mit dem Schalter: Fälle ohne Platz (seit PZ15: das Pilztor bleibt zu)', () => {
  // die Sperre eines Seeds ohne Platz gilt nur für dessen Welt, nie für den nächsten Test
  afterEach(() => shutLive([]));

  it.each(NO_ROOM)('Seed %i: die Lage meldet es (`Aside.touches`), das Land läge gerade hinter dem Gang', (seed) => {
    expect(roomFrame(seed, 'pilze', PILZE_ROOM).gang.aside).toMatchObject({ side: 0, touches: true });
    expect(shutIn(seed)).toEqual(['pilze']);
  });

  it.each(NO_ROOM)('Seed %i: die Welt ist Feld für Feld die ohne den Pilzwald, auch mit seinem Paket', (seed) => {
    const off = withoutLive('pilze', () => printOf(createWorld(seed, WITH_PILZE, BUILT)));
    const on = createWorld(seed, WITH_PILZE, BUILT);
    expect(printOf(on)).toBe(off);
    expect(on.worlds).not.toContain('pilze');
    expect(on.gates.get('pilze')?.land).toBeUndefined();
  });

  it('in einer Welt ohne Platz gilt der Schalter als aus (Tor, Bote, Paket); die nächste Welt mit Platz hat ihn wieder', () => {
    try {
      settleLive(672);
      expect(liveOn('pilze')).toBe(false);
      expect(liveOn('wasser')).toBe(true);
      expect(GATES.find((g) => g.id === 'pilze')?.opens).toBe('never');
      expect(keyInPlay('pilze', OPEN)).toBe(false);
      // Schnirkel und Pakete fragen nach dem Schlüssel (`keyInPlay`, `pilzeWanted`): ohne ihn kommt beides nie
      createWorld(1, []);
      expect(liveOn('pilze')).toBe(true);
      expect(keyInPlay('pilze', OPEN)).toBe(true);
    } finally {
      shutLive([]);
    }
  });

  it('jeder andere Seed der Tests findet Platz (`shutIn` leer)', () => {
    for (const seed of [1, 2, 7, 39, 309, 729, 861]) expect(shutIn(seed), String(seed)).toEqual([]);
    // zurückgehalten fragt niemand nach dem Platz des Pilzwalds
    expect(withoutLive('pilze', () => shutIn(672))).toEqual([]);
  });
});
