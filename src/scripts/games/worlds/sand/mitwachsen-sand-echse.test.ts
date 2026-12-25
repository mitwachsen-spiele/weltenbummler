// Tests der Echsen im Sand der Wüstenwelt (#217 Review der Wüste, Vorschlag 8): wo sie liegen (zwischen den Orten im
// freien Sand, weit auseinander, weg vom Zeltbett, in allen vier Lagen der Wüste; tief Seeds 1–20), wann sie sich eingraben und wieder
// auftauchen (nie im Takt), das Bild (Stufen des Eingrabens, nur der Sandbuckel, wenn sie ganz drin ist, Körner, bei
// reduzierter Bewegung ohne Zwischenschritte, nachts im Sand), die Farben (kein Rot, kein Gold) und dass sie stumm ist.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Echse)

import { describe, expect, it } from 'vitest';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { ECHSE, ECHSE_COLORS, ECHSE_KOPF } from '../../../../data/games/worlds/sand/mitwachsen-echse-model';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, type State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { SAND_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import {
  APART,
  CLEAR,
  DIG_MS,
  ECHSEN,
  FAR,
  FROM_BED,
  NEAR,
  RISE_MS,
  WAIT_MS,
  WAIT_SPREAD,
  echseDepth,
  echseFirst,
  echseNext,
  echsenOf,
  headUp,
  waitOf,
  type EchseMem,
} from './mitwachsen-sand-echse';
import { DEPTH_STEPS, ECHSE_ID, SEE, echseBodies } from './mitwachsen-sand-echse-look';
import { soft } from './mitwachsen-sand-spuren';
import { openSand } from './mitwachsen-sand-wetter';
import { view } from './view-2d';

/** Das Sandtor in allen vier Lagen (Seeds 7, 1, 2, 12, wie im Review C), eine Lage neben dem Gang (140); tief dazu 1–20 */
const SEEDS = seedsFor([...seedRange(1, 20), 140], [7, 1, 2, 12, 140]);
const sandWorld = (seed: number) => worldOf(seed, [SAND_PACK]);
const AT: RideAt = { now: 100_000, frac: 0, reduced: false, lit: false };
const red = (hex: string) =>
  parseInt(hex.slice(1, 3), 16) - Math.max(parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)) >= 90;

/** Spielstand mit der Figur auf (x, y) */
const at = (world: World, x: number, y: number): State => ({ ...initialState(world), player: { x, y, dir: 's' } });

describe('Echsen: wo sie liegen', () => {
  it.each(SEEDS)(
    'Seed %i: vier Echsen im freien Sand zwischen den Orten, weit auseinander, weg vom Zeltbett, erreichbar',
    (seed) => {
      const w = sandWorld(seed);
      const all = echsenOf(w);
      expect(all.length).toBe(ECHSEN);
      const bed = w.homes.sand.bed;
      const reach = new Set(w.spotsOf('sand').map(([x, y]) => `${x},${y}`));
      for (const e of all) {
        const [x, y] = e.at;
        expect(reach.has(`${x},${y}`)).toBe(true);
        expect(Math.hypot(x - bed[0], y - bed[1])).toBeGreaterThanOrEqual(FROM_BED);
        for (let dy = -CLEAR; dy <= CLEAR; dy++)
          for (let dx = -CLEAR; dx <= CLEAR; dx++) {
            const c = w.cell(x + dx, y + dy);
            expect(
              openSand(w, x + dx, y + dy) && soft(c) && !c.trail && !c.ride && !c.garden,
              `${x + dx},${y + dy}`,
            ).toBe(true);
          }
        expect(Math.abs(e.dx)).toBeLessThanOrEqual(0.2);
        expect(Math.abs(e.dy)).toBeLessThanOrEqual(0.15);
        // nach Osten oder Westen (in 2D von der Seite zu sehen), höchstens 0,3 schräg
        expect(Math.abs(Math.cos(e.yaw))).toBeGreaterThan(Math.cos(0.31));
      }
      for (const a of all)
        for (const b of all)
          if (a !== b) expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1])).toBeGreaterThanOrEqual(APART);
      // dieselbe Welt noch einmal gebaut: dieselben Echsen
      expect(echsenOf(sandWorld(seed))).toEqual(all);
    },
  );

  it('ohne Wüste keine Echse', () => {
    expect(echsenOf(worldOf(1, []))).toEqual([]);
  });
});

