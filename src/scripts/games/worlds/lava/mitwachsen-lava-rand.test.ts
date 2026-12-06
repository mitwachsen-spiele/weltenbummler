// Rand und Wege der Lava-Welt im Bild (#125 Aufgabe 2 „Krater mit See, Rand und Wegen“): hohe Wegzeichen je Gegend, auch
// über dem Nebel gezeichnet; der Kochtopfberg auf seiner Insel mitten im See, ebenso; die stumme kleine Fontäne in der
// Glutpfütze am Bett (selten, ohne Licht auf dem Boden, bei reduzierter Bewegung nie). Nur mit Schalter (`tryLive('lava')`).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Part } from '../../../../lib/games/front';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { LAVA, LAVA_COLORS } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, type State } from '../../mitwachsen-state';
import { EIS_PACK, LAVA_PACK, worldOf } from '../../test-worlds';
import {
  FOUNTAIN,
  MARK_TALL,
  dropParts,
  fountainBodies,
  fountainLift,
  PUDDLE_DROPS,
  puddleLifts,
  markBodies,
  markParts,
} from './mitwachsen-lava-rand-look';
import { lavaField } from './mitwachsen-lava-wetter';
import { BERG_AT, wetterBodies } from './mitwachsen-lava-wetter-look';

beforeAll(() => tryLive('lava'));
afterAll(() => tryLive('lava', false));

const AT: RideAt = { now: 0, frac: 1, reduced: false, lit: false };
const w = () => worldOf(1, [EIS_PACK, LAVA_PACK]);
/** Wach im Kachelofen-Bett der Lava-Welt */
function inLava(): State {
  const world = w();
  const [x, y] = world.homes.lava.bed;
  return { ...initialState(world), sleeping: false, player: { x, y: y + 1, dir: 's' } };
}
/** Rot im Sinn des Plans („kein Rot“): kräftiger Rotanteil ohne Grün und Blau */
const red = (c: string | null | undefined) => {
  if (!c) return false;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
  return r > 150 && g < 0.5 * r && b < 90;
};
const colors = (parts: readonly Part[]) => parts.flatMap((p) => [p[6], p[7]]);

describe('Lava-Welt: Wegzeichen und Kochtopfberg', () => {
  it('drei hohe Wegzeichen (Dampfstein, höchste Säule, großer Farn): höher als alles ringsum, ohne Rot', () => {
    for (const note of [0, 1, 2]) {
      const parts = markParts(note);
      const top = Math.max(...parts.map((p) => p[2] + p[5]));
      expect(top, `Art ${note}`).toBeGreaterThanOrEqual(MARK_TALL - 0.1);
      expect(colors(parts).filter(red), `Art ${note}`).toEqual([]);
      expect(
        parts.every((p) => Math.abs(p[0]) <= 0.5 && Math.abs(p[1]) <= 0.5),
        `Art ${note}`,
      ).toBe(true);
    }
    expect(new Set([0, 1, 2].map((n) => JSON.stringify(markParts(n)))).size).toBe(3); // jede Gegend ihr eigenes
  });

  it('in der Lava-Welt stehen sie als Körper an ihren Plätzen, auch über dem Nebel (`landmark`); draußen keine', () => {
    const world = w();
    const s = inLava();
    const field = lavaField(world)!;
    const marks = markBodies(s, world);
    expect(marks.map((b) => [b.x, b.y])).toEqual(LAVA.marks.map((p) => field(...p)));
    expect(marks.every((b) => b.landmark && b.foot === 0)).toBe(true);
    const lichtung = { ...s, player: { ...s.player, x: world.homes.lichtung.bed[0], y: world.homes.lichtung.bed[1] } };
    expect(markBodies(lichtung, world)).toEqual([]);
    // der Kochtopfberg mitten im See, auf seiner Insel, ebenfalls über dem Nebel
    const berg = wetterBodies(s, world, AT).find((b) => b.id === 'lava:berg')!;
    expect([berg.x, berg.y]).toEqual(field(...BERG_AT));
    expect(berg.landmark).toBe(true);
    expect(berg.z).toBe(world.cell(berg.x, berg.y).h);
  });
});

