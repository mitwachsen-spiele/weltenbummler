// Wesen drinnen (#234 P9, neutral in mitwachsen-inside-wesen.ts) an einem kleinen offenen Raum ohne bestimmten Ort: Sie
// kommen nie auf die Figur zu, folgen nie, stehen nie hinter ihr, antworten nur auf Hineinlaufen und einmal je
// Annäherung, melden sich höchstens einmal je Besuch und rollen nie im Takt. Die gebaute Pyramide prüft
// worlds/pyramide/mitwachsen-pyramide-wesen.test.ts.
import { describe, expect, it } from 'vitest';
import type { Point } from '../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../lib/games/front';
import {
  CALM,
  ROLL_SLIDE,
  beingsMeet,
  beingsOf,
  beingsShown,
  beingsTick,
  behind,
  cellsHeld,
  cellsNow,
  freshened,
  mayRoll,
  withBeings,
  type BeingPlan,
  type Beings,
} from './mitwachsen-inside-wesen';
import type { GameEvent, InsideRules, State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';

/** Ein offener Raum 20 × 20 (Gegend `raum`), außen Wand; dazu draußen (`x` < 0) die Gegend `draussen` */
const SIZE = 20;
const world = {
  realm: (x: number) => (x < 0 ? 'draussen' : 'raum'),
  cell: (x: number, y: number) => ({ h: 1, solid: x >= SIZE || y < 0 || y >= SIZE }),
} as unknown as World;

const LANE: Point[] = [3, 4, 5, 6, 7, 8].map((x) => [x, 10] as Point);
const PLANS: BeingPlan[] = [
  { id: 'roller', kind: 'roller', cells: [LANE[0]!], dir: 'e', lane: LANE },
  { id: 'schlaefer', kind: 'schlaefer', cells: [[15, 15]], dir: 'n' },
];
const BEINGS: Beings = {
  pack: 'test',
  realm: 'raum' as never,
  kinds: { roller: { answer: 20, roll: { every: 12, spread: 8 } }, schlaefer: { answer: 50, near: 5 } },
  of: () => PLANS,
};

const state = (x: number, y: number, dir: Dir = 'n', extra: Partial<State> = {}): State =>
  ({ player: { x, y, dir }, packs: {}, tick: 0, sleeping: false, ...extra }) as unknown as State;
const tick = (s: State, events: GameEvent[] = []) => {
  s.tick++;
  beingsTick(BEINGS, s, world, events);
  return events;
};
const bump = (s: State, dir: Dir, events: GameEvent[] = []) => {
  const hit = beingsMeet(BEINGS, s, world, { type: 'move', dir }, events);
  return { hit, events };
};
const rollerAt = (s: State) => cellsNow(PLANS[0]!, beingsOf(s.packs, 'test'))[0]!;

/** Kleiner fester Zufall (kein `Math.random`, jeder Lauf gleich) */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('Wesen drinnen: nie näher, nie dahinter (#234 P9)', () => {
  const me = { x: 10, y: 10, dir: 'e' as Dir };
  it('in der Nähe ein Schritt näher an die Figur nie, weg von ihr schon; weit weg rollt es frei', () => {
    expect(mayRoll([4, 10], [5, 10], me)).toBe(false);
    expect(mayRoll([1, 10], [2, 10], { ...me, x: 12 })).toBe(true); // danach noch 10 Felder weg
    expect(mayRoll([5, 10], [6, 10], { ...me, x: 12 })).toBe(false); // danach nur noch 6 weg: zu nah
    expect(mayRoll([5, 10], [4, 10], me)).toBe(true);
    expect(mayRoll([14, 13], [14, 12], me)).toBe(false); // schräg vorn, aber näher
    expect(mayRoll([14, 12], [15, 12], me)).toBe(true);
  });
  it('auf die Rückseite der Figur nie, auch nicht weg von ihr; ist sie nah, rollt nichts', () => {
    expect(behind([8, 10], me)).toBe(true);
    expect(behind([12, 10], me)).toBe(false);
    expect(behind([4, 10], me)).toBe(false); // weiter als `CALM.behind` zählt nicht mehr als „dahinter“
    expect(mayRoll([7, 13], [7, 14], me)).toBe(false); // hinten, wenn auch weiter weg
    expect(mayRoll([12, 12], [12, 13], me)).toBe(false); // zu nah: es wartet
    expect(CALM.still).toBeGreaterThanOrEqual(2);
  });

  it('tausend Takte mit einer umherlaufenden Figur: der Roller kommt nie näher als `far` und steht nie neu hinter ihr', () => {
    const bad: string[] = [];
    let rolls = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const r = rng(seed);
      const s = state(12, 4, 's');
      for (let t = 0; t < 1000; t++) {
        // die Figur geht ab und zu einen Schritt oder dreht sich (nie auf ein Wesen)
        if (r() < 0.3) {
          const d = (['n', 'e', 's', 'w'] as const)[Math.floor(r() * 4)]!;
          const [nx, ny] = [s.player.x + DIRS[d][0], s.player.y + DIRS[d][1]];
          s.player.dir = d;
          const taken = PLANS.some((b) =>
            cellsNow(b, beingsOf(s.packs, 'test')).some(([x, y]) => x === nx && y === ny),
          );
          if (nx >= 0 && nx < SIZE && ny >= 0 && ny < SIZE && !taken) [s.player.x, s.player.y] = [nx, ny];
        }
        const before = rollerAt(s);
        tick(s);
        const after = rollerAt(s);
        if (before[0] === after[0] && before[1] === after[1]) continue;
        rolls++;
        const d0 = Math.hypot(before[0] - s.player.x, before[1] - s.player.y);
        const d1 = Math.hypot(after[0] - s.player.x, after[1] - s.player.y);
        if (d1 < d0 && d1 < CALM.far)
          bad.push(
            `Seed ${seed}, Takt ${t}: näher (${before.join(',')} → ${after.join(',')}, Figur ${s.player.x},${s.player.y})`,
          );
        if (behind(after, s.player)) bad.push(`Seed ${seed}, Takt ${t}: hinter die Figur (${after.join(',')})`);
        if (Math.max(Math.abs(before[0] - s.player.x), Math.abs(before[1] - s.player.y)) <= CALM.still)
          bad.push(`Seed ${seed}, Takt ${t}: rollte, obwohl die Figur nah war`);
      }
    }
    expect(bad).toEqual([]);
    expect(rolls).toBeGreaterThan(50); // es rollt wirklich
  });

  it('der Schläfer bewegt sich nie, und keins verlässt seine Bahn', () => {
    const s = state(1, 1);
    for (let t = 0; t < 600; t++) tick(s);
    expect(cellsNow(PLANS[1]!, beingsOf(s.packs, 'test'))).toEqual([[15, 15]]);
    expect(LANE.some(([x, y]) => x === rollerAt(s)[0] && y === rollerAt(s)[1])).toBe(true);
  });

  it('rollt nie im Takt: die Abstände zwischen zwei Feldern wechseln (fest, ohne Uhr)', () => {
    const s = state(19, 0, 'n');
    const at: number[] = [];
    let last = rollerAt(s);
    for (let t = 0; t < 2000; t++) {
      tick(s);
      const now = rollerAt(s);
      if (now[0] !== last[0]) at.push(s.tick);
      last = now;
    }
    const gaps = new Set(at.slice(1).map((t, i) => t - at[i]!));
    expect(gaps.size).toBeGreaterThanOrEqual(3);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(12);
  });
});

