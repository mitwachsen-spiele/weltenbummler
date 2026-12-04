// Pünktchen und das Ereignis (#96, Aufgabe 5, Plan docs/games/lavawelt.md): wann er kommt (alle Arten samt Wolken
// getroffen, beim Einschlafen in jedem Bett, am Abend schlafend bis zum neuen Spieltag), wo er sitzt (warmer Stein am
// Bett des Aufwachens: Lichtung, Schneebett, Grottenbett, Wolkenbett; nie auf Glitzis Kissen), „Komm mit“ und
// Schnarchen, Glitzi fliegt Kind und Pünktchen (auf seinem Hals) vom Bett zum Vorfeld des Lavators, Pünktchen klopft
// dreimal, die Plattenreihe legt sich bis zur Torplatte, die Glutkaskade erkaltet, das Tor geht auf; nie auf Gleis,
// Torplatte, Plattform oder Lava; ohne Schalter passiert nichts. Reine Regeln über `step` mit den Paketen wie im Spiel
// (Eis-Welt, Grotte, Wolkenwelt, Fahr-Engine, Lava-Welt), Welten je Seed einmal. Hier im Kern, weil es zwei Pakete
// zusammen prüft (Lava-Welt und Glitzi aus der Wolkenwelt; Pakete importieren einander nicht, auch in Tests nicht).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  GATES,
  REGIONS,
  animalId,
  keyOf,
  regionAnimalList,
  type Point,
  type RegionId,
} from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../lib/games/front';
import { rowOf } from './mitwachsen-bay';
import { HEAVE_END } from './mitwachsen-guide';
import type { Heralded } from './mitwachsen-herald';
import { lavaWanted } from './mitwachsen-pack';
import { stageOf } from './mitwachsen-ride-save';
import { withPillion } from './mitwachsen-ride-view';
import { initialState, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { lageOf, leadTicks } from './mitwachsen-turn-pace';
import { canStep, createWorld, standHeight, type World } from './mitwachsen-world';
import { BAHN_PACK, BUILT, EIS_PACK, FAHRT_PACK, HOEHLE_PACK, LAVA_PACK, WOLKEN_PACK } from './test-worlds';
import { DRACHE, cushionOf, saddled } from './worlds/wolken/mitwachsen-drache';
import { FLIGHT_ID, NECK, flightBodies } from './worlds/wolken/mitwachsen-flight-look';
import { drache, feastDue, lavaRoute, lavaTrip } from './worlds/wolken/mitwachsen-flight';
import { OPEN, OPEN_TICKS, PUFF_GAP, glutAjar } from './worlds/lava/mitwachsen-glut';
import {
  ROW,
  dawnLava,
  plattenOf,
  punktBett,
  punktOf,
  withPlatten,
  withPunkt,
  withPunktBett,
} from './worlds/lava/mitwachsen-lava-save';
import { lacks, punktBodies, punktFx } from './worlds/lava/mitwachsen-puenktchen-look';
import {
  BEDS,
  NEAR_ROW,
  PLATE_GAP,
  PUNKT,
  STONE,
  TAPS,
  atApron,
  cushionAt,
  punktStep,
  punktWanted,
  rowAt,
  stoneOf,
} from './worlds/lava/mitwachsen-puenktchen';

const RULES = [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, FAHRT_PACK, LAVA_PACK];
const TICK: Cmd = { type: 'tick' };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const AT = { now: 0, frac: 1, reduced: false, lit: false };

const built = new Map<number, World>();
/** Welt eines Seeds mit Eis-Welt, Grotte (Gleis ganz gebaut), Wolkenwelt und Lava-Welt bei eingeschaltetem Schalter */
function worldFor(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryLive('lava');
  const w = createWorld(seed, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK, LAVA_PACK], BUILT);
  built.set(seed, w);
  return w;
}

beforeEach(() => tryLive('lava'));
afterEach(() => tryLive('lava', false));

/** Alle Arten von Lichtung, Eis-Welt, Höhlenwelt und Wolkenwelt getroffen */
const ALL_MET = REGIONS.filter((r) => BEDS.includes(r.id)).flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
const OPEN_GATES = ['eis', 'hoehle', 'wolken'] as const;
/** Glitzi ist Begleiter (nach dem Glitzerfeuer) und liegt am Bett `realm` */
const glitziAt = (realm: RegionId): Record<string, unknown> => ({
  fahrt: { wolken: { stage: 'offen' } },
  wolken: { bett: realm },
});

