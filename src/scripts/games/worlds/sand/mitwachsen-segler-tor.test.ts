// Wegsuche von jedem Bett (#217 Aufgabe 9, vorbereitet für die Öffnung in Aufgabe 10): Der Sandsegler findet von jedem
// Bett vor der Wüste (Lichtung, Schneebett, Grottenbett, Kachelofen-Bett, Wolkenbett ab dem Fuß der Treppe, Waldbett)
// seinen Platz neben dem Bett und eine Fahrt der Öffnung: auf dem Boden, Schritt für Schritt befahrbar, über keine
// Torplatte (auch nicht die des Sandtors), nur durch die Welt des Betts, die Lichtung und die Wüste, mit Halt zwei Reihen
// vor der Torplatte des Sandtors auf seiner Spur neben ihr, dann durch den Sandsteinbogen bis an seinen Halt in der Oase.
// In jedem Lauf die geerbten Seeds aus #217 Aufgabe 1: 3714646503 (der Traktor findet dort keine Fahrt der Öffnung vom
// Höhlenbett), 233 (der lange Weg aus der Grotte, gemessen mit der Länge der Fahrt), 37 und 48 (Kurven des Traktors enger
// als 1 Feld, in 48 dicht vor dem Tor); dazu die Stichprobe, im tiefen Lauf Seeds 1–20. Glätte Bild für Bild prüft der
// Bogen-Guard (`segler-tor`, mitwachsen-bogen-guard.test.ts). Bis Aufgabe 14 nur mit Schalter (`tryLive('sand')`).
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Point, RegionId } from '../../../../data/games/mitwachsen';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { BED_ORDER } from '../../mitwachsen-bedside';
import { PLATE_ROW } from '../../mitwachsen-plate';
import { gatePlaces, standHeight, type World } from '../../mitwachsen-world';
import { frameProjection, zoomFor } from '../../../../lib/games/front';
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
  WOLKEN_PACK,
  emptyTicks,
  forgetWorlds,
  seedRange,
  seedsFor,
  worldOf,
} from '../../test-worlds';
import { holeFree, ritualCells, standFree } from './mitwachsen-erdmaennchen-platz';
import { SEGLER_SPEC, gateAt, seglerRoute } from './mitwachsen-segler';
import {
  BEDS,
  HOLD_GAP,
  HOLD_NEAR,
  HOLD_ROW,
  NEAR_BED,
  footSeat,
  holdOf,
  seatAt,
  seglerTor,
  torRoad,
} from './mitwachsen-segler-tor';

beforeAll(() => tryLive('sand'));
afterAll(() => tryLive('sand', false));

const key = ([x, y]: readonly [number, number]) => `${x},${y}`;
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Die Welt eines Seeds mit allen Paketen wie im Spiel (Gleis gebaut, Gang gegraben) samt der Wüste */
const worldFor = (seed: number) =>
  worldOf(seed, [...PACKS, BAHN_PACK, GRUBE_PACK, WOLKEN_PACK, LAVA_PACK, WALD_PACK, SAND_PACK], { ...DUG, ...BUILT });
/** Die geerbten Seeds (#217 Aufgabe 1) */
const INHERITED = [3714646503, 233, 37, 48, 56, 87]; // dazu 56: Schilf vor dem Sandtor (das Pendel zur Not darüber); 87: Felsen zu beiden Seiten vor der Platte (Halt eine Reihe näher)
const SEEDS = [...new Set([...seedsFor(seedRange(1, 20), SAMPLE_SEEDS), ...INHERITED])];
/**
 * Gemessene Länge der Fahrt aus der Grotte in Seed 233 (Felder; vorher, mit dem Traktor, 73,2 s): Weicht sie ab, ist
 * neu zu messen und hier einzutragen
 */
const GROTTE_233 = 158; // #217 Aufgabe 10: sein Platz rückte ans Grottenbett (vorher 162)

/**
 * Bildgrößen für „im Bild“ (Tablet quer und hoch, Handy hoch und quer) und der Rand zu den Bildkanten, unten mit Platz
 * für das Steuerkreuz. Ob Mulde und Kamel auch über der Tierleiste liegen (auf dem Handy hoch bricht sie in zwei Reihen
 * um und rückt über das Steuerkreuz, ihre Lage misst erst die Seite), prüft der Browser-Test (e2e/smoke.spec.ts, „Öffnung
 * der Wüste vom Bett …“) an der gezeichneten Leiste
 */
const FRAMES: readonly (readonly [string, readonly [number, number]])[] = [
  ['Tablet quer', [1024, 768]],
  ['Tablet hoch', [768, 1024]],
  ['Handy hoch', [390, 844]],
  ['Handy quer', [844, 390]],
];
/**
 * Wo das Kamel zur Not schräg hinter der Mulde steht (Seed → Betten): Gerade daneben hat es an keiner Lage der Mulde
 * Platz (Strecke, Torplatte, Höhe). Kommt einer dazu, ansehen, ob sein Kopf noch über der Mulde liegt
 */
