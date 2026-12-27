// Pünktchen wartet mit dem Kochlöffel an der wachen Ofenklappe der Glutküche (#255 X4e, Hub-Seite „Hinein“: „Pünktchen
// bringt Jonas bis an die Ofenklappe und wartet draußen“), bis Jonas einmal drin war; solange sitzt er nicht am Bett.
// Nur mit `tryInside('glutkueche')`.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryInside } from '../../../../data/games/mitwachsen-live';
import { markEntered } from '../../mitwachsen-stage-door';
import { initialState, type State } from '../../mitwachsen-state';
import { createWorld, type World } from '../../mitwachsen-world';
import { GLUTKUECHE_PACK, LAVA_PACK } from '../../test-worlds';
import { ofenklappeBodies, PUNKT_KLAPPE_PARTS } from './mitwachsen-glutkueche-tuer-look';
import { punktAnDerKlappe } from './mitwachsen-glutkueche-tuer';
import { dayBodies, KEEPER_PARTS } from './mitwachsen-puenktchen-look';

beforeEach(() => tryInside('glutkueche'));
afterEach(() => tryInside('glutkueche', false));

let cached: World | undefined;
const world = () => (cached ??= createWorld(1, [LAVA_PACK, GLUTKUECHE_PACK]));

describe('Glutküche: Pünktchen wartet mit dem Kochlöffel an der Klappe (#255 X4e)', () => {
  const AT = { now: 0, frac: 0, reduced: false, lit: true };
  /** Lava offen, Pünktchen zu Hause am warmen Stein; `wach`: die Klappe ist wach */
  function state(w: World, wach: boolean, entered = false): State {
    const innen = wach ? { wach: ['glutkueche'] } : {};
    const packs = { innen, lava: { punkt: { stage: 'offen' } } };
    const s = { ...initialState(w, { openGates: ['eis', 'wolken', 'lava'], packs }, 1, 4), sleeping: false };
    return entered ? { ...s, packs: markEntered(s.packs, 'glutkueche') } : s;
  }
  const at = (s: State, w: World) => ofenklappeBodies(s, w, AT).find((b) => b.id === 'lava:punkt:klappe');

  it('an der wachen Klappe, bis Jonas einmal drin war; dann wieder nur am Bett, nie an beiden Stellen', () => {
    const w = world();
    const way = w.insides!.get('glutkueche')!;
    const waits = state(w, true);
    expect(punktAnDerKlappe(waits.packs, 4)).toBe(true);
    const p = at(waits, w)!;
    expect(p.parts).toBe(PUNKT_KLAPPE_PARTS);
    // auf den Platten vor der Klappe: nah an einem der zwei Felder davor
    const near = way.porch.some(([x, y]) => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) <= 0.7);
    expect(near).toBe(true);
    expect(dayBodies(waits, w, AT)).toEqual([]);

    const inside = state(w, true, true);
    expect(punktAnDerKlappe(inside.packs, 4)).toBe(false);
    expect(at(inside, w)).toBeUndefined();
    expect(dayBodies(inside, w, AT).map((b) => b.id)).toContain('lava:punkt:tag');

    const asleep = state(w, false);
    expect(at(asleep, w)).toBeUndefined();
    expect(dayBodies(asleep, w, AT).map((b) => b.id)).toContain('lava:punkt:tag');
    // nachts liegt er am Bett (Bild der Nacht), nicht an der Klappe
    expect(at({ ...waits, sleeping: true }, w)).toBeUndefined();
  });

  it('der Kochlöffel ist aus Holz, klein und flach; kein Gold', () => {
    const spoon = PUNKT_KLAPPE_PARTS.slice(KEEPER_PARTS.length);
    expect(spoon.length).toBeGreaterThan(0);
    for (const s of spoon) {
      expect(s[5]).toBeLessThan(0.1);
      expect(['#a87444', '#c89060']).toContain(s[6]);
    }
  });

  it('ohne Schalter wartet er nie an der Klappe', () => {
    const w = world();
    const s = state(w, true);
    tryInside('glutkueche', false);
    expect(punktAnDerKlappe(s.packs, 4)).toBe(false);
  });
});