type Run = { s: State; events: GameEvent[] };
function run(s: State, w: World, cmds: readonly Cmd[]): Run {
  const events: GameEvent[] = [];
  for (const c of cmds) {
    const r = step(s, w, c, undefined, undefined, RULES);
    s = r.state;
    events.push(...r.events);
  }
  return { s, events };
}
const punkt = (s: State) => s.animals.find((a) => a.id === PUNKT);
const heralds = (events: GameEvent[]) => events.flatMap((e) => (e.type === 'herald' && e.id === PUNKT ? [e.what] : []));

/** Wach neben dem Bett der Gegend `realm`, alle Arten getroffen, Glitzi Begleiter dort, Pakete `packs` */
function awake(w: World, realm: RegionId, packs: Record<string, unknown> = {}, met = ALL_MET): State {
  const s0 = initialState(w, { openGates: [...OPEN_GATES], met: [...met], packs: { ...glitziAt(realm), ...packs } });
  const [bx, by] = w.homes[realm].bed;
  return run({ ...s0, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }]).s;
}

/** Einschlafen: zum Bett schauen und schlafen gehen (`late`: zur „ins Bett“-Zeit), dann so lange warten, bis eine Taste weckt */
function sleepThere(s: State, w: World, late = false, wait = 40): Run {
  const bed = w.homes[w.realm(s.player.x, s.player.y)].bed;
  const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
    ([, [dx, dy]]) => s.player.x + dx === bed[0] && s.player.y + dy === bed[1],
  )?.[0];
  return run({ ...s, late, player: { ...s.player, dir: dir ?? s.player.dir } }, w, [
    { type: 'action' },
    ...ticks(wait),
  ]);
}
/** Aufwachen (eine Taste) und zwei Takte */
const wake = (s: State, w: World) => run({ ...s, late: false }, w, [{ type: 'move', dir: 's' }, ...ticks(2)]);

/** Die Figur steht auf einem freien Nachbarfeld von `p` und schaut dorthin; null, wenn keins frei ist */
function beside(s: State, w: World, p: Point): State | null {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [p[0] - dx, p[1] - dy];
    if (standHeight(w, s.openGates, x, y) === null || s.animals.some((a) => a.x === x && a.y === y)) continue;
    if (w.cell(x, y).deco === 'bed' || !canStep(w, s.openGates, x, y, ...p)) continue;
    return { ...s, player: { x, y, dir } };
  }
  return null;
}
/** In Pünktchen hineinlaufen */
function into(s: State, w: World): Run {
  const d = punkt(s)!;
  const near = beside(s, w, [d.x, d.y])!;
  return run(near, w, [{ type: 'move', dir: near.player.dir }, ...ticks(1)]);
}
/** Wo Pünktchen nie steht: Torplatte, Gleis, Plattform, Lava (kein Stand) */
const wrongField = (s: State, w: World): string | null => {
  const d = punkt(s);
  if (!d) return null;
  const c = w.cell(d.x, d.y);
  if (c.plate || c.rail || c.portal || standHeight(w, s.openGates, d.x, d.y) === null) return key([d.x, d.y]);
  return null;
};

/** Fällig gemacht am Bett `realm`, aufgewacht: Pünktchen sitzt am Stein */
function due(w: World, realm: RegionId): Run {
  const night = sleepThere(awake(w, realm), w);
  return wake(night.s, w);
}

/** Einsteigen bei Glitzi (neuer Druck zum Sattel) und fliegen, bis die Figur ausgestiegen ist; prüft je Takt `each` */
function fly(s: State, w: World, each?: (s: State) => void): Run {
  const seat = cushionOf(w, (s.packs.wolken as { bett: RegionId }).bett)!;
  const near = beside(s, w, seat)!;
  const r = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
  const all = [...r.events];
  let cur = r.s;
  for (let i = 0; i < 400 && (cur.ride || i === 0); i++) {
    const t = run(cur, w, [TICK]);
    cur = t.s;
    each?.(cur);
    all.push(...t.events);
  }
  return { s: cur, events: all };
}

describe('Pünktchen: Spielstand', () => {
  it('liest und schreibt `packs.lava` ohne neues Format; kaputte Einträge fallen weg, andere Felder bleiben', () => {
    expect(punktOf({})).toBeUndefined();
    expect(punktOf({ lava: { punkt: { stage: 'quatsch' } } })).toBeUndefined();
    expect(punktOf({ lava: 'kaputt' })).toBeUndefined();
    const p = withPunktBett(withPunkt({ lava: { bruecken: ['a'] } }, { stage: 'faellig', schlaeft: true }), 'eis');
    expect(p).toEqual({ lava: { bruecken: ['a'], punkt: { stage: 'faellig', schlaeft: true }, bett: 'eis' } });
    expect(punktOf(p)).toEqual({ stage: 'faellig', schlaeft: true });
    expect(punktBett(p)).toBe('eis');
    expect(punktBett({ lava: { bett: 'mond' } })).toBeUndefined();
    expect(plattenOf({})).toBe(0);
    expect(plattenOf(withPlatten({}, 99))).toBe(ROW);
    expect(plattenOf({ lava: { platten: 2.5 } })).toBe(0);
    // ein neuer Spieltag weckt ihn, sonst bleibt alles, wie es ist
    expect(punktOf(dawnLava(p))).toEqual({ stage: 'faellig' });
    const awakeOne = withPunkt({}, { stage: 'bereit' });
    expect(dawnLava(awakeOne)).toBe(awakeOne);
  });
});

