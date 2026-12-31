// Die Öffnung des Pilzwalds (#298 PZ11, Plan docs/games/pilzwelt.md, Konzept „Öffnen: Schnirkel kommt ans Bett“):
// Schlüssel und Auslöser (jede Art samt Wasserwelt getroffen, dann in irgendeinem Bett schlafen; nur mit dem Schalter
// `PILZ_LIVE`), Spielstand von Schnirkel, die kleine Schnecke in der Nacht (sie macht einmal „blubb“ beim Aufwachen),
// morgens Schnirkel mit dem Blattwägelchen neben genau diesem Bett, ein „blubb“, wo das Kind sie sieht; von jedem der
// acht Betten (Lichtung, Schneebett, Grottenbett, Kachelofen-Bett, Waldbett, Zeltbett der Wüste, Bett im Pfahlhaus,
// Wolkenbett mit Glitzis kurzem Flug zum Fuß der Treppe) die Fahrt bis vor das Pilztor, das Ritual (ein Tritt auf den
// blauen Pilzhut, von selbst oder mit Taste; Schnirkel rollt mit den Fühlern die Ranken auf, die Melodie der
// Tor-Geschichte) und hinein bis an ihren Halt am Pilzbett; „ins Bett“-Zeit (sie zieht sich ins Haus zurück, am nächsten
// Spieltag wieder draußen); „Noch nicht“ am Pilztor; neu laden mitten im Ritual (das Tor bleibt zu, sie wartet wieder am
// Bett), einmal offen bleibt offen. Mit dem Schalter aus bleibt alles beim Alten. Reine Regeln über `step` mit den
// Paketen wie im Spiel. Hier im Kern, weil es mehrere Pakete zusammen prüft (Pilzwald und Glitzi aus der Wolkenwelt;
// Pakete importieren einander nicht). Muster: mitwachsen-otter.test.ts.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { GATES, REGIONS, animalId, keyInPlay, keyOf, type RegionId } from '../../data/games/mitwachsen';
import { PILZ_LIVE, liveOn, shutLive, tryLive, withoutLive } from '../../data/games/mitwachsen-live';
import { CARRIER } from '../../data/games/mitwachsen-abbau';
import { PILZE_MELODY } from '../../data/games/mitwachsen-stories';
import { PILZE_BEINGS } from '../../data/games/mitwachsen-pilze';
import { RIDES } from '../../data/games/mitwachsen-rides';
import { GOLD } from '../../data/games/mitwachsen-portals';
import {
  HUT_HALF,
  NACHTSCHNECKE,
  NACHTSCHNECKE_SCALE,
  RITUAL_COLORS,
  SCHNIRKEL_COLORS,
  hutRing,
} from '../../data/games/worlds/pilze/mitwachsen-schnirkel-model';
import { DIRS, type Dir } from '../../lib/games/front';
import { OPENING } from './mitwachsen-guide';
import { pilzeWanted } from './mitwachsen-pack';
import { parked } from './mitwachsen-ride-kit';
import { ridden } from './mitwachsen-ride-save';
import type { RideAt } from './mitwachsen-ride-view';
import { boteBett, boteOf, dawnPilze, schnirkelWaits, withBote, withBoteBett } from './mitwachsen-schnirkel-save';
import { waitsAtFoot } from './mitwachsen-foot';
import { plateMid } from './mitwachsen-plate';
import { migrate, newWorld, progressFrom, withProgress, type SavedWorld } from './mitwachsen-save';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { canStep, settleLive, standHeight, type World } from './mitwachsen-world';
import { plateTones } from './sfx';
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
  PILZE_PACK,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  worldOf,
} from './test-worlds';
import { DRACHE, cushionOf } from './worlds/wolken/mitwachsen-drache';
import { SCHNIRKEL, SCHNIRKEL_SPEC, schnirkelRoute } from './worlds/pilze/mitwachsen-schnirkel';
import { schnirkel, torAsleep, torOn, torSight } from './worlds/pilze/mitwachsen-schnirkel-fahrt';
import { SCHNIRKEL_ID, schnirkelBodies } from './worlds/pilze/mitwachsen-schnirkel-look';
import { BEDS, hidden, holdOf, seatAt } from './worlds/pilze/mitwachsen-schnirkel-tor';
import { BOTE, MORNING, boteWanted, feelAt, morningAt } from './worlds/pilze/mitwachsen-schnirkel-bote';
import {
  KIND_ID,
  MORNING_BLUBB,
  PILZ_SONG,
  SMALL_BLUBB,
  boteBodies,
  boteFx,
  holdSpot,
  kindOut,
  lacks,
} from './worlds/pilze/mitwachsen-schnirkel-bote-look';
import { FEEL, OPEN, STEP_ALONE, STEP_FROM, phaseOf, pilzAjar } from './worlds/pilze/mitwachsen-pilz-ritual';

