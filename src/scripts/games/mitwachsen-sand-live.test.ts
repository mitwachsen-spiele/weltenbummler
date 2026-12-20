// Schalter der Wüstenwelt „Sandwelt“ (`SAND_LIVE`, aus bis Aufgabe 14 von #217, src/data/games/mitwachsen-live.ts).
// Solange der Schalter aus ist, ändert sich an der Welt des Kindes nichts: Der Abdruck je Seed ist derselbe wie in
// mitwachsen-wald-live.test.ts (auf origin/main gemessen), dazu die ganze Welt des Kindes mit allen Paketen samt Wald
// und ganz gebautem Gleis in den Seeds, in denen die Gegend `sand` mit Schalter die Grotte verschiebt (Messung in
// Aufgabe 0, docs/games/wuestenwelt.md). Ändert eine Aufgabe von #217 ihn ohne Schalter, ist das ein Fehler, keine neue
// Zahl. Mit dem Schalter liegen Eis-, Wolken-, Lava- und Wald-Welt, wo sie ohne die Wüste liegen (`Region.yields`), und
// nichts anderes liegt im Platz der Wüste (auch nicht in der freien Stelle für das Innere der Pyramide).
// Plan: docs/games/wuestenwelt.md (Aufgabe 0)
import { afterEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, animalId, roomOf, type GateId, type Region } from '../../data/games/mitwachsen';
import {
  LAVA_LIVE,
  LIVE_IDS,
  SAND_LIVE,
  WALD_LIVE,
  WOLKEN_LIVE,
  liveOn,
  tryLive,
} from '../../data/games/mitwachsen-live';
import { SAND_ROOM } from '../../data/games/worlds/sand/mitwachsen-sand';
import { OPENING, allMet, unmet } from './mitwachsen-guide';
import { BAHN_PACK, BUILT, LAVA_PACK, PACKS, WALD_PACK, WOLKEN_PACK, bareOf, printOf, worldOf } from './test-worlds';
import { createWorld, type World } from './mitwachsen-world';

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
/**
 * Abdrücke der ganzen Welt des Kindes ohne den Schalter, gemessen auf origin/main (00d1647): 7 und 861 wie in
 * mitwachsen-wald-live.test.ts; 28, 96, 367 und 640: Dort rückt die Grotte mit der Wüste (367 und 640 am weitesten, um
 * gut 600 Felder); 320: Dort findet die Wüste keinen freien Platz (Messung in Aufgabe 0)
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
    expect(REGIONS.map((r) => r.id)).toEqual(['lichtung', 'eis', 'wolken', 'lava', 'wald', 'sand', 'hoehle']);
    const sand = REGIONS.find((r) => r.id === 'sand') as Region;
    expect(sand).toMatchObject({ behind: 'sand', live: 'sand', aside: 6, asideFrom: 4, yields: true, animals: [] });
    expect(roomOf(sand)).toBeUndefined();
    tryLive('sand');
    expect(roomOf(sand)).toEqual(SAND_ROOM);
  });

  it('das Sandtor geht nie auf, auch mit dem Blick hinein (Schlüssel erst mit Aufgabe 10)', () => {
    tryLive('sand');
    expect(GATES.find((g) => g.id === 'sand')?.opens).toBe('never');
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

/** Felder anderer Welten im Platz der Wüste (Land hinter dem Sandtor, jedes zweite Feld), als Meldung */
function clashes(w: World): string[] {
  const g = w.gates.get('sand')!;
  const land = g.land!;
  const [cx, cy] = [g.mid[0] + g.out[0] * 120, g.mid[1] + g.out[1] * 120];
  const bad: string[] = [];
  for (let x = cx - 200; x <= cx + 200; x += 2)
    for (let y = cy - 200; y <= cy + 200; y += 2)
      if (land(x, y) && w.realm(x, y) !== 'lichtung') bad.push(`${w.seed}: ${x},${y} ${w.realm(x, y)}`);
  return bad;
}

describe('mit dem Blick hinein: Platz der Wüste samt freier Stelle für das Innere', () => {
  // 1 und 2: die Wüste gerade hinter dem Gang bzw. daneben; die anderen: dort rückt die Grotte (Messung)
  it.each(MOVED_SEEDS)(
    'Seed %i: frühere Welten liegen wie ohne die Wüste, nichts anderes liegt in ihrem Platz',
    (seed) => {
      const off = createWorld(seed, CHILD, BUILT);
      tryLive('sand');
      const on = createWorld(seed, CHILD, BUILT);
      for (const r of ['lichtung', 'eis', 'wolken', 'lava', 'wald'] as const)
        expect(on.homes[r].bed, `${seed} ${r}`).toEqual(off.homes[r].bed);
      expect(clashes(on)).toEqual([]);
    },
  );
});