describe('Pünktchen: Schlüssel und Auslöser', () => {
  it('nur mit Schalter ist er der Schlüssel des Lavators (nach der Wolkenwelt); ohne bleibt es zu', () => {
    expect(keyOf('lava')).toBe('salamander');
    expect(GATES.find((g) => g.id === 'lava')!.opens).toEqual({ key: 'salamander', after: 'wolken' });
    tryLive('lava', false);
    expect(keyOf('lava')).toBeUndefined();
    expect(lavaWanted({ openGates: [...OPEN_GATES], met: ALL_MET })).toBe(false);
  });

  it('getroffen genügt, samt Wolkenwelt; das Wolkentor muss offen und das Lavator zu sein', () => {
    expect(punktWanted({ openGates: [...OPEN_GATES], met: ALL_MET })).toBe(true);
    expect(lavaWanted({ openGates: [...OPEN_GATES], met: ALL_MET })).toBe(true);
    const noCloud = ALL_MET.filter((id) => !id.startsWith('wolken:'));
    expect(punktWanted({ openGates: [...OPEN_GATES], met: noCloud })).toBe(false);
    expect(punktWanted({ openGates: ['eis', 'hoehle'], met: ALL_MET })).toBe(false);
    expect(punktWanted({ openGates: [...OPEN_GATES, 'lava'], met: ALL_MET })).toBe(false);
  });
});

