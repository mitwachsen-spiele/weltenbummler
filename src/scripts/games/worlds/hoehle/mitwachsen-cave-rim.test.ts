// Rand der Kristallgrotte (Issue 124): innerste Reihe der Felswände als Tiefstein mit Felsbuckeln, Höhen und Felder
// unverändert; Kontrast Wand gegen Boden mit den echten Farben (relative Luminanz wie WCAG, wie #119 am Krustensaum)
import { describe, expect, it } from 'vitest';
import { GROTTE, GROTTE_COLORS } from '../../../../data/games/worlds/hoehle/mitwachsen-grotte';
import type { Cell } from '../../mitwachsen-cell';
import { flatColors } from '../../mitwachsen-ground-2d';
import { mapColor } from '../../mitwachsen-map';
import { RIM_COLORS } from '../../mitwachsen-rim-look';
import { kesselPlace } from '../../mitwachsen-world';
import { DUG, GRUBE_PACK, HOEHLE_PACK, seedRange, seedsFor, worldOf } from '../../test-worlds';
import { knobBoxes, markCaveRim } from './mitwachsen-cave-rim';
import { isWall } from './mitwachsen-glow';
import { FLOOR, brightness, rgbOf, type Rgb } from './mitwachsen-mask';
import { view } from './view-2d';
import { view3d } from './view-3d';

const N8 = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy] as const)).filter(([dx, dy]) => dx || dy);
const W = GROTTE_COLORS.wall;
const AT = { now: 0, reduced: false, picked: {}, packs: {} };

