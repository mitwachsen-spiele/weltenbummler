// Schalter des Pilzwalds (`PILZ_LIVE`, aus bis PZ15 von #298, src/data/games/mitwachsen-live.ts; an nur nach dem Wort
// des Vaters). Solange der Schalter aus ist, ändert sich an der Welt des Kindes nichts: Die ganze Welt des Kindes mit
// allen Paketen samt Wüste, Wasserwelt und ganz gebautem Gleis ist Feld für Feld dieselbe wie auf origin/main (Abdruck,
// dort gemessen), auch in den Seeds, in denen die Gegend `pilze` mit Schalter die Grotte verschiebt (Messung in PZ0,
// docs/games/pilzwelt.md). Ändert eine Lieferung von #298 ihn ohne Schalter, ist das ein Fehler, keine neue Zahl. Mit
// dem Schalter liegen Eis-, Wolken-, Lava-, Wald-, Wüsten- und Wasserwelt, wo sie ohne den Pilzwald liegen
// (`Region.yields`), und nichts anderes liegt in seinem Platz.
// Muster: mitwachsen-wasser-live.test.ts (#235 W0), mit denselben Helfern (`roomFrame`, `roomFields`, `stepsNear`).
// Plan: docs/games/pilzwelt.md (PZ0)
import { afterEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, animalId, roomOf, type GateId, type Point, type Region } from '../../data/games/mitwachsen';
import {
  LAVA_LIVE,
  LIVE_IDS,
  PILZ_LIVE,
  SAND_LIVE,
  WALD_LIVE,
  WASSER_LIVE,
  WOLKEN_LIVE,
  liveOn,
  tryLive,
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
import { createWorld, type World } from './mitwachsen-world';

afterEach(() => tryLive('pilze', false));

/** Jede Art aller Gegenden getroffen (je das erste Tier) */
const ALL_MET = REGIONS.flatMap((r) => r.animals.map(({ species }) => animalId(r.id, species)));
/** Alle Tore offen, die heute aufgehen können: der Stand, in dem Schnirkel kommen kann (PZ11) */
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser'];
/** Die ganze Welt des Kindes: alle Pakete mit eigener Welt samt Wald, Wüste und Wasserwelt, die Bahn mit ganz gebautem Gleis */
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK] as const;
/** Dazu das Paket des Pilzwalds (seit PZ1 mit Grundriss): ohne Schalter baut es nichts */
const WITH_PILZE = [...CHILD, PILZE_PACK] as const;
/** Die Welten vor dem Pilzwald (und die Lichtung): Sie liegen mit dem Schalter, wo sie ohne ihn liegen */
const EARLIER = ['lichtung', 'eis', 'wolken', 'lava', 'wald', 'sand', 'wasser'] as const;
/**
 * Abdrücke der ganzen Welt des Kindes, gemessen auf origin/main (5f4db55, mit dem Biberbau #255 X6b) vor PZ0: 1, 2, 7
 * und 861 wie in den Tests der Wüste und der Wasserwelt (Seed 1 derselbe wie dort mit dem Paket der Wasserwelt); 309 und
 * 729: Dort rückt die Grotte mit dem Pilzwald am weitesten (2 rückt sie auch); 672 und 700: Dort findet der Pilzwald
 * keinen freien Platz; 39: Dort steht mit ihm nur eine Klippe hinter dem Pilztor (Messung in PZ0)
 */
const CHILD_PRINTS: readonly (readonly [number, string])[] = [
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 4e31a113)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher fd20a8b5)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 976416e5)
  [1, 'e814fef6'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher cadf9a15)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher ce5b5c3d)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 9687e40f)
  [2, '75f8cbcc'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 0a2e040e)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher e3322f36)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 6f3ebb24)
  [7, '33b79743'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher c0381b1f)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher ee8e05f4)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 8d4ae59f)
  [861, '5b238437'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 7b787ff2)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 544a4fcf)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher a46e4af9)
  [309, '4142736f'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 08a304cd)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher dd17bcda)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher cf33aa13)
  [729, '38d22977'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 151c8064)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 4be4f1a5)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 28dd2219)
  [672, '8d686cde'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher f0d1c7ce)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher ead10f55)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 1276ac51)
  [700, '30a665c8'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher ef73c19a)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 968d279c)
  // #336 R3a: Steg des Tretboots an der Brücke am Brückenkopf, versetzte Seekuh und Bogen der Brücke mit Stufen in der Wasserwelt (vorher 22150120)
  [39, 'b657fcba'],
];
/**
 * Seeds für den Platz mit Schalter (Messung in PZ0): 1 neben dem Gang, ohne dass etwas rückt; 2, 309 und 729 mit
 * gerückter Grotte (309 und 729 am weitesten, 218 und 207 Felder)
 */
