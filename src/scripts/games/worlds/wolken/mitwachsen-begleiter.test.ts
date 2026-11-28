// Glitzi bleibt als Begleiter (#33, Plan docs/games/wolkenwelt.md, Nachtrag „Glitzi bleibt“): nach dem Glitzerfeuer in
// allen Welten, am Bett, in dem zuletzt geschlafen wurde, morgens schlafend, bis man ihn weckt; wach am Kissen das
// Fahrzeug zur Wolkenwelt, weiter weg folgt er ohne Sattel; neben einem Fahrzeug fliegt er mit, im Tunnel wartet er am
// Halt; er führt zu Neuem statt des Funkelfreunds und zählt nie als Grund zum Schweigen; Stände aus Lieferung 4 (Stufe
// `offen`) sind ohne Migration Begleiter. Reine Regeln über `step` mit den Paketen wie im Spiel, Schalter an.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { REGIONS, animalId, type RegionId } from '../../../../data/games/mitwachsen';
import { tryWolken } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { occupied } from '../../mitwachsen-free';
import { heraldOf } from '../../mitwachsen-herald';
import { stageOf } from '../../mitwachsen-ride-save';
import { VERSION } from '../../mitwachsen-save';
import { quiet } from '../../mitwachsen-sight';
import { FriendLook } from '../../mitwachsen-sight-look';
import { initialState, step, type Cmd, type GameEvent, type State } from '../../mitwachsen-state';
import { canStep, createWorld, standHeight, type World } from '../../mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  EIS_PACK,
  FAHRT_PACK,
  HOEHLE_PACK,
  WOLKEN_PACK,
  seedRange,
  seedsFor,
} from '../../test-worlds';
import { BACK, DRACHE, LOST, STAY, buddy, cushionOf, guestSpot, saddled } from './mitwachsen-drache';
import { STAR_TICKS, flightBodies } from './mitwachsen-flight-look';
import { buddyRoute, drache } from './mitwachsen-flight';
import { bettOf, withBett } from './mitwachsen-wolken-save';

const RULES = [EIS_PACK, HOEHLE_PACK, WOLKEN_PACK, FAHRT_PACK];
const BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle', 'wolken'];
const OPEN = ['eis', 'hoehle', 'wolken'] as const;
const TICK: Cmd = { type: 'tick' };
const AT = { now: 0, frac: 1, reduced: false, lit: false };
const ticks = (n: number): Cmd[] => Array.from({ length: n }, () => TICK);
const cheb = (a: { x: number; y: number }, b: readonly [number, number]) =>
  Math.max(Math.abs(a.x - b[0]), Math.abs(a.y - b[1]));

const built = new Map<number, World>();
function worldFor(seed: number): World {
  const old = built.get(seed);
  if (old) return old;
  tryWolken();
  const w = createWorld(seed, [EIS_PACK, HOEHLE_PACK, BAHN_PACK, WOLKEN_PACK], BUILT);
  built.set(seed, w);
  return w;
}

beforeEach(() => tryWolken());
afterEach(() => tryWolken(false));

const ALL_MET = REGIONS.filter((r) => ['lichtung', 'eis', 'hoehle'].includes(r.id)).flatMap((r) =>
  r.animals.map(({ species }) => animalId(r.id, species)),
);
/** Ein Stand wie nach Lieferung 4: Glitzerfeuer gemacht (Stufe `offen`), Bett `bett` gemerkt */
const L4 = (bett: RegionId, more: Record<string, unknown> = {}) =>
  withBett({ fahrt: { wolken: { stage: 'offen' } }, ...more }, bett);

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
const glitzi = (s: State) => s.animals.find((a) => a.id === DRACHE);
const heralds = (events: GameEvent[]) =>
  events.flatMap((e) => (e.type === 'herald' && e.id === DRACHE ? [e.what] : []));

/** Geladen mit dem Stand `packs`, die Figur im Bett der Gegend `realm` (sie schläft, wie nach dem Laden) */
function loaded(w: World, realm: RegionId, packs: Record<string, unknown>): State {
  const s0 = initialState(w, { openGates: [...OPEN], met: [...ALL_MET], packs, position: [...w.homes[realm].bed] });
  return run(s0, w, ticks(2)).s;
}
/** Aufwachen (eine Taste) und ein paar Takte */
const wake = (s: State, w: World) => run(s, w, [{ type: 'move', dir: 's' }, ...ticks(3)]);

/** Die Figur auf einem Nachbarfeld von Glitzi, zu ihm schauend, läuft hinein */
function walkInto(s: State, w: World): Run {
  const d = glitzi(s)!;
  for (const [dir, [dx, dy]] of Object.entries(DIRS) as [Dir, readonly [number, number]][]) {
    const [x, y] = [d.x - dx, d.y - dy];
    if (standHeight(w, s.openGates, x, y) === null || occupied(s, x, y, 'player')) continue;
    if (!canStep(w, s.openGates, x, y, d.x, d.y)) continue;
    return run({ ...s, player: { x, y, dir } }, w, [{ type: 'move', dir }]);
  }
  throw new Error('kein Platz neben Glitzi');
}

