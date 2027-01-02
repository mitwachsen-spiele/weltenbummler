// Tür-Kette, eine Tür je Nacht (#255 K2, entschieden am 24.12.2026, Frage 20): Reihenfolge Pyramide, Garten oben, Riff,
// Eisgrotte, Glutküche, Wolkenschloss, Biberbau; die nächste Tür wacht erst in der Nacht nach dem ersten Betreten des
// vorigen Orts, nie mehr als eine je Nacht; wer nicht gebaut ist, dessen Schalter aus ist oder dessen Welt draußen nicht
// fertig ist, wird übersprungen und kommt später dazu; alte Spielstände; am Morgen bringt Glitzi Jonas mit warmem
// Abblenden vor die neue Tür, aus jedem Bett, auch aus einer anderen Welt und aus der Bettkammer der Pyramide.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Tür-Kette (#255 K2)“)
import { afterEach, describe, expect, it } from 'vitest';
import type { GateId, RegionId } from '../../data/games/mitwachsen';
import {
  INSIDE_IDS,
  tryInside,
  tryLive,
  withoutInside,
  withoutLive,
  type InsideId,
} from '../../data/games/mitwachsen-live';
import { STAGE_PLACES, type Age } from '../../data/games/mitwachsen-stage';
import { hash } from '../../lib/games/rng';
import { INSIDE_FADE } from './mitwachsen-inside-rules';
import { insideSound } from './mitwachsen-raus-ui';
import { rideOf, withRide } from './mitwachsen-ride-save';
import {
  DOORS_KEY,
  MORNING_FADE,
  awakeDoors,
  chainNext,
  doorAwake,
  enteredPlaces,
  markEntered,
  morningDoor,
  morningSpot,
  placeOfRegion,
  sleepBelow,
  wakeDoors,
} from './mitwachsen-stage-door';
import { initialState, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';
import { FOLLOW } from './worlds/wolken/mitwachsen-drache';
import { bettOf } from './worlds/wolken/mitwachsen-wolken-save';
import {
  EIS_PACK,
  FAHRT_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  PYRAMIDE_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  worldOf,
} from './test-worlds';

type Packs = Readonly<Record<string, unknown>>;

/** Alle Tore, auch das der Wasserwelt (für das Riff) und seit #255 X7b das des Pilzwalds (für das Lichternetz) */
const ALL: readonly GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'pilze'];
/** Alle sechs Feuerschalen der Wüste brennen (#217 Aufgabe 11): erst dann ist die Pyramide dran */
/**
 * Draußen geschafft: alle sechs Feuerschalen der Wüste (die Pyramide) und seit #255 X6e der Damm am Biberteich (alle vier
 * Lücken zu, der Biberbau)
 */
const FIRES = { sand: { fackeln: [0, 1, 2, 3, 4, 5] }, wald: { damm: [0, 1, 2, 3] } };
/** Die Reihe der Kette, wie entschieden */
const CHAIN: readonly InsideId[] = [
  'pyramide',
  'garten',
  'riff',
  'eisgrotte',
  'glutkueche',
  'wolkenschloss',
  'biberbau',
  'lichternetz', // seit #255 X7b der achte und letzte Ort
];

/** Diese Orte an (nur im Arbeitsspeicher), die Wüste und die Wasserwelt dazu (das Riff hängt seit #235 W0 an ihr) */
function on(...ids: InsideId[]) {
  tryLive('sand');
  tryLive('wasser');
  for (const id of ids) tryInside(id);
}
afterEach(() => {
  tryLive('sand', false);
  tryLive('wasser', false);
  for (const id of INSIDE_IDS) tryInside(id, false);
});

/**
 * Die Leisten, die hier voll sind: die der Grotte (für den Garten oben, #255 X1e), des Eises (Eisgrotte, #255 X3e), der
 * Lava-Welt (Glutküche, #255 X4e) und der Wolkenwelt (Wolkenschloss, #255 X5e)
 */
const FULL: readonly RegionId[] = ['hoehle', 'eis', 'lava', 'wolken'];
/** Gefunden: der Glitzerbrunnen auf der Sternwolke (das Wolkenschloss verlangt, dass Jonas dort war, #255 X5e) */
const FOUND: readonly string[] = ['wolken:brunnen'];

/**
 * Eine Nacht: Türen wachen auf (`wakeDoors`), und welche neu wach ist; `full`: Gegenden mit voller Leiste, `found`: die
 * gefundenen Sehenswürdigkeiten
 */
