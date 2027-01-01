// Die Ofenklappe zur Glutküche im Bild (#255 X4b): schlafend zu und dunkel, wach halb offen mit warmem Licht und goldenem
// Griff, darüber der weiße Wach-Stern; nur mit dem Schalter. Wo sie liegt und welche Felder sich ändern, prüft
// mitwachsen-glutkueche-live.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryInside, withoutTueren } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { STERN_COLORS, sternParts } from '../../mitwachsen-inside-stern';
import { initialState, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { GLUTKUECHE_PACK, LAVA_PACK } from '../../test-worlds';
import { TRAIL } from '../../mitwachsen-ground-2d';
import { markKeepsake } from '../../mitwachsen-stage-door';
import { BERG_AT, TIERS } from './mitwachsen-lava-berg-look';
import { lavaField } from './mitwachsen-lava-wetter';
import {
  ANDENKEN_FARBEN,
  ANDENKEN_RING,
  andenkenBob,
  andenkenParts,
  KLAPPE,
  KLAPPE_COLORS,
  PLATTE_DICKE,
  STERN_AT,
  klappeParts,
  ofenklappeBodies,
  ofenklappeOf,
  platteBox,
} from './mitwachsen-glutkueche-tuer-look';
import { isTor, torLage } from '../../mitwachsen-inside-tor';
import { PLATTE_CELL, ofenklappeWach } from './mitwachsen-glutkueche-tuer';

afterEach(() => tryInside('glutkueche', false));

const AT = { now: 0, frac: 0, reduced: false, lit: true };
const GOLDS = [ACTION_GOLD, GOLD.top, GOLD.side, GOLD.light];
const colorsOf = (parts: readonly (readonly unknown[])[]) => new Set(parts.flatMap((p) => [p[6], p[7]]));

function state(w: World, wach: boolean, age: 3 | 4 = 4): State {
  const packs = wach ? { innen: { wach: ['glutkueche'] } } : {};
  return initialState(w, { openGates: ['eis', 'wolken', 'lava'], packs }, 1, age);
}

describe('Bild der Ofenklappe (#255 X4b)', () => {
  it('schlafend: die Klappe zu, kein Licht, kein Gold (man kann noch nicht hinein)', () => {
    const c = colorsOf(klappeParts(false));
    for (const g of GOLDS) expect(c.has(g)).toBe(false);
    expect(c.has(KLAPPE_COLORS.light)).toBe(false);
    expect(c.has(KLAPPE_COLORS.copper[0])).toBe(true);
  });

  it('wach: halb offen, warmes Licht dahinter (weicher Schein), der Griff golden; Gold nur am Griff', () => {
    const parts = klappeParts(true);
    const c = colorsOf(parts);
    expect(c.has(KLAPPE_COLORS.light)).toBe(true);
    expect(c.has(GOLD.top)).toBe(true);
    const gold = parts.filter((p) => GOLDS.includes(p[6]) || GOLDS.includes(p[7] ?? ''));
    expect(gold).toHaveLength(1);
    expect(gold[0]![3] * gold[0]![4]).toBeLessThan(0.02); // klein: ein Griff, keine goldene Fläche
    expect(parts.some((p) => p[6] === KLAPPE_COLORS.light && p[9]?.halo)).toBe(true);
    // die Klappe nicht höher als ihr Bogen um die Öffnung (die Höhe gibt seit #355 der große Ofen) und nicht breiter
    // als zwei Felder
    expect(Math.max(...parts.map((p) => p[2] + p[5]))).toBeLessThanOrEqual(KLAPPE.z + KLAPPE.r + 0.2);
    expect(Math.min(...parts.map((p) => p[1]))).toBeGreaterThanOrEqual(-1);
    expect(Math.max(...parts.map((p) => p[1] + p[4]))).toBeLessThanOrEqual(1);
  });

  it('2D: jede Platte ein flacher, heller Basaltstein bis zur Höhe der Lava; sonst nichts', () => {
    expect(platteBox(PLATTE_CELL, 3, 4)).toEqual([3, 4, -PLATTE_DICKE, 1, 1, PLATTE_DICKE, TRAIL.side, TRAIL.top]);
    expect(platteBox({ ...PLATTE_CELL, h: 1 }, 3, 4)).toBeNull(); // der Rundweg hat seine Blöcke
    expect(platteBox({ ...PLATTE_CELL, trail: undefined }, 3, 4)).toBeNull();
    expect(platteBox({ ...PLATTE_CELL, biome: 'sand' }, 3, 4)).toBeNull();
  });

  it('wie vor #327 (`withoutTueren`) ohne Schalter kein Bild, auch mit dem Paket', () => {
    withoutTueren(() => {
      const w = createWorld(1, [LAVA_PACK, GLUTKUECHE_PACK]);
      expect(ofenklappeOf(w)).toBeUndefined();
      expect(ofenklappeBodies(state(w, true), w, AT)).toEqual([]);
    });
  });

  it('seit #327 ohne Schalter (Vater, 28.12.2026): die Klappe steht, schlafend, auch mit `wach` im Spielstand', () => {
    const w = createWorld(1, [LAVA_PACK, GLUTKUECHE_PACK]);
    expect(w.insides?.get('glutkueche')).toBeUndefined();
    expect(ofenklappeOf(w)).toBeDefined();
    expect(ofenklappeBodies(state(w, true), w, AT).map((b) => b.id)).toEqual(['lava:ofenklappe']);
  });

  it.each([1, 42])(
    'Seed %i: schlafend nur das Ofenhaus, wach dazu der weiße Wach-Stern davor; Blick zu den Platten',
    (seed) => {
      tryInside('glutkueche');
      const w = createWorld(seed, [LAVA_PACK, GLUTKUECHE_PACK]);
      const way = w.insides!.get('glutkueche')!;
      const asleep = ofenklappeBodies(state(w, false), w, AT);
      expect(asleep.map((b) => b.id)).toEqual(['lava:ofenklappe']);
      // seit #355 ist das Ofenhaus der große Ofen (`isTor`, in Feldern der Karte): die Klappe vorn auf der Reihe der
      // Tür, Blick hinaus (mitwachsen-tore-gross.test.ts)
      expect(isTor(asleep[0]!)).toBe(true);
      const l = torLage(way.gate, ofenklappeOf(w)!.inward, asleep[0]!.z);
      expect(l.out).toBe(way.outward);
      expect([asleep[0]!.x, asleep[0]!.y]).toEqual([Math.round(l.mid[0]), Math.round(l.mid[1])]);
      // auf Stufe 3 schläft die Tür, auch wenn sie im Spielstand wach ist (Geheimorte sind Stufe 4)
      expect(ofenklappeWach(state(w, true, 3).packs, 3)).toBe(false);
      // schlafend (der Anfang: im Bett) ohne Pünktchen, er liegt nachts am Bett
      expect(ofenklappeBodies(state(w, true), w, AT).map((b) => b.id)).toEqual(['lava:ofenklappe', 'lava:stern']);
      const awake = ofenklappeBodies({ ...state(w, true), sleeping: false }, w, AT);
      // bis Jonas einmal drin war, wartet Pünktchen davor (#255 X4e, mitwachsen-glutkueche-feinschliff.test.ts)
      expect(awake.map((b) => b.id)).toEqual(['lava:ofenklappe', 'lava:stern', 'lava:punkt:klappe']);
      const star = awake[1]!;
      expect(colorsOf(star.parts).has(STERN_COLORS.arm)).toBe(true);
      for (const g of GOLDS) expect(colorsOf(star.parts).has(g)).toBe(false);
      // bei reduzierter Bewegung steht der Stern still (immer dieselbe Stufe)
      const still = [0, 1300, 2600].map(
        (now) => ofenklappeBodies(state(w, true), w, { ...AT, now, reduced: true })[1]!.key,
      );
      expect(new Set(still).size).toBe(1);
    },
  );
});

describe('Das Andenken der Glutküche: der bunte Ring um den Kochtopfberg (#255 X4d)', () => {
  it('erst nach der Geschichte, für immer; frei um den Hals des Bergs über Ofenhaus und Wach-Stern, im Bild; kein Gold', () => {
    tryInside('glutkueche');
    const w = createWorld(1, [LAVA_PACK, GLUTKUECHE_PACK]);
    const before = state(w, true);
    expect(ofenklappeBodies(before, w, AT).map((b) => b.id)).not.toContain('lava:andenken');
    const after = { ...before, packs: markKeepsake(before.packs, 'glutkueche') };
    const ring = ofenklappeBodies(after, w, AT).find((b) => b.id === 'lava:andenken')!;
    expect(ring).toBeDefined();
    expect([ring.x, ring.y]).toEqual(lavaField(w)!(...BERG_AT));
    const parts = andenkenParts(0);
    expect(parts).toHaveLength(ANDENKEN_RING.n);
    // frei um die Stufe auf seiner Höhe (berührt den Berg nicht), über dem Wach-Stern der Klappe, und so tief, dass die
    // Kamera draußen ihn mit dem Berg zeigt (Review X4d: über dem Krater lag er in 3D immer über dem Bild)
    const low = Math.min(...[-1, 0, 1].flatMap((b) => andenkenParts(b).map((p) => p[2])));
    const high = Math.max(...[-1, 0, 1].flatMap((b) => andenkenParts(b).map((p) => p[2] + p[5])));
    const tier = TIERS.find(([, z0, z1]) => z0 <= low && high <= z1)!;
    expect(tier).toBeDefined();
    for (const p of parts) expect(Math.hypot(p[0] + p[3] / 2, p[1] + p[4] / 2) - p[4] / 2).toBeGreaterThan(tier[0]);
    const starTop =
      STERN_AT.z + Math.max(...([0, 1, 2] as const).flatMap((k) => sternParts(k).map((p) => p[2] + p[5])));
    expect(low).toBeGreaterThan(starTop);
    expect(high).toBeLessThan(3.6);
    expect(colorsOf(parts)).toEqual(new Set(ANDENKEN_FARBEN));
    for (const g of GOLDS) expect(colorsOf(parts).has(g)).toBe(false);
    // es wiegt sich langsam; still in der Mitte
    expect(new Set([0, 1750, 3500, 5250].map((now) => andenkenBob(now, false))).size).toBeGreaterThan(1);
    expect(andenkenBob(1750, true)).toBe(0);
  });
});
