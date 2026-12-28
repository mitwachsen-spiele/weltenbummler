// Plätze neben einem Bett (mitwachsen-bedside.ts, #217 Aufgabe 1): an welchen Betten ein Fahrzeug der Öffnung morgens
// wartet (`bedsBefore`), wo (`seatBeside`, `padOk`) und am Wolkenbett am Fuß der Treppe (`footSeat`). Bis Aufgabe 1 lag
// das im Paket der Wald-Welt; dass der Traktor genau dort wartet wie vorher, zeigen die Wald-Tests unverändert
// (mitwachsen-specht.test.ts, mitwachsen-specht-strecke-*.test.ts, worlds/wald/mitwachsen-traktor-seeds.test.ts). Hier
// die Regel selbst mit einem Weg, der nichts vom Traktor weiß, so wie ihn später der Sandsegler mitbringt.
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import { REGIONS, REGION_IDS, type Point, type RegionId } from '../../data/games/mitwachsen';
import { tryLive } from '../../data/games/mitwachsen-live';
import {
  BED_ORDER,
  FOOT_BACK,
  SEAT,
  SEAT_REACH,
  bedsBefore,
  cushionAt,
  footSeat,
  padOk,
  seatBeside,
  type Pad,
} from './mitwachsen-bedside';
import { FLOWN, footOf } from './mitwachsen-foot';
import { standHeight, type World } from './mitwachsen-world';
import { BUILT, LAVA_PACK, PACKS, WOLKEN_PACK, forgetWorlds, worldOf } from './test-worlds';

beforeEach(() => tryLive('lava'));
afterEach(() => tryLive('lava', false));
afterAll(() => forgetWorlds());

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const worldFor = (seed: number): World => {
  tryLive('lava');
  return worldOf(seed, [...PACKS, WOLKEN_PACK, LAVA_PACK], BUILT);
};
/** Ein Weg, der nichts von einem Fahrzeug weiß: wo man steht, ohne Torplatte, Höhe des Felds */
const plain = (w: World): Pad => ({
  ok: (x, y) => standHeight(w, [], x, y) !== null && !w.cell(x, y).plate,
  h: (x, y) => w.cell(x, y).h,
});
const GROUND: readonly RegionId[] = ['lichtung', 'eis', 'hoehle', 'lava'];

describe('An welchen Betten ein Fahrzeug der Öffnung wartet', () => {
  it('der Traktor an denselben fünf wie vorher, der Sandsegler auch am Waldbett', () => {
    expect(bedsBefore('wald')).toEqual(['lichtung', 'eis', 'hoehle', 'lava', 'wolken']);
    expect(bedsBefore('sand')).toEqual(['lichtung', 'eis', 'hoehle', 'lava', 'wolken', 'wald']);
    expect(bedsBefore('lichtung')).toEqual([]);
  });

  it('jede Gegend steht einmal in der Liste; eine Welt außerhalb der Liste bekommt alle Betten', () => {
    expect(new Set(BED_ORDER).size).toBe(BED_ORDER.length);
    // ohne die Gegend in einer Gegend (#234 P3, die Pyramide von innen): Fahrzeuge kommen nicht hinein, was an der Tür
    // wartet, klärt P5
    const outside = REGION_IDS.filter((id) => !REGIONS.find((r) => r.id === id)?.within);
    expect([...BED_ORDER].sort()).toEqual([...outside].sort());
    expect(bedsBefore('pyramide')).toEqual(BED_ORDER);
    // die Wasserwelt (#235 W0) steht hinten: Ihr Muschelboot (W10b) wartet an allen sieben Bett-Arten davor
    expect(bedsBefore('wasser')).toEqual(['lichtung', 'eis', 'hoehle', 'lava', 'wolken', 'wald', 'sand']);
    // der Pilzwald (#298 PZ0) steht zuletzt: Schnirkel (PZ11) wartet an allen acht Bett-Arten davor
    expect(bedsBefore('pilze')).toEqual(['lichtung', 'eis', 'hoehle', 'lava', 'wolken', 'wald', 'sand', 'wasser']);
  });
});

