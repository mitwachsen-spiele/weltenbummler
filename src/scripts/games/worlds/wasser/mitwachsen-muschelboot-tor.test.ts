// Wegsuche von jedem Bett (#235 W10b, vorbereitet für die Öffnung mit den Ottern in W11): Das Muschelboot findet von
// allen sieben Betten vor der Wasserwelt (Lichtung, Schneebett, Grottenbett, Kachelofen-Bett, Wolkenbett ab dem Fuß der
// Treppe, Waldbett und Zeltbett der Wüste) seinen Platz neben dem Bett und eine Fahrt der Öffnung: nur an Land,
// Schritt für Schritt befahrbar, über keine Torplatte (auch nicht die des Muscheltors), nur durch die Welt des Betts,
// die Lichtung und die Wasserwelt, mit Halt vor der Torplatte des Muscheltors auf seiner Spur neben ihr, dann durch das
// Tor bis an seinen Halt am Strand. Sonderfälle mit eigenem Fall: das Wolkenbett (Räder kommen nicht über die
// Regenbogentreppe: am Fuß der Treppe), das Grottenbett (durch den Gang hinaus wie der Segler), das Zeltbett (aus der
// Wüste durch den Sandsteinbogen). Der Halt liegt zwei Reihen vor der Platte, eine oder neben ihr: dort, wo davor das
// längste gerade Stück liegt (`STRAIGHT`, Nachbesserung für enge Kurven); liegt die Wasserwelt nach Süden, nie im
// Schatten des Muscheltors (#235 W11), sondern weiter draußen auf der Spur. Daneben die vier Wellensteine (`wellenOf`). Seed 9: ein Teich zu beiden Seiten vor der
// Torplatte, man kommt nur von der Seite ans Tor. Stichprobe, im tiefen Lauf Seeds 1–20; die Messung über Seeds 1–100 (700 Fahrten) steht im Plan
// (docs/games/wasserwelt.md, „W10b: Muschelboot“). Glätte Bild für Bild prüft der Bogen-Guard (`muschelboot-tor`,
// mitwachsen-bogen-guard-muschelboot.test.ts). Bis W12 nur mit Schalter (`tryLive('wasser')`).
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Point, RegionId } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { BED_ORDER } from '../../mitwachsen-bedside';
import { gateAt } from '../../mitwachsen-ride-ground';
import { HOLD_BACK, HOLD_BESIDE } from '../../mitwachsen-ride-tor';
import { PLATE_ROW } from '../../mitwachsen-plate';
import type { World } from '../../mitwachsen-world';
import {
  BAHN_PACK,
  BUILT,
  DUG,
  GRUBE_PACK,
  LAVA_PACK,
  PACKS,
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
import { MUSCHELBOOT_SPEC, muschelbootRoute } from './mitwachsen-muschelboot';
import { STONES, freeAt, shaded, stepped, wellenOf } from './mitwachsen-wellen-platz';
import {
  BEDS,
  HOLD_FAR,
  HOLD_GAP,
  HOLD_NEAR,
  HOLD_ROW,
  NEAR_BED,
  footSeat,
  holdOf,
  muschelTor,
  seatAt,
  torRoad,
} from './mitwachsen-muschelboot-tor';

beforeAll(() => {
  tryLive('lava');
  tryLive('wald');
  tryLive('sand');
  tryLive('wasser');
});
afterAll(() => {
  tryLive('wasser', false);
  tryLive('sand', false);
  tryLive('wald', false);
  tryLive('lava', false);
  forgetWorlds();
});

const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Die Welt eines Seeds mit allen Paketen wie im Spiel (Gleis gebaut, Gang gegraben) samt Wüste und Wasserwelt */
const worldFor = (seed: number) =>
  worldOf(seed, [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK, WASSER_PACK], {
    ...DUG,
    ...BUILT,
  });
/**
 * Seed 9: ein Teich zu beiden Seiten vor der Torplatte des Muscheltors (man kommt nur von der Seite ans Tor); Seed 29:
 * vom Wolkenbett kroch es nach einem engen Bogen in den Halt vor dem Tor (`HOLD_CRAWL`)
 */
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), SAMPLE_SEEDS), 9, 29])];

