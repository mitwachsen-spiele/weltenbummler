// Pünktchen und das Ereignis (#96, Aufgaben 5 und 14, Plan docs/games/lavawelt.md): wann er kommt (alle Arten samt
// Wolken getroffen, beim Einschlafen in jedem Bett, am Abend schlafend bis zum neuen Spieltag), seit Aufgabe 14 („Mit
// dem Ballon zum Tor“): morgens steht der Glutballon neben dem Bett (Lichtung, Schneebett, Grottenbett, Wolkenbett; nie
// auf Glitzis Kissen), Glitzi sitzt auf dem Korbrand, der Ballon fliegt zum Vorfeld des Lavators, dort wartet
// Pünktchen, begrüßt das Kind, klopft dreimal, die Plattenreihe legt sich bis zur Torplatte, er hüpft voraus und wartet
// auf jeder Platte, die Glutkaskade erkaltet, das Tor geht auf; nie auf Gleis, Torplatte, Plattform oder Lava. Reine
// Regeln über `step` mit den Paketen wie im Spiel (Eis-Welt, Grotte, Wolkenwelt, Fahr-Engine, Lava-Welt), Welten je Seed
// einmal. Hier im Kern, weil es zwei Pakete zusammen prüft (Lava-Welt und Glitzi aus der Wolkenwelt; Pakete importieren
// einander nicht, auch in Tests nicht).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, animalId, keyOf, type Point, type RegionId } from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../lib/games/front';
import { rowOf } from './mitwachsen-bay';
import { HEAVE_END } from './mitwachsen-guide';
import { lavaWanted } from './mitwachsen-pack';
import { parked } from './mitwachsen-ride-kit';
import { ridden } from './mitwachsen-ride-save';
import type { Sighted } from './mitwachsen-sight';
import { initialState, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { lageOf, leadTicks } from './mitwachsen-turn-pace';
import { wayOut } from './mitwachsen-way-out';
import { canStep, createWorld, standHeight, type World } from './mitwachsen-world';
import { BAHN_PACK, BUILT, EIS_PACK, FAHRT_PACK, HOEHLE_PACK, LAVA_PACK, WOLKEN_PACK } from './test-worlds';
import { DRACHE, cushionOf, saddled } from './worlds/wolken/mitwachsen-drache';
import { rideTicks } from './worlds/fahrt/mitwachsen-ride-pace';
import { BALLON_SPEC, ballon, torRoute } from './worlds/lava/mitwachsen-ballon';
import { BALLON_ID, ballonBodies } from './worlds/lava/mitwachsen-ballon-look';
import { FRONT, torAsleep, torOn, torSight } from './worlds/lava/mitwachsen-ballon-tor';
import { OPEN, OPEN_TICKS, PUFF_GAP, glutAjar } from './worlds/lava/mitwachsen-glut';
import {
  ROW,
  ballonAtGate,
  dawnLava,
  plattenOf,
  punktBett,
  punktOf,
  withBallonAt,
  withPlatten,
  withPunkt,
  withPunktBett,
} from './worlds/lava/mitwachsen-lava-save';
import { lacks, punktBodies, punktFx } from './worlds/lava/mitwachsen-puenktchen-look';
import {
  BEDS,
  HOP_GAP,
  LEAD_NEAR,
  NEAR_ROW,
  PLATE_GAP,
  PUNKT,
  SEAT,
  TAPS,
  atApron,
  cushionAt,
  landAt,
  punktWanted,
  rowAt,
  seatAt,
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
/** Wo Pünktchen nie steht: Torplatte, Gleis, Plattform, Lava (kein Stand) */
const wrongField = (s: State, w: World): string | null => {
  const d = punkt(s);
  if (!d) return null;
  const c = w.cell(d.x, d.y);
  if (c.plate || c.rail || c.portal || standHeight(w, s.openGates, d.x, d.y) === null) return key([d.x, d.y]);
  return null;
};

/** Fällig gemacht am Bett `realm`, aufgewacht: Der Ballon steht neben dem Bett, Pünktchen wartet am Vorfeld */
function due(w: World, realm: RegionId): Run {
  const night = sleepThere(awake(w, realm), w);
  return wake(night.s, w);
}

/** Wo der Glutballon gerade steht (Sitz), wenn er nicht fährt */
const ballonAt = (s: State, w: World): Point | undefined => {
  const r = ballon.route(w, s);
  return r && parked(BALLON_SPEC, r, s, w)?.seat;
};

/** In den Ballon steigen (neuer Druck zum Korb) und fliegen, bis die Figur ausgestiegen ist; prüft je Takt `each` */
function fly(s: State, w: World, each?: (s: State) => void): Run {
  const seat = ballonAt(s, w)!;
  const near = beside(s, w, seat)!;
  const r = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
  const all = [...r.events];
  let cur = r.s;
  for (let i = 0; i < 1500 && (cur.ride || i === 0); i++) {
    const t = run(cur, w, [TICK]);
    cur = t.s;
    each?.(cur);
    all.push(...t.events);
  }
  return { s: cur, events: all };
}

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
/** Bereit (am Vorfeld begrüßt) nach dem Aufwachen am Lichtungsbett; die Figur steht am Vorfeld */
const ready = (w: World) => {
  const s0 = due(w, 'lichtung').s;
  return run(goTo(s0, apronSpot(s0, w)), w, [TICK]).s;
};
/** Pünktchen folgen: die Figur stellt sich auf ein freies Feld neben ihm, das nicht auf der Reihe vor ihm liegt */
function follow(s: State, w: World): State {
  const d = punkt(s)!;
  const row = rowAt(w).map(key);
  for (const [dx, dy] of Object.values(DIRS)) {
    const p: Point = [d.x + dx, d.y + dy];
    const c = w.cell(...p);
    if (row.includes(key(p)) || c.plate || c.rail || c.portal || w.realm(...p) !== 'lichtung') continue;
    if (standHeight(w, s.openGates, ...p) === null || s.animals.some((a) => a.x === p[0] && a.y === p[1])) continue;
    return goTo(s, p);
  }
  return s;
}
/** Saturation (HSV) einer Farbe `#rrggbb` */
const saturation = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r!, g!, b!);
  return max ? (max - Math.min(r!, g!, b!)) / max : 0;
};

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

  it('wo der Ballon des Ereignisses steht (Aufgabe 14): `ballon` `tor` am Vorfeld, sonst fehlt das Feld', () => {
    const p = withPunktBett({ lava: { platten: 3 } }, 'wolken');
    expect(ballonAtGate(p)).toBe(false);
    const there = withBallonAt(p, true);
    expect(there).toEqual({ lava: { platten: 3, bett: 'wolken', ballon: 'tor' } });
    expect(ballonAtGate(there)).toBe(true);
    expect(withBallonAt(there, false)).toEqual(p);
    expect(ballonAtGate({ lava: { ballon: 'mond' } })).toBe(false);
  });
});

