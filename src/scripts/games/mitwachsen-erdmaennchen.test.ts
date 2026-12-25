// Die Öffnung der Wüstenwelt (#217 Aufgabe 10, Plan docs/games/wuestenwelt.md, Entwurf „Wie kommen wir hin? Das
// Öffnen“): Schlüssel und Auslöser (jede Art samt Wald-Welt getroffen, dann in irgendeinem Bett schlafen; offene Tore
// fragen nie nach Arten der Wüste), Spielstand der Erdmännchen, die Sandrose in der Nacht, morgens der Sandhügel neben
// genau diesem Bett, drei Erdmännchen ploppen, pfeifen einmal, wo das Kind sie sieht, und buddeln den Sandsegler aus; von
// jedem Bett (Lichtung, Schneebett, Grottenbett, Kachelofen-Bett, Waldbett, Wolkenbett mit Glitzis kurzem Flug zum Fuß
// der Treppe) die Fahrt bis vor den Sandsteinbogen, das Ritual (drei Erdmännchen ploppen C4, E4, G4, drei Güsse aus der
// Kanne, das Tor geht auf, die Melodie der Tor-Geschichte) und hinein bis in die Oase; das Kamel legt sich ans Wasserloch
// und brummt; „ins Bett“-Zeit (die Erdmännchen schlafen, der Segler schnarcht, am nächsten Spieltag wach); „Noch nicht“
// am Sandtor; neu laden mitten im Ritual (das Tor bleibt zu, der Segler wartet wieder am Bett), einmal offen bleibt
// offen. Reine Regeln über `step` mit den Paketen wie im Spiel, Welten je Seed einmal. Hier im Kern, weil es mehrere
// Pakete zusammen prüft (Wüste und Glitzi aus der Wolkenwelt; Pakete importieren einander nicht).
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GATES, REGIONS, animalId, keyInPlay, keyOf, type RegionId } from '../../data/games/mitwachsen';
import { SAND_LIVE, liveOn, tryLive, withoutLive } from '../../data/games/mitwachsen-live';
import { SAND_SPECIES } from '../../data/games/mitwachsen-sand';
import { CARRIER } from '../../data/games/mitwachsen-abbau';
import { DIRS, RIGHT, type Dir } from '../../lib/games/front';
import { OPENING, unmet } from './mitwachsen-guide';
import { sandWanted } from './mitwachsen-pack';
import { parked } from './mitwachsen-ride-kit';
import { ridden } from './mitwachsen-ride-save';
import type { RideAt } from './mitwachsen-ride-view';
import { dawnSand, erdBett, erdOf, erdWaits, withErd, withErdBett } from './mitwachsen-erdmaennchen-save';
import { waitsAtFoot } from './mitwachsen-foot';
import { migrate, newWorld, progressFrom, withProgress, type SavedWorld } from './mitwachsen-save';
import { initialState, progressOf, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { canStep, standHeight, type World } from './mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  EIS_PACK,
  FAHRT_PACK,
  HOEHLE_PACK,
  LAVA_PACK,
  PACKS,
  SAND_PACK,
  WALD_PACK,
  WOLKEN_PACK,
  forgetWorlds,
  worldOf,
} from './test-worlds';
import { DRACHE, cushionOf } from './worlds/wolken/mitwachsen-drache';
import { footRoute } from './worlds/wolken/mitwachsen-flight';
import { ERD, KAMEL_TROT, MORNING, buriedAt, erdWanted, morningAt } from './worlds/sand/mitwachsen-erdmaennchen';
import {
  BURY,
  CAMEL_SONG,
  HUM,
  MOUND_SCALE,
  POP_NOTES,
  SPLASH,
  WHISTLE,
  erdBodies,
  erdFx,
  erdSeatOf,
  lacks,
} from './worlds/sand/mitwachsen-erdmaennchen-look';
import { ritualCells } from './worlds/sand/mitwachsen-erdmaennchen-platz';
import { KIND_ID } from './worlds/sand/mitwachsen-sand-giessen-look';
import { ERD_MODELS, KANNE } from '../../data/games/worlds/sand/mitwachsen-erdmaennchen-model';
import { GOLD } from '../../data/games/mitwachsen-portals';
import type { Part } from '../../lib/games/front';
import { OPEN, POPS, POURS, POUR_ALONE, POUR_FROM, phaseOf, sandAjar } from './worlds/sand/mitwachsen-sand-ritual';
import { SEGLER_SPEC, seglerRoute } from './worlds/sand/mitwachsen-segler';
import { handsFree, segler, torAsleep, torOn, torSight } from './worlds/sand/mitwachsen-segler-fahrt';
import { SEGLER_ID, seglerBodies, seglerTip } from './worlds/sand/mitwachsen-segler-look';
import { BEDS, NEAR_BED, holdOf, seatAt } from './worlds/sand/mitwachsen-segler-tor';
import { SAND_MELODY } from '../../data/games/mitwachsen-stories';

const RULES = [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, FAHRT_PACK, LAVA_PACK, WALD_PACK, SAND_PACK];
const TICK: Cmd = { type: 'tick' };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const PENTA = [0, 2, 4, 7, 9];
const penta = (hz: number) => PENTA.includes(((Math.round(12 * Math.log2(hz / 261.63)) % 12) + 12) % 12);

beforeEach(() => tryLive('sand'));
afterEach(() => tryLive('sand', false));
afterAll(() => forgetWorlds());

/** Welt eines Seeds mit allen Paketen, ganz gebautem Gleis, Wolken-, Lava-, Wald- und Wüstenwelt (Schalter an) */
function worldFor(seed: number): World {
  tryLive('sand');
  return worldOf(seed, [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK], BUILT);
}

