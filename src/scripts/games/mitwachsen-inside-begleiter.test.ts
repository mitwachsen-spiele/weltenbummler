// Glitzi drinnen (#234 P10) aus Sicht seines Pakets: In einem Innenraum ist er nie das Fahrzeug (kein Sattel am
// Himmelbett, „keine Fahrten“ drinnen); er bleibt Begleiter, Licht und Wegweiser. Draußen am Bett wie immer. Seit dem
// Review: der echte Begleiter (Paket der Wolkenwelt) über Mond-Knopf, Schlaf und Aufwachen in der Bettkammer und danach
// draußen in einem anderen Bett.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryInside, tryLive } from '../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../lib/games/front';
import { companionIn } from './mitwachsen-inside-begleiter';
import { SLEEP_LOCK, initialState, step, type Cmd, type GameEvent, type State } from './mitwachsen-state';
import { createWorld, type World } from './mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK, WOLKEN_PACK } from './test-worlds';
import { DRACHE, atBed, saddled } from './worlds/wolken/mitwachsen-drache';
import { buddyRoute } from './worlds/wolken/mitwachsen-flight';
import { bettOf } from './worlds/wolken/mitwachsen-wolken-save';

const AWAKE = { sand: { fackeln: [0, 1, 2, 3, 4, 5] }, innen: { wach: ['pyramide'] } };
const MOND: Cmd = { type: 'mond' };
/** Glitzi als Wesen auf (x, y), wie sein Paket ihn hinstellt */
const dracheAtFor = (x: number, y: number): State['animals'][number] => ({
  id: DRACHE,
  species: 'drache',
  x,
  y,
  dir: 's',
  mode: 'herald',
  home: { kind: 'region', region: 'wolken' },
  realm: 'wolken',
  spawn: [x, y],
  rest: 200,
});
/** Richtung eines Schritts zum Versatz (dx, dy) */
const DIRS_OF = (dx: number, dy: number): Dir =>
  Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n';

beforeEach(() => {
  tryLive('sand');
  tryInside('pyramide');
});
afterEach(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

let built: World | undefined;
const world = () => (built ??= createWorld(1, [SAND_PACK, PYRAMIDE_PACK]));

describe('Glitzi drinnen (#234 P10)', () => {
  it('am Himmelbett der Bettkammer kein Sattel (nie das Fahrzeug), am Zeltbett der Wüste wie immer', () => {
    const w = world();
    const [bx, by] = w.homes.pyramide.bed;
    expect(atBed({ player: { x: bx, y: by + 1, dir: 's' as const } }, w, 'pyramide', 3)).toBe(false);
    const [sx, sy] = w.homes.sand.bed;
    expect(atBed({ player: { x: sx, y: sy + 1, dir: 's' as const } }, w, 'sand', 3)).toBe(true);
  });
});

describe('Glitzi als Begleiter schläft und wacht in der Bettkammer (P10 Review)', () => {
  const RULES3 = [SAND_PACK, PYRAMIDE_PACK, WOLKEN_PACK];
  let w3: World | undefined;
  const world3 = () => (w3 ??= createWorld(1, RULES3));
  const go3 = (s: State, ...cmds: Cmd[]) => {
    const events: GameEvent[] = [];
    for (const c of cmds) {
      const r = step(s, world3(), c, undefined, undefined, RULES3);
      s = r.state;
      events.push(...r.events);
    }
    return { s, events };
  };
  const pal = (s: State) => s.animals.find((a) => a.id === DRACHE);

  it('Mond-Knopf am Abend: Glitzi schläft neben dem Himmelbett, morgens wacht er mit auf, nie als Fahrzeug', () => {
    const w = world3();
    const wy = w.insides!.get('pyramide')!;
    const [x, y] = [...wy.stairs.values()][0]!.to;
    const packs = { ...structuredClone(AWAKE), fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } };
    const s0 = initialState(w, { openGates: ['sand', 'wolken'], packs }, 1, 4);
    const glitzi = { ...dracheAtFor(x + 1, y), buddy: true as const, solo: true as const };
    let s: State = { ...s0, sleeping: false, wokeAt: -1000, late: true, player: { x, y, dir: 's' }, animals: [glitzi] };
    s = go3(s, { type: 'tick' }).s;
    expect(pal(s)).toBeDefined();
    // Mond-Knopf: Figur im Himmelbett, Glitzi schlafend neben dem Bett in der Bettkammer
    s = go3(s, MOND).s;
    expect(s.sleeping).toBe(true);
    expect(bettOf(s.packs)).toBe('pyramide');
    const napping = pal(s)!;
    expect(napping.nap).toBe(true);
    expect(w.realm(napping.x, napping.y)).toBe('pyramide');
    const bed = w.homes.pyramide.bed;
    expect(Math.max(Math.abs(napping.x - bed[0]), Math.abs(napping.y - bed[1]))).toBeLessThanOrEqual(3);
    expect(companionIn(s, w, 'pyramide')?.nap).toBe(true);
    for (let i = 0; i < SLEEP_LOCK; i++) s = go3(s, { type: 'tick' }).s;
    expect(pal(s)?.nap).toBe(true);
    // morgens: Er ist da und wach, Begleiter (kein Fahrzeug, keine Fahrt)
    const woke = go3(s, { type: 'move', dir: 's' });
    s = woke.s;
    expect(s.sleeping).toBe(false);
    expect(w.realm(s.player.x, s.player.y)).toBe('pyramide');
    const c = companionIn(s, w, 'pyramide');
    expect(c).not.toBeNull();
    expect(c!.nap).toBe(false);
    expect(saddled(s)).toBe(false);
    expect(s.ride).toBeFalsy();
    for (let i = 0; i < 30; i++) s = go3(s, { type: 'tick' }).s;
    expect(saddled(s)).toBe(false);
    expect(s.ride).toBeFalsy();
    expect(companionIn(s, w, 'pyramide')).not.toBeNull();
  });

  it('nach der Bettkammer: draußen in einem anderen Bett geschlafen, fliegt er wieder wie gewohnt von Bett zu Bett', () => {
    const w = world3();
    const packs = { ...structuredClone(AWAKE), fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'pyramide' } };
    const s0 = initialState(w, { openGates: ['sand', 'wolken'], packs }, 1, 4);
    const home = w.homes.lichtung;
    const [wx, wy] = home.wake[0]!;
    const glitzi = { ...dracheAtFor(wx + 1, wy + 1), buddy: true as const, solo: true as const };
    let s: State = { ...s0, sleeping: false, wokeAt: -1000, late: true, player: { x: wx, y: wy, dir: 's' } };
    s = { ...s, animals: [...s.animals.filter((a) => a.id !== DRACHE), glitzi] };
    // ins Bett der Lichtung (wie jedes Bett: hineinlaufen)
    const [bx, by] = home.bed;
    const d = DIRS_OF(bx - wx, by - wy);
    s = { ...s, player: { x: bx - DIRS[d][0], y: by - DIRS[d][1], dir: d } };
    s = go3(s, { type: 'move', dir: d }).s;
    expect(s.sleeping).toBe(true);
    expect(bettOf(s.packs)).toBe('lichtung');
    for (let i = 0; i < SLEEP_LOCK; i++) s = go3(s, { type: 'tick' }).s;
    s = go3(s, { type: 'move', dir: 's' }).s;
    expect(s.sleeping).toBe(false);
    // am Bett der Lichtung wacht er auf und liegt mit Sattel bereit: der gewohnte Flug von Bett zu Bett
    expect(saddled(s)).toBe(true);
    expect(buddyRoute(w, 'lichtung')).toBeDefined();
  });
});
