// Glitzi sitzt im Tretboot der Wasserwelt auf dem Kopf des Pelikans (#336 R3b): Die Figur sitzt ohne Fahrt im Boot
// (`State.perch`, gesetzt vom Paket der Wasserwelt), der Begleiter sitzt mit darin (`aboard`, Regeln in
// worlds/wolken/mitwachsen-drache.ts), der Körper des Boots gibt ihm Platz (`RideBody.spare`, `TRET_SPARE`), der Kern
// setzt sein Modell hinein (`withPillion`). Nach dem Aussteigen landet er neben dem Kind. Im Kern, weil ein Welt-Paket
// kein anderes importiert (world-packs-stay-apart); hier auch das Maß von Glitzi für den Bogen der Brücke.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { animalId } from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import { TRET_DRAFT, TRET_DUCK_STEPS, TRET_SPARE } from '../../data/games/worlds/wasser/mitwachsen-tretboot-model';
import { WASSER } from '../../data/games/worlds/wasser/mitwachsen-wasser';
import { dracheFly } from '../../data/games/worlds/wolken/mitwachsen-drache-model';
import { ownSeat, withPillion, type RideAt } from './mitwachsen-ride-view';
import { initialState, step, type Cmd, type State } from './mitwachsen-state';
import { WATER_TOP } from './mitwachsen-world';
import { FAHRT_PACK, WASSER_PACK, WOLKEN_PACK, worldOf } from './test-worlds';
import { pack } from './worlds/wasser';
import { HALF, aboard, tretGebiet, underBoat } from './worlds/wasser/mitwachsen-tretboot';
import { TRET_ID, tretBodies } from './worlds/wasser/mitwachsen-tretboot-look';
import { ARCH_DECK, ARCH_RISER } from './worlds/wasser/mitwachsen-wasser-look';
import { dracheAt } from './worlds/wolken/mitwachsen-drache';
import { flightBodies } from './worlds/wolken/mitwachsen-flight-look';

beforeAll(() => tryLive('wasser'));
afterAll(() => tryLive('wasser', false));

const DRACHE = animalId('wolken', 'drache');
const TICK: Cmd = { type: 'tick' };
const AT: RideAt = { now: 0, frac: 0.5, reduced: false, lit: false };

