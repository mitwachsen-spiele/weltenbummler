// Freischaltung der Wüstenwelt „Sandwelt“ (`SAND_LIVE` an seit Aufgabe 14 von #217, 25.12.2026,
// src/data/games/mitwachsen-live.ts). Damit ändert sich die Welt des Kindes bewusst: Hinter dem Sandtor liegen jetzt
// ihr Gang und ihr Platz (ohne Paket eine Klippe), die Grotte rückt in den 11 Seeds der Messung aus Aufgabe 0 (vom Vater
// am 20.12.2026 angenommen, in 367 und 640 am weitesten), Eis-, Wolken-, Lava- und Wald-Welt bleiben, wo sie sind
// (`Region.yields`), und nichts anderes liegt im Platz der Wüste; die freie Stelle für das Innere der Pyramide liegt ganz
// in ihrem Land und bleibt Feld für Feld wie ohne Pakete, auch mit dem Paket der Wüste. Bis Aufgabe 13 hielt dieser Test
// die Welt ohne den Schalter fest; diese Abdrücke (`CHILD_PRINTS`) prüft er weiter mit `withoutLive`: Zurückgehalten ist
// die Wüste wieder ganz weg. Die drei Seeds, die in Aufgabe 0 keinen Platz fanden (140, 320, 628), sind seit Aufgabe 2
// gelöst (`Region.wayClear`): Dort liegt die Wüste neben ihrem Gang mit schmalem Steg, kein Feld einer früheren Welt in
// ihrem Land. Entschieden vom Vater am 20.12.2026 (#217): Die Wüste wird nicht kleiner, die freie Stelle für das Innere
// bleibt (Platz 51 × 95). Ändert sich ein Abdruck, dann nur mit Absicht und Begründung.
// Plan: docs/games/wuestenwelt.md (Aufgaben 0, 2 und 14)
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
  withoutLive,
} from '../../data/games/mitwachsen-live';
import { SAND, SAND_ROOM } from '../../data/games/worlds/sand/mitwachsen-sand';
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
  roomFields,
  roomFrame,
  worldOf,
} from './test-worlds';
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
/** Die ganze Welt des Kindes samt dem Paket der Wüste (seit Aufgabe 2 mit Grundriss) */
const WITH_SAND = [...CHILD, SAND_PACK] as const;
/**
 * Abdrücke der ganzen Welt des Kindes ohne den Schalter (bis Aufgabe 13; seitdem mit `withoutLive`), gemessen auf origin/main (00d1647): 7 und 861 wie bis dahin in
 * mitwachsen-wald-live.test.ts; 28, 96, 367 und 640: Dort rückt die Grotte mit der Wüste (367 und 640 am weitesten, um
 * gut 600 Felder, vom Vater am 20.12.2026 angenommen); 320: Dort findet die Wüste keinen freien Platz (Messung in Aufgabe 0)
 */
const CHILD_PRINTS: readonly (readonly [number, string])[] = [
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 44cad025)
  [7, '1b9a01d1'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher f9ede629)
  [861, '1088eb58'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 4bbf82ff)
  [28, '10560013'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher a7fbc1ce)
  [96, '64aa949c'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 4340e743)
  [320, '61cf9d26'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 3ccce48d)
  [367, '4dbcf281'],
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 482ab831)
  [640, '0e34a432'],
];
/**
 * Abdrücke der ganzen Welt des Kindes mit dem Schalter (seit Aufgabe 14, 25.12.2026), ohne das Paket der Wüste: dieselben
 * Seeds wie `CHILD_PRINTS`; in 28, 96, 367 und 640 rückt die Grotte (vom Vater angenommen), in allen kommen Gang und Platz
 * der Wüste dazu
 */