const ASKEW: Readonly<Record<number, readonly string[]>> = {
  // der gemeinsame Halt der fünf Betten außer der Lichtung: rechts liegt der Sand zwei Stufen tiefer, links neben der
  // Mulde ein Baum, hinter ihr Blumen. Das Kamel steht schräg dahinter (in 3D zu ihr gedreht, in 2D trinkt es knapp daneben)
  3714646503: ['eis', 'hoehle', 'lava', 'wolken', 'wald'],
};
const EDGE = 24;
const BOTTOM = 120;
/**
 * Liegt Feld `c` (Höhe `up` über seinem Boden) in 2D im Bild, wenn die Kamera auf `cam` schaut (die Figur, die gießt)?
 * Dieselbe Projektion und derselbe Zoom wie die Spielseite (`frameProjection`, `zoomFor`)
 */
function inFrame2d(w: World, cam: Point, c: Point, up: number, width: number, height: number): boolean {
  const P = frameProjection(cam[0], cam[1], width, height, zoomFor(width));
  const z = w.cell(...c).h + up;
  return [P(c[0] + 0.5, c[1] + 0.5, z), P(c[0] + 0.5, c[1] + 0.5, w.cell(...c).h)].every(
    ([x, y]) => x > EDGE && x < width - EDGE && y > EDGE && y < height - BOTTOM,
  );
}

