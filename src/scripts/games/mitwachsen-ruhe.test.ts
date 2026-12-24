// Ruhig spielen (#122, nach dem Spieltest am 05.12.2026: „und zudem piept immer irgendwas in regelmäßigen abständen.
// das spiel sollte etwas ruhiger sein“): zehn Minuten an jedem Bett, mit dem ganzen Spiel (`step` samt Welt-Paketen,
// umherlaufenden Tieren, Glitzi). Gezählt werden die Töne des Hinführens, die man hört: Rufe der Sehenswürdigkeiten
// und das Zwitschern des Funkelfreunds (nicht, wenn ein Begleiter statt seiner führt), dazu je Bild die Töne der
// Umgebung aus den Paketen (`View2D.ambient`). Weil an den Betten selbst nichts von selbst klingt, steht die Figur
// auch zehn Minuten dort, wo es klingt: an der Tropfquelle, am Glutsee, am Blubberschlamm und am Geysir. Seit #147
// Aufgabe 8 auch am Waldbett (mit dem Schalter, über zwei Wetter-Abschnitte; das Wetter des Walds ist stumm), seit #217
// Aufgabe 12 im Zeltbett der Wüste (mit dem Schalter, durch einen sanften Sandwind hindurch; er ist stumm). Regeln je Fall:
// mitwachsen-sight.test.ts; Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Hinführen“, Tonregeln)
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Dir } from '../../lib/games/front';
import { CALLS, type SightEvent } from './mitwachsen-sight';
import { friendScore } from './mitwachsen-sight-look';
import { CALLS_KEY, callsOn, toggleCalls } from './mitwachsen-menu';
import { initialState, step, type Cmd, type State } from './mitwachsen-state';
import type { View2D } from './mitwachsen-view';
import { kesselPlace, type World } from './mitwachsen-world';
import {
  EIS_PACK,
  FAHRT_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  worldOf,
} from './test-worlds';
import { BLOCK, kindOf } from './mitwachsen-weather';
import { tryLive } from '../../data/games/mitwachsen-live';
import { LAVA } from '../../data/games/worlds/lava/mitwachsen-lava';
import { fieldsOf, lakeBubbles } from './worlds/lava/mitwachsen-lava-wetter';
import { MUD } from './worlds/lava/mitwachsen-lava-wetter-look';

/**
 * Uhr der Bilder (ms) für die Töne der Umgebung: zwei Bilder je Takt, über alle Läufe weiter (die Pakete merken sich
 * ihre Zeitfenster, wie im Spiel geht die Zeit nie zurück)
 */
let clock = 1_000_000;
/** Zehn Minuten in Takten (10 je Sekunde) */
const MINUTES_10 = 6000;
/** Höchstens so viele Zeitpunkte, an denen in zehn Minuten Stillstand etwas von selbst klingt: im Schnitt einer je 5 s */
const SELDOM = MINUTES_10 / 50;
type Rules = Parameters<typeof step>[5];
/** `stand`: nach dem Aufwachen (im Bett) steht die Figur dort, für Orte ohne Bett */
type Bed = { name: string; world: World; state: State; rules: Rules; stand?: readonly [number, number] };

