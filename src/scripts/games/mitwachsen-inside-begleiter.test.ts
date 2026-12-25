// Glitzi drinnen (#234 P10) aus Sicht seines Pakets: In einem Innenraum ist er nie das Fahrzeug (kein Sattel am
// Himmelbett, „keine Fahrten“ drinnen); er bleibt Begleiter, Licht und Wegweiser. Draußen am Bett wie immer.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { tryInside, tryLive } from '../../data/games/mitwachsen-live';
import { createWorld, type World } from './mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK } from './test-worlds';
import { atBed } from './worlds/wolken/mitwachsen-drache';

beforeEach(() => {
  tryLive('sand');
  tryInside('pyramide');
});
afterEach(() => {
  tryLive('sand', false);
  tryInside('pyramide', false);
});

let built: World | undefined;
const world = () => (built ??= createWorld(1, [SAND_PACK, PYRAMIDE_PACK]));

describe('Glitzi drinnen (#234 P10)', () => {
  it('am Himmelbett der Bettkammer kein Sattel (nie das Fahrzeug), am Zeltbett der Wüste wie immer', () => {
    const w = world();
    const [bx, by] = w.homes.pyramide.bed;
    expect(atBed({ player: { x: bx, y: by + 1, dir: 's' as const } }, w, 'pyramide', 3)).toBe(false);
    const [sx, sy] = w.homes.sand.bed;
    expect(atBed({ player: { x: sx, y: sy + 1, dir: 's' as const } }, w, 'sand', 3)).toBe(true);
  });
});