const contrast = (a: Rgb, b: Rgb) => {
  const [x, y] = [brightness(a), brightness(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => a[i]! * (1 - t) + b[i]! * t) as unknown as Rgb;
const SHADOW = rgbOf(GROTTE_COLORS.shadow);
/** Jeder Boden der Grotte, wie er gezeichnet wird: 2D (Kern) mit beiden Flecken, 3D; je hell und im Randschatten */
const FLOORS: [string, Rgb][] = (
  [
    ['2D', FLOOR],
    ['Fleck kühl', rgbOf(GROTTE_COLORS.patches[0])],
    ['Fleck rosé', rgbOf(GROTTE_COLORS.patches[1])],
    ['3D', rgbOf(GROTTE_COLORS.floor)],
  ] as [string, Rgb][]
).flatMap(([name, c]): [string, Rgb][] => [
  [name, c],
  [`${name} im Randschatten`, blend(c, SHADOW, GROTTE.edge.floor)],
]);

const wall = (h: number, more: Partial<Cell> = {}): Cell => ({
  h,
  ground: 'grotto',
  deco: 'rock',
  region: 'border',
  solid: true,
  biome: 'hoehle',
  ...more,
});
const floor = (more: Partial<Cell> = {}): Cell => ({
  h: 1,
  ground: 'grotto',
  deco: null,
  region: 'hoehle',
  solid: false,
  biome: 'hoehle',
  ...more,
});

describe('Rand der Kristallgrotte: Tiefstein mit Felsbuckeln', () => {
  it.each(seedsFor(seedRange(1, 6)))(
    'Seed %i: jede Felswand mit offenem Nachbarn ist Tiefstein, sonst keine; fest wie zuvor',
    (seed) => {
      const w = worldOf(seed, [HOEHLE_PACK]);
      const bad: string[] = [];
      let rims = 0;
      for (const [x, y] of kesselPlace(seed, HOEHLE_PACK).cells) {
        const c = w.cell(x, y);
        const beside = N8.some(([dx, dy]) => {
          const n = w.cell(x + dx, y + dy);
          return n.region === 'hoehle' && !n.solid;
        });
        if (!!c.rim !== (isWall(c) && beside)) bad.push(`${x},${y}: rim ${!!c.rim}`);
        if (!c.rim) continue;
        rims++;
        if (!c.solid || c.h < 2) bad.push(`${x},${y}: nicht fest oder zu niedrig`);
      }
      expect(bad.slice(0, 5), `Seed ${seed}`).toEqual([]);
      expect(rims).toBeGreaterThan(300);
    },
  );

  /** Felder, an denen Tiefstein und Felswand mit offenem Nachbarn der Grotte nicht zusammenpassen */
  const misfits = (w: ReturnType<typeof worldOf>, seed: number) =>
    kesselPlace(seed, HOEHLE_PACK).cells.flatMap(([x, y]) => {
      const c = w.cell(x, y);
      const beside = N8.some(([dx, dy]) => {
        const n = w.cell(x + dx, y + dy);
        return n.region === 'hoehle' && !n.solid;
      });
      return !!c.rim === (isWall(c) && beside) ? [] : [`${x},${y}: rim ${!!c.rim}`];
    });

  it.each(seedsFor(seedRange(1, 6).concat([42]), [1, 42]))(
    'Seed %i: vor und nach dem Graben ist jede Felswand mit offenem Nachbarn Tiefstein, auch am Glitzergang; sonst keine',
    (seed) => {
      const before = worldOf(seed, [HOEHLE_PACK, GRUBE_PACK]);
      const after = worldOf(seed, [HOEHLE_PACK, GRUBE_PACK], DUG);
      let lane = 0; // Tiefstein auf dem Fels des Glitzergangs, solange er Fels ist
      let beside = 0; // Tiefstein neben dem gegrabenen Gang, der vorher keiner war
      for (const [x, y] of kesselPlace(seed, HOEHLE_PACK).cells) {
        if (before.cell(x, y).rim && before.cell(x, y).lane) lane++;
        if (after.cell(x, y).rim && !before.cell(x, y).rim) beside++;
      }
      expect(lane, `Seed ${seed}`).toBeGreaterThan(0);
      expect(beside, `Seed ${seed}: Klippen am gegrabenen Gang`).toBeGreaterThan(0);
      expect(misfits(before, seed).slice(0, 5), `Seed ${seed} vorher`).toEqual([]);
      expect(misfits(after, seed).slice(0, 5), `Seed ${seed} gegraben`).toEqual([]);
    },
  );

  it('markCaveRim ändert nur das Merkmal: Höhen, Boden und Wände ohne offenen Nachbarn bleiben', () => {
    const map = new Map<string, Cell>([
      ['0,0', floor()],
      ['1,0', wall(3)],
      ['2,0', wall(4)], // kein offener Nachbar
      ['1,1', wall(2, { region: 'hoehle' })], // unerreichbar, zu Fels geworden: schräg am Boden
      ['2,1', wall(5)], // dahinter: nur Wände und ein Ding daneben
      ['0,2', floor({ ground: 'water', h: 0 })],
      ['1,2', { ...wall(3), deco: 'stalagmite' }], // ein Ding, keine Wand
    ]);
    expect(markCaveRim(map.keys(), map)).toEqual(['1,0', '1,1']);
    expect(map.get('1,0')).toEqual({ ...wall(3), rim: true });
    expect(map.get('1,1')).toEqual({ ...wall(2, { region: 'hoehle' }), rim: true });
    expect(map.get('2,0')).toEqual(wall(4));
    expect(map.get('2,1')).toEqual(wall(5));
    expect(map.get('1,2')!.rim).toBeUndefined();
    expect(map.get('0,0')).toEqual(floor());
    expect(markCaveRim(map.keys(), map)).toEqual([]); // ein zweites Mal ändert nichts
  });

  it('Bild: Tiefstein in 2D und 3D ohne Randschatten, Felsbuckel nach oben, eigene Kartenfarbe', () => {
    const rim = wall(3, { rim: true, dim: GROTTE.edge.wall });
    const plain = wall(3, { dim: GROTTE.edge.wall });
    expect(view3d.ground(rim, [], 0, 0)).toEqual({ tiles: ['stone', 'stone', 'stone'], top: W.top, side: W.side });
    expect(view3d.ground(plain, [], 0, 0)!.top).toBe(GROTTE_COLORS.bands[0]); // dahinter die Schichten wie bisher
    expect(view.ground(rim, 4, 5, false)).toEqual([4, 5, 0, 1, 1, 3, W.side, W.top]);
    expect(view.ground(plain, 4, 5, false)![6]).not.toBe(W.side);
    expect(mapColor(rim)).toBe(W.top);
    expect(RIM_COLORS.map.cave).toBe(W.top);
    expect(mapColor(plain)).not.toBe(W.top);
    expect(knobBoxes(plain, 4, 5)).toBeNull();
    expect(knobBoxes({ ...rim, biome: 'eis' }, 4, 5)).toBeNull();
    for (let x = 0; x < 8; x++) {
      const boxes = knobBoxes(rim, x, 5)!;
      expect([4, 6]).toContain(boxes.length); // zwei oder drei Buckel, je Fuß und Kuppe
      expect(knobBoxes(rim, x, 5)).toEqual(boxes);
      for (const [bx, by, bz, bw, bd, bh] of boxes) {
        expect(bx).toBeGreaterThanOrEqual(x);
        expect(bx + bw).toBeLessThanOrEqual(x + 1);
        expect(by).toBeGreaterThanOrEqual(5);
        expect(by + bd).toBeLessThanOrEqual(6);
        expect(bz).toBeGreaterThanOrEqual(3); // obenauf, nichts hängt herab
        expect(bh).toBeGreaterThan(0);
        expect(bh).toBeLessThan(0.35); // flach: Buckel, keine Stalagmiten
      }
      // Füße liegen nebeneinander, nie ineinander (sonst flimmert es in 3D)
      const feet = boxes.filter((_, i) => i % 2 === 0);
      for (const [i, a] of feet.entries())
        for (const b of feet.slice(i + 1))
          expect(a[0] + a[3] <= b[0] || b[0] + b[3] <= a[0] || a[1] + a[4] <= b[1] || b[1] + b[4] <= a[1]).toBe(true);
      expect(boxes.every((b) => b[8] === undefined)).toBe(true); // nichts leuchtet
      expect(boxes.some((b) => b[7] === W.knob)).toBe(true);
    }
    const w = worldOf(1, [HOEHLE_PACK]);
    expect(view.decos.rock!(w, rim, 1, 1, AT)).toEqual(knobBoxes(rim, 1, 1));
    expect(view.decos.rock!(w, plain, 1, 1, AT)).toBeNull(); // dahinter zeichnet die Ansicht wie bisher nichts
  });

  it('Kontrast: Tiefstein gegen jeden Boden mindestens 3,5 : 1 (vorher war die Wand in 2D genau die Farbe des Bodens)', () => {
    const top = rgbOf(W.top);
    const lines: string[] = [];
    for (const [name, c] of FLOORS) {
      const k = contrast(top, c);
      lines.push(`${name}: ${k.toFixed(2)}`);
      expect(k, name).toBeGreaterThanOrEqual(3.5);
    }
    // vorher: Oberseite der Wand in 2D wie der Boden, in 3D die hellste Schicht gegen den Boden
    const was2d = contrast(rgbOf(flatColors(wall(3))![1]), FLOOR);
    const was3d = contrast(rgbOf(GROTTE_COLORS.bands[0]), rgbOf(GROTTE_COLORS.floor));
    expect(was2d).toBe(1);
    expect(was3d).toBeLessThan(1.3);
    // Kuppe der Buckel: sichtbar heller als der Tiefstein, aber nie so hell wie ein Boden
    expect(contrast(rgbOf(W.knob), top)).toBeGreaterThan(1.3);
    for (const [name, c] of FLOORS) expect(contrast(rgbOf(W.knob), c), name).toBeGreaterThanOrEqual(2.5);
    // keine Farbe des Tiefsteins ist eine Farbe des Bodens
    const grounds = [FLOOR, ...FLOORS.map(([, c]) => c)].map((c) => c.map(Math.round).join());
    for (const c of Object.values(W)) expect(grounds).not.toContain(rgbOf(c).join());
    expect(lines).toHaveLength(8);
  });
});
