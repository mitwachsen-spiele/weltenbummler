// Fahrt der Öffnung von jedem Bett (#298 PZ11): Schnirkel findet von allen acht Betten vor dem Pilzwald (Lichtung,
// Schneebett, Grottenbett, Kachelofen-Bett, Wolkenbett ab dem Fuß der Treppe, Waldbett, Zeltbett der Wüste und Bett im
// Pfahlhaus der Wasserwelt) ihren Platz neben dem Bett und eine Fahrt der Öffnung: nur an Land, Schritt für Schritt
// befahrbar, über keine Torplatte (auch nicht die des Pilztors), nur durch die Welt des Betts, die Lichtung und den
// Pilzwald, mit Halt vor dem blauen Pilzhut, nie im Schatten des Torhauses, dann durch das Pilztor bis an ihren Halt am
// Pilzbett. Sonderfälle: das Wolkenbett (am Fuß der Treppe), das Grottenbett (durch den Gang hinaus), Zeltbett und
// Pfahlhaus (durch ihr Tor hinaus). Stichprobe, im tiefen Lauf Seeds 1–20 und die engen Seeds des Pendels (PZ10).
// Muster: worlds/wasser/mitwachsen-muschelboot-tor.test.ts. Nur mit Schalter (`tryLive('pilze')`).
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Point, RegionId } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { BED_ORDER } from '../../mitwachsen-bedside';
import { NEAR_BED } from '../../mitwachsen-ride-tor';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
  PILZE_PACK,
  SAMPLE_SEEDS,
  SAND_PACK,
  WALD_PACK,
  WASSER_PACK,
  WOLKEN_PACK,
  emptyTicks,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from '../../test-worlds';
import { SCHNIRKEL_SPEC, schnirkelRoute } from './mitwachsen-schnirkel';
import { BEDS, footSeat, hidden, holdOf, schnirkelTor, seatAt, torRoad } from './mitwachsen-schnirkel-tor';

beforeAll(() => {
  tryLive('lava');
  tryLive('wald');
  tryLive('sand');
  tryLive('wasser');
  tryLive('pilze');
});
afterAll(() => {
  tryLive('pilze', false);
  tryLive('wasser', false);
  tryLive('sand', false);
  tryLive('wald', false);
  tryLive('lava', false);
  forgetWorlds();
});

const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Die Welt eines Seeds mit allen Paketen wie im Spiel (Gleis gebaut, Gang gegraben) samt Wasserwelt und Pilzwald */
const worldFor = (seed: number) =>
  worldOf(
    seed,
    [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK, PILZE_PACK],
    { ...DUG, ...BUILT },
  );
/** Stichprobe; im tiefen Lauf Seeds 1–20 und die Seeds, in denen das Pendel vor dem Pilztor eng biegt (PZ10) */
const SEEDS = seedsFor([...seedRange(1, 20), 24, 29, 51, 83, 89], [...SAMPLE_SEEDS, 24]);