/** Ein begehbares Feld der Gegend `realm`, `d` bis `d + 8` Felder vom Kissen am Bett */
function farFrom(s: State, w: World, realm: RegionId, d: number): [number, number] {
  const c = cushionOf(w, realm)!;
  for (let k = d; k < d + 8; k++)
    for (const [dx, dy] of [
      [k, 0],
      [-k, 0],
      [0, k],
      [0, -k],
    ] as const) {
      const [x, y] = [c[0] + dx, c[1] + dy];
      if (standHeight(w, s.openGates, x, y) !== null && w.realm(x, y) === realm && !occupied(s, x, y)) return [x, y];
    }
  throw new Error('kein Feld weit weg');
}

describe('Glitzi bleibt: Stand aus Lieferung 4, Bett und Morgen', () => {
  it.each(BEDS)(
    'ein Stand aus Lieferung 4 (Stufe `offen`, Bett Lichtung), geladen im Bett %s: Glitzi liegt schlafend dort, ohne Migration',
    (realm) => {
      const w = worldFor(1);
      const s = loaded(w, realm, L4('lichtung'));
      expect(VERSION).toBe(5);
      expect(buddy({ stage: 'offen' })).toBe(true);
      expect(buddy({ stage: 'fest' })).toBe(true);
      expect(buddy({ stage: 'bereit' })).toBe(false);
      const d = glitzi(s)!;
      expect(d).toBeDefined();
      expect(d.nap).toBe(true);
      expect([d.x, d.y]).toEqual(guestSpot(s, w, realm) ?? [d.x, d.y]);
      expect(w.realm(d.x, d.y)).toBe(realm);
      expect(bettOf(s.packs)).toBe(realm); // er merkt sich das Bett, an dem er liegt
      expect(stageOf(s.packs, 'wolken')).toBe('offen'); // die Stufe bleibt, wie sie war
      // morgens: Die Figur wacht auf, er schläft weiter, bis man ihn weckt
      const morning = run(wake(s, w).s, w, ticks(100)).s;
      expect(glitzi(morning)?.nap).toBe(true);
      expect(saddled(morning)).toBe(false);
      // weckt die erste Taste nach dem Laden sofort (ohne Takt davor), schläft er trotzdem
      const s0 = initialState(w, {
        openGates: [...OPEN],
        met: [...ALL_MET],
        packs: L4('lichtung'),
        position: [...w.homes[realm].bed],
      });
      const first = run(s0, w, [{ type: 'move', dir: 's' }, ...ticks(3)]).s;
      expect(first.sleeping).toBe(false);
      expect(glitzi(first)?.nap).toBe(true);
    },
  );

  it('morgens antippen oder hineinlaufen weckt ihn (Hatschi, ohne neue Stufe); wach am Kissen liegt er mit Sattel (das Fahrzeug), weiter weg folgt er ohne Sattel', () => {
    const w = worldFor(1);
    const s = wake(loaded(w, 'lichtung', L4('lichtung')), w).s;
    const woke = walkInto(s, w);
    expect(heralds(woke.events)).toContain('wake');
    expect(stageOf(woke.s.packs, 'wolken')).toBe('offen');
    const near = run(woke.s, w, ticks(2)).s;
    expect(glitzi(near)).toBeUndefined(); // nah am Kissen: Er liegt mit Sattel darauf
    expect(saddled(near)).toBe(true);
    const r = drache.route(w, near)!;
    expect(r.stops.home).toEqual(cushionOf(w, 'lichtung'));
    expect(flightBodies(near, w, AT).some((b) => b.id === 'ride:wolken')).toBe(true);
    // weg vom Kissen: Er steht auf und folgt, ohne Sattel (`solo`), als Begleiter (`buddy`)
    const [x, y] = farFrom(near, w, 'lichtung', STAY + 3);
    const away = run({ ...near, player: { ...near.player, x, y } }, w, ticks(30)).s;
    const d = glitzi(away)!;
    expect(d).toMatchObject({ buddy: true, solo: true });
    expect(d.nap).toBeUndefined();
    expect(drache.route(w, away)).toBeUndefined(); // nie zwei Glitzis
    expect(flightBodies(away, w, AT)).toEqual([]);
    // zurück am Kissen: wieder das Fahrzeug
    const c = cushionOf(w, 'lichtung')!;
    const back = run({ ...away, player: { ...away.player, x: c[0], y: c[1] + BACK - 1 } }, w, ticks(2)).s;
    if (cheb(back.player, c) <= BACK) expect(glitzi(back)).toBeUndefined();
  });

  it.each(BEDS)('schläft die Figur im Bett %s, liegt er am Morgen dort, schlafend', (realm) => {
    const w = worldFor(1);
    const s = wake(loaded(w, realm, L4('lichtung')), w).s;
    const woke = walkInto(s, w).s;
    // ins Bett: zum Bett schauen und schlafen
    const bed = w.homes[realm].bed;
    const spot = w.homes[realm].wake.find(([x, y]) => standHeight(w, woke.openGates, x, y) !== null)!;
    const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
      ([, [dx, dy]]) => spot[0] + dx === bed[0] && spot[1] + dy === bed[1],
    )?.[0];
    const night = run({ ...woke, player: { x: spot[0], y: spot[1], dir: dir ?? 'n' } }, w, [
      { type: 'action' },
      ...ticks(40),
    ]);
    expect(night.s.sleeping).toBe(true);
    expect(heralds(night.events)).toContain('nap');
    expect(bettOf(night.s.packs)).toBe(realm);
    const morning = run(wake(night.s, w).s, w, ticks(20)).s;
    const d = glitzi(morning)!;
    expect(d.nap).toBe(true);
    expect(w.realm(d.x, d.y)).toBe(realm);
    expect(cheb(d, bed)).toBeLessThanOrEqual(4);
  });
});