const CHILD_LIVE: readonly (readonly [number, string])[] = [
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher febd4bc7)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 2062beea)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher e234719e)
  [7, '7303c499'],
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher ae8dc099)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher ad926912)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 1ff31777)
  [861, 'e4aa395b'],
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher d4141121)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 331a31da)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 4eb23a12)
  [28, 'c2d6f5d4'],
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 9fe5a4eb)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher e779aa39)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher a4ccfbf1)
  [96, 'a45fd819'],
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 1f79feeb)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher ede7747b)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher ab60f072)
  [320, '8930e02b'],
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 815e8d9e)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 0427b09b)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher f3f065fa)
  [367, '26be1144'],
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 76123f51)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 7c785ca9)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher ba79d192)
  [640, '45b9044e'],
];
/** Dieselbe Welt samt dem Paket der Wüste (ihre Welt mit Oase, Pyramide und Sandbergen): 7, 320 (schmaler Steg) und 367 */
const SAND_LIVE_PRINTS: readonly (readonly [number, string])[] = [
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 2c4f399f)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 5e8a9f2a)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 4647774e)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 36638d40)
  [7, 'd691084b'],
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 4fccbce4)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 2199e3b8)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 6b736cdc)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 27ab1a58)
  [320, '14213b91'],
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 279235b3)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher b0b08978)
  // #336 R2: Wüste mit Windrippeln, Tonpfanne, Kies, festen Gruppen und ihren Gästen (vorher 2479a087)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 0b20a1bb)
  [367, 'ba3de501'],
];
/**
 * Die Welt von vor der Freischaltung der Wüste: Wüste und die späteren Welten zurückgehalten, die Wasserwelt (#235 W12)
 * und der Pilzwald (#298 PZ15)
 */
const before = <T>(run: () => T): T =>
  withoutLive('pilze', () => withoutLive('wasser', () => withoutLive('sand', run)));
/** Seeds für den Platz mit Schalter: 1 gerade hinter dem Gang, 2 daneben, 28 und 367 mit gerückter Grotte */
const MOVED_SEEDS = [1, 2, 28, 367] as const;

describe('Schalter SAND_LIVE (Freischaltung, Aufgabe 14)', () => {
  it('ist an, wie die Schalter von Wolken-, Lava- und Wald-Welt; der Blick hinein ändert daran nichts', () => {
    expect(LIVE_IDS).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']); // seit #235 W0 dazu die Wasserwelt (aus)
    expect(SAND_LIVE).toBe(true);
    expect(liveOn('sand')).toBe(true);
    tryLive('sand', false);
    expect(liveOn('sand')).toBe(true);
    expect([liveOn('wolken'), liveOn('lava'), liveOn('wald')]).toEqual([WOLKEN_LIVE, LAVA_LIVE, WALD_LIVE]);
  });

  it('nur zum Vergleich in Tests (`withoutLive`): während `run` ist sie aus, danach wieder an', () => {
    const sand = REGIONS.find((r) => r.id === 'sand') as Region;
    const off = withoutLive('sand', () => ({
      sand: liveOn('sand'),
      wald: liveOn('wald'),
      room: roomOf(sand),
      opens: GATES.find((g) => g.id === 'sand')?.opens,
    }));
    expect(off).toEqual({ sand: false, wald: true, room: undefined, opens: 'never' });
    expect(liveOn('sand')).toBe(true);
  });

  it('die Gegend `sand` steht vor der Grotte und hat ihren Platz `SAND_ROOM`', () => {
    // seit #234 P3 steht hinter ihr die Pyramide von innen, eine Gegend in ihr ohne Tor und ohne Platz
    expect(REGIONS.map((r) => r.id)).toEqual([
      'lichtung',
      'eis',
      'wolken',
      'lava',
      'wald',
      'sand',
      'pyramide',
      'garten', // #255 X1b: der Garten oben, eine Gegend in der Grotte an der Stelle weit weg
      'eisgrotte', // #255 X3b: die Eisgrotte, eine Gegend in der Eis-Welt an der Stelle weit weg
      'glutkueche', // #255 X4b: die Glutküche, eine Gegend in der Lava-Welt an der Stelle weit weg
      'wolkenschloss', // #255 X5b: das Wolkenschloss, eine Gegend in der Wolkenwelt an der Stelle weit weg
      'biberbau', // #255 X6b: der Biberbau, eine Gegend in der Wald-Welt an der Stelle weit weg
      'lichternetz', // #255 X7b: das Lichternetz, eine Gegend im Pilzwald an der Stelle weit weg
      'riff', // #255 X2b: das Riff, eine Gegend in der Wasserwelt an der Stelle weit weg
      'wasser', // seit #235 W0
      'pilze', // seit #298 PZ0
      'hoehle',
    ]);
    const sand = REGIONS.find((r) => r.id === 'sand') as Region;
    expect(sand).toMatchObject({ behind: 'sand', live: 'sand', aside: 6, asideFrom: 4, yields: true, herd: 4 });
    // seit Aufgabe 4 mit ihren acht Arten
    expect(sand.animals.map((a) => a.species)).toEqual(Object.keys(SAND_SPECIES));
    expect(roomOf(sand)).toEqual(SAND_ROOM);
  });

  it('das Sandtor öffnen die Erdmännchen nach dem Wald (Aufgabe 10); bis Aufgabe 13 ging es nie auf', () => {
    expect(GATES.find((g) => g.id === 'sand')?.opens).toEqual({ key: 'erdmaennchen', after: 'wald' });
    expect(withoutLive('sand', () => GATES.find((g) => g.id === 'sand')?.opens)).toBe('never');
  });
});

