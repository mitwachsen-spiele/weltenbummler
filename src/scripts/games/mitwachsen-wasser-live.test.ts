// Schalter der Wasserwelt (`WASSER_LIVE`, aus bis W12 von #235, src/data/games/mitwachsen-live.ts). Solange der
// Schalter aus ist, ändert sich an der Welt des Kindes nichts: Die ganze Welt des Kindes mit allen Paketen samt Wüste
// und ganz gebautem Gleis ist Feld für Feld dieselbe wie auf origin/main (Abdruck, dort gemessen), auch in den Seeds, in
// denen die Gegend `wasser` mit Schalter die Grotte verschiebt (Messung in W0, docs/games/wasserwelt.md). Ändert eine
// Lieferung von #235 ihn ohne Schalter, ist das ein Fehler, keine neue Zahl. Mit dem Schalter liegen Eis-, Wolken-,
// Lava-, Wald- und Wüstenwelt, wo sie ohne die Wasserwelt liegen (`Region.yields`), und nichts anderes liegt in ihrem
// Platz; die freie Fläche für unter Wasser liegt ganz in ihrem Land und bleibt Feld für Feld wie ohne Pakete, auch mit
// dem Paket der Wasserwelt (seit W1 mit Grundriss). Die Seeds ohne Platz (209, 745, 851) und die Grotte ohne Platz (660)
// aus W0 sind seit W1 gelöst (`Region.rescues`): Dort liegt die Wasserwelt neben ihrem Gang, fern der früheren Welten, und
// die Grotte rückt; sie bleibt zu Fuß erreichbar.
// Muster: mitwachsen-sand-live.test.ts (#217 Aufgabe 0), mit denselben Helfern (`roomFrame`, `roomFields`).
// Plan: docs/games/wasserwelt.md (W0, W1)
import { afterEach, describe, expect, it, vi } from 'vitest';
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

afterEach(() => tryLive('wasser', false));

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
 * Abdrücke der ganzen Welt des Kindes, gemessen auf origin/main (3006523, mit dem Garten oben #255 X1b; dieselben wie
 * auf e5e12cf) vor W0: 1, 2, 7 und 861 wie in den Tests der
 * Wüste; 48, 660 und 874: Dort rückt die Grotte mit der Wasserwelt (660 am weitesten); 209: Dort findet die Wasserwelt
 * keinen freien Platz (Messung in W0)
 */
const CHILD_PRINTS: readonly (readonly [number, string])[] = [
  [1, 'b5558289'],
  [2, '0c5099a5'],
  [7, '2c4f399f'],
  [861, '38ea1070'],
  [48, '8aa008b4'],
  [660, '67040e34'],
  [874, '7d9bc44c'],
  [209, 'be13151f'],
];
/**
 * Seeds für den Platz mit Schalter: 1 gerade hinter dem Gang, 2 daneben, 48 und 660 mit gerückter Grotte (Messung); 209,
 * 745 und 851 rückt die Rettung (`Region.rescues`) neben den Gang: Auch dort bleiben die früheren Welten, wo sie sind
 */
const MOVED_SEEDS = [1, 2, 48, 660, 209, 745, 851] as const;