describe('Muschelboot: Wegsuche von jedem Bett (Fahrt der Öffnung, #235 W10b)', () => {
  afterEach(() => forgetWorlds(1));

  it('wartet an den Betten aller sieben Welten vor der Wasserwelt; am Wolkenbett am Fuß der Treppe', () => {
    expect(BEDS).toEqual(BED_ORDER.slice(0, BED_ORDER.indexOf('wasser')));
    expect(BEDS).toEqual(['lichtung', 'eis', 'hoehle', 'lava', 'wolken', 'wald', 'sand']);
    expect(HOLD_ROW).toBe(-(PLATE_ROW + HOLD_GAP)); // zwei Reihen vor der Torplatte
    expect(HOLD_NEAR).toBe(HOLD_ROW + 1); // zur Not eine Reihe davor
    expect(HOLD_BESIDE).toBe(-PLATE_ROW); // zur Not neben ihr, nie auf ihr
    const w = worldFor(1);
    expect(seatAt(w, 'wolken')).toEqual(footSeat(w));
    expect(seatAt(w, 'wasser')).toBeNull();
  });

  it.each(SEEDS)(
    'Seed %i: von jedem Bett Platz und Fahrt, nur an Land, über keine Torplatte, mit Halt vor dem Muscheltor im Bild und den Wellensteinen daneben',
    (seed) => {
      const w = worldFor(seed);
      const halt = muschelbootRoute(w)?.stops.home;
      expect(halt).toBeDefined();
      const g = w.gates.get('wasser')!;
      const missing: string[] = [];
      for (const bett of BEDS) {
        const r = muschelTor(w, bett, halt);
        if (!r) {
          missing.push(bett);
          continue;
        }
        const seat = seatAt(w, bett)!;
        expect(r.stops.home).toEqual(seat);
        if (bett !== 'wolken') {
          // der Morgen gleich neben dem Bett: höchstens `NEAR_BED` Felder, ganz auf der Höhe des Betts
          const bed = w.homes[bett].bed;
          expect(cheb(seat, bed), bett).toBeLessThanOrEqual(NEAR_BED);
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++)
              expect(torRoad(w, bett).h(seat[0] + dx, seat[1] + dy), bett).toBe(w.cell(...bed).h);
        }
        expect(r.stops.out).toEqual(halt);
        expect(r.oneway).toBe(true);
        expect(r.air).toBeUndefined();
        expect(r.even).toBe(true);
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
        // nur durch die Welt des Betts, die Lichtung und die Wasserwelt
        const realms = new Set(r.path.map((p) => w.realm(...p)));
        const allowed = new Set<RegionId>(['lichtung', 'wasser', ...(bett === 'wolken' ? [] : [bett])]);
        expect(
          [...realms].filter((x) => !allowed.has(x)),
          bett,
        ).toEqual([]);
        expect(r.path.some(([x, y]) => w.cell(x, y).gate === 'wasser')).toBe(true);
        // Halt vor dem Muscheltor: auf seiner Spur neben der Torplatte, zwei oder eine Reihe vor ihr oder neben ihr, nicht
        // auf ihr; davor ein gerades Stück auf der Spur, so weit es geht (`STRAIGHT`)
        const hold = holdOf(r)!;
        expect(hold).toBeGreaterThan(0);
        expect(hold).toBeLessThan(r.path.length - 1);
        const at = r.path[hold]!;
        // liegt die Wasserwelt nach Süden, nie im Schatten des Muscheltors (#235 W11): dann weiter draußen auf der Spur
        // (geht das wegen eines Teichs nicht, auf dem Weg zur Spur höchstens `HOLD_BACK` Felder davor; der Bogen kann die
        // Ecke in die Spur abkürzen, darum zählt die Spur bis an die Tür)
        const rows = g.out[1] < 0 ? [HOLD_ROW, HOLD_NEAR, HOLD_BESIDE] : range(-HOLD_FAR, 0);
        const lane = new Set(rows.flatMap((t) => [key(gateAt(g, t, 2)), key(gateAt(g, t, -2))]));
        const onLane = r.path.findIndex((p, i) => i >= hold && lane.has(key(p)));
        expect(onLane, bett).toBeGreaterThanOrEqual(hold);
        expect(onLane - hold, bett).toBeLessThanOrEqual(g.out[1] < 0 ? 0 : HOLD_BACK);
        expect(shaded(g, at), `${bett}: Halt im Bild, nicht hinter dem Muscheltor`).toBe(false);
        expect(w.cell(...at).plate).toBeUndefined();
        expect(w.realm(...at)).toBe('lichtung');
        // die vier Wellensteine (#235 W11): gleich neben dem Halt, frei, nicht im Schatten, von Westen nach Osten
        const wl = wellenOf(w, r);
        expect(wl, bett).toBeDefined();
        expect(wl!.hold).toBe(hold);
        expect(new Set(wl!.cells.map(key)).size, bett).toBe(STONES);
        for (const c of wl!.cells) {
          expect(freeAt(w, r, c), `${bett}: ${key(c)} frei`).toBe(true);
          expect(shaded(g, c), `${bett}: ${key(c)} im Bild`).toBe(false);
          // nicht hinter einer höheren Stufe, wo es dafür im Bild einen Platz gibt: im Seed der Bilder (7) von jedem Bett;
          // in Seed 123456 (Schneebett) und 221 (Kachelofen-Bett) gibt es keinen, dort liegt ein Stein hinter einer Stufe
          if (seed === 7) expect(stepped(w, c), `${bett}: ${key(c)} nicht hinter einer Stufe`).toBe(false);
        }
        expect(wl!.stones.map((p) => p[0])).toEqual([...wl!.stones.map((p) => p[0])].sort((a, b) => a - b));
      }
      expect(missing).toEqual([]);
    },
  );

  it('Sonderfälle: vom Wolkenbett ab dem Fuß der Treppe, aus der Grotte durch den Gang, aus der Wüste durch den Sandsteinbogen', () => {
    const w = worldFor(1);
    const halt = muschelbootRoute(w)!.stops.home;
    const cloud = muschelTor(w, 'wolken', halt)!;
    expect(cloud.stops.home).toEqual(footSeat(w));
    expect(cloud.path.some((p) => w.realm(...p) === 'wolken')).toBe(false);
    const cave = muschelTor(w, 'hoehle', halt)!;
    expect(w.realm(...cave.path[0]!)).toBe('hoehle');
    expect(cave.path.some(([x, y]) => w.cell(x, y).gate === 'hoehle')).toBe(true);
    const desert = muschelTor(w, 'sand', halt)!;
    expect(w.realm(...desert.path[0]!)).toBe('sand');
    expect(desert.path.some(([x, y]) => w.cell(x, y).gate === 'sand')).toBe(true);
    // bei 8 Feldern je s längs des Bogens: keine feste Dauer, auch die lange Fahrt aus der Wüste unter einer Minute
    for (const r of [cloud, cave, desert]) {
      const s = emptyTicks(MUSCHELBOOT_SPEC, r) / 10;
      expect(s).toBeGreaterThan(10);
      expect(s).toBeLessThan(60);
    }
  });

  it('ohne Wasserwelt oder ohne Halt am Strand keine Fahrt', () => {
    const bare: World = worldOf(1, [...PACKS, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK]);
    expect(muschelTor(bare, 'lichtung', [0, 0])).toBeUndefined();
    expect(muschelTor(worldFor(1), 'lichtung', undefined)).toBeUndefined();
  });
});