describe('Pünktchen: Schlüssel und Auslöser', () => {
  it('er ist der Schlüssel des Lavators (nach der Wolkenwelt), seit der Freischaltung (Aufgabe 12) für das Kind', () => {
    tryLive('lava', false);
    expect(keyOf('lava')).toBe('salamander');
    expect(GATES.find((g) => g.id === 'lava')!.opens).toEqual({ key: 'salamander', after: 'wolken' });
    expect(lavaWanted({ openGates: [...OPEN_GATES], met: ALL_MET })).toBe(true);
  });

  it('getroffen genügt, samt Wolkenwelt; das Wolkentor muss offen und das Lavator zu sein', () => {
    expect(punktWanted({ openGates: [...OPEN_GATES], met: ALL_MET })).toBe(true);
    const noCloud = ALL_MET.filter((id) => !id.startsWith('wolken:'));
    expect(punktWanted({ openGates: [...OPEN_GATES], met: noCloud })).toBe(false);
    expect(punktWanted({ openGates: ['eis', 'hoehle'], met: ALL_MET })).toBe(false);
    expect(punktWanted({ openGates: [...OPEN_GATES, 'lava'], met: ALL_MET })).toBe(false);
  });
});

describe('Pünktchen: am Bett steht morgens der Glutballon (Aufgabe 14)', () => {
  it.each(BEDS)('Bett %s: fällig beim Einschlafen, fünf Pünktchen in der Nacht, am Morgen der Ballon', (realm) => {
    const w = worldFor(1);
    const night = sleepThere(awake(w, realm), w);
    expect(punktOf(night.s.packs)).toEqual({ stage: 'faellig' });
    expect(punktBett(night.s.packs)).toBe(realm);
    expect(heralds(night.events)).toContain('appear');
    expect(punkt(night.s)).toBeUndefined();
    expect(ballon.route(w, night.s)).toBeUndefined(); // nachts steht er noch nicht da
    const seat = seatAt(w, realm)!;
    const dots = punktBodies(night.s, w, AT).filter((b) => b.id.startsWith('lava:pünktchen'));
    expect(dots).toHaveLength(5);
    expect(dots.every((b) => Math.abs(b.x - seat[0]) < 0.5 && Math.abs(b.y - seat[1]) < 0.5)).toBe(true);
    // das Bett glüht nie: Kein Körper liegt auf dem Bett
    const [bx, by] = w.homes[realm].bed;
    expect(punktBodies(night.s, w, AT).some((b) => Math.round(b.x) === bx && Math.round(b.y) === by)).toBe(false);
    const morning = wake(night.s, w).s;
    expect(torOn(morning)).toBe(true);
    expect(key(ballonAt(morning, w)!)).toBe(key(seat));
    expect(key(seat)).not.toBe(key(cushionOf(w, realm)!)); // nie auf Glitzis Kissen
    // Pünktchen sitzt nicht am Bett, er wartet am Vorfeld am Anfang der Reihe
    const d = punkt(morning)!;
    expect(w.realm(d.x, d.y)).toBe('lichtung');
    expect(Math.max(Math.abs(d.x - rowAt(w)[ROW]![0]), Math.abs(d.y - rowAt(w)[ROW]![1]))).toBeLessThanOrEqual(1);
    // der Ballon: ohne Basaltkreis, Pünktchens Punkte auf dem Korb, goldener Korbrand
    const bodies = ballonBodies(morning, w, AT);
    expect(bodies.some((b) => b.id.startsWith('ballon:kreis') || b.id === 'ballon:stein')).toBe(false);
    expect(bodies.find((b) => b.id === BALLON_ID)?.key).toMatch(/:1\d\d\d\d1$/);
  });

  it('Glitzis Kissen rechnet die Lava-Welt mit derselben Regel wie die Wolkenwelt (die Pakete importieren einander nicht)', () => {
    for (const seed of [1, 7, 42]) {
      const w = worldFor(seed);
      for (const realm of BEDS) expect(cushionAt(w, realm), `Seed ${seed} ${realm}`).toEqual(cushionOf(w, realm));
    }
  });

  it('der Platz des Ballons liegt rechts neben dem Bett, ein Feld nach vorn, wenn dort Platz ist', () => {
    const w = worldFor(1);
    const [bx, by] = w.homes.lichtung.bed;
    const seat = seatAt(w, 'lichtung')!;
    expect(Math.max(Math.abs(seat[0] - bx - SEAT[0]), Math.abs(seat[1] - by - SEAT[1]))).toBeLessThanOrEqual(2);
  });

  it('der Ballon steht neben dem Bett der Gegend, in der die Figur ist; sonst am gemerkten', () => {
    const w = worldFor(1);
    const s = due(w, 'eis').s;
    expect(key(ballonAt(s, w)!)).toBe(key(seatAt(w, 'eis')!));
    const [bx, by] = w.homes.lichtung.wake[0]!;
    expect(key(ballonAt(goTo(s, [bx, by]), w)!)).toBe(key(seatAt(w, 'lichtung')!));
  });

  it('Glitzi führt zum Ballon am Bett, mit Vorrang; am Vorfeld und danach nicht mehr', () => {
    const w = worldFor(1);
    const sight = torSight(ballon);
    expect(sight.first).toBe(true);
    const s = due(w, 'lichtung').s as unknown as Sighted;
    expect(sight.cells(w, s).map(key)).toEqual([key(seatAt(w, 'lichtung')!)]);
    expect(sight.done!(s)).toBe(false);
    const there: Sighted = { ...s, packs: withBallonAt(s.packs, true) };
    expect(sight.cells(w, there)).toEqual([]);
    expect(sight.done!({ ...s, openGates: [...OPEN_GATES, 'lava'] })).toBe(true);
    // wartend, ohne die Figur am Vorfeld, schweigt Pünktchen (sonst lockte nichts mehr)
    expect(punkt(s as unknown as State)?.solo).toBe(true);
  });

  it('am Abend eingeschlafen: Pünktchen und der Ballon schlafen, der Ballon schnarcht; am nächsten Spieltag wach', () => {
    const w = worldFor(1);
    const night = sleepThere(awake(w, 'lichtung'), w, true);
    expect(punktOf(night.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    const morning = wake(night.s, w).s;
    expect(punkt(morning)?.nap).toBe(true);
    expect(torAsleep(morning)).toBe(true);
    expect(key(ballonAt(morning, w)!)).toBe(key(seatAt(w, 'lichtung')!));
    const near = beside(morning, w, ballonAt(morning, w)!)!;
    const r = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }, ...ticks(30)]);
    expect(r.s.ride).toBeUndefined(); // niemand steigt ein
    expect(r.events.some((e) => e.type === 'ride' && e.what === 'snore')).toBe(true);
    expect(ballonBodies(morning, w, AT).find((b) => b.id === BALLON_ID)?.key).toMatch(/:00\d\d\d1$/); // dunkel
    const next = initialState(w, { openGates: [...OPEN_GATES], met: ALL_MET, packs: dawnLava(r.s.packs) });
    expect(punktOf(next.packs)).toEqual({ stage: 'faellig' });
    expect(torAsleep(next)).toBe(false);
  });

  it('wird es Abend, bevor er die Figur am Vorfeld begrüßt hat, rollt er sich ein (gleich gespeichert)', () => {
    const w = worldFor(1);
    const morning = due(w, 'lichtung').s;
    const r = run({ ...morning, late: true }, w, ticks(2));
    expect(punktOf(r.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    expect(punkt(r.s)?.nap).toBe(true);
    const nap = r.events.find((e) => e.type === 'herald' && e.id === PUNKT && e.what === 'nap');
    expect(nap && 'persist' in nap && nap.persist).toBe(true);
  });

  it('wird es Abend, während der Ballon fliegt: gelandet begrüßt Pünktchen die Figur, statt einzuschlafen', () => {
    const w = worldFor(1);
    const morning = due(w, 'lichtung').s;
    // erst kurz vor der Landung wird es Abend
    const flown = fly(morning, w, (s) => {
      if (s.ride) s.late = true;
    });
    expect(flown.s.ride).toBeUndefined();
    expect(flown.s.late).toBe(true);
    expect(atApron(flown.s, w)).toBe(true);
    const after = run(flown.s, w, ticks(2));
    const events = [...flown.events, ...after.events];
    expect(punktOf(after.s.packs)).toEqual({ stage: 'bereit' });
    expect(heralds(events)).toContain('arrive');
    expect(heralds(events)).not.toContain('nap');
    expect(punkt(after.s)?.nap).toBeUndefined();
    expect(torAsleep(after.s)).toBe(false);
  });

  it('ohne den Blick hinein (Schalter an seit Aufgabe 12) kommt er beim Einschlafen genauso', () => {
    const w = worldFor(1);
    const s = awake(w, 'lichtung');
    tryLive('lava', false);
    const night = sleepThere(s, w);
    expect(punktOf(night.s.packs)).toEqual({ stage: 'faellig' });
  });
});

describe('Mit dem Ballon zum Tor: Strecke (Aufgabe 14)', () => {
  it('von jedem Bett eine Strecke über keine Torplatte, vom Platz am Bett zum Landeplatz am Vorfeld; zurück genauso', () => {
    const bad: string[] = [];
    for (const seed of [1, 7, 42, 2026, 123456]) {
      const w = worldFor(seed);
      const land = landAt(w);
      if (!land) bad.push(`Seed ${seed}: kein Landeplatz`);
      for (const bett of BEDS) {
        const r = torRoute(w, bett);
        const back = torRoute(w, bett, true);
        if (!r || !back) {
          bad.push(`Seed ${seed} ${bett}: keine Strecke`);
          continue;
        }
        if (r.path.some(([x, y]) => w.cell(x, y).plate)) bad.push(`Seed ${seed} ${bett}: über eine Torplatte`);
        if (key(r.stops.home) !== key(seatAt(w, bett)!)) bad.push(`Seed ${seed} ${bett}: Start nicht am Bett`);
        if (key(r.stops.out) !== key(land!)) bad.push(`Seed ${seed} ${bett}: Ziel nicht am Landeplatz`);
        if (!r.oneway || !r.air || !r.ease || !r.seen) bad.push(`Seed ${seed} ${bett}: nicht wie der Ballon`);
        if (key(back.stops.home) !== key(land!) || key(back.stops.out) !== key(r.stops.home))
          bad.push(`Seed ${seed} ${bett}: zurück nicht vom Vorfeld zum Bett`);
        // der Landeplatz liegt am Vorfeld, nie auf der Reihe
        if (!atApron({ player: { x: land![0], y: land![1], dir: 's' } }, w))
          bad.push(`Seed ${seed}: Landeplatz weit weg`);
        if (rowAt(w).some((p) => key(p) === key(land!))) bad.push(`Seed ${seed}: Landeplatz auf der Reihe`);
      }
    }
    expect(bad).toEqual([]);
  });

  // Tempo wie der Glutballon (Aufgabe 19): keine feste Dauer, die Takte ohne Abheben und Landen aus dem Bogen, den man
  // sieht (`RideRoute.seen`), unter der Obergrenze in `ticks`, im Reiseflug 8 Felder je s; nur die kurzen Flüge vom
  // Lichtungsbett halten die Untergrenze (90 Takte) und fliegen langsamer. Dazu die Seeds, deren Grotte seit der
  // Wald-Welt (Freischaltung, Aufgabe 12 von #147) weit hinaus rückt (94, 571, 861; gemessen vom Grottenbett 367, 392
  // und 386 Takte bei 450 Obergrenze) und 178 (Grotte etwas weiter)
  it('von jedem Bett so schnell wie der Glutballon, nie an der Obergrenze, auch wo die Grotte weit draußen liegt', () => {
    const bad: string[] = [];
    for (const seed of [1, 7, 42, 2026, 123456, 94, 571, 861, 178]) {
      const w = worldFor(seed);
      for (const bett of BEDS) {
        const seen = torRoute(w, bett)?.seen?.at(-1);
        if (seen === undefined) {
          bad.push(`Seed ${seed} ${bett}: keine Strecke`);
          continue;
        }
        const base = rideTicks(BALLON_SPEC, seen);
        const speed = (10 * seen) / base;
        if (base >= BALLON_SPEC.ticks[1]) bad.push(`Seed ${seed} ${bett}: ${base} Takte, an der Obergrenze`);
        if (speed > 8.1) bad.push(`Seed ${seed} ${bett}: ${speed.toFixed(2)} Felder je s`);
        if (base > BALLON_SPEC.ticks[0] && speed < 7.9)
          bad.push(`Seed ${seed} ${bett}: ${speed.toFixed(2)} Felder je s`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('aus den Welten hinter einem Tor erst durch dessen Tür hinaus (derselbe Weg wie Glitzi), auf der Lichtung direkt', () => {
    const w = worldFor(1);
    expect(wayOut(w, 'lichtung')).toEqual([]);
    for (const bett of ['eis', 'hoehle', 'wolken'] as const) {
      const g = w.gates.get(bett)!;
      const r = torRoute(w, bett)!;
      // die Strecke führt durch die Tür ihres Tors (Reihe 0, neben der Platte)
      const door = r.path.findIndex(([x, y]) => (x - g.mid[0]) * g.out[0] + (y - g.mid[1]) * g.out[1] === 0);
      expect(door, bett).toBeGreaterThan(0);
      expect(w.realm(...r.path[0]!), bett).toBe(bett);
      expect(w.realm(...r.path.at(-1)!), bett).toBe('lichtung');
    }
    const g = w.gates.get('lava')!;
    const front = torRoute(w, 'lichtung')!.path.at(-1 - FRONT)!;
    expect(w.realm(...front)).toBe('lichtung');
    expect(g).toBeDefined();
  });
});

describe('Mit dem Ballon zum Tor: von jedem Bett bis zum offenen Lavator', () => {
  /** Betten, nach denen Pünktchen vor einem Tier auf Feld 0 wartete (das Tor ging trotzdem auf); `ran`: Läufe bis zum Ende */
  const blocked: string[] = [];
  let ran = 0;
  it.each(BEDS)(
    'vom Bett %s: Ballon mit Glitzi, Pünktchen klopft, Platten, er hüpft voraus, Kaskade, offen',
    (realm) => {
      const w = worldFor(1);
      const door = w.gates.get('lava')!;
      const bad: string[] = [];
      const watch = (s: State) => {
        const f = wrongField(s, w);
        if (f) bad.push(`Pünktchen auf ${f} (Takt ${s.tick})`);
      };
      const morning = due(w, realm).s;
      expect(saddled(morning)).toBe(true); // Glitzi liegt mit Sattel am Kissen
      let perched = false;
      const flown = fly(morning, w, (s) => {
        watch(s);
        if (s.ride?.id !== 'ballon') return;
        if (s.animals.some((a) => a.id === DRACHE && a.aboard)) perched = true;
      });
      expect(perched).toBe(true); // Glitzi sitzt auf dem Korbrand
      expect(flown.events.some((e) => e.type === 'ride' && e.what === 'feast')).toBe(false);
      expect(flown.s.ride).toBeUndefined();
      expect(atApron(flown.s, w)).toBe(true);
      expect(ballonAtGate(flown.s.packs)).toBe(true);
      expect(punktBett(flown.s.packs)).toBe(realm);
      expect(ridden(flown.s.packs, 'ballon')).toBe(false); // seine erste Fahrt als Pendel kommt noch
      expect(key(ballonAt(flown.s, w)!)).toBe(key(landAt(w)!)); // er steht am Vorfeld
      const after = tickRun(flown.s, w, 60, watch);
      expect(after.s.animals.some((a) => a.id === DRACHE && !a.aloft)).toBe(true); // Glitzi gelandet
      const events = [...flown.events, ...after.log.map(({ e }) => e)];
      expect(heralds(events)).toContain('arrive'); // Pünktchen begrüßt
      expect(heralds(events).filter((x) => x === 'tap')).toHaveLength(TAPS);
      expect(heralds(events).filter((x) => x === 'plate')).toHaveLength(ROW);
      expect(plattenOf(after.s.packs)).toBe(ROW);
      expect(punktOf(after.s.packs)?.stage).toBe('bereit');
      expect(lacks(after.s, 'lava')).toBeUndefined();
      // er hüpft voraus, die Figur folgt ihm, bis er neben der Torplatte sitzt (Feld 0 der Reihe) oder auf der nächsten
      // freien Platte davor (`lead`: steht dort jemand, wartet er auf der freien davor). Die Tiere der Lichtung laufen
      // dabei mit: Seit dem Hofplatz vor dem Tor im Spechtbaum (#199 I1) sitzt in Seed 1 eine Schildkröte auf Feld 0,
      // neben der Figur (ein Tier bleibt stehen und schaut sie an, solange sie daneben steht); Pünktchen wartet dann auf
      // Feld 1. Das löst sich von selbst: Steigt die Figur auf die Torplatte, setzt er sich auf das nächste freie Feld der
      // Reihe (`sit` in mitwachsen-glut.ts), die Kaskade erkaltet, das Tor geht auf (unten)
      const row = rowAt(w);
      const taken = (s: State, [x, y]: Point) =>
        (s.player.x === x && s.player.y === y) || s.animals.some((a) => a.id !== PUNKT && a.x === x && a.y === y);
      const ahead = (s: State) => {
        const at = row.findIndex(([x, y]) => x === punkt(s)!.x && y === punkt(s)!.y);
        return at === 0 || (at > 0 && row.slice(0, at).every((p) => taken(s, p))) ? at : undefined;
      };
      let cur = after.s;
      for (let i = 0; i < 80 && ahead(cur) === undefined; i++) {
        cur = run(follow(cur, w), w, ticks(HOP_GAP)).s;
        watch(cur);
      }
      const sat = ahead(cur);
      expect(sat, 'Pünktchen vorn auf der Reihe').toBeDefined();
      if (sat) blocked.push(realm);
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
      expect(on.packs.lava).not.toHaveProperty('ballon'); // wo der Ballon des Ereignisses stand, fällt weg
      expect(ajar).toBe(1);
      expect(heralds(all)).toEqual(expect.arrayContaining(['cool', 'board']));
      expect(punkt(on)).toBeUndefined(); // er tappst durch das Tor in seine Welt
      expect(bad).toEqual([]);
      // die Platten bleiben Weg der Welt; der Ballon ist jetzt wieder das Pendel
      expect(punktBodies(on, w, AT).filter((b) => b.id.startsWith('lava:platte'))).toHaveLength(ROW);
      expect(torOn(on)).toBe(false);
      expect(ballon.route(w, on)?.oneway).toBeUndefined();
      ran++;
    },
  );

  it('der Fall mit einem Tier auf Feld 0 kommt oben vor (Seed 1, gemessen nach dem Bett eis): auch dann ging das Tor auf', () => {
    if (ran < BEDS.length) return; // nur nach allen Läufen oben (nicht, wenn sie einzeln laufen)
    expect(blocked.length).toBeGreaterThan(0);
  });

  it('gelandet am Vorfeld fliegt er auf Wunsch zurück an das Bett, von dem er kam', () => {
    const w = worldFor(1);
    const flown = fly(due(w, 'eis').s, w);
    expect(ballonAtGate(flown.s.packs)).toBe(true);
    const back = fly(run(flown.s, w, ticks(3)).s, w);
    expect(back.s.ride).toBeUndefined();
    expect(w.realm(back.s.player.x, back.s.player.y)).toBe('eis');
    expect(ballonAtGate(back.s.packs)).toBe(false);
    expect(key(ballonAt(back.s, w)!)).toBe(key(seatAt(w, 'eis')!));
  });
});

describe('Pünktchen: zu Fuß, Voraushüpfen, Laden, Glutkaskade', () => {
  it('zu Fuß ans Vorfeld: Er begrüßt, klopft dreimal, dann die ganze Reihe; er bleibt dabei am Anfang sitzen', () => {
    const w = worldFor(1);
    const s = due(w, 'lichtung').s;
    const start = punkt(s)!;
    const bad: string[] = [];
    const r = tickRun(goTo(s, apronSpot(s, w)), w, 60, (c) => {
      const f = wrongField(c, w);
      if (f) bad.push(f);
    });
    expect(whats(r.log, 'arrive')).toHaveLength(1);
    expect(whats(r.log, 'tap')).toHaveLength(TAPS);
    expect(whats(r.log, 'plate')).toHaveLength(ROW);
    expect(punktOf(r.s.packs)?.stage).toBe('bereit');
    expect(plattenOf(r.s.packs)).toBe(ROW);
    expect(bad).toEqual([]);
    expect(start).toBeDefined();
  });

  it('er hüpft nur, wenn die Figur nah ist, und höchstens alle `HOP_GAP` Takte; weit weg wartet er', () => {
    const w = worldFor(1);
    const s0 = ready(w);
    const s = { ...s0, packs: withPlatten(s0.packs, ROW) };
    const laid = tickRun(s, w, 5).s;
    const d0 = punkt(laid)!;
    // die Figur weit weg am Vorfeld: Er wartet
    const row = rowAt(w);
    const far = apronSpot(laid, w);
    const away = tickRun(goTo(laid, far), w, 20).s;
    if (Math.max(Math.abs(far[0] - d0.x), Math.abs(far[1] - d0.y)) > LEAD_NEAR)
      expect(key([punkt(away)!.x, punkt(away)!.y])).toBe(key([d0.x, d0.y]));
    // nah: ein Hüpfer auf die nächste Platte zum Tor, dann wieder warten
    const near = follow(away, w);
    const hop = tickRun(near, w, HOP_GAP + 1);
    const hops = whats(hop.log, 'call');
    expect(hops.length).toBeGreaterThanOrEqual(1);
    const at = row.findIndex((p) => key(p) === key([punkt(hop.s)!.x, punkt(hop.s)!.y]));
    expect(at).toBeGreaterThanOrEqual(0);
    expect(at).toBeLessThan(ROW);
    const ticksBetween = hops.slice(1).map((h, i) => h.tick - hops[i]!.tick);
    expect(ticksBetween.every((t) => t >= HOP_GAP)).toBe(true);
  });

  it('liegen schon drei Platten: kein neues Klopfen, die übrigen vier je `PLATE_GAP` Takte', () => {
    const w = worldFor(1);
    const s0 = due(w, 'lichtung').s;
    const s = { ...s0, packs: withPlatten(withPunkt(s0.packs, { stage: 'bereit' }), 3) };
    const r = tickRun(goTo(s, apronSpot(s, w)), w, 40);
    expect(whats(r.log, 'tap')).toEqual([]);
    const plates = whats(r.log, 'plate');
    expect(plates.map(({ e }) => (e.type === 'herald' ? e.n : 0))).toEqual([4, 5, 6, 7]);
    const at = plates.map(({ tick }) => tick);
    expect(at.slice(1).map((t, i) => t - at[i]!)).toEqual([PLATE_GAP, PLATE_GAP, PLATE_GAP]);
  });

  it('weg vom Vorfeld und zurück: Er wartet; danach geht es mit der nächsten Platte weiter, eine je `PLATE_GAP`', () => {
    const w = worldFor(1);
    const s = due(w, 'lichtung').s;
    const spot = apronSpot(s, w);
    let cur = goTo(s, spot);
    for (let i = 0; i < 80 && plattenOf(cur.packs) < 3; i++) cur = run(cur, w, [TICK]).s;
    expect(plattenOf(cur.packs)).toBe(3);
    const away = w.homes.eis.wake[0]!;
    const gone = tickRun(goTo(cur, away), w, 300);
    expect(atApron(gone.s, w)).toBe(false);
    expect(plattenOf(gone.s.packs)).toBe(3);
    expect((punkt(gone.s) as { since?: number } | undefined)?.since).toBeUndefined();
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
    const laid = tickRun(s, w, 60).s;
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

  it('nach dem Laden wartet er wieder am Anfang der Reihe, der Ballon steht am Bett der Gegend der Figur', () => {
    const w = worldFor(1);
    const night = sleepThere(awake(w, 'eis'), w);
    const loaded = initialState(w, { openGates: [...OPEN_GATES], met: [...ALL_MET], packs: night.s.packs });
    const [bx, by] = w.homes.lichtung.bed;
    const r = wake({ ...loaded, player: { x: bx, y: by + 1, dir: 's' } }, w);
    const d = punkt(r.s)!;
    expect(w.realm(d.x, d.y)).toBe('lichtung');
    expect(punktBett(r.s.packs)).toBe('eis');
    expect(key(ballonAt(r.s, w)!)).toBe(key(seatAt(w, 'lichtung')!));
  });

  it('jede Taste in der Glutkaskade: Die Figur hüpft, ein Extra-Dampfring höchstens alle `PUFF_GAP` Takte', () => {
    const w = worldFor(1);
    const door = w.gates.get('lava')!;
    let cur = tickRun(ready(w), w, 60).s;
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
    expect(key([cur.player.x, cur.player.y])).toBe(key(plate));
    expect(puffs.length).toBeGreaterThanOrEqual(2);
    expect(puffs.slice(1).every((t, i) => t - puffs[i]! >= PUFF_GAP)).toBe(true);
  });

  it('die Plattenreihe liegt auf freien, ebenen Feldern der Lichtung neben dem Weg, die erste neben der Torplatte', () => {
    const bad: string[] = [];
    for (const seed of [1, 7, 42, 2026, 123456]) {
      const w = worldFor(seed);
      const row = rowOf(w.gates.get('lava')!);
      for (const [x, y] of row) {
        const c = w.cell(x, y);
        if (c.region !== 'lichtung' || c.solid || c.h !== 1 || c.deco || c.plate || c.rail)
          bad.push(`Seed ${seed}: ${x},${y} ${c.region} ${c.ground} ${c.deco} h${c.h}`);
      }
      const [x0, y0] = row[0]!;
      const nextToPlate = Object.values(DIRS).some(([dx, dy]) => w.cell(x0 + dx, y0 + dy).plate === 'lava');
      if (!nextToPlate) bad.push(`Seed ${seed}: erste Platte nicht neben der Torplatte`);
    }
    expect(bad).toEqual([]);
  });

  it('was dem Lavator fehlt: erst eine nicht getroffene Art, dann Pünktchen, bis er bereit ist und die Reihe liegt', () => {
    const base = { openGates: [...OPEN_GATES], met: ALL_MET, packs: {} as Record<string, unknown> };
    expect(lacks({ ...base, met: [] }, 'lava')).toBe(REGIONS[0].animals[0]!.species);
    expect(lacks(base, 'lava')).toBe('salamander');
    expect(lacks({ ...base, packs: withPunkt({}, { stage: 'bereit' }) }, 'lava')).toBe('salamander');
    expect(lacks({ ...base, packs: withPlatten(withPunkt({}, { stage: 'bereit' }), ROW) }, 'lava')).toBeUndefined();
    expect(lacks(base, 'wolken')).toBeUndefined();
  });
});

describe('Pünktchen: Bild', () => {
  it('bei reduzierter Bewegung leuchten die fünf Pünktchen in der Nacht alle zugleich', () => {
    const w = worldFor(1);
    const night = sleepThere(awake(w, 'lichtung'), w, false, 0).s;
    expect(night.sleeping).toBe(true);
    const dots = (reduced: boolean) =>
      punktBodies(night, w, { ...AT, frac: 0, reduced }).filter((b) => b.id.startsWith('lava:pünktchen'));
    expect(dots(false).length).toBeLessThan(5);
    expect(dots(true)).toHaveLength(5);
  });

  it('was aufstiebt, ist nie Orange oder Gelb wie Funken: nur Weiß, Vanille, Honig oder weißer Dampf', () => {
    const all = ['appear', 'nap', 'snore', 'call', 'arrive', 'tap', 'plate', 'cool', 'board'] as const;
    const colors = all.flatMap((what) =>
      [0, 1, 2].flatMap((n) => punktFx({ type: 'herald', what, id: PUNKT, x: 0, y: 0, n })?.burst ?? []),
    );
    expect(colors.length).toBeGreaterThan(0);
    for (const c of colors) expect(saturation(c), c).toBeLessThanOrEqual(0.5);
  });
});

/**
 * Der nächste Schritt der Figur auf dem kürzesten Weg nach `to` (Breitensuche über begehbare Felder, nie durch den
 * Ballon); `beside`: der letzte Schritt bleibt aus. Undefined, wenn sie schon da ist oder kein Weg führt
 */
function nextStep(s: State, w: World, to: Point, beside = false): Dir | undefined {
  const k = (x: number, y: number) => `${x},${y}`;
  const seat = ballonAt(s, w);
  const home = k(s.player.x, s.player.y);
  const from = new Map<string, string | null>([[home, null]]);
  const queue: Point[] = [[s.player.x, s.player.y]];
  for (let i = 0; i < queue.length && !from.has(k(...to)) && i < 20000; i++) {
    const [x, y] = queue[i]!;
    for (const [dx, dy] of Object.values(DIRS)) {
      const [nx, ny] = [x + dx, y + dy];
      const goal = nx === to[0] && ny === to[1];
      if (from.has(k(nx, ny)) || (!goal && seat && seat[0] === nx && seat[1] === ny)) continue;
      if (!canStep(w, s.openGates, x, y, nx, ny)) continue;
      from.set(k(nx, ny), k(x, y));
      queue.push([nx, ny]);
    }
  }
  let at = k(...to);
  if (!from.has(at) || at === home || (beside && from.get(at) === home)) return undefined;
  while (from.get(at) !== home) at = from.get(at)!;
  const [nx, ny] = at.split(',').map(Number) as [number, number];
  return (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
    ([, [dx, dy]]) => dx === nx - s.player.x && dy === ny - s.player.y,
  )?.[0];
}

describe('Mit dem Ballon zum Tor: zu Fuß erreichbar', () => {
  it.each([1, 7, 42])(
    'Seed %i: vom Landeplatz geht die Figur Pünktchen nach, er hüpft voraus bis neben die Torplatte',
    (seed) => {
      const w = worldFor(seed);
      let s = run(fly(due(w, 'lichtung').s, w).s, w, ticks(60)).s;
      expect(plattenOf(s.packs)).toBe(ROW);
      const nextTo = (c: State) => {
        const d = punkt(c)!;
        return Object.values(DIRS).some(([dx, dy]) => w.cell(d.x + dx, d.y + dy).plate === 'lava');
      };
      const seen = new Set<string>();
      for (let i = 0; i < 150 && !nextTo(s); i++) {
        const d = punkt(s)!;
        seen.add(key([d.x, d.y]));
        const dir = nextStep(s, w, [d.x, d.y], true);
        s = run(s, w, [...(dir ? [{ type: 'move', dir } as Cmd] : []), ...ticks(3)]).s;
      }
      expect(nextTo(s), `Seed ${seed}`).toBe(true);
      expect(seen.size).toBeGreaterThan(3);
    },
  );

  it('der Ballon steht am Bett, wo die Figur vom Aufwachen hingeht; der Landeplatz liegt am Weg zur Reihe', () => {
    const bad: string[] = [];
    for (const seed of [1, 7, 42, 2026]) {
      const w = worldFor(seed);
      for (const bett of BEDS) {
        const s = due(w, bett).s;
        const seat = seatAt(w, bett)!;
        if (
          !nextStep(s, w, seat, true) &&
          !Object.values(DIRS).some(([dx, dy]) => s.player.x + dx === seat[0] && s.player.y + dy === seat[1])
        )
          bad.push(`Seed ${seed} ${bett}: Ballon nicht erreichbar`);
      }
      const land = landAt(w)!;
      const row = rowAt(w);
      const at = goTo(due(w, 'lichtung').s, row[ROW - 1]!);
      if (
        !nextStep(at, w, land, true) &&
        Math.max(Math.abs(land[0] - row[ROW - 1]![0]), Math.abs(land[1] - row[ROW - 1]![1])) > 1
      )
        bad.push(`Seed ${seed}: Landeplatz nicht erreichbar`);
    }
    expect(bad).toEqual([]);
  });
});
