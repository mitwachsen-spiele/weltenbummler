// Spielstufe je Welt (#234 P2): Stufen und Orte, Sperre beim Hochstellen, Herunterstellen frei, Speichern und Laden,
// die Tür wacht nur über Schlaf auf, und mit Stufe 3 ändert sich für das Kind nichts (Abdrücke, Spielstand, Zustand).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Spielstufe (#234 P2)“)
import { afterEach, describe, expect, it } from 'vitest';
import {
  BIBERBAU_LIVE,
  LICHTERNETZ_LIVE,
  EISGROTTE_LIVE,
  GARTEN_LIVE,
  GLUTKUECHE_LIVE,
  INSIDE_IDS,
  LIVE_IDS,
  PYRAMIDE_LIVE,
  RIFF_LIVE,
  SAND_LIVE,
  WOLKENSCHLOSS_LIVE,
  insideOn,
  liveOn,
  tryInside,
  tryLive,
  withoutInside,
  withoutLive,
} from '../../data/games/mitwachsen-live';
import { FAR_SLOTS, GEHEIMORT_IDS } from '../../data/games/mitwachsen-geheimorte';
import { REGIONS, animalId, type GateId } from '../../data/games/mitwachsen';
import { PACK_IDS } from './mitwachsen-packs';
import {
  AGES,
  STAGE_FIELDS,
  STAGE_PLACES,
  isAge,
  placesOf,
  stageAllows,
  wakesOf,
  type Age,
} from '../../data/games/mitwachsen-stage';
import { loadWorld, migrate, newWorld, progressFrom, saveWorld, withProgress, type Store } from './mitwachsen-save';
import { initialState, progressOf, step, type Cmd, type State } from './mitwachsen-state';
import {
  DOORS_KEY,
  awakeDoors,
  doorAwake,
  placeLive,
  placeReady,
  sleepBelow,
  wakeDoors,
  withAwake,
} from './mitwachsen-stage-door';
import {
  LOCK_HOLD_MS,
  SUM_MAX,
  answer,
  confirmLock,
  holdProgress,
  holdTick,
  pickStage,
  press,
  release,
  startLock,
  sumOf,
} from './mitwachsen-stage-lock';
import { PACKS, bareOf, printOf, worldOf } from './test-worlds';
import { PLAY_SIGHTS } from './worlds/wolken/mitwachsen-spielorte';
import type { World } from './mitwachsen-world';

afterEach(() => {
  tryInside('pyramide', false);
  tryInside('garten', false);
  tryLive('sand', false);
});

/** Speicher im Arbeitsspeicher wie localStorage */
function memoryStore(): Store & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}
/** Zufall in fester Folge (für die Rechenaufgaben) */
const seq =
  (...xs: number[]) =>
  () =>
    xs.length > 1 ? xs.shift()! : xs[0]!;
/** Pyramide und Wüste für diesen Test an (nur im Arbeitsspeicher) */
const pyramidOn = () => {
  tryInside('pyramide');
  tryLive('sand');
};

