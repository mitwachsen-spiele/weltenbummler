// Schalter der Wüstenwelt „Sandwelt“ (`SAND_LIVE`, aus bis Aufgabe 14 von #217, src/data/games/mitwachsen-live.ts).
// Solange der Schalter aus ist, ändert sich an der Welt des Kindes nichts: Der Abdruck je Seed ist derselbe wie in
// mitwachsen-wald-live.test.ts (auf origin/main gemessen), dazu die ganze Welt des Kindes mit allen Paketen samt Wald
// und ganz gebautem Gleis in den Seeds, in denen die Gegend `sand` mit Schalter die Grotte verschiebt (Messung in
// Aufgabe 0, docs/games/wuestenwelt.md). Ändert eine Aufgabe von #217 ihn ohne Schalter, ist das ein Fehler, keine neue
// Zahl. Mit dem Schalter liegen Eis-, Wolken-, Lava- und Wald-Welt, wo sie ohne die Wüste liegen (`Region.yields`), und
// nichts anderes liegt im Platz der Wüste; die freie Stelle für das Innere der Pyramide liegt ganz in ihrem Land und
// bleibt Feld für Feld wie ohne Pakete, auch mit dem Paket der Wüste (seit Aufgabe 2 mit Grundriss). Die drei Seeds,
// die in Aufgabe 0 keinen Platz fanden (140, 320, 628), sind seit Aufgabe 2 gelöst (`Region.wayClear`): Dort liegt die
// Wüste neben ihrem Gang mit schmalem Steg, kein Feld einer früheren Welt in ihrem Land. Entschieden vom Vater am
// 20.12.2026 (#217): Die Wüste wird nicht kleiner, die freie Stelle für das Innere bleibt (Platz 51 × 95), und die
// Grotte darf in 367 und 640 so weit rücken.
// Plan: docs/games/wuestenwelt.md (Aufgaben 0 und 2)
import { afterEach, describe, expect, it } from 'vitest';
import { SAND_SPECIES } from '../../data/games/mitwachsen-sand';
import { GATES, REGIONS, animalId, roomOf, type GateId, type Point, type Region } from '../../data/games/mitwachsen';
import {
  LAVA_LIVE,
  LIVE_IDS,
  SAND_LIVE,
  WALD_LIVE,
  WOLKEN_LIVE,
  liveOn,
  tryLive,
} from '../../data/games/mitwachsen-live';
import { SAND, SAND_ROOM, type Spot } from '../../data/games/worlds/sand/mitwachsen-sand';
import { OPENING, allMet, unmet } from './mitwachsen-guide';
import {
  BAHN_PACK,
  BUILT,
  LAVA_PACK,
  PACKS,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  bareOf,
  printOf,
  worldOf,
} from './test-worlds';
import { createWorld, kesselPlace, type World } from './mitwachsen-world';
import { straightCentre } from './mitwachsen-behind';
import type { Beyond, Gang, WorldPack } from './mitwachsen-pack-types';

afterEach(() => tryLive('sand', false));

/** Jede Art aller Gegenden getroffen (je das erste Tier) */
const ALL_MET = REGIONS.flatMap((r) => r.animals.map(({ species }) => animalId(r.id, species)));
const WALD_MET = REGIONS.filter((r) => r.id === 'wald').flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
/** Alle Tore offen, die heute aufgehen können: der Stand, in dem die Erdmännchen kommen können (Aufgabe 10) */
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald'];
/** Die ganze Welt des Kindes: alle Pakete mit eigener Welt samt Wald, die Bahn mit ganz gebautem Gleis */
const CHILD = [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK] as const;
/** Die ganze Welt des Kindes samt dem Paket der Wüste (seit Aufgabe 2 mit Grundriss) */
const WITH_SAND = [...CHILD, SAND_PACK] as const;
/**
 * Abdrücke der ganzen Welt des Kindes ohne den Schalter, gemessen auf origin/main (00d1647): 7 und 861 wie in
 * mitwachsen-wald-live.test.ts; 28, 96, 367 und 640: Dort rückt die Grotte mit der Wüste (367 und 640 am weitesten, um
 * gut 600 Felder, vom Vater am 20.12.2026 angenommen); 320: Dort findet die Wüste keinen freien Platz (Messung in Aufgabe 0)
 */
