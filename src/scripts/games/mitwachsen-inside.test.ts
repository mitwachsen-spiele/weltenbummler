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
import {
  CLOCK,
  HALF_MS,
  HALF_RAMP,
  INSIDE_FADE,
  MAX_TURN_DEG,
  QUARTER_MS,
  QUARTER_RAMP,
  TURNS,
  insideMove,
  peakTurnSpeed,
  turnMs,
  turnProgress,
  turned,
} from './mitwachsen-inside-rules';
import { inSight, planArea, rampProblems } from './mitwachsen-inside-zonen';
import type { InsideSlot } from './mitwachsen-pack-types';

/** Eine kleine freie Stelle 10 × 8, gedreht wie eine Welt hinter einem Tor im Westen (quer → −y, nach Norden → −x) */
const SLOT: InsideSlot = {
  at: (u, v) => [100 - v, 50 - u],
  area: { x0: -5, y0: 3, x1: 4, y1: 10 },
  door: [97, 50],
  gate: [[98, 50]],
  porch: [[99, 50]],
  open: () => true,
};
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
    expect(map.get(`${built.bed![0]},${built.bed![1]}`)?.deco).toBe('bed');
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

  it('Bett draußen (#255 K1, Riff und Garten oben): kein Bett drinnen, sonst wie mit Bett; ein Bett drinnen ist dann falsch', () => {
    const noBed = { ...ROOM, rows: ROOM.rows.map((r) => r.replace(BED, '.')) };
    const outside = { ...look, bed: 'draussen' as const };
    const map = new Map<string, Cell>();
    const built = buildInside(SLOT, [noBed], map, outside);
    expect(built).not.toHaveProperty('bed');
    expect(built.realm.size).toBe(10 * 8);
    expect(built.spots).toHaveLength(9); // das Feld des Betts ist jetzt Boden
    expect([...map.values()].some((c) => c.deco === 'bed')).toBe(false);
    expect(() => buildInside(SLOT, [ROOM], new Map(), outside)).toThrow(/1 Betten statt keinem/);
    // ausdrücklich drinnen: wie ohne Angabe
    expect(buildInside(SLOT, [ROOM], new Map(), { ...look, bed: 'drinnen' }).bed).toEqual(SLOT.at(-2, 7));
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

  it('Rampen je eine Stufe hoch (#255 X1a): kein Feld mitten in einer Rampe über zwei Stufen', () => {
    const f: InsideFloor = {
      id: 'r',
      at: [0, 0],
      rows: ['######', '#....#', '######'],
      levels: ['######', '#0012#', '######'],
    };
    expect(rampProblems(f, walk)).toEqual([[3, 1]]); // 1 liegt zwischen 0 und 2
    expect(rampProblems({ ...f, levels: ['######', '#0011#', '######'] }, walk)).toEqual([]);
    expect(rampProblems({ ...f, rows: ['######', '#.#..#', '######'] }, walk)).toEqual([]); // die Wand trennt
    expect(rampProblems(ROOM, walk)).toEqual([]);
  });

  it('Größe: begehbare Felder einer Etage (#255 X1a)', () => {
    expect(planArea(ROOM, walk)).toBe(9);
    expect(planArea(ROOM, (ch) => ch === '.')).toBe(7);
  });

  it('Sicht (#255 X1a): gerade von Mitte zu Mitte nur über begehbare Felder, das Ziel darf fest sein', () => {
    const f: InsideFloor = { id: 's', at: [0, 0], rows: ['#######', '#.....#', '#..#..#', '#.....#', '#######'] };
    const open = (ch: string) => ch === '.';
    expect(inSight(f, [1, 1], [5, 1], open)).toBe(true); // unten entlang
    expect(inSight(f, [1, 2], [5, 2], open)).toBe(false); // die Säule in der Mitte
    expect(inSight(f, [1, 3], [5, 1], open)).toBe(false); // schräg durch die Säule
    expect(inSight(f, [1, 1], [3, 2], open)).toBe(true); // die Säule selbst ist das Ziel
    expect(inSight(f, [2, 2], [2, 2], open)).toBe(true);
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

describe('Drehen drinnen (P5): Vierteldrehungen vor den Regeln', () => {
  it('links, rechts und umdrehen drehen nur, „vor“ geht in Blickrichtung', () => {
    expect(CLOCK).toEqual(['n', 'e', 's', 'w']);
    expect(insideMove('n', 'vor')).toEqual({ type: 'move', dir: 'n' });
    expect(insideMove('n', 'rechts')).toEqual({ type: 'move', dir: 'e', turn: true });
    expect(insideMove('n', 'links')).toEqual({ type: 'move', dir: 'w', turn: true });
    expect(insideMove('e', 'um')).toEqual({ type: 'move', dir: 'w', turn: true });
    for (const d of CLOCK) {
      expect(turned(turned(d, TURNS.links), TURNS.rechts)).toBe(d); // links und rechts heben sich auf
      expect(turned(turned(d, TURNS.um), TURNS.um)).toBe(d);
      expect(turned(d, 4)).toBe(d);
      expect(turned(d, -5)).toBe(turned(d, -1));
    }
  });

  it('das Bild dreht sanft und nie schneller als 200° je Sekunde (Zeiten aus dem Test-Gang P0)', () => {
    expect([turnMs('vor'), turnMs('links'), turnMs('rechts'), turnMs('um')]).toEqual([
      0,
      QUARTER_MS,
      QUARTER_MS,
      HALF_MS,
    ]);
    expect(peakTurnSpeed(90, QUARTER_MS, QUARTER_RAMP)).toBeLessThanOrEqual(MAX_TURN_DEG);
    expect(peakTurnSpeed(180, HALF_MS, HALF_RAMP)).toBeLessThanOrEqual(MAX_TURN_DEG); // sanft an und aus, ohne Sprung: Anfang 0, Mitte 0,5, Ende 1, dazwischen stetig steigend
    const at = [...Array(21).keys()].map((i) => turnProgress(i / 20, QUARTER_RAMP));
    expect([at[0], at[10], at[20]]).toEqual([0, expect.closeTo(0.5, 9), expect.closeTo(1, 9)]);
    for (let i = 1; i < at.length; i++) expect(at[i]!).toBeGreaterThanOrEqual(at[i - 1]!);
    expect([turnProgress(-1, HALF_RAMP), turnProgress(2, HALF_RAMP)]).toEqual([0, 1]);
  });

  it('Abblenden: hinein und hinaus kurz, die Treppe kürzer, Raus unter einer Sekunde', () => {
    expect(INSIDE_FADE.stair).toBeLessThan(INSIDE_FADE.in);
    expect(INSIDE_FADE.raus).toBeLessThan(1000);
    // Plan: Hineingehen etwa 600 ms; nur der Flug am Schluss (P11, eine Belohnung, kein Weg hinaus) und das Sinken im
    // Korb-Aufzug des Gartens (#255 X1d, „der Korb sinkt langsam“) blenden länger
    const { flug, sinken, ...quick } = INSIDE_FADE;
    expect(Math.max(...Object.values(quick))).toBeLessThanOrEqual(600);
    expect(INSIDE_FADE.geheim).toBe(INSIDE_FADE.stair);
    expect(flug).toBeGreaterThan(INSIDE_FADE.out);
    expect(flug).toBeLessThan(2000);
    expect(sinken).toBeGreaterThan(flug);
    expect(sinken).toBeLessThan(2000);
  });
});

describe('Weg durch die Tür (P5, `InsideBuilt.way`)', () => {
  // gerade Abbildung: quer → x, nach Norden → −y; zwei Etagen nebeneinander mit einem Treppen-Paar `S`
  const slot: InsideSlot = {
    at: (u, v) => [u, -v],
    area: { x0: 0, y0: 0, x1: 19, y1: 9 },
    door: [2, 2],
    gate: [
      [2, 1],
      [3, 1],
    ],
    porch: [
      [2, 2],
      [3, 2],
    ],
    open: () => true,
  };
  const A: InsideFloor = { id: 'a', at: [0, 3], rows: ['######', '#.SS.#', '#....#', '#...B#', '##TT##'] };
  const B: InsideFloor = { id: 'b', at: [9, 3], rows: ['######', '#....#', '#....#', '#.SS.#', '######'] };
  const stairs: InsideStair[] = [{ ch: 'S', floors: ['a', 'b'] }];
  const built = buildInside(slot, [A, B], new Map(), { ...look, door: 'T', stairs });

  it('Tür drinnen, Ankunft davor in derselben Reihe wie draußen, Blick hinein und hinaus', () => {
    const way = built.way!;
    expect(way.inner).toEqual([
      [2, -3],
      [3, -3],
    ]);
    expect(way.landing).toEqual([
      [2, -4],
      [3, -4],
    ]);
    expect(way.inward).toBe('n'); // von der Tür weg nach Norden (−y)
    expect(way.outward).toBe('s'); // draußen von der Tür weg
    expect(way.gate).toBe(slot.gate);
    expect(way.porch).toBe(slot.porch);
  });

  it('jede Treppe führt an den Absatz der anderen Etage, Blick von der Treppe weg; Feld für Feld', () => {
    const way = built.way!;
    expect(way.stairs.size).toBe(4); // 2 Felder je Etage
    // A: Treppe oben (Reihe 3 von unten), Absatz darunter; B: Treppe unten (Reihe 1), Absatz darüber (nie das Bett)
    expect(way.stairs.get('2,-6')).toEqual({ to: [11, -5], dir: 'n' });
    expect(way.stairs.get('3,-6')).toEqual({ to: [12, -5], dir: 'n' });
    expect(way.stairs.get('11,-4')).toEqual({ to: [2, -5], dir: 's' });
    expect(way.stairs.get('12,-4')).toEqual({ to: [3, -5], dir: 's' });
  });

  it('nie auf dem Bett ankommen: Liegt es vor der Treppe, ist der Absatz daneben', () => {
    const bedAhead = { ...A, rows: ['######', '#.SS.#', '#.B..#', '#....#', '##TT##'] };
    const way = buildInside(slot, [bedAhead, B], new Map(), { ...look, door: 'T', stairs }).way!;
    expect(way.stairs.get('11,-4')).toEqual({ to: [1, -6], dir: 'w' }); // links neben der Treppe statt aufs Bett
    expect(way.stairs.get('12,-4')).toEqual({ to: [3, -5], dir: 's' });
  });

  it('ohne Zeichen der Tür kein Weg; mit Zeichen, aber ohne Tür im Plan ein Fehler', () => {
    expect(buildInside(slot, [A, B], new Map(), look).way).toBeUndefined();
    const noDoor = { ...A, rows: A.rows.map((r) => r.replace(/T/g, '.')) };
    expect(() => buildInside(slot, [noDoor, B], new Map(), { ...look, door: 'T', stairs })).toThrow(/keine Tür/);
  });
});