describe('Glitzi bleibt: Fahrzeuge und Hinführen', () => {
  /** Wach, Glitzi folgt ihr auf der Lichtung (weit weg vom Kissen) */
  function following(w: World): State {
    const s = wake(loaded(w, 'lichtung', L4('lichtung')), w).s;
    const woke = walkInto(s, w).s;
    const [x, y] = farFrom(woke, w, 'lichtung', STAY + 4);
    return run({ ...woke, player: { ...woke.player, x, y } }, w, ticks(30)).s;
  }
  const riding = (s: State, id: 'schlitten' | 'hoehle' | 'grube' | 'raupe'): State => ({
    ...s,
    ride: { id, phase: 'go', at: s.tick, pos: 3, speed: 1, to: 'out', feast: false, jingleAt: 0, greeted: [] },
  });

  it('neben einem Fahrzeug ohne Tunnel fliegt er mit (in der Luft, auf keinem Feld), danach landet er bei ihr', () => {
    const w = worldFor(1);
    const s = following(w);
    expect(glitzi(s)).toBeDefined();
    // ohne Fahr-Engine bewegt sich die Fahrt nicht: Die Figur rückt hier von Hand weiter
    let cur = riding(s, 'schlitten');
    for (let i = 0; i < 4; i++) {
      cur = run(cur, w, ticks(1)).s;
      const d = glitzi(cur)!;
      expect(d.aloft).toBe(true);
      expect([d.x, d.y]).toEqual([cur.player.x, cur.player.y]);
      expect(occupied({ ...cur, player: { x: NaN, y: NaN } }, d.x, d.y)).toBe(false); // wer fliegt, besetzt kein Feld
    }
    const body = flightBodies(cur, w, AT).find((b) => b.id === 'glitzi:flug')!;
    expect(body.aloft).toBe(true);
    expect(body.z - w.cell(cur.player.x, cur.player.y).h).toBeGreaterThan(1);
    expect(flightBodies(cur, w, { ...AT, reduced: true }).some((b) => b.id.startsWith('wolken:spur'))).toBe(false);
    const off = { ...cur, ride: undefined };
    const landed = run(off, w, ticks(2)).s;
    const d = glitzi(landed)!;
    expect(d.aloft).toBeUndefined();
    expect(cheb(d, [landed.player.x, landed.player.y])).toBeLessThanOrEqual(LOST);
    expect(w.cell(d.x, d.y).rail).toBeUndefined();
  });

  it.each(['hoehle', 'grube'] as const)(
    'fährt sie mit einem Fahrzeug durch einen Tunnel (%s), wartet er am Halt, bis sie wieder nah ist',
    (id) => {
      const w = worldFor(1);
      const s = following(w);
      const at = glitzi(s)!;
      const rode = run(riding(s, id), w, ticks(5)).s;
      const d = glitzi(rode)!;
      expect(d.bench).toBe(true);
      expect(d.aloft).toBeUndefined();
      expect([d.x, d.y]).toEqual([at.x, at.y]);
      // angekommen, weit weg: Er wartet weiter
      const off = { ...rode, ride: undefined };
      const far = { ...(off as State), player: { ...rode.player, x: at.x + LOST + 20, y: at.y } };
      expect(glitzi(run(far, w, ticks(10)).s)).toMatchObject({ bench: true, x: at.x, y: at.y });
      // wieder nah: Er folgt
      const near = { ...(off as State), player: { ...rode.player, x: at.x + 3, y: at.y } };
      expect(glitzi(run(near, w, ticks(2)).s)?.bench).toBeUndefined();
    },
  );

  it('er zählt nie als Grund zum Schweigen; führt der Funkelfreund, fliegt Glitzi an seiner Stelle voraus, ohne Gold', () => {
    const w = worldFor(1);
    const s = following(w);
    const d = glitzi(s)!;
    expect(quiet({ ...s, wokeAt: -1000 })).toBe(false);
    expect(heraldOf(s)).toBeUndefined(); // Leiste und Pfeil der Karte: kein Begleiter
    // ein wartender Tok (Bote ohne `buddy`) schweigt weiter, auch hinter Glitzi
    const tok = { ...d, id: animalId('hoehle', 'tok'), species: 'tok' as const, buddy: undefined, solo: undefined };
    expect(quiet({ ...s, wokeAt: -1000, animals: [...s.animals, tok] })).toBe(true);
    // führt: der Freund bekommt `by`, Glitzi fliegt dorthin, der Funkelfreund bleibt fort
    let cur: State = { ...s, wokeAt: -1000, heard: [] };
    let led: State | undefined;
    const events: GameEvent[] = [];
    for (let i = 0; i < 400 && !led; i++) {
      const r = run(cur, w, ticks(1));
      cur = r.s;
      events.push(...r.events);
      if (cur.lure?.friend?.by === DRACHE && glitzi(cur)?.aloft) led = cur;
    }
    expect(led).toBeDefined();
    const f = led!.lure!.friend!;
    expect([glitzi(led!)!.x, glitzi(led!)!.y]).toEqual([f.x, f.y]);
    expect(new FriendLook().bodies(led!.lure, () => 0, 0, false)).toEqual([]);
    expect(heralds(events)).toContain('call'); // Glitzerpuff, wenn er voraus fliegt
    const air = flightBodies(led!, w, AT).find((b) => b.id === 'glitzi:flug')!;
    expect(air.parts.some((p) => p[6].toLowerCase() === '#ffd45a')).toBe(false); // ohne Sattel, ohne Gold
  });
});