describe('Stufen und Orte', () => {
  it('Stufen 3 und 4; ab 5 nur als Feld „später“, das nicht wählbar ist', () => {
    expect(AGES).toEqual([3, 4]);
    expect(STAGE_FIELDS.map((f) => [f.label, !!f.later])).toEqual([
      ['ab 3', false],
      ['ab 4', false],
      ['ab 5', true],
    ]);
    for (const f of STAGE_FIELDS) expect(isAge(f.age)).toBe(!f.later);
    expect(isAge('4')).toBe(false);
  });

  it('`stageAllows`: ein Ort braucht mindestens seine Stufe', () => {
    expect(stageAllows(3, 3)).toBe(true);
    expect(stageAllows(3, 4)).toBe(false);
    expect(stageAllows(4, 4)).toBe(true);
    expect(stageAllows(4, 3)).toBe(true);
  });

  it('Stufe 4 öffnet die Geheimorte (#255): die Pyramide zuerst, dann die Orte der Tür-Kette; Stufe 3 keinen neuen Ort', () => {
    expect(STAGE_PLACES.map((p) => [p.id, p.minAge, p.world, p.gate])).toEqual([
      ['pyramide', 4, 'sand', 'sand'],
      ['garten', 4, undefined, 'hoehle'], // die Grotte hat keinen Welt-Schalter (#255 K1)
      ['riff', 4, 'wasser', 'wasser'], // der Schalter der Wasserwelt (seit #235 W0)
      ['eisgrotte', 4, undefined, 'eis'], // das Eis hat keinen Welt-Schalter
      ['glutkueche', 4, 'lava', 'lava'],
      ['wolkenschloss', 4, 'wolken', 'wolken'],
      ['biberbau', 4, 'wald', 'wald'],
      ['lichternetz', 4, 'pilze', 'pilze'], // seit #255 X7b
    ]);
    // dieselbe Reihe wie die Plätze an der Stelle weit weg, jeder hinter dem Tor der Welt seines Platzes
    expect(STAGE_PLACES.slice(1).map((p) => p.id)).toEqual([...GEHEIMORT_IDS]);
    for (const id of GEHEIMORT_IDS) expect(STAGE_PLACES.find((p) => p.id === id)!.gate).toBe(FAR_SLOTS[id].host);
    expect(INSIDE_IDS).toEqual(['pyramide', ...GEHEIMORT_IDS]);
    expect(placesOf(3)).toEqual([]);
    expect(placesOf(4)[0]!.name).toBe('Die Pyramide von innen');
    expect(placesOf(4)[0]!.wakes).toContain('nach dem nächsten Schlafen');
    // ein Satz für alle Orte der Stufe, nicht nur der des ersten (#255 K1)
    expect(wakesOf(4)).toContain('Geheimorte');
    expect(wakesOf(4)).toContain('Die Tür wacht nach dem nächsten Schlafen auf.');
    expect(wakesOf(3)).toBe('');
    for (const p of STAGE_PLACES) expect(p.text.length, p.id).toBeGreaterThan(20);
  });

  it('alle Geheimorte sind aus (#255 K1), nur die Pyramide ist an (#234 P11): eigener Schalter, ohne Welt-Schalter freigeschaltet nur mit ihm', () => {
    expect([
      GARTEN_LIVE,
      RIFF_LIVE,
      EISGROTTE_LIVE,
      GLUTKUECHE_LIVE,
      WOLKENSCHLOSS_LIVE,
      BIBERBAU_LIVE,
      LICHTERNETZ_LIVE, // seit #255 X7b
    ]).toEqual([false, false, false, false, false, false, false]);
    for (const p of STAGE_PLACES) expect(placeLive(p), p.id).toBe(p.id === 'pyramide');
    const garten = STAGE_PLACES.find((p) => p.id === 'garten')!;
    tryInside('garten');
    expect(placeLive(garten)).toBe(true); // die Grotte braucht keinen Welt-Schalter
    tryInside('garten', false);
    const kueche = STAGE_PLACES.find((p) => p.id === 'glutkueche')!;
    tryInside('glutkueche');
    expect(placeLive(kueche)).toBe(liveOn('lava')); // die Lava-Welt ist an
    withoutLive('lava', () => expect(placeLive(kueche)).toBe(false));
    tryInside('glutkueche', false);
  });

  it('ohne `world` nur Welten, die immer da sind (Grotte, Eis); das Riff mit dem Schalter der Wasserwelt (seit #235 W0)', () => {
    // Ohne `world` heißt: Die Welt ist immer da. Das gilt nur für Welten ohne eigenen Schalter (nicht in `LIVE_IDS`)
    const ALWAYS: readonly GateId[] = ['hoehle', 'eis'];
    for (const p of STAGE_PLACES.filter((q) => !q.world)) {
      expect((LIVE_IDS as readonly string[]).includes(p.gate), p.id).toBe(false);
      expect(ALWAYS, p.id).toContain(p.gate);
    }
    // Bis #235 W0 fehlte dem Riff `world`, weil es den Schalter der Wasserwelt noch nicht gab; `RIFF_LIVE` blieb aus,
    // sonst wachte der Tauchsteg schon bei offenem Wassertor. Seitdem hängt es an `WASSER_LIVE` wie die Pyramide an der Wüste
    const riff = STAGE_PLACES.find((p) => p.id === 'riff')!;
    expect(riff.world).toBe('wasser');
    expect(RIFF_LIVE).toBe(false);
  });

  it('die Pyramide ist an: eigener Schalter `PYRAMIDE_LIVE` (seit #234 P11, 26.12.2026) und die Wüste (`SAND_LIVE`, seit #217 Aufgabe 14)', () => {
    expect(PYRAMIDE_LIVE).toBe(true);
    expect(SAND_LIVE).toBe(true);
    expect(insideOn('pyramide')).toBe(true);
    expect(placeLive(STAGE_PLACES[0]!)).toBe(true);
    expect(withoutLive('sand', () => placeLive(STAGE_PLACES[0]!))).toBe(false); // ohne die Wüste nicht
    expect(withoutInside('pyramide', () => placeLive(STAGE_PLACES[0]!))).toBe(false); // ohne ihren Schalter nicht
  });
});