function night(
  packs: Packs,
  age: Age = 4,
  open: readonly GateId[] = ALL,
  full: readonly RegionId[] = FULL,
  found: readonly string[] = FOUND,
): { packs: Packs; woke: InsideId[] } {
  const after = wakeDoors(packs, age, open, full, found);
  return { packs: after, woke: awakeDoors(after).filter((id) => !awakeDoors(packs).includes(id)) };
}
/** Jonas geht in den Ort `id` hinein (wie `enter` in mitwachsen-inside-rules.ts, ohne gebaute Gegend) */
const enter = (packs: Packs, id: InsideId): Packs => markEntered(packs, id);

describe('Reihenfolge der Kette', () => {
  it('die Orte der Stufe 4 stehen in der Reihe der Kette, jeder nennt das Tor seiner Welt', () => {
    expect(STAGE_PLACES.map((p) => p.id)).toEqual(CHAIN);
    expect(INSIDE_IDS).toEqual(CHAIN);
  });

  it('alle an, alle Tore offen: jede Nacht genau eine Tür, wenn Jonas den vorigen Ort betreten hat, in der Reihe', () => {
    on(...CHAIN);
    let packs: Packs = FIRES;
    const order: InsideId[] = [];
    for (let n = 0; n < 10; n++) {
      const r = night(packs);
      expect(r.woke.length, `Nacht ${n}`).toBeLessThanOrEqual(1);
      packs = r.packs;
      for (const id of r.woke) {
        order.push(id);
        expect(morningDoor(packs)).toBe(id); // der Morgen-Ruf dieser Nacht
        packs = enter(packs, id);
        expect(morningDoor(packs)).toBeUndefined(); // betreten: erledigt
      }
    }
    expect(order).toEqual(CHAIN);
    expect(enteredPlaces(packs)).toEqual([...CHAIN].sort());
  });

  it('nicht betreten: Die Kette wartet, Nacht für Nacht, auch wenn alles andere bereit ist', () => {
    on(...CHAIN);
    let packs = night(FIRES).packs;
    expect(awakeDoors(packs)).toEqual(['pyramide']);
    for (let n = 0; n < 5; n++) {
      const r = night(packs);
      expect(r.woke).toEqual([]);
      expect(r.packs).toBe(packs); // nichts ändert sich, der Ruf bleibt
      packs = r.packs;
    }
    expect(morningDoor(packs)).toBe('pyramide');
    // fertig spielen muss er nicht: Einmal hinein genügt
    expect(night(enter(packs, 'pyramide')).woke).toEqual(['garten']);
  });

  it('betreten am selben Tag, an dem die Tür aufwachte, genügt für die nächste Nacht; zweimal betreten zählt einmal', () => {
    on('pyramide', 'garten');
    const a = enter(night(FIRES).packs, 'pyramide');
    expect(enter(a, 'pyramide')).toBe(a);
    expect(enteredPlaces(a)).toEqual(['pyramide']);
    expect(night(a).woke).toEqual(['garten']);
  });
});

