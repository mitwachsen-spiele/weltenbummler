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
  levelAt,
  levelProblems,
  narrowSpots,
  planAt,
  pockets,
  reachInFloor,
  stairLanding,
  stairProblems,
  stepsFrom,
  wallLevel,
  wayBack,
  type InsideFloor,
  type InsideStair,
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

/** Ein Raum mit Tür und einer Sackgasse nach rechts, 2 breit und 3 lang, am Ende ein Fund `K` */
const STUB: InsideFloor = {
  id: 'stub',
  at: [0, 0],
  rows: ['#########', '#....####', '#.......#', '#......K#', '#T..#####', '#########'],
};
const walk = (ch: string) => ch !== '#' && ch !== ' ';
const goal = (ch: string) => ch === 'T' || ch === 'S';
const has = (floor: InsideFloor, cells: readonly string[], ch: string) =>
  cells.some((k) => planAt(floor, ...(k.split(',').map(Number) as [number, number])) === ch);

describe('Prüfungen der Pläne (P4)', () => {
  it('Zeichen und Höhe an [Spalte, Reihe von unten]; ohne Ziffer 0; eine Wand so hoch wie ihr höchster Nachbar', () => {
    const f: InsideFloor = { id: 'h', at: [0, 0], rows: ['####', '#..#', '####'], levels: ['####', '#12#', '####'] };
    expect(planAt(f, 0, 0)).toBe('#');
    expect(planAt(f, 1, 1)).toBe('.');
    expect(planAt(f, 9, 9)).toBe(' ');
    expect([levelAt(f, 1, 1), levelAt(f, 2, 1), levelAt(f, 0, 0), levelAt(ROOM, 2, 2)]).toEqual([1, 2, 0, 0]);
    expect(wallLevel(f, 3, 2, walk)).toBe(2); // schräg neben der 2
    expect(wallLevel(f, 0, 2, walk)).toBe(1);
    expect(wallLevel({ ...f, levels: undefined }, 0, 0, walk)).toBe(0);
  });

  it('Gangbreite: Felder ohne Quadrat 2 × 2 aus begehbaren Feldern sind zu schmal', () => {
    expect(narrowSpots(STUB, walk)).toEqual([]);
    const thin: InsideFloor = { id: 'd', at: [0, 0], rows: ['#####', '#...#', '#...#', '###.#', '#####'] };
    expect(narrowSpots(thin, walk)).toEqual([[3, 1]]);
    // ein festes Bett in einem Gang von 2 Feldern lässt daneben nur 1 Feld frei: Die Prüfung der Pläne sieht das,
    // wenn ihr `walk` das Bett nicht betreten lässt (in der gebauten Welt ist es fest)
    const bed: InsideFloor = { id: 'b', at: [0, 0], rows: ['######', '#....#', '#.B..#', '######'] };
    expect(narrowSpots(bed, walk)).toEqual([]);
    expect(narrowSpots(bed, (ch) => ch !== '#' && ch !== BED)).not.toEqual([]);
  });

  it('Schritte: Breitensuche von den Zielen, nicht erreichbare Felder fehlen', () => {
    const d = stepsFrom(STUB, (ch) => ch === 'T', walk);
    expect(d.get('1,1')).toBe(0);
    expect(d.get('7,2')).toBe(7); // der Fund: 6 nach rechts, 1 hinauf
    expect(Math.max(...d.values())).toBe(8); // das Feld über dem Fund
    expect(d.size).toBe(STUB.rows.join('').replace(/#/g, '').length);
    expect(stepsFrom(STUB, (ch) => ch === 'Q', walk).size).toBe(0);
  });

  it('Sackgassen: Teile hinter einem Gang von 2 Feldern ohne Ziel, jede mit ihrer Tiefe, auch die inneren', () => {
    const p = pockets(STUB, walk, goal);
    expect(p.map((x) => x.depth).sort()).toEqual([1, 2, 3]);
    expect(p.find((x) => x.depth === 3)?.cells).toHaveLength(6);
    for (const x of p) expect(has(STUB, x.cells, 'K')).toBe(true); // der Fund liegt am Ende
    // liegt der Fund vorn, endet die innerste Sackgasse mit nichts
    const front = { ...STUB, rows: STUB.rows.map((r) => r.replace('K', '.').replace('#.......#', '#....K..#')) };
    expect(pockets(front, walk, goal).filter((x) => !has(front, x.cells, 'K'))).toHaveLength(2);
    // eine Treppe am Ende ist ein Ziel: keine Sackgasse
    expect(pockets({ ...STUB, rows: STUB.rows.map((r) => r.replace('K', 'S')) }, walk, goal)).toEqual([]);
    // ohne Ziele ist auch der Raum hinter dem Gang eine Sackgasse
    expect(pockets(STUB, walk, () => false)).toHaveLength(6);
    // ein Ring hat keine Brücke
    const ring: InsideFloor = { id: 'r', at: [0, 0], rows: ['######', '#....#', '#.##.#', '#....#', '######'] };
    expect(narrowSpots(ring, walk)).not.toEqual([]); // 1 breit, aber keine Sackgasse
    expect(pockets(ROOM, walk, goal)).toEqual([]);
  });

  it('Höhen: gleich groß, höchstens `max`, zwischen begehbaren Nachbarn höchstens eine Stufe', () => {
    const f: InsideFloor = {
      id: 'h',
      at: [0, 0],
      rows: ['#####', '#...#', '#####'],
      levels: ['#####', '#012#', '#####'],
    };
    expect(levelProblems(f, walk, 2)).toEqual([]);
    expect(levelProblems(f, walk, 1)).toEqual(['h 3,1: Höhe 2 über 1']);
    expect(levelProblems({ ...f, levels: ['#####', '#002#', '#####'] }, walk, 2)).toEqual(['h 2,1: Kante zu 3,1']);
    expect(levelProblems({ ...f, levels: ['#####', '#####'] }, walk, 2)).toEqual([
      'h: Höhen nicht so groß wie der Plan',
    ]);
    expect(levelProblems({ ...f, levels: ['#####', '#0#2#', '#####'] }, walk, 2)).toEqual(['h 2,1: Kante zu 3,1']); // ohne Ziffer 0
    expect(levelProblems(ROOM, walk, 0)).toEqual([]);
  });
});

describe('Treppen-Paare (P4)', () => {
  const unten: InsideFloor = {
    id: 'unten',
    at: [0, 0],
    rows: ['######', '##SS##', '#....#', '#....#', '##TT##', '######'],
  };
  const oben: InsideFloor = { id: 'oben', at: [0, 0], rows: ['######', '#....#', '#....#', '##SS##', '######'] };
  const stairs: InsideStair[] = [{ ch: 'S', floors: ['unten', 'oben'] }];
  const door = { floor: 'unten', ch: 'T' };

  it('Absatz: die begehbaren Felder neben der Treppe, die selbst keine Treppe sind', () => {
    expect(stairLanding(unten, 'S', walk)).toEqual([
      [2, 3],
      [3, 3],
    ]);
    expect(stairLanding(oben, 'S', walk)).toEqual([
      [2, 2],
      [3, 2],
    ]);
    expect(stairLanding(oben, 'Q', walk)).toEqual([]);
  });

  it('ein stimmiges Paar hat keine Probleme; der Weg zurück ist Tür oder Treppe', () => {
    expect(stairProblems([unten, oben], stairs, door, walk)).toEqual([]);
    expect(wayBack('unten', stairs, door)).toBe('T');
    expect(wayBack('oben', stairs, door)).toBe('S');
    expect(wayBack('keine', stairs, door)).toBeUndefined();
  });

  it('benennt, was nicht stimmt', () => {
    const narrow = { ...oben, rows: oben.rows.map((r) => r.replace('SS', 'S.')) };
    expect(stairProblems([unten, narrow], stairs, door, walk)).toEqual([
      'Treppe S in oben zu schmal',
      'Treppe S: ungleich breit',
    ]);
    expect(stairProblems([unten, oben], [{ ch: 'S', floors: ['oben', 'unten'] }], door, walk)).toEqual([
      'oben nicht über Treppen erreichbar',
    ]);
    const third: InsideFloor = { ...oben, id: 'dritte' };
    expect(stairProblems([unten, oben, third], stairs, door, walk)).toEqual([
      'Treppe S auch in dritte',
      'dritte nicht über Treppen erreichbar',
    ]);
    expect(stairProblems([unten, oben], [...stairs, { ch: 'S', floors: ['oben', 'unten'] }], door, walk)).toContain(
      'Zeichen doppelt',
    );
    expect(stairProblems([unten, oben], [{ ch: 'T', floors: ['unten', 'oben'] }], door, walk)).toContain(
      'Zeichen doppelt',
    );
    const doorUp = { ...oben, rows: oben.rows.map((r) => r.replace('#....#', '#.TT.#')) };
    expect(stairProblems([unten, doorUp], stairs, door, walk)).toEqual(['Tür in oben']);
    expect(stairProblems([unten], stairs, door, walk)).toEqual(['Treppe S: Etage fehlt']);
    const noLanding: InsideFloor = { id: 'oben', at: [0, 0], rows: ['####', '#SS#', '####'] };
    expect(stairProblems([unten, noLanding], stairs, door, walk)).toEqual(['Treppe S in oben ohne Absatz']);
    // ein Kreis aus Treppen: die erste Etage eines Paars muss näher an der Tür liegen
    const back: InsideStair[] = [
      { ch: 'S', floors: ['unten', 'oben'] },
      { ch: 'R', floors: ['oben', 'unten'] },
    ];
    const withR = (f: InsideFloor) => ({ ...f, rows: f.rows.map((r) => r.replace('#....#', '#.RR.#')) });
    expect(stairProblems([withR(unten), withR(oben)], back, door, walk)).toEqual(['Treppe R: falsch herum']);
  });
});

describe('Innenraum mit Höhen bauen', () => {
  it('cellOf bekommt die Höhe des Bodens und an Wänden die ihres höchsten Nachbarn', () => {
    const seen: [string, number][] = [];
    const hill: InsideFloor = { ...ROOM, levels: ['#####', '#000#', '#011#', '#000#', '#####'] };
    buildInside(SLOT, [hill], new Map(), {
      ...look,
      cellOf: (ch, level) => {
        seen.push([ch, level]);
        return look.cellOf(ch);
      },
    });
    expect(
      seen
        .filter(([ch]) => ch === '.')
        .map(([, l]) => l)
        .sort(),
    ).toEqual([0, 0, 0, 0, 0, 1, 1]);
    expect(seen.filter(([ch, l]) => ch === '#' && l === 1)).toHaveLength(3); // die Wand rechts neben den beiden höheren Feldern
  });
});