describe('Sperre beim Hochstellen: halten, rechnen, bestätigen', () => {
  it('ein Klick auf das höhere Feld stellt nichts um, herunter geht frei, dasselbe Feld tut nichts', () => {
    expect(pickStage(3, 4)).toBe('raise');
    expect(pickStage(4, 3)).toBe('lower');
    expect(pickStage(3, 3)).toBe('same');
    expect(pickStage(4, 5)).toBe('later');
    const lock = startLock(4, seq(0.5));
    expect(lock.step).toBe('hold');
    expect(confirmLock(lock)).toBeNull();
  });

  it('3 s halten füllt den Ring, erst dann kommt die Rechenaufgabe', () => {
    let lock = press(startLock(4, seq(0)), 1000);
    expect(holdProgress(lock, 1000)).toBe(0);
    expect(holdProgress(lock, 1000 + LOCK_HOLD_MS / 2)).toBeCloseTo(0.5);
    expect(holdTick(lock, 1000 + LOCK_HOLD_MS - 1).step).toBe('hold');
    expect(press(lock, 2500).since).toBe(1000); // nochmal drücken setzt die Zeit nicht neu
    lock = holdTick(lock, 1000 + LOCK_HOLD_MS);
    expect(lock.step).toBe('sum');
    expect(holdProgress(lock, 0)).toBe(1);
    expect(confirmLock(lock)).toBeNull(); // Halten allein reicht nicht
  });

  it('vor der Zeit losgelassen fängt das Halten von vorn an; nach der Zeit losgelassen gilt es', () => {
    const lock = press(startLock(4, seq(0)), 0);
    const early = release(lock, LOCK_HOLD_MS - 10);
    expect(early.step).toBe('hold');
    expect(early.since).toBeUndefined();
    expect(holdProgress(early, LOCK_HOLD_MS * 2)).toBe(0); // ohne Finger füllt sich nichts
    expect(release(lock, LOCK_HOLD_MS + 5).step).toBe('sum');
    expect(release(startLock(4, seq(0)), 99).since).toBeUndefined(); // loslassen ohne Drücken
  });

  it('Rechenaufgaben: Summanden ab 2, Summe höchstens 10 (Zifferntasten 1 bis 10)', () => {
    for (let i = 0; i <= 100; i++)
      for (let j = 0; j <= 100; j++) {
        const { a, b } = sumOf(seq(i / 100.0001, j / 100.0001));
        expect(a).toBeGreaterThanOrEqual(2);
        expect(b).toBeGreaterThanOrEqual(2);
        expect(a + b).toBeLessThanOrEqual(SUM_MAX);
      }
  });

  it('falsch gerechnet: still eine neue Aufgabe; richtig: der Satz, was sich öffnet, dann „Einstellen“', () => {
    let lock = holdTick(press(startLock(4, seq(0, 0)), 0), LOCK_HOLD_MS); // 2 + 2
    expect([lock.a, lock.b]).toEqual([2, 2]);
    expect(answer({ ...lock, step: 'hold' }, 4, seq(0)).step).toBe('hold'); // Ziffern zählen nur im Rechnen
    lock = answer(lock, 5, seq(0.99, 0.99)); // falsch: neue Aufgabe
    expect(lock.step).toBe('sum');
    expect([lock.a, lock.b]).toEqual([8, 2]);
    expect(confirmLock(lock)).toBeNull();
    lock = answer(lock, 10, seq(0));
    expect(lock.step).toBe('confirm');
    expect(confirmLock(lock)).toBe(4);
    expect(answer(lock, 3, seq(0))).toBe(lock); // danach ändern Ziffern nichts mehr
  });
});