describe('Auslöser der späten Welten mit der Wüste (`OPENING`)', () => {
  it('für die Erdmännchen zählt jede Art außer denen der Wüste, die Wald-Arten eingeschlossen', () => {
    expect(OPENING.sand).toEqual(['sand', 'wasser', 'pilze']); // die Wasserwelt (#235) zählt nie mit
    expect(allMet({ openGates: OPEN, met: ALL_MET }, OPENING.sand)).toBe(true);
    const first = WALD_MET[0]!;
    expect(unmet({ openGates: OPEN, met: ALL_MET.filter((id) => id !== first) }, OPENING.sand)).toBe(
      first.split(':')[1],
    );
  });

  it('Glitzi, Pünktchen und der alte Specht fragen nie nach Arten der Wüste: dieselbe Bedingung wie vor #217', () => {
    expect(OPENING.wolken).toEqual(['wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(OPENING.lava).toEqual(['lava', 'wald', 'sand', 'wasser', 'pilze']);
    expect(OPENING.wald).toEqual(['wald', 'sand', 'wasser', 'pilze']);
    const noWald = ALL_MET.filter((id) => !WALD_MET.includes(id));
    expect(allMet({ openGates: ['eis', 'hoehle', 'wolken', 'lava'], met: noWald }, OPENING.wald)).toBe(true);
  });
});

describe('mit SAND_LIVE (Freischaltung, Aufgabe 14): die Welt des Kindes, bewusst neu gesetzt (Abdruck)', () => {
  // dieselben Abdrücke wie in mitwachsen-wald-live.test.ts: Hinter dem Sandtor liegen jetzt ihr Gang und ihr Platz
  // (ohne Paket eine Klippe); bis Aufgabe 13 standen hier die Abdrücke ohne Schalter (unten, mit `withoutLive`)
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
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 2d5bb6e3)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu, die Grotte rückt (vorher 1e92a242)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 7619a48d)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 247d4aa7)
    [48, 'f4a3f285'],
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher a82d5615)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher fd578614)
    // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher b0becff5)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 3ccd0cf5)
    [123, 'dbb43e1e'],
  ])('Seed %i mit Eis-Welt und Grotte', (seed, print) => {
    expect(printOf(worldOf(seed, PACKS))).toBe(print);
  });

  // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher bc5496b9)
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 69cfb8cb)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher dba50ee7)
  it.each([[7, '58c552e3']])('Seed %i ohne Pakete', (seed, print) => {
    expect(printOf(bareOf(seed))).toBe(print);
  });

  // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher 61bfe28d)
  // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher d22f3a3e)
  // #327: Türen der Geheimorte von Anfang an sichtbar, verschlossen (Vater, 28.12.2026; vorher 92514a11)
  // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher 444578d4)
  it.each([[1, 'fbdf46c9']])('Seed %i mit Eis-Welt, Grotte und Lava-Welt', (seed, print) => {
    expect(printOf(worldOf(seed, [...PACKS, LAVA_PACK]))).toBe(print);
  });

  // die ganze Welt des Kindes samt Wald und ganz gebautem Gleis, ohne das Paket der Wüste (hinter dem Sandtor dann die
  // Klippe) und mit ihm (ihre Welt); vorher die Abdrücke in `CHILD_PRINTS`
  it.each(CHILD_LIVE)('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(printOf(createWorld(seed, CHILD, BUILT))).toBe(print);
  });

  it.each(SAND_LIVE_PRINTS)('Seed %i mit allen Paketen samt dem der Wüste', (seed, print) => {
    expect(printOf(createWorld(seed, WITH_SAND, BUILT))).toBe(print);
  });
});