describe('Überspringen: nicht gebaut, Schalter aus oder Welt draußen nicht fertig', () => {
  it('Schalter aus: übersprungen; an, sobald gebaut, kommt der Ort in der nächsten Nacht dazu (nur er)', () => {
    on('pyramide', 'riff', 'eisgrotte');
    let packs = enter(night(FIRES).packs, 'pyramide');
    let r = night(packs);
    expect(r.woke).toEqual(['riff']); // Garten oben übersprungen
    packs = enter(r.packs, 'riff');
    tryInside('garten'); // der Garten ist gebaut
    r = night(packs);
    expect(r.woke).toEqual(['garten']); // er kommt dazu, die Eisgrotte wartet bis zur nächsten Nacht
    expect(night(r.packs).woke).toEqual([]); // erst betreten
    expect(night(enter(r.packs, 'garten')).woke).toEqual(['eisgrotte']);
  });

  it('Tor der Welt zu: übersprungen, bis es offen ist', () => {
    on('pyramide', 'garten', 'riff');
    const packs = enter(night(FIRES).packs, 'pyramide');
    const noHoehle = ALL.filter((g) => g !== 'hoehle');
    expect(night(packs, 4, noHoehle).woke).toEqual(['riff']);
    expect(night(packs, 4, ALL).woke).toEqual(['garten']);
  });

  it('draußen nicht geschafft (`ready`, die Pyramide: sechs Feuerschalen): übersprungen, die nächste ist dran', () => {
    on('pyramide', 'garten');
    const r = night({ sand: { fackeln: [0, 1, 2] } });
    expect(r.woke).toEqual(['garten']);
    // brennen später alle sechs, kommt die Pyramide in einer eigenen Nacht dazu, sobald der Garten betreten ist
    const lit = { ...enter(r.packs, 'garten'), sand: FIRES.sand };
    expect(night(lit).woke).toEqual(['pyramide']);
  });

  it('Garten oben (#255 X1e): erst mit voller Höhlen-Leiste; bis dahin übersprungen, die nächste ist dran', () => {
    on('pyramide', 'garten', 'eisgrotte');
    const packs = enter(night(FIRES).packs, 'pyramide');
    expect(STAGE_PLACES.find((p) => p.id === 'garten')!.full).toBe('hoehle');
    expect(chainNext(packs, 4, ALL, ['eis'])).toBe('eisgrotte');
    expect(chainNext(packs, 4, ALL)).toBeUndefined(); // ohne Angabe ist keine Leiste voll: Garten und Eisgrotte warten
    const r = night(packs, 4, ALL, ['lichtung', 'eis']); // andere volle Leisten zählen nicht
    expect(r.woke).toEqual(['eisgrotte']);
    expect(night(enter(r.packs, 'eisgrotte'), 4, ALL, ['eis']).woke).toEqual([]);
    // ist die Höhlen-Leiste später voll, kommt der Garten in einer eigenen Nacht dazu
    expect(night(enter(r.packs, 'eisgrotte')).woke).toEqual(['garten']);
  });

  it('Eisgrotte (#255 X3e): erst mit voller Eis-Leiste; bis dahin übersprungen, die nächste ist dran', () => {
    on('pyramide', 'eisgrotte', 'glutkueche');
    tryLive('lava');
    try {
      const packs = enter(night(FIRES).packs, 'pyramide');
      expect(STAGE_PLACES.find((p) => p.id === 'eisgrotte')!.full).toBe('eis');
      expect(chainNext(packs, 4, ALL, ['hoehle', 'lava'])).toBe('glutkueche');
      const r = night(packs, 4, ALL, ['hoehle', 'lava', 'lichtung']); // andere volle Leisten zählen nicht
      expect(r.woke).toEqual(['glutkueche']);
      expect(night(enter(r.packs, 'glutkueche'), 4, ALL, ['hoehle', 'lava']).woke).toEqual([]);
      // ist die Eis-Leiste später voll, kommt die Eisgrotte in einer eigenen Nacht dazu
      expect(night(enter(r.packs, 'glutkueche')).woke).toEqual(['eisgrotte']);
    } finally {
      tryLive('lava', false);
    }
  });

  it('Glutküche (#255 X4e): erst mit voller Lava-Leiste; bis dahin übersprungen, die nächste ist dran', () => {
    on('pyramide', 'glutkueche', 'wolkenschloss');
    tryLive('lava');
    tryLive('wolken');
    try {
      const packs = enter(night(FIRES).packs, 'pyramide');
      expect(STAGE_PLACES.find((p) => p.id === 'glutkueche')!.full).toBe('lava');
      expect(chainNext(packs, 4, ALL, ['eis', 'wolken'], FOUND)).toBe('wolkenschloss');
      const r = night(packs, 4, ALL, ['eis', 'lichtung', 'wolken']); // andere volle Leisten zählen nicht
      expect(r.woke).toEqual(['wolkenschloss']);
      expect(night(enter(r.packs, 'wolkenschloss'), 4, ALL, ['eis', 'wolken']).woke).toEqual([]);
      // ist die Lava-Leiste später voll, kommt die Glutküche in einer eigenen Nacht dazu
      expect(night(enter(r.packs, 'wolkenschloss')).woke).toEqual(['glutkueche']);
    } finally {
      tryLive('lava', false);
      tryLive('wolken', false);
    }
  });

  it('Wolkenschloss (#255 X5e): erst mit voller Wolken-Leiste und nach der Sternwolke; bis dahin übersprungen', () => {
    on('pyramide', 'wolkenschloss', 'biberbau');
    tryLive('wolken');
    tryLive('wald');
    try {
      const packs = enter(night(FIRES).packs, 'pyramide');
      expect(STAGE_PLACES.find((p) => p.id === 'wolkenschloss')!.full).toBe('wolken');
      // ohne volle Leiste, ohne Sternwolke oder nur mit Dingen anderswo: übersprungen, der Biberbau ist dran
      expect(chainNext(packs, 4, ALL, ['lichtung'], FOUND)).toBe('biberbau');
      expect(chainNext(packs, 4, ALL, ['wolken'], [])).toBe('biberbau');
      expect(chainNext(packs, 4, ALL, ['wolken'], ['wolken:trampolin', 'wolken:pusteblumen'])).toBe('biberbau');
      const r = night(packs, 4, ALL, ['wolken'], ['wolken:trampolin']);
      expect(r.woke).toEqual(['biberbau']);
      expect(night(enter(r.packs, 'biberbau'), 4, ALL, ['wolken'], []).woke).toEqual([]);
      // war Jonas später auf der Sternwolke (Teich oder Brunnen), kommt das Wolkenschloss in einer eigenen Nacht dazu
      const later = night(enter(r.packs, 'biberbau'), 4, ALL, ['wolken'], ['wolken:teich']);
      expect(later.woke).toEqual(['wolkenschloss']);
      expect(morningDoor(later.packs)).toBe('wolkenschloss');
      // ein waches Wölkchen schläft nicht wieder ein, auch wenn draußen etwas fehlt
      expect(wakeDoors(later.packs, 4, ALL, [], [])).toBe(later.packs);
    } finally {
      tryLive('wolken', false);
      tryLive('wald', false);
    }
  });

  it('Biberbau (#255 X6e): erst wenn der Damm am Biberteich zu ist; bis dahin übersprungen, eine wache Tür bleibt', () => {
    on('pyramide', 'biberbau');
    tryLive('wald');
    try {
      const dry = { sand: FIRES.sand };
      const packs = enter(night(dry).packs, 'pyramide');
      expect(STAGE_PLACES.find((p) => p.id === 'biberbau')!.ready).toEqual({
        pack: 'wald',
        key: 'damm',
        ids: [0, 1, 2, 3],
      });
      // ohne Damm oder mit drei von vier Lücken: übersprungen, keine Tür
      expect(chainNext(packs, 4, ALL, FULL, FOUND)).toBeUndefined();
      expect(night({ ...packs, wald: { damm: [0, 1, 3] } }).woke).toEqual([]);
      // der Damm zu: in der nächsten Nacht wacht der Eingang, Glitzi bringt Jonas morgens hin
      const r = night({ ...packs, wald: { damm: [3, 2, 1, 0] } });
      expect(r.woke).toEqual(['biberbau']);
      expect(morningDoor(r.packs)).toBe('biberbau');
      // ein wacher Eingang schläft nicht wieder ein, auch wenn der Spielstand des Damms fehlt
      const awake = { ...dry, [DOORS_KEY]: { wach: ['biberbau', 'pyramide'], betreten: ['biberbau', 'pyramide'] } };
      expect(wakeDoors(awake, 4, ALL, [])).toBe(awake);
    } finally {
      tryLive('wald', false);
    }
  });

  it('Lichternetz (#255 X7e): keine Bedingung draußen, die Hutklappe wacht, sobald sie in der Kette dran ist', () => {
    on('pyramide', 'lichternetz');
    const place = STAGE_PLACES.find((p) => p.id === 'lichternetz')!;
    // die Hub-Seite nennt keine: keine volle Leiste, keine Sehenswürdigkeit, nichts draußen geschafft
    expect([place.full, place.seen, place.ready]).toEqual([undefined, undefined, undefined]);
    expect(place).toMatchObject({ minAge: 4, gate: 'pilze', world: 'pilze' });
    const packs = enter(night({ sand: FIRES.sand }).packs, 'pyramide');
    // keine Leiste voll, nichts gefunden: in der nächsten Nacht wacht die Klappe, Glitzi bringt Jonas morgens hin
    const r = night(packs, 4, ALL, [], []);
    expect(r.woke).toEqual(['lichternetz']);
    expect(morningDoor(r.packs)).toBe('lichternetz');
    // ohne das Tor der Pilzwelt und unter Stufe 4 nicht
    expect(
      night(
        packs,
        4,
        ALL.filter((g) => g !== 'pilze'),
        [],
        [],
      ).woke,
    ).toEqual([]);
    expect(night(packs, 3, ALL, [], []).woke).toEqual([]);
  });

  it('Glutküche: eine wache Ofenklappe schläft nicht wieder ein, wenn die Lava-Leiste nicht mehr voll ist', () => {
    on('pyramide', 'glutkueche');
    tryLive('lava');
    try {
      const awake = {
        ...FIRES,
        [DOORS_KEY]: { wach: ['glutkueche', 'pyramide'], betreten: ['glutkueche', 'pyramide'] },
      };
      expect(wakeDoors(awake, 4, ALL, [])).toBe(awake);
    } finally {
      tryLive('lava', false);
    }
  });

  it('Eisgrotte: ein wacher Spalt schläft nicht wieder ein, wenn die Eis-Leiste nicht mehr voll ist', () => {
    on('pyramide', 'eisgrotte');
    const awake = { ...FIRES, [DOORS_KEY]: { wach: ['eisgrotte', 'pyramide'], betreten: ['eisgrotte', 'pyramide'] } };
    expect(wakeDoors(awake, 4, ALL, [])).toBe(awake);
  });

  it('Garten oben: eine wache Gartentür schläft nicht wieder ein, wenn die Leiste nicht mehr voll ist', () => {
    on('pyramide', 'garten');
    const awake = { ...FIRES, [DOORS_KEY]: { wach: ['garten', 'pyramide'], betreten: ['garten', 'pyramide'] } };
    expect(wakeDoors(awake, 4, ALL, [])).toBe(awake);
  });

  it('die Wüste aus (`SAND_LIVE`): Die Pyramide ist nicht dran, der Garten ist der erste', () => {
    tryInside('pyramide');
    tryInside('garten');
    // die Wüste ist seit #217 Aufgabe 14 an: zum Vergleich zurückgehalten
    withoutLive('sand', () => expect(night(FIRES).woke).toEqual(['garten']));
  });

  it('Stufe 3: keine Tür wacht, wache schlafen wieder; das Betretene bleibt', () => {
    on(...CHAIN);
    const packs = enter(night(FIRES).packs, 'pyramide');
    const r = night(packs, 3);
    expect(awakeDoors(r.packs)).toEqual([]);
    expect(enteredPlaces(r.packs)).toEqual(['pyramide']);
    expect(chainNext(packs, 3, ALL)).toBeUndefined();
  });
});