describe('Spielstand: Stufe je Welt', () => {
  it('Stufe 4 wird gespeichert und geladen; alte Stände und Unbekanntes bleiben 3, ohne Umbau', () => {
    const store = memoryStore();
    const w = { ...newWorld('a', 7, 'Welt'), age: 4 as Age };
    saveWorld(store, w);
    expect(loadWorld(store, 'a')!.age).toBe(4);
    expect(newWorld('b', 7, 'Welt').age).toBe(3);
    const noAge: Record<string, unknown> = { ...newWorld('c', 7, 'Welt') };
    delete noAge.age;
    expect(migrate(noAge)!.age).toBe(3);
    expect(migrate({ ...w, age: 5 })!.age).toBe(3);
  });

  it('je Welt, also je Kind: Zwei Welten haben ihre eigene Stufe', () => {
    const store = memoryStore();
    saveWorld(store, { ...newWorld('a', 1, 'A'), age: 4 });
    saveWorld(store, newWorld('b', 2, 'B'));
    expect([loadWorld(store, 'a')!.age, loadWorld(store, 'b')!.age]).toEqual([4, 3]);
  });

  it('das Spiel stellt sie nie um: Der Fortschritt kennt keine Stufe, Speichern lässt sie, wie sie ist', () => {
    const world = worldOf(1);
    const saved = { ...newWorld('a', 1, 'Welt'), age: 4 as Age };
    const s: State = { ...initialState(world, progressFrom(saved), 1), age: 4 };
    const r = run(s, world, ...walkAndSleep());
    expect(r.age).toBe(4);
    expect(Object.keys(progressOf(r))).not.toContain('age');
    expect(withProgress({ ...saved, age: 3 }, progressOf(r)).age).toBe(3);
  });
});

/** Ein Weg über die Lichtung: aufwachen, ein paar Schritte, zurück und ins Bett, einmal ausschlafen */
function walkAndSleep(): Cmd[] {
  const tick: Cmd = { type: 'tick' };
  const move = (dir: 'n' | 'e' | 's' | 'w'): Cmd => ({ type: 'move', dir });
  return [
    move('e'),
    ...Array<Cmd>(6).fill(tick),
    move('e'),
    move('e'),
    move('s'),
    move('w'),
    move('w'),
    move('n'),
    { type: 'action' },
    ...Array<Cmd>(40).fill(tick),
    move('e'),
    ...Array<Cmd>(20).fill(tick),
  ];
}
function run(s: State, world: World, ...cmds: Cmd[]): State {
  for (const c of cmds) s = step(s, world, c).state;
  return s;
}
/** Wach neben dem Bett der Lichtung, ein Schritt nach Westen ins Bett */
function besideBed(world: World, extra: Partial<State> = {}): State {
  const [bx, by] = world.homes.lichtung.bed;
  return { ...initialState(world), sleeping: false, player: { x: bx + 1, y: by, dir: 'w' }, animals: [], ...extra };
}
const intoBed = (s: State, world: World) => step(s, world, { type: 'move', dir: 'w' });

describe('mit Stufe 3 ändert sich nichts', () => {
  // dieselben Abdrücke wie in mitwachsen-sand-live.test.ts und mitwachsen-wald-live.test.ts: Die Stufe baut keine Welt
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
  ])('Seed %i mit Eis-Welt und Grotte: derselbe Abdruck', (seed, print) => {
    expect(printOf(worldOf(seed, PACKS))).toBe(print);
  });

  it('Seed 7 ohne Pakete: derselbe Abdruck', () => {
    // #217 Aufgabe 14: Wüste freigeschaltet, ihr Gang und Platz hinter dem Sandtor kommen dazu (vorher bc5496b9)
    // #235 W12: Wasserwelt freigeschaltet, ihr Gang und Platz hinter dem Muscheltor kommen dazu (vorher 69cfb8cb)
    // #298 PZ15: Pilzwald freigeschaltet, sein Gang und Platz hinter dem Pilztor kommen dazu (vorher dba50ee7)
    expect(printOf(bareOf(7))).toBe('58c552e3');
  });

  it.each([1, 42])(
    'Seed %i: derselbe Verlauf ohne Stufe, mit Stufe 3 und mit Stufe 4 ohne Schalter (Zustand und Spielstand)',
    (seed) => {
      const world = worldOf(seed, PACKS);
      const cmds = walkAndSleep();
      const strip = (s: State) => JSON.stringify({ ...s, age: undefined }); // ohne die Stufe selbst
      const plain = run(initialState(world, {}, seed), world, ...cmds);
      const three = run({ ...initialState(world, {}, seed), age: 3 }, world, ...cmds);
      const four = run({ ...initialState(world, {}, seed), age: 4 }, world, ...cmds);
      expect(plain.day).toBeGreaterThan(0); // einmal geschlafen
      expect(strip(three)).toBe(strip(plain));
      expect(strip(four)).toBe(strip(plain));
      expect(JSON.stringify(progressOf(three))).toBe(JSON.stringify(progressOf(plain)));
      expect(plain.packs[DOORS_KEY]).toBeUndefined();
    },
  );

  it('Einschlafen mit Stufe 3, auch mit Pyramide, Wüste und offenem Sandtor: dasselbe Objekt der Pakete', () => {
    pyramidOn();
    const world = worldOf(1);
    const s = besideBed(world, { age: 3, openGates: ['sand'] });
    const packs = s.packs;
    const r = intoBed(s, world);
    expect(r.state.sleeping).toBe(true);
    expect(r.state.packs).toBe(packs);
  });
});

