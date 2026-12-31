// Die Öffnung der Wasserwelt (#235 W11, Plan docs/games/wasserwelt.md, Konzept „So kommen wir hin: das Öffnen“):
// Schlüssel und Auslöser (jede Art samt Wüste getroffen, dann in irgendeinem Bett schlafen; nur mit dem Schalter
// `WASSER_LIVE`), Spielstand der Otter, die rosa Muschel in der Nacht (sie rauscht einmal beim Aufwachen), morgens das
// Muschelboot mit drei Ottern neben genau diesem Bett, ein Pfiff, wo das Kind sie sieht; von jedem der sieben Betten
// (Lichtung, Schneebett, Grottenbett, Kachelofen-Bett, Waldbett, Zeltbett der Wüste, Wolkenbett mit Glitzis kurzem Flug
// zum Fuß der Treppe) die Fahrt bis vor das Muscheltor, das Ritual (vier Wellensteine C5, E5, G5, A5 in jeder
// Reihenfolge, von selbst oder mit Tasten; die Wasserwand sinkt, die Melodie der Tor-Geschichte) und hinein bis an den
// Halt am Pfahlhaus; „ins Bett“-Zeit (die Otter schlafen im Boot, am nächsten Spieltag wach); „Noch nicht“ am
// Muscheltor; neu laden mitten im Ritual (das Tor bleibt zu, das Boot wartet wieder am Bett), einmal offen bleibt offen.
// Reine Regeln über `step` mit den Paketen wie im Spiel. Hier im Kern, weil es mehrere Pakete zusammen prüft
// (Wasserwelt und Glitzi aus der Wolkenwelt; Pakete importieren einander nicht).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, animalId, keyInPlay, keyOf, type RegionId } from '../../data/games/mitwachsen';
import { WASSER_LIVE, liveOn, tryLive, withoutLive } from '../../data/games/mitwachsen-live';
import { CARRIER } from '../../data/games/mitwachsen-abbau';
import { WASSER_MELODY } from '../../data/games/mitwachsen-stories';
import { GOLD } from '../../data/games/mitwachsen-portals';
import {
  MUSCHEL_NACHT,
  OTTER_COLORS,
  STONE_HALF,
  WELLENSTEIN,
  WELLENSTEIN_LIT,
  WELLE_GOLD,
} from '../../data/games/worlds/wasser/mitwachsen-otter-model';
import { WHEEL_STEPS } from '../../data/games/worlds/wasser/mitwachsen-muschelboot-model';
import { DIRS, type Dir } from '../../lib/games/front';
import { OPENING } from './mitwachsen-guide';
import { wasserWanted } from './mitwachsen-pack';
import { parked } from './mitwachsen-ride-kit';
import { ridden } from './mitwachsen-ride-save';
import type { RideAt } from './mitwachsen-ride-view';
import { dawnWasser, otterBett, otterOf, otterWaits, withOtter, withOtterBett } from './mitwachsen-otter-save';
import { waitsAtFoot } from './mitwachsen-foot';
import { migrate, newWorld, progressFrom, withProgress, type SavedWorld } from './mitwachsen-save';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { canStep, standHeight, type World } from './mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  EIS_PACK,
  FAHRT_PACK,
  GRUBE_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  PACKS,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  worldOf,
} from './test-worlds';
import { DRACHE, cushionOf } from './worlds/wolken/mitwachsen-drache';
import { MUSCHELBOOT_SPEC, muschelbootRoute } from './worlds/wasser/mitwachsen-muschelboot';
import { muschelboot, torAsleep, torOn, torSight } from './worlds/wasser/mitwachsen-muschelboot-fahrt';
import { handsFree } from './mitwachsen-ride-tor';
import { MUSCHELBOOT_ID, muschelbootBodies } from './worlds/wasser/mitwachsen-muschelboot-look';
import { BEDS, NEAR_BED, holdOf, seatAt } from './worlds/wasser/mitwachsen-muschelboot-tor';
import { MORNING, OTTER, ROLL_FROM, morningAt, otterWanted, rollAt } from './worlds/wasser/mitwachsen-otter';
import {
  KIND_ID,
  OTTER_SONG,
  SHELL_SCALE,
  RUSH,
  STONE_NOTES,
  WHISTLE,
  lacks,
  otterBodies,
  otterFx,
  otterSeatOf,
} from './worlds/wasser/mitwachsen-otter-look';
import {
  ALL_LIT,
  OPEN,
  STEP_ALONE,
  STEP_FROM,
  phaseOf,
  targetOf,
  wasserAjar,
} from './worlds/wasser/mitwachsen-wasser-ritual';
import { REACH, STONES, shaded, wellenOf } from './worlds/wasser/mitwachsen-wellen-platz';

const RULES = [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, FAHRT_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK];
const TICK: Cmd = { type: 'tick' };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);

beforeAll(() => {
  tryLive('lava');
  tryLive('wald');
  tryLive('sand');
  tryLive('wasser');
});
afterAll(() => {
  tryLive('wasser', false);
  tryLive('sand', false);
  tryLive('wald', false);
  tryLive('lava', false);
  forgetWorlds();
});

/** Welt eines Seeds mit allen Paketen wie im Spiel (Gleis gebaut, Gang gegraben) samt Wüste und Wasserwelt */
const worldFor = (seed: number): World =>
  worldOf(seed, [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK], {
    ...DUG,
    ...BUILT,
  });