const CHILD_PRINTS: readonly (readonly [number, string])[] = [
  [7, '44cad025'],
  [861, 'f9ede629'],
  [28, '4bbf82ff'],
  [96, 'a7fbc1ce'],
  [320, '4340e743'],
  [367, '3ccce48d'],
  [640, '482ab831'],
];
/** Seeds für den Platz mit Schalter: 1 gerade hinter dem Gang, 2 daneben, 28 und 367 mit gerückter Grotte */
const MOVED_SEEDS = [1, 2, 28, 367] as const;

describe('Schalter SAND_LIVE (Aufgabe 0)', () => {
  it('ist aus, der Blick hinein schaltet ihn nur im Arbeitsspeicher an; die anderen Welten bleiben, wie sie sind', () => {
    expect(LIVE_IDS).toEqual(['wolken', 'lava', 'wald', 'sand']);
    expect(SAND_LIVE).toBe(false);
    expect(liveOn('sand')).toBe(false);
    tryLive('sand');
    expect(liveOn('sand')).toBe(true);
    expect([liveOn('wolken'), liveOn('lava'), liveOn('wald')]).toEqual([WOLKEN_LIVE, LAVA_LIVE, WALD_LIVE]);
    tryLive('sand', false);
    expect(liveOn('sand')).toBe(false);
  });

  it('die Gegend `sand` steht vor der Grotte, hat ohne Schalter keinen Platz, mit dem Blick hinein `SAND_ROOM`', () => {
    // seit #234 P3 steht hinter ihr die Pyramide von innen, eine Gegend in ihr ohne Tor und ohne Platz
    expect(REGIONS.map((r) => r.id)).toEqual([
      'lichtung',
      'eis',
      'wolken',
      'lava',
      'wald',
      'sand',
      'pyramide',
      'hoehle',
    ]);
    const sand = REGIONS.find((r) => r.id === 'sand') as Region;
    expect(sand).toMatchObject({ behind: 'sand', live: 'sand', aside: 6, asideFrom: 4, yields: true, herd: 4 });
    // seit Aufgabe 4 mit ihren acht Arten; ohne Schalter hat sie keinen Platz, also wohnt dort keins (Abdrücke unten)
    expect(sand.animals.map((a) => a.species)).toEqual(Object.keys(SAND_SPECIES));
    expect(roomOf(sand)).toBeUndefined();
    tryLive('sand');
    expect(roomOf(sand)).toEqual(SAND_ROOM);
  });

  it('das Sandtor geht ohne Schalter nie auf; mit dem Blick hinein öffnen es die Erdmännchen nach dem Wald (Aufgabe 10)', () => {
    expect(GATES.find((g) => g.id === 'sand')?.opens).toBe('never');
    tryLive('sand');
    expect(GATES.find((g) => g.id === 'sand')?.opens).toEqual({ key: 'erdmaennchen', after: 'wald' });
  });
});

describe('Auslöser der späten Welten mit der Wüste (`OPENING`)', () => {
  it('für die Erdmännchen zählt jede Art außer denen der Wüste, die Wald-Arten eingeschlossen', () => {
    expect(OPENING.sand).toEqual(['sand']);
    expect(allMet({ openGates: OPEN, met: ALL_MET }, OPENING.sand)).toBe(true);
    const first = WALD_MET[0]!;
    expect(unmet({ openGates: OPEN, met: ALL_MET.filter((id) => id !== first) }, OPENING.sand)).toBe(
      first.split(':')[1],
    );
  });

  it('Glitzi, Pünktchen und der alte Specht fragen nie nach Arten der Wüste: dieselbe Bedingung wie vor #217', () => {
    expect(OPENING.wolken).toEqual(['wolken', 'lava', 'wald', 'sand']);
    expect(OPENING.lava).toEqual(['lava', 'wald', 'sand']);
    expect(OPENING.wald).toEqual(['wald', 'sand']);
    const noWald = ALL_MET.filter((id) => !WALD_MET.includes(id));
    expect(allMet({ openGates: ['eis', 'hoehle', 'wolken', 'lava'], met: noWald }, OPENING.wald)).toBe(true);
  });
});