/** Alle sechs Feuerschalen der Wüste brennen, der Sturm ist fort (#217 Aufgabe 11): erst dann kann die Tür aufwachen */
const FIRES = { sand: { fackeln: [0, 1, 2, 3, 4, 5] } };

describe('Garten oben: die Tür wacht erst mit voller Höhlen-Leiste (#255 X1e, Hub-Seite „Hinein“)', () => {
  /** von jeder Art der Grotte wohnt eines zu Hause, ohne `ohne` */
  const cave = (ohne?: string) =>
    REGIONS.find((r) => r.id === 'hoehle')!
      .animals.filter(({ species }) => species !== ohne)
      .map(({ species }) => ({ id: animalId('hoehle', species), species }));
  const entered = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'], betreten: ['pyramide'] } };
  const open: GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'];

  it('beim Einschlafen: Leiste voll, die Tür wacht; fehlt eine Art, schläft sie weiter', () => {
    tryInside('pyramide');
    tryInside('garten');
    const world = worldOf(1);
    const missing = cave()[0]!.species;
    const not = intoBed(besideBed(world, { age: 4, openGates: open, packs: entered, garden: cave(missing) }), world);
    expect(not.state.sleeping).toBe(true);
    expect(awakeDoors(not.state.packs)).toEqual(['pyramide']);
    const full = intoBed(besideBed(world, { age: 4, openGates: open, packs: entered, garden: cave() }), world);
    expect(awakeDoors(full.state.packs)).toEqual(['garten', 'pyramide']);
  });

  it('der Satz im Menü sagt den Eltern, worauf die Tür wartet', () => {
    const garten = STAGE_PLACES.find((p) => p.id === 'garten')!;
    expect(garten.full).toBe('hoehle');
    expect(garten.wakes).toContain('wenn in der Grotte von jeder Art ein Tier zu Hause wohnt');
  });
});

describe('Eisgrotte: der Spalt wacht erst mit voller Eis-Leiste (#255 X3e, Hub-Seite „Hinein“)', () => {
  /** von jeder Art des Eises wohnt eines zu Hause, ohne `ohne` */
  const ice = (ohne?: string) =>
    REGIONS.find((r) => r.id === 'eis')!
      .animals.filter(({ species }) => species !== ohne)
      .map(({ species }) => ({ id: animalId('eis', species), species }));
  const entered = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'], betreten: ['pyramide'] } };
  const open: GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'];

  it('beim Einschlafen: Leiste voll, der Spalt wacht; fehlt eine Art, schläft er weiter', () => {
    tryInside('pyramide');
    tryInside('eisgrotte');
    try {
      const world = worldOf(1);
      const missing = ice()[0]!.species;
      const not = intoBed(besideBed(world, { age: 4, openGates: open, packs: entered, garden: ice(missing) }), world);
      expect(not.state.sleeping).toBe(true);
      expect(awakeDoors(not.state.packs)).toEqual(['pyramide']);
      const full = intoBed(besideBed(world, { age: 4, openGates: open, packs: entered, garden: ice() }), world);
      expect(awakeDoors(full.state.packs)).toEqual(['eisgrotte', 'pyramide']);
    } finally {
      tryInside('eisgrotte', false);
    }
  });

  it('der Satz im Menü sagt den Eltern, worauf der Spalt wartet', () => {
    const eis = STAGE_PLACES.find((p) => p.id === 'eisgrotte')!;
    expect(eis.full).toBe('eis');
    expect(eis.wakes).toContain('wenn im Eis von jeder Art ein Tier zu Hause wohnt');
    expect(eis.text).toContain('wenn im Eis von jeder Art ein Tier zu Hause wohnt');
  });
});