describe('Schalter WASSER_LIVE (W0)', () => {
  it('ist aus, der Blick hinein schaltet ihn nur im Arbeitsspeicher an; die anderen Welten bleiben, wie sie sind', () => {
    expect(LIVE_IDS).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser']);
    expect(WASSER_LIVE).toBe(false);
    expect(liveOn('wasser')).toBe(false);
    tryLive('wasser');
    expect(liveOn('wasser')).toBe(true);
    expect([liveOn('wolken'), liveOn('lava'), liveOn('wald'), liveOn('sand')]).toEqual([
      WOLKEN_LIVE,
      LAVA_LIVE,
      WALD_LIVE,
      SAND_LIVE,
    ]);
    tryLive('wasser', false);
    expect(liveOn('wasser')).toBe(false);
  });

  it('die Gegend `wasser` steht hinter Pyramide und Garten vor der Grotte, hat ohne Schalter keinen Platz, mit dem Blick hinein `WASSER_ROOM`', () => {
    const ids = REGIONS.map((r) => r.id);
    expect(ids.slice(ids.indexOf('sand'))).toEqual([
      'sand',
      'pyramide',
      'garten',
      'eisgrotte',
      'glutkueche',
      'wolkenschloss',
      'wasser',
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
    expect(roomOf(wasser)).toBeUndefined();
    tryLive('wasser');
    expect(roomOf(wasser)).toEqual(WASSER_ROOM);
  });

  it('das Muscheltor hat seinen Schlüssel nur mit dem Schalter: die Otter nach der Wüste (W11); ohne geht es nie auf', () => {
    expect(GATES.find((g) => g.id === 'wasser')?.opens).toBe('never');
    expect(keyOf('wasser')).toBeUndefined();
    expect(gateOfKey('otter')).toBeUndefined();
    tryLive('wasser');
    expect(GATES.find((g) => g.id === 'wasser')?.opens).toEqual({ key: 'otter', after: 'sand' });
    expect(gateOfKey('otter')).toBe('wasser');
  });
});

describe('Auslöser der späten Welten mit der Wasserwelt (`OPENING`)', () => {
  it('kein früherer Bote fragt nach Arten der Wasserwelt; für die Otter (W11) zählt jede Welt außer ihr', () => {
    expect(OPENING.wolken).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser']);
    expect(OPENING.lava).toEqual(['lava', 'wald', 'sand', 'wasser']);
    expect(OPENING.wald).toEqual(['wald', 'sand', 'wasser']);
    expect(OPENING.sand).toEqual(['sand', 'wasser']);
    expect(OPENING.wasser).toEqual(['wasser']);
    expect(allMet({ openGates: OPEN, met: ALL_MET }, OPENING.wasser)).toBe(true);
  });
});

describe('ohne WASSER_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // die ganze Welt des Kindes samt Wald, Wüste und ganz gebautem Gleis, auf origin/main gemessen; die Abdrücke mit
  // weniger Paketen prüfen weiter die Tests der Wüste (mitwachsen-sand-live.test.ts), unverändert
  it.each(CHILD_PRINTS)('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(printOf(createWorld(seed, CHILD, BUILT))).toBe(print);
  });

  // das Paket der Wasserwelt ändert ohne Schalter nichts: Es baut nur, wenn die Gegend Platz hat (W1)
  it.each(CHILD_PRINTS.filter(([seed]) => [1, 660, 209].includes(seed)))(
    'Seed %i mit allen Paketen samt dem der Wasserwelt: derselbe Abdruck',
    (seed, print) => {
      expect(printOf(createWorld(seed, WITH_WASSER, BUILT))).toBe(print);
    },
  );

  it('der Blick hinein ändert die früheren Welten nicht, nur hinter dem Muscheltor liegt ihr Platz', () => {
    const bare = createWorld(1, CHILD, BUILT);
    tryLive('wasser');
    const on = createWorld(1, CHILD, BUILT);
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

describe('mit dem Blick hinein: Platz der Wasserwelt samt freier Fläche für unter Wasser', () => {
  it.each(MOVED_SEEDS)(
    'Seed %i: frühere Welten liegen wie ohne die Wasserwelt, nichts anderes liegt in ihrem Platz',
    (seed) => {
      const off = createWorld(seed, CHILD, BUILT);
      tryLive('wasser');
      const on = createWorld(seed, WITH_WASSER, BUILT);
      expect(on.worlds).toContain('wasser');
      for (const r of EARLIER) expect(on.homes[r].bed, `${seed} ${r}`).toEqual(off.homes[r].bed);
      expect(clashes(on)).toEqual([]);
    },
  );

  it.each(MOVED_SEEDS)(
    'Seed %i: die freie Fläche liegt ganz im Land der Wasserwelt, im Suchfeld, und kein Paket legt dort etwas hin',
    (seed) => {
      tryLive('wasser');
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
describe('mit dem Blick hinein: Fälle ohne Platz aus W0 (gelöst in W1)', () => {
  it.each([209, 745, 851])(
    'Seed %i: neben dem Gang, kein Feld einer früheren Welt im Land der Wasserwelt, die Grotte zu Fuß erreichbar',
    (seed) => {
      tryLive('wasser');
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
describe('mit dem Blick hinein: die Grotte bleibt erreichbar (gelöst in W1)', () => {
  it('Seed 660: vom Ende des Höhlengangs führt ein Weg zu Fuß zum Höhlenbett', () => {
    tryLive('wasser');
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
 * geladenen Modulen (`vi.resetModules`, ohne Gedächtnis) 660 allein, 660 nach 209 und 209 nach 660
 */
describe('mit dem Blick hinein: die Rettung hängt nicht an der Reihenfolge (#235 W1 Review)', () => {
  /** Abdrücke der Seeds `seeds` in dieser Reihenfolge, in frisch geladenen Modulen */
  async function printsInOrder(seeds: readonly number[]): Promise<Map<number, string>> {
    vi.resetModules();
    const live = await import('../../data/games/mitwachsen-live');
    const tw = await import('./test-worlds');
    const { createWorld: build } = await import('./mitwachsen-world');
    const packs = [...tw.PACKS, tw.BAHN_PACK, tw.WOLKEN_PACK, tw.LAVA_PACK, tw.WALD_PACK, tw.SAND_PACK, tw.WASSER_PACK];
    live.tryLive('wasser');
    try {
      return new Map(seeds.map((seed) => [seed, tw.printOf(build(seed, packs, tw.BUILT))]));
    } finally {
      live.tryLive('wasser', false);
    }
  }

  it('Seed 660 allein, nach 209 und vor 209: derselbe Abdruck, ebenso 209', async () => {
    const alone = await printsInOrder([660]);
    const after = await printsInOrder([209, 660]);
    const before = await printsInOrder([660, 209]);
    expect(after.get(660)).toBe(alone.get(660));
    expect(before.get(660)).toBe(alone.get(660));
    expect(before.get(209)).toBe(after.get(209));
  });
});
