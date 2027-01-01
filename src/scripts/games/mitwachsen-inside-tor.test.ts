// Das große Tor draußen, neutral (#355): Lage im Rahmen der Tür, Platz unten, Zuschnitt, Körper in 2D und 3D,
// Durchscheinen und Merken. Die Tore der Welten prüft mitwachsen-tore-gross.test.ts
import type { Point } from '../../data/games/mitwachsen';
import { describe, expect, it } from 'vitest';
import type { Part } from '../../lib/games/front';
import {
  LIFT,
  TOR,
  TOR_NEAR,
  around,
  clearTor,
  fitTor,
  isTor,
  torBodies,
  torCell,
  torFree,
  torLage,
  torMap,
  torRoom,
  torBlocked,
  torCovers,
  torFlaeche,
  torKeep,
  torSheer,
  torShown,
  torSize,
} from './mitwachsen-inside-tor';
import type { Cell } from './mitwachsen-world';

const part = (f: number, r: number, z: number, d: number, w: number, h: number): Part => [f, r, z, d, w, h, '#888888'];
/** Tür auf (4, 5) und (5, 5), hinein nach Norden: vorn ist Süden, rechts ist Westen */
const NORD = torLage(
  [
    [4, 5],
    [5, 5],
  ],
  'n',
  2,
);

describe('Lage im Rahmen der Tür', () => {
  it('Mitte zwischen den Feldern der Tür, Blick hinaus, vorn und rechts auf der Karte', () => {
    expect(NORD).toEqual({ mid: [4.5, 5], out: 's', z: 2 });
    expect(torMap(NORD, 1, 0)).toEqual([4.5, 6]); // vorn: Süden
    expect(torMap(NORD, 0, 1)).toEqual([3.5, 5]); // rechts vom Blick nach Süden: Westen
    expect(torCell(NORD, -1, 0.5)).toEqual([4, 4]);
    expect(torLage([[0, 0]], 'e', 0).out).toBe('w');
  });

  it('frei sind nur Felder, die niemand betritt: fest oder Himmel, ohne Weg, Fahrt und Bett', () => {
    const cells: Record<string, Partial<Cell>> = {
      '0,0': { solid: true },
      '1,0': { solid: true },
      '2,0': { solid: true, ride: 'zug' as never },
      '3,0': { ground: 'sky' },
      '4,0': { solid: false, ground: 'grass' },
      '5,0': { solid: true, deco: 'bed' },
    };
    const free = torFree((x, y) => (cells[`${x},${y}`] ?? {}) as Cell, new Set(['1,0']));
    expect([0, 1, 2, 3, 4, 5].map((x) => free(x, 0))).toEqual([true, false, false, true, false, false]);
    expect(
      torFree(
        () => ({ solid: true }) as Cell,
        new Set(),
        () => false,
      )(0, 0),
    ).toBe(false);
  });
});

describe('Platz unten und Zuschnitt', () => {
  // frei ist alles nördlich der Tür bis y = 2 (drei Reihen), aber nicht die Spalte x = 6
  const free = (x: number, y: number) => y < 5 && y >= 2 && x !== 6;
  const room = torRoom(NORD, free, [
    [4, 5],
    [5, 5],
  ]);

  it('je Spalte die Tiefe dahinter, die Tür zählt als frei', () => {
    // Spalten von rechts (Westen, r = −4,5 ist x = 9) nach links; die mittleren sind die Tür
    expect(room.deep).toHaveLength(2 * TOR.halb);
    expect(room.at(-0.5)).toEqual({ deep: 3, row: true }); // x = 5
    expect(room.at(0.5)).toEqual({ deep: 3, row: true }); // x = 4
    expect(room.at(-1.5)).toEqual({ deep: 0, row: false }); // x = 6: kein Platz
    expect(room.at(99)).toEqual({ deep: 0, row: false });
  });

  it('unten nur, wo Platz ist, hinten gekürzt; ohne Platz erst ab Kopfhöhe; hoch oben bleibt alles', () => {
    const wall = part(-6, -2, 0, 6.5, 4, 5); // vorn bündig mit der Reihe der Tür, quer über vier Spalten, 6 tief
    const out = fitTor([wall, part(-1, -1, 4, 1, 2, 1)], room);
    const low = out.filter((p) => p[2] < TOR.kopf);
    for (const p of low) {
      expect(p[0]).toBeGreaterThanOrEqual(-0.5 - 3 - 1e-9); // nicht tiefer als der Platz
      expect(p[0] + p[3]).toBeLessThanOrEqual(0.5 + 1e-9);
      expect(room.at(p[1] + p[4] / 2).deep).toBeGreaterThan(0);
    }
    // die Spalte ohne Platz (r −2 … −1) steht erst ab Kopfhöhe
    const blocked = out.filter((p) => p[1] === -2);
    expect(blocked.every((p) => p[2] >= TOR.kopf)).toBe(true);
    expect(out).toContainEqual(part(-1, -1, 4, 1, 2, 1));
    // oben ist das Tor so hoch wie vorher
    expect(torSize(out).hoch).toBe(5);
  });

  it('Größe: höchster Punkt, Breite quer, Tiefe nach hinten', () => {
    expect(torSize([part(-3.5, -3.5, 0, 4, 7, 9)])).toEqual({ hoch: 9, breit: 7, tief: 3 });
  });
});