/** Die Betten aller Welten, wie in der Simulation des Reviews (Lava-Welt beim ersten Besuch, geöffnet) */
function beds(): Bed[] {
  const plain = worldOf(1);
  const base = [EIS_PACK, HOEHLE_PACK, FAHRT_PACK] as Rules;
  const wolken = worldOf(1, [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK]);
  const lava = worldOf(1, [EIS_PACK, LAVA_PACK]);
  const opened = { lava: { punkt: { stage: 'offen' }, bett: 'lichtung', platten: 7 } };
  return [
    { name: 'Lichtung', world: plain, state: initialState(plain, {}), rules: base },
    {
      name: 'Eis',
      world: plain,
      state: initialState(plain, { openGates: ['eis'], position: [...plain.homes.eis.bed] }),
      rules: base,
    },
    {
      name: 'Grotte',
      world: plain,
      state: initialState(plain, { openGates: ['eis', 'hoehle'], position: [...plain.homes.hoehle.bed] }),
      rules: base,
    },
    {
      name: 'Wolken',
      world: wolken,
      state: initialState(wolken, {
        openGates: ['eis', 'hoehle', 'wolken', 'lava'],
        position: [...wolken.homes.wolken.bed],
      }),
      rules: [EIS_PACK, HOEHLE_PACK, FAHRT_PACK, WOLKEN_PACK] as Rules,
    },
    {
      name: 'Lava',
      world: lava,
      state: initialState(lava, {
        openGates: ['eis', 'hoehle', 'wolken', 'lava'],
        packs: opened,
        position: [...lava.homes.lava.bed],
      }),
      rules: [EIS_PACK, FAHRT_PACK, LAVA_PACK] as Rules,
    },
  ];
}

/** Ein Feld, auf dem die Figur stehen kann, bis 4 Felder um (x, y), in derselben Welt (kein Fels, kein Wasser, keine Lava) */
function standNear(world: World, [px, py]: readonly [number, number]): [number, number] {
  const realm = world.realm(px, py);
  for (let r = 1; r <= 4; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const [x, y] = [px + dx, py + dy];
        const c = world.cell(x, y);
        if (!c.solid && c.ground !== 'water' && c.ground !== 'lava' && world.realm(x, y) === realm) return [x, y];
      }
  throw new Error(`kein Feld bei ${px},${py}`);
}

/**
 * Orte, an denen die Umgebung von selbst klingt (an den Betten klingt sie nicht): an der Tropfquelle der Grotte, am
 * Glutsee, am Blubberschlamm und am ersten Geysir der Lava-Welt
 */
function places(): Bed[] {
  const [, , grotte, , lava] = beds();
  const at = (b: Bed, name: string, p: readonly [number, number]): Bed => {
    return { ...b, name, stand: standNear(b.world, p) };
  };
  const drip = kesselPlace(1, HOEHLE_PACK).cells.find(([x, y]) => grotte!.world.cell(x, y).deco === 'dripspring')!;
  return [
    at(grotte!, 'Tropfquelle', drip),
    at(lava!, 'Glutsee', lakeBubbles(lava!.world)[0]!),
    at(lava!, 'Blubberschlamm', fieldsOf(lava!.world, MUD)[0]!),
    at(lava!, 'Geysir', fieldsOf(lava!.world, LAVA.geysers)[0]!),
  ];
}

const TICK: Cmd = { type: 'tick' };
const BACK: Record<Dir, Dir> = { n: 's', s: 'n', e: 'w', w: 'e' };

/**
 * Zehn Minuten am Bett: aufwachen (ein Druck), dann `pace` Takte je Gang zwischen zwei Feldern neben dem Bett hin und
 * her (0: stehen bleiben). Liefert je hörbarem Ton des Hinführens seinen Takt, Art und Ding (`heard`), dazu die Takte,
 * an denen die Umgebung von selbst klingt (`ambient`: je Bild die Töne aller Pakete, `View2D.ambient`, alles erkundet,
 * mit Teilchen): Tropfen der Grotte, Blasen, Schlamm und Geysire der Lava-Welt, Schafe und Regen der Wolken
 */