/** Alle Arten der Gegenden vor der Wüste getroffen (Lichtung, Eis-, Wolken-, Lava-, Wald- und Höhlenwelt) */
const ALL_MET = REGIONS.filter((r) => r.id !== 'sand').flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
const OPEN_GATES = ['eis', 'hoehle', 'wolken', 'lava', 'wald'] as const;
/** Glitzi ist Begleiter und liegt am Bett `realm`; Pünktchen und der Specht haben ihre Tore geöffnet */
const opened = (realm: RegionId): Record<string, unknown> => ({
  fahrt: { wolken: { stage: 'offen' } },
  wolken: { bett: realm },
  lava: { punkt: { stage: 'offen' } },
  wald: { specht: { stage: 'offen' } },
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
const erds = (events: readonly GameEvent[]) =>
  events.flatMap((e) => (e.type === 'herald' && e.id === ERD ? [e.what] : []));

/** Wach neben dem Bett der Gegend `realm`, alle Arten getroffen, Pakete `packs` */
function awake(w: World, realm: RegionId, packs: Record<string, unknown> = {}, met = ALL_MET): State {
  const s0 = initialState(w, { openGates: [...OPEN_GATES], met: [...met], packs: { ...opened(realm), ...packs } });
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

/** Wo der Segler gerade steht, wenn er nicht fährt */
const seglerAt = (s: State, w: World) => {
  const r = segler.route(w, s);
  return r && parked(SEGLER_SPEC, r, s, w)?.seat;
};

/** Fällig gemacht am Bett `realm`, aufgewacht */
const due = (w: World, realm: RegionId): Run => {
  const night = sleepThere(awake(w, realm), w);
  const morning = wake(night.s, w);
  return { s: morning.s, events: [...night.events, ...morning.events] };
};

/** In den Segler am Sitz `seat` steigen (neuer Druck dorthin) und fahren, bis die Figur ausgestiegen ist */
function ride(
  s: State,
  w: World,
  seat: readonly [number, number],
  each?: (s: State, events: GameEvent[]) => void,
  press?: (s: State) => boolean,
): Run {
  const r = segler.route(w, s);
  const near = beside(s, w, seat, r?.on)!;
  expect(near, 'Platz neben dem Sitz').not.toBeNull();
  const first = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
  const all = [...first.events];
  let cur = first.s;
  for (let i = 0; i < 4000 && (cur.ride || i === 0); i++) {
    const t = run(cur, w, press?.(cur) ? [{ type: 'move', dir: 'n', fresh: true }, TICK] : [TICK]);
    cur = t.s;
    each?.(cur, t.events);
    all.push(...t.events);
  }
  return { s: cur, events: all };
}

/** Am Wolkenbett: Glitzi fliegt das Kind zum Fuß der Treppe; der Zustand danach (zwei Takte nach dem Absteigen) */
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

describe('Die Erdmännchen: Schlüssel und Auslöser', () => {
  it('sie sind der Schlüssel des Sandtors nach der Wald-Welt, mit dem Schalter (seit Aufgabe 14 an); ohne blieb es zu', () => {
    expect(SAND_LIVE).toBe(true);
    tryLive('sand', false);
    expect(liveOn('sand')).toBe(true); // der Blick hinein zurückgenommen: freigeschaltet bleibt sie an
    // zum Vergleich ohne den Schalter (`withoutLive`, nur Tests): kein Schlüssel, die Erdmännchen kommen nie
    expect(withoutLive('sand', () => [liveOn('sand'), keyOf('sand')])).toEqual([false, undefined]);
    expect(withoutLive('sand', () => sandWanted({ openGates: [...OPEN_GATES], met: ALL_MET }))).toBe(false);
    expect(sandWanted({ openGates: [...OPEN_GATES], met: ALL_MET })).toBe(true);
    expect(keyOf('sand')).toBe('erdmaennchen');
    expect(GATES.find((g) => g.id === 'sand')?.opens).toEqual({ key: 'erdmaennchen', after: 'wald' });
    expect(keyInPlay('sand', ['eis', 'hoehle', 'wolken', 'lava'])).toBe(false);
    expect(keyInPlay('sand', [...OPEN_GATES])).toBe(true);
    expect(CARRIER.sand).toBe('erdmaennchen'); // der Platzhalter-Träger Hase ist ersetzt
  });

  it('getroffen genügt, samt Wald-Welt; Arten der Wüste braucht es nicht; das Tor muss zu sein', () => {
    const s = { openGates: [...OPEN_GATES], met: ALL_MET };
    expect(sandWanted(s)).toBe(true);
    expect(erdWanted(s)).toBe(true);
    const waldMissing = ALL_MET.filter((id) => !id.startsWith('wald:'));
    expect(sandWanted({ ...s, met: waldMissing })).toBe(false);
    expect(erdWanted({ ...s, met: waldMissing })).toBe(false);
    expect(sandWanted({ ...s, openGates: [...OPEN_GATES, 'sand'] })).toBe(false);
    expect(erdWanted({ ...s, openGates: ['eis', 'hoehle', 'wolken', 'lava'] })).toBe(false);
  });

  it('offene Tore fragen nie nach Arten der Wüste: Glitzi, Pünktchen, der Specht und die Erdmännchen selbst', () => {
    const sand = new Set(Object.keys(SAND_SPECIES));
    const open = [...OPEN_GATES, 'sand'] as const;
    for (const opening of [OPENING.wolken, OPENING.lava, OPENING.wald, OPENING.sand]) {
      expect(unmet({ openGates: [...open], met: ALL_MET }, opening)).toBeUndefined();
      for (let n = 0; n < ALL_MET.length; n += 3) {
        const missing = unmet({ openGates: [...open], met: ALL_MET.slice(n + 1) }, opening);
        if (missing) expect(sand.has(missing), `${missing}`).toBe(false);
      }
    }
    // die Erdmännchen sind keine Art der Leiste
    expect(REGIONS.find((r) => r.id === 'sand')!.animals.map((a) => a.species)).not.toContain('erdmaennchen');
  });
});

describe('Die Erdmännchen: Spielstand', () => {
  it('liest und schreibt `packs.sand` ohne neues Format; kaputte Einträge fallen weg, Früchte und Burg bleiben', () => {
    expect(erdOf({})).toBeUndefined();
    expect(erdOf({ sand: { erdmaennchen: { stage: 'kaputt' } } })).toBeUndefined();
    expect(erdOf({ sand: { erdmaennchen: 'faellig' } })).toBeUndefined();
    expect(erdOf({ sand: { erdmaennchen: { stage: 'offen', kamel: 'mond' } } })).toEqual({ stage: 'offen' });
    const p = withErdBett(withErd({ sand: { fruechte: [1], burg: 2 }, wald: { x: 2 } }, { stage: 'faellig' }), 'eis');
    expect(p).toEqual({
      sand: { fruechte: [1], burg: 2, erdmaennchen: { stage: 'faellig' }, bett: 'eis' },
      wald: { x: 2 },
    });
    expect(erdBett({ sand: { bett: 'mond' } })).toBeUndefined();
    // am nächsten echten Spieltag wachen sie auf, das Kamel liegt nicht mehr am Wasserloch; sonst dasselbe Objekt
    const nap = withErd({}, { stage: 'faellig', schlaeft: true });
    expect(erdOf(dawnSand(nap))).toEqual({ stage: 'faellig' });
    const camel = withErd({}, { stage: 'offen', kamel: 'liegt' });
    expect(erdOf(dawnSand(camel))).toEqual({ stage: 'offen' });
    const same = withErd({}, { stage: 'faellig' });
    expect(dawnSand(same)).toBe(same);
    // er wartet nur, solange das Tor zu ist und der Schlüssel im Spiel
    expect(erdWaits(same, [...OPEN_GATES])).toBe(true);
    expect(erdWaits(same, [...OPEN_GATES, 'sand'])).toBe(false);
    expect(erdWaits(same, ['eis', 'hoehle', 'wolken', 'lava'])).toBe(false);
    expect(erdWaits(withErd({}, { stage: 'offen' }), [...OPEN_GATES])).toBe(false);
    expect(erdWaits(nap, [...OPEN_GATES])).toBe(false); // seit dem Abend schlafend: erst am nächsten Spieltag
    // Glitzi fliegt vom Wolkenbett zum Fuß der Treppe, wenn der Segler dort wach wartet (wie beim Traktor)
    expect(waitsAtFoot(same, [...OPEN_GATES])).toBe(true);
    expect(waitsAtFoot(nap, [...OPEN_GATES])).toBe(false);
  });

  it('die Hände werden frei, wenn das Kind in die Fahrt der Öffnung steigt', () => {
    const hands = { basket: true, shrooms: true, bucket: true, fish: true, apples: true, fruit: 'dattel' };
    handsFree(hands);
    expect(hands).toEqual({ basket: false, shrooms: false, bucket: false, fish: false });
  });
});

describe('Die Erdmännchen: Nacht und Morgen', () => {
  afterEach(() => forgetWorlds(1));

  it.each(BEDS)(
    'Bett %s: fällig beim Einschlafen, die Sandrose still auf der Decke, morgens der Sandhügel',
    (realm) => {
      const w = worldFor(7);
      const night = sleepThere(awake(w, realm), w);
      expect(erdOf(night.s.packs)).toEqual({ stage: 'faellig' });
      expect(erdBett(night.s.packs)).toBe(realm);
      expect(erds(night.events)).toContain('appear');
      expect(erdFx({ type: 'herald', what: 'appear', id: ERD, x: 0, y: 0 })?.score).toEqual([]); // stumm
      expect(segler.route(w, night.s)).toBeUndefined(); // nachts steht er noch nicht da
      const rose = erdBodies(night.s, w, AT).filter((b) => b.id === 'sand:rose');
      expect(rose).toHaveLength(1);
      const [bx, by] = w.homes[realm].bed;
      expect(Math.abs(rose[0]!.x - bx)).toBeLessThan(0.5);
      expect(Math.abs(rose[0]!.y - by)).toBeLessThan(0.5);
      const late = erdBodies({ ...night.s, tick: night.s.sleptAt + 200 }, w, AT)[0]!;
      expect(erdBodies(night.s, w, { ...AT, reduced: true })[0]!.z).toBeCloseTo(late.z);
      const morning = wake(night.s, w);
      expect(torOn(morning.s)).toBe(true);
      expect(erdBodies(morning.s, w, AT).some((b) => b.id === 'sand:rose')).toBe(false); // wach: keine Rose mehr
      const seat = seatAt(w, realm)!;
      if (realm === 'wolken') {
        // am Wolkenbett wartet der Segler am Fuß der Treppe auf der Lichtung; der Morgen beginnt erst dort
        expect(w.realm(...seat)).toBe('lichtung');
        expect(morningAt(morning.s)).toBeUndefined();
        expect(segler.route(w, morning.s)).toBeDefined();
        return;
      }
      expect(key(seglerAt(morning.s, w)!)).toBe(key(seat));
      expect(w.realm(...seat)).toBe(realm);
      expect(Math.max(Math.abs(seat[0] - bx), Math.abs(seat[1] - by))).toBeLessThanOrEqual(NEAR_BED);
      expect(seat[1]).toBeGreaterThan(by); // vor dem Bett, zur Kamera hin
      // der Morgen: Hügel und Erdmännchen; der Segler steckt im Sand, bis sie buddeln
      const start = morningAt(morning.s)!;
      expect(start).toBe(morning.s.wokeAt);
      expect(buriedAt(morning.s)).toBe(1);
      const at = (t: number) => ({ ...morning.s, tick: start + t });
      expect(erdBodies(at(2), w, AT).some((b) => b.id === 'sand:huegel')).toBe(true);
      expect(erdBodies(at(2), w, AT).filter((b) => b.id.startsWith('sand:erd:'))).toHaveLength(0);
      expect(erdBodies(at(MORNING.pop[2] + 1), w, AT).filter((b) => b.id.startsWith('sand:erd:'))).toHaveLength(3);
      const digging = erdBodies(at(MORNING.dig + 6), w, AT);
      expect(digging.filter((b) => b.key.startsWith('sand:erd:dig'))).toHaveLength(3);
      expect(digging.some((b) => b.id.startsWith('sand:puff'))).toBe(true);
      expect(buriedAt(at(MORNING.dig + 12))).toBeGreaterThan(0);
      expect(buriedAt(at(MORNING.dig + 12))).toBeLessThan(1);
      expect(buriedAt(at(MORNING.up))).toBe(0);
      // danach sitzen sie auf der Bordwand (im Modell des Seglers), kein Hügel mehr
      expect(erdBodies(at(MORNING.hop + 1), w, AT)).toEqual([]);
      expect(erdSeatOf(at(MORNING.hop + 1), false)).toBe('wach');
      expect(erdSeatOf(at(5), false)).toBeUndefined();
      expect(erdSeatOf(at(5), true)).toBe('wach'); // reduziert: gleich auf der Bordwand
      const sailer = seglerBodies(at(MORNING.hop + 1), w, AT).find((b) => b.id === SEGLER_ID)!;
      expect(sailer.key).toContain(':wach:');
      const buried = seglerBodies(at(2), w, AT).find((b) => b.id === SEGLER_ID)!;
      expect(sailer.z - buried.z).toBeCloseTo(BURY);
      // am Bett kein Halteplatz (dort liegt der Hügel)
      expect(seglerBodies(at(2), w, AT).some((b) => b.id.startsWith('segler:platz'))).toBe(false);
      // einmal ein Pfiff, zu seinem Takt, wo das Kind sie sieht
      const whistles = erds(run(morning.s, w, ticks(MORNING.whistle + 10)).events).filter((x) => x === 'call');
      expect(whistles).toHaveLength(1);
      expect(erdFx({ type: 'herald', what: 'call', id: ERD, x: 0, y: 0 })?.score).toEqual(WHISTLE);
      // Glitzi führt zum Segler am Bett, mit Vorrang
      const sight = torSight(segler);
      expect(sight.first).toBe(true);
      expect(sight.cells(w, morning.s).map(key)).toEqual([key(seat)]);
    },
  );

  it('steigt das Kind ein, solange sie noch buddeln, ist der Morgen vorbei: Segler frei, kein Hügel, nur einmal sie', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s; // zwei Takte nach dem Aufwachen
    const start = morningAt(s)!;
    expect(s.tick - start).toBeLessThan(MORNING.dig);
    const free = seglerBodies({ ...s, tick: start + MORNING.hop + 1 }, w, AT).find((b) => b.id === SEGLER_ID)!;
    const seat = seglerAt(s, w)!;
    const near = beside(s, w, seat, segler.route(w, s)!.on)!;
    const on = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]).s;
    expect(on.ride?.id).toBe('segler');
    expect(on.tick - start).toBeLessThan(MORNING.dig);
    expect(morningAt(on)).toBeUndefined();
    expect(buriedAt(on)).toBe(0);
    const sailer = seglerBodies(on, w, AT).find((b) => b.id === SEGLER_ID)!;
    expect(sailer.z).toBeCloseTo(free.z, 1); // steht frei, nicht im Sand
    // kein Hügel, keine Erdmännchen am Platz: Sie sitzen zur Seite gerückt im Segler, nur dort
    const left = erdBodies(on, w, AT).filter((b) => b.id === 'sand:huegel' || b.id.startsWith('sand:erd:'));
    expect(left).toEqual([]);
    expect(erdSeatOf(on, false)).toBe('seite');
    const later = run(on, w, ticks(MORNING.whistle + 5));
    expect(erds(later.events)).not.toContain('call'); // kein Pfiff mehr
  });

  it('der Pfiff kommt genau einmal, auch wenn das Kind zu seinem Takt Tasten drückt', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const start = morningAt(s)!;
    const before = run(s, w, ticks(start + MORNING.whistle - 1 - s.tick));
    expect(before.s.tick).toBe(start + MORNING.whistle - 1);
    const keys: Cmd[] = [
      { type: 'move', dir: 'e' },
      TICK,
      { type: 'move', dir: 'w' },
      { type: 'action' },
      { type: 'move', dir: 'e' },
      TICK,
      { type: 'move', dir: 'w' },
    ];
    const at = run(before.s, w, keys);
    expect(erds([...before.events, ...at.events]).filter((x) => x === 'call')).toHaveLength(1);
  });

  it('schläft das Kind vor der Fahrt wieder ein, wartet der Segler morgens am neuen Bett', () => {
    const w = worldFor(7);
    const first = due(w, 'lichtung').s;
    const [bx, by] = w.homes.eis.bed;
    const there = run({ ...first, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }]).s;
    const again = sleepThere(there, w);
    expect(erds(again.events)).toContain('nap'); // schon fällig: nur das neue Bett
    expect(erdBett(again.s.packs)).toBe('eis');
    expect(key(seglerAt(wake(again.s, w).s, w)!)).toBe(key(seatAt(w, 'eis')!));
  });

  it('zur „ins Bett“-Zeit: eingerollt im Segler, er schnarcht beim Anstoßen, kein Pfiff; am nächsten Spieltag wach', () => {
    const w = worldFor(7);
    const night = sleepThere(awake(w, 'lichtung'), w, true);
    expect(erdOf(night.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    const morning = wake(night.s, w);
    expect(torAsleep(morning.s)).toBe(true);
    expect(morningAt(morning.s)).toBeUndefined();
    expect(erds(run(morning.s, w, ticks(MORNING.whistle + 5)).events)).not.toContain('call');
    expect(erdSeatOf(morning.s, false)).toBe('schlaeft');
    expect(torSight(segler).cells(w, morning.s)).toEqual([]);
    const seat = seatAt(w, 'lichtung')!;
    const near = beside(morning.s, w, seat, segler.route(w, morning.s)!.on)!;
    const nudge = run(near, w, [{ type: 'move', dir: near.player.dir, fresh: true }]);
    expect(nudge.s.ride).toBeUndefined(); // niemand steigt ein
    expect(nudge.events.some((e) => e.type === 'ride' && e.what === 'snore')).toBe(true);
    const next = { ...morning.s, packs: dawnSand(morning.s.packs) as Record<string, unknown> };
    expect(torAsleep(next)).toBe(false);
    expect(torSight(segler).cells(w, next).map(key)).toEqual([key(seat)]);
  });

  it('wird es Abend, bevor das Kind einsteigt, rollen sie sich zusammen (gleich gespeichert)', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const evening = run({ ...s, late: true }, w, [TICK]);
    expect(erdOf(evening.s.packs)).toEqual({ stage: 'faellig', schlaeft: true });
    expect(evening.events.some((e) => e.type === 'herald' && e.what === 'nap' && e.persist)).toBe(true);
    expect(torAsleep(evening.s)).toBe(true);
  });

  it('vor der Wald-Welt kommen sie nie, auch wenn jede Art getroffen ist, und das Sandtor zeigt nichts von ihnen', () => {
    const w = worldFor(7);
    const s = { ...awake(w, 'lichtung'), openGates: ['eis', 'hoehle', 'wolken', 'lava'] as State['openGates'] };
    expect(sandWanted(s)).toBe(false);
    const night = sleepThere(s, w);
    expect(erdOf(night.s.packs)).toBeUndefined();
    expect(lacks(night.s, 'sand')).toBeUndefined();
  });

  it('am Wolkenbett: Glitzi fliegt zum Fuß der Treppe, erst dort beginnt der Morgen und sie pfeifen einmal', () => {
    const w = worldFor(7);
    const s = due(w, 'wolken').s;
    expect(erdWaits(s.packs, s.openGates)).toBe(true);
    const fr = footRoute(w)!;
    const flown = flyToFoot(s, w);
    expect(w.realm(flown.s.player.x, flown.s.player.y)).toBe('lichtung');
    expect(flown.events.some((e) => e.type === 'ride' && e.what === 'go' && e.id === 'wolken')).toBe(true);
    expect(Math.hypot(flown.s.player.x - fr.stops.out[0], flown.s.player.y - fr.stops.out[1])).toBeLessThan(4);
    const start = morningAt(flown.s)!;
    expect(start).toBe(flown.s.alighted!.at);
    const after = run(flown.s, w, ticks(MORNING.whistle + 10));
    expect(erds(after.events).filter((x) => x === 'call')).toHaveLength(1);
    expect(after.s.animals.some((a) => a.id === DRACHE)).toBe(true); // Glitzi steht als Begleiter daneben
  });
});

