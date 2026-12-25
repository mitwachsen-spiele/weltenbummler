// Schalter der Wasserwelt (`WASSER_LIVE`, aus bis W12 von #235, src/data/games/mitwachsen-live.ts). Solange der
// Schalter aus ist, ändert sich an der Welt des Kindes nichts: Die ganze Welt des Kindes mit allen Paketen samt Wüste
// und ganz gebautem Gleis ist Feld für Feld dieselbe wie auf origin/main (Abdruck, dort gemessen), auch in den Seeds, in
// denen die Gegend `wasser` mit Schalter die Grotte verschiebt (Messung in W0, docs/games/wasserwelt.md). Ändert eine
// Lieferung von #235 ihn ohne Schalter, ist das ein Fehler, keine neue Zahl. Mit dem Schalter liegen Eis-, Wolken-,
// Lava-, Wald- und Wüstenwelt, wo sie ohne die Wasserwelt liegen (`Region.yields`), und nichts anderes liegt in ihrem
// Platz; die freie Fläche für unter Wasser liegt ganz in ihrem Land und bleibt Feld für Feld wie ohne Pakete.
// Muster: mitwachsen-sand-live.test.ts (#217 Aufgabe 0), mit denselben Helfern (`roomFrame`, `roomFields`).
// Plan: docs/games/wasserwelt.md (W0)
import { afterEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, animalId, roomOf, type GateId, type Point, type Region } from '../../data/games/mitwachsen';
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
  WOLKEN_PACK,
  printOf,
  roomFields,
  roomFrame,
} from './test-worlds';
import { canStep, createWorld, type World } from './mitwachsen-world';

afterEach(() => tryLive('wasser', false));

/** Jede Art aller Gegenden getroffen (je das erste Tier) */
const ALL_MET = REGIONS.flatMap((r) => r.animals.map(({ species }) => animalId(r.id, species)));
/** Alle Tore offen, die heute aufgehen können: der Stand, in dem die Otter kommen können (W11) */
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'];
/** Die ganze Welt des Kindes: alle Pakete mit eigener Welt samt Wald und Wüste, die Bahn mit ganz gebautem Gleis */
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK] as const;
/** Die Welten vor der Wasserwelt (und die Lichtung): Sie liegen mit dem Schalter, wo sie ohne ihn liegen */
const EARLIER = ['lichtung', 'eis', 'wolken', 'lava', 'wald', 'sand'] as const;
/**
 * Abdrücke der ganzen Welt des Kindes, gemessen auf origin/main (e5e12cf) vor W0: 1, 2, 7 und 861 wie in den Tests der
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
/** Seeds für den Platz mit Schalter: 1 gerade hinter dem Gang, 2 daneben, 48 und 660 mit gerückter Grotte (Messung) */
const MOVED_SEEDS = [1, 2, 48, 660] as const;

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

  it('die Gegend `wasser` steht hinter der Pyramide vor der Grotte, hat ohne Schalter keinen Platz, mit dem Blick hinein `WASSER_ROOM`', () => {
    const ids = REGIONS.map((r) => r.id);
    expect(ids.slice(ids.indexOf('sand'))).toEqual(['sand', 'pyramide', 'wasser', 'hoehle']);
    const wasser = REGIONS.find((r) => r.id === 'wasser') as Region;
    expect(wasser).toMatchObject({
      name: 'Wasserwelt',
      behind: 'wasser',
      live: 'wasser',
      aside: 5,
      asideFrom: 4,
      yields: true,
      wayClear: true,
      animals: [], // die acht Arten kommen mit W5
    });
    expect(roomOf(wasser)).toBeUndefined();
    tryLive('wasser');
    expect(roomOf(wasser)).toEqual(WASSER_ROOM);
  });

  it('das Muscheltor geht nie auf, auch mit dem Blick hinein (Schlüssel erst mit W11)', () => {
    expect(GATES.find((g) => g.id === 'wasser')?.opens).toBe('never');
    tryLive('wasser');
    expect(GATES.find((g) => g.id === 'wasser')?.opens).toBe('never');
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
      const on = createWorld(seed, CHILD, BUILT);
      for (const r of EARLIER) expect(on.homes[r].bed, `${seed} ${r}`).toEqual(off.homes[r].bed);
      expect(clashes(on)).toEqual([]);
    },
  );

  it.each(MOVED_SEEDS)(
    'Seed %i: die freie Fläche liegt ganz im Land der Wasserwelt, im Suchfeld, und kein Paket legt dort etwas hin',
    (seed) => {
      tryLive('wasser');
      const on = createWorld(seed, CHILD, BUILT);
      const bare = createWorld(seed, []);
      const land = on.gates.get('wasser')!.land!;
      const inner = innerFields(seed);
      // Das Suchfeld von `clashes` trifft die freie Fläche (jedes zweite Feld, also mindestens eines ihrer Felder)
      const seen = new Set(wasserFields(on).map(([x, y]) => `${x},${y}`));
      expect(inner.some(([x, y]) => seen.has(`${x},${y}`))).toBe(true);
      for (const [x, y] of inner) {
        expect(land(x, y), `${seed}: ${x},${y} im Land`).toBe(true);
        expect(on.realm(x, y), `${seed}: ${x},${y}`).toBe('lichtung');
        // Feld für Feld wie ganz ohne Pakete: keine Welt, kein Gleis, kein Weg, keine Deko eines Pakets
        expect(on.cell(x, y), `${seed}: ${x},${y}`).toEqual(bare.cell(x, y));
      }
    },
  );
});