describe('ohne SAND_LIVE (nur zum Vergleich, `withoutLive`): die Welt von vor der Freischaltung, Feld für Feld', () => {
  // die Abdrücke bis Aufgabe 13, auf origin/main gemessen (00d1647); zurückgehalten ist die Wüste wieder ganz weg. Seit
  // #235 W12 ist auch die Wasserwelt an; sie kam erst nach der Wüste und ist hier mit zurückgehalten (`before`)
  it.each(CHILD_PRINTS)('Seed %i mit allen Paketen und ganz gebautem Gleis', (seed, print) => {
    expect(before(() => printOf(createWorld(seed, CHILD, BUILT)))).toBe(print);
  });

  // das Paket der Wüste ändert ohne Schalter nichts: Es baut nur, wenn die Gegend Platz hat (Aufgabe 2)
  it.each(CHILD_PRINTS.filter(([seed]) => [7, 320, 367].includes(seed)))(
    'Seed %i mit allen Paketen samt dem der Wüste: derselbe Abdruck',
    (seed, print) => {
      expect(before(() => printOf(createWorld(seed, WITH_SAND, BUILT)))).toBe(print);
    },
  );

  it('die Freischaltung ändert Lichtung, Eis-, Wolken-, Lava- und Wald-Welt nicht, nur hinter dem Sandtor liegt ihr Platz', () => {
    const bare = withoutLive('sand', () => createWorld(1, CHILD, BUILT));
    const on = createWorld(1, CHILD, BUILT);
    for (const r of ['lichtung', 'eis', 'wolken', 'lava', 'wald', 'hoehle'] as const)
      expect(on.homes[r].bed, r).toEqual(bare.homes[r].bed);
    expect(on.gates.get('sand')?.land).toBeDefined();
    expect(bare.gates.get('sand')?.land).toBeUndefined();
  });
});

/** Lage des Raums der Wüste im Raster ihres Gangs (`roomFrame` in test-worlds.ts) */
const sandFrame = (seed: number) => roomFrame(seed, 'sand', SAND_ROOM);
/** Felder im Land der Wüste (`roomFields` in test-worlds.ts, jedes zweite, im ganzen Raum samt Steg) */
const sandFields = (w: World) => roomFields(w, 'sand', SAND_ROOM);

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

describe('mit dem Schalter: Platz der Wüste samt freier Stelle für das Innere', () => {
  // 1 und 2: die Wüste gerade hinter dem Gang bzw. daneben; die anderen: dort rückt die Grotte (Messung)
  it.each(MOVED_SEEDS)(
    'Seed %i: frühere Welten liegen wie ohne die Wüste, nichts anderes liegt in ihrem Platz',
    (seed) => {
      const off = withoutLive('sand', () => createWorld(seed, CHILD, BUILT));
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
describe('mit dem Schalter: Fälle ohne Platz aus Aufgabe 0 (gelöst in Aufgabe 2)', () => {
  it.each([140, 320, 628])(
    'Seed %i: kein Feld einer früheren Welt liegt im Land der Wüste oder ändert sich; die Wüste liegt neben dem Gang',
    (seed) => {
      const off = withoutLive('sand', () => createWorld(seed, CHILD, BUILT));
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
