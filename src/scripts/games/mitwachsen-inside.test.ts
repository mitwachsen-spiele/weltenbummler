// Innenräume (mitwachsen-inside.ts, #234 P3): Etagen als Text-Pläne in der freien Stelle einer Welt, neutral ohne
// bestimmten Ort. Kleine Stelle mit einer Abbildung wie die einer gedrehten Welt.
import { describe, expect, it } from 'vitest';
import type { Cell } from './mitwachsen-cell';
import {
  BED,
  buildInside,
  fitProblems,
  floorSize,
  floorSpots,
  reachInFloor,
  type InsideFloor,
} from './mitwachsen-inside';
import type { InsideSlot } from './mitwachsen-pack-types';

/** Eine kleine freie Stelle 10 × 8, gedreht wie eine Welt hinter einem Tor im Westen (quer → −y, nach Norden → −x) */
const SLOT: InsideSlot = { at: (u, v) => [100 - v, 50 - u], area: { x0: -5, y0: 3, x1: 4, y1: 10 }, door: [97, 50] };
const ROOM: InsideFloor = { id: 'raum', at: [1, 1], rows: ['#####', '#.B.#', '#...#', '#.T.#', '#####'] };
const FILL: Cell = { h: 3, ground: 'stone', deco: null, region: 'border', solid: true };
const FLOOR: Cell = { h: 1, ground: 'stone', deco: null, region: 'pyramide', solid: false };
const look = {
  fill: FILL,
  cellOf: (ch: string): Cell => (ch === '#' ? FILL : ch === BED ? { ...FLOOR, deco: 'bed', solid: true } : FLOOR),
  walk: (ch: string) => ch !== '#',
  gap: 2,
};

describe('Etagen als Text-Pläne', () => {
  it('Größe; ungleich lange Zeilen sind ein Fehler', () => {
    expect(floorSize(ROOM)).toEqual({ w: 5, h: 5 });
    expect(() => floorSize({ id: 'x', at: [0, 0], rows: ['##', '#'] })).toThrow(/ungleich/);
  });

  it('Felder in Lagen der freien Stelle: die unterste Zeile liegt am Rand nach Süden, links ist quer klein', () => {
    const spots = floorSpots(ROOM, SLOT.area);
    expect(spots).toHaveLength(25);
    expect(spots[0]).toEqual({ u: -4, v: 4, ch: '#' }); // linke untere Ecke: x0 + 1, y0 + 1
    expect(spots.find((s) => s.ch === 'T')).toEqual({ u: -2, v: 5, ch: 'T' });
    expect(spots.find((s) => s.ch === BED)).toEqual({ u: -2, v: 7, ch: BED });
    const gappy: InsideFloor = { id: 'l', at: [0, 0], rows: ['# ', '##'] };
    expect(floorSpots(gappy, SLOT.area)).toHaveLength(3); // `VOID` ist kein Feld
  });

  it('Lage: ganz in der Stelle und mit Abstand zueinander, sonst benannt', () => {
    expect(fitProblems(SLOT.area, [ROOM], 2)).toEqual([]);
    expect(fitProblems(SLOT.area, [{ ...ROOM, at: [6, 0] }], 2)).toEqual(['raum ragt hinaus']);
    const other = { ...ROOM, id: 'zwei', rows: ['##', '##'] };
    expect(fitProblems(SLOT.area, [ROOM, { ...other, at: [8, 0] }], 2)).toEqual([]); // 2 Felder dazwischen
    expect(fitProblems(SLOT.area, [ROOM, { ...other, at: [7, 0] }], 2)).toEqual(['raum und zwei zu nah']);
    expect(fitProblems(SLOT.area, [ROOM, { ...other, at: [2, 2] }], 2)).toEqual(['raum und zwei zu nah']); // überlappt
  });

  it('zu Fuß erreichbar: über die vier Nachbarn, nie durch Wände', () => {
    const seen = reachInFloor(ROOM, [2, 1], look.walk);
    expect(seen.size).toBe(9);
    expect(reachInFloor(ROOM, [0, 0], look.walk).size).toBe(0); // in der Wand
  });
});

describe('Innenraum bauen', () => {
  it('füllt die ganze Stelle, legt die Etagen hinein, ein Bett, Wohnplätze ohne Bett; außerhalb kein Feld', () => {
    const map = new Map<string, Cell>([['0,0', FLOOR]]);
    const built = buildInside(SLOT, [ROOM], map, look);
    expect(built.realm.size).toBe(10 * 8);
    expect(map.size).toBe(10 * 8 + 1);
    expect(map.get('0,0')).toBe(FLOOR);
    expect(built.bed).toEqual(SLOT.at(-2, 7));
    expect(map.get(`${built.bed[0]},${built.bed[1]}`)?.deco).toBe('bed');
    expect(built.spots).toHaveLength(8);
    expect(built.spawns.size).toBe(0);
    const corner = SLOT.at(SLOT.area.x0, SLOT.area.y0);
    expect(map.get(`${corner[0]},${corner[1]}`)).toBe(FILL);
  });

  it('wirft, wenn die Etagen nicht passen oder nicht genau ein Bett haben', () => {
    expect(() => buildInside(SLOT, [{ ...ROOM, at: [8, 0] }], new Map(), look)).toThrow(/passt nicht/);
    const noBed = { ...ROOM, rows: ROOM.rows.map((r) => r.replace(BED, '.')) };
    expect(() => buildInside(SLOT, [noBed], new Map(), look)).toThrow(/0 Betten/);
  });
});