describe('Echsen: eingraben und auftauchen', () => {
  const sun: EchseMem = { phase: 'sonnt', since: 0 };

  it('in der Sonne, bis die Figur nah kommt; dann gräbt sie sich ein und ist nach DIG_MS ganz im Sand', () => {
    expect(echseNext(0, sun, NEAR + 0.1, false, 1000)).toBe(sun);
    const dig = echseNext(0, sun, NEAR, false, 1000);
    expect(dig).toEqual({ phase: 'graebt', since: 1000 });
    expect(echseNext(0, dig, 1, false, 1000 + DIG_MS - 1)).toBe(dig);
    expect(echseNext(0, dig, 1, false, 1000 + DIG_MS)).toEqual({ phase: 'weg', since: 1000 + DIG_MS });
  });

  it('im Sand, solange die Figur nicht weit genug weg ist; dann nach einer Wartezeit wieder heraus, in RISE_MS', () => {
    let m: EchseMem = { phase: 'weg', since: 0 };
    // die Figur bleibt in der Nähe: Die Wartezeit beginnt immer von vorn
    for (let t = 0; t <= 60_000; t += 500) {
      m = echseNext(0, m, FAR, false, t);
      expect(m.phase).toBe('weg');
    }
    expect(m.since).toBe(60_000);
    const wait = waitOf(0, m.since);
    expect(echseNext(0, m, FAR + 0.1, false, 60_000 + wait - 1)).toBe(m);
    const rise = echseNext(0, m, FAR + 0.1, false, 60_000 + wait);
    expect(rise.phase).toBe('taucht');
    expect(echseNext(0, rise, FAR + 0.1, false, rise.since + RISE_MS)).toEqual({
      phase: 'sonnt',
      since: rise.since + RISE_MS,
    });
  });

  it('kommt die Figur beim Auftauchen nah, gräbt sie sich von dort wieder ein, ohne Sprung', () => {
    const rise: EchseMem = { phase: 'taucht', since: 0 };
    const t = RISE_MS * 0.4;
    const before = echseDepth(rise, t, false).depth;
    const dig = echseNext(0, rise, 1, false, t);
    expect(dig.phase).toBe('graebt');
    expect(Math.abs(echseDepth(dig, t, false).depth - before)).toBeLessThan(0.15);
  });

  it('abends und nachts im Sand, morgens wieder in der Sonne', () => {
    const dig = echseNext(0, sun, 20, true, 5000);
    expect(dig.phase).toBe('graebt');
    let m = echseNext(0, dig, 20, true, 5000 + DIG_MS);
    for (let t = 6000; t < 600_000; t += 10_000) m = echseNext(0, m, 20, true, t);
    expect(m.phase).toBe('weg');
    let t = 600_000;
    while (m.phase === 'weg' && t < 700_000) m = echseNext(0, m, 20, false, (t += 100));
    expect(m.phase).toBe('taucht');
    expect(echseFirst(20, true, 0).phase).toBe('weg');
    expect(echseFirst(NEAR, false, 0).phase).toBe('weg');
    expect(echseFirst(NEAR + 1, false, 0).phase).toBe('sonnt');
  });

  it('nie im Takt: Wartezeiten je Echse und Mal verschieden, Kopfheben unregelmäßig und selten', () => {
    const waits = new Set([0, 1, 2, 3].flatMap((i) => [0, 7000, 31_000, 92_500].map((s) => waitOf(i, s))));
    expect(waits.size).toBeGreaterThanOrEqual(12);
    for (const v of waits) {
      expect(v).toBeGreaterThanOrEqual(WAIT_MS);
      expect(v).toBeLessThan(WAIT_MS + WAIT_SPREAD);
    }
    for (const i of [0, 1, 2, 3]) {
      const starts: number[] = [];
      for (let t = 0; t < 120_000; t += 50) if (headUp(i, t) && !headUp(i, t - 50)) starts.push(t);
      const gaps = new Set(starts.slice(1).map((s, k) => s - starts[k]!));
      expect(starts.length).toBeGreaterThan(8);
      expect(starts.length).toBeLessThanOrEqual(30); // höchstens einmal je 4 s
      expect(gaps.size).toBeGreaterThan(5);
    }
  });

  it('bei reduzierter Bewegung: draußen oder drin, kein Zappeln', () => {
    for (const phase of ['sonnt', 'graebt', 'weg', 'taucht'] as const)
      for (const t of [0, 100, 400, 800, 2000]) {
        const { depth, wiggle } = echseDepth({ phase, since: 0 }, t, true);
        expect([0, 1]).toContain(depth);
        expect(wiggle).toBe(0);
      }
    expect(echseDepth({ phase: 'graebt', since: 0 }, DIG_MS / 2, false).depth).toBeGreaterThan(0.2);
    expect(echseDepth({ phase: 'graebt', since: 0 }, DIG_MS / 2, false).wiggle).toBeGreaterThan(0.2);
  });
});

