// Die Lavaschwimmer der Lava-Welt (#137 Aufgabe 5 „Acht Feuerwesen“): Lavawal und Glutseepferdchen leben in der Lava,
// kein Tier von ihnen läuft umher; das Seepferdchen ist an seiner Glutpfütze getroffen (einmal, gleich gespeichert),
// der Wal vom Topfboot aus (mitwachsen-topf.test.ts); Glitzi führt hin. Bild: beide immer in der Lava, Kopf und Rücken
// darüber, der Wal auf seiner Runde um die Insel weit genug vom Berg und vom Ufer, glatt, er holt das Boot sanft ein;
// seine Fontäne in Rot, Orange und Gelb kommt unregelmäßig und stumm; bei reduzierter Bewegung ruht alles. Nur mit
// Schalter (`tryLive('lava')`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ACTION_GOLD, animalId, type Point } from '../../../../data/games/mitwachsen';
import { LAVA_SPECIES } from '../../../../data/games/mitwachsen-lava';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { LAVA_ANIMAL_COLORS } from '../../../../data/games/worlds/lava/mitwachsen-lava-models';
import type { Part } from '../../../../lib/games/front';
import { SIGHT_OF } from '../../mitwachsen-sight';
import { initialState, step, type State } from '../../mitwachsen-state';
import { LAVA_TOP, type World } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, worldOf } from '../../test-worlds';
import { yardOf } from './mitwachsen-lava';
import {
  HOP_TICKS,
  SEEPFERDCHEN,
  SWIM_SIGHTS,
  WAL,
  WAL_LOOP,
  fieldOf,
  forgetHop,
  hopOf,
  loopAngle,
  puddleIn,
  smallLava,
  walCheerCell,
  walSpot,
} from './mitwachsen-lava-schwimmer';
import {
  BOB,
  CATCH_LAP,
  FOUNT,
  PFERD_PARTS,
  PFERD_SINK,
  Swim,
  WAL_PARTS,
  WAL_SINK,
  fountainLift,
  fountainParts,
  pferdBodies,
  walBodies,
  wesenScore,
} from './mitwachsen-lava-schwimmer-look';
import { lavaField } from './mitwachsen-lava-wetter';
import { WAL_SIGHT, topfRoute } from './mitwachsen-topf';
import { meetScore } from './mitwachsen-lava-tiere';
import { view } from './view-2d';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const OPEN: State['openGates'] = ['eis', 'hoehle', 'wolken'];
const AT = { now: 0, frac: 0, reduced: false, lit: false };
const lavaWorld = (seed: number) => worldOf(seed, [EIS_PACK, LAVA_PACK]);
const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cell = (w: World) => (x: number, y: number) => w.cell(x, y);
const top = (parts: readonly Part[]) => Math.max(...parts.map((p) => p[2] + p[5]));

/** Wach in der Lava-Welt, gleich neben dem Bett */
function awake(w: World): State {
  const [x, y] = w.homes.lava.bed;
  const s0 = initialState(w, { openGates: [...OPEN] });
  return { ...s0, sleeping: false, player: { x, y: y + 1, dir: 's' } };
}