/** Alle Arten der Gegenden vor der Wasserwelt getroffen (samt Wald-Welt und Wüste) */
const ALL_MET = REGIONS.filter((r) => r.id !== 'wasser').flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
const OPEN_GATES = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'] as const;
/** Glitzi ist Begleiter und liegt am Bett `realm`; Pünktchen, der Specht und die Erdmännchen haben geöffnet */
const opened = (realm: RegionId): Record<string, unknown> => ({
  fahrt: { wolken: { stage: 'offen' } },
  wolken: { bett: realm === 'sand' ? 'lichtung' : realm },
  lava: { punkt: { stage: 'offen' } },
  wald: { specht: { stage: 'offen' } },
  sand: { erdmaennchen: { stage: 'offen' } },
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
const otters = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'herald' && e.id === OTTER ? [e.what] : []));

/** Wach neben dem Bett der Gegend `realm`, alle Arten getroffen, Pakete `packs` */
function awake(
  w: World,
  realm: RegionId,
  packs: Record<string, unknown> = {},
  met = ALL_MET,
  gates: readonly string[] = OPEN_GATES,
): State {
  const s0 = initialState(w, {
    openGates: [...gates] as State['openGates'],
    met: [...met],
    packs: { ...opened(realm), ...packs },
  });
  const [bx, by] = w.homes[realm].bed;
  return run({ ...s0, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }]).s;
}

/** Einschlafen: zum Bett schauen und schlafen gehen (`late`: zur „ins Bett“-Zeit), dann warten */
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

/** Die Figur steht auf einem freien Nachbarfeld von `p` (nicht auf `avoid`) und schaut dorthin; null ohne Platz */
function beside(s: State, w: World, p: readonly [number, number], avoid: ReadonlySet<string> = new Set()) {
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [p[0] - dx, p[1] - dy];
    if (avoid.has(key([x, y])) || standHeight(w, s.openGates, x, y) === null) continue;
    if (s.animals.some((a) => a.x === x && a.y === y) || w.cell(x, y).deco === 'bed') continue;
    if (!canStep(w, s.openGates, x, y, ...p)) continue;
    return { ...s, player: { x, y, dir } };
  }
  return null;
}

/** Wo das Muschelboot gerade steht, wenn es nicht fährt */
const bootAt = (s: State, w: World) => {
  const r = muschelboot.route(w, s);
  return r && parked(MUSCHELBOOT_SPEC, r, s, w)?.seat;
};

/** Fällig gemacht am Bett `realm`, aufgewacht */
const due = (w: World, realm: RegionId): Run => {
  const night = sleepThere(awake(w, realm), w);
  const morning = wake(night.s, w);
  return { s: morning.s, events: [...night.events, ...morning.events] };
};

/** Ins Muschelboot am Sitz `seat` steigen (neuer Druck dorthin) und fahren, bis die Figur ausgestiegen ist */
function ride(
  s: State,
  w: World,
  seat: readonly [number, number],
  each?: (s: State, events: GameEvent[]) => void,
  press?: (s: State) => Dir | undefined,
): Run {
  const r = muschelboot.route(w, s);
  const near = beside(s, w, seat, r?.on)!;
  expect(near, 'Platz neben dem Sitz').not.toBeNull();
  const first = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
  const all = [...first.events];
  let cur = first.s;
  for (let i = 0; i < 4000 && (cur.ride || i === 0); i++) {
    const dir = press?.(cur);
    const t = run(cur, w, dir ? [{ type: 'move', dir, fresh: true }, TICK] : [TICK]);
    cur = t.s;
    each?.(cur, t.events);
    all.push(...t.events);
  }
  return { s: cur, events: all };
}

/** Am Wolkenbett: Glitzi fliegt das Kind zum Fuß der Treppe; der Zustand danach */
function flyToFoot(s: State, w: World): Run {
  const cushion = cushionOf(w, 'wolken')!;
  const near = beside(s, w, cushion)!;
  let cur = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]).s;
  expect(cur.ride?.id).toBe('wolken');
  const events: GameEvent[] = [];
  for (let i = 0; i < 2000 && cur.ride; i++) {
    const t = run(cur, w, [TICK]);
    cur = t.s;
    events.push(...t.events);
  }
  return { s: cur, events };
}

describe('Die Otter: Schlüssel und Auslöser', () => {
  it('sie sind der Schlüssel des Muscheltors nach der Wüste, nur mit dem Schalter (seit W12 an)', () => {
    const opens = () => GATES.find((g) => g.id === 'wasser')!.opens;
    expect(WASSER_LIVE).toBe(true);
    withoutLive('wasser', () => {
      expect(opens()).toBe('never');
      expect(keyOf('wasser')).toBeUndefined();
    });
    expect(liveOn('wasser')).toBe(true);
    expect(opens()).toEqual({ key: 'otter', after: 'sand' });
    expect(keyOf('wasser')).toBe('otter');
    expect(CARRIER.wasser).toBe('otter');
    expect(OPENING.wasser).toEqual(['wasser', 'pilze']);
    expect(keyInPlay('wasser', ['eis', 'hoehle', 'wolken', 'lava', 'wald'])).toBe(false); // erst nach der Wüste
    expect(keyInPlay('wasser', [...OPEN_GATES])).toBe(true);
  });

  it('getroffen genügt, samt Wüste; Arten der Wasserwelt braucht es nicht; das Tor muss zu sein', () => {
    const base = { openGates: [...OPEN_GATES] as State['openGates'], met: [...ALL_MET] };
    expect(otterWanted(base)).toBe(true);
    expect(wasserWanted(base)).toBe(true);
    const noSand = ALL_MET.filter((id) => !id.startsWith('sand:'));
    expect(otterWanted({ ...base, met: noSand })).toBe(false);
    expect(otterWanted({ ...base, openGates: [...OPEN_GATES, 'wasser'] })).toBe(false);
    expect(withoutLive('wasser', () => otterWanted(base))).toBe(false); // ohne Schalter nie
  });
});