describe('Wesen drinnen: antworten (#234 P9)', () => {
  it('Hineinlaufen: das Wesen antwortet, die Figur bleibt stehen und schaut es an', () => {
    const s = state(15, 16, 'e');
    const { hit, events } = bump(s, 'n');
    expect(hit).toBe(true);
    expect(s.player).toMatchObject({ x: 15, y: 16, dir: 'n' });
    expect(events).toEqual([{ type: 'innenwesen', x: 15, y: 15, who: 'schlaefer', act: 'antwort' }]);
    expect(beingsOf(s.packs, 'test').said.schlaefer).toBe(0);
  });

  it('einmal je Annäherung: wer weiter drückt, hört nichts mehr; nach einem Schritt weg antwortet es wieder', () => {
    const s = state(15, 16, 'n');
    const events: GameEvent[] = [];
    for (let i = 0; i < 30; i++) {
      bump(s, 'n', events);
      tick(s, events);
    }
    expect(events.filter((e) => e.type === 'innenwesen' && e.act === 'antwort')).toHaveLength(1);
    s.player.y = 17; // ein Schritt weg
    tick(s, events);
    s.player.y = 16;
    bump(s, 'n', events);
    expect(events.filter((e) => e.type === 'innenwesen' && e.act === 'antwort')).toHaveLength(2);
  });

  it('kein Wesen dort, im Fahrzeug, per Antippen oder draußen: nichts', () => {
    expect(bump(state(5, 5), 'n').hit).toBe(false);
    expect(beingsMeet(BEINGS, state(15, 16), world, { type: 'move', dir: 'n', tap: true }, [])).toBe(false);
    expect(beingsMeet(BEINGS, state(15, 16, 'n', { ride: {} as never }), world, { type: 'move', dir: 'n' }, [])).toBe(
      false,
    );
    expect(bump(state(-2, 15), 'e').hit).toBe(false);
  });
});