/**
 * Fälle ohne Platz (Messung in W0, docs/games/wasserwelt.md „Fälle ohne Platz“): Mit dem Schalter findet die
 * Wasserwelt in 209, 745 und 851 weder gerade hinter noch neben ihrem Gang (Suche bis `WAY_REACH`, `WAY_SIDE` in
 * mitwachsen-behind.ts) eine Lage fern der früheren Welten (`Aside.touches`); gerade dahinter führt ihr Steg durch die
 * Wüste (209) oder die Eis-Welt (745, 851). Eingeschaltet änderte das eine Welt, die das Kind kennt. Darum `it.fails`:
 * W1 (Grundriss) sucht dort eine Lage, wie Aufgabe 2 der Wüste es für 140, 320 und 628 tat, und macht daraus ein
 * gewöhnliches `it`. Vor dem Freischalten (W12) muss es grün sein
 */
describe('mit dem Blick hinein: Fälle ohne Platz (offen für W1)', () => {
  it.fails.each([209, 745, 851])('Seed %i: kein Feld einer früheren Welt liegt im Land der Wasserwelt', (seed) => {
    tryLive('wasser');
    const on = createWorld(seed, CHILD, BUILT);
    expect(clashes(on)).toEqual([]);
  });

  it.each([209, 745, 851])(
    'Seed %i: die Lage meldet es (`Aside.touches`), das Land liegt gerade hinter dem Gang',
    (seed) => {
      tryLive('wasser');
      expect(wasserFrame(seed).gang.aside).toMatchObject({ side: 0, touches: true });
    },
  );
});

/**
 * Grotte ohne Weg (Messung in W0): Mit der freien Fläche rückt die Grotte in Seed 660 um 734 Felder gerade hinter ihren
 * Gang und ist von dort nicht mehr zu Fuß zu erreichen (ohne die freie Fläche rückt sie dort 266 Felder, 194 Schritte
 * vom Gang). Eingeschaltet wäre das ein Fehler. Darum `it.fails`: Bleibt die freie Fläche (Entscheidung des Vaters nach
 * der Grotten-Liste), löst W1 es und macht daraus ein gewöhnliches `it`; vor dem Freischalten (W12) muss es grün sein
 */
describe('mit dem Blick hinein: die Grotte bleibt erreichbar (offen für W1)', () => {
  it.fails('Seed 660: vom Ende des Höhlengangs führt ein Weg zu Fuß zum Höhlenbett', () => {
    tryLive('wasser');
    const on = createWorld(660, CHILD, BUILT);
    const g = on.gates.get('hoehle')!;
    const end: Point = [g.mid[0] + g.out[0] * g.deep, g.mid[1] + g.out[1] * g.deep];
    const bed = on.homes.hoehle.bed;
    const seen = new Set<string>([`${bed[0]},${bed[1]}`]);
    const queue: Point[] = [bed];
    let reached = false;
    for (let i = 0; i < queue.length && !reached && seen.size < 60_000; i++) {
      const [x, y] = queue[i]!;
      reached = Math.abs(x - end[0]) + Math.abs(y - end[1]) <= 1;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const k = `${x + dx},${y + dy}`;
        // vom Bett herunter geht es immer (es steht auf dem Boden der Grotte), sonst nur erlaubte Schritte
        if (seen.has(k) || (i > 0 && !canStep(on, [...OPEN], x, y, x + dx, y + dy))) continue;
        seen.add(k);
        queue.push([x + dx, y + dy]);
      }
    }
    expect(reached).toBe(true);
  });
});