describe('Die Otter: Spielstand', () => {
  it('liest und schreibt `packs.wasser` ohne neues Format; kaputte Einträge fallen weg, anderes bleibt', () => {
    const packs = withOtterBett(withOtter({ wasser: { gefahren: true } }, { stage: 'faellig' }), 'eis');
    expect(packs).toEqual({ wasser: { gefahren: true, otter: { stage: 'faellig' }, bett: 'eis' } });
    expect(otterOf(packs)).toEqual({ stage: 'faellig' });
    expect(otterBett(packs)).toBe('eis');
    expect(otterOf({ wasser: { otter: { stage: 'weg' } } })).toBeUndefined();
    expect(otterBett({ wasser: { bett: 'mond' } })).toBeUndefined();
    const asleep = withOtter({}, { stage: 'faellig', schlaeft: true, rauschte: true });
    expect(otterOf(dawnWasser(asleep))).toEqual({ stage: 'faellig', rauschte: true }); // am Morgen wach
    expect(otterWaits(packs, [...OPEN_GATES])).toBe(true);
    expect(otterWaits(packs, [...OPEN_GATES, 'wasser'])).toBe(false);
  });

  it('die Hände werden frei, wenn das Kind in die Fahrt der Öffnung steigt (gemeinsam mit dem Segler)', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const seat = bootAt(s, w)!;
    const near = beside({ ...s, basket: true, fruit: 'kokos' }, w, seat, muschelboot.route(w, s)!.on)!;
    const on = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }, ...ticks(40)]).s;
    expect(on.ride?.id).toBe('muschelboot');
    expect(on.basket).toBe(false); // beim Abfahren
    expect(on.fruit).toBeUndefined();
    const hands = { basket: true, shrooms: true, bucket: true, fish: true, apples: true, fruit: 'dattel' };
    handsFree(hands);
    expect(hands).toEqual({ basket: false, shrooms: false, bucket: false, fish: false });
  });
});