describe('Mit dem Sandsegler zum Sandsteinbogen: von jedem Bett bis in die Oase', () => {
  afterEach(() => forgetWorlds(1));

  it.each(BEDS)(
    'vom Bett %s: Segler mit Glitzi, Halt vor dem Tor, drei Erdmännchen, drei Güsse, offen, Melodie, Oase, Kamel',
    (realm) => {
      const w = worldFor(7);
      let s = due(w, realm).s;
      if (realm === 'wolken') s = run(flyToFoot(s, w).s, w, ticks(2)).s;
      const seat = seglerAt(s, w)!;
      expect(seat).toBeDefined();
      let perched = false;
      let heldTicks = 0;
      let ajar = 0;
      let golden = false;
      let erdsAtHoles = 0;
      const pops: (number | undefined)[] = [];
      const pours: (number | undefined)[] = [];
      let camelFollows = false;
      const done = ride(s, w, seat, (cur, events) => {
        if (cur.ride?.id === 'segler' && cur.animals.some((a) => a.id === DRACHE && a.aboard)) perched = true;
        if (cur.heave?.gate === 'sand') {
          heldTicks++;
          expect(lacks(cur, 'sand')).toBeUndefined(); // kein „Noch nicht“ im Ritual
          expect(w.cell(cur.player.x, cur.player.y).plate).toBeUndefined(); // nie auf der Torplatte
          const b = erdBodies(cur, w, AT);
          if (b.some((x) => x.id === 'sand:mulde:rand')) golden = true;
          erdsAtHoles = Math.max(erdsAtHoles, b.filter((x) => x.id.startsWith('sand:erd:')).length);
        }
        if (cur.ride && cur.openGates.includes('sand') && !cur.heave)
          camelFollows ||= erdBodies(cur, w, AT).some((b) => b.key === 'sand:kamel:geht');
        ajar = Math.max(ajar, sandAjar(cur, false)?.[1] ?? 0);
        for (const e of events)
          if (e.type === 'herald' && e.id === ERD && e.what === 'pop') pops.push(e.n);
          else if (e.type === 'herald' && e.id === ERD && e.what === 'pour') pours.push(e.n);
      });
      const all = done.events;
      expect(perched).toBe(true); // Glitzi sitzt im Ausguck-Korb
      expect(heldTicks).toBeGreaterThanOrEqual(POUR_FROM + OPEN);
      expect(pops).toEqual([0, 1, 2]);
      expect(pours).toEqual([0, 1, 2]); // ohne Taste kommen die Güsse von selbst: ein Fehlschlag ist nicht möglich
      expect(golden).toBe(true);
      expect(erdsAtHoles).toBe(3);
      expect(ajar).toBe(1);
      expect(camelFollows).toBe(true);
      expect(all.some((e) => e.type === 'gate' && e.id === 'sand')).toBe(true);
      expect(erds(all).filter((x) => x === 'song')).toHaveLength(1); // einmal die Melodie
      expect(all.filter((e) => e.type === 'ride' && e.what === 'alight')).toHaveLength(1); // niemand steigt um
      // angekommen in der Oase: die Wüste offen, der Segler pendelt ab jetzt, das Kamel trottet zum Wasserloch
      expect(done.s.openGates).toContain('sand');
      expect(erdOf(done.s.packs)).toEqual({ stage: 'offen', kamel: 'kommt' });
      expect(ridden(done.s.packs, 'segler')).toBe(true);
      expect(w.realm(done.s.player.x, done.s.player.y)).toBe('sand');
      expect(torOn(done.s)).toBe(false);
      expect(segler.route(w, done.s)).toBe(seglerRoute(w));
      expect(segler.links?.(done.s)).toBe(true);
      expect(done.s.heave).toBeUndefined();
      const later = run(done.s, w, ticks(KAMEL_TROT + 2));
      expect(erds(later.events).filter((x) => x === 'hum')).toHaveLength(1); // es legt sich und brummt einmal
      expect(erdOf(later.s.packs)).toEqual({ stage: 'offen', kamel: 'liegt' });
      expect(erdBodies(later.s, w, AT).map((b) => b.key)).toEqual(['sand:kamel:liegt']);
    },
  );

  it('jeder Pfeil gießt, sobald das Kind gießen kann; vorher hüpft die Figur nur; drei Güsse öffnen das Tor', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const seat = seglerAt(s, w)!;
    let firstPour = -1;
    let hops = 0;
    let start = -1;
    const done = ride(
      s,
      w,
      seat,
      (cur, events) => {
        if (cur.heave?.gate === 'sand' && start < 0) start = cur.tick;
        for (const e of events) {
          if (e.type === 'hop' && cur.heave) hops++;
          if (e.type === 'herald' && e.what === 'pour' && firstPour < 0) firstPour = cur.tick;
        }
      },
      (cur) => !!cur.heave && cur.heave.n < POURS && cur.tick % 4 === 0, // das Kind drückt eifrig
    );
    expect(hops).toBeGreaterThan(0); // vor dem Gießen: nur hüpfen
    expect(firstPour - start).toBeGreaterThanOrEqual(POUR_FROM);
    expect(firstPour - start).toBeLessThan(POUR_FROM + POUR_ALONE); // mit Taste schneller als von selbst
    expect(done.s.openGates).toContain('sand');
  });

  it('neu geladen mitten im Ritual: Das Tor bleibt zu, der Segler wartet wieder am Bett; einmal offen bleibt offen', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const seat = seglerAt(s, w)!;
    let mid: State | undefined;
    const done = ride(s, w, seat, (cur) => {
      if (!mid && cur.heave?.gate === 'sand' && cur.heave.n === 1) mid = cur;
    });
    expect(mid).toBeDefined();
    // gespeichert mitten im Gießen (durch JSON wie im localStorage) und neu geladen
    const file = (st: State) =>
      JSON.parse(JSON.stringify(withProgress(newWorld('a', 7, 'Welt'), progressOf(st)))) as SavedWorld;
    const reloaded = wake(run(initialState(w, progressFrom(file(mid!))), w, [TICK]).s, w).s;
    expect(reloaded.openGates).not.toContain('sand');
    expect(reloaded.heave).toBeUndefined();
    expect(erdOf(reloaded.packs)?.stage).toBe('faellig');
    expect(key(seglerAt(reloaded, w)!)).toBe(key(seatAt(w, 'lichtung')!)); // er wartet wieder am Bett
    // nach der Fahrt hinein gespeichert (kein neues Format) und neu geladen: offen, pendelt, das Kamel liegt still
    const saved = file(done.s);
    expect(migrate(saved)).toEqual(saved);
    expect(saved.openGates).toContain('sand');
    const again = run(initialState(w, progressFrom(saved)), w, [TICK]);
    expect(again.s.openGates).toContain('sand');
    expect(erdOf(again.s.packs)).toEqual({ stage: 'offen', kamel: 'liegt' });
    expect(erds(again.events)).not.toContain('hum'); // nach dem Laden still
    expect(segler.route(w, again.s)).toBe(seglerRoute(w));
    // geladen mitten in der Fahrt hinein (Tor offen, ohne Fahrt): offen
    const loaded = run({ ...s, openGates: [...OPEN_GATES, 'sand'] }, w, [TICK]).s;
    expect(erdOf(loaded.packs)).toEqual({ stage: 'offen', kamel: 'liegt' }); // das Kamel liegt schon still dort
    expect(segler.route(w, loaded)).toBe(seglerRoute(w));
    expect(segler.links?.(loaded)).toBe(true);
    expect(loaded.docked?.segler).toBe('home');
    expect(erdBodies(loaded, w, AT).map((b) => b.key)).toEqual(['sand:kamel:liegt']);
    const oase = seglerRoute(w)!.stops.home;
    const inSand = { ...loaded, player: { ...loaded.player, x: oase[0], y: oase[1] } };
    expect(key(seglerAt(inSand, w)!)).toBe(key(oase)); // er steht an seinem Halt in der Oase
  });

  it('zu Fuß vor dem Sandtor geht es nie auf, auch nicht mit fälligen Erdmännchen; „Noch nicht“ zeigt, was fehlt', () => {
    const w = worldFor(7);
    const g = w.gates.get('sand')!;
    const plate = [g.mid[0] - g.out[0] * 3, g.mid[1] - g.out[1] * 3] as const;
    let s: State = { ...due(w, 'lichtung').s, player: { x: plate[0], y: plate[1], dir: 'n' }, still: 0 };
    s = run(s, w, ticks(120)).s;
    expect(s.openGates).not.toContain('sand');
    expect(s.heave).toBeUndefined();
    expect(lacks(s, 'sand')).toBe('erdmaennchen');
    const waldMissing = awake(
      w,
      'lichtung',
      {},
      ALL_MET.filter((id) => !id.startsWith('wald:')),
    );
    expect(lacks(waldMissing, 'sand')).toBe(REGIONS.find((r) => r.id === 'wald')!.animals[0]!.species);
    expect(lacks({ ...s, openGates: [...OPEN_GATES, 'sand'] }, 'sand')).toBeUndefined();
    expect(lacks(s, 'wald')).toBeUndefined();
  });

  it('der Halt vor dem Tor liegt zwei Reihen vor der Torplatte; Ritual in Anteilen, Töne aus der Pentatonik, leise', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const r = segler.route(w, s)!;
    expect(holdOf(r)).toBeDefined();
    expect(POPS).toEqual([8, 14, 20]);
    expect(POPS.every((t) => t < POUR_FROM)).toBe(true);
    expect(POP_NOTES).toEqual([261.63, 329.63, 392]);
    const fx = (what: 'pop' | 'pour' | 'song' | 'hum' | 'nap' | 'arrive', n?: number) =>
      erdFx({ type: 'herald', what, id: ERD, x: 0, y: 0, ...(n !== undefined && { n }) })!;
    expect([0, 1, 2].map((n) => fx('pop', n).score[0]![0])).toEqual(POP_NOTES);
    expect(fx('pour', 0).score).toEqual(SPLASH);
    expect(fx('song').score).toEqual(CAMEL_SONG);
    expect(CAMEL_SONG.map((t) => t[0])).toEqual(SAND_MELODY.notes.map((n) => n[0]));
    expect(fx('song').heart).toBe(true);
    expect(fx('hum').score).toEqual(HUM);
    expect(HUM[0]![0]).toBe(196); // G3
    for (const t of [...WHISTLE, ...SPLASH, ...CAMEL_SONG, ...HUM, ...[0, 1, 2].flatMap((n) => fx('pop', n).score)]) {
      expect(penta(t[0]), `${t[0]}`).toBe(true);
      expect(t[3]).toBeLessThanOrEqual(0.08);
    }
    for (const what of ['nap', 'arrive'] as const) expect(fx(what).score).toEqual([]);
    // was aufspritzt: Wasser und Sand, kein Rot
    for (const c of fx('song').burst!)
      expect(parseInt(c.slice(1, 3), 16) - parseInt(c.slice(3, 5), 16)).toBeLessThan(60);
    // fremde Boten: nichts
    expect(erdFx({ type: 'herald', what: 'call', id: 'wald:specht', x: 0, y: 0 })).toBeUndefined();
    expect(phaseOf({ tick: 0 })).toBeUndefined();
    expect(sandAjar({ tick: 10, heave: { gate: 'sand', n: 3, at: 10 + OPEN / 2 } }, false)![1]).toBeCloseTo(0.5);
    expect(sandAjar({ tick: 10, heave: { gate: 'sand', n: 3, at: 10 + OPEN / 2 } }, true)![1]).toBe(0);
    expect(sandAjar({ tick: 10, heave: { gate: 'sand', n: 1, at: 5 } }, false)![1]).toBe(0);
    expect(sandAjar({ tick: 10, heave: { gate: 'wald', n: 1, at: 5 } }, false)).toBeNull();
  });
});