function tenMinutes(bed: Bed, pace: number) {
  let s = step(bed.state, bed.world, { type: 'move', dir: 's' }, undefined, undefined, bed.rules).state;
  if (bed.stand) s = { ...s, player: { ...s.player, x: bed.stand[0], y: bed.stand[1] } };
  const go = (dir: Dir) => (s = step(s, bed.world, { type: 'move', dir }, undefined, undefined, bed.rules).state);
  // zwei Schritte vom Bett weg in eine Richtung, in der die Figur wach bleibt und weiterkommt (nie zurück ins Bett)
  let dir: Dir = 's';
  if (pace) {
    const from = s;
    dir =
      (['s', 'e', 'w', 'n'] as const).find((d) => {
        s = from;
        go(d);
        go(d);
        const moved = Math.abs(s.player.x - from.player.x) + Math.abs(s.player.y - from.player.y);
        return !s.sleeping && moved === 2;
      }) ?? 's';
  }
  const start = s.tick;
  const heard: { at: number; what: SightEvent['what']; id: string }[] = [];
  const ambient: number[] = [];
  const views = (bed.rules ?? []).flatMap((p) => {
    const view = (p as { view?: unknown }).view as View2D | undefined; // die Pakete tragen ihre 2D-Ansicht (`WorldPack.view`)
    return view?.ambient ? [view] : [];
  });
  let n = 0;
  for (let i = 0; i < MINUTES_10; i++) {
    if (pace && i % pace === 0) go(n++ % 2 ? dir : BACK[dir]);
    const r = step(s, bed.world, TICK, undefined, undefined, bed.rules);
    s = r.state;
    for (const e of r.events)
      if (e.type === 'sight' && sounds(e)) heard.push({ at: s.tick - start, what: e.what, id: e.id });
    for (let frame = 0; frame < 2; frame++, clock += 50)
      if (views.some((v) => v.ambient!(bed.world, s, clock, () => true, false).length)) ambient.push(s.tick - start);
  }
  return { heard, ambient: [...new Set(ambient)], awake: !s.sleeping };
}

/**
 * Hört man das Ereignis von selbst? Rufe und das Erscheinen des Freunds (nicht, wenn ein Begleiter statt seiner führt);
 * sein Fortfliegen ist still, sein Freuen antwortet auf das, was das Kind selbst tat
 */
const sounds = (e: SightEvent) =>
  !e.by && (e.what === 'call' || (e.what !== 'found' && friendScore(e.what).length > 0));

/** Takte, an denen drei Abstände hintereinander gleich sind (±3 Takte): ein Takt, den man hört */
function beats(at: readonly number[]): number[] {
  const gaps = at.slice(1).map((t, i) => t - at[i]!);
  return gaps.flatMap((g, i) =>
    i >= 2 && Math.abs(g - gaps[i - 1]!) <= 3 && Math.abs(g - gaps[i - 2]!) <= 3 ? [at[i + 1]!] : [],
  );
}

/** Rufe je Ding */
const callsBy = (heard: readonly { what: string; id: string }[]) =>
  heard
    .filter((h) => h.what === 'call')
    .reduce<Record<string, number>>((m, h) => ((m[h.id] = (m[h.id] ?? 0) + 1), m), {});