describe('Körper in 2D und 3D', () => {
  const parts = [part(-2.5, -1, 0, 3, 2, 9)]; // drei Reihen tief (y 2,5 … 5,5), zwei Spalten
  it('3D ein Körper, 2D einer je Reihe; zusammen dieselbe Form', () => {
    const three = torBodies('t', 't', NORD, parts, false);
    const two = torBodies('t', 't', NORD, parts, true);
    expect(three).toHaveLength(1);
    expect(two.map((b) => b.y)).toEqual([3, 4, 5]);
    expect(two.map((b) => b.id)).toEqual(['t:-2', 't:-1', 't:0']);
    const vol = (bs: typeof two) => bs.reduce((v, b) => v + b.parts.reduce((s, p) => s + p[3] * p[4] * p[5], 0), 0);
    expect(vol(two)).toBeCloseTo(vol(three), 9);
    for (const b of [...two, ...three]) {
      expect(isTor(b)).toBe(true);
      expect(b).toMatchObject({ dir: 'e', fixed: true, landmark: true, foot: 0, z: 2 });
    }
    expect(isTor({ ...three[0]! })).toBe(false);
    expect(torBodies('t', 't', NORD, parts, true, true).every((b) => b.sheer)).toBe(true);
  });

  it('die Figur scheint durch, wenn sie dahinter steht, nicht davor, nicht daneben, nicht auf dem gedrehten Vorfeld', () => {
    expect(torSheer(NORD, parts, [4, 3], false)).toBe(true);
    expect(torSheer(NORD, parts, [4, 7], false)).toBe(false); // davor
    expect(torSheer(NORD, parts, [8, 3], false)).toBe(false); // daneben
    expect(torSheer(NORD, parts, [4, -20], false)).toBe(false); // weit dahinter
    expect(torSheer(NORD, parts, [4, 3], true)).toBe(false);
    expect(torSheer(NORD, [], [4, 3], false)).toBe(false);
  });

  it('gemerkt je Welt: Teile einmal gebaut, Körper je Ansicht und Durchscheinen', () => {
    const world = { cell: () => ({}) as Cell };
    let made = 0;
    const make = () => (made++, parts);
    const a = torShown(world, 't', 'zu', NORD, make, { plan: true }, [0, 20], []);
    const b = torShown(world, 't', 'zu', NORD, make, { plan: true }, [0, 20], []);
    expect(b).toBe(a);
    const behind = torShown(world, 't', 'zu', NORD, make, { plan: true }, [4, 3], []);
    expect(behind.every((x) => x.sheer)).toBe(true);
    // in 3D auf dem Vorfeld dreht die Kamera: nicht durchscheinend
    const turned = torShown(world, 't', 'zu', NORD, make, {}, [4, 3], [[4, 3]]);
    expect(turned.some((x) => x.sheer)).toBe(false);
    expect(made).toBe(1);
  });
});

describe('In keiner Höhe über Fahrten und Strecken in der Luft (Review von #355)', () => {
  it('gesperrt sind Fahrweg, Halt, Platte, Portal und was die Welt dazu meldet', () => {
    const cells: Record<string, Partial<Cell>> = {
      '0,0': { ride: 'zug' as never },
      '1,0': { stop: 'zug' as never },
      '2,0': { plate: 'eis' },
      '3,0': { portal: {} as never },
      '4,0': { solid: true },
    };
    const blocked = torBlocked((x, y) => (cells[`${x},${y}`] ?? {}) as Cell, new Set(['5,0']));
    expect([0, 1, 2, 3, 4, 5, 6].map((x) => blocked(x, 0))).toEqual([true, true, true, true, false, true, false]);
    expect(around([[0, 0]]).size).toBe(9);
  });

  it('was über einem gesperrten Feld liegt, fällt in jeder Höhe weg; der Rest bleibt an seinem Platz', () => {
    // Tür (4, 5) und (5, 5), hinein nach Norden; gesperrt ist das Feld (4, 3), zwei Reihen hinter der linken Hälfte
    const hut = part(-3.5, -1, 6, 4, 2, 1); // quer über die Tür, von der Reihe der Tür bis drei Reihen dahinter, hoch oben
    const out = clearTor(NORD, [hut, part(-0.5, -1, 0, 1, 1, 1)], (x, y) => x === 4 && y === 3);
    const cellsOf = (p: Part) => {
      const c: string[] = [];
      for (let f = p[0] + 0.5; f < p[0] + p[3]; f++)
        for (let r = p[1] + 0.5; r < p[1] + p[4]; r++) c.push(torCell(NORD, f, r).join(','));
      return c;
    };
    expect(out.flatMap(cellsOf)).not.toContain('4,3');
    const vol = (ps: readonly Part[]) => ps.reduce((v, p) => v + p[3] * p[4] * p[5], 0);
    expect(vol(out)).toBeCloseTo(vol([hut]) - 1 + 1, 9); // ein Feld weniger, das kleine Teil unten bleibt
    expect(out).toContainEqual(part(-0.5, -1, 0, 1, 1, 1));
    expect(out.every((p) => p[2] === 6 || p[2] === 0)).toBe(true);
  });
});