describe('Glutküche: die Ofenklappe wacht erst mit voller Lava-Leiste (#255 X4e, Hub-Seite „Hinein“)', () => {
  /** von jeder Art der Lava-Welt wohnt eines zu Hause, ohne `ohne` */
  const lava = (ohne?: string) =>
    REGIONS.find((r) => r.id === 'lava')!
      .animals.filter(({ species }) => species !== ohne)
      .map(({ species }) => ({ id: animalId('lava', species), species }));
  const entered = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'], betreten: ['pyramide'] } };
  const open: GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'];

  it('beim Einschlafen: Leiste voll, die Klappe wacht; fehlt eine Art, schläft sie weiter', () => {
    tryInside('pyramide');
    tryInside('glutkueche');
    tryLive('lava');
    try {
      const world = worldOf(1);
      const missing = lava()[0]!.species;
      const not = intoBed(besideBed(world, { age: 4, openGates: open, packs: entered, garden: lava(missing) }), world);
      expect(not.state.sleeping).toBe(true);
      expect(awakeDoors(not.state.packs)).toEqual(['pyramide']);
      const full = intoBed(besideBed(world, { age: 4, openGates: open, packs: entered, garden: lava() }), world);
      expect(awakeDoors(full.state.packs)).toEqual(['glutkueche', 'pyramide']);
    } finally {
      tryInside('glutkueche', false);
      tryLive('lava', false);
    }
  });

  it('der Satz im Menü sagt den Eltern, worauf die Ofenklappe wartet', () => {
    const glut = STAGE_PLACES.find((p) => p.id === 'glutkueche')!;
    expect(glut.full).toBe('lava');
    expect(glut.wakes).toContain('wenn in der Lava-Welt von jeder Art ein Tier zu Hause wohnt');
    expect(glut.text).toContain('wenn in der Lava-Welt von jeder Art ein Tier zu Hause wohnt');
  });
});

describe('Wolkenschloss: das Wölkchen wacht erst mit voller Wolken-Leiste und nach der Sternwolke (#255 X5e, Hub-Seite „Hinein“)', () => {
  /** von jeder Art der Wolkenwelt wohnt eines zu Hause, ohne `ohne` */
  const clouds = (ohne?: string) =>
    REGIONS.find((r) => r.id === 'wolken')!
      .animals.filter(({ species }) => species !== ohne)
      .map(({ species }) => ({ id: animalId('wolken', species), species }));
  const entered = { ...FIRES, [DOORS_KEY]: { wach: ['pyramide'], betreten: ['pyramide'] } };
  const open: GateId[] = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'];
  const STERN = ['wolken:brunnen'];

  it('beim Einschlafen: Leiste voll und auf der Sternwolke gewesen, das Wölkchen wacht; fehlt eins, schläft es weiter', () => {
    tryInside('pyramide');
    tryInside('wolkenschloss');
    try {
      const world = worldOf(1);
      const missing = clouds()[0]!.species;
      const sleep = (garden: State['garden'], found: string[]) =>
        awakeDoors(
          intoBed(besideBed(world, { age: 4, openGates: open, packs: entered, garden, found }), world).state.packs,
        );
      expect(sleep(clouds(missing), STERN)).toEqual(['pyramide']); // eine Art fehlt
      expect(sleep(clouds(), [])).toEqual(['pyramide']); // nie auf der Sternwolke
      expect(sleep(clouds(), ['wolken:trampolin', 'wolken:pusteblumen'])).toEqual(['pyramide']); // nur anderswo
      expect(sleep(clouds(), STERN)).toEqual(['pyramide', 'wolkenschloss']);
      expect(sleep(clouds(), ['wolken:teich'])).toEqual(['pyramide', 'wolkenschloss']);
    } finally {
      tryInside('wolkenschloss', false);
    }
  });

  it('Glitzerbrunnen und Sternenteich sind Sehenswürdigkeiten der Wolkenwelt; ohne `seen` zählt nichts davon', () => {
    const schloss = STAGE_PLACES.find((p) => p.id === 'wolkenschloss')!;
    expect(schloss.full).toBe('wolken');
    expect(schloss.seen).toEqual(['wolken:brunnen', 'wolken:teich']);
    // beide stehen nur auf der Sternwolke (mitwachsen-spielorte.test.ts) und werden dort gefunden
    for (const id of schloss.seen!) expect(PLAY_SIGHTS.map((x) => x.id)).toContain(id);
    expect(placeReady({}, schloss, ['wolken'], [])).toBe(false);
    expect(placeReady({}, schloss, [], ['wolken:brunnen'])).toBe(false);
    expect(placeReady({}, schloss, ['wolken'], ['wolken:brunnen'])).toBe(true);
    for (const p of STAGE_PLACES.filter((x) => x.id !== 'wolkenschloss')) expect(p.seen, p.id).toBeUndefined();
  });

  it('der Satz im Menü sagt den Eltern, worauf das Wölkchen wartet', () => {
    const schloss = STAGE_PLACES.find((p) => p.id === 'wolkenschloss')!;
    for (const t of [schloss.wakes, schloss.text]) {
      expect(t).toContain('wenn in der Wolkenwelt von jeder Art ein Tier zu Hause wohnt');
      expect(t).toContain('einmal auf der Sternwolke war');
    }
  });
});