describe('Ruhig spielen (#122): zehn Minuten an jedem Bett', () => {
  it.each(beds().map((b) => [b.name, b] as const))(
    '%s: 10 Minuten Stillstand am Bett: höchstens 2 Rufe je Ding und kein regelmäßiger Takt',
    (_, bed) => {
      const { heard, ambient } = tenMinutes(bed, 0);
      for (const n of Object.values(callsBy(heard))) expect(n).toBeLessThanOrEqual(CALLS);
      // wer steht, hört nichts vom Hinführen: Gerufen wird nur, solange das Kind läuft (die ersten 20 s nach dem
      // Aufwachen lockt ohnehin nichts)
      expect(heard).toEqual([]);
      // was von selbst klingt (Umgebung samt Hinführen): kein Takt, und selten
      const all = [...new Set([...ambient, ...heard.map((h) => h.at)])].sort((a, b) => a - b);
      expect(beats(all)).toEqual([]);
      expect(all.length).toBeLessThanOrEqual(SELDOM);
    },
  );

  it.each(beds().map((b) => [b.name, b] as const))(
    '%s: 10 Minuten hin und her am Bett: höchstens 2 Rufe je Ding, kein regelmäßiger Takt, und doch wird geführt',
    (_, bed) => {
      const { heard, awake } = tenMinutes(bed, 20);
      expect(awake).toBe(true);
      const calls = callsBy(heard);
      for (const n of Object.values(calls)) expect(n).toBeLessThanOrEqual(CALLS);
      expect(beats(heard.filter((h) => h.what === 'call').map((h) => h.at))).toEqual([]);
      expect(beats(heard.map((h) => h.at))).toEqual([]);
      // höchstens ein Zeitpunkt mit Tönen des Hinführens je halbe Minute im Schnitt (Ruf und Erscheinen zugleich: einer)
      expect(new Set(heard.map((h) => h.at)).size).toBeLessThanOrEqual(MINUTES_10 / 300);
      // und doch wird geführt: Der Freund erscheint, und es ruft
      expect(heard.some((h) => h.what === 'friend')).toBe(true);
      expect(Object.keys(calls).length).toBeGreaterThan(0);
    },
  );

  it.each(places().map((b) => [b.name, b] as const))(
    '%s: 10 Minuten Stillstand, wo die Umgebung klingt: kein regelmäßiger Takt, und selten',
    (_, bed) => {
      const { heard, ambient } = tenMinutes(bed, 0);
      expect(heard).toEqual([]);
      expect(ambient.length).toBeGreaterThan(0); // hier klingt wirklich etwas
      expect(beats(ambient)).toEqual([]);
      expect(ambient.length).toBeLessThanOrEqual(SELDOM);
    },
  );

  describe('Waldbett (#147 Aufgabe 8, mit dem Schalter)', () => {
    beforeAll(() => tryLive('wald'));
    afterAll(() => tryLive('wald', false));
    /**
     * Das Waldbett beim ersten Besuch, Tor im Spechtbaum offen (wie `?entwickler=wald&tor=1`; das Tor hat noch keinen
     * Schlüssel, darum setzt der Test es selbst), die Figur schläft im Waldbett; erst mit dem Schalter gebaut, darum hier
     */
    const wald = (): Bed => {
      const world = worldOf(1, [WALD_PACK]);
      const s0 = initialState(world, { openGates: ['eis', 'hoehle', 'wolken', 'lava'] });
      const [x, y] = world.homes.wald.bed;
      return {
        name: 'Wald',
        world,
        state: { ...s0, openGates: [...s0.openGates, 'wald'], sleeping: true, player: { x, y, dir: 's' } },
        rules: [WALD_PACK, FAHRT_PACK] as Rules,
      };
    };

    it('10 Minuten Stillstand am Waldbett: kein Ruf, nichts klingt im Takt, und selten', () => {
      const bed = wald();
      expect(bed.world.realm(bed.state.player.x, bed.state.player.y)).toBe('wald');
      const { heard, ambient } = tenMinutes(bed, 0);
      expect(heard).toEqual([]);
      const all = [...new Set([...ambient, ...heard.map((h) => h.at)])].sort((a, b) => a - b);
      expect(beats(all)).toEqual([]);
      expect(all.length).toBeLessThanOrEqual(SELDOM);
    });

    it('10 Minuten hin und her am Waldbett: höchstens 2 Rufe je Ding, kein regelmäßiger Takt, und doch wird geführt', () => {
      const { heard, awake } = tenMinutes(wald(), 20);
      expect(awake).toBe(true);
      const calls = callsBy(heard);
      for (const n of Object.values(calls)) expect(n).toBeLessThanOrEqual(CALLS);
      expect(beats(heard.filter((h) => h.what === 'call').map((h) => h.at))).toEqual([]);
      expect(beats(heard.map((h) => h.at))).toEqual([]);
      expect(new Set(heard.map((h) => h.at)).size).toBeLessThanOrEqual(MINUTES_10 / 300);
      expect(Object.keys(calls).length).toBeGreaterThan(0);
    });
  });

  describe('Zeltbett der Wüste (#217 Aufgabe 12, mit dem Schalter)', () => {
    beforeAll(() => tryLive('sand'));
    afterAll(() => tryLive('sand', false));
    /**
     * Das Zeltbett beim ersten Besuch, Sandtor offen (wie `?entwickler=sand&tor=1`), die Figur schläft im Zeltbett; der
     * Tag steht so, dass die zehn Minuten einen ganzen Abschnitt mit sanftem Sandwind enthalten
     */
    const sand = (): Bed => {
      const world = worldOf(1, [SAND_PACK]);
      const s0 = initialState(world, { openGates: ['eis', 'hoehle', 'wolken', 'lava', 'wald'] });
      const [x, y] = world.homes.sand.bed;
      let b = 1;
      while (kindOf(1, s0.day, b, 'sand') !== 'sandwind') b++;
      return {
        name: 'Wüste',
        world,
        state: {
          ...s0,
          openGates: [...s0.openGates, 'sand'],
          sleeping: true,
          player: { x, y, dir: 's' },
          dayStart: s0.tick - (b * BLOCK - 1000), // 100 s vor dem Sandwind
        },
        rules: [SAND_PACK, FAHRT_PACK] as Rules,
      };
    };

    it('10 Minuten Stillstand im Zeltbett, durch den Sandwind: kein Ruf, nichts klingt im Takt, und selten', () => {
      const bed = sand();
      expect(bed.world.realm(bed.state.player.x, bed.state.player.y)).toBe('sand');
      const { heard, ambient } = tenMinutes(bed, 0);
      expect(heard).toEqual([]);
      const all = [...new Set([...ambient, ...heard.map((h) => h.at)])].sort((a, b) => a - b);
      expect(beats(all)).toEqual([]);
      expect(all.length).toBeLessThanOrEqual(SELDOM);
    });

    it('10 Minuten hin und her am Zeltbett: höchstens 2 Rufe je Ding, kein regelmäßiger Takt, und doch wird geführt', () => {
      const { heard, awake } = tenMinutes(sand(), 20);
      expect(awake).toBe(true);
      const calls = callsBy(heard);
      for (const n of Object.values(calls)) expect(n).toBeLessThanOrEqual(CALLS);
      expect(beats(heard.filter((h) => h.what === 'call').map((h) => h.at))).toEqual([]);
      expect(beats(heard.map((h) => h.at))).toEqual([]);
      expect(new Set(heard.map((h) => h.at)).size).toBeLessThanOrEqual(MINUTES_10 / 300);
      expect(Object.keys(calls).length).toBeGreaterThan(0);
    });
  });

  it('ein Takt wird erkannt: vier Töne in gleichem Abstand', () => {
    expect(beats([0, 70, 140, 210])).toEqual([210]);
    expect(beats([0, 70, 140, 260, 300])).toEqual([]);
  });
});

describe('Elternschalter „Hinweis-Rufe“ (#122)', () => {
  /** Speicher wie localStorage, in einer Map */
  const memory = (init: Record<string, string> = {}) => {
    const m = new Map(Object.entries(init));
    return {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  };

  it('ohne Eintrag an; Umlegen merkt „0“ und „1“ unter dem Schlüssel der Spiele; geht das Speichern nicht, bleibt er', () => {
    expect(CALLS_KEY).toBe('larmic.games.calls');
    const store = memory();
    expect(callsOn(store)).toBe(true);
    toggleCalls(store);
    expect(store.getItem(CALLS_KEY)).toBe('0');
    expect(callsOn(store)).toBe(false);
    toggleCalls(store);
    expect(store.getItem(CALLS_KEY)).toBe('1');
    expect(callsOn(store)).toBe(true);
    // geht das Speichern nicht (voll, gesperrt), bleibt er, wie er war
    const full = {
      ...memory({ [CALLS_KEY]: '0' }),
      setItem: () => {
        throw new Error('voll');
      },
    };
    toggleCalls(full);
    expect(callsOn(full)).toBe(false);
  });
});