describe('Die Otter: Nacht und Morgen', () => {
  afterEach(() => forgetWorlds(1));

  it.each(BEDS)(
    'Bett %s: fällig beim Einschlafen, die rosa Muschel auf der Decke, morgens das Boot mit drei Ottern',
    (realm) => {
      const w = worldFor(7);
      const night = sleepThere(awake(w, realm), w);
      expect(otterOf(night.s.packs)).toEqual({ stage: 'faellig' });
      expect(otterBett(night.s.packs)).toBe(realm);
      expect(otters(night.events)).toContain('appear');
      expect(otterFx({ type: 'herald', what: 'appear', id: OTTER, x: 0, y: 0 })?.score).toEqual([]); // stumm
      expect(muschelboot.route(w, night.s)).toBeUndefined(); // nachts steht es noch nicht da
      const shell = otterBodies(night.s, w, AT).filter((b) => b.id === 'wasser:muschel');
      expect(shell).toHaveLength(1);
      const [bx, by] = w.homes[realm].bed;
      expect(Math.abs(shell[0]!.x - bx)).toBeLessThan(0.5);
      expect(Math.abs(shell[0]!.y - by)).toBeLessThan(0.5);
      const morning = wake(night.s, w);
      // die Taste, die weckt, tippt die Muschel an: Sie rauscht einmal (gleich gespeichert), nie wieder
      expect(otters(morning.events).filter((x) => x === 'rush')).toHaveLength(1);
      expect(otterOf(morning.s.packs)?.rauschte).toBe(true);
      expect(torOn(morning.s)).toBe(true);
      expect(otterBodies(morning.s, w, AT).some((b) => b.id === 'wasser:muschel')).toBe(false);
      const seat = seatAt(w, realm)!;
      if (realm === 'wolken') {
        // am Wolkenbett wartet es am Fuß der Treppe auf der Lichtung; der Morgen beginnt erst dort
        expect(w.realm(...seat)).toBe('lichtung');
        expect(morningAt(morning.s)).toBeUndefined();
        expect(muschelboot.route(w, morning.s)).toBeDefined();
        return;
      }
      expect(key(bootAt(morning.s, w)!)).toBe(key(seat));
      expect(w.realm(...seat)).toBe(realm);
      expect(Math.max(Math.abs(seat[0] - bx), Math.abs(seat[1] - by))).toBeLessThanOrEqual(NEAR_BED);
      // der Morgen: Es rollt herauf, der große Otter zieht, die Kleinen schieben; dann stehen sie daneben
      const start = morningAt(morning.s)!;
      expect(start).toBe(morning.s.wokeAt);
      const at = (t: number) => ({ ...morning.s, tick: start + t });
      expect(rollAt(at(0))).toBeCloseTo(ROLL_FROM);
      expect(rollAt(at(MORNING.roll))).toBe(0);
      const rolling = otterBodies(at(4), w, AT).filter((b) => b.id.startsWith('wasser:otter:'));
      expect(rolling).toHaveLength(3);
      const boat = (t: number) => muschelbootBodies(at(t), w, AT).find((b) => b.id === MUSCHELBOOT_ID)!;
      expect(Math.hypot(boat(2).x - seat[0], boat(2).y - seat[1])).toBeGreaterThan(1); // noch unterwegs herauf
      expect(key([boat(MORNING.turn).x, boat(MORNING.turn).y])).toBe(key(seat));
      // beim Heraufrollen drehen die Schaufeln vorwärts (#353): Stellung um Stellung weiter, am Sitz wieder 0
      const turnOf = (t: number) => {
        const b = muschelbootBodies(at(Math.floor(t)), w, { ...AT, frac: t - Math.floor(t) });
        return Number(b.find((x) => x.id === MUSCHELBOOT_ID)!.key.split(':')[2]);
      };
      const turns = Array.from({ length: MORNING.roll * 10 + 1 }, (_, i) => turnOf(i / 10));
      const moves = turns.slice(1).flatMap((x, i) => (x === turns[i] ? [] : [[turns[i]!, x] as const]));
      expect(moves.filter(([a, b]) => b !== (a + 1) % WHEEL_STEPS)).toEqual([]);
      expect(moves.length).toBeGreaterThanOrEqual(WHEEL_STEPS);
      expect(turns.at(-1)).toBe(0);
      const clap = otterBodies(at(MORNING.clap + 1), w, AT).filter((b) => b.key.startsWith('wasser:otter:'));
      expect(clap).toHaveLength(3);
      // danach sitzen sie im Boot (im Modell des Boots)
      expect(otterBodies(at(MORNING.hop + 1), w, AT)).toEqual([]);
      expect(otterSeatOf(at(MORNING.hop + 1), false)).toBe('wach');
      expect(otterSeatOf(at(5), false)).toBeUndefined();
      expect(otterSeatOf(at(5), true)).toBe('wach'); // reduziert: gleich im Boot
      expect(boat(MORNING.hop + 1).key).toContain(':wach');
      // am Bett kein Halteplatz
      expect(muschelbootBodies(at(2), w, AT).some((b) => b.id.startsWith('muschelboot:platz'))).toBe(false);
      // einmal ein Pfiff, zu seinem Takt, wo das Kind sie sieht
      const whistles = otters(run(morning.s, w, ticks(MORNING.whistle + 10)).events).filter((x) => x === 'call');
      expect(whistles).toHaveLength(1);
      expect(otterFx({ type: 'herald', what: 'call', id: OTTER, x: 0, y: 0 })?.score).toEqual(WHISTLE);
      // Glitzi führt zum Boot am Bett, mit Vorrang
      const sight = torSight(muschelboot);
      expect(sight.first).toBe(true);
      expect(sight.cells(w, morning.s).map(key)).toEqual([key(seat)]);
    },
  );

  it('steigt das Kind ein, solange es noch heraufrollt, ist der Morgen vorbei: Boot am Platz, die Otter darin', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const start = morningAt(s)!;
    expect(s.tick - start).toBeLessThan(MORNING.roll);
    const seat = bootAt(s, w)!;
    const near = beside(s, w, seat, muschelboot.route(w, s)!.on)!;
    const on = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]).s;
    expect(on.ride?.id).toBe('muschelboot');
    expect(morningAt(on)).toBeUndefined();
    expect(rollAt(on)).toBe(0);
    expect(otterBodies(on, w, AT).filter((b) => b.id.startsWith('wasser:otter:'))).toEqual([]);
    expect(otterSeatOf(on, false)).toBe('seite');
    expect(otters(run(on, w, ticks(MORNING.whistle + 5)).events)).not.toContain('call');
  });

  it('schläft das Kind vor der Fahrt wieder ein, wartet das Boot morgens am neuen Bett; die Muschel rauscht nur einmal', () => {
    const w = worldFor(7);
    const first = due(w, 'lichtung').s;
    const [bx, by] = w.homes.eis.bed;
    const there = run({ ...first, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }]).s;
    const again = sleepThere(there, w);
    expect(otters(again.events)).toContain('nap');
    expect(otterBett(again.s.packs)).toBe('eis');
    const morning = wake(again.s, w);
    expect(otters(morning.events)).not.toContain('rush');
    expect(key(bootAt(morning.s, w)!)).toBe(key(seatAt(w, 'eis')!));
  });

  it('zur „ins Bett“-Zeit: eingerollt im Boot, es schnarcht beim Anstoßen, kein Pfiff; am nächsten Spieltag wach', () => {
    const w = worldFor(7);
    const night = sleepThere(awake(w, 'lichtung'), w, true);
    expect(otterOf(night.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    const morning = wake(night.s, w);
    expect(torAsleep(morning.s)).toBe(true);
    expect(morningAt(morning.s)).toBeUndefined();
    expect(otters(run(morning.s, w, ticks(MORNING.whistle + 5)).events)).not.toContain('call');
    expect(otterSeatOf(morning.s, false)).toBe('schlaeft');
    expect(torSight(muschelboot).cells(w, morning.s)).toEqual([]);
    const seat = seatAt(w, 'lichtung')!;
    const near = beside(morning.s, w, seat, muschelboot.route(w, morning.s)!.on)!;
    const nudge = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
    expect(nudge.s.ride).toBeUndefined();
    expect(nudge.events.some((e) => e.type === 'ride' && e.what === 'snore')).toBe(true);
    const next = { ...morning.s, packs: dawnWasser(morning.s.packs) as Record<string, unknown> };
    expect(torAsleep(next)).toBe(false);
    expect(torSight(muschelboot).cells(w, next).map(key)).toEqual([key(seat)]);
  });

  it('wird es Abend, bevor das Kind einsteigt, rollen sie sich zusammen (gleich gespeichert)', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const evening = run({ ...s, late: true }, w, [TICK]);
    expect(otterOf(evening.s.packs)).toMatchObject({ stage: 'faellig', schlaeft: true });
    expect(evening.events.some((e) => e.type === 'herald' && e.what === 'nap' && e.persist)).toBe(true);
    expect(torAsleep(evening.s)).toBe(true);
  });

  it('vor der Wüste kommen sie nie, auch wenn jede Art getroffen ist, und das Muscheltor zeigt nichts von ihnen', () => {
    const w = worldFor(7);
    const s = awake(w, 'lichtung', {}, ALL_MET, ['eis', 'hoehle', 'wolken', 'lava', 'wald']);
    expect(otterWanted(s)).toBe(false);
    const night = sleepThere(s, w);
    expect(otterOf(night.s.packs)).toBeUndefined();
    expect(lacks(night.s, 'wasser')).toBeUndefined();
  });

  it('am Wolkenbett: Glitzi fliegt zum Fuß der Treppe, erst dort beginnt der Morgen und sie pfeifen einmal', () => {
    const w = worldFor(7);
    const s = due(w, 'wolken').s;
    expect(waitsAtFoot(s.packs, s.openGates)).toBe(true);
    const flown = flyToFoot(s, w);
    expect(w.realm(flown.s.player.x, flown.s.player.y)).toBe('lichtung');
    const start = morningAt(flown.s)!;
    expect(start).toBe(flown.s.alighted!.at);
    const after = run(flown.s, w, ticks(MORNING.whistle + 10));
    expect(otters(after.events).filter((x) => x === 'call')).toHaveLength(1);
    expect(after.s.animals.some((a) => a.id === DRACHE)).toBe(true);
  });
});