describe('Wesen drinnen: von selbst höchstens einmal je Besuch (#234 P9)', () => {
  it('nah genug: einmal „nah“, auch nach zehn Minuten nicht wieder; ein neuer Besuch darf wieder', () => {
    const s = state(15, 9, 's'); // 5 Schritte vor dem Schläfer (sein Nachbarfeld 15,14 ist 5 weit)
    const events: GameEvent[] = [];
    for (let t = 0; t < 6000; t++) tick(s, events);
    const nah = () => events.filter((e) => e.type === 'innenwesen' && e.act === 'nah');
    expect(nah()).toEqual([{ type: 'innenwesen', x: 15, y: 15, who: 'schlaefer', act: 'nah' }]);
    // weg und wieder her im selben Besuch: still
    s.player.y = 1;
    for (let t = 0; t < 100; t++) tick(s, events);
    s.player.y = 12;
    for (let t = 0; t < 100; t++) tick(s, events);
    expect(nah()).toHaveLength(1);
    // hinaus (eine andere Gegend), wieder hinein: ein neuer Besuch
    s.player.x = -3;
    tick(s, events);
    expect(beingsOf(s.packs, 'test').near).toEqual({});
    s.player.x = 15;
    tick(s, events);
    expect(nah()).toHaveLength(2);
  });

  it('zu weit, im Schlaf oder um die Wand herum zu weit: nichts', () => {
    const far = state(15, 8, 's');
    expect(tick(far)).toEqual([]);
    const sleeping = state(15, 13, 's', { sleeping: true });
    expect(tick(sleeping)).toEqual([]);
  });
});