describe('ohne SAND_LIVE: die Welt des Kindes bleibt, wie sie ist (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-wald-live.test.ts
  it.each([
    [1, 'aba80184'],
    [42, '69d38e0c'],
    [48, '2d5bb6e3'],
    [123, 'a82d5615'],
  ])('Seed %i mit Eis-Welt und Grotte', (seed, print) => {
    expect(printOf(worldOf(seed, PACKS))).toBe(print);
  });

  it.each([[7, 'bc5496b9']])('Seed %i ohne Pakete', (seed, print) => {
    expect(printOf(bareOf(seed))).toBe(print);
  });

  it.each([[1, '61bfe28d']])('Seed %i mit Eis-Welt, Grotte und Lava-Welt', (seed, print) => {
    expect(printOf(worldOf(seed, [...PACKS, LAVA_PACK]))).toBe(print);
  });

  // die ganze Welt des Kindes samt Wald und ganz gebautem Gleis: 7 und 861 wie in mitwachsen-wald-live.test.ts, dazu
  // die Seeds, in denen die Wüste mit Schalter die Grotte verschiebt (Messung in Aufgabe 0; auf origin/main gemessen)
  it.each(CHILD_PRINTS)('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(printOf(createWorld(seed, CHILD, BUILT))).toBe(print);
  });

  // das Paket der Wüste ändert ohne Schalter nichts: Es baut nur, wenn die Gegend Platz hat (Aufgabe 2)
  it.each(CHILD_PRINTS.filter(([seed]) => [7, 320, 367].includes(seed)))(
    'Seed %i mit allen Paketen samt dem der Wüste: derselbe Abdruck',
    (seed, print) => {
      expect(printOf(createWorld(seed, WITH_SAND, BUILT))).toBe(print);
    },
  );

  it('der Blick hinein ändert Lichtung, Eis-, Wolken-, Lava- und Wald-Welt nicht, nur hinter dem Sandtor liegt ihr Platz', () => {
    const bare = createWorld(1, CHILD, BUILT);
    tryLive('sand');
    const on = createWorld(1, CHILD, BUILT);
    for (const r of ['lichtung', 'eis', 'wolken', 'lava', 'wald', 'hoehle'] as const)
      expect(on.homes[r].bed, r).toEqual(bare.homes[r].bed);
    expect(on.gates.get('sand')?.land).toBeDefined();
    expect(bare.gates.get('sand')?.land).toBeUndefined();
  });
});

/**
 * Lage des Raums der Wüste im Raster ihres Gangs (`kesselPlace` mit einem Paket, das nur fragt): der Gang samt Lage neben
 * ihm (`Gang.aside`, bei einer Welt, die ausweicht, immer gesetzt) und die Mitte des Raums (u = `side`, t = `centre`).
 * Eine Lage [quer, nach Norden] des Raums liegt bei u = `side` + quer, t = `centre` + nach Norden
 */
function sandFrame(seed: number) {
  let got: { gang: Gang; beyond: Beyond } | undefined;
  const probe: WorldPack = {
    id: 'sand',
    gate: 'sand',
    place: (_s, gang, beyond) => ((got = { gang, beyond }), { bed: gang.at(0, gang.end), cells: [] }),
  };
  kesselPlace(seed, probe);
  const { gang, beyond } = got!;
  const centre = gang.aside?.centre ?? straightCentre(gang, beyond, SAND_ROOM);
  const side = gang.aside?.side ?? 0;
  const at = ([q, n]: Spot): Point => gang.at(side + q, centre + n);
  return { gang, centre, side, at };
}

/**
 * Felder im Land der Wüste (`GatePlace.land`, jedes zweite), gesucht im ganzen Raum samt Steg: im Raster ihres Gangs
 * vom Ende des Gangs bis zum Nordrand des Raums samt Abstand, quer über den Gang und den Raum samt Abstand. So liegt
 * die freie Stelle für das Innere sicher im Suchfeld, auch wenn die Wüste neben dem Gang weit draußen liegt
 */
function sandFields(w: World): Point[] {
  const land = w.gates.get('sand')!.land!;
  const { gang, centre, side } = sandFrame(w.seed);
  const { rx, ry, gap } = SAND_ROOM;
  const [u0, u1] = [
    Math.min(-gang.half - gang.wall, side - rx) - gap,
    Math.max(gang.half + gang.wall, side + rx) + gap,
  ];
  const out: Point[] = [];
  for (let t = gang.end + 1; t <= centre + ry + gap; t += 2)
    for (let u = u0; u <= u1; u += 2) {
      const [x, y] = gang.at(u, t);
      if (land(x, y)) out.push([x, y]);
    }
  return out;
}

/** Felder anderer Welten im Land der Wüste, als Meldung */
const clashes = (w: World) =>
  sandFields(w)
    .filter(([x, y]) => w.realm(x, y) !== 'lichtung' && w.realm(x, y) !== 'sand')
    .map(([x, y]) => `${w.seed}: ${x},${y} ${w.realm(x, y)}`);