describe('Mit dem Muschelboot zum Muscheltor: von jedem Bett bis ans Pfahlhaus', () => {
  afterEach(() => forgetWorlds(1));

  it.each(BEDS)(
    'vom Bett %s: Boot mit Ottern, Halt vor dem Tor, vier Wellensteine, die Wand sinkt, Melodie, Pfahlhaus',
    (realm) => {
      const w = worldFor(7);
      let s = due(w, realm).s;
      if (realm === 'wolken') s = run(flyToFoot(s, w).s, w, ticks(2)).s;
      const seat = bootAt(s, w)!;
      expect(seat).toBeDefined();
      const r = muschelboot.route(w, s)!;
      const wellen = wellenOf(w, r)!;
      expect(wellen, 'Platz für die Wellensteine').toBeDefined();
      let heldTicks = 0;
      let ajar = 0;
      let golden = false;
      let kidOnStone = false;
      let ottersAtStones = 0;
      const stones: (number | undefined)[] = [];
      const done = ride(s, w, seat, (cur, events) => {
        if (cur.heave?.gate === 'wasser') {
          heldTicks++;
          expect(lacks(cur, 'wasser')).toBeUndefined();
          expect(w.cell(cur.player.x, cur.player.y).plate).toBeUndefined(); // nie auf der Torplatte
          const b = otterBodies(cur, w, AT);
          if (b.some((x) => x.key === 'wasser:stein:gold')) golden = true;
          if (b.some((x) => x.id === KIND_ID && x.seat)) kidOnStone = true;
          ottersAtStones = Math.max(ottersAtStones, b.filter((x) => x.key.startsWith('wasser:otter:sit')).length);
        }
        ajar = Math.max(ajar, wasserAjar(cur, false)?.[1] ?? 0);
        for (const e of events) if (e.type === 'herald' && e.id === OTTER && e.what === 'stone') stones.push(e.n);
      });
      const all = done.events;
      expect(heldTicks).toBeGreaterThanOrEqual(STEP_FROM + OPEN);
      // ohne Taste hüpft das Kind von selbst auf die Steine, von Westen nach Osten: Ein Fehlschlag ist nicht möglich
      expect(stones).toEqual([0, 1, 2, 3]);
      expect(golden).toBe(true);
      expect(kidOnStone).toBe(true);
      expect(ottersAtStones).toBe(3);
      expect(ajar).toBe(1);
      expect(all.some((e) => e.type === 'gate' && e.id === 'wasser')).toBe(true);
      expect(otters(all).filter((x) => x === 'song')).toHaveLength(1);
      expect(all.filter((e) => e.type === 'ride' && e.what === 'alight')).toHaveLength(1); // niemand steigt um
      // angekommen am Pfahlhaus: die Wasserwelt offen, das Boot pendelt ab jetzt, die Otter wohnen am Strand
      expect(done.s.openGates).toContain('wasser');
      expect(otterOf(done.s.packs)?.stage).toBe('offen');
      expect(ridden(done.s.packs, 'muschelboot')).toBe(true);
      expect(w.realm(done.s.player.x, done.s.player.y)).toBe('wasser');
      expect(torOn(done.s)).toBe(false);
      expect(muschelboot.route(w, done.s)).toBe(muschelbootRoute(w));
      expect(muschelboot.links?.(done.s)).toBe(true);
      expect(done.s.heave).toBeUndefined();
      const home = otterBodies(done.s, w, AT).filter((b) => b.id.startsWith('wasser:otter:'));
      expect(home).toHaveLength(3);
    },
  );

  it('jede Reihenfolge zählt: Pfeile wählen den Stein, ein Stein klingt noch einmal; vorher hüpft die Figur nur', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const seat = bootAt(s, w)!;
    const stones: number[] = [];
    let hops = 0;
    let start = -1;
    let first = -1;
    // erst Osten (aus dem Boot der östlichste), dann zweimal Westen, einmal Osten (zurück: klingt noch einmal), …
    const plan: Dir[] = ['e', 'w', 'w', 'e', 'n', 'n'];
    const done = ride(
      s,
      w,
      seat,
      (cur, events) => {
        if (cur.heave?.gate === 'wasser' && start < 0) start = cur.tick;
        for (const e of events) {
          if (e.type === 'hop' && cur.heave) hops++;
          if (e.type === 'herald' && e.what === 'stone') {
            stones.push(e.n!);
            if (first < 0) first = cur.tick;
          }
        }
      },
      (cur) =>
        cur.heave?.gate === 'wasser' && cur.heave.n < STONES && cur.tick % 6 === 0 ? plan[stones.length] : undefined,
    );
    expect(hops).toBeGreaterThan(0);
    expect(first - start).toBeGreaterThanOrEqual(STEP_FROM);
    expect(first - start).toBeLessThan(STEP_FROM + STEP_ALONE);
    expect(stones.slice(0, 4)).toEqual([3, 2, 1, 2]); // der dritte Tritt nach Osten: E5 → G5 noch einmal
    expect(new Set(stones)).toEqual(new Set([0, 1, 2, 3]));
    expect(done.s.openGates).toContain('wasser');
  });

  it('Ziel eines Tritts: Nachbar in Pfeilrichtung, sonst der nächste dunkle', () => {
    expect(targetOf({ lit: 0 })).toBe(0);
    expect(targetOf({ lit: 0 }, 'e')).toBe(3);
    expect(targetOf({ lit: 0b0001, on: 0 }, 'e')).toBe(1);
    expect(targetOf({ lit: 0b0011, on: 1 }, 'w')).toBe(0);
    expect(targetOf({ lit: 0b0011, on: 1 }, 'n')).toBe(2);
    expect(targetOf({ lit: 0b1001, on: 3 })).toBe(2);
    expect(targetOf({ lit: 0b1110, on: 3 }, 's')).toBe(0);
    expect(ALL_LIT).toBe(15);
  });

  it('neu geladen mitten im Ritual: Das Tor bleibt zu, das Boot wartet wieder am Bett; einmal offen bleibt offen', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const seat = bootAt(s, w)!;
    let mid: State | undefined;
    const done = ride(s, w, seat, (cur) => {
      if (!mid && cur.heave?.gate === 'wasser' && cur.heave.n === 2) mid = cur;
    });
    expect(mid).toBeDefined();
    const file = (st: State) =>
      JSON.parse(JSON.stringify(withProgress(newWorld('a', 7, 'Welt'), progressOf(st)))) as SavedWorld;
    const reloaded = wake(run(initialState(w, progressFrom(file(mid!))), w, [TICK]).s, w).s;
    expect(reloaded.openGates).not.toContain('wasser');
    expect(reloaded.heave).toBeUndefined();
    expect(otterOf(reloaded.packs)?.stage).toBe('faellig');
    expect(key(bootAt(reloaded, w)!)).toBe(key(seatAt(w, 'lichtung')!));
    const saved = file(done.s);
    expect(migrate(saved)).toEqual(saved);
    expect(saved.openGates).toContain('wasser');
    const again = run(initialState(w, progressFrom(saved)), w, [TICK]);
    expect(again.s.openGates).toContain('wasser');
    expect(otterOf(again.s.packs)?.stage).toBe('offen');
    expect(muschelboot.route(w, again.s)).toBe(muschelbootRoute(w));
    // geladen mitten in der Fahrt hinein (Tor offen, ohne Fahrt): offen, das Boot an seinem Halt am Pfahlhaus
    const loaded = run({ ...s, openGates: [...OPEN_GATES, 'wasser'] }, w, [TICK]).s;
    expect(otterOf(loaded.packs)?.stage).toBe('offen');
    expect(muschelboot.route(w, loaded)).toBe(muschelbootRoute(w));
    expect(muschelboot.links?.(loaded)).toBe(true);
    expect(loaded.docked?.muschelboot).toBe('home');
  });

  it('zu Fuß vor dem Muscheltor geht es nie auf, auch nicht mit fälligen Ottern; „Noch nicht“ zeigt, was fehlt', () => {
    const w = worldFor(7);
    const g = w.gates.get('wasser')!;
    const plate = [g.mid[0] - g.out[0] * 3, g.mid[1] - g.out[1] * 3] as const;
    let s: State = { ...due(w, 'lichtung').s, player: { x: plate[0], y: plate[1], dir: 'n' }, still: 0 };
    s = run(s, w, ticks(120)).s;
    expect(s.openGates).not.toContain('wasser');
    expect(s.heave).toBeUndefined();
    expect(lacks(s, 'wasser')).toBe('otter');
    const sandMissing = awake(
      w,
      'lichtung',
      {},
      ALL_MET.filter((id) => !id.startsWith('sand:')),
    );
    expect(lacks(sandMissing, 'wasser')).toBe(REGIONS.find((r) => r.id === 'sand')!.animals[0]!.species);
    expect(lacks({ ...s, openGates: [...OPEN_GATES, 'wasser'] }, 'wasser')).toBeUndefined();
    expect(lacks(s, 'sand')).toBeUndefined();
  });

  it('Töne aus der Pentatonik, leise, nichts im Takt; Gold nur am Rand der Steine; kein Rot', () => {
    expect(STONE_NOTES).toEqual([523.25, 659.25, 783.99, 880]);
    const fx = (what: 'stone' | 'song' | 'rush' | 'call' | 'nap' | 'arrive' | 'appear', n?: number) =>
      otterFx({ type: 'herald', what, id: OTTER, x: 0, y: 0, ...(n !== undefined && { n }) })!;
    expect([0, 1, 2, 3].map((n) => fx('stone', n).score[0]![0])).toEqual(STONE_NOTES);
    expect(fx('song').score).toEqual(OTTER_SONG);
    expect(OTTER_SONG.map((t) => t[0])).toEqual(WASSER_MELODY.notes.map((n) => n[0]));
    expect(fx('song').heart).toBe(true);
    expect(fx('rush').score).toEqual(RUSH);
    for (const what of ['nap', 'arrive', 'appear'] as const) expect(fx(what).score).toEqual([]);
    const tones = [...WHISTLE, ...OTTER_SONG, ...[0, 1, 2, 3].flatMap((n) => fx('stone', n).score)];
    for (const [hz, , wave, gain, slide] of tones) {
      expect(penta(hz), `${hz} Hz`).toBe(true);
      expect(penta(hz * slide), `${hz * slide} Hz`).toBe(true);
      expect(wave).toBe('sine');
      expect(gain).toBeLessThanOrEqual(0.05);
    }
    for (const [, , , gain] of RUSH) expect(gain).toBeLessThanOrEqual(0.015);
    const colors = Object.values(OTTER_COLORS).map((c) => c.toLowerCase());
    expect(colors).not.toContain(GOLD.side.toLowerCase());
    expect(colors).not.toContain(GOLD.top.toLowerCase());
    for (const c of colors) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(r! - Math.max(g!, b!), `${c} ist kein Rot`).toBeLessThan(90);
    }
  });

  it('ein Wellenstein leuchtet sichtbar (Schein), sein goldener Ring liegt ganz außerhalb; die Muschel ist groß', () => {
    const halo = (parts: typeof WELLENSTEIN) => parts.filter((p) => p[9]?.halo);
    expect(halo(WELLENSTEIN)).toEqual([]);
    expect(halo(WELLENSTEIN_LIT).length).toBeGreaterThan(0);
    // auch die Oberseite wechselt, nicht nur die kleine Welle
    const tops = (parts: typeof WELLENSTEIN) => parts.slice(0, 3).map((p) => p[7]);
    expect(tops(WELLENSTEIN_LIT)).not.toEqual(tops(WELLENSTEIN));
    // der Stein reicht bis `STONE_HALF`, jede Leiste des Rings liegt ganz außerhalb davon
    for (const [f, r, , l, w] of WELLENSTEIN) {
      expect(Math.max(Math.abs(f), Math.abs(f + l), Math.abs(r), Math.abs(r + w))).toBeLessThanOrEqual(STONE_HALF);
    }
    for (const [f, r, , l, w] of WELLE_GOLD) {
      const outside = f >= STONE_HALF || f + l <= -STONE_HALF || r >= STONE_HALF || r + w <= -STONE_HALF;
      expect(outside, `${f},${r}`).toBe(true);
    }
    // die Muschel der Nacht: gut zwei Drittel eines Bettplatzes breit, mit Rippen
    const across = Math.max(...MUSCHEL_NACHT.map((p) => p[1] + p[4])) - Math.min(...MUSCHEL_NACHT.map((p) => p[1]));
    expect(across * SHELL_SCALE).toBeGreaterThanOrEqual(0.6);
    expect(across * SHELL_SCALE).toBeLessThanOrEqual(0.8);
    expect(MUSCHEL_NACHT.filter((p) => p[6] === OTTER_COLORS.shell)).toHaveLength(5);
  });

  it('die Wand sinkt erst, wenn alle vier leuchten; reduziert springt sie; die Steine liegen frei neben dem Halt', () => {
    const base = { tick: 100 };
    expect(wasserAjar({ ...base, heave: { gate: 'wasser', n: 2, at: 90, lit: 3, on: 1 } }, false)).toEqual([
      'wasser',
      0,
    ]);
    const sinking = wasserAjar({ ...base, heave: { gate: 'wasser', n: 4, at: 110, lit: 15, on: 3 } }, false)!;
    expect(sinking[1]).toBeGreaterThan(0);
    expect(sinking[1]).toBeLessThan(1);
    expect(wasserAjar({ ...base, heave: { gate: 'wasser', n: 4, at: 110, lit: 15 } }, true)).toEqual(['wasser', 0]);
    expect(wasserAjar({ ...base, heave: { gate: 'wasser', n: 4, at: 100, lit: 15 } }, true)).toEqual(['wasser', 1]);
    expect(wasserAjar({ ...base, heave: { gate: 'sand', n: 3, at: 90 } }, false)).toBeNull();
    expect(phaseOf({ tick: 5 })).toBeUndefined();
    const w = worldFor(7);
    for (const realm of BEDS) {
      const r = muschelboot.route(w, due(w, realm).s);
      if (!r) continue; // Wolkenbett: erst nach Glitzis Flug
      const wl = wellenOf(w, r)!;
      expect(wl).toBeDefined();
      expect(wl.cells.map(key)).toHaveLength(4);
      expect(new Set(wl.cells.map(key)).size).toBe(4);
      for (const c of wl.cells) {
        expect(r.on.has(key(c))).toBe(false);
        expect(Math.hypot(c[0] - wl.at[0], c[1] - wl.at[1])).toBeLessThan(REACH * Math.SQRT2 + 2); // neben dem Halt
        expect(shaded(w.gates.get('wasser')!, c), `${realm}: im Bild, nicht hinter dem Muscheltor`).toBe(false);
      }
      expect(holdOf(r)).toBe(wl.hold);
      // von Westen nach Osten
      expect(wl.stones.map((p) => p[0])).toEqual([...wl.stones.map((p) => p[0])].sort((a, b) => a - b));
    }
  });
});

