import { describe, expect, it } from 'vitest';
import { cornerShade } from '../../lib/games/shade';
import type { Cell } from './mitwachsen-cell';
import {
  THING_MIN,
  TINY,
  ThingTops,
  chunkHalos,
  fineBox,
  fineBoxes,
  fineSinks,
  groundCorners,
  groundHeight,
  heightGrid,
  sinkOf,
} from './mitwachsen-fine-chunk-3d';
import { Geo } from './mitwachsen-geo';
import type { Box } from './mitwachsen-view';

const trunk: Box = [0.4, 0.4, 1, 0.2, 0.2, 1.2, '#7a5432', '#7a5432', undefined, { skin: 'rinde' }];
const crown: Box = [0, 0, 2, 1, 1, 0.8, '#4f9a3c', '#4f9a3c', 'see', { skin: 'blatt' }];
const rivet: Box = [0.5, 0.5, 1, 0.03, 0.03, 0.03, '#999999', '#999999'];
const lamp: Box = [0.4, 0.4, 2, 0.2, 0.2, 0.2, '#ffe08a', '#ffe08a', undefined, { halo: true }];

describe('Feine Dinge beim Bau eines Stücks', () => {
  it('sortiert Laub in die durchsichtige, winzige Teile in die schattenlose, alles andere in die feste Geometrie', () => {
    const s = fineSinks();
    expect(sinkOf(s, crown)).toBe(s.see);
    expect(sinkOf(s, rivet)).toBe(s.tiny);
    expect(sinkOf(s, trunk)).toBe(s.solid);
    expect(Math.min(rivet[3], rivet[4], rivet[5])).toBeLessThan(TINY);
    // Gelände aus Säulen (Sandberge der Wüste, #217 Aufgabe 2b): ohne Schattenwurf, vor der Figur durchsichtig wie Laub
    const dune: Box = [0, 0, 1, 1, 1, 4, '#7e5232', '#895634', undefined, { plain: true }];
    expect(sinkOf(s, dune)).toBe(s.tiny);
    expect(sinkOf(s, [...dune.slice(0, 8), 'see', { plain: true }] as unknown as Box)).toBe(s.see);
    // Laub ohne Schattenwurf (Krone der Dattelpalme, #217 Aufgabe 3): durchsichtig wie Laub, aber eigene Geometrie
    expect(sinkOf(s, [...crown.slice(0, 9), { noShadow: true }] as unknown as Box)).toBe(s.seeFlat);
  });

  it('baut jedes Ding fein (auch ohne eigene Feinheit), Kristalle in die leuchtende Geometrie', () => {
    const s = fineSinks();
    const bright = new Geo();
    fineBoxes(s, [trunk, crown, rivet]);
    fineBoxes(s, [lamp, crown], bright);
    for (const g of [s.solid, s.see, s.tiny, bright]) {
      const built = g.build();
      expect(built.getAttribute('aFine')).toBeDefined();
      expect(built.getAttribute('aSkin')).toBeDefined();
    }
    expect(s.see.build().getAttribute('position').count).toBe(2 * 20); // zweimal Laub, je 5 Flächen
    expect(bright.halos).toHaveLength(1);
    // Kennungen der Leuchten: Stück und Stelle
    expect(chunkHalos('2,-1', [s.solid, bright]).map((h) => h.id)).toEqual(['2,-1:0']);
  });

  it('legt die Lage eines Dings wie die 3D-Ansicht: Box (x, y nach vorn, z Höhe) → Geo (x, Höhe, y)', () => {
    const g = new Geo();
    fineBox(g, trunk);
    const pos = g.build().getAttribute('position');
    const ys = Array.from({ length: pos.count }, (_, i) => pos.getY(i));
    const zs = Array.from({ length: pos.count }, (_, i) => pos.getZ(i));
    expect(Math.min(...ys)).toBeCloseTo(1);
    expect(Math.max(...ys)).toBeCloseTo(2.2);
    expect(Math.min(...zs)).toBeCloseTo(0.4);
    expect(Math.max(...zs)).toBeCloseTo(0.6);
  });
});

