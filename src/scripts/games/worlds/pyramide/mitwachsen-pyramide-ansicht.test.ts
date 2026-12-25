// Pyramide von innen (#234 P6): der 3D-Teil des Pakets mit der eigenen Ansicht drinnen (`View3D.inside`) und das
// Aussehen der Pyramide (Farben, Licht, Bett und Sarkophag an der gebauten Gegend). Das Zeichnen selbst prüft der
// Browser-Test („Spiel: Ansicht drinnen über der Schulter …“), die Kamera mitwachsen-inside-ansicht.test.ts. Seit P7:
// die neuen Muster, die Note je Ort (Halle, Flügel des Irrgartens, Grabkammer) und die kleinen Dinge an der Wand.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LOOK, figureParts } from '../../../../data/games/mitwachsen';
import { tryInside, tryLive } from '../../../../data/games/mitwachsen-live';
import {
  STEP,
  bandParts,
  floorParts,
  inRoom,
  insideGrid,
  onMosaic,
  wallParts,
  type LookGrid,
} from '../../mitwachsen-inside-look';
import { CLOCK } from '../../mitwachsen-inside-turn';
import { createWorld, type World } from '../../mitwachsen-world';
import { PYRAMIDE_PACK, SAND_PACK } from '../../test-worlds';
import { pack } from './index';
import {
  CLUTTER,
  CLUTTER_AT,
  CLUTTER_RULE,
  PYRAMIDE_COLORS,
  PYRAMIDE_LOOK,
  PYRAMIDE_NOTES,
  bedParts,
  clutterParts,
  clutterSpots,
  pyramideClutter,
  pyramideOrte,
  pyramideThings,
} from './mitwachsen-pyramide-look';
import { pyramideSigns } from './mitwachsen-pyramide-wegweiser';
import { view3d } from './view-3d';

/** Rot: viel Rot, wenig Grün (Grenze wie in den anderen Farbtests) */
const red = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  return n >> 16 > 180 && ((n >> 8) & 255) < 90;
};

/** Farbe unter dem Licht drinnen (Himmelslicht und Laternen, `light.sky`) in CIELAB (D65): L, a, b */
const litLab = (c: string, light: string) => {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [0, 1, 2].map((i) => lin(ch(c, i) * ch(light, i))) as [number, number, number];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047),
    Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b),
    Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)] as const;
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