describe('Wesen drinnen: Spielstand und Haken (#234 P9)', () => {
  it('fehlender oder kaputter Zustand gilt als leer; geschrieben wird nur das Eigene des Pakets', () => {
    for (const bad of [undefined, null, 3, 'x', { wesen: 1 }, { wesen: { roll: 2, quiet: 'a' } }])
      expect(beingsOf({ test: bad }, 'test')).toEqual({ roll: {}, said: {}, quiet: [], near: {} });
    const s = state(15, 16, 'n', { packs: { test: { anderes: 7 }, fremd: 1 } });
    bump(s, 'n');
    expect(s.packs.fremd).toBe(1);
    expect((s.packs.test as { anderes: number }).anderes).toBe(7);
  });

  it('der Zustand wird ersetzt, nie verändert (alte Zustände bleiben gültig)', () => {
    const s = state(15, 16, 'n');
    const before = s.packs;
    bump(s, 'n');
    expect(before).toEqual({});
  });

  it('withBeings: erst Tür, Treppen und Raus, dann die Wesen; der Takt ruft beide', () => {
    const calls: string[] = [];
    const base: InsideRules = {
      meet: () => (calls.push('meet'), false),
      raus: () => (calls.push('raus'), true),
      tick: () => void calls.push('tick'),
    };
    const rules = withBeings(base, BEINGS);
    const s = state(15, 16, 'n');
    const events: GameEvent[] = [];
    expect(rules.meet(s, world, { type: 'move', dir: 'n' }, events)).toBe(true);
    expect(rules.raus(s, world, events)).toBe(true);
    rules.tick!(s, world, events);
    expect(calls).toEqual(['meet', 'raus', 'tick']);
    expect(events.some((e) => e.type === 'innenwesen')).toBe(true);
  });

  it('fürs Bild: Mitte der Felder, von wo es rollte, seit wann es antwortet und sich meldete', () => {
    const s = state(15, 9, 's');
    for (let t = 0; t < 40; t++) tick(s);
    const shown = beingsShown(BEINGS, world, s.packs, s.tick);
    const roller = shown.find((b) => b.plan.id === 'roller')!;
    expect(roller.x).toBeGreaterThan(3);
    expect(roller.from).toEqual([roller.x - 1, 10]);
    expect(shown.find((b) => b.plan.id === 'schlaefer')).toMatchObject({ x: 15, y: 15, near: 1 });
  });
});

// Review P9: Der Takt (`State.tick`) steht nicht im Spielstand und beginnt nach dem Laden bei 0, der Zustand der Wesen
// aber liegt im Spielstand. Takte aus einem früheren Laden gelten als vorbei
describe('Wesen drinnen nach dem Laden und beim Gleiten (#234 P9 Review)', () => {
  const OLD = 50000;
  const loaded = (x: number, y: number) =>
    state(x, y, 's', {
      packs: {
        test: {
          wesen: {
            roll: { roller: { i: 2, p: 1, d: 1, at: OLD } },
            said: { roller: OLD, schlaefer: OLD },
            quiet: [],
            near: { schlaefer: OLD },
          },
        },
      },
    });

  it('ein Takt aus einem früheren Laden gilt als vorbei; Frisches bleibt dasselbe Objekt', () => {
    const st = beingsOf(loaded(15, 2).packs, 'test');
    expect(freshened(st, 0)).toEqual({ roll: { roller: { i: 2, p: 2, d: 1, at: 0 } }, said: {}, quiet: [], near: {} });
    expect(freshened(st, OLD)).toBe(st);
    expect(beingsOf(loaded(15, 2).packs, 'test', 0).said).toEqual({});
  });

  it('nach dem Laden rollt der Skarabäus binnen `every + spread` Takten wieder, und das Bild zeigt ihn, wo die Regeln ihn sehen', () => {
    const s = loaded(15, 2); // weit weg von der Bahn
    const kind = BEINGS.kinds.roller!.roll!;
    const shown = () => beingsShown(BEINGS, world, s.packs, s.tick).find((b) => b.plan.id === 'roller')!;
    // vor dem ersten Takt: im Bild auf seinem Feld (kein Gleiten vom alten Feld), wie in den Regeln
    expect([shown().x, shown().y]).toEqual(LANE[2]);
    expect(shown().from).toEqual(LANE[2]);
    let moved = -1;
    for (let t = 0; t <= kind.every + kind.spread + 1 && moved < 0; t++) {
      tick(s);
      if (rollerAt(s)[0] !== LANE[2]![0]) moved = s.tick;
    }
    expect(moved).toBeGreaterThan(0);
    expect(moved).toBeLessThanOrEqual(kind.every + kind.spread);
    const b = shown();
    expect([b.x, b.y]).toEqual(rollerAt(s));
  });

  it('nach dem Laden drinnen rieselt der Sand beim ersten Besuch wieder, und Hineinlaufen antwortet gleich', () => {
    const s = loaded(15, 12); // drei Felder vor dem Schläfer
    const events = tick(s);
    expect(events).toContainEqual({ type: 'innenwesen', x: 15, y: 15, who: 'schlaefer', act: 'nah' });
    s.player.y = 14;
    expect(bump(s, 's').events.filter((e) => e.type === 'innenwesen' && e.act === 'antwort')).toHaveLength(1);
  });

  it('gleich nach dem Rollen hält es sein altes Feld (es gleitet im Bild noch dort): Hineinlaufen antwortet', () => {
    const s = state(15, 2, 's');
    let t = 0;
    while (rollerAt(s)[0] === LANE[0]![0] && t++ < 100) tick(s);
    const [x, y] = LANE[0]!;
    expect(rollerAt(s)).toEqual(LANE[1]);
    expect(cellsHeld(PLANS[0]!, beingsOf(s.packs, 'test'), s.tick)).toEqual([LANE[1], LANE[0]]);
    // die Figur steht links neben dem alten Feld (die Regeln ließen sie so nah nicht rollen; hier gesetzt)
    s.player = { x: x - 1, y, dir: 'e' };
    const { hit, events } = bump(s, 'e');
    expect(hit).toBe(true);
    expect(events).toContainEqual({ type: 'innenwesen', x, y, who: 'roller', act: 'antwort' });
    // nach dem Gleiten ist das alte Feld frei
    const later = state(15, 2, 's', { packs: s.packs, tick: s.tick + ROLL_SLIDE });
    expect(cellsHeld(PLANS[0]!, beingsOf(later.packs, 'test'), later.tick)).toEqual([LANE[1]]);
  });
});

