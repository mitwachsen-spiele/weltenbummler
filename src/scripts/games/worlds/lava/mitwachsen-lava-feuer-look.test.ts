// Feuer der Lava-Welt (#137 Aufgabe 3 „Rot und Feuer“): Flammenzunge (Rot unten, gelbweiße Spitze, nur die Spitze
// leuchtet), langsames Wiegen ohne Flackersturm, Flammen auf den Kronen der Glutbäume, kleine Flammen über den Fontänen am
// Ufer, Funkenschauer am Glutstern nie im Takt, Glutfunken einzeln über der Lava nah bei der Figur; keine Teilchen bei
// reduzierter Bewegung, ruhiger Kamera, im Schlaf und außerhalb der Lava-Welt; nichts über Begehbarem.
import { describe, expect, it } from 'vitest';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA_COLORS as C, LAVA_TIMES as T } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, type State } from '../../mitwachsen-state';
import { LAVA_TOP } from '../../mitwachsen-world';
import { EIS_PACK, LAVA_PACK, worldOf } from '../../test-worlds';
import {
  CROWN_TOP,
  EMBER_REACH,
  EMBER_SLOTS,
  SHOWER,
  emberAt,
  emberParts,
  feuerBodies,
  funkenAt,
  glutFunken,
  hopFlame,
  lavaNear,
  litFlames,
  showerBodies,
  sternOf,
  sway,
  tongue,
  treeFlameBoxes,
} from './mitwachsen-lava-feuer-look';
import { hopBodies, hopSpots } from './mitwachsen-lava-orte-look';

const w = worldOf(1, [EIS_PACK, LAVA_PACK]);
const F = C.orte.flame;
const at = (now: number, more: Partial<RideAt> = {}): RideAt => ({ now, frac: 0, reduced: false, lit: false, ...more });
const standing = (p: Point): State => ({
  ...initialState(w),
  sleeping: false,
  player: { ...initialState(w).player, x: p[0], y: p[1] },
});
/** Ein begehbares Feld der Lava-Welt mit viel Lava ringsum (am Ufer des Glutsees) */
function shore(): Point {
  const [bx, by] = w.homes.lava.bed;
  let best: [Point, number] | null = null;
  for (let y = by - 30; y <= by + 30; y++)
    for (let x = bx - 30; x <= bx + 30; x++) {
      const c = w.cell(x, y);
      if (c.ground === 'lava' || c.solid || w.realm(x, y) !== 'lava') continue;
      const n = lavaNear(w, x, y).length;
      if (!best || n > best[1]) best = [[x, y], n];
    }
  return best![0];
}

describe('Flammenzunge und Wiegen', () => {
  it('unten Rot, darüber Orangerot und Honig, oben gelbweiß; nach oben schmaler; nur die Spitze leuchtet', () => {
    const t = tongue(1, 1);
    expect(t.map((p) => p[6])).toEqual([F.red, F.ember, F.honey, F.tip]);
    for (let i = 1; i < t.length; i++) expect(t[i]![3]).toBeLessThan(t[i - 1]![3]);
    expect(t.filter((p) => p[9]?.halo).map((p) => p[6])).toEqual([F.tip]);
    expect(Math.max(...t.map((p) => p[2] + p[5]))).toBeLessThanOrEqual(1.05);
    expect(tongue(1, 1)).toBe(t); // je Art einmal gebaut
    expect(tongue(1, 0)[3]![0]).toBeLessThan(tongue(1, 2)[3]![0]); // das Wiegen neigt die Spitze
  });

  it('wiegt sich langsam: höchstens eine Stufe je `flacker` ms, nie zwei Stufen auf einmal; still steht es', () => {
    let last = sway(0, false);
    let since = 0;
    const runs: number[] = [];
    for (let t = 1; t < 20_000; t++) {
      const f = sway(t, false);
      if (f === last) continue;
      expect(Math.abs(f - last)).toBe(1);
      runs.push(t - since);
      since = t;
      last = f;
    }
    expect(Math.min(...runs.slice(1))).toBeGreaterThanOrEqual(T.flacker);
    expect(T.flacker).toBeGreaterThanOrEqual(250); // kein Flackersturm
    for (const t of [0, 333, 9999]) expect(sway(t, true)).toBe(1);
  });
});