const RULES = [
  EIS_PACK,
  HOEHLE_PACK,
  WOLKEN_PACK,
  FAHRT_PACK,
  LAVA_PACK,
  WALD_PACK,
  SAND_PACK,
  WASSER_PACK,
  PILZE_PACK,
];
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
  tryLive('pilze');
});
afterAll(() => {
  tryLive('pilze', false);
  tryLive('wasser', false);
  tryLive('sand', false);
  tryLive('wald', false);
  tryLive('lava', false);
  forgetWorlds();
});

/** Welt eines Seeds mit allen Paketen wie im Spiel (Gleis gebaut, Gang gegraben) samt Wasserwelt und Pilzwald */
const worldFor = (seed: number): World =>
  worldOf(
    seed,
    [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK, PILZE_PACK],
    { ...DUG, ...BUILT },
  );

/** Alle Arten der Gegenden vor dem Pilzwald getroffen (samt Wüste und Wasserwelt) */
const ALL_MET = REGIONS.filter((r) => r.id !== 'pilze').flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
const OPEN_GATES = ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser'] as const;
/** Glitzi ist Begleiter und liegt am Bett `realm`; Pünktchen, der Specht, die Erdmännchen und die Otter haben geöffnet */
const opened = (realm: RegionId): Record<string, unknown> => ({
  fahrt: { wolken: { stage: 'offen' } },
  wolken: { bett: realm === 'sand' || realm === 'wasser' ? 'lichtung' : realm },
  lava: { punkt: { stage: 'offen' } },
  wald: { specht: { stage: 'offen' } },
  sand: { erdmaennchen: { stage: 'offen' } },
  wasser: { otter: { stage: 'offen' } },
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
const bote = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'herald' && e.id === BOTE ? [e.what] : []));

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

/** Wo Schnirkel gerade steht, wenn sie nicht fährt */
const snailAt = (s: State, w: World) => {
  const r = schnirkel.route(w, s);
  return r && parked(SCHNIRKEL_SPEC, r, s, w)?.seat;
};

/** Fällig gemacht am Bett `realm`, aufgewacht */
const due = (w: World, realm: RegionId): Run => {
  const night = sleepThere(awake(w, realm), w);
  const morning = wake(night.s, w);
  return { s: morning.s, events: [...night.events, ...morning.events] };
};