/** Höhe eines Modells (Oberkante des höchsten Teils) und seine Breite quer und längs */
const heightOf = (parts: readonly Part[]) => Math.max(...parts.map((p) => p[2] + p[5]));
const spanOf = (parts: readonly Part[]) =>
  Math.max(
    Math.max(...parts.map((p) => p[0] + p[3])) - Math.min(...parts.map((p) => p[0])),
    Math.max(...parts.map((p) => p[1] + p[4])) - Math.min(...parts.map((p) => p[1])),
  );
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
/**
 * Mitten der Teile des Kopfs (samt Maul und unterem Hals: alles, was mindestens `from` Felder vor der Mitte des Körpers
 * beginnt) eines Körpers `b` in Feldern der Welt, gedreht wie `drawModel` (vorn `DIRS`, rechts `RIGHT`)
 */
const headOf = (b: { x: number; y: number; dir: Dir; parts: readonly Part[] }, from: number) => {
  const [fx, fy] = DIRS[b.dir];
  const [rx, ry] = RIGHT[b.dir];
  return b.parts
    .filter((p) => p[0] >= from)
    .map(([f, r, , l, wd]) => {
      const [cf, cr] = [f + l / 2, r + wd / 2];
      return [b.x + fx * cf + rx * cr, b.y + fy * cf + ry * cr] as const;
    });
};
/**
 * Review C: Trinkt das Kamel, tut es das sichtbar aus der Mulde, sein Kopf liegt über ihr, höchstens 0,3 Felder von
 * ihrer Mitte (vorher ein Feld daneben über dem Sand)
 */