describe('Pünktchen: am Bett', () => {
  it.each(BEDS)('Bett %s: fällig beim Einschlafen, fünf Pünktchen in der Nacht, am Morgen auf dem Stein', (realm) => {
    const w = worldFor(1);
    const night = sleepThere(awake(w, realm), w);
    expect(punktOf(night.s.packs)).toEqual({ stage: 'faellig' });
    expect(punktBett(night.s.packs)).toBe(realm);
    expect(heralds(night.events)).toContain('appear');
    expect(punkt(night.s)).toBeUndefined(); // nachts nur die Pünktchen auf dem Stein
    const stone = stoneOf(w, realm)!;
    const dots = punktBodies(night.s, w, AT).filter((b) => b.id.startsWith('lava:pünktchen'));
    expect(dots).toHaveLength(5);
    expect(dots.every((b) => Math.abs(b.x - stone[0]) < 0.5 && Math.abs(b.y - stone[1]) < 0.5)).toBe(true);
    // das Bett glüht nie: Kein Körper liegt auf dem Bett
    const [bx, by] = w.homes[realm].bed;
    expect(punktBodies(night.s, w, AT).some((b) => Math.round(b.x) === bx && Math.round(b.y) === by)).toBe(false);
    const morning = wake(night.s, w).s;
    const d = punkt(morning)!;
    expect(d).toBeDefined();
    expect(key([d.x, d.y])).toBe(key(stone));
    expect(d.nap).toBeUndefined();
    expect(w.realm(d.x, d.y)).toBe(realm);
    // nie auf Glitzis Kissen
    expect(key(stone)).not.toBe(key(cushionOf(w, realm)!));
  });

  it('Glitzis Kissen rechnet die Lava-Welt mit derselben Regel wie die Wolkenwelt (die Pakete importieren einander nicht)', () => {
    for (const seed of [1, 7, 42]) {
      const w = worldFor(seed);
      for (const realm of BEDS) expect(cushionAt(w, realm), `Seed ${seed} ${realm}`).toEqual(cushionOf(w, realm));
    }
  });

  it('der Stein liegt rechts neben dem Bett, ein Feld nach vorn, wenn dort Platz ist', () => {
    const w = worldFor(1);
    const [bx, by] = w.homes.lichtung.bed;
    const stone = stoneOf(w, 'lichtung')!;
    expect(Math.max(Math.abs(stone[0] - bx - STONE[0]), Math.abs(stone[1] - by - STONE[1]))).toBeLessThanOrEqual(2);
  });

  it('am Abend eingeschlafen: Er liegt schlafend auf dem Stein, schnarcht, und wacht am nächsten Spieltag auf', () => {
    const w = worldFor(1);
    const night = sleepThere(awake(w, 'lichtung'), w, true);
    expect(punktOf(night.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    const morning = wake(night.s, w).s;
    expect(punkt(morning)?.nap).toBe(true);
    const r = into(morning, w);
    expect(heralds(r.events)).toContain('snore');
    expect(punktOf(r.s.packs)?.stage).toBe('faellig');
    expect(lavaTrip(r.s)).toBe(false);
    const next = initialState(w, { openGates: [...OPEN_GATES], met: ALL_MET, packs: dawnLava(r.s.packs) });
    expect(punktOf(next.packs)).toEqual({ stage: 'faellig' });
  });

  it('wird es Abend, bevor das Kind ihn trifft, rollt er sich ein (gleich gespeichert)', () => {
    const w = worldFor(1);
    const morning = due(w, 'lichtung').s;
    const r = run({ ...morning, late: true }, w, ticks(2));
    expect(punktOf(r.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    expect(punkt(r.s)?.nap).toBe(true);
  });

  it('„Komm mit“: hineinlaufen leuchtet seine Punkte eins bis fünf (fünf Töne), Stufe `bereit` gleich gespeichert', () => {
    const w = worldFor(1);
    const r = into(due(w, 'lichtung').s, w);
    expect(punktOf(r.s.packs)).toEqual({ stage: 'bereit' });
    const wake = r.events.find((e) => e.type === 'herald' && e.id === PUNKT && e.what === 'wake');
    expect(wake && 'persist' in wake && wake.persist).toBe(true);
    const fx = punktFx({ type: 'herald', what: 'wake', id: PUNKT, x: 0, y: 0 })!;
    const rising = fx.score.filter(([, , wave]) => wave === 'sine').map(([f]) => f);
    expect(rising).toHaveLength(5);
    expect([...rising].sort((a, b) => a - b)).toEqual(rising);
    // seine Punkte über dem Rücken: erst einer, nach 1,5 s alle fünf
    const dots = (s: State) =>
      punktBodies(s, w, AT).filter((b) => b.id.startsWith('lava:punkt:') && b.id !== 'lava:punkt:hals');
    expect(dots(r.s).length).toBeLessThan(5);
    expect(dots(run(r.s, w, ticks(14)).s)).toHaveLength(5);
    expect(lavaTrip(r.s)).toBe(true);
  });

  it('ohne Schalter passiert beim Einschlafen nichts', () => {
    const w = worldFor(1);
    const s = awake(w, 'lichtung');
    tryLive('lava', false);
    const night = sleepThere(s, w);
    expect(punktOf(night.s.packs)).toBeUndefined();
    expect(heralds(night.events)).toEqual([]);
  });
});

describe('Pünktchen: Flug, Plattenreihe und Glutkaskade', () => {
  it.each(BEDS)('vom Bett %s: Glitzi fliegt beide zum Vorfeld, Platten, Kaskade, das Tor geht auf', (realm) => {
    const w = worldFor(1);
    const door = w.gates.get('lava')!;
    const bad: string[] = [];
    const watch = (s: State) => {
      const f = wrongField(s, w);
      if (f) bad.push(`Pünktchen auf ${f} (Takt ${s.tick})`);
    };
    const met = into(due(w, realm).s, w).s;
    expect(saddled(met)).toBe(true); // Glitzi liegt mit Sattel am Kissen
    const route = drache.route(w, met)!;
    expect(route).toBe(lavaRoute(w, realm));
    let pillion = false;
    const flown = fly(met, w, (s) => {
      watch(s);
      if (!s.ride) return;
      if (punkt(s)) bad.push('Pünktchen läuft im Flug');
      const bodies = [...flightBodies(s, w, AT), ...punktBodies(s, w, AT)];
      const seated = withPillion(bodies).find((b) => b.id === FLIGHT_ID);
      if (seated?.key.includes('+lava:punkt:hals')) pillion = true;
    });
    expect(pillion).toBe(true); // vorn auf Glitzis Hals
    expect(flown.s.ride).toBeUndefined();
    expect(atApron(flown.s, w)).toBe(true);
    const after = run(flown.s, w, ticks(2));
    expect(after.s.animals.some((a) => a.id === DRACHE)).toBe(true); // Glitzi steht als Wesen neben ihr
    expect(punkt(after.s)).toBeDefined();
    // er klopft dreimal, dann legen sich die Platten bis zur Torplatte
    let cur = after.s;
    const events = [...flown.events, ...after.events];
    for (let i = 0; i < 60; i++) {
      const t = run(cur, w, [TICK]);
      cur = t.s;
      events.push(...t.events);
      watch(cur);
    }
    expect(heralds(events).filter((x) => x === 'tap')).toHaveLength(3);
    expect(heralds(events).filter((x) => x === 'plate')).toHaveLength(ROW);
    expect(plattenOf(cur.packs)).toBe(ROW);
    const row = rowAt(w);
    expect(key([punkt(cur)!.x, punkt(cur)!.y])).toBe(key(row[0]!)); // neben der Torplatte, nie auf ihr
    expect(lacks(cur, 'lava')).toBeUndefined();
    // auf die Torplatte, still stehen: Die Kaskade erkaltet, das Tor geht auf
    const plate = [door.mid[0] - door.out[0] * 2, door.mid[1] - door.out[1] * 2] as const;
    expect(w.cell(...plate).plate).toBe('lava');
    let on: State = { ...cur, player: { x: plate[0], y: plate[1], dir: 'n' }, still: 0 };
    const lead = leadTicks(lageOf(door.out));
    const all: GameEvent[] = [];
    let ajar = 0;
    for (let i = 0; i < OPEN_TICKS + lead + OPEN + HEAVE_END + 6; i++) {
      const t = run(on, w, [TICK]);
      on = t.s;
      all.push(...t.events);
      ajar = Math.max(ajar, glutAjar(on, false)?.[1] ?? 0);
      watch(on);
    }
    expect(on.openGates).toContain('lava');
    expect(punktOf(on.packs)?.stage).toBe('offen');
    expect(all.some((e) => e.type === 'gate' && e.id === 'lava')).toBe(true);
    expect(ajar).toBe(1);
    expect(heralds(all)).toEqual(expect.arrayContaining(['arrive', 'cool', 'board']));
    expect(punkt(on)).toBeUndefined(); // er tappst durch das Tor in seine Welt
    expect(on.heave).toBeUndefined();
    expect(bad).toEqual([]);
    // die Platten bleiben Weg der Welt, auch offen
    expect(punktBodies(on, w, AT).filter((b) => b.id.startsWith('lava:platte'))).toHaveLength(ROW);
    // danach fliegt Glitzi wieder von Bett zu Bett
    expect(lavaTrip(on)).toBe(false);
  });

  it('die Plattenreihe liegt auf freien, ebenen Feldern der Lichtung neben dem Weg, die erste neben der Torplatte', () => {
    const bad: string[] = [];
    for (const seed of [1, 7, 42, 2026, 123456]) {
      const w = worldFor(seed);
      const g = w.gates.get('lava')!;
      const row = rowOf(g);
      for (const [x, y] of row) {
        const c = w.cell(x, y);
        if (c.region !== 'lichtung' || c.solid || c.h !== 1 || c.deco || c.plate || c.rail)
          bad.push(`Seed ${seed}: ${x},${y} ${c.region} ${c.ground} ${c.deco} h${c.h}`);
      }
      const [x0, y0] = row[0]!;
      const nextToPlate = Object.values(DIRS).some(([dx, dy]) => w.cell(x0 + dx, y0 + dy).plate === 'lava');
      if (!nextToPlate) bad.push(`Seed ${seed}: erste Platte nicht neben der Torplatte`);
      const r = lavaRoute(w, 'lichtung');
      if (!r) bad.push(`Seed ${seed}: kein Flug`);
      else if (r.path.some(([px, py]) => w.cell(px, py).plate)) bad.push(`Seed ${seed}: Flug über eine Torplatte`);
    }
    expect(bad).toEqual([]);
  });

  it('der Platz auf Glitzis Hals liegt vor der Figur im Sattel', () => {
    expect(NECK.f).toBeGreaterThan(0.2);
    expect(NECK.scale).toBeLessThan(0.6);
  });

  it('was dem Lavator fehlt: erst eine nicht getroffene Art, dann Pünktchen, bis er bereit ist und die Reihe liegt', () => {
    const base = { openGates: [...OPEN_GATES], met: ALL_MET, packs: {} as Record<string, unknown> };
    expect(lacks({ ...base, met: [] }, 'lava')).toBe(REGIONS[0].animals[0]!.species);
    expect(lacks(base, 'lava')).toBe('salamander');
    expect(lacks({ ...base, packs: withPunkt({}, { stage: 'bereit' }) }, 'lava')).toBe('salamander');
    expect(lacks({ ...base, packs: withPlatten(withPunkt({}, { stage: 'bereit' }), ROW) }, 'lava')).toBeUndefined();
    expect(lacks(base, 'wolken')).toBeUndefined();
    tryLive('lava', false);
    expect(lacks(base, 'lava')).toBeUndefined();
  });
});

/** Ein Takt nach dem anderen; je Takt die Ereignisse mit dem Takt, an dem sie kamen */
function tickRun(s: State, w: World, n: number, each?: (s: State) => void) {
  const log: { tick: number; e: GameEvent }[] = [];
  for (let i = 0; i < n; i++) {
    const r = run(s, w, [TICK]);
    s = r.s;
    for (const e of r.events) log.push({ tick: s.tick, e });
    each?.(s);
  }
  return { s, log };
}
const whats = <T extends { e: GameEvent }>(log: T[], what: string) =>
  log.filter(({ e }) => e.type === 'herald' && e.id === PUNKT && e.what === what);
/** Ein freies Feld der Lichtung am Vorfeld (nah an der Reihe, nicht auf ihr, kein Gleis, keine Torplatte) */
function apronSpot(s: State, w: World): Point {
  const row = rowAt(w);
  const on = new Set(row.map(key));
  const end = row.at(-1)!;
  for (let r = 1; r < NEAR_ROW; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const [x, y] = [end[0] + dx, end[1] + dy];
        const c = w.cell(x, y);
        if (on.has(key([x, y])) || c.plate || c.rail || c.portal || c.deco || w.realm(x, y) !== 'lichtung') continue;
        if (standHeight(w, s.openGates, x, y) === null || s.animals.some((a) => a.x === x && a.y === y)) continue;
        if (atApron({ player: { x, y, dir: 's' } }, w)) return [x, y];
      }
  throw new Error('kein Feld am Vorfeld');
}
const goTo = (s: State, [x, y]: Point): State => ({ ...s, player: { x, y, dir: 's' } });
/** Bereit (nach „Komm mit“) am Lichtungsbett, `packs` dazu */
const ready = (w: World, packs: Record<string, unknown> = {}) => {
  const s = into(due(w, 'lichtung').s, w).s;
  return { ...s, packs: { ...s.packs, ...packs } };
};
/** Saturation (HSV) einer Farbe `#rrggbb` */
const saturation = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r!, g!, b!);
  return max ? (max - Math.min(r!, g!, b!)) / max : 0;
};

describe('Pünktchen: zu Fuß, Platz tauschen, Laden, Glutkaskade', () => {
  it('zu Fuß ans Vorfeld: Er kommt vom Stein neben die Figur, klopft dreimal, dann die ganze Reihe; nie auf falschem Feld', () => {
    const w = worldFor(1);
    const s = ready(w);
    const stone = stoneOf(w, 'lichtung')!;
    expect(key([punkt(s)!.x, punkt(s)!.y])).toBe(key(stone));
    const bad: string[] = [];
    const r = tickRun(goTo(s, apronSpot(s, w)), w, 60, (c) => {
      const f = wrongField(c, w);
      if (f) bad.push(f);
    });
    expect(whats(r.log, 'arrive')).toHaveLength(1);
    expect(whats(r.log, 'tap')).toHaveLength(TAPS);
    expect(whats(r.log, 'plate')).toHaveLength(ROW);
    expect(plattenOf(r.s.packs)).toBe(ROW);
    expect(key([punkt(r.s)!.x, punkt(r.s)!.y])).toBe(key(rowAt(w)[0]!));
    expect(bad).toEqual([]);
  });

  it('liegen schon drei Platten: kein neues Klopfen, die übrigen vier je `PLATE_GAP` Takte', () => {
    const w = worldFor(1);
    const s = ready(w, withPlatten({ lava: { punkt: { stage: 'bereit' }, bett: 'lichtung' } }, 3));
    const r = tickRun(goTo(s, apronSpot(s, w)), w, 40);
    expect(whats(r.log, 'tap')).toEqual([]);
    const plates = whats(r.log, 'plate');
    expect(plates.map(({ e }) => (e.type === 'herald' ? e.n : 0))).toEqual([4, 5, 6, 7]);
    const at = plates.map(({ tick }) => tick);
    expect(at.slice(1).map((t, i) => t - at[i]!)).toEqual([PLATE_GAP, PLATE_GAP, PLATE_GAP]);
  });

  it('weg vom Vorfeld und zurück: Er wartet; danach geht es mit der nächsten Platte weiter, eine je `PLATE_GAP`', () => {
    const w = worldFor(1);
    const s = ready(w);
    const spot = apronSpot(s, w);
    // bis drei Platten liegen
    let cur = goTo(s, spot);
    for (let i = 0; i < 80 && plattenOf(cur.packs) < 3; i++) cur = run(cur, w, [TICK]).s;
    expect(plattenOf(cur.packs)).toBe(3);
    // weg, ins Gletschertal
    const away = w.homes.eis.wake[0]!;
    const gone = tickRun(goTo(cur, away), w, 300);
    expect(atApron(gone.s, w)).toBe(false);
    expect(plattenOf(gone.s.packs)).toBe(3);
    expect((punkt(gone.s) as { since?: number } | undefined)?.since).toBeUndefined();
    // zurück: kein Klopfen, die nächste Platte, dann je `PLATE_GAP` eine, nie zwei auf einmal
    const back = tickRun(goTo(gone.s, spot), w, 40);
    expect(whats(back.log, 'tap')).toEqual([]);
    const plates = whats(back.log, 'plate');
    expect(plates.map(({ e }) => (e.type === 'herald' ? e.n : 0))).toEqual([4, 5, 6, 7]);
    const at = plates.map(({ tick }) => tick);
    expect(at[0]! - gone.s.tick).toBeGreaterThan(1);
    expect(at.slice(1).map((t, i) => t - at[i]!)).toEqual([PLATE_GAP, PLATE_GAP, PLATE_GAP]);
  });

  it('am Vorfeld in ihn gelaufen: Er tauscht den Platz, die Figur geht weiter', () => {
    const w = worldFor(1);
    const s = ready(w);
    const laid = tickRun(goTo(s, apronSpot(s, w)), w, 60).s;
    const d = punkt(laid)!;
    const near = beside(laid, w, [d.x, d.y])!;
    const was = [near.player.x, near.player.y] as const;
    const r = run(near, w, [{ type: 'move', dir: near.player.dir }]);
    expect(key([r.s.player.x, r.s.player.y])).toBe(key([d.x, d.y]));
    const moved = punkt(r.s)!;
    expect(key([moved.x, moved.y])).not.toBe(key([d.x, d.y]));
    if (!w.cell(...was).plate) expect(key([moved.x, moved.y])).toBe(key(was));
    expect(wrongField(r.s, w)).toBeNull();
  });

  it('nach dem Laden sitzt er am Stein des gemerkten Betts, auch wenn die Figur in einer anderen Gegend ist', () => {
    const w = worldFor(1);
    const night = sleepThere(awake(w, 'eis'), w);
    expect(punktBett(night.s.packs)).toBe('eis');
    const loaded = initialState(w, { openGates: [...OPEN_GATES], met: [...ALL_MET], packs: night.s.packs });
    const [bx, by] = w.homes.lichtung.bed;
    const r = wake({ ...loaded, player: { x: bx, y: by + 1, dir: 's' } }, w);
    expect(w.realm(r.s.player.x, r.s.player.y)).toBe('lichtung');
    const d = punkt(r.s)!;
    expect(w.realm(d.x, d.y)).toBe('eis');
    expect(key([d.x, d.y])).toBe(key(stoneOf(w, 'eis')!));
    expect(punktBett(r.s.packs)).toBe('eis');
  });

  it('gibt es keinen Flug zum Vorfeld, fliegt Glitzi von Bett zu Bett, und Pünktchen sitzt danach am Stein des neuen Betts', () => {
    const w = worldFor(1);
    const s = ready(w) as unknown as Heralded;
    // im Flug (Pünktchen auf Glitzis Hals) an ein anderes Bett gekommen
    const [bx, by] = w.homes.eis.bed;
    const flying: Heralded = {
      ...s,
      ride: { id: 'wolken' } as Heralded['ride'],
      player: { x: bx, y: by + 1, dir: 's' },
    };
    flying.animals = [...s.animals];
    punktStep(flying, w, 'tick', []);
    expect(flying.animals.some((a) => a.id === PUNKT)).toBe(false);
    expect(punktBett(flying.packs)).toBe('eis');
    const landed = { ...(flying as unknown as State), ride: undefined };
    const r = run(landed, w, ticks(2));
    expect(key([punkt(r.s)!.x, punkt(r.s)!.y])).toBe(key(stoneOf(w, 'eis')!));
  });

  it('jede Taste in der Glutkaskade: Die Figur hüpft, ein Extra-Dampfring höchstens alle `PUFF_GAP` Takte', () => {
    const w = worldFor(1);
    const door = w.gates.get('lava')!;
    const s = ready(w);
    let cur = tickRun(goTo(s, apronSpot(s, w)), w, 60).s;
    const plate = [door.mid[0] - door.out[0] * 2, door.mid[1] - door.out[1] * 2] as const;
    cur = { ...cur, player: { x: plate[0], y: plate[1], dir: 'n' }, still: 0 };
    for (let i = 0; i < 200 && cur.heave?.n !== 1; i++) cur = run(cur, w, [TICK]).s;
    expect(cur.heave).toMatchObject({ gate: 'lava', n: 1 });
    const hops: number[] = [];
    const puffs: number[] = [];
    for (let i = 0; i < 30; i++) {
      const r = run(cur, w, [{ type: 'move', dir: 'n' }, TICK]);
      cur = r.s;
      hops.push(...r.events.filter((e) => e.type === 'hop').map(() => cur.tick));
      for (const e of r.events) if (e.type === 'herald' && e.what === 'cool' && e.n === 2) puffs.push(cur.tick);
    }
    expect(hops).toHaveLength(30);
    expect(key([cur.player.x, cur.player.y])).toBe(key(plate)); // sie bleibt auf der Platte
    expect(puffs.length).toBeGreaterThanOrEqual(2);
    expect(puffs.slice(1).every((t, i) => t - puffs[i]! >= PUFF_GAP)).toBe(true);
  });
});

describe('Pünktchen: Bild', () => {
  const dotsOf = (s: State, w: World, at = AT) =>
    punktBodies(s, w, at).filter((b) => b.id.startsWith('lava:punkt:') && b.id !== 'lava:punkt:hals');

  it('beim Hinsetzen leuchten seine Punkte nicht (erst bei „Komm mit“ oder einem leisen Ruf)', () => {
    const w = worldFor(1);
    const morning = due(w, 'lichtung').s;
    expect(punkt(morning)).toBeDefined();
    expect(dotsOf(morning, w)).toEqual([]);
    expect(dotsOf(run(morning, w, ticks(40)).s, w)).toEqual([]);
    // auch nach dem Laden nicht
    const loaded = initialState(w, { openGates: [...OPEN_GATES], met: [...ALL_MET], packs: morning.packs });
    const sat = wake({ ...loaded, player: morning.player }, w).s;
    expect(punkt(sat)).toBeDefined();
    expect(dotsOf(sat, w)).toEqual([]);
  });

  it('bei reduzierter Bewegung leuchten alle fünf zugleich: nachts auf dem Stein und bei „Komm mit“', () => {
    const w = worldFor(1);
    const night = sleepThere(awake(w, 'lichtung'), w, false, 0).s;
    expect(night.sleeping).toBe(true);
    const stoneDots = (reduced: boolean) =>
      punktBodies(night, w, { ...AT, frac: 0, reduced }).filter((b) => b.id.startsWith('lava:pünktchen'));
    expect(stoneDots(false).length).toBeLessThan(5);
    expect(stoneDots(true)).toHaveLength(5);
    const komm = into(wake(run(night, w, ticks(40)).s, w).s, w).s;
    expect(dotsOf(komm, w, { ...AT, frac: 0 }).length).toBeLessThan(5);
    expect(dotsOf(komm, w, { ...AT, frac: 0, reduced: true })).toHaveLength(5);
  });

  it('was aufstiebt, ist nie Orange oder Gelb wie Funken: nur Weiß, Vanille, Honig oder weißer Dampf', () => {
    const all = ['appear', 'nap', 'snore', 'wake', 'call', 'arrive', 'tap', 'plate', 'cool', 'board'] as const;
    const colors = all.flatMap((what) =>
      [0, 1, 2].flatMap((n) => punktFx({ type: 'herald', what, id: PUNKT, x: 0, y: 0, n })?.burst ?? []),
    );
    expect(colors.length).toBeGreaterThan(0);
    for (const c of colors) expect(saturation(c), c).toBeLessThanOrEqual(0.5);
  });
});

describe('Pünktchen und Glitzis Fest', () => {
  it('Fest fällig und Pünktchen bereit am Wolkenbett: Glitzi fliegt zum Vorfeld, das Fest bleibt für später', () => {
    const w = worldFor(1);
    const cloud = REGIONS.find((r) => r.id === 'wolken')!;
    const garden = regionAnimalList(cloud).map(({ id, species }) => ({ id, species }));
    const packs = { ...glitziAt('wolken'), lava: { punkt: { stage: 'bereit' }, bett: 'wolken' } };
    const s0 = initialState(w, { openGates: [...OPEN_GATES], met: [...ALL_MET], packs, garden });
    const [bx, by] = w.homes.wolken.bed;
    const s = run({ ...s0, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }, ...ticks(2)]).s;
    expect(feastDue(s)).toBe(true);
    expect(lavaTrip(s)).toBe(true);
    expect(drache.feast!(s, w)).toBe(false);
    expect(drache.route(w, s)).toBe(lavaRoute(w, 'wolken'));
    let feast = false;
    const flown = fly(s, w, (c) => void (c.ride?.feast && (feast = true)));
    expect(feast).toBe(false);
    expect(flown.events.some((e) => e.type === 'ride' && e.what === 'feast')).toBe(false);
    expect(flown.s.ride).toBeUndefined();
    expect(atApron(flown.s, w)).toBe(true);
    expect(stageOf(flown.s.packs, 'wolken')).toBe('offen'); // noch kein Fest
    expect(feastDue(flown.s)).toBe(true); // es bleibt fällig
  });
});