const MOVED_SEEDS = [1, 2, 309, 729] as const;

describe('Schalter PILZ_LIVE (PZ0)', () => {
  it('ist aus, der Blick hinein schaltet ihn nur im Arbeitsspeicher an; die anderen Welten bleiben, wie sie sind', () => {
    expect(LIVE_IDS).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(PILZ_LIVE).toBe(false);
    expect(liveOn('pilze')).toBe(false);
    tryLive('pilze');
    expect(liveOn('pilze')).toBe(true);
    expect([liveOn('wolken'), liveOn('lava'), liveOn('wald'), liveOn('sand'), liveOn('wasser')]).toEqual([
      WOLKEN_LIVE,
      LAVA_LIVE,
      WALD_LIVE,
      SAND_LIVE,
      WASSER_LIVE,
    ]);
    tryLive('pilze', false);
    expect(liveOn('pilze')).toBe(false);
  });

  it('die Gegend `pilze` steht hinter der Wasserwelt vor der Grotte, hat ohne Schalter keinen Platz, mit dem Blick hinein `PILZE_ROOM`', () => {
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
    expect(roomOf(pilze)).toBeUndefined();
    tryLive('pilze');
    expect(roomOf(pilze)).toEqual(PILZE_ROOM);
  });

  it('das Pilztor geht ohne Schalter nie auf; mit dem Blick hinein öffnet es Schnirkel nach der Wasserwelt (PZ11)', () => {
    expect(GATES.find((g) => g.id === 'pilze')?.opens).toBe('never');
    tryLive('pilze');
    expect(GATES.find((g) => g.id === 'pilze')?.opens).toEqual({ key: 'schnirkel', after: 'wasser' });
    tryLive('pilze', false);
    expect(GATES.find((g) => g.id === 'pilze')?.opens).toBe('never');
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

describe('ohne PILZ_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // die ganze Welt des Kindes samt Wald, Wüste, Wasserwelt und ganz gebautem Gleis, auf origin/main gemessen; die
  // Abdrücke mit weniger Paketen prüfen weiter die Tests der Wüste und der Wasserwelt, unverändert
  it.each(CHILD_PRINTS)('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(printOf(createWorld(seed, CHILD, BUILT))).toBe(print);
  });

  // seit PZ1 baut das Paket des Pilzwalds einen Grundriss: ohne Schalter nichts davon, in jedem Seed der Abdrücke (je
  // ein Bau der Welt, wie die Wasserwelt mit ihrem Paket)
  it.each(CHILD_PRINTS)('Seed %i auch mit dem Paket des Pilzwalds (Grundriss seit PZ1)', (seed, print) => {
    expect(printOf(createWorld(seed, WITH_PILZE, BUILT))).toBe(print);
  });

  it('der Blick hinein ändert die früheren Welten nicht, nur hinter dem Pilztor liegt sein Platz', () => {
    const bare = createWorld(1, CHILD, BUILT);
    tryLive('pilze');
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
 * samt Weg), als Meldung. Seit PZ1 schreibt das Paket seinen Grundriss in die Karte und überdeckt dabei, was dort lag:
 * Darum zählt auch die Welt ohne Schalter `off` (dieselben Pakete). Dort darf keine frühere Welt liegen; die Grotte
 * darf es, sie rückt mit dem Schalter (Messung in PZ0)
 */
const clashes = (on: World, off: World) =>
  roomFields(on, 'pilze', PILZE_ROOM)
    .filter(([x, y]) => !['lichtung', 'pilze'].includes(on.realm(x, y)) || BEFORE.has(off.realm(x, y)))
    .map(([x, y]) => `${on.seed}: ${x},${y} ${off.realm(x, y)} → ${on.realm(x, y)}`);

describe('mit dem Blick hinein: Platz des Pilzwalds', () => {
  it.each(MOVED_SEEDS)(
    'Seed %i: frühere Welten liegen wie ohne den Pilzwald, nichts anderes liegt in seinem Platz',
    (seed) => {
      const off = createWorld(seed, WITH_PILZE, BUILT);
      tryLive('pilze');
      const on = createWorld(seed, WITH_PILZE, BUILT);
      for (const r of EARLIER) expect(on.homes[r].bed, `${seed} ${r}`).toEqual(off.homes[r].bed);
      expect(clashes(on, off)).toEqual([]);
    },
  );

  it.each(MOVED_SEEDS)('Seed %i: vom Ende des Höhlengangs führt ein Weg zu Fuß zum Höhlenbett', (seed) => {
    tryLive('pilze');
    const on = createWorld(seed, WITH_PILZE, BUILT);
    const g = on.gates.get('hoehle')!;
    const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
    // derselbe Weg zu Fuß wie in den anderen Tests (`stepsNear` in test-worlds.ts): bis gleich neben das Bett
    expect(stepsNear(on, OPEN, end, on.homes.hoehle.bed, 60_000)).toBeDefined();
  });

  it('die Lage: neben dem Gang, fern der früheren Welten (Seed 1), wie die Messung sie fand', () => {
    tryLive('pilze');
    const { gang } = roomFrame(1, 'pilze', PILZE_ROOM);
    expect(gang.aside?.side).not.toBe(0);
    expect(gang.aside?.touches).toBeFalsy();
  });
});

/**
 * Fälle ohne Platz (Messung in PZ0, docs/games/pilzwelt.md „Fälle ohne Platz“): Mit dem Schalter findet der Pilzwald
 * in 592, 672, 700 und 706 weder gerade hinter noch neben seinem Gang eine Lage fern der früheren Welten, auch nicht mit
 * der Rettung (`Region.rescues`); er liegt gerade hinter dem Gang weit draußen, und sein Land führt durch die Eis-Welt
 * (672, 700, 706; in 592 berührt nur sein Abstand eine frühere Welt). Eingeschaltet änderte das eine Welt, die das Kind
 * kennt. PZ1 hat dort eine Lage gesucht, wie W1 der Wasserwelt es für 209, 745 und 851 tat, und keine gefunden: Der
 * Gang des Pilzwalds endet in einer schmalen Lücke zwischen der Eis-Welt und der Hülle der Wasserwelt (in 700 ein Feld
 * breit, in 672 sechs), durch die kein Weg samt Rand passt; auch mit doppelter Reichweite der Rettung (quer bis 200,
 * Weg bis 700 Felder) passt keine Lage mit einer Ecke (docs/games/pilzwelt.md, PZ1). Darum bleibt es `it.fails`, als
 * Frage an den Vater; vor dem Freischalten (PZ15) muss es grün sein
 */
describe('mit dem Blick hinein: Fälle ohne Platz (offen, Frage an den Vater seit PZ1)', () => {
  // mit dem Paket, also mit dem Grundriss, den PZ1 baut, gegen dieselbe Welt ohne Schalter
  it.fails.each([672, 700, 706])('Seed %i: kein Feld einer früheren Welt liegt im Land des Pilzwalds', (seed) => {
    const off = createWorld(seed, WITH_PILZE, BUILT);
    tryLive('pilze');
    expect(clashes(createWorld(seed, WITH_PILZE, BUILT), off)).toEqual([]);
  });

  it.each([592, 672, 700, 706])(
    'Seed %i: die Lage meldet es (`Aside.touches`), das Land liegt gerade hinter dem Gang',
    (seed) => {
      tryLive('pilze');
      expect(roomFrame(seed, 'pilze', PILZE_ROOM).gang.aside).toMatchObject({ side: 0, touches: true });
    },
  );
});