describe('Wesen drinnen, über die die Figur hinweggeht (`steppedOn`, #255 X3c)', () => {
  // ein Fisch unter dem Boden mit einer Bahn quer durch den Raum und ein Zapfen über einem Feld
  const UNDER_LANE: Point[] = [4, 5, 6, 7, 8, 9, 10, 11].map((x) => [x, 5] as Point);
  const UNDER: Beings = {
    pack: 'unter',
    realm: 'raum' as never,
    kinds: {
      fisch: { answer: 20, roll: { every: 12, spread: 8 }, steppedOn: true },
      zapfen: { answer: 15, steppedOn: true },
    },
    of: () => [
      { id: 'fisch', kind: 'fisch', cells: [UNDER_LANE[0]!], dir: 'e', lane: UNDER_LANE },
      { id: 'zapfen', kind: 'zapfen', cells: [[15, 15]], dir: 'n' },
    ],
  };
  const t = (s: State, events: GameEvent[] = []) => {
    s.tick++;
    beingsTick(UNDER, s, world, events);
    return events;
  };

  it('hineinlaufen hält nicht an: Die Figur geht auf das Feld (kein Treffer)', () => {
    const s = state(15, 16, 'n');
    expect(beingsMeet(UNDER, s, world, { type: 'move', dir: 'n' }, [])).toBe(false);
    s.player = { x: 3, y: 5, dir: 'e' };
    expect(beingsMeet(UNDER, s, world, { type: 'move', dir: 'e' }, [])).toBe(false);
  });

  it('auf seinem Feld antwortet es einmal; stehen bleiben still; herunter und wieder hinauf: neu', () => {
    const s = state(15, 15, 'n');
    expect(t(s)).toEqual([{ type: 'innenwesen', x: 15, y: 15, who: 'zapfen', act: 'antwort' }]);
    for (let i = 0; i < 30; i++) expect(t(s)).toEqual([]);
    s.player.y = 16;
    expect(t(s)).toEqual([]);
    s.player.y = 15;
    expect(t(s)).toHaveLength(1);
    expect(beingsOf(s.packs, 'unter').said.zapfen).toBe(s.tick);
  });

  it('es rollt nie unter die Figur und nie auf sie zu, auch nicht, während sie über die Bahn geht', () => {
    const fisch = UNDER.of(world)[0]!;
    for (const x of [6, 8, 10]) {
      const s = state(x, 5, 'n');
      for (let i = 0; i < 400; i++) {
        const before = cellsNow(fisch, beingsOf(s.packs, 'unter'))[0]!;
        t(s);
        const after = cellsNow(fisch, beingsOf(s.packs, 'unter'))[0]!;
        expect(after[0] === s.player.x && after[1] === s.player.y).toBe(false);
        const d0 = Math.abs(before[0] - x);
        const d1 = Math.abs(after[0] - x);
        if (d1 < d0) expect(d1).toBeGreaterThanOrEqual(CALM.far);
      }
    }
  });

  it('ohne `steppedOn` bleibt alles wie bisher: Hineinlaufen trifft, Darauf-Stehen gibt es nicht', () => {
    const s = state(15, 14, 's');
    expect(bump(s, 's').hit).toBe(true);
    expect(BEINGS.kinds.schlaefer?.steppedOn).toBeUndefined();
  });
});