describe('Weicher Schatten am Boden in 3D', () => {
  // Zahlen sind Höhen, W Wasser
  const map = ['1131', '1W11', '1121'];
  const cell = (x: number, y: number): Pick<Cell, 'ground' | 'h'> => {
    const ch = map[y]?.[x] ?? '1';
    return ch === 'W' ? { ground: 'water', h: 0 } : { ground: 'grass', h: Number(ch) };
  };

  it('kennt Böden ohne Oberseite (Wasser, Lava, Himmel)', () => {
    expect(groundHeight({ ground: 'grass', h: 2 })).toBe(2);
    for (const ground of ['water', 'lava', 'sky'] as const) expect(groundHeight({ ground, h: 1 })).toBeNull();
  });

  it('liest die Höhen eines Stücks einmal und antwortet wie die Welt, auch außerhalb des Rands', () => {
    const at = heightGrid(cell, 0, 0, 2);
    for (let y = -2; y < 5; y++) for (let x = -2; x < 6; x++) expect(at(x, y)).toBe(groundHeight(cell(x, y)));
  });

  it('dunkelt die Ecken neben höheren Blöcken ab, in der Reihenfolge der Oberseite in `terrain`', () => {
    const at = (x: number, y: number) => groundHeight(cell(x, y));
    const c = cornerShade(at, 2, 1); // rechts daneben 1, hinten 3 (höher), vorn 2 (höher)
    expect(groundCorners(at, 2, 1)).toEqual([c.x0y1, c.x1y1, c.x1y0, c.x0y0]);
    expect(c.x0y0).toBeLessThan(1);
    expect(c.x0y1).toBeLessThan(1);
  });
});

// Oberseiten der Dinge für die gemalten Schatten der Dinge in der Luft (#210 J2)
describe('Oberseiten der Dinge eines Stücks', () => {
  const block: Box = [4, 4, 1, 1, 1, 1, '#888888', '#888888'];
  const bush: Box = [6.04, 4.1, 1, 0.92, 0.8, 0.55, '#4f9a3c', '#4f9a3c', 'see'];
  const post: Box = [8.42, 4.42, 1, 0.16, 0.16, 2.4, '#7a5432', '#7a5432'];
  const blades: Box = [9, 4, 1, 1, 1, 0.3, '#4f9a3c', '#4f9a3c', 'sway'];
  const wide: Box = [10.5, 4, 2, 2, 1, 0.5, '#7a5432', '#7a5432']; // über zwei Felder

  it('je Stelle die höchste Oberkante dessen, was dort steht; Laub zählt, Pfosten, Gräser und Leeres nicht', () => {
    const tops = new ThingTops();
    for (const b of [block, bush, post, blades, wide]) tops.add(b);
    expect(tops.at(4.5, 4.5)).toBe(2);
    expect(tops.at(6.5, 4.5)).toBeCloseTo(1.55);
    expect(tops.at(6.02, 4.5)).toBeNull(); // neben dem Busch im selben Feld
    expect(tops.at(8.5, 4.5)).toBeNull(); // schmaler als `THING_MIN`
    expect(post[3]).toBeLessThan(THING_MIN);
    expect(tops.at(9.5, 4.5)).toBeNull();
    expect(tops.at(11.5, 4.5)).toBe(2.5);
    expect(tops.at(12.2, 4.5)).toBe(2.5); // im zweiten Feld
    expect(tops.at(4.5, 4.5, 1.5)).toBeNull(); // höher als erlaubt
    expect(tops.at(20.5, 4.5)).toBeNull();
  });

  it('kommt beim Bau mit: jedes Ding über `fineBoxes` steht in den Oberseiten seines Stücks', () => {
    const s = fineSinks();
    fineBoxes(s, [block, rivet]);
    expect(s.tops.at(4.5, 4.5)).toBe(2);
    expect(s.solid.empty).toBe(false);
  });
});
