// Die Ofenklappe zur Glutküche im Bild (#255 X4b): schlafend zu und dunkel, wach halb offen mit warmem Licht und goldenem
// Griff, darüber der weiße Wach-Stern; nur mit dem Schalter. Wo sie liegt und welche Felder sich ändern, prüft
// mitwachsen-glutkueche-live.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import { STERN_COLORS } from '../../mitwachsen-inside-stern';
import { initialState, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { GLUTKUECHE_PACK, LAVA_PACK } from '../../test-worlds';
import { TRAIL } from '../../mitwachsen-ground-2d';
import {
  KLAPPE,
  KLAPPE_COLORS,
  PLATTE_DICKE,
  klappeParts,
  ofenklappeBodies,
  ofenklappeOf,
  platteBox,
} from './mitwachsen-glutkueche-tuer-look';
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
    // das Ofenhaus nicht höher als der Fuß des Bergs mit seinem Hals (er steht davor) und nicht breiter als zwei Felder
    expect(Math.max(...parts.map((p) => p[2] + p[5]))).toBeLessThanOrEqual(KLAPPE.h + 0.01);
    expect(Math.min(...parts.map((p) => p[1]))).toBeGreaterThanOrEqual(-1);
    expect(Math.max(...parts.map((p) => p[1] + p[4]))).toBeLessThanOrEqual(1);
  });

  it('2D: jede Platte ein flacher, heller Basaltstein bis zur Höhe der Lava; sonst nichts', () => {
    expect(platteBox(PLATTE_CELL, 3, 4)).toEqual([3, 4, -PLATTE_DICKE, 1, 1, PLATTE_DICKE, TRAIL.side, TRAIL.top]);
    expect(platteBox({ ...PLATTE_CELL, h: 1 }, 3, 4)).toBeNull(); // der Rundweg hat seine Blöcke
    expect(platteBox({ ...PLATTE_CELL, trail: undefined }, 3, 4)).toBeNull();
    expect(platteBox({ ...PLATTE_CELL, biome: 'sand' }, 3, 4)).toBeNull();
  });

  it('ohne Schalter kein Bild, auch mit dem Paket', () => {
    const w = createWorld(1, [LAVA_PACK, GLUTKUECHE_PACK]);
    expect(ofenklappeOf(w)).toBeUndefined();
    expect(ofenklappeBodies(state(w, true), w, AT)).toEqual([]);
  });

  it.each([1, 42])(
    'Seed %i: schlafend nur das Ofenhaus, wach dazu der weiße Wach-Stern davor; Blick zu den Platten',
    (seed) => {
      tryInside('glutkueche');
      const w = createWorld(seed, [LAVA_PACK, GLUTKUECHE_PACK]);
      const way = w.insides!.get('glutkueche')!;
      const asleep = ofenklappeBodies(state(w, false), w, AT);
      expect(asleep.map((b) => b.id)).toEqual(['lava:ofenklappe']);
      expect(asleep[0]!.dir).toBe(way.outward);
      const [g0, g1] = way.gate;
      expect([asleep[0]!.x, asleep[0]!.y]).toEqual([(g0![0] + g1![0]) / 2, (g0![1] + g1![1]) / 2]);
      // auf Stufe 3 schläft die Tür, auch wenn sie im Spielstand wach ist (Geheimorte sind Stufe 4)
      expect(ofenklappeWach(state(w, true, 3).packs, 3)).toBe(false);
      const awake = ofenklappeBodies(state(w, true), w, AT);
      expect(awake.map((b) => b.id)).toEqual(['lava:ofenklappe', 'lava:stern']);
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
