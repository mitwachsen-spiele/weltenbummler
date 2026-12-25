// Die Tür zum Garten oben in der Grotte (#255 X1b): Wurzeltreppe und Moosranke im Bild, schlafend und wach, der weiße
// Wach-Stern; ohne Schalter nichts. Lage und Felder prüft mitwachsen-garten-live.test.ts.
import { afterEach, describe, expect, it } from 'vitest';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { STERN_COLORS } from '../../mitwachsen-inside-stern';
import type { RideAt } from '../../mitwachsen-ride-view';
import { initialState, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { HOEHLE_PACK } from '../../test-worlds';
import { placeTuer } from './mitwachsen-garten-tuer';
import { TUER_COLORS, rankeParts, treppeParts, tuerBodies } from './mitwachsen-garten-tuer-look';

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

  it('die Treppe steigt nach Norden (zur Kristallwand hinauf): hinten höher als vorn', () => {
    const parts = treppeParts(true);
    const front = parts.filter((p) => p[0] < -0.5).map((p) => p[2] + p[5]);
    const back = parts.filter((p) => p[0] > 0.5).map((p) => p[2] + p[5]);
    expect(Math.max(...back)).toBeGreaterThan(Math.max(...front));
  });
});