/** Die freie Stelle für das Innere der Pyramide (`SAND.inner`) als Felder der Welt */
function innerFields(seed: number): Point[] {
  const { at } = sandFrame(seed);
  const out: Point[] = [];
  const { x0, y0, x1, y1 } = SAND.inner;
  for (let q = x0; q <= x1; q++) for (let n = y0; n <= y1; n++) out.push(at([q, n]));
  return out;
}

describe('mit dem Blick hinein: Platz der Wüste samt freier Stelle für das Innere', () => {
  // 1 und 2: die Wüste gerade hinter dem Gang bzw. daneben; die anderen: dort rückt die Grotte (Messung)
  it.each(MOVED_SEEDS)(
    'Seed %i: frühere Welten liegen wie ohne die Wüste, nichts anderes liegt in ihrem Platz',
    (seed) => {
      const off = createWorld(seed, CHILD, BUILT);
      tryLive('sand');
      const on = createWorld(seed, WITH_SAND, BUILT);
      expect(on.worlds).toContain('sand');
      for (const r of ['lichtung', 'eis', 'wolken', 'lava', 'wald'] as const)
        expect(on.homes[r].bed, `${seed} ${r}`).toEqual(off.homes[r].bed);
      expect(clashes(on)).toEqual([]);
    },
  );

  it.each(MOVED_SEEDS)(
    'Seed %i: die freie Stelle für das Innere liegt ganz im Land der Wüste, im Suchfeld, und kein Paket legt dort etwas hin',
    (seed) => {
      tryLive('sand');
      const on = createWorld(seed, WITH_SAND, BUILT);
      const bare = createWorld(seed, []);
      const land = on.gates.get('sand')!.land!;
      const inner = innerFields(seed);
      // Das Suchfeld von `clashes` trifft die freie Stelle (jedes zweite Feld, also mindestens eines ihrer Felder)
      const seen = new Set(sandFields(on).map(([x, y]) => `${x},${y}`));
      expect(inner.some(([x, y]) => seen.has(`${x},${y}`))).toBe(true);
      for (const [x, y] of inner) {
        expect(land(x, y), `${seed}: ${x},${y} im Land`).toBe(true);
        expect(on.realm(x, y), `${seed}: ${x},${y}`).toBe('lichtung');
        // Feld für Feld wie ganz ohne Pakete: keine Welt, kein Gleis, kein Weg, keine Deko eines Pakets, auch nicht der Wüste
        expect(on.cell(x, y), `${seed}: ${x},${y}`).toEqual(bare.cell(x, y));
      }
    },
  );
});

/**
 * Fälle ohne Platz aus Aufgabe 0 (docs/games/wuestenwelt.md „Fälle ohne Platz“): Dort fand die Wüste weder gerade hinter
 * noch neben ihrem Gang einen freien Platz; ihr gerader Weg (die Verlängerung des Gangs) führte in 140 und 320 durch das
 * Land der Eis-Welt, in 628 berührte ihr Abstand Eis-Welt und Tannendickicht. Seit Aufgabe 2 (`Region.wayClear`,
 * `asideOf`): Ist schon der gerade Weg belegt, sucht sie neben dem Gang weiter, und ihr Steg darf schmal sein (nur Boden
 * und Wulst fern der anderen Welten, `Aside.narrow`). Bis Aufgabe 2 stand hier `it.fails`
 */
describe('mit dem Blick hinein: Fälle ohne Platz aus Aufgabe 0 (gelöst in Aufgabe 2)', () => {
  it.each([140, 320, 628])(
    'Seed %i: kein Feld einer früheren Welt liegt im Land der Wüste oder ändert sich; die Wüste liegt neben dem Gang',
    (seed) => {
      const off = createWorld(seed, CHILD, BUILT);
      tryLive('sand');
      const on = createWorld(seed, WITH_SAND, BUILT);
      expect(on.worlds).toContain('sand');
      expect(sandFrame(seed).gang.aside).toMatchObject({ clear: true, narrow: true });
      const earlier = new Set<string>(['eis', 'wolken', 'lava', 'wald']);
      const bad: string[] = [];
      for (const [x, y] of sandFields(on)) {
        const was = off.realm(x, y);
        if (earlier.has(was)) bad.push(`${seed}: ${x},${y} ${was} im Land der Wüste`);
        else if (earlier.has(on.realm(x, y))) bad.push(`${seed}: ${x},${y} wird ${on.realm(x, y)}`);
      }
      expect(bad).toEqual([]);
    },
  );
});