const headOverMulde = (camel: Parameters<typeof headOf>[0] & { key: string }, mulde: readonly [number, number]) => {
  if (camel.key !== 'sand:kamel:trinkt') return;
  const head = headOf(camel, 0.34);
  expect(head.length).toBeGreaterThan(5);
  for (const [hx, hy] of head)
    expect(Math.hypot(hx - mulde[0], hy - mulde[1]), `${hx}, ${hy} zur Mulde ${mulde.join(',')}`).toBeLessThan(0.3);
};

describe('Review nach Aufgabe 10: Gieß-Ritual im Bild, Erdmännchen-Morgen, Sandrose', () => {
  afterEach(() => forgetWorlds(1));

  it.each([7, 1, 2])(
    'Seed %i, am Halt: Mulde und Kamel daneben, das Kind steigt mit der großen gelben Kanne aus, die Mulde füllt sich, das Kamel trinkt mit dem Kopf über der Mulde, danach sitzt es wieder',
    (seed) => {
      const w = worldFor(seed);
      const s = due(w, 'lichtung').s;
      const seat = seglerAt(s, w)!;
      const muldes: string[] = [];
      const camels = new Set<string>();
      let stoodAt: string | undefined;
      let seatedBefore = false;
      let seatedAfter = false;
      let canSeen = false;
      ride(s, w, seat, (cur) => {
        const sailer = () => seglerBodies(cur, w, AT).find((b) => b.id === SEGLER_ID);
        if (cur.heave?.gate !== 'sand') {
          if (cur.ride?.id === 'segler' && cur.openGates.includes('sand')) seatedAfter ||= !!sailer()?.seat;
          if (cur.ride?.id === 'segler' && !cur.openGates.includes('sand')) seatedBefore ||= !!sailer()?.seat;
          return;
        }
        const r = segler.route(w, cur)!;
        const c = ritualCells(w, r)!;
        const b = erdBodies(cur, w, AT);
        const kind = b.find((x) => x.id === KIND_ID);
        const mulde = b.find((x) => x.id === 'sand:mulde')!;
        expect(key([mulde.x, mulde.y] as const)).toBe(key(c.mulde));
        if (muldes.at(-1) !== mulde.key) muldes.push(mulde.key);
        const camel = b.find((x) => x.id === 'sand:kamel')!;
        camels.add(camel.key);
        headOverMulde(camel, c.mulde);
        if (kind) {
          // draußen trägt die Figur den Sitz, der Segler fährt leer (sein Modell ohne Figur: drittes Zeichen der Schalter)
          expect(kind.seat).toBe(true);
          expect(sailer()?.seat).toBeUndefined();
          expect(sailer()!.key.slice(-2, -1)).toBe('0');
          if (cur.heave.n > 0 && cur.heave.n < POURS) {
            stoodAt = key([kind.x, kind.y] as const);
            canSeen ||= b.some((x) => x.id === 'sand:kanne');
          }
        } else expect(sailer()?.seat).toBe(true);
      });
      expect(seatedBefore).toBe(true);
      expect(seatedAfter).toBe(true); // nach dem Ritual sitzt es wieder im Segler
      expect(canSeen).toBe(true);
      const r = segler.route(w, s)!;
      expect(stoodAt).toBe(key(ritualCells(w, r)!.stand));
      // die Mulde füllt sich Guss für Guss, offen ist sie voll
      expect(muldes).toEqual(['sand:mulde:0', 'sand:mulde:1', 'sand:mulde:2', 'sand:mulde:3']);
      expect([...camels]).toEqual(['sand:kamel:steht', 'sand:kamel:trinkt']);
    },
  );

  it('die Kanne ist groß und leuchtend gelb, golden nur am Rand und Bügel (Aktion); kein Rot', () => {
    expect(spanOf(KANNE)).toBeGreaterThan(0.5); // vorher 0,35 im Modell und 1,6-fach im Bild, jetzt größer als ein halbes Feld
    const sides = KANNE.map((p) => p[6]);
    const yellow = sides.filter((c) => {
      const [r, g, b] = rgb(c);
      return r > 200 && g > 160 && b < 110;
    });
    expect(yellow.length).toBeGreaterThanOrEqual(4);
    expect(sides.filter((c) => c === GOLD.side).length).toBeGreaterThanOrEqual(2);
    for (const c of KANNE.flatMap((p) => [p[6], p[7]]).filter((c): c is string => !!c)) {
      const [r, g] = rgb(c);
      expect(g, c).toBeGreaterThan(0.5 * r);
    }
  });

  it('Morgen: erst ragt nur die Mastspitze aus dem großen Hügel; drei große aufrechte Erdmännchen buddeln mit Sandfontänen', () => {
    const w = worldFor(7);
    const s = due(w, 'lichtung').s;
    const start = morningAt(s)!;
    const at = (t: number) => ({ ...s, tick: start + t });
    const seat = seatAt(w, 'lichtung')!;
    const ground = standHeight(w, s.openGates, ...seat)!;
    const sailer = seglerBodies(at(2), w, AT).find((b) => b.id === SEGLER_ID)!;
    const top = sailer.z + heightOf(sailer.parts) - ground;
    const mound = MOUND_SCALE * 0.34;
    expect(top).toBeGreaterThan(mound); // die Mastspitze schaut heraus …
    expect(top).toBeLessThan(mound + 0.9); // … mehr nicht (vorher ragte das ganze Segel heraus)
    expect(BURY).toBeGreaterThan(1.5);
    // die Spitze kommt noch einmal nach dem Hügel (2D zeichnet ihn sonst darüber), nur solange er ganz im Sand steckt
    const tip = seglerTip(at(2), w, AT);
    expect(tip.map((b) => b.id)).toEqual([`${SEGLER_ID}:spitze`]);
    expect(tip[0]!.parts.length).toBeGreaterThan(5);
    expect([tip[0]!.x, tip[0]!.y, tip[0]!.z]).toEqual([sailer.x, sailer.y, sailer.z]);
    expect(Math.min(...tip[0]!.parts.map((p) => p[2])) + sailer.z - ground).toBeGreaterThan(mound - 0.1);
    expect(seglerTip(at(MORNING.dig + 3), w, AT)).toEqual([]);
    expect(seglerTip(at(2), w, { ...AT, reduced: true })).toEqual([]);
    // groß und aufrecht: das große reicht der Figur bis über die Schulter, buddelnd stehen sie fast so hoch
    expect(heightOf(ERD_MODELS.up[0]!)).toBeGreaterThan(0.9);
    expect(heightOf(ERD_MODELS.up[2]!)).toBeGreaterThan(0.6);
    for (let i = 0; i < 3; i++)
      expect(heightOf(ERD_MODELS.dig[i]!)).toBeGreaterThan(0.75 * heightOf(ERD_MODELS.up[i]!));
    // Sandfontänen beim Buddeln: je Erdmännchen Körner in der Luft, nie alle auf derselben Höhe
    for (const t of [MORNING.dig + 3, MORNING.dig + 10, MORNING.dig + 17]) {
      const grains = erdBodies(at(t), w, AT).filter((b) => b.id.startsWith('sand:korn:'));
      expect(grains).toHaveLength(12);
      expect(new Set(grains.map((g) => g.z.toFixed(2))).size).toBeGreaterThan(6);
      expect(Math.max(...grains.map((g) => g.z - ground))).toBeGreaterThan(0.4);
    }
    expect(erdBodies(at(MORNING.up + 1), w, AT).some((b) => b.id.startsWith('sand:korn:'))).toBe(false);
    // bei reduzierter Bewegung kein Morgen im Bild: der Segler steht gleich frei
    expect(erdBodies(at(MORNING.dig + 3), w, { ...AT, reduced: true }).some((b) => b.id.startsWith('sand:'))).toBe(
      false,
    );
  });

  it('nachts liegt eine große rosa Sandrose auf der Decke, mit sanftem Glanz; rosa, nicht rot', () => {
    const w = worldFor(7);
    const night = sleepThere(awake(w, 'lichtung'), w);
    const rose = erdBodies({ ...night.s, tick: night.s.sleptAt + 200 }, w, AT).find((b) => b.id === 'sand:rose')!;
    expect(spanOf(rose.parts)).toBeGreaterThan(0.55); // vorher 0,38 Felder
    expect(heightOf(rose.parts)).toBeGreaterThan(0.3);
    expect(rose.parts.some((p) => p[9]?.halo)).toBe(true);
    for (const c of rose.parts.flatMap((p) => [p[6], p[7]]).filter((c): c is string => !!c)) {
      const [r, g, b] = rgb(c);
      expect(r, c).toBeGreaterThan(g); // rosa: mehr Rot als Grün …
      expect(b, c).toBeGreaterThan(g - 20);
      expect(g, c).toBeGreaterThan(0.6 * r); // … aber nie Rot
    }
  });
});