describe('Lava-Welt: kleine Fontäne in der Glutpfütze am Bett (Bett-Tor C, seit #125 Aufgabe 4 drei Hüpfer)', () => {
  it('selten und kurz: ein Bogen hinauf und zurück, die meiste Zeit keiner', () => {
    expect(FOUNTAIN.every).toBeGreaterThanOrEqual(4000);
    expect(fountainLift(0)).toBe(0);
    expect(fountainLift(FOUNTAIN.hop / 2)).toBeCloseTo(1);
    expect(fountainLift(FOUNTAIN.hop + 1)).toBeNull();
    let on = 0;
    for (let t = 0; t < 60_000; t += 50) if (fountainLift(t) !== null) on++;
    expect(on / 1200).toBeLessThan(0.35);
    // drei kleine Hüpfer nacheinander, alle drei zusammen noch weniger als die halbe Zeit
    let any = 0;
    for (let t = 0; t < 60_000; t += 50) if (puddleLifts(t).some((l) => l !== null)) any++;
    expect(any / 1200).toBeLessThan(0.5);
    expect(puddleLifts(FOUNTAIN.hop / 2)).toEqual([1, expect.any(Number), null]);
    expect(puddleLifts(FOUNTAIN.step * 2 + FOUNTAIN.hop / 2)[2]).toBeCloseTo(1);
    expect(FOUNTAIN.hop + 2 * FOUNTAIN.step).toBeLessThan(FOUNTAIN.every);
  });

  it('der Tropfen über der Pfütze: in den Farben der Block-Lava, ohne Licht auf dem Boden; nie bei reduzierter Bewegung, ruhiger Kamera oder im Schlaf', () => {
    const world = w();
    const s = inLava();
    const at = { ...AT, now: FOUNTAIN.hop / 2 };
    const drops = fountainBodies(s, world, at);
    expect(drops.map((d) => d.id)).toEqual(['lava:fontaene:0', 'lava:fontaene:1']);
    const [dx, dy] = LAVA.yard.puddle[0]!;
    const bed = world.homes.lava.bed;
    const mid = [bed[0] + dx + 0.5, bed[1] + dy + 0.5] as const;
    expect(world.cell(bed[0] + dx, bed[1] + dy).ground).toBe('lava');
    // jeder Tropfen in der Pfütze (2 × 2 Felder um ihre Mitte), klein: höchstens Stufe 3
    for (const [ox, oy] of PUDDLE_DROPS) expect(Math.max(Math.abs(ox), Math.abs(oy))).toBeLessThan(0.5);
    expect([drops[0]!.x, drops[0]!.y]).toEqual([mid[0] + PUDDLE_DROPS[0][0], mid[1] + PUDDLE_DROPS[0][1]]);
    expect(drops[0]!.key).toBe('lava:fontaene:3');
    for (const drop of drops) {
      expect(drop.glow).toBeUndefined();
      expect(drop.parts.every((p) => !p[9]?.halo)).toBe(true);
    }
    // in den Farben der Block-Lava (seit #137 Aufgabe 3 Feuer: Rot, Orangerot, Gelbweiß)
    for (const stage of [0, 1, 2, 3, 4])
      for (const c of colors(dropParts(stage))) expect(Object.values(LAVA_COLORS.glut)).toContain(c);
    expect(fountainBodies(s, world, { ...at, reduced: true })).toEqual([]);
    expect(fountainBodies(s, world, { ...at, calm: true })).toEqual([]);
    expect(fountainBodies({ ...s, sleeping: true }, world, at)).toEqual([]);
    expect(fountainBodies(s, world, { ...AT, now: FOUNTAIN.hop + 2 * FOUNTAIN.step + 10 })).toEqual([]);
  });
});