describe('Tretboot: Glitzi sitzt auf dem Kopf des Pelikans (#336 R3b)', () => {
  it('beim Einsteigen und während der ganzen Fahrt an Bord; nach dem Aussteigen landet er neben dem Kind', () => {
    const w = worldOf(1, [WASSER_PACK, WOLKEN_PACK]);
    const rules = [pack, WOLKEN_PACK, FAHRT_PACK];
    const g = tretGebiet(w)!;
    const plank = g.planks[0]!;
    let s: State = {
      ...initialState(w, {
        openGates: ['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser'],
        packs: { fahrt: { wolken: { stage: 'offen' } }, wolken: { bett: 'lichtung' } },
      }),
      sleeping: false,
      wokeAt: -1000,
      tick: 5000,
      followers: [],
      player: { x: plank[0], y: plank[1], dir: 'n' },
    };
    const [x, y] = [plank[0], plank[1]];
    const d = { ...dracheAt([x + 1, y], [x, y]), buddy: true, solo: true } as State['animals'][number];
    s = { ...s, animals: [d] };
    const play = (cmd: Cmd) => (s = step(s, w, cmd, undefined, undefined, rules).state);
    const under = underBoat(g.home.x, g.home.y).map(([a, b]) => `${a},${b}`);
    const dir = (['n', 'e', 's', 'w'] as const).find((q) => {
      const [dx, dy] = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] }[q];
      return under.includes(`${x + dx!},${y + dy!}`);
    })!;
    play({ type: 'move', dir, fresh: true });
    expect(aboard(s)).toBe(true);
    expect(s.perch).toBe(true);
    const glitzi = () => s.animals.find((a) => a.id === DRACHE);
    const bad: string[] = [];
    play(TICK); // im nächsten Takt sitzt er (der Bote rechnet nur im Takt)
    // der Körper des Boots hat Platz für ihn, der Kern setzt ihn auf den Kopf
    const bodies = withPillion(ownSeat([...tretBodies(s, w, AT), ...flightBodies(s, w, AT)], undefined));
    const boat = bodies.find((b) => b.id === TRET_ID)!;
    expect(Object.values(TRET_SPARE)).toContainEqual(boat.spare);
    expect(boat.key).toContain('+'); // mit Mitfahrer
    expect(bodies.some((b) => b.pillion)).toBe(false);
    let ticks = 0;
    for (let i = 0; i < 60 && aboard(s); i++, ticks++) {
      play(i % 5 ? { type: 'tick', held: true } : { type: 'move', dir: 'n' });
      if (!aboard(s)) break; // am Ufer ausgestiegen
      const q = glitzi();
      // auf ihrem Feld (höchstens einen Takt hinter dem Boot: Der Bote rechnet vor oder nach dem Paket der Wasserwelt)
      if (!q?.aloft || !q.aboard || Math.max(Math.abs(q.x - s.player.x), Math.abs(q.y - s.player.y)) > 1)
        bad.push(`Takt ${i}: ${JSON.stringify(q)} ${s.player.x},${s.player.y} ${s.perch}`);
    }
    expect(bad.slice(0, 5)).toEqual([]);
    expect(ticks).toBeGreaterThan(10);
    // antippen: allein zum Steg, dort aus (oder schon am Ufer ausgestiegen); Glitzi landet neben dem Kind
    if (aboard(s)) play({ type: 'move', dir: 'n', fresh: true, tap: true, ride: 'tretboot' as never });
    for (let i = 0; i < 900 && aboard(s); i++) play(TICK);
    expect(aboard(s)).toBe(false);
    expect(s.perch).toBeUndefined();
    for (let i = 0; i < 3; i++) play(TICK);
    const q = glitzi()!;
    expect(q.aboard).toBeUndefined();
    expect(Math.max(Math.abs(q.x - s.player.x), Math.abs(q.y - s.player.y))).toBeLessThanOrEqual(3);
  });

  it('unter dem Bogen geduckt: Glitzi auf dem Kopf streift die Stufen nie und bleibt unter der Platte', () => {
    const parts = dracheFly(0);
    const box = {
      f: [Math.min(...parts.map((p) => p[0])), Math.max(...parts.map((p) => p[0] + p[3]))],
      r: [Math.min(...parts.map((p) => p[1])), Math.max(...parts.map((p) => p[1] + p[4]))],
      h: Math.max(...parts.map((p) => p[2] + p[5])),
    };
    // die Maße, mit denen mitwachsen-tretboot-see.test.ts rechnet
    expect(Math.max(-box.f[0]!, box.f[1]!)).toBeLessThanOrEqual(0.72);
    expect(Math.max(-box.r[0]!, box.r[1]!)).toBeLessThanOrEqual(0.31);
    expect(box.h).toBeLessThanOrEqual(0.91);
    const g = TRET_SPARE[TRET_DUCK_STEPS]!;
    const above = WASSER.floor + 0.08 - (WATER_TOP - TRET_DRAFT);
    expect(g.z + box.h * g.scale).toBeGreaterThan(above); // er ragt über die Stufe hinaus …
    // … liegt dort aber (längs, nach vorn) nah genug an der Mitte, wie das Boot auch gedreht ist
    expect(g.turn).toBe(0);
    const [front, side] = [Math.max(-box.f[0]!, box.f[1]!), Math.max(-box.r[0]!, box.r[1]!)];
    expect(Math.hypot(g.f + front * g.scale, side * g.scale)).toBeLessThanOrEqual(HALF - ARCH_RISER);
    expect(g.z + box.h * g.scale + 0.043).toBeLessThanOrEqual(
      WASSER.floor + 1 - ARCH_DECK - (WATER_TOP - TRET_DRAFT) - 0.05,
    );
  });
});