describe('Sandsegler: Wegsuche von jedem Bett (Fahrt der Öffnung, #217 Aufgabe 9)', () => {
  afterEach(() => forgetWorlds(1));

  it('wartet an den Betten aller Welten vor der Wüste, auch am Waldbett; am Wolkenbett am Fuß der Treppe', () => {
    expect(BEDS).toEqual(BED_ORDER.slice(0, BED_ORDER.indexOf('sand')));
    expect(BEDS).toContain('wald');
    expect(BEDS).not.toContain('sand');
    expect(HOLD_ROW).toBe(-(PLATE_ROW + HOLD_GAP)); // zwei Reihen vor der Torplatte
    expect(HOLD_NEAR).toBe(HOLD_ROW + 1); // zur Not eine Reihe davor, nie auf ihr
    const w = worldFor(1);
    expect(seatAt(w, 'wolken')).toEqual(footSeat(w));
    expect(seatAt(w, 'sand')).toBeNull();
  });

  it.each(SEEDS)(
    'Seed %i: von jedem Bett Platz und Fahrt, auf dem Boden, über keine Torplatte, mit Halt vor dem Sandtor',
    (seed) => {
      const w = worldFor(seed);
      const halt = seglerRoute(w)?.stops.home;
      expect(halt).toBeDefined();
      const g = w.gates.get('sand')!;
      const missing: string[] = [];
      const askew: string[] = [];
      for (const bett of BEDS) {
        const r = seglerTor(w, bett, halt);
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
        // Schritt für Schritt auf befahrbaren Feldern, höchstens eine Stufe, über keine Torplatte
        const road = torRoad(w, bett);
        const bad: string[] = [];
        r.path.forEach((p, i) => {
          if (!road.ok(...p)) bad.push(`nicht befahrbar ${key(p)}`);
          if (w.cell(...p).plate) bad.push(`Torplatte ${key(p)}`);
          const q = r.path[i - 1];
          if (q && (cheb(p, q) !== 1 || Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) !== 1)) bad.push(`Sprung ${i}`);
          if (q && Math.abs(road.h(...p) - road.h(...q)) > 1) bad.push(`Stufe ${i}`);
        });
        expect(bad, bett).toEqual([]);
        // nur durch die Welt des Betts, die Lichtung und die Wüste
        const realms = new Set(r.path.map((p) => w.realm(...p)));
        const allowed = new Set<RegionId>(['lichtung', 'sand', ...(bett === 'wolken' ? [] : [bett])]);
        expect(
          [...realms].filter((x) => !allowed.has(x)),
          bett,
        ).toEqual([]);
        expect(r.path.some(([x, y]) => w.cell(x, y).gate === 'sand')).toBe(true);
        // Halt vor dem Sandtor: auf seiner Spur neben der Torplatte, zwei Reihen vor ihr, nicht auf ihr
        const hold = holdOf(r)!;
        expect(hold).toBeGreaterThan(0);
        expect(hold).toBeLessThan(r.path.length - 1);
        const at = r.path[hold]!;
        const rows = seed === 87 ? [HOLD_NEAR] : [HOLD_ROW];
        expect(
          rows.flatMap((t) => [key(gateAt(g, t, 2)), key(gateAt(g, t, -2))]),
          bett,
        ).toContain(key(at));
        expect(w.cell(...at).plate).toBeUndefined();
        expect(w.realm(...at)).toBe('lichtung');
        // die drei Sandlöcher des Rituals: je ein anderes freies Feld, nicht auf der Strecke, keiner Torplatte, keinem Ding
        const cells = ritualCells(w, r)!;
        const holes = cells.holes;
        expect(new Set(holes.map(key)).size, bett).toBe(3);
        // Mulde und Kamel gleich neben dem Halt, das Kind steht dazwischen (Review nach Aufgabe 10: im Bild)
        expect(cheb(cells.stand, at), bett).toBe(1);
        expect(cheb(cells.mulde, at), bett).toBe(2);
        expect(cheb(cells.camel, at), bett).toBeLessThanOrEqual(3);
        expect(cells.camel[1], bett).toBeLessThanOrEqual(cells.mulde[1]); // nie davor: die Mulde bleibt zu sehen
        expect(standFree(w, cells.stand), bett).toBe(true);
        // das Kamel steht auf der Höhe der Mulde (es trinkt aus ihr), die Mulde höchstens eine Stufe neben dem Halt
        const hh = (c: Point) => standHeight(w, [], ...c)!;
        expect(hh(cells.camel), bett).toBe(hh(cells.mulde));
        // gleich neben der Mulde (in 2D schaut es nur in vier Richtungen: der Kopf liegt über der Mulde), schräg nur zur Not
        expect(cheb(cells.camel, cells.mulde), bett).toBe(1);
        if (cells.camel[0] !== cells.mulde[0] && cells.camel[1] !== cells.mulde[1]) askew.push(bett);
        expect(Math.abs(hh(cells.mulde) - hh(at)), bett).toBeLessThanOrEqual(1);
        for (const c of [cells.mulde, cells.camel]) {
          expect(holeFree(w, r, c), `${bett} ${key(c)}`).toBe(true);
          expect(r.on.has(key(c))).toBe(false);
        }
        const spots = [cells.stand, cells.mulde, cells.camel, ...holes].map(key);
        expect(new Set(spots).size, bett).toBe(spots.length);
        for (const [name, [width, height]] of FRAMES)
          for (const [what, c, up] of [
            ['Mulde', cells.mulde, 0],
            ['Kamel', cells.camel, 1.2],
          ] as const)
            expect(inFrame2d(w, cells.stand, c, up, width, height), `${bett} ${what} ${name}`).toBe(true);
        for (const h of holes) {
          expect(Number.isInteger(h[0]) && Number.isInteger(h[1]), bett).toBe(true);
          expect(holeFree(w, r, h), `${bett} ${key(h)}`).toBe(true);
          expect(r.on.has(key(h))).toBe(false);
          expect(w.cell(...h).plate).toBeUndefined();
        }
      }
      expect(missing).toEqual([]);
      expect(askew).toEqual(ASKEW[seed] ?? []);
    },
  );

  it('im Bild: Die Stichprobe hat das Sandtor in allen vier Lagen (Mulde und Kamel prüft jeder Seed oben)', () => {
    // die Lage der Tore ohne die Welt zu bauen (`gatePlaces`, dieselben wie `World.gates`): Die ganzen Welten aller Seeds
    // noch einmal zu bauen brauchte mit der Wüste (#217 Aufgabe 14) im tiefen Lauf auf dem Runner über 60 s
    const outs = new Set(SEEDS.map((seed) => key(gatePlaces(seed).get('sand')!.out)));
    expect([...outs].sort()).toEqual(['-1,0', '0,-1', '0,1', '1,0']);
  });

  it('Seed 3714646503: auch vom Höhlenbett (dort fand der Traktor keine Fahrt der Öffnung)', () => {
    const w = worldFor(3714646503);
    expect(seglerTor(w, 'hoehle', seglerRoute(w)?.stops.home)).toBeDefined();
  });

  it('Seed 233: die Fahrt aus der Grotte, gemessen (Länge und Dauer)', () => {
    const w = worldFor(233);
    const r = seglerTor(w, 'hoehle', seglerRoute(w)?.stops.home)!;
    expect(r.path.length).toBe(GROTTE_233);
    // bei 8 Feldern je s längs des Bogens gut 20 s, dazu der Halt vor dem Sandtor (Aufgabe 10)
    const s = emptyTicks(SEGLER_SPEC, r) / 10;
    expect(s).toBeGreaterThan(15);
    expect(s).toBeLessThan(60);
  });

  it('ohne Wüste oder ohne Halt in der Oase keine Fahrt', () => {
    const bare: World = worldOf(1, [...PACKS, WOLKEN_PACK, LAVA_PACK, WALD_PACK]);
    expect(seglerTor(bare, 'lichtung', [0, 0])).toBeUndefined();
    expect(seglerTor(worldFor(1), 'lichtung', undefined)).toBeUndefined();
  });
});