describe('Echsen: Bild', () => {
  const w = sandWorld(1);
  const e = echsenOf(w)[0]!;
  const [x, y] = e.at;
  const mine = (bodies: ReturnType<typeof echseBodies>) => bodies.filter((b) => b.id.startsWith(`${ECHSE_ID}:${e.i}`));

  it('in der Sonne zu sehen, eingegraben nur noch der Sandbuckel, dann wieder da; gleich in 2D und 3D', () => {
    const far = at(w, x - 6, y);
    const t0 = 1_000_000;
    const sunning = mine(echseBodies(far, w, { ...AT, now: t0 }));
    expect(sunning.map((b) => b.id)).toEqual([`${ECHSE_ID}:${e.i}`]);
    expect(sunning[0]!.key).toMatch(new RegExp(`^${ECHSE_ID}:0:`));
    expect(sunning[0]!.parts.length).toBeGreaterThanOrEqual(ECHSE.length);
    // die Figur kommt nah: zappelnd hinein, Körner stieben
    const near = at(w, x - 1, y);
    const digging = mine(echseBodies(near, w, { ...AT, now: t0 + 100 }));
    const mid = mine(echseBodies(near, w, { ...AT, now: t0 + 100 + DIG_MS / 2 }));
    expect(mid.filter((b) => b.id.includes(':korn:')).length).toBeGreaterThan(0);
    const body = mid.find((b) => b.id === `${ECHSE_ID}:${e.i}`)!;
    expect(Number(body.key.split(':')[2])).toBeGreaterThan(0);
    expect(Math.abs((body.yaw ?? e.yaw) - e.yaw)).toBeLessThanOrEqual(0.36);
    expect(digging.length).toBeGreaterThan(0);
    // ganz im Sand: nur der Buckel, ohne Körner, ohne Fleck am Boden
    const gone = mine(echseBodies(near, w, { ...AT, now: t0 + 100 + DIG_MS + 50 }));
    const gone2 = mine(echseBodies(near, w, { ...AT, now: t0 + 100 + DIG_MS + 100 }));
    expect(gone2.length).toBe(1);
    expect(gone.length + gone2.length).toBeGreaterThan(0);
    expect(gone2[0]!.key).toBe(`${ECHSE_ID}:${DEPTH_STEPS}:0`);
    expect(gone2[0]!.foot).toBe(0);
    const mound = new Set<string>(ECHSE_COLORS.mound);
    expect(gone2[0]!.parts.every((p) => mound.has(p[6]) && (!p[7] || mound.has(p[7])))).toBe(true);
    expect(gone2[0]!.parts.length).toBeGreaterThan(0);
    // die Figur geht weg: nach der Wartezeit wieder heraus
    const away = at(w, x - 8, y);
    let t = t0 + 100 + DIG_MS + 200;
    for (; t < t0 + 200_000; t += 100) {
      const keyNow = mine(echseBodies(away, w, { ...AT, now: t }))[0]!.key;
      if (keyNow.startsWith(`${ECHSE_ID}:0:`)) break;
    }
    expect(t - (t0 + DIG_MS)).toBeLessThan(WAIT_MS + WAIT_SPREAD + RISE_MS + 1000);
    // dieselben Körper in 2D und 3D: Die Ansicht der Wüste liefert sie (`View2D.bodies`, die 3D-Ansicht zeichnet sie)
    expect(view.bodies!(away, w, { ...AT, now: t }).some((b) => b.id === `${ECHSE_ID}:${e.i}`)).toBe(true);
  });

  it('weit weg (über SEE) nicht gezeichnet; nachts im Sand; bei reduzierter Bewegung ohne Körner und Zwischenstufen', () => {
    const w2 = sandWorld(2);
    const e2 = echsenOf(w2)[1]!;
    const [x2, y2] = e2.at;
    const own = (b: { id: string }) => b.id.startsWith(`${ECHSE_ID}:${e2.i}`);
    expect(echseBodies(at(w2, x2 + SEE + 1, y2), w2, AT).filter(own)).toEqual([]);
    const night = echseBodies(at(w2, x2 - 8, y2), w2, { ...AT, now: 5_000_000, night: 1 }).filter(own);
    expect(night.map((b) => b.key)).toEqual([`${ECHSE_ID}:${DEPTH_STEPS}:0`]);
    const keys = new Set<string>();
    const calm = { ...AT, reduced: true };
    const near = at(w2, x2, y2 + 1);
    for (let t = 9_000_000; t < 9_000_000 + 3000; t += 50) {
      const b = echseBodies(t < 9_000_500 ? at(w2, x2 - 8, y2) : near, w2, { ...calm, now: t }).filter(own);
      expect(b.length).toBe(1);
      keys.add(b[0]!.key);
    }
    expect([...keys].sort()).toEqual([`${ECHSE_ID}:${DEPTH_STEPS}:0`, `${ECHSE_ID}:0:0`].sort());
  });

  it('wenige feste Modelle (die 3D-Ansicht baut jede Form einmal); Farben ohne Rot und Gold; stumm', () => {
    const keys = new Set<string>();
    const w3 = sandWorld(7);
    for (const e3 of echsenOf(w3)) {
      const [x3, y3] = e3.at;
      for (let t = 0; t < 40_000; t += 37) {
        const p = t % 20_000 < 6000 ? at(w3, x3 - 1, y3) : at(w3, x3 - 12, y3);
        for (const b of echseBodies(p, w3, { ...AT, now: 20_000_000 + t })) keys.add(b.key);
      }
    }
    expect(keys.size).toBeLessThanOrEqual(2 * (DEPTH_STEPS + 1) + 1);
    const colors = [...ECHSE, ...ECHSE_KOPF].flatMap((p) => [p[6], p[7] ?? p[6]]);
    expect(colors.filter(red)).toEqual([]);
    expect(colors).not.toContain(GOLD.side);
    expect(colors).not.toContain(GOLD.top);
    // stumm: kein Ereignis, kein Ton; die Echse ist nur Körper im Bild (`View2D.bodies`), keine Art der Leiste
    expect(JSON.stringify(Object.keys(SAND_PACK.models ?? {}))).not.toContain('echse');
  });
});