describe('Die Lavaschwimmer: in der Lava, nie an Land', () => {
  it('kein Tier von ihnen läuft umher, keins hat einen Wohnort; Glitzi führt zu beiden, bis sie getroffen sind', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    for (const id of [WAL, SEEPFERDCHEN]) {
      expect(w.spawns.has(id), id).toBe(false);
      expect(
        s.animals.some((a) => a.id.startsWith(`${id}`)),
        id,
      ).toBe(false);
    }
    expect(SWIM_SIGHTS.map((x) => x.id)).toEqual(['lava:glutseepferdchen']);
    const pferd = SWIM_SIGHTS[0]!;
    const wal = WAL_SIGHT;
    // zum Seepferdchen an den Krustenrand seiner Pfütze, zum Wal an den Steg des Topfboots
    const rim = new Set(yardOf(w.homes.lava.bed).rim.map(key));
    expect(pferd.cells(w, s).length).toBeGreaterThan(0);
    for (const p of pferd.cells(w, s)) expect(rim.has(key(p)) && !!w.cell(...p).crust, key(p)).toBe(true);
    expect(wal.cells(w, s)).toEqual([topfRoute(w)!.stops.home]); // ans Boot vor dem Steg: getroffen wird er vom Boot aus
    for (const [sight, id, voice] of [
      [pferd, SEEPFERDCHEN, 'glutseepferdchen'],
      [wal, WAL, 'lavawal'],
    ] as const) {
      expect(sight.done?.(s)).toBe(false);
      expect(sight.done?.({ ...s, met: [id] })).toBe(true);
      expect(sight.once).toBe(true); // zeigt sich, statt zu rufen
      expect(sight.marks?.(w, s)).toEqual([]);
      expect(sight.call(w, [3, 4])).toEqual({ type: 'meet', x: 3, y: 4, voice });
      expect(sight.color).not.toBe(ACTION_GOLD);
    }
    expect(SIGHT_OF.wesen).toBeNull();
  });

  it.each([1, 7, 42])('Seed %i: die Glutpfütze ist die einzige kleine Lava, der Glutsee nicht', (seed) => {
    const w = lavaWorld(seed);
    const puddle = puddleIn(w);
    expect(puddle).toHaveLength(4);
    for (const p of puddle) expect(smallLava(...p, cell(w)), key(p)).toBe(true);
    const lake = lavaField(w)!(...LAVA.lake.at);
    expect(smallLava(lake[0] + 5, lake[1], cell(w))).toBe(false);
    expect(smallLava(...walCheerCell(w)!, cell(w))).toBe(false);
  });
});