describe('nie mehr als eine Tür je Nacht', () => {
  it('über viele Lagen (Schalter, Tore, Betretenes, schon Waches, Stufe): eine Nacht weckt höchstens eine Tür', () => {
    const bad: string[] = [];
    for (let i = 0; i < 400; i++) {
      const bit = (k: number) => (hash(i, k, 255) & 1) === 1;
      const ids = CHAIN.filter((_, k) => bit(k));
      on(...ids);
      const wach = CHAIN.filter((_, k) => bit(10 + k));
      const betreten = CHAIN.filter((_, k) => bit(20 + k));
      const open = ALL.filter((_, k) => bit(30 + k));
      const age: Age = bit(40) ? 4 : 3;
      const packs = { ...FIRES, [DOORS_KEY]: { wach, betreten } };
      // die Pyramide ist seit #234 P11 an: Ist sie in dieser Lage aus, hält `withoutInside` ihren Schalter zurück
      const r = ids.includes('pyramide')
        ? night(packs, age, open)
        : withoutInside('pyramide', () => night(packs, age, open));
      if (r.woke.length > 1) bad.push(`${i}: ${r.woke.join(',')}`);
      // wer schon wach war, bleibt wach (bei Stufe 4), niemand wacht ohne Schalter
      if (age === 4 && !wach.every((id) => awakeDoors(r.packs).includes(id))) bad.push(`${i}: eingeschlafen`);
      for (const id of r.woke) if (!ids.includes(id)) bad.push(`${i}: ${id} ohne Schalter`);
      for (const id of INSIDE_IDS) tryInside(id, false);
    }
    expect(bad).toEqual([]);
  });

  it('erst hochgestellt (Stufe 4): nur die Pyramide wacht, nicht alle Orte auf einmal', () => {
    on(...CHAIN);
    expect(night(FIRES).woke).toEqual(['pyramide']);
  });
});