describe('Glutbäume', () => {
  it('am Tag drei kleine feste Flammen auf der Krone, ohne Leuchten, im Feld', () => {
    const boxes = treeFlameBoxes(10, 20, 1);
    expect(boxes).toHaveLength(12);
    expect(boxes.some((b) => b[6] === F.red)).toBe(true);
    expect(boxes.every((b) => !b[9])).toBe(true);
    for (const b of boxes) {
      expect(b[0]).toBeGreaterThanOrEqual(10);
      expect(b[0] + b[3]).toBeLessThanOrEqual(11);
      expect(b[2]).toBeGreaterThanOrEqual(1 + CROWN_TOP - 0.06);
    }
  });

  it('am Abend größere Flammen über der Krone, je Wiegen einmal gebaut, die Spitzen leuchten', () => {
    for (const f of [0, 1, 2]) {
      const parts = litFlames(f);
      expect(litFlames(f)).toBe(parts);
      expect(Math.min(...parts.map((p) => p[2]))).toBeGreaterThanOrEqual(CROWN_TOP);
      expect(parts.filter((p) => p[9]?.halo)).toHaveLength(3);
      expect(Math.max(...parts.flatMap((p) => [Math.abs(p[0]), Math.abs(p[1])]))).toBeLessThan(0.5);
    }
    expect(litFlames(0)).not.toEqual(litFlames(2));
  });
});

describe('Fontänen am Ufer', () => {
  it('eine kleine Flamme auf der Lava, solange die Würfelchen hüpfen, so hoch wie das höchste; sonst keine', () => {
    expect(hopFlame(0, 3, 4, [null, null, null], at(0))).toEqual([]);
    const low = hopFlame(0, 3, 4, [0.3, null, null], at(0))[0]!;
    const high = hopFlame(0, 3, 4, [0.3, 1, null], at(0))[0]!;
    expect(low.z).toBe(LAVA_TOP);
    expect(Math.max(...high.parts.map((p) => p[2] + p[5]))).toBeGreaterThan(
      Math.max(...low.parts.map((p) => p[2] + p[5])),
    );
    expect(high.parts[0]![6]).toBe(F.red);
    // im Spiel: über jeder Fontäne höchstens eine Flamme, auf einem Lavafeld
    const spots = hopSpots(w);
    expect(spots.length).toBeGreaterThan(0);
    const s = standing(shore());
    let seen = 0;
    for (let t = 0; t < 30_000; t += 250) {
      const flames = hopBodies(s, w, at(t)).filter((b) => b.id.startsWith('lava:huepfer:flamme:'));
      expect(flames.length).toBeLessThanOrEqual(spots.length);
      for (const b of flames) expect(w.cell(Math.round(b.x), Math.round(b.y)).ground).toBe('lava');
      seen += flames.length;
    }
    expect(seen).toBeGreaterThan(0);
    expect(hopBodies(s, w, at(1000, { reduced: true }))).toEqual([]);
  });
});