describe('Blick hinein: eine Tür wecken (#255 X1b, `withAwake`, nur der Entwickler-Schalter)', () => {
  it('weckt dazu, was genannt ist, ohne doppelte, der übrige Spielstand bleibt; nichts Neues: dasselbe Objekt', () => {
    const packs = { ...FIRES, innen: { wach: ['pyramide'], betreten: ['pyramide'] } };
    const woke = withAwake(packs, ['garten']);
    expect(awakeDoors(woke)).toEqual(['garten', 'pyramide']);
    expect((woke[DOORS_KEY] as { betreten: string[] }).betreten).toEqual(['pyramide']);
    expect(woke.sand).toBe(packs.sand);
    expect(withAwake(woke, ['garten'])).toBe(woke);
    expect(awakeDoors(withAwake({}, ['garten']))).toEqual(['garten']);
  });
});

describe('die Tür schläft unter der Stufe und wacht erst über Schlaf auf', () => {
  it('Stufe 4 ohne Schalter: Die Tür bleibt im Schlaf', () => {
    // seit #234 P11 ist die Pyramide an: zum Vergleich hält `withoutInside` ihren Schalter zurück, auch mit den Schalen
    withoutInside('pyramide', () => {
      const world = worldOf(1);
      const r = intoBed(besideBed(world, { age: 4, openGates: ['sand'], packs: FIRES }), world);
      expect(awakeDoors(r.state.packs)).toEqual([]);
    });
  });

  it('Stufe 4, alle Tore offen, alle Schalter aus (#255 K1): Keine Tür wacht, der Spielstand der Pakete bleibt dasselbe Objekt', () => {
    const packs = { ...FIRES, innen: { wach: ['garten', 'eisgrotte', 'unbekannt'] } };
    const open = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser'] as const;
    // seit #234 P11 ist die Pyramide an: „alle Schalter aus“ hält ihren mit `withoutInside` zurück
    withoutInside('pyramide', () => {
      // was schon wach steht, bleibt (bei Stufe 4 schläft nichts ein), es kommt nur nichts dazu
      expect(wakeDoors(packs, 4, open)).toBe(packs);
      expect(awakeDoors(packs)).toEqual(['garten', 'eisgrotte']);
      for (const id of INSIDE_IDS) expect(doorAwake(packs, id, 4), id).toBe(false); // aus: nie wach
      const bare = { ...FIRES };
      expect(wakeDoors(bare, 4, open)).toBe(bare);
    });
  });

  it('Stufe 4, Schalter an, Sandtor offen: nach dem Hochstellen noch schlafend, nach dem Einschlafen wach', () => {
    pyramidOn();
    const world = worldOf(1);
    const s = besideBed(world, { age: 4, openGates: ['sand'], packs: FIRES });
    expect(doorAwake(s.packs, 'pyramide', 4)).toBe(false); // gleich nach dem Umstellen nicht
    const r = intoBed(s, world);
    expect(r.state.packs[DOORS_KEY]).toEqual({ wach: ['pyramide'], morgen: 'pyramide' }); // dazu der Morgen-Ruf (#255 K2)
    expect(doorAwake(r.state.packs, 'pyramide', 4)).toBe(true);
  });

  it('ohne offenes Sandtor wacht sie nicht', () => {
    pyramidOn();
    expect(wakeDoors(FIRES, 4, ['eis', 'wald'])).toBe(FIRES);
  });

  it('erst wenn alle sechs Feuerschalen brennen (#217 Aufgabe 11): mit fünf, ohne oder kaputt schläft sie weiter', () => {
    pyramidOn();
    for (const packs of [
      {},
      { sand: { fackeln: [0, 1, 2, 3, 4] } },
      { sand: { fackeln: [0, 0, 1, 1, 2, 2] } },
      { sand: { fackeln: [0, 1, 2, 3, 4, 99] } }, // nur die Nummern der sechs Schalen zählen
      { sand: { fackeln: ['a', 'b', 'c', 'd', 'e', 'f'] } },
      { sand: { fackeln: [0, 1, 2, 3, 4, '5'] } },
      { sand: { fackeln: 'alle' } },
      { sand: 6 },
    ])
      expect(wakeDoors(packs, 4, ['sand']), JSON.stringify(packs)).toBe(packs);
    expect(awakeDoors(wakeDoors(FIRES, 4, ['sand']))).toEqual(['pyramide']);
    // eine wache Tür schläft nicht wieder ein, nur weil der Eintrag fehlt: Was einmal brennt, brennt für immer
    const awake = { [DOORS_KEY]: { wach: ['pyramide'] } };
    expect(wakeDoors(awake, 4, ['sand'])).toBe(awake);
  });

  it('heruntergestellt schläft sie sofort wieder und wacht nach erneutem Hochstellen erst über Schlaf auf', () => {
    pyramidOn();
    const awake = wakeDoors({ sand: { burg: 2, ...FIRES.sand } }, 4, ['sand']);
    expect(doorAwake(awake, 'pyramide', 3)).toBe(false); // die Stufe allein reicht schon
    const lowered = sleepBelow(awake, 3);
    expect(lowered).toEqual({ sand: { burg: 2, ...FIRES.sand }, [DOORS_KEY]: { wach: [], morgen: 'pyramide' } }); // der Ruf wartet, bis die Tür wieder wach ist (#255 K2)
    expect(doorAwake(lowered, 'pyramide', 4)).toBe(false); // wieder hoch: noch nicht wach
    expect(doorAwake(wakeDoors(lowered, 4, ['sand']), 'pyramide', 4)).toBe(true);
    expect(sleepBelow(awake, 4)).toBe(awake); // nichts zu tun: dasselbe Objekt
  });

  it('beim Einschlafen mit Stufe 3 schläft eine wache Tür wieder', () => {
    pyramidOn();
    const awake = wakeDoors(FIRES, 4, ['sand']);
    expect(awakeDoors(awake)).toEqual(['pyramide']);
    expect(awakeDoors(wakeDoors(awake, 3, ['sand']))).toEqual([]);
  });

  it('`innen` ist reserviert: kein Welt-Paket und keine Welt heißt so (sonst teilten sie sich den Spielstand)', () => {
    expect(PACK_IDS.length).toBeGreaterThan(0);
    expect(PACK_IDS as readonly string[]).not.toContain(DOORS_KEY);
    expect(LIVE_IDS as readonly string[]).not.toContain(DOORS_KEY);
  });

  it('kaputte Einträge gelten als leer, unbekannte Orte fallen weg; andere Pakete bleiben', () => {
    expect(awakeDoors({ [DOORS_KEY]: 'kaputt' })).toEqual([]);
    expect(awakeDoors({ [DOORS_KEY]: { wach: ['pyramide', 'pyramide', 'mond', 3] } })).toEqual(['pyramide']);
    pyramidOn();
    expect(doorAwake({ [DOORS_KEY]: { wach: ['pyramide'] } }, 'pyramide', 4)).toBe(true);
    expect(wakeDoors({ ...FIRES, [DOORS_KEY]: { wach: ['mond'], mehr: 1 } }, 4, ['sand'])).toEqual({
      ...FIRES,
      [DOORS_KEY]: { wach: ['pyramide'], mehr: 1, morgen: 'pyramide' },
    });
  });
});