describe('Schnirkel: Wegsuche von jedem Bett (Fahrt der Öffnung, #298 PZ11)', () => {
  afterEach(() => forgetWorlds(1));

  it('wartet an den Betten aller acht Welten vor dem Pilzwald; am Wolkenbett am Fuß der Treppe', () => {
    expect(BEDS).toEqual(BED_ORDER.slice(0, BED_ORDER.indexOf('pilze')));
    expect(BEDS).toEqual(['lichtung', 'eis', 'hoehle', 'lava', 'wolken', 'wald', 'sand', 'wasser']);
    const w = worldFor(1);
    expect(seatAt(w, 'wolken')).toEqual(footSeat(w));
    expect(seatAt(w, 'pilze')).toBeNull();
  });

  it.each(SEEDS)(
    'Seed %i: von jedem Bett Platz und Fahrt, nur an Land, über keine Torplatte, mit Halt vor dem Pilzhut im Bild',
    (seed) => {
      const w = worldFor(seed);
      const halt = schnirkelRoute(w)?.stops.home;
      expect(halt).toBeDefined();
      const g = w.gates.get('pilze')!;
      const missing: string[] = [];
      for (const bett of BEDS) {
        const r = schnirkelTor(w, bett, halt);
        if (!r) {
          missing.push(bett);
          continue;
        }
        const seat = seatAt(w, bett)!;
        expect(r.stops.home).toEqual(seat);
        if (bett !== 'wolken') {
          const bed = w.homes[bett].bed;
          expect(cheb(seat, bed), bett).toBeLessThanOrEqual(NEAR_BED);
        }
        expect(r.stops.out).toEqual(halt);
        expect(r.oneway).toBe(true);
        expect(r.air).toBeUndefined();
        // Schritt für Schritt auf befahrbaren Feldern, höchstens eine Stufe, über keine Torplatte, nie im Wasser
        const road = torRoad(w, bett);
        const bad: string[] = [];
        r.path.forEach((p, i) => {
          if (!road.ok(...p)) bad.push(`nicht befahrbar ${key(p)}`);
          if (w.cell(...p).plate) bad.push(`Torplatte ${key(p)}`);
          if (w.cell(...p).ground === 'water') bad.push(`Wasser ${key(p)}`);
          const q = r.path[i - 1];
          if (q && Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1) bad.push(`Sprung ${i}`);
          if (q && Math.abs(road.h(...p) - road.h(...q)) > 1) bad.push(`Stufe ${i}`);
        });
        expect(bad, bett).toEqual([]);
        // nur durch die Welt des Betts, die Lichtung und den Pilzwald
        const realms = new Set(r.path.map((p) => w.realm(...p)));
        const allowed = new Set<RegionId>(['lichtung', 'pilze', ...(bett === 'wolken' ? [] : [bett])]);
        expect(
          [...realms].filter((x) => !allowed.has(x)),
          bett,
        ).toEqual([]);
        // Halt vor dem Pilztor: auf der Lichtung, nicht auf der Platte, im Bild, vor dem Tor
        const hold = holdOf(r)!;
        expect(hold, bett).toBeGreaterThan(0);
        const at = r.path[hold]!;
        const through = r.path.findIndex(([x, y]) => w.cell(x, y).gate === 'pilze');
        expect(through, bett).toBeGreaterThan(hold);
        expect(hidden(g, at), `${bett}: Halt im Bild, nicht hinter dem Pilztor`).toBe(false);
        expect(w.cell(...at).plate).toBeUndefined();
        expect(w.realm(...at)).toBe('lichtung');
      }
      expect(missing).toEqual([]);
    },
  );

  it('Sonderfälle: vom Wolkenbett ab dem Fuß der Treppe, aus der Grotte durch den Gang, aus Wüste und Wasserwelt durch ihr Tor', () => {
    const w = worldFor(1);
    const halt = schnirkelRoute(w)!.stops.home;
    const cloud = schnirkelTor(w, 'wolken', halt)!;
    expect(cloud.stops.home).toEqual(footSeat(w));
    expect(cloud.path.some((p) => w.realm(...p) === 'wolken')).toBe(false);
    const cave = schnirkelTor(w, 'hoehle', halt)!;
    expect(w.realm(...cave.path[0]!)).toBe('hoehle');
    expect(cave.path.some(([x, y]) => w.cell(x, y).gate === 'hoehle')).toBe(true);
    const desert = schnirkelTor(w, 'sand', halt)!;
    expect(desert.path.some(([x, y]) => w.cell(x, y).gate === 'sand')).toBe(true);
    const sea = schnirkelTor(w, 'wasser', halt)!;
    expect(w.realm(...sea.path[0]!)).toBe('wasser');
    expect(sea.path.some(([x, y]) => w.cell(x, y).gate === 'wasser')).toBe(true);
    // Tempo wie das Pendel: keine feste Dauer, auch die langen Fahrten aus Wüste und Wasserwelt unter anderthalb Minuten
    for (const r of [cloud, cave, desert, sea]) {
      const s = emptyTicks(SCHNIRKEL_SPEC, r) / 10;
      expect(s).toBeGreaterThan(10);
      expect(s).toBeLessThan(90);
    }
  });

  it('hält nie hinter dem Torhaus: im Schatten wie das Muschelboot, bei Toren im Osten und Westen nur nördlich davon', () => {
    // Tor im Süden (der Pilzwald liegt dort): der Schatten wie `shaded`
    const south = { cells: [-2, -1, 0, 1, 2].map((u) => [u, 0] as Point), out: [0, 1] as Point };
    expect(hidden(south, [0, -3])).toBe(true);
    expect(hidden(south, [0, -7])).toBe(false);
    // Tor im Westen: Die Felder neben der Tür sieht die Kamera aus Süden, die nördlich des Hauses nicht
    const west = { cells: [-2, -1, 0, 1, 2].map((u) => [0, u] as Point), out: [-1, 0] as Point };
    expect(hidden(west, [2, 2])).toBe(false);
    expect(hidden(west, [2, 0])).toBe(false);
    expect(hidden(west, [1, -3])).toBe(true);
    expect(hidden(west, [4, -3])).toBe(false);
  });
});