describe('Sternschnuppe', () => {
  it('zieht beim Einschlafen, wenn er fällig wird, vom Himmel auf seinen Platz; bei reduzierter Bewegung nur ein ruhiger Stern dort', () => {
    const w = worldFor(1);
    const s0 = initialState(w, { openGates: ['eis', 'hoehle'], met: [...ALL_MET] });
    const [bx, by] = w.homes.lichtung.bed;
    const awake = run({ ...s0, player: { x: bx, y: by, dir: 's' } }, w, [{ type: 'move', dir: 's' }]).s;
    const spot = w.homes.lichtung.wake.find(([x, y]) => standHeight(w, awake.openGates, x, y) !== null)!;
    const dir = (Object.entries(DIRS) as [Dir, readonly [number, number]][]).find(
      ([, [dx, dy]]) => spot[0] + dx === bx && spot[1] + dy === by,
    )![0];
    const night = run({ ...awake, player: { x: spot[0], y: spot[1], dir } }, w, [{ type: 'action' }]).s;
    expect(stageOf(night.packs, 'wolken')).toBe('faellig');
    const c = cushionOf(w, 'lichtung')!;
    const at = (k: number, reduced = false) => {
      const s = run(night, w, ticks(k)).s;
      return flightBodies(s, w, { ...AT, reduced }).find((b) => b.id === 'wolken:stern');
    };
    const early = at(1)!;
    const late = at(STAR_TICKS - 2)!;
    expect(early.z).toBeGreaterThan(late.z); // er sinkt herab
    expect(Math.hypot(late.x - c[0], late.y - c[1])).toBeLessThan(Math.hypot(early.x - c[0], early.y - c[1]));
    expect(at(STAR_TICKS + 1)).toBeUndefined(); // danach vorbei
    const calm = at(1, true)!;
    expect([calm.x, calm.y]).toEqual(c); // ruhig an seinem Platz
  });
});

describe('Glitzi bleibt: Flug als Begleiter je Seed', () => {
  const SEEDS = seedsFor(seedRange(1, 20));
  it.each(SEEDS)(
    'Seed %i: an jedem Bett (auch dem Wolkenbett) ein Kissen und von dort ein Flug (zur Ankunftswolke, vom Wolkenbett zur Lichtung)',
    (seed) => {
      const w = worldFor(seed);
      const bad = BEDS.flatMap((bett) => {
        const c = cushionOf(w, bett);
        if (!c) return [`${bett}: kein Kissen`];
        const r = buddyRoute(w, bett);
        return r ? [] : [`${bett}: kein Flug`];
      });
      expect(bad, `Seed ${seed}`).toEqual([]);
    },
  );
});