/**
 * Freigeschaltet (W12, 28.12.2026): Ein Spielstand, wie ihn das Spiel vor dem Freischalten schrieb (Jonas' Stand: Eis-,
 * Höhlen-, Wolken-, Lava-, Wald- und Sandtor offen, jede Art vor der Wasserwelt getroffen, Glitzi Begleiter, Pünktchen,
 * der Specht und die Erdmännchen zu Hause, nichts von der Wasserwelt gespeichert), öffnet die Wasserwelt ohne Blick
 * hinein (`liveOn('wasser')` nur aus `WASSER_LIVE`) über Schlaf: keine Migration, kein neues Format. Muster: „Freigeschaltet:
 * das Sandtor …“ in mitwachsen-erdmaennchen.test.ts
 */
describe('Freigeschaltet: das Muscheltor geht für das Kind auf, über Schlaf, und bleibt gespeichert', () => {
  beforeEach(() => tryLive('wasser', false));
  afterEach(() => {
    tryLive('wasser');
    forgetWorlds(1);
  });

  const file = (st: State) =>
    JSON.parse(JSON.stringify(withProgress(newWorld('a', 7, 'Welt'), progressOf(st)))) as SavedWorld;

  it('ohne Blick hinein: alter Spielstand, fällig beim Einschlafen, Boot am Bett, Wellensteine, offen; neu geladen weiter offen', () => {
    expect(WASSER_LIVE).toBe(true);
    expect(liveOn('wasser')).toBe(true);
    const w = worldFor(7);
    // der Spielstand von vorher: nichts von der Wasserwelt darin, geladen wie immer (durch JSON, `migrate` ändert nichts)
    const before = file(awake(w, 'lichtung'));
    expect(migrate(before)).toEqual(before);
    expect(before.openGates).toEqual([...OPEN_GATES]);
    expect(otterOf(progressFrom(before).packs)).toBeUndefined();
    const loaded = run(initialState(w, progressFrom(before)), w, [TICK]).s;
    expect(wasserWanted(loaded)).toBe(true); // das Paket der Wasserwelt kommt schon vor dem Tor
    expect(otterOf(loaded.packs)).toBeUndefined(); // tagsüber kommt niemand
    // eingeschlafen im Bett der Lichtung: die Otter werden fällig, die Muschel liegt auf der Decke, das Tor ist noch zu
    const [bx, by] = w.homes.lichtung.bed;
    const night = sleepThere(
      run({ ...loaded, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }]).s,
      w,
    );
    expect(otterOf(night.s.packs)).toEqual({ stage: 'faellig' });
    expect(otterBett(night.s.packs)).toBe('lichtung');
    expect(night.s.openGates).not.toContain('wasser');
    expect(otterBodies(night.s, w, AT).filter((b) => b.id === 'wasser:muschel')).toHaveLength(1);
    // gespeichert in der Nacht und neu geladen: morgens wartet das Muschelboot am Bett
    const asleep = progressFrom(file(night.s));
    const morning = wake(run(initialState(w, asleep), w, [TICK]).s, w).s;
    expect(otterOf(morning.packs)?.stage).toBe('faellig');
    const seat = bootAt(morning, w)!;
    expect(seat).toBeDefined();
    expect(key(seat)).toBe(key(seatAt(w, 'lichtung')!));
    // mitfahren bis ans Pfahlhaus: vier Wellensteine (von selbst), die Wand sinkt, das Tor geht auf
    const done = ride(morning, w, seat);
    expect(done.events.some((e) => e.type === 'gate' && e.id === 'wasser')).toBe(true);
    expect(done.s.openGates).toContain('wasser');
    expect(otterOf(done.s.packs)?.stage).toBe('offen');
    expect(w.realm(done.s.player.x, done.s.player.y)).toBe('wasser');
    // gespeichert wie immer und neu geladen: weiter offen, das Boot pendelt
    const saved = file(done.s);
    expect(migrate(saved)).toEqual(saved);
    const again = run(initialState(w, progressFrom(saved)), w, [TICK]).s;
    expect(again.openGates).toContain('wasser');
    expect(muschelboot.route(w, again)).toBe(muschelbootRoute(w));
    expect(liveOn('wasser')).toBe(true); // niemand hat den Blick hinein eingeschaltet
  });
});
