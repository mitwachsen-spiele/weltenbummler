// Pyramide von innen (#234 P6): der 3D-Teil des Pakets mit der eigenen Ansicht drinnen (`View3D.inside`) und das
// Aussehen der Pyramide (Farben, Licht, Bett und Sarkophag an der gebauten Gegend). Das Zeichnen selbst prüft der
// Browser-Test („Spiel: Ansicht drinnen über der Schulter …“), die Kamera mitwachsen-inside-ansicht.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryInside, tryLive } from '../../../../data/games/mitwachsen-live';
import { insideGrid } from '../../mitwachsen-inside-look';
import { createWorld, type World } from '../../mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import { pack } from './index';
import { PYRAMIDE_COLORS, PYRAMIDE_LOOK, bedParts, pyramideThings } from './mitwachsen-pyramide-look';
import { view3d } from './view-3d';

/** Rot: viel Rot, wenig Grün (Grenze wie in den anderen Farbtests) */
const red = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return n >> 16 > 180 && ((n >> 8) & 255) < 90;
};

describe('Pyramide: Ansicht drinnen (P6)', () => {
  let world: World;
  beforeAll(() => {
    tryLive('sand');
    tryInside('pyramide');
    world = createWorld(1, [SAND_PACK, PYRAMIDE_PACK]);
  });
  afterAll(() => {
    tryLive('sand', false);
    tryInside('pyramide', false);
  });

  it('der 3D-Teil bringt die Ansicht drinnen für die Gegend der Pyramide, sonst nichts', async () => {
    expect(await pack.view3d!()).toBe(view3d);
    expect(view3d.inside?.realm).toBe('pyramide');
    expect(view3d.decos).toEqual({});
    expect(view3d.ground(world.cell(0, 0), [], 0, 0)).toBeNull();
    // die Pfeile drinnen: rechts dreht, ohne Schritt
    const state = { player: { x: 0, y: 0, dir: 'n' as const } };
    expect(view3d.inside!.steer({ type: 'move', dir: 'e', fresh: true }, state as never)).toEqual({
      type: 'move',
      dir: 'e',
      turn: true,
      fresh: true,
    });
  });

  it('Farben warm, ohne Rot; das Dunkel ist nie Schwarz; Licht heller mit „Höhle dunkel: aus“', () => {
    expect(Object.values(PYRAMIDE_COLORS).some(red)).toBe(false);
    const dark = parseInt(PYRAMIDE_LOOK.dark.slice(1), 16);
    expect([dark >> 16, (dark >> 8) & 255, dark & 255].some((v) => v >= 0x20)).toBe(true);
    expect(PYRAMIDE_LOOK.light.bright).toBeGreaterThan(PYRAMIDE_LOOK.light.hemi);
    expect(PYRAMIDE_LOOK.wallReach).toBeGreaterThanOrEqual(1);
  });

  it('Bett und Sarkophag stehen auf ihren Feldern der gebauten Gegend', () => {
    const grid = insideGrid(world, world.insides!.get('pyramide')!);
    const things = pyramideThings(world, grid);
    const bed = grid.floors.filter(([x, y]) => world.cell(x, y).deco === 'bed');
    const sarg = grid.floors.filter(([x, y]) => world.cell(x, y).solid && world.cell(x, y).ground === 'stone');
    expect(bed).toHaveLength(1);
    expect(sarg).toHaveLength(12); // 4 × 3 Felder `Z` in der Grabkammer
    expect(things).toHaveLength(bedParts(0, 0, 1).length + sarg.length);
    for (const [x, y] of sarg) {
      const p = things.find((t) => Math.round(t[0]) === x && Math.round(t[1]) === y)!;
      expect(p[2] + p[5]).toBeGreaterThan(world.cell(x, y).h); // der Deckel liegt über dem Block
    }
    const [bx, by] = bed[0]!;
    expect(things.slice(0, 4).every((p) => p[0] >= bx && p[0] + p[3] <= bx + 1 && p[1] >= by)).toBe(true);
  });
});