/**
 * Freigeschaltet (Aufgabe 14, 25.12.2026): Ein Spielstand, wie ihn das Spiel vor dem Freischalten schrieb (Jonas' Stand:
 * Eis-, Höhlen-, Wolken-, Lava- und Wald-Tor offen, jede Art vor der Wüste getroffen, Glitzi Begleiter, Pünktchen und der
 * Specht zu Hause, nichts von der Wüste gespeichert), öffnet die Wüste ohne Blick hinein (`liveOn('sand')` nur aus
 * `SAND_LIVE`) über Schlaf: keine Migration, kein neues Format
 */
describe('Freigeschaltet: das Sandtor geht für das Kind auf, über Schlaf, und bleibt gespeichert', () => {
  beforeEach(() => tryLive('sand', false));
  afterEach(() => forgetWorlds(1));

  const file = (st: State) =>
    JSON.parse(JSON.stringify(withProgress(newWorld('a', 7, 'Welt'), progressOf(st)))) as SavedWorld;

  it('ohne Blick hinein: alter Spielstand, fällig beim Einschlafen, Segler am Bett, Ritual, offen; neu geladen weiter offen', () => {
    expect(SAND_LIVE).toBe(true);
    expect(liveOn('sand')).toBe(true);
    const w = worldOf(7, [...PACKS, BAHN_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK], BUILT);
    // der Spielstand von vorher: nichts von der Wüste darin, geladen wie immer (durch JSON, `migrate` ändert nichts)
    const before = file(awake(w, 'lichtung'));
    expect(migrate(before)).toEqual(before);
    expect(before.openGates).toEqual([...OPEN_GATES]);
    expect(erdOf(progressFrom(before).packs)).toBeUndefined();
    const loaded = run(initialState(w, progressFrom(before)), w, [TICK]).s;
    expect(sandWanted(loaded)).toBe(true); // das Paket der Wüste kommt schon vor dem Tor
    expect(erdOf(loaded.packs)).toBeUndefined(); // tagsüber kommt niemand
    // eingeschlafen im Bett der Lichtung: die Erdmännchen werden fällig, das Tor ist noch zu
    const [bx, by] = w.homes.lichtung.bed;
    const night = sleepThere(
      run({ ...loaded, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }]).s,
      w,
    );
    expect(erdOf(night.s.packs)).toEqual({ stage: 'faellig' });
    expect(erdBett(night.s.packs)).toBe('lichtung');
    expect(night.s.openGates).not.toContain('sand');
    // gespeichert in der Nacht und neu geladen: morgens wartet der Segler am Bett
    const asleep = progressFrom(file(night.s));
    const morning = wake(run(initialState(w, asleep), w, [TICK]).s, w).s;
    expect(erdOf(morning.packs)?.stage).toBe('faellig');
    const seat = seglerAt(morning, w)!;
    expect(seat).toBeDefined();
    expect(key(seat)).toBe(key(seatAt(w, 'lichtung')!));
    // mitfahren bis in die Oase: das Tor geht auf
    const done = ride(morning, w, seat);
    expect(done.events.some((e) => e.type === 'gate' && e.id === 'sand')).toBe(true);
    expect(done.s.openGates).toContain('sand');
    expect(erdOf(done.s.packs)?.stage).toBe('offen');
    expect(w.realm(done.s.player.x, done.s.player.y)).toBe('sand');
    // gespeichert wie immer und neu geladen: weiter offen, der Segler pendelt
    const saved = file(done.s);
    expect(migrate(saved)).toEqual(saved);
    const again = run(initialState(w, progressFrom(saved)), w, [TICK]).s;
    expect(again.openGates).toContain('sand');
    expect(segler.route(w, again)).toBe(seglerRoute(w));
    expect(liveOn('sand')).toBe(true); // niemand hat den Blick hinein eingeschaltet
  });
});