/** Ins Blattwägelchen am Sitz `seat` steigen (neuer Druck dorthin) und fahren, bis die Figur ausgestiegen ist */
function ride(
  s: State,
  w: World,
  seat: readonly [number, number],
  each?: (s: State, events: GameEvent[]) => void,
  press?: (s: State) => Dir | undefined,
): Run {
  const r = schnirkel.route(w, s);
  const near = beside(s, w, seat, r?.on)!;
  expect(near, 'Platz neben dem Sitz').not.toBeNull();
  const first = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
  const all = [...first.events];
  let cur = first.s;
  for (let i = 0; i < 6000 && (cur.ride || i === 0); i++) {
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

describe('Schnirkel als Bote: Schlüssel und Auslöser', () => {
  it('sie ist der Schlüssel des Pilztors nach der Wasserwelt, nur mit dem Schalter (seit PZ15 an)', () => {
    const opens = () => GATES.find((g) => g.id === 'pilze')!.opens;
    expect(PILZ_LIVE).toBe(true);
    withoutLive('pilze', () => {
      expect(opens()).toBe('never');
      expect(keyOf('pilze')).toBeUndefined();
    });
    expect(liveOn('pilze')).toBe(true);
    expect(opens()).toEqual({ key: 'schnirkel', after: 'wasser' });
    expect(keyOf('pilze')).toBe('schnirkel');
    expect(CARRIER.pilze).toBe('schnirkel'); // der Platzhalter-Träger Igel ist ersetzt
    expect(OPENING.pilze).toEqual(['pilze']);
    expect(keyInPlay('pilze', ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand'])).toBe(false); // erst nach der Wasserwelt
    expect(keyInPlay('pilze', [...OPEN_GATES])).toBe(true);
    expect(BEDS).toEqual(['lichtung', 'eis', 'hoehle', 'lava', 'wolken', 'wald', 'sand', 'wasser']);
  });

  it('getroffen genügt, samt Wasserwelt; Arten des Pilzwalds braucht es nicht; das Tor muss zu sein', () => {
    const base = { openGates: [...OPEN_GATES] as State['openGates'], met: [...ALL_MET] };
    expect(boteWanted(base)).toBe(true);
    expect(pilzeWanted(base)).toBe(true);
    const noWasser = ALL_MET.filter((id) => !id.startsWith('wasser:'));
    expect(boteWanted({ ...base, met: noWasser })).toBe(false);
    expect(pilzeWanted({ ...base, met: noWasser })).toBe(false);
    expect(boteWanted({ ...base, openGates: [...OPEN_GATES, 'pilze'] })).toBe(false);
    expect(withoutLive('pilze', () => boteWanted(base))).toBe(false); // ohne Schalter nie
    expect(withoutLive('pilze', () => pilzeWanted(base))).toBe(false);
  });
});

describe('Schnirkel als Bote: Spielstand', () => {
  it('liest und schreibt `packs.pilze` ohne neues Format; kaputte Einträge fallen weg, anderes bleibt', () => {
    const packs = withBoteBett(withBote({ pilze: { gefahren: true } }, { stage: 'faellig' }), 'wasser');
    expect(packs).toEqual({ pilze: { gefahren: true, bote: { stage: 'faellig' }, bett: 'wasser' } });
    expect(boteOf(packs)).toEqual({ stage: 'faellig' });
    expect(boteBett(packs)).toBe('wasser');
    expect(boteOf({ pilze: { bote: { stage: 'weg' } } })).toBeUndefined();
    expect(boteBett({ pilze: { bett: 'mond' } })).toBeUndefined();
    const asleep = withBote({}, { stage: 'faellig', schlaeft: true, blubbte: true });
    expect(boteOf(dawnPilze(asleep))).toEqual({ stage: 'faellig', blubbte: true }); // am Morgen wieder draußen
    expect(schnirkelWaits(packs, [...OPEN_GATES])).toBe(true);
    expect(schnirkelWaits(packs, [...OPEN_GATES, 'pilze'])).toBe(false);
    expect(withoutLive('pilze', () => schnirkelWaits(packs, [...OPEN_GATES]))).toBe(false);
  });
});

describe('Schnirkel als Bote: Nacht und Morgen', () => {
  afterEach(() => forgetWorlds(1));

  it.each(BEDS)(
    'Bett %s: fällig beim Einschlafen, die kleine Schnecke auf der Decke, morgens Schnirkel daneben',
    (realm) => {
      const w = worldFor(7);
      const night = sleepThere(awake(w, realm), w);
      expect(boteOf(night.s.packs)).toEqual({ stage: 'faellig' });
      expect(boteBett(night.s.packs)).toBe(realm);
      expect(bote(night.events)).toContain('appear');
      expect(boteFx({ type: 'herald', what: 'appear', id: BOTE, x: 0, y: 0 })?.score).toEqual([]); // stumm
      expect(schnirkel.route(w, night.s)).toBeUndefined(); // nachts steht sie noch nicht da
      const snail = boteBodies(night.s, w, AT).filter((b) => b.id === 'pilze:nachtschnecke');
      expect(snail).toHaveLength(1);
      const [bx, by] = w.homes[realm].bed;
      expect(Math.abs(snail[0]!.x - bx)).toBeLessThan(0.5);
      expect(Math.abs(snail[0]!.y - by)).toBeLessThan(0.5);
      const morning = wake(night.s, w);
      // die Taste, die weckt, tippt die kleine Schnecke an: einmal „blubb“ (gleich gespeichert), nie wieder
      expect(bote(morning.events).filter((x) => x === 'blubb')).toHaveLength(1);
      expect(boteOf(morning.s.packs)?.blubbte).toBe(true);
      expect(torOn(morning.s)).toBe(true);
      expect(boteBodies(morning.s, w, AT).some((b) => b.id === 'pilze:nachtschnecke')).toBe(false);
      const seat = seatAt(w, realm)!;
      expect(seat, 'Platz am Bett').toBeDefined();
      if (realm === 'wolken') {
        // am Wolkenbett wartet sie am Fuß der Treppe auf der Lichtung; der Morgen beginnt erst dort
        expect(w.realm(...seat)).toBe('lichtung');
        expect(morningAt(morning.s)).toBeUndefined();
        expect(schnirkel.route(w, morning.s)).toBeDefined();
        return;
      }
      expect(key(snailAt(morning.s, w)!)).toBe(key(seat));
      expect(w.realm(...seat)).toBe(realm);
      const start = morningAt(morning.s)!;
      expect(start).toBe(morning.s.wokeAt);
      // die Fühler wackeln eine Weile, dann still; reduziert immer still
      const at = (t: number) => ({ ...morning.s, tick: start + t });
      expect(feelAt(at(0), false)).toBe(0);
      expect(feelAt(at(MORNING.feel), false)).toBeGreaterThan(0);
      expect(feelAt(at(MORNING.feel), true)).toBe(0);
      expect(feelAt(at(MORNING.still), false)).toBe(0);
      // am Bett kein Halteplatz, das Wägelchen steht da
      const look = schnirkelBodies(at(2), w, AT);
      expect(look.some((b) => b.id.startsWith('schnirkel:platz'))).toBe(false);
      expect(look.some((b) => b.id === SCHNIRKEL_ID)).toBe(true);
      // einmal ein „blubb“, zu seinem Takt, wo das Kind sie sieht
      const calls = bote(run(morning.s, w, ticks(MORNING.call + 10)).events).filter((x) => x === 'call');
      expect(calls).toHaveLength(1);
      expect(boteFx({ type: 'herald', what: 'call', id: BOTE, x: 0, y: 0 })?.score).toEqual(MORNING_BLUBB);
      // Glitzi führt zu Schnirkel am Bett, mit Vorrang
      const sight = torSight(schnirkel);
      expect(sight.first).toBe(true);
      expect(sight.cells(w, morning.s).map(key)).toEqual([key(seat)]);
    },
  );

  it('schläft das Kind vor der Fahrt wieder ein, wartet sie morgens am neuen Bett; die kleine Schnecke macht nur einmal „blubb“', () => {
    const w = worldFor(7);
    const first = due(w, 'lichtung').s;
    const [bx, by] = w.homes.wasser.bed;
    const there = run({ ...first, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }]).s;
    const again = sleepThere(there, w);
    expect(bote(again.events)).toContain('nap');
    expect(boteBett(again.s.packs)).toBe('wasser');
    const morning = wake(again.s, w);
    expect(bote(morning.events)).not.toContain('blubb');
    expect(key(snailAt(morning.s, w)!)).toBe(key(seatAt(w, 'wasser')!));
  });

  it('zur „ins Bett“-Zeit: ins Haus zurückgezogen, das Wägelchen schläft, kein „blubb“; am nächsten Spieltag wieder draußen', () => {
    const w = worldFor(7);
    const night = sleepThere(awake(w, 'lichtung'), w, true);
    expect(boteOf(night.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    const morning = wake(night.s, w);
    expect(torAsleep(morning.s)).toBe(true);
    expect(morningAt(morning.s)).toBeUndefined();
    expect(bote(run(morning.s, w, ticks(MORNING.call + 5)).events)).not.toContain('call');
    expect(torSight(schnirkel).cells(w, morning.s)).toEqual([]);
    const seat = seatAt(w, 'lichtung')!;
    const near = beside(morning.s, w, seat, schnirkel.route(w, morning.s)!.on)!;
    const nudge = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
    expect(nudge.s.ride).toBeUndefined();
    expect(nudge.events.some((e) => e.type === 'ride' && e.what === 'snore')).toBe(true);
    const next = { ...morning.s, packs: dawnPilze(morning.s.packs) as Record<string, unknown> };
    expect(torAsleep(next)).toBe(false);
    expect(torSight(schnirkel).cells(w, next).map(key)).toEqual([key(seat)]);
  });

  it('wird es Abend, bevor das Kind einsteigt, zieht sie sich ins Haus zurück (gleich gespeichert)', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const evening = run({ ...s, late: true }, w, [TICK]);
    expect(boteOf(evening.s.packs)).toMatchObject({ stage: 'faellig', schlaeft: true });
    expect(evening.events.some((e) => e.type === 'herald' && e.what === 'nap' && e.persist)).toBe(true);
    expect(torAsleep(evening.s)).toBe(true);
  });

  it('vor der Wasserwelt kommt sie nie, auch wenn jede Art getroffen ist, und das Pilztor zeigt nichts von ihr', () => {
    const w = worldFor(7);
    const s = awake(w, 'lichtung', {}, ALL_MET, ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand']);
    expect(boteWanted(s)).toBe(false);
    const night = sleepThere(s, w);
    expect(boteOf(night.s.packs)).toBeUndefined();
    expect(lacks(night.s, 'pilze')).toBeUndefined();
  });

  it('am Wolkenbett: Glitzi fliegt zum Fuß der Treppe, erst dort beginnt der Morgen und sie macht einmal „blubb“', () => {
    const w = worldFor(7);
    const s = due(w, 'wolken').s;
    expect(waitsAtFoot(s.packs, s.openGates)).toBe(true);
    const flown = flyToFoot(s, w);
    expect(w.realm(flown.s.player.x, flown.s.player.y)).toBe('lichtung');
    const start = morningAt(flown.s)!;
    expect(start).toBe(flown.s.alighted!.at);
    const after = run(flown.s, w, ticks(MORNING.call + 10));
    expect(bote(after.events).filter((x) => x === 'call')).toHaveLength(1);
    expect(after.s.animals.some((a) => a.id === DRACHE)).toBe(true);
  });
});

describe('Mit Schnirkel zum Pilztor: von jedem Bett bis ans Pilzbett', () => {
  afterEach(() => forgetWorlds(1));

  it.each(BEDS)(
    'vom Bett %s: Halt vor dem Tor, ein Tritt auf den Pilzhut, die Ranken rollen sich auf, Melodie, Pilzbett',
    (realm) => {
      const w = worldFor(7);
      let s = due(w, realm).s;
      if (realm === 'wolken') s = run(flyToFoot(s, w).s, w, ticks(2)).s;
      const seat = snailAt(s, w)!;
      expect(seat).toBeDefined();
      const r = schnirkel.route(w, s)!;
      expect(holdOf(r)).toBeDefined();
      const hold = holdSpot(s, w)!;
      const g = w.gates.get('pilze')!;
      expect(hidden(g, [Math.round(hold.x), Math.round(hold.y)]), 'Halt im Bild').toBe(false);
      let heldTicks = 0;
      let ajar = 0;
      let golden = false;
      let kidOnHat = false;
      let lights = 0;
      const pomfs: (number | undefined)[] = [];
      const done = ride(s, w, seat, (cur, events) => {
        if (cur.heave?.gate === 'pilze') {
          heldTicks++;
          expect(lacks(cur, 'pilze')).toBeUndefined();
          const b = boteBodies(cur, w, AT);
          if (b.some((x) => x.key === 'pilze:hutrand:0')) golden = true;
          if (b.some((x) => x.id === KIND_ID && x.seat)) kidOnHat = true;
          lights = Math.max(lights, b.filter((x) => x.key === 'pilze:fuehlerlicht').length);
        }
        ajar = Math.max(ajar, pilzAjar(cur, false)?.[1] ?? 0);
        for (const e of events) if (e.type === 'herald' && e.id === BOTE && e.what === 'pomf') pomfs.push(e.n);
      });
      const all = done.events;
      expect(heldTicks).toBeGreaterThanOrEqual(STEP_FROM + STEP_ALONE + FEEL + OPEN);
      // ohne Taste hüpft das Kind von selbst auf den Hut: Ein Fehlschlag ist nicht möglich
      expect(pomfs).toEqual([0]);
      expect(golden).toBe(true);
      expect(kidOnHat).toBe(true);
      expect(lights).toBeGreaterThan(3);
      expect(ajar).toBe(1);
      expect(all.some((e) => e.type === 'gate' && e.id === 'pilze')).toBe(true);
      expect(bote(all).filter((x) => x === 'song')).toHaveLength(1);
      expect(bote(all).filter((x) => x === 'feel')).toHaveLength(1);
      expect(all.filter((e) => e.type === 'ride' && e.what === 'alight')).toHaveLength(1); // niemand steigt um
      // angekommen am Pilzbett: der Pilzwald offen, Schnirkel pendelt ab jetzt
      expect(done.s.openGates).toContain('pilze');
      expect(boteOf(done.s.packs)?.stage).toBe('offen');
      expect(ridden(done.s.packs, SCHNIRKEL)).toBe(true);
      expect(w.realm(done.s.player.x, done.s.player.y)).toBe('pilze');
      expect(torOn(done.s)).toBe(false);
      expect(schnirkel.route(w, done.s)).toBe(schnirkelRoute(w));
      expect(schnirkel.links?.(done.s)).toBe(true);
      expect(done.s.heave).toBeUndefined();
    },
  );

  it('ein Pfeil lässt das Kind früher auf den Hut hüpfen, weitere federn mit „pomf“; vorher hüpft die Figur nur', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const seat = snailAt(s, w)!;
    const pomfs: number[] = [];
    let hops = 0;
    let start = -1;
    let first = -1;
    const done = ride(
      s,
      w,
      seat,
      (cur, events) => {
        if (cur.heave?.gate === 'pilze' && start < 0) start = cur.tick;
        for (const e of events) {
          if (e.type === 'hop' && cur.heave) hops++;
          if (e.type === 'herald' && e.what === 'pomf') {
            pomfs.push(e.n!);
            if (first < 0) first = cur.tick;
          }
        }
      },
      (cur) =>
        cur.heave?.gate === 'pilze' && (cur.heave.n === 0 || cur.tick < cur.heave.at) && cur.tick % 6 === 0
          ? 'n'
          : undefined,
    );
    expect(hops).toBeGreaterThan(0);
    expect(first - start).toBeGreaterThanOrEqual(STEP_FROM);
    expect(first - start).toBeLessThan(STEP_FROM + STEP_ALONE);
    expect(pomfs.length).toBeGreaterThan(2);
    expect(pomfs.slice(0, 3)).toEqual([0, 1, 2]);
    expect(done.s.openGates).toContain('pilze');
  });

  it('neu geladen mitten im Ritual: Das Tor bleibt zu, Schnirkel wartet wieder am Bett; einmal offen bleibt offen', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const seat = snailAt(s, w)!;
    let mid: State | undefined;
    const done = ride(s, w, seat, (cur) => {
      if (!mid && cur.heave?.gate === 'pilze' && cur.heave.n === 1) mid = cur;
    });
    expect(mid).toBeDefined();
    const file = (st: State) =>
      JSON.parse(JSON.stringify(withProgress(newWorld('a', 7, 'Welt'), progressOf(st)))) as SavedWorld;
    const reloaded = wake(run(initialState(w, progressFrom(file(mid!))), w, [TICK]).s, w).s;
    expect(reloaded.openGates).not.toContain('pilze');
    expect(reloaded.heave).toBeUndefined();
    expect(boteOf(reloaded.packs)?.stage).toBe('faellig');
    expect(key(snailAt(reloaded, w)!)).toBe(key(seatAt(w, 'lichtung')!));
    const saved = file(done.s);
    expect(migrate(saved)).toEqual(saved);
    expect(saved.openGates).toContain('pilze');
    const again = run(initialState(w, progressFrom(saved)), w, [TICK]);
    expect(again.s.openGates).toContain('pilze');
    expect(boteOf(again.s.packs)?.stage).toBe('offen');
    expect(schnirkel.route(w, again.s)).toBe(schnirkelRoute(w));
    // geladen mitten in der Fahrt hinein (Tor offen, ohne Fahrt): offen, Schnirkel an ihrem Halt am Pilzbett
    const loaded = run({ ...s, openGates: [...OPEN_GATES, 'pilze'] }, w, [TICK]).s;
    expect(boteOf(loaded.packs)?.stage).toBe('offen');
    expect(schnirkel.route(w, loaded)).toBe(schnirkelRoute(w));
    expect(schnirkel.links?.(loaded)).toBe(true);
    expect(loaded.docked?.[SCHNIRKEL]).toBe('home');
  });

  it('zu Fuß vor dem Pilztor geht es nie auf, auch nicht mit fälliger Schnirkel; „Noch nicht“ zeigt, was fehlt', () => {
    const w = worldFor(7);
    const plate = plateMid(w.gates.get('pilze')!);
    let s: State = { ...due(w, 'lichtung').s, player: { x: plate[0], y: plate[1], dir: 'n' }, still: 0 };
    s = run(s, w, ticks(120)).s;
    expect(s.openGates).not.toContain('pilze');
    expect(s.heave).toBeUndefined();
    expect(lacks(s, 'pilze')).toBe('schnirkel');
    const wasserMissing = awake(
      w,
      'lichtung',
      {},
      ALL_MET.filter((id) => !id.startsWith('wasser:')),
    );
    expect(lacks(wasserMissing, 'pilze')).toBe(REGIONS.find((r) => r.id === 'wasser')!.animals[0]!.species);
    expect(lacks({ ...s, openGates: [...OPEN_GATES, 'pilze'] }, 'pilze')).toBeUndefined();
    expect(lacks(s, 'wasser')).toBeUndefined();
  });

  it('Töne aus der Pentatonik, leise, nichts im Takt; Gold nur am Rand des Pilzhuts; kein Rot', () => {
    const fx = (what: 'pomf' | 'song' | 'blubb' | 'call' | 'nap' | 'arrive' | 'appear' | 'feel', n?: number) =>
      boteFx({ type: 'herald', what, id: BOTE, x: 0, y: 0, ...(n !== undefined && { n }) })!;
    expect(fx('pomf', 0).score).toEqual(plateTones('pilze', 0));
    expect(fx('song').score).toEqual(PILZ_SONG);
    expect(PILZ_SONG.map((t) => t[0])).toEqual(PILZE_MELODY.notes.map((n) => n[0]));
    expect(fx('song').heart).toBe(true);
    expect(fx('blubb').score).toEqual(SMALL_BLUBB);
    expect(fx('call').score).toEqual(MORNING_BLUBB);
    for (const what of ['nap', 'arrive', 'appear', 'feel'] as const) expect(fx(what).score).toEqual([]);
    expect(boteFx({ type: 'herald', what: 'call', id: 'wasser:otter', x: 0, y: 0 })).toBeUndefined();
    for (const [hz, , wave, gain, slide] of [...SMALL_BLUBB, ...MORNING_BLUBB, ...PILZ_SONG]) {
      expect(penta(hz), `${hz} Hz`).toBe(true);
      expect(penta(hz * slide), `${hz * slide} Hz`).toBe(true);
      expect(['sine', 'triangle']).toContain(wave);
      expect(gain).toBeLessThanOrEqual(0.05);
    }
    for (const [, , , gain] of SMALL_BLUBB) expect(gain).toBeLessThanOrEqual(0.02);
    const colors = [...Object.values(RITUAL_COLORS).flat(), ...Object.values(SCHNIRKEL_COLORS).flat()].map((c) =>
      String(c).toLowerCase(),
    );
    expect(colors).not.toContain(GOLD.side.toLowerCase());
    expect(colors).not.toContain(GOLD.top.toLowerCase());
    for (const c of colors.filter((x) => /^#[0-9a-f]{6}$/.test(x))) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      expect(r! - Math.max(g!, b!), `${c} ist kein Rot`).toBeLessThan(90);
    }
  });

  it('ihr „blubb“ am Morgen ist ihr Ton (E5 → D5 hinab), kein Signal einer Fahrt und nicht das der kleinen Schnecke', () => {
    const notes = MORNING_BLUBB.map((t) => t[0]);
    expect(notes).toEqual(PILZE_BEINGS.schnirkel.tone.notes);
    expect(notes).toEqual([659.25, 587.33]);
    // als Folge in keinem Signal enthalten, auch nicht in ihrem eigenen C5 → D5 → E5
    const within = (sig: readonly number[]) =>
      sig.some((_, i) => notes.every((hz, k) => Math.abs((sig[i + k] ?? 0) - hz) < 0.01));
    expect(within(SCHNIRKEL_SPEC.signal)).toBe(false);
    expect(RIDES.filter((r) => within(r.signal)).map((r) => r.id)).toEqual([]);
    expect(notes).not.toEqual(SMALL_BLUBB.map((t) => t[0]));
  });

  it('der Rand des Pilzhuts liegt ganz außerhalb der Platte, golden oder hell; die kleine Schnecke ist klein', () => {
    const [lf, lr] = HUT_HALF;
    for (const lit of [false, true]) {
      for (const [f, r, , l, wd] of hutRing(lit)) {
        const outside = f >= lf || f + l <= -lf || r >= lr || r + wd <= -lr;
        expect(outside, `${f},${r}`).toBe(true);
      }
    }
    expect(hutRing(false).every((p) => p[6] === GOLD.side && p[7] === GOLD.top)).toBe(true);
    expect(hutRing(true).some((p) => p[6] === GOLD.side)).toBe(false);
    const across = Math.max(...NACHTSCHNECKE.map((p) => p[1] + p[4])) - Math.min(...NACHTSCHNECKE.map((p) => p[1]));
    expect(across).toBeGreaterThan(0.1);
    expect(across).toBeLessThan(0.7);
    expect(NACHTSCHNECKE_SCALE).toBeLessThan(0.5);
  });

  it('das Tor geht erst auf, wenn Schnirkel die Ranken berührt; reduziert springt es; das Kind steht nur im Ritual draußen', () => {
    const base = { tick: 100 };
    expect(pilzAjar({ ...base, heave: { gate: 'pilze', n: 0, at: 90 } }, false)).toEqual(['pilze', 0]);
    // erster Tritt bei 100: offen bei 100 + FEEL + OPEN, die Ranken rollen ab 100 + FEEL
    const at = 100 + FEEL + OPEN;
    expect(pilzAjar({ tick: 100 + FEEL, heave: { gate: 'pilze', n: 1, at, on: 0, hop: 100 } }, false)).toEqual([
      'pilze',
      0,
    ]);
    const rolling = pilzAjar({ tick: 100 + FEEL + 10, heave: { gate: 'pilze', n: 1, at, on: 0, hop: 100 } }, false)!;
    expect(rolling[1]).toBeGreaterThan(0);
    expect(rolling[1]).toBeLessThan(1);
    expect(pilzAjar({ tick: 100 + FEEL + 10, heave: { gate: 'pilze', n: 1, at } }, true)).toEqual(['pilze', 0]);
    expect(pilzAjar({ tick: at, heave: { gate: 'pilze', n: 1, at } }, true)).toEqual(['pilze', 1]);
    expect(pilzAjar({ ...base, heave: { gate: 'wasser', n: 3, at: 90 } }, false)).toBeNull();
    expect(phaseOf({ tick: 5 })).toBeUndefined();
    expect(kindOut({ tick: 100, heave: { gate: 'pilze', n: 0, at: 90 } }, 0, false)).toBe(false);
    expect(kindOut({ tick: 101, heave: { gate: 'pilze', n: 1, at, hop: 100 } }, 0, false)).toBe(true);
    expect(kindOut({ tick: at + 20, heave: { gate: 'pilze', n: 1, at, hop: 100 } }, 0, false)).toBe(false);
    expect(STEP_ALONE).toBeGreaterThan(STEP_FROM);
  });
});

describe('Mit dem Schalter aus bleibt alles beim Alten', () => {
  afterEach(() => forgetWorlds(1));

  it('ohne `PILZ_LIVE`: niemand wird fällig, das Pilztor zeigt nur sein Zeichen, es geht nie auf', () => {
    withoutLive('pilze', () => {
      const w = worldOf(
        7,
        [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK],
        {
          ...DUG,
          ...BUILT,
        },
      );
      const s = awake(w, 'lichtung');
      expect(pilzeWanted(s)).toBe(false);
      const night = sleepThere(s, w);
      expect(boteOf(night.s.packs)).toBeUndefined();
      expect(night.s.packs.pilze).toBeUndefined();
      expect(lacks(night.s, 'pilze')).toBeUndefined();
      expect(keyOf('pilze')).toBeUndefined();
    });
  });
});

/**
 * Freigeschaltet (PZ15): Ein Spielstand, wie ihn das Spiel vor dem Freischalten schrieb (Jonas' Stand nach der
 * Wasserwelt: Eis-, Höhlen-, Wolken-, Lava-, Wald-, Sand- und Muscheltor offen, jede Art vor dem Pilzwald getroffen,
 * Glitzi Begleiterin, Pünktchen, der Specht, die Erdmännchen und die Otter zu Hause, nichts vom Pilzwald gespeichert),
 * öffnet den Pilzwald ohne Blick hinein (`liveOn('pilze')` nur aus `PILZ_LIVE`) über Schlaf: keine Migration, kein neues
 * Format. Muster: „Freigeschaltet: das Muscheltor …“ in mitwachsen-otter.test.ts (#235 W12)
 */
describe('Freigeschaltet: das Pilztor geht für das Kind auf, über Schlaf, und bleibt gespeichert', () => {
  afterEach(() => {
    tryLive('pilze');
    shutLive([]);
    forgetWorlds(1);
  });

  const file = (st: State) =>
    JSON.parse(JSON.stringify(withProgress(newWorld('a', 7, 'Welt'), progressOf(st)))) as SavedWorld;

  it('ohne Blick hinein: alter Spielstand, fällig beim Einschlafen, Schnirkel am Bett, Pilzhut, offen; neu geladen weiter offen', () => {
    tryLive('pilze', false);
    expect(PILZ_LIVE).toBe(true);
    expect(liveOn('pilze')).toBe(true);
    const w = worldFor(7);
    settleLive(7); // wie beim Öffnen der Welt im Spiel: Seed 7 hat Platz, der Schalter bleibt an
    expect(liveOn('pilze')).toBe(true);
    // der Spielstand von vorher: nichts vom Pilzwald darin, geladen wie immer (durch JSON, `migrate` ändert nichts)
    const before = file(awake(w, 'lichtung'));
    expect(migrate(before)).toEqual(before);
    expect(before.openGates).toEqual([...OPEN_GATES]);
    expect(boteOf(progressFrom(before).packs)).toBeUndefined();
    const loaded = run(initialState(w, progressFrom(before)), w, [TICK]).s;
    expect(pilzeWanted(loaded)).toBe(true); // das Paket des Pilzwalds kommt schon vor dem Tor
    expect(boteOf(loaded.packs)).toBeUndefined(); // tagsüber kommt niemand
    // eingeschlafen im Bett der Lichtung: Schnirkel wird fällig, die kleine Schnecke sitzt auf der Decke, das Tor ist zu
    const night = sleepThere(awake(w, 'lichtung'), w);
    expect(boteOf(night.s.packs)).toEqual({ stage: 'faellig' });
    expect(boteBett(night.s.packs)).toBe('lichtung');
    expect(night.s.openGates).not.toContain('pilze');
    // gespeichert in der Nacht und neu geladen: morgens wartet Schnirkel mit dem Blattwägelchen am Bett
    const asleep = progressFrom(file(night.s));
    const morning = wake(run(initialState(w, asleep), w, [TICK]).s, w).s;
    expect(boteOf(morning.packs)?.stage).toBe('faellig');
    const seat = snailAt(morning, w)!;
    expect(seat).toBeDefined();
    expect(key(seat)).toBe(key(seatAt(w, 'lichtung')!));
    // mitfahren bis ans Pilzbett: ein Tritt auf den Pilzhut (von selbst), die Ranken rollen sich auf, das Tor geht auf
    const done = ride(morning, w, seat);
    expect(done.events.some((e) => e.type === 'gate' && e.id === 'pilze')).toBe(true);
    expect(done.s.openGates).toContain('pilze');
    expect(boteOf(done.s.packs)?.stage).toBe('offen');
    expect(w.realm(done.s.player.x, done.s.player.y)).toBe('pilze');
    // gespeichert wie immer und neu geladen: weiter offen, Schnirkel pendelt
    const saved = file(done.s);
    expect(migrate(saved)).toEqual(saved);
    const again = run(initialState(w, progressFrom(saved)), w, [TICK]).s;
    expect(again.openGates).toContain('pilze');
    expect(schnirkel.route(w, again)).toBe(schnirkelRoute(w));
    expect(liveOn('pilze')).toBe(true); // niemand hat den Blick hinein eingeschaltet
  });

  // Möglichkeit 1 aus PZ1 (`Region.staysShut`): In einer Welt, in der der Pilzwald keinen Platz findet (Seed 672), gilt
  // sein Schalter als aus; derselbe Spielstand ruft niemanden, das Paket kommt nie, das Pilztor bleibt zu
  it('in einer Welt ohne Platz für den Pilzwald (Seed 672): niemand wird fällig, das Pilztor bleibt zu', () => {
    tryLive('pilze', false);
    settleLive(672); // wie beim Öffnen dieser Welt im Spiel
    expect(liveOn('pilze')).toBe(false);
    const w = worldFor(672);
    expect(w.worlds).not.toContain('pilze');
    const s = awake(w, 'lichtung');
    expect(pilzeWanted(s)).toBe(false);
    const night = sleepThere(s, w);
    expect(boteOf(night.s.packs)).toBeUndefined();
    expect(night.s.packs.pilze).toBeUndefined();
    expect(keyOf('pilze')).toBeUndefined();
    expect(lacks(night.s, 'pilze')).toBeUndefined();
  });
});