describe('Funkenschauer am Glutstern', () => {
  it('etwa alle 10 bis 16 s, nie im festen Takt, jeweils kurz', () => {
    const starts: number[] = [];
    let was = funkenAt(-50) !== null;
    for (let t = 0; t < 1_800_000; t += 50) {
      const on = funkenAt(t) !== null;
      if (on && !was) starts.push(t);
      was = on;
    }
    const gaps = starts.slice(1).map((t, i) => t - starts[i]!);
    const [every, jitter, show] = T.funken;
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(every - 2 * jitter - 100);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(every + 2 * jitter + 100);
    expect(Math.min(...gaps)).toBeGreaterThan(show);
    expect(new Set(gaps.map((g) => Math.round(g / 1000))).size).toBeGreaterThan(3);
  });

  it('die Funken steigen und gehen auseinander, eng beim Stern; nur wo ein Glutstern steht', () => {
    const star = sternOf(w)!;
    expect(w.cell(...star).deco).toBe('glutstern');
    const early = showerBodies(5, 5, 1, 0.2);
    const late = showerBodies(5, 5, 1, 0.6);
    expect(late.length).toBeLessThanOrEqual(SHOWER);
    expect(late.length).toBeGreaterThan(0);
    expect(Math.max(...late.map((b) => b.z))).toBeGreaterThan(Math.max(...early.map((b) => b.z)));
    for (let p = 0; p < 1; p += 0.05)
      for (const b of showerBodies(5, 5, 1, p)) {
        expect(Math.hypot(b.x - 5, b.y - 5)).toBeLessThan(0.5);
        expect(b.z).toBeLessThan(1 + 2);
      }
    expect(showerBodies(5, 5, 1, 0.99)).toEqual([]); // am Ende sind alle vergangen
    // im Spiel: zur Zeit eines Schauers stiebt er am Stern
    let t = 0;
    while (funkenAt(t) === null || funkenAt(t)! < 0.3) t += 50;
    const bodies = feuerBodies(standing([star[0], star[1] + 2]), w, at(t)).filter((b) =>
      b.id.startsWith('lava:schauer'),
    );
    expect(bodies.length).toBeGreaterThan(0);
    for (const b of bodies) expect(Math.hypot(b.x - star[0], b.y - star[1])).toBeLessThan(0.5);
  });
});

describe('Glutfunken über der Lava', () => {
  it('einzeln: je Funke eigener Takt, nie alle zugleich, jeder vergeht', () => {
    let most = 0;
    let any = 0;
    for (let t = 0; t < 60_000; t += 100) {
      const n = Array.from({ length: EMBER_SLOTS }, (_, k) => emberAt(k, t)).filter(Boolean).length;
      most = Math.max(most, n);
      if (n) any++;
    }
    expect(most).toBeLessThan(EMBER_SLOTS);
    expect(any).toBeGreaterThan(300);
    expect(emberParts(0)[0]![6]).not.toBe(emberParts(2)[0]![6]); // hell, dann Rot
  });

  it('nur über Lavafeldern nah bei der Figur, steigen auf; keine bei reduzierter Bewegung, ruhiger Kamera, im Schlaf, außerhalb', () => {
    const p = shore();
    const s = standing(p);
    const all = [];
    for (let t = 0; t < 30_000; t += 200) {
      const embers = glutFunken(s, w, at(t));
      expect(embers.length).toBeLessThanOrEqual(EMBER_SLOTS);
      for (const b of embers) {
        expect(w.cell(Math.round(b.x), Math.round(b.y)).ground).toBe('lava');
        expect(Math.max(Math.abs(b.x - p[0]), Math.abs(b.y - p[1]))).toBeLessThanOrEqual(EMBER_REACH + 0.5);
        expect(b.z).toBeGreaterThan(LAVA_TOP);
        expect(b.z).toBeLessThan(LAVA_TOP + 2.2);
      }
      all.push(...embers);
    }
    expect(all.length).toBeGreaterThan(20);
    for (const more of [{ reduced: true }, { calm: true }]) expect(feuerBodies(s, w, at(1000, more))).toEqual([]);
    expect(feuerBodies({ ...s, sleeping: true }, w, at(1000))).toEqual([]);
    const [lx, ly] = w.homes.lichtung.bed;
    expect(feuerBodies(standing([lx, ly]), w, at(1000))).toEqual([]);
    // ein Feld ohne Lava ringsum (am Kachelofen-Bett) hat keine Glutfunken
    const [bx, by] = w.homes.lava.bed;
    if (!lavaNear(w, bx, by).length) expect(glutFunken(standing([bx, by]), w, at(1000))).toEqual([]);
  });
});