describe('alte Spielstände', () => {
  it('ohne `betreten` (vor K2): Keiner gilt als betreten, wache Türen bleiben wach, die Kette wartet', () => {
    on(...CHAIN);
    const old = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'] } };
    expect(enteredPlaces(old)).toEqual([]);
    expect(morningDoor(old)).toBeUndefined();
    expect(wakeDoors(old, 4, ALL)).toBe(old); // dasselbe Objekt: nichts ändert sich
  });

  it('mehrere wache Türen aus einem alten Stand bleiben wach; die Kette füllt die erste Lücke, eine je Nacht', () => {
    on(...CHAIN);
    const old = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide', 'eisgrotte'], betreten: ['pyramide'] } };
    const r = night(old);
    expect(r.woke).toEqual(['garten']);
    expect(awakeDoors(r.packs)).toEqual(['eisgrotte', 'garten', 'pyramide']);
  });

  it('kaputte Einträge gelten als leer, unbekannte Orte fallen weg; andere Pakete und Schlüssel bleiben', () => {
    for (const innen of ['kaputt', 3, null, [], { betreten: 'pyramide' }, { betreten: [1, 'mond'] }, { morgen: 7 }])
      expect(enteredPlaces({ [DOORS_KEY]: innen }), JSON.stringify(innen)).toEqual([]);
    expect(morningDoor({ [DOORS_KEY]: { morgen: 'mond' } })).toBeUndefined();
    on('pyramide');
    const packs = {
      ...FIRES,
      [DOORS_KEY]: { wach: ['pyramide'], betreten: ['pyramide', 'pyramide', 'mond'], mehr: 1 },
    };
    expect(enteredPlaces(packs)).toEqual(['pyramide']);
    expect(markEntered(packs, 'pyramide')).toBe(packs);
    expect(markEntered(packs, undefined)).toBe(packs); // keine Gegend eines Orts (`placeOfRegion`)
    expect(placeOfRegion('pyramide')).toBe('pyramide');
    expect(placeOfRegion('lichtung')).toBeUndefined();
  });

  it('ein liegengebliebener Ruf zu einem betretenen Ort gilt nicht und fällt beim Einschlafen weg', () => {
    on('pyramide');
    const stale = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'], betreten: ['pyramide'], morgen: 'pyramide' } };
    expect(morningDoor(stale)).toBeUndefined();
    const quiet = night(stale).packs;
    expect(awakeDoors(quiet)).toEqual(['pyramide']);
    expect(quiet[DOORS_KEY]).toEqual({ wach: ['pyramide'], betreten: ['pyramide'] }); // weg, auch ohne neue Tür
    tryInside('garten');
    const r = night(stale);
    expect(r.woke).toEqual(['garten']); // die nächste Tür ruft
    expect(morningDoor(r.packs)).toBe('garten');
  });

  it('alle Schalter aus, Stufe 4, alle Tore offen, alte Einträge: dasselbe Objekt, kein Morgen-Ruf', () => {
    const packs = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'], betreten: ['pyramide'] } };
    // seit #234 P11 ist die Pyramide an: „alle aus“ hält ihren Schalter mit `withoutInside` zurück
    withoutInside('pyramide', () => {
      expect(wakeDoors(packs, 4, ALL)).toBe(packs);
      for (const id of INSIDE_IDS) expect(doorAwake(packs, id, 4)).toBe(false);
    });
  });
});