describe('Das Glutseepferdchen in der Glutpfütze', () => {
  it.each([1, 7])(
    'Seed %i: an die Pfütze gelaufen, ist es getroffen, einmal, mit Ereignis; der Zug geht weiter',
    (seed) => {
      forgetHop();
      const w = lavaWorld(seed);
      const s0 = awake(w);
      const rim = yardOf(w.homes.lava.bed).rim.find((p) => w.cell(...p).crust)!;
      // von zwei Feldern weiter auf den Rand
      const DIRS = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
      const from = (Object.entries(DIRS) as [keyof typeof DIRS, readonly [number, number]][]).find(([, [dx, dy]]) => {
        const c = w.cell(rim[0] - dx, rim[1] - dy);
        return (
          !c.solid &&
          c.ground !== 'lava' &&
          !smallLava(rim[0] - dx, rim[1] - dy, cell(w)) &&
          ![-1, 0, 1].some((a) => [-1, 0, 1].some((b) => smallLava(rim[0] - dx + a, rim[1] - dy + b, cell(w))))
        );
      });
      expect(from).toBeDefined();
      const [dir, [dx, dy]] = from!;
      const at: State = { ...s0, animals: [], player: { x: rim[0] - dx, y: rim[1] - dy, dir } };
      expect(at.met.includes(SEEPFERDCHEN)).toBe(false);
      const r = step(at, w, { type: 'move', dir, fresh: true }, undefined, undefined, [LAVA_PACK]);
      expect([r.state.player.x, r.state.player.y]).toEqual(rim); // sie läuft weiter auf den Rand
      expect(r.state.met).toContain(SEEPFERDCHEN);
      const e = r.events.find((x) => x.type === 'wesen');
      expect(e).toMatchObject({ type: 'wesen', who: SEEPFERDCHEN });
      expect(puddleIn(w).some((p) => key(p) === `${(e as { x: number }).x},${(e as { y: number }).y}`)).toBe(true);
      // es hüpft aus der Lava, so lange wie `HOP_TICKS`
      expect(hopOf(r.state.tick)).toBe(0);
      expect(hopOf(r.state.tick + HOP_TICKS / 2)).toBeCloseTo(0.5);
      expect(hopOf(r.state.tick + HOP_TICKS)).toBeNull();
      // schon getroffen: kein Ereignis mehr
      const again = step(
        { ...r.state, player: { ...at.player } },
        w,
        { type: 'move', dir, fresh: true },
        undefined,
        undefined,
        [LAVA_PACK],
      );
      expect(again.events.some((x) => x.type === 'wesen')).toBe(false);
    },
  );

  it('Ton: seine Stimme „plipp-plipp“, dann der Klang des ersten Treffens; die Ansicht spielt ihn', () => {
    const e = { type: 'wesen' as const, x: 0, y: 0, who: SEEPFERDCHEN };
    const score = wesenScore(e)!;
    expect(score.slice(0, meetScore('glutseepferdchen').length)).toEqual(meetScore('glutseepferdchen'));
    expect(score).toHaveLength(meetScore('glutseepferdchen').length + 4);
    expect(view.score?.(e)).toEqual(score);
    expect(wesenScore({ type: 'punkt', x: 0, y: 0 })).toBeUndefined();
  });

  it('Bild: aufrecht in der Pfütze, der Schwanz in der Lava, Kopf darüber; es dreht sich langsam; hüpft beim Treffen; ruhig bei reduzierter Bewegung', () => {
    forgetHop();
    const w = lavaWorld(1);
    const s = awake(w);
    const puddle = puddleIn(w);
    const [x0, y0] = [Math.min(...puddle.map((p) => p[0])), Math.min(...puddle.map((p) => p[1]))];
    const at = (now: number, reduced = false) =>
      pferdBodies(s, w, { ...AT, now, reduced }).find((b) => b.id === 'lava:seepferdchen')!;
    for (const now of [0, 3000, 9000, 17000]) {
      const b = at(now);
      expect(b.x).toBeGreaterThanOrEqual(x0 - 0.1); // in den vier Feldern der Pfütze (ein Körper steht auf Feld + 0,5)
      expect(b.x).toBeLessThanOrEqual(x0 + 1.1);
      expect(b.y).toBeGreaterThanOrEqual(y0 - 0.1);
      expect(b.y).toBeLessThanOrEqual(y0 + 1.1);
      expect(b.z).toBeLessThan(LAVA_TOP); // der Schwanz liegt in der Lava …
      expect(b.z + top(PFERD_PARTS)).toBeGreaterThan(LAVA_TOP + 0.4); // … Kopf und Mähne weit darüber
      expect(b.z).toBeGreaterThanOrEqual(LAVA_TOP - PFERD_SINK - BOB - 1e-9);
      expect(b.foot).toBe(0);
    }
    expect(at(0).x).not.toBeCloseTo(at(6000).x, 2); // es dreht sich
    expect(at(0, true)).toEqual(at(6000, true)); // reduziert: ruhig
    // der Schimmer, solange es noch nicht getroffen ist
    const near = { ...s, player: { x: x0, y: y0 + 3, dir: 's' as const } };
    expect(pferdBodies(near, w, AT).some((b) => b.id === `lava:schimmer:${SEEPFERDCHEN}`)).toBe(true);
    expect(pferdBodies({ ...near, met: [SEEPFERDCHEN] }, w, AT).some((b) => b.id.startsWith('lava:schimmer'))).toBe(
      false,
    );
    expect(view.bodies?.(s, w, AT).some((b) => b.id === 'lava:seepferdchen')).toBe(true);
    // außerhalb der Lava-Welt nichts
    expect(pferdBodies({ ...s, player: { ...s.player, x: 0, y: 0 } }, w, AT)).toEqual([]);
  });
});

