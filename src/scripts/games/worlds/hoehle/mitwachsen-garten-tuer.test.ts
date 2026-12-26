// Die Tür zum Garten oben in der Grotte (#255 X1b): Wurzeltreppe und Moosranke im Bild, schlafend und wach, der weiße
// Wach-Stern; ohne Schalter nichts. Lage und Felder prüft mitwachsen-garten-live.test.ts. Seit #255 X1d das Andenken
// des Gartens: ein Lichtfleck um das Höhlenbett, sobald die Sonnenblume oben aufgegangen ist.
import { afterEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { STERN_COLORS } from '../../mitwachsen-inside-stern';
import type { Part } from '../../../../lib/games/front';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { markKeepsake } from '../../mitwachsen-stage-door';
import { initialState, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { HOEHLE_PACK } from '../../test-worlds';
import { placeTuer } from './mitwachsen-garten-tuer';
import {
  ANDENKEN_COLORS,
  HOHE_WURZEL,
  RANKE_TOP,
  SEIL,
  TREPPE,
  TUER_COLORS,
  rankeParts,
  seilParts,
  andenkenBodies,
  treppeParts,
  tuerBodies,
} from './mitwachsen-garten-tuer-look';

afterEach(() => tryInside('garten', false));

const AT: RideAt = { now: 0, frac: 0, reduced: false, lit: true };
let on: World | undefined;
const world = () => {
  tryInside('garten');
  return (on ??= createWorld(1, [HOEHLE_PACK]));
};
const state = (w: World, wach: boolean, age: 3 | 4 = 4): State =>
  initialState(w, { openGates: ['hoehle'], packs: wach ? { innen: { wach: ['garten'] } } : {} }, 1, age);
const colors = (parts: readonly (readonly unknown[])[]) => new Set(parts.flatMap((p) => [p[6], p[7]]));

describe('Tür zum Garten oben (#255 X1b)', () => {
  it('ohne Schalter: keine Tür gemeldet, kein Feld geändert, nichts im Bild', () => {
    const map = new Map([['0,0', { h: 1, ground: 'grass', deco: null, region: 'hoehle', solid: false } as const]]);
    expect(placeTuer([5, 3], map)).toBeUndefined();
    const w = createWorld(1, [HOEHLE_PACK]);
    expect(tuerBodies(state(w, true), w, AT)).toEqual([]);
  });

  it('schlafend: Wurzeltreppe mit Vorhang, Ranke nur oben mit Knospe, kein Stern', () => {
    const w = world();
    const bodies = tuerBodies(state(w, false), w, AT);
    expect(bodies.map((b) => b.id)).toEqual(['hoehle:gartentreppe', 'hoehle:ranke']);
    const ranke = bodies.find((b) => b.id === 'hoehle:ranke')!;
    expect(colors(ranke.parts).has(TUER_COLORS.bud)).toBe(true);
    expect(colors(ranke.parts).has(TUER_COLORS.petal)).toBe(false);
  });

  it('wach (Stufe 4, über Schlaf): Ranke bis neben das Bett mit offener Blüte, darüber der weiße Wach-Stern', () => {
    const w = world();
    const bodies = tuerBodies(state(w, true), w, AT);
    expect(bodies.map((b) => b.id)).toEqual(['hoehle:gartentreppe', 'hoehle:ranke', 'hoehle:stern']);
    const star = bodies.find((b) => b.id === 'hoehle:stern')!;
    expect(colors(star.parts).has(STERN_COLORS.arm)).toBe(true);
    const low = Math.min(...rankeParts(true).map((p) => p[2]));
    expect(low).toBeLessThan(0.6); // bis knapp über den Boden
    expect(Math.min(...rankeParts(false).map((p) => p[2]))).toBeGreaterThan(2);
    // Stufe heruntergestellt: Die Tür schläft wieder
    expect(tuerBodies(state(w, true, 3), w, AT).map((b) => b.id)).not.toContain('hoehle:stern');
  });

  it('eigene Farben: Wurzelholz, Moos, Lila und Rosa; kein Gold (die Tür ist kein Knopf), kein Rot', () => {
    for (const wach of [false, true]) {
      const all = colors([...treppeParts(wach), ...rankeParts(wach)]);
      expect(all.has(ACTION_GOLD)).toBe(false);
      for (const c of all) {
        const s = String(c);
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
        expect(r! - Math.max(g!, b!), s).toBeLessThan(80);
      }
    }
  });

  it('nichts schwebt: Die Ranke hängt an einem Wurzelarm, der an der hohen Wurzel hinten an der Treppe ansetzt (Review X1b)', () => {
    const w = world();
    /** Quader eines Teils auf der Karte (Blick nach Norden: vorn = −y, rechts = +x) */
    const box = (b: RideBody, p: Part) => ({
      x: [b.x + p[1], b.x + p[1] + p[4]] as const,
      y: [b.y - p[0] - p[3], b.y - p[0]] as const,
      z: [b.z + p[2], b.z + p[2] + p[5]] as const,
    });
    type Box = ReturnType<typeof box>;
    const touch = (a: Box, b: Box) =>
      (['x', 'y', 'z'] as const).every((k) => a[k][0] <= b[k][1] + 0.02 && b[k][0] <= a[k][1] + 0.02);
    for (const wach of [false, true]) {
      const [treppe, ranke] = tuerBodies(state(w, wach), w, AT);
      expect([treppe?.id, ranke?.id]).toEqual(['hoehle:gartentreppe', 'hoehle:ranke']);
      // die hohe Wurzel der Treppe; von ihr aus erreicht eine Kette sich berührender Teile jedes Teil der Ranke
      const root = treppe!.parts.find((p) => p[0] === HOHE_WURZEL.f && p[1] === HOHE_WURZEL.r)!;
      const left = ranke!.parts.map((p) => box(ranke!, p));
      let reached = [box(treppe!, root)];
      while (reached.length) {
        const next = left.filter((b) => reached.some((r) => touch(r, b)));
        for (const b of next) left.splice(left.indexOf(b), 1);
        reached = next;
      }
      expect(left, wach ? 'wach' : 'schlafend').toEqual([]);
    }
    // der Strang hängt bis zum Knoten am Arm hinauf
    expect(
      Math.max(
        ...rankeParts(true)
          .filter((p) => p[6] === TUER_COLORS.vine)
          .map((p) => p[2] + p[5]),
      ),
    ).toBeCloseTo(RANKE_TOP);
  });

  it('Toks Seil (#255 X1e): nur an der wachen Treppe, von oben herab, an der hohen Wurzel festgebunden, auf der obersten Stufe aufgerollt', () => {
    expect(colors(treppeParts(false)).has(TUER_COLORS.rope)).toBe(false);
    expect(colors(treppeParts(true)).has(TUER_COLORS.rope)).toBe(true);
    const parts = seilParts();
    const top = TREPPE.steps * TREPPE.rise;
    // die oberste Stufe beginnt bei 1 - 2 / steps (vorn ist Norden), alles liegt auf ihr und auf den Feldern der Treppe
    const front = 1 - 2 / TREPPE.steps;
    for (const [f, r, z, d, w] of parts) {
      expect(f).toBeGreaterThanOrEqual(front);
      expect(f + d).toBeLessThanOrEqual(1);
      expect(r).toBeGreaterThanOrEqual(-1);
      expect(r + w).toBeLessThanOrEqual(1);
      expect(z).toBeGreaterThanOrEqual(top);
    }
    // der Strang reicht hinauf bis in den Schacht, höher als die Ranke hängt
    expect(Math.max(...parts.map(([, , z, , , h]) => z + h))).toBe(SEIL.top);
    expect(SEIL.top).toBeGreaterThan(RANKE_TOP);
    // festgebunden: ein Stück berührt die hohe Wurzel
    const w = HOHE_WURZEL;
    expect(parts.some(([f, r, , d, wd]) => f + d >= w.f && f <= w.f + w.w && r + wd >= w.r && r <= w.r + w.w)).toBe(
      true,
    );
  });

  it('die Treppe steigt nach Norden (zur Kristallwand hinauf): hinten höher als vorn', () => {
    const parts = treppeParts(true);
    const front = parts.filter((p) => p[0] < -0.5).map((p) => p[2] + p[5]);
    const back = parts.filter((p) => p[0] > 0.5).map((p) => p[2] + p[5]);
    expect(Math.max(...back)).toBeGreaterThan(Math.max(...front));
  });
});

describe('Das Andenken draußen (#255 X1d)', () => {
  it('ein warmweißer Lichtfleck um das Höhlenbett, flach, für immer; ohne Ende der Geschichte oder ohne Schalter keiner', () => {
    const w = world();
    const s = initialState(w, {}, 1, 4);
    expect(Object.values(ANDENKEN_COLORS).map((c) => c.toLowerCase())).not.toContain(ACTION_GOLD);
    expect(andenkenBodies(s, w)).toEqual([]);
    const done = { ...s, packs: markKeepsake(s.packs, 'garten') };
    const bodies = andenkenBodies(done, w);
    expect(bodies.length).toBeGreaterThan(0);
    for (const b of bodies) expect(b).toMatchObject({ flat: true, shine: true });
    const bed = w.homes.hoehle.bed;
    for (const b of bodies) expect(Math.abs(b.y - bed[1])).toBeLessThanOrEqual(2);
    // markKeepsake ist beständig und doppelt nichts
    expect(markKeepsake(done.packs, 'garten')).toBe(done.packs);
    tryInside('garten', false);
    expect(andenkenBodies(done, w)).toEqual([]);
  });
});