// ——— Am Morgen: Glitzi bringt Jonas vor die Tür ———————————————————————————————————————————————————————————————————————

/** Die ganze Welt des Kindes mit Wüste und Pyramide (beide Schalter nur hier an) */
const RULES = [EIS_PACK, HOEHLE_PACK, FAHRT_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, PYRAMIDE_PACK];
const SEEDS = [1, 42];
const OPEN: GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'];

function worldFor(seed: number): World {
  on('pyramide');
  return worldOf(seed, RULES);
}
function go(s: State, world: World, ...cmds: Cmd[]): { s: State; events: GameEvent[] } {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, world, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
/** Schlafend im Bett der Gegend `realm`, Stufe 4, alle Tore offen; `packs`: der Spielstand der Pakete */
function asleepIn(world: World, realm: RegionId, packs: Packs): State {
  const s = initialState(world, { openGates: OPEN, packs: structuredClone(packs) }, 1, 4);
  const [x, y] = world.homes[realm].bed;
  return { ...s, player: { x, y, dir: 's' }, sleeping: true };
}
const WAKE: Cmd = { type: 'action' };
const cheb = (a: readonly [number, number], b: readonly [number, number]) =>
  Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Die Pyramide wach, als Morgen-Ruf dieser Nacht */
const CALLED = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'], morgen: 'pyramide' } };

describe('am Morgen: Glitzi bringt Jonas nah an die neue Tür, aus jedem Bett', () => {
  it.each(SEEDS)(
    'Seed %i: aus jedem Bett jeder Welt (auch der Bettkammer) vor die Tür, Blick zu ihr, warm abgeblendet',
    (seed) => {
      const world = worldFor(seed);
      const way = world.insides!.get('pyramide')!;
      const realms = Object.keys(world.homes) as RegionId[];
      expect(realms).toEqual(
        expect.arrayContaining(['lichtung', 'eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'pyramide']),
      );
      const far: string[] = [];
      for (const realm of realms) {
        const { s, events } = go(asleepIn(world, realm, CALLED), world, WAKE);
        expect(s.sleeping, realm).toBe(false);
        const at: [number, number] = [s.player.x, s.player.y];
        if (cheb(at, way.porch[0]!) > 2) far.push(`${realm}: ${at.join(',')}`);
        expect(world.realm(...at), realm).toBe(world.realm(...way.porch[0]!)); // draußen vor der Tür, in der Wüste
        expect(
          events.filter((e) => e.type === 'inside'),
          realm,
        ).toEqual([{ type: 'inside', what: 'morgen', region: 'pyramide', fade: MORNING_FADE }]);
        expect(morningDoor(s.packs), realm).toBeUndefined(); // einmal
        expect(awakeDoors(s.packs)).toEqual(['pyramide']);
        // zwei Schritte in Blickrichtung (vor der Tür stehen die Säulen des Eingangs) gehen hinein, der Ort gilt als betreten
        const r = go(s, world, ...Array<Cmd>(3).fill({ type: 'move', dir: s.player.dir }));
        expect(
          r.events.some((e) => e.type === 'inside' && e.what === 'in'),
          realm,
        ).toBe(true);
        expect(enteredPlaces(r.s.packs), realm).toEqual(['pyramide']);
      }
      expect(far).toEqual([]);
    },
  );

  it('Stufe herunter und wieder hoch: Die schon betretene Pyramide wacht wieder auf, ruft aber nicht; Jonas wacht im Bett auf', () => {
    const world = worldFor(1);
    const entered = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'], betreten: ['pyramide'] } };
    const lowered = sleepBelow(entered, 3);
    expect(awakeDoors(lowered)).toEqual([]);
    const raised = wakeDoors(lowered, 4, OPEN); // die erste Nacht wieder auf Stufe 4
    expect(awakeDoors(raised)).toEqual(['pyramide']);
    expect(morningDoor(raised)).toBeUndefined();
    const r = go(asleepIn(world, 'lichtung', raised), world, WAKE);
    expect(r.events.some((e) => e.type === 'inside')).toBe(false);
    expect(cheb([r.s.player.x, r.s.player.y], world.homes.lichtung.bed)).toBeLessThanOrEqual(2);
  });

  it('Paket der Tür noch nicht da (Welt ohne Pyramide): Jonas wacht im Bett auf, die Pakete bleiben, der Ruf wartet', () => {
    on('pyramide');
    const world = worldOf(
      1,
      RULES.filter((p) => p !== PYRAMIDE_PACK),
    );
    expect(world.insides?.get('pyramide')).toBeUndefined();
    const s = asleepIn(world, 'lichtung', CALLED);
    const r = go(s, world, WAKE);
    expect(r.s.sleeping).toBe(false);
    expect(r.events.some((e) => e.type === 'inside')).toBe(false);
    expect(r.s.packs).toBe(s.packs);
    expect(morningDoor(r.s.packs)).toBe('pyramide');
    expect(cheb([r.s.player.x, r.s.player.y], world.homes.lichtung.bed)).toBeLessThanOrEqual(2);
  });

  it('vor der Tür kein Feld frei (wartende Tiere ringsum): Jonas wacht im Bett auf, der Ruf wartet', () => {
    const world = worldFor(1);
    const porch = world.insides!.get('pyramide')!.porch[0]!;
    expect(morningSpot(CALLED, 4, world, () => null)).toBeUndefined();
    const s = asleepIn(world, 'sand', CALLED);
    const like = s.animals[0]!;
    const crowd = [];
    for (let dx = -30; dx <= 30; dx++)
      for (let dy = -30; dy <= 30; dy++)
        crowd.push({ ...like, id: `test:${dx},${dy}`, x: porch[0] + dx, y: porch[1] + dy, mode: 'wait' as const });
    const full = { ...s, animals: [...s.animals, ...crowd] };
    const r = go(full, world, WAKE);
    expect(r.s.sleeping).toBe(false);
    expect(r.events.some((e) => e.type === 'inside')).toBe(false);
    expect(morningDoor(r.s.packs)).toBe('pyramide');
    expect(cheb([r.s.player.x, r.s.player.y], world.homes.sand.bed)).toBeLessThanOrEqual(2);
  });

  it('aus dem Bett eines anderen Innenraums (die Bettkammer der Pyramide), die neue Tür gehört zu einem anderen Ort: Ruf mit dessen Gegend', () => {
    const world = worldFor(1);
    const way = world.insides!.get('pyramide')!;
    // ein Ruf zum Garten oben: sein Ort ist noch nicht gebaut, also wartet er; Jonas wacht in der Bettkammer auf
    on('pyramide', 'garten');
    const garden = {
      ...FIRES,
      [DOORS_KEY]: { wach: ['garten', 'pyramide'], betreten: ['pyramide'], morgen: 'garten' },
    };
    const r = go(asleepIn(world, 'pyramide', garden), world, WAKE);
    expect(r.s.sleeping).toBe(false);
    expect(r.events.some((e) => e.type === 'inside')).toBe(false);
    expect(world.realm(r.s.player.x, r.s.player.y)).toBe('pyramide');
    expect(morningDoor(r.s.packs)).toBe('garten');
    // ein Ort mit gebauter Tür in einer anderen Welt: Aus der Bettkammer kommt Jonas vor genau dessen Tür
    const spot = morningSpot(CALLED, 4, world, (p) => [p[0], p[1]]);
    expect(spot?.region).toBe('pyramide');
    expect(spot?.door).toEqual(way.gate[0]);
  });

  it('am nächsten Morgen nicht noch einmal: Der Ruf gilt einmal, dann wacht man wie immer im Bett auf', () => {
    const world = worldFor(1);
    const first = go(asleepIn(world, 'lichtung', CALLED), world, WAKE).s;
    const again = go(asleepIn(world, 'lichtung', first.packs), world, WAKE);
    expect(again.events.some((e) => e.type === 'inside')).toBe(false);
    expect(cheb([again.s.player.x, again.s.player.y], world.homes.lichtung.bed)).toBeLessThanOrEqual(2);
  });

  it('Schalter aus oder Tür schlafend (Stufe 3): kein Bringen, der Ruf wartet, der Spielstand bleibt dasselbe Objekt', () => {
    const world = worldFor(1);
    const three = { ...asleepIn(world, 'lichtung', CALLED), age: 3 as Age };
    const r3 = go(three, world, WAKE);
    expect(r3.events.some((e) => e.type === 'inside')).toBe(false);
    expect(r3.s.packs).toBe(three.packs);
    tryInside('pyramide', false);
    // seit #234 P11 ist die Pyramide an: „Schalter aus“ hält ihn mit `withoutInside` zurück
    withoutInside('pyramide', () => {
      const off = asleepIn(world, 'lichtung', CALLED);
      const r = go(off, world, WAKE);
      expect(r.events.some((e) => e.type === 'inside')).toBe(false);
      expect(r.s.packs).toBe(off.packs);
    });
  });

  it('ohne Ruf (alle alten Stände): Aufwachen wie immer, dasselbe Objekt der Pakete', () => {
    const world = worldFor(1);
    const s = asleepIn(world, 'sand', { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'] } });
    const r = go(s, world, WAKE);
    expect(r.s.packs).toBe(s.packs);
    expect(r.events.map((e) => e.type)).toEqual(['wake']);
  });

  it('Glitzi als Begleiter: Er landet gleich neben Jonas vor der Tür, sein Bett bleibt, kein Fahrzeug weit weg', () => {
    const world = worldFor(1);
    const pal = { ...withRide(CALLED, 'wolken', 'offen'), wolken: { bett: 'lichtung' } };
    let s = asleepIn(world, 'lichtung', pal);
    s = go(s, world, ...Array<Cmd>(3).fill({ type: 'tick' })).s; // er liegt schlafend am Bett
    const r = go(s, world, WAKE, ...Array<Cmd>(20).fill({ type: 'tick' }));
    const d = r.s.animals.find((a) => a.id === 'wolken:drache');
    expect(d).toBeDefined();
    expect(cheb([d!.x, d!.y], [r.s.player.x, r.s.player.y])).toBeLessThanOrEqual(FOLLOW);
    expect(world.realm(d!.x, d!.y)).toBe(world.realm(r.s.player.x, r.s.player.y));
    expect(bettOf(r.s.packs)).toBe('lichtung');
    expect(rideOf(r.s.packs).wolken?.stage).toBe('offen');
  });

  it('der Morgen-Ruf ist still (das Aufwachen klingt schon) und blendet so lang ab wie der Flug am Schluss', () => {
    const heard: string[] = [];
    const sfx = { bell: () => heard.push('bell'), pling: () => heard.push('pling'), wake: () => heard.push('wake') };
    insideSound(sfx, { type: 'inside', what: 'morgen', region: 'pyramide', fade: MORNING_FADE });
    expect(heard).toEqual([]);
    expect(MORNING_FADE).toBe(INSIDE_FADE.flug);
  });
});