describe('Wesen drinnen, die vorausgehen (`lead`, #255 X7b)', () => {
  // Halte auf einer Geraden nach Norden (y kleiner), je 6 Felder auseinander; die Figur kommt von Süden
  const HALTE: Point[] = [
    [10, 16],
    [10, 10],
    [10, 4],
  ];
  const LEAD: Beings = {
    pack: 'test',
    realm: 'raum' as never,
    kinds: { licht: { answer: 10, steppedOn: true, lead: { near: 3 } } },
    of: () => [{ id: 'licht', kind: 'licht', cells: [HALTE[0]!], dir: 'n', lane: HALTE }],
  };
  const at = (s: State) => beingsOf(s.packs, 'test').roll['licht']?.i ?? 0;
  const run = (s: State) => {
    s.tick++;
    beingsTick(LEAD, s, world, []);
    return at(s);
  };

  it('wartet, bis die Figur auf `near` Schritte da ist; dann zum nächsten Halt, am letzten bleibt es', () => {
    const s = state(10, 20, 'n');
    expect(run(s)).toBe(0); // vier Schritte weg: es wartet
    s.player = { ...s.player, y: 19 };
    expect(run(s)).toBe(1); // drei Schritte: es geht voraus
    expect(run(s)).toBe(1); // und wartet am neuen Halt
    s.player = { ...s.player, y: 12 };
    expect(run(s)).toBe(2);
    s.player = { ...s.player, y: 5 };
    expect(run(s)).toBe(2); // am letzten Halt wartet es
  });

  it('nie zurück, nie zur Figur hin: Steht sie jenseits des nächsten Halts, wartet es', () => {
    const s = state(10, 8, 's'); // die Figur steht schon oben und schaut zurück
    for (let i = 0; i < 5; i++) expect(run(s)).toBe(0);
    const t = state(10, 14, 'n');
    expect(run(t)).toBe(1);
    t.player = { ...t.player, y: 17, dir: 's' };
    for (let i = 0; i < 5; i++) expect(run(t)).toBe(1); // nie zurück
  });

  it('verlässt die Figur den Ort, wartet es beim nächsten Besuch wieder am ersten Halt', () => {
    const s = state(10, 15, 'n');
    expect(run(s)).toBe(1);
    s.player = { ...s.player, x: -3 };
    expect(run(s)).toBe(0);
    expect(beingsOf(s.packs, 'test').roll).toEqual({});
  });
});