describe('Der Lavawal im Glutsee', () => {
  it('seine Runde: um die Insel des Kochtopfbergs, weit genug vom Fuß des Bergs, innen an der Runde des Topfboots', () => {
    const [cu, co] = LAVA.lake.at;
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * 2 * Math.PI;
      const [u, o] = walSpot(a);
      const r = Math.hypot(u - cu, o - co);
      expect(r, `${a}`).toBeGreaterThan(LAVA.lake.island + 0.4 + 0.3); // nie an der Insel
      expect(loopAngle([u, o])).toBeCloseTo(Math.atan2(Math.sin(a), Math.cos(a)), 6);
      // innen an der Runde des Boots
      const { rx, ry } = LAVA.topf.loop;
      expect(((u - cu) / rx) ** 2 + ((o - co) / ry) ** 2).toBeCloseTo(WAL_LOOP.inner ** 2, 6);
    }
  });

  it.each([1, 7, 42])(
    'Seed %i: immer auf der Lava des Glutsees, Kopf und Rücken darüber, nie unter ihr; glatt, er springt nie',
    (seed) => {
      const w = lavaWorld(seed);
      const s = awake(w);
      const back = fieldOf(w)!;
      const field = lavaField(w)!;
      expect(back(...field(3.5, 21.25))[0]).toBeCloseTo(3.5);
      expect(back(...field(3.5, 21.25))[1]).toBeCloseTo(21.25);
      let last: { x: number; y: number } | undefined;
      for (let now = 0; now <= WAL_LOOP.lap; now += 250) {
        const b = walBodies(s, w, { ...AT, now }).find((x) => x.id === 'lava:wal')!;
        expect(w.cell(Math.round(b.x), Math.round(b.y)).ground, `${now}`).toBe('lava');
        expect(b.z).toBeLessThan(LAVA_TOP); // der Bauch liegt in der Lava
        expect(b.z + top(WAL_PARTS)).toBeGreaterThan(LAVA_TOP + 0.25); // Kopf und Rücken weit darüber
        expect(b.z).toBeGreaterThanOrEqual(LAVA_TOP - WAL_SINK - BOB - 1e-9);
        expect(b.yaw).toBeDefined();
        if (last) expect(Math.hypot(b.x - last.x, b.y - last.y), `${now}`).toBeLessThan(0.1); // je 250 ms ein Stückchen
        last = b;
      }
      // reduziert: er liegt still an seinem Ruheplatz, ohne Fontäne
      const calm = [0, 30_000, 61_000].map((now) => walBodies(s, w, { ...AT, now, reduced: true }));
      for (const bodies of calm) {
        expect(bodies.find((b) => b.id === 'lava:wal')).toMatchObject({ x: calm[0]![0]!.x, y: calm[0]![0]!.y });
        expect(bodies.some((b) => b.id === 'lava:wal:fontaene')).toBe(false);
      }
    },
  );

  it('holt ein springendes Ziel sanft ein (höchstens eine Runde in `CATCH_LAP`), hält es dann; nach einer langen Pause gleich da', () => {
    const swim = new Swim();
    expect(swim.at(0, 0, false)).toBe(0);
    const step = (2 * Math.PI * 100) / CATCH_LAP;
    expect(swim.at(2, 100, false)).toBeCloseTo(step);
    expect(swim.at(2, 200, false)).toBeCloseTo(2 * step);
    let a = 0;
    for (let t = 300; t <= 3000; t += 100) a = swim.at(2, t, false);
    expect(a).toBeCloseTo(2);
    expect(swim.at(1.5, 3100, false)).toBeCloseTo(2 - step); // auf dem kürzeren Weg zurück …
    expect(swim.at(-2.5, 3200, false)).toBeCloseTo(2); // … und zu −2,5 vorwärts übers Ende der Runde
    expect(swim.at(-2.5, 3200, false)).toBeCloseTo(2); // im selben Bild noch einmal gefragt: dieselbe Stelle
    expect(swim.at(1, 10_000, false)).toBe(1); // nach langer Pause
    expect(swim.at(-1, 10_100, true)).toBe(-1); // reduziert: gleich da
  });

  it('die freie Fontäne: unregelmäßig alle 18 bis 32 s, nie im festen Takt, kurz; stumm (kein Ton im Paket)', () => {
    const starts: number[] = [];
    let on = false;
    for (let now = 0; now < 30 * 60_000; now += 50) {
      const l = fountainLift(now);
      if (l !== null && !on) starts.push(now);
      on = l !== null;
    }
    expect(starts.length).toBeGreaterThan(50);
    const gaps = starts.slice(1).map((t, i) => t - starts[i]!);
    for (const g of gaps) {
      expect(g).toBeGreaterThanOrEqual(FOUNT.slot - FOUNT.spread - 100);
      expect(g).toBeLessThanOrEqual(FOUNT.slot + FOUNT.spread + 100);
      expect(g).toBeGreaterThanOrEqual(18_000 - 100);
      expect(g).toBeLessThanOrEqual(32_000 + 100);
    }
    expect(new Set(gaps.map((g) => Math.round(g / 500))).size).toBeGreaterThan(5); // kein fester Takt
    for (let now = 0; now < 60_000; now += 37) {
      const l = fountainLift(now);
      if (l !== null) expect(l).toBeGreaterThanOrEqual(0);
      if (l !== null) expect(l).toBeLessThanOrEqual(1);
    }
  });

  it('die Fontäne: unten Rot, dann Orange, oben Gelb (leuchtet weich), darüber Funken; je Stufe höher', () => {
    const C = LAVA_ANIMAL_COLORS;
    for (let stage = 1; stage <= 5; stage++) {
      const parts = fountainParts(stage);
      expect(parts.slice(0, 3).map((p) => p[6])).toEqual([C.red, C.flame, C.flameTip]);
      expect(parts.filter((p) => p[9]?.halo).map((p) => p[6])).toEqual([C.flameTip]);
      expect(parts.length).toBe(stage >= 3 ? 5 : 3);
      if (stage > 1) expect(top(parts)).toBeGreaterThan(top(fountainParts(stage - 1)));
    }
  });

  it('der Schimmer über ihm, solange er noch nicht getroffen ist und das Kind ihn hören kann', () => {
    const w = lavaWorld(1);
    const s = awake(w);
    const wal = walBodies(s, w, AT).find((b) => b.id === 'lava:wal')!;
    const near = { ...s, player: { x: Math.round(wal.x), y: Math.round(wal.y) + 6, dir: 's' as const } };
    expect(walBodies(near, w, AT).some((b) => b.id === `lava:schimmer:${WAL}`)).toBe(true);
    expect(walBodies({ ...near, met: [WAL] }, w, AT).some((b) => b.id.startsWith('lava:schimmer'))).toBe(false);
    expect(animalId('lava', 'lavawal')).toBe(WAL);
    expect(LAVA_SPECIES.lavawal.scale).toBeGreaterThan(LAVA_SPECIES.glutseepferdchen.scale);
  });

  it.each([1, 7])(
    'Seed %i: das Herz beim ersten Höhepunkt steigt über ihm auf: auf der Lava, neben der Runde des Boots',
    (seed) => {
      const w = lavaWorld(seed);
      const at = walCheerCell(w)!;
      expect(w.cell(...at).ground).toBe('lava');
      const mark = lavaField(w)!(...LAVA.topf.marks[0]!);
      expect(Math.hypot(at[0] - mark[0], at[1] - mark[1])).toBeLessThan(4);
      const p: Point = lavaField(w)!(...walSpot(loopAngle(LAVA.topf.marks[0]!) + WAL_LOOP.lead));
      expect(Math.hypot(at[0] - p[0], at[1] - p[1])).toBeLessThanOrEqual(Math.SQRT1_2 + 1e-9);
    },
  );
});