describe('Nichts verdecken, worauf man schauen muss (Review von #355)', () => {
  it('ein hoher Quader verdeckt im Bild, was nördlich dahinter liegt, so weit er hoch ist; nicht davor, nicht daneben', () => {
    const m = { x0: 3.5, y0: 4.5, x1: 5.5, y1: 5.5 }; // zwei Felder breit, eine Reihe
    expect(torCovers(m, 0, 9, 1, [4, 0, 1], LIFT.plan)).toBe(true); // fünf Reihen dahinter, neun hoch
    expect(torCovers(m, 0, 2, 1, [4, 0, 1], LIFT.plan)).toBe(false); // zu niedrig
    expect(torCovers(m, 0, 9, 1, [4, 7, 1], LIFT.plan)).toBe(false); // davor
    expect(torCovers(m, 0, 9, 1, [7, 0, 1], LIFT.plan)).toBe(false); // daneben
    expect(torCovers(m, 0, 9, 1, [4, -12, 1], LIFT.plan)).toBe(false); // weit dahinter
    expect(LIFT.deep).toBeLessThan(LIFT.plan); // 3D von schräg oben: kürzer
  });

  it('die Felder: Platten, Halte, Portale, Klangsteine, das Bett und die Wohnplätze der Tiere in der Nähe', () => {
    const cells: Record<string, Partial<Cell>> = {
      '4,1': { plate: 'eis', h: 2 },
      '2,2': { deco: 'bed', h: 1 },
    };
    const world = {
      cell: (x: number, y: number) => ({ h: 1, ...(cells[`${x},${y}`] ?? {}) }) as Cell,
      spawns: new Map<string, [number, number]>([
        ['a', [5, 0]],
        ['b', [500, 0]],
      ]),
    };
    const keep = torKeep(world, NORD);
    expect(keep).toContainEqual([4, 1, 2]);
    expect(keep).toContainEqual([2, 2, 1]);
    expect(keep).toContainEqual([5, 0, 1]);
    expect(keep.some(([x]) => x === 500)).toBe(false);
  });

  it('was verdeckt, kommt in einen zweiten, durchscheinenden Körper; 2D je Reihe, 3D einer', () => {
    const parts = [part(-2.5, -1, 0, 3, 2, 9), part(0, 3, 0, 0.5, 1, 1)];
    const keep = [[4, -1, 2]] as const;
    const three = torBodies('t', 't', NORD, parts, false, false, keep);
    expect(three.map((b) => [b.id, !!b.sheer])).toEqual([
      ['t', false],
      ['t:durch', true],
    ]);
    const two = torBodies('t', 't', NORD, parts, true, false, keep);
    expect(two.filter((b) => b.sheer).map((b) => b.id)).toEqual(['t:-2:durch', 't:-1:durch', 't:0:durch']);
    expect(two.filter((b) => !b.sheer)).toHaveLength(1); // das kleine Teil daneben
  });

  it('Platten, Halte, Portale scheinen immer durch; Tierplätze und Bett nur, wenn Jonas nah ist (`TOR_NEAR`)', () => {
    const parts = [part(-2.5, -1, 0, 3, 2, 9)];
    const make = () => parts;
    const sheer = (cell: Partial<Cell>, player: Point) =>
      torShown({ cell: () => cell as Cell }, 't', 'zu', NORD, make, { plan: true }, player, [], () => [
        [4, -1, 2],
      ]).some((b) => b.sheer);
    const far: Point = [4 + TOR_NEAR + 5, -1]; // daneben, nicht dahinter (sonst scheint er ohnehin durch)
    expect(sheer({}, [4 + TOR_NEAR, -1])).toBe(true); // Tierplatz, Jonas nah
    expect(sheer({}, far)).toBe(false); // Tierplatz, Jonas weit: das Tor bleibt ganz
    expect(sheer({ plate: 'eis' }, far)).toBe(true); // Platte: immer
  });
});

describe('Umriss von vorn', () => {
  it('die Fläche quer × hoch, die alle Teile zusammen bedecken; Überlappung zählt einmal', () => {
    expect(torFlaeche([part(-1, -1, 0, 1, 2, 3)])).toBeCloseTo(6, 6);
    expect(torFlaeche([part(-1, -1, 0, 1, 2, 3), part(-3, -1, 0, 1, 2, 3)])).toBeCloseTo(6, 6);
    expect(torFlaeche([part(-1, -1, 0, 1, 2, 3), part(-1, 1, 0, 1, 1, 1)])).toBeCloseTo(7, 6);
  });
});