describe('Pyramide: Muster und Note je Ort (P7)', () => {
  let world: World;
  let grid: LookGrid;
  beforeAll(() => {
    tryLive('sand');
    tryInside('pyramide');
    world = createWorld(1, [SAND_PACK, PYRAMIDE_PACK]);
    grid = insideGrid(world, world.insides!.get('pyramide')!);
  });
  afterAll(() => {
    tryLive('sand', false);
    tryInside('pyramide', false);
  });

  it('Wände aus Sandstein, Böden aus Platten, das Band als Fries mit Bildzeichen; einfache Wände ohne jedes Muster', () => {
    expect(PYRAMIDE_LOOK.skins).toEqual({
      wall: 'sandstein',
      floor: 'platte',
      floorMore: ['platte2', 'platte3'],
      band: 'band',
    });
    const note = PYRAMIDE_LOOK.notes!(world, grid);
    expect(wallParts(grid, PYRAMIDE_LOOK, true).every((p) => p[9]?.skin === 'sandstein')).toBe(true);
    const floors = floorParts(grid, PYRAMIDE_LOOK, true, note).map((p) => p[9]?.skin);
    expect(new Set(floors)).toEqual(new Set(['platte', 'platte2', 'platte3']));
    expect(bandParts(grid, PYRAMIDE_LOOK, true, note).every((p) => p[9]?.skin === 'band')).toBe(true);
    for (const parts of [
      wallParts(grid, PYRAMIDE_LOOK, false),
      floorParts(grid, PYRAMIDE_LOOK, false, note),
      bandParts(grid, PYRAMIDE_LOOK, false, note),
    ])
      expect(parts.every((p) => p[9] === undefined)).toBe(true);
  });

  it('jedes Boden-Feld hat seinen Ort; die Etagen und alle drei Flügel des Irrgartens kommen vor', () => {
    const orte = pyramideOrte(world, grid);
    expect(orte.size).toBe(grid.floors.length);
    const count = (o: string) => [...orte.values()].filter((v) => v === o).length;
    for (const o of Object.keys(PYRAMIDE_NOTES)) expect(count(o), o).toBeGreaterThan(20);
    // die drei Flügel und die Mitte zusammen sind der Irrgarten (412 begehbare Felder, Etagen-Karte P4), die Grabkammer
    // hat 306 begehbare Felder und die 12 des Sarkophags, der Rest ist die Halle
    expect(count('mitte') + count('blau') + count('gruen') + count('rosig')).toBe(412);
    expect(count('grabkammer')).toBe(306 + 12);
    expect(count('halle')).toBe(grid.floors.length - 412 - 318);
    const way = world.insides!.get('pyramide')!;
    expect(orte.get(way.landing[0]!.join(','))).toBe('halle');
    // der grüne Flügel liegt höher (Plan P4), der blaue auf dem Boden des Irrgartens
    const mean = (o: string) => {
      const hs = grid.floors.filter(([x, y]) => orte.get(`${x},${y}`) === o).map(([x, y]) => grid.cell(x, y).h);
      return hs.reduce((a, b) => a + b, 0) / hs.length;
    };
    expect(mean('gruen')).toBeGreaterThan(mean('blau') + 1);
    // der rosige Raum: dort liegt die Treppe zur Grabkammer (ihre Ankunft im Irrgarten)
    const toGrab = [...way.stairs.entries()].filter(([k]) => orte.get(k) === 'grabkammer').map(([, s]) => s.to);
    expect(toGrab.length).toBeGreaterThan(0);
    for (const [x, y] of toGrab) expect(orte.get(`${x},${y}`)).toBe('rosig');
  });

  it('Noten: das Band je Ort in eigener Farbe, die Platten mit ihren Tönen, Mosaik in Räumen; kein Rot, kein Gold', () => {
    const bands = Object.values(PYRAMIDE_NOTES).map((n) => n.band);
    expect(new Set(bands).size).toBe(bands.length);
    const gold = (c: string) => {
      const n = parseInt(c.slice(1), 16);
      return n >> 16 > 200 && ((n >> 8) & 255) > 150 && (n & 255) < 90;
    };
    const all = Object.values(PYRAMIDE_NOTES).flatMap((n) => [n.band, n.mosaic, ...n.floor]);
    expect(all.filter(red)).toEqual([]);
    expect(all.filter(gold)).toEqual([]);
    const note = PYRAMIDE_LOOK.notes!(world, grid);
    const orte = pyramideOrte(world, grid);
    const mosaic = new Map<string, number>();
    for (const p of floorParts(grid, PYRAMIDE_LOOK, true, note)) {
      const o = orte.get(`${p[0]},${p[1]}`)!;
      if (p[7] === PYRAMIDE_NOTES[o].mosaic) {
        // Mosaik nur mitten in Räumen, auf dem Rautengitter
        expect(inRoom(grid, p[0], p[1]) && onMosaic(p[0], p[1])).toBe(true);
        mosaic.set(o, (mosaic.get(o) ?? 0) + 1);
      } else expect(PYRAMIDE_NOTES[o].floor as readonly string[]).toContain(p[7]);
    }
    // Halle, Grabkammer und die beiden Flügel haben Räume mit Mosaik (der rosige Raum ist nur 3 Reihen tief, mit Säulen)
    for (const o of ['halle', 'grabkammer', 'blau', 'gruen']) expect(mosaic.get(o) ?? 0, o).toBeGreaterThan(3);
  });

  it('Noten unter dem Licht drinnen (Review P7): jedes Band deutlich anders, blau bleibt blau, grün bleibt grün', () => {
    const lab = Object.fromEntries(
      Object.entries(PYRAMIDE_NOTES).map(([o, n]) => [o, litLab(n.band, PYRAMIDE_LOOK.light.sky)]),
    );
    const names = Object.keys(lab);
    // je zwei Orte mindestens 15 auseinander (ΔE in CIELAB, nach dem warmen Licht; 2,3 ist gerade sichtbar)
    for (const [i, a] of names.entries())
      for (const b of names.slice(i + 1)) {
        const [p, q] = [lab[a]!, lab[b]!];
        expect(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), `${a} ${b}`).toBeGreaterThan(15);
      }
    // der blaue Flügel und die Grabkammer bleiben blau (b < 0), der grüne Flügel grün (a < 0), die Halle warm
    expect(lab.blau![2]).toBeLessThan(-4);
    expect(lab.grabkammer![2]).toBeLessThan(-15);
    expect(lab.gruen![1]).toBeLessThan(-10);
    expect(lab.halle![2]).toBeGreaterThan(30);
    // Grabkammer und grüner Flügel (im Review oliv und kaum zu unterscheiden): weit auseinander
    const [g, k] = [lab.gruen!, lab.grabkammer!];
    expect(Math.hypot(g[0] - k[0], g[1] - k[1], g[2] - k[2])).toBeGreaterThan(40);
  });

  it('kleine Dinge stehen neben der Figur, nie in ihr (Review P7): Abstand zur Mitte des Felds größer als die Figur', () => {
    // die Figur steht in der Mitte ihres Felds und dreht sich: halb so breit wie ihr breitester Teil, in jede Richtung
    const half = Math.max(...figureParts(LOOK).flatMap((p) => [-p[0], p[0] + p[3], -p[1], p[1] + p[4]]));
    expect(half).toBeGreaterThan(0.25);
    for (const kind of CLUTTER)
      for (const to of CLOCK)
        for (const p of clutterParts(10, 20, 1, to, kind)) {
          const [dx, dy] = STEP[to];
          // nächster und fernster Punkt des Teils in Richtung Wand, von der Mitte des Felds aus
          const near = dx ? (dx > 0 ? p[0] - 10.5 : 10.5 - (p[0] + p[3])) : dy > 0 ? p[1] - 20.5 : 20.5 - (p[1] + p[4]);
          const far = dx ? (dx > 0 ? p[0] + p[3] - 10.5 : 10.5 - p[0]) : dy > 0 ? p[1] + p[4] - 20.5 : 20.5 - p[1];
          expect(near, `${kind} ${to}`).toBeGreaterThanOrEqual(half + 0.02);
          // vor dem Fries (0,03 tief an der Wand)
          expect(far, `${kind} ${to}`).toBeLessThanOrEqual(0.47 + 1e-9);
        }
    expect(CLUTTER_AT.off - CLUTTER_AT.depth).toBeGreaterThanOrEqual(half + 0.02);
  });

  it('kleine Dinge: nur an geraden Wänden, nie an Ankunft, Tür, Treppen, Bett oder Rampe, mit Abstand, alle vier Arten', () => {
    const spots = clutterSpots(world, grid);
    const way = world.insides!.get('pyramide')!;
    const keep = [
      ...way.landing,
      ...way.inner,
      ...[...way.stairs.keys()].map((k) => k.split(',').map(Number)),
      ...[...way.stairs.values()].map((s) => s.to),
    ];
    expect(spots.length).toBeGreaterThan(15);
    expect(spots.length).toBeLessThan(grid.floors.length * CLUTTER_RULE.share);
    expect(new Set(spots.map((s) => s.kind))).toEqual(new Set(CLUTTER));
    for (const [i, s] of spots.entries()) {
      const walls = CLOCK.filter((d) => grid.cell(s.x + STEP[d][0], s.y + STEP[d][1]).wall);
      expect(walls).toEqual([s.to]);
      expect(world.cell(s.x, s.y).solid).toBe(false);
      expect(grid.cell(s.x, s.y).ramp ?? null).toBeNull();
      for (const [kx, ky] of keep)
        expect(Math.max(Math.abs(kx - s.x), Math.abs(ky - s.y))).toBeGreaterThan(CLUTTER_RULE.keep);
      for (const o of spots.slice(i + 1))
        expect(Math.max(Math.abs(o.x - s.x), Math.abs(o.y - s.y))).toBeGreaterThanOrEqual(CLUTTER_RULE.gap);
    }
    // fest: in derselben Welt dieselben
    expect(clutterSpots(world, grid)).toEqual(spots);
    // seit #255 X1b sucht `wallSpots` (neutral, mitwachsen-inside-look.ts) die Plätze: dieselben wie vorher in Seed 1
    const was =
      '-225,57w -237,24s -208,60s -222,31w -237,20s -207,48w -226,47n -221,13n -218,31n -217,56s -213,29w -236,14n ' +
      '-206,42e -237,33s -243,27e -222,47n -210,66s -241,33s -247,29e -252,22w -214,41n -224,42s -214,65e -224,69n ' +
      '-251,18e -252,31w';
    expect(spots.map((s) => `${s.x},${s.y}${s.to}`).join(' ')).toBe(was);
  });

  it('kleine Dinge stehen dicht an ihrer Wand im Feld, klein und niedrig, ohne Rot', () => {
    for (const kind of CLUTTER)
      for (const to of CLOCK) {
        const parts = clutterParts(10, 20, 1, to, kind);
        expect(parts.length).toBeGreaterThan(0);
        for (const p of parts) {
          expect(p[0]).toBeGreaterThanOrEqual(10);
          expect(p[0] + p[3]).toBeLessThanOrEqual(11);
          expect(p[1]).toBeGreaterThanOrEqual(20);
          expect(p[1] + p[4]).toBeLessThanOrEqual(21);
          expect(p[2] + p[5]).toBeLessThanOrEqual(1.4);
          expect(red(p[6])).toBe(false);
        }
        // näher an der Wand als an der Mitte des Felds gegenüber
        const cx = parts.reduce((a, p) => a + p[0] + p[3] / 2, 0) / parts.length - 10.5;
        const cy = parts.reduce((a, p) => a + p[1] + p[4] / 2, 0) / parts.length - 20.5;
        expect(cx * STEP[to][0] + cy * STEP[to][1]).toBeGreaterThan(0.15);
      }
    const things = PYRAMIDE_LOOK.things!(world, grid);
    expect(things).toEqual([
      ...pyramideThings(world, grid),
      ...pyramideClutter(world, grid),
      ...pyramideSigns(world, grid), // seit P8 die Wegweiser
    ]);
  });
});