describe('Platz neben dem Bett (`seatBeside`)', () => {
  it.each([7, 42])(
    'Seed %i: in der Gegend des Betts, 3 × 3 befahrbar, nie am Kissen, am Aufwachplatz oder Bett',
    (seed) => {
      const w = worldFor(seed);
      const road = plain(w);
      for (const bett of GROUND) {
        const seat = seatBeside(w, bett, GROUND, () => road);
        expect(seat, `${bett}: Platz`).not.toBeNull();
        const { bed, wake } = w.homes[bett];
        const at = seat!;
        expect(w.realm(...at), bett).toBe(bett);
        expect(cheb(at, bed), bett).toBeGreaterThanOrEqual(2);
        expect(cheb(at, bed), bett).toBeLessThanOrEqual(SEAT_REACH);
        expect(padOk(w, road, at), bett).toBe(true);
        expect(
          wake.some((p) => p[0] === at[0] && p[1] === at[1]),
          bett,
        ).toBe(false);
        const cushion = cushionAt(w, bett);
        if (cushion) expect(cheb(at, cushion), bett).toBeGreaterThan(1);
        // rechts neben dem Bett, wenn dort Platz ist; sonst kein freies Feld näher daran
        const want: Point = [bed[0] + SEAT[0], bed[1] + SEAT[1]];
        const d = Math.hypot(at[0] - want[0], at[1] - want[1]);
        for (let dy = -SEAT_REACH; dy <= SEAT_REACH; dy++)
          for (let dx = -SEAT_REACH; dx <= SEAT_REACH; dx++) {
            const p: Point = [bed[0] + dx, bed[1] + dy];
            if (Math.hypot(p[0] - want[0], p[1] - want[1]) >= d) continue;
            const free =
              cheb(p, bed) >= 2 &&
              w.realm(...p) === bett &&
              !wake.some((q) => q[0] === p[0] && q[1] === p[1]) &&
              !(cushion && cheb(p, cushion) <= 1) &&
              padOk(w, road, p);
            expect(free, `${bett}: ${p.join(',')} wäre näher`).toBe(false);
          }
      }
    },
  );

  it('der Weg des Fahrzeugs entscheidet: ohne befahrbares Feld kein Platz, gefragt wird nach der Gegend des Betts', () => {
    const w = worldFor(7);
    const asked: RegionId[] = [];
    const none: Pad = { ok: () => false, h: () => 0 };
    expect(seatBeside(w, 'eis', GROUND, (b) => (asked.push(b), none))).toBeNull();
    expect(asked).toEqual(['eis']);
  });

  it('nur an den Betten der Liste und nur, wo die Welt ein Bett hat', () => {
    const w = worldFor(7);
    const road = plain(w);
    expect(seatBeside(w, 'lava', ['lichtung'], () => road)).toBeNull();
    const without = { ...w, homes: { ...w.homes, eis: undefined } } as unknown as World;
    expect(seatBeside(without, 'eis', GROUND, () => road)).toBeNull();
  });

  it('padOk: jedes Feld des Platzes befahrbar, höchstens eine Stufe', () => {
    const w = worldFor(7);
    const at = seatBeside(w, 'lichtung', GROUND, () => plain(w))!;
    const road = plain(w);
    expect(padOk(w, road, at)).toBe(true);
    expect(padOk(w, { ...road, ok: (x, y) => road.ok(x, y) && (x !== at[0] + 1 || y !== at[1] + 1) }, at)).toBe(false);
    expect(padOk(w, { ...road, h: (x, y) => road.h(x, y) + (x === at[0] - 1 && y === at[1] ? 2 : 0) }, at)).toBe(false);
  });
});

describe('Sonderfall Wolkenbett: der Platz am Fuß der Treppe (`footSeat`)', () => {
  it.each([7, 42])('Seed %i: auf der Lichtung, 3 × 3 befahrbar, Abstand zu Glitzis Landeplatz', (seed) => {
    const w = worldFor(seed);
    const road = plain(w);
    const asked: RegionId[] = [];
    const seat = footSeat(w, (b) => (asked.push(b), road));
    const foot = footOf(w)!;
    expect(seat).not.toBeNull();
    expect(asked).toEqual([FLOWN]);
    expect(w.realm(...seat!)).toBe('lichtung');
    expect(cheb(seat!, foot)).toBeGreaterThanOrEqual(3);
    expect(padOk(w, road, seat!)).toBe(true);
    const g = w.gates.get(FLOWN)!;
    const want: Point = [foot[0] - g.out[0] * FOOT_BACK, foot[1] - g.out[1] * FOOT_BACK];
    expect(cheb(seat!, want)).toBeLessThanOrEqual(SEAT_REACH);
  });

  it('am Wolkenbett wartet ein Fahrzeug am Fuß der Treppe, nicht am Bett; ohne Wolkentor nirgends', () => {
    const w = worldFor(7);
    const road = plain(w);
    expect(seatBeside(w, FLOWN, [...GROUND, FLOWN], () => road)).toEqual(footSeat(w, () => road));
    const bare = { ...w, gates: new Map() } as World;
    expect(footSeat(bare, () => road)).toBeNull();
  });
});
