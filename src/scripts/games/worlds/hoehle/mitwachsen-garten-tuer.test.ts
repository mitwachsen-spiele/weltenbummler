// Die Tür zum Garten oben in der Grotte (#255 X1b): Wurzeltreppe und Moosranke im Bild, schlafend und wach, der weiße
// Wach-Stern; ohne Schalter nichts. Lage und Felder prüft mitwachsen-garten-live.test.ts. Seit #255 X1d das Andenken
// des Gartens: ein Lichtfleck um das Höhlenbett, sobald die Sonnenblume oben aufgegangen ist.
import { afterEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryInside, withoutTueren } from '../../../../data/games/mitwachsen-live';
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
  SEIL_FLACH,
  armAt,
  armStart,
  rankeOffset,
  ROLLE,
  rolleParts,
  TUER_COLORS,
  rankeParts,
  seilParts,
  andenkenBodies,
  treppeParts,
  tuerBodies as tuerBodiesAll,
} from './mitwachsen-garten-tuer-look';
import { isTor } from '../../mitwachsen-inside-tor';

/** Die Körper der kleinen Tür (seit #355 steht dazu das große Tor, `isTor`; geprüft in mitwachsen-tore-gross.test.ts) */
const tuerBodies = (...a: Parameters<typeof tuerBodiesAll>) => tuerBodiesAll(...a).filter((b) => !isTor(b));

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
  it('wie vor #327 (`withoutTueren`) ohne Schalter: keine Tür gemeldet, kein Feld geändert, nichts im Bild', () => {
    withoutTueren(() => {
      const map = new Map([['0,0', { h: 1, ground: 'grass', deco: null, region: 'hoehle', solid: false } as const]]);
      expect(placeTuer([5, 3], map)).toBeUndefined();
      const w = createWorld(1, [HOEHLE_PACK]);
      expect(tuerBodies(state(w, true), w, AT)).toEqual([]);
    });
  });

  it('seit #327 ohne Schalter (Vater, 28.12.2026): die Treppe steht, schlafend, auch mit `wach` im Spielstand', () => {
    const w = createWorld(1, [HOEHLE_PACK]);
    expect(w.insides?.get('garten')).toBeUndefined();
    expect(tuerBodies(state(w, true), w, AT).map((b) => b.id)).toEqual(['hoehle:gartentreppe', 'hoehle:ranke']);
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
    expect(bodies.map((b) => b.id)).toEqual([
      'hoehle:gartentreppe',
      'hoehle:ranke',
      'hoehle:seilrolle',
      'hoehle:stern',
    ]);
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

  it('Toks Seil (#255 X1e): nur an der wachen Treppe, dick und hell, über den Wurzelarm gelegt, vorn rechts vor der Treppe am Boden aufgerollt', () => {
    expect(colors(treppeParts(false)).has(TUER_COLORS.rope)).toBe(false);
    expect(colors(treppeParts(true)).has(TUER_COLORS.rope)).toBe(true);
    const parts = seilParts();
    // dick genug, um es über der Schulter als Seil zu lesen (Review X1e), und hell (Hanf, kein Gold)
    expect(SEIL.thick).toBeGreaterThanOrEqual(0.14);
    expect(SEIL.thick).toBeLessThanOrEqual(0.16);
    const light = (hex: string) => [1, 3, 5].reduce((a, i) => a + parseInt(hex.slice(i, i + 2), 16), 0) / 3;
    expect(light(TUER_COLORS.rope)).toBeGreaterThan(215);
    expect(light(TUER_COLORS.ropeDark)).toBeGreaterThan(185);
    // Strang und Windung stehen auf den Feldern der Treppe
    for (const [f, r, z, d, w] of parts) {
      expect(z).toBeGreaterThanOrEqual(0);
      expect(f).toBeGreaterThanOrEqual(-1);
      expect(f + d).toBeLessThanOrEqual(1);
      expect(r).toBeGreaterThanOrEqual(-1);
      expect(r + w).toBeLessThanOrEqual(1.04); // knapp neben dem rechten Geländer (bis 1), so sieht man den Strang
    }
    // die Rolle liegt vor der untersten Stufe (vorn ist Norden, die Treppe beginnt bei −1), flach am Boden, wo die
    // Kamera sie sieht; eine Spirale von außen nach innen
    const { coil } = SEIL;
    const rolle = rolleParts().map(([f, r, z, d, w, h]) => [f + coil.f, r + coil.r, z, d, w, h] as const);
    expect(rolle.length).toBe(ROLLE.pieces + 1);
    const ring = rolleParts()
      .slice(1)
      .map(([f, r, , d, w]) => Math.hypot(f + d / 2, r + w / 2));
    for (let i = 1; i < ring.length; i++) expect(ring[i]!).toBeLessThan(ring[i - 1]!); // immer weiter nach innen
    expect(ROLLE.turns).toBeGreaterThanOrEqual(2);
    for (const [f, , z, d, , h] of rolle) {
      expect(f + d).toBeLessThanOrEqual(-0.97);
      expect(z).toBeGreaterThanOrEqual(0);
      expect(z + h).toBeLessThanOrEqual(SEIL_FLACH);
    }
    // sie schließt an das Seil im Geländer an (dessen vorderes Ende liegt an der untersten Stufe)
    const run = parts.find(([f, , z, , , h]) => f === -1 && z === 0 && h < 0.2)!;
    expect(rolle.some(([f, r, , d, w]) => f + d >= -1 && r < run[1] + run[4] && r + w > run[1])).toBe(true);
    // der Strang hängt vom Boden bis an den Wurzelarm der Ranke: ein Stück umschließt den Arm an dieser Stelle
    const strand = parts.find(([, , z, , , h]) => z === 0 && h > 2)!;
    const off = rankeOffset();
    const u = 1 - (strand[1] + strand[4] / 2 - off.r) / armStart().r;
    const arm = armAt(u);
    const [af, ar] = [arm.f + off.f, arm.r + off.r];
    expect(strand[2] + strand[5]).toBeCloseTo(arm.z - arm.w / 2);
    expect(
      parts.some(
        ([f, r, z, d, w, h]) => f <= af && f + d >= af && r <= ar && r + w >= ar && z <= arm.z && z + h >= arm.z,
      ),
    ).toBe(true);
    expect(arm.z).toBeLessThan(RANKE_TOP + 0.4); // nicht hoch oben im ausgeblendeten Fels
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
