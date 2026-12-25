// Garten oben von innen (#255 X1a „Pläne mit Prüfungen“): die vier Zonen als Text-Pläne, geprüft mit den neutralen
// Prüfungen aus mitwachsen-inside.ts wie die Etagen der Pyramide, dazu was nur Geheimorte nach der Pyramide verlangen
// (Hub-Seite „Geheimorte für alle Welten“): höchstens 30 Schritte zum Übergang zurück, Rampen je eine Stufe hoch, das
// nächste Ziel vom Eingang jeder Zone in Sicht, 2 000 bis 3 000 begehbare Felder, kein Bett drinnen, ein Geheimweg.
// Plan: docs/games/garten-oben.md
import { describe, expect, it } from 'vitest';
import { FAR_SIZE, FAR_SLOTS } from '../../../../data/games/mitwachsen-geheimorte';
import type { Cell } from '../../mitwachsen-cell';
import { farSlot } from '../../mitwachsen-ferne';
import {
  BED,
  buildInside,
  fitProblems,
  floorSize,
  levelAt,
  levelProblems,
  narrowSpots,
  planAt,
  pockets,
  reachInFloor,
  stairLanding,
  stairProblems,
  stepsFrom,
  wayBack,
  type FloorCell,
  type InsideFloor,
} from '../../mitwachsen-inside';
import { inSight, planArea, rampProblems } from '../../mitwachsen-inside-zonen';
import type { InsideDoor } from '../../mitwachsen-pack-types';
import {
  FINDS,
  GARTEN,
  GARTEN_DOOR,
  GARTEN_KORB,
  GARTEN_PLACE,
  GARTEN_PLANS,
  GARTEN_STAIRS,
  GARTEN_ZONES,
  GLASHAUS,
  GOALS,
  LOW_WALL,
  MOOSSTUFEN,
  PLAN_LIMITS,
  WALK,
  WURZELTUNNEL,
  ZONE_GAP,
} from './mitwachsen-garten';

const walk = (ch: string) => WALK.has(ch);
const goal = (ch: string) => GOALS.has(ch);
/**
 * Alle Zeichen der Pläne: Wand, Boden, Tür, Treppen, Räume 1–9, Funde, Korb und das Feste (niedrige Mauer, Hügel,
 * Lichtfänger, Blume, Teich)
 */
const KNOWN = new Set([...WALK, '#', LOW_WALL, 'h', 'L', 'O', '~']);
const parse = (k: string) => k.split(',').map(Number) as [number, number];
/** Begehbare Felder einer Zone als "c,r" (Reihe von unten) */
const walkables = (f: InsideFloor) => {
  const { w, h } = floorSize(f);
  const out: string[] = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (walk(planAt(f, c, r))) out.push(`${c},${r}`);
  return out;
};
/** Felder eines Zeichens als [c, r] (Reihe von unten) */
const cellsOf = (f: InsideFloor, ch: string): FloorCell[] =>
  walkables(f)
    .concat(solids(f))
    .filter((k) => planAt(f, ...parse(k)) === ch)
    .map(parse);
const solids = (f: InsideFloor) => {
  const { w, h } = floorSize(f);
  const out: string[] = [];
  for (let r = 0; r < h; r++)
    for (let c = 0; c < w; c++) if (!walk(planAt(f, c, r)) && planAt(f, c, r) !== '#') out.push(`${c},${r}`);
  return out;
};
const NEAR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
/** Wie breit der Weg an einem begehbaren Feld ist: das Kürzere aus der Reihe quer und der Spalte längs, die es trägt */
const widthAt = (f: InsideFloor, c: number, r: number) => {
  const run = (dc: number, dr: number) => {
    let n = 0;
    while (walk(planAt(f, c + dc * (n + 1), r + dr * (n + 1)))) n++;
    return n;
  };
  return Math.min(1 + run(1, 0) + run(-1, 0), 1 + run(0, 1) + run(0, -1));
};
/** Ein kürzester Weg in der Zone von Feld `from` zum Zeichen `to`, Feld für Feld (Breitensuche rückwärts) */
const shortestWay = (f: InsideFloor, from: FloorCell, to: string): FloorCell[] => {
  const steps = stepsFrom(f, (ch) => ch === to, walk);
  const way: FloorCell[] = [from];
  for (let here = from; steps.get(here.join(','))! > 0;) {
    const n = steps.get(here.join(','))!;
    here = NEAR.map(([dc, dr]) => [here[0] + dc, here[1] + dr] as FloorCell).find(
      (k) => steps.get(k.join(',')) === n - 1,
    )!;
    way.push(here);
  }
  return way;
};
const back = (f: InsideFloor) => wayBack(f.id, GARTEN_STAIRS, GARTEN_DOOR)!;
/** Schritte in der Zone vom Weg zurück (Tür oder Treppe hinab) */
const stepsBack = (f: InsideFloor) => stepsFrom(f, (ch) => ch === back(f), walk);
/** Die Ankunft in einer Zone: der Absatz vor dem Weg zurück (vor der Tür, am Fuß der Treppe) */
const arrival = (f: InsideFloor) => stairLanding(f, back(f), walk);
/** Das Ziel vorn in einer Zone: die Treppe hinauf, im Garten die Sonnenblume */
const ahead = (f: InsideFloor) => GARTEN_STAIRS.find((s) => s.floors[0] === f.id)?.ch ?? 'O';

describe('Garten oben: vier Zonen (#255 X1a)', () => {
  it('vier Zonen in der Größe ihres Platzes, ringsum Wand, nur bekannte Zeichen; sie passen mit Abstand in den Platz weit weg', () => {
    expect(GARTEN_PLANS.map((f) => f.id)).toEqual(['wurzeltunnel', 'moosstufen', 'glashaus', 'garten']);
    for (const f of GARTEN_PLANS) {
      const z = GARTEN_ZONES[f.id as keyof typeof GARTEN_ZONES];
      expect(floorSize(f)).toEqual({ w: z.w, h: z.h });
      expect(f.at).toEqual(z.at);
      const { w, h } = floorSize(f);
      for (let c = 0; c < w; c++) expect([planAt(f, c, 0), planAt(f, c, h - 1)]).toEqual(['#', '#']);
      for (let r = 0; r < h; r++) expect([planAt(f, 0, r), planAt(f, w - 1, r)]).toEqual(['#', '#']);
      expect([...f.rows.join('')].filter((ch) => !KNOWN.has(ch))).toEqual([]);
    }
    const area = { x0: 0, y0: 0, x1: FAR_SIZE.w - 1, y1: FAR_SIZE.h - 1 };
    expect(fitProblems(area, GARTEN_PLANS, ZONE_GAP)).toEqual([]);
  });

  it('zusammen 2 000 bis 3 000 begehbare Felder (XL wie die Pyramide), jede Zone mindestens 350', () => {
    const sizes = GARTEN_PLANS.map((f) => planArea(f, walk));
    const total = sizes.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(PLAN_LIMITS.size[0]);
    expect(total).toBeLessThanOrEqual(PLAN_LIMITS.size[1]);
    expect(sizes).toEqual([356, 534, 371, 907]); // gemessen; ändert sich ein Plan, hier mitziehen
    for (const n of sizes) expect(n).toBeGreaterThanOrEqual(350);
  });

  for (const f of GARTEN_PLANS)
    it(`${f.id}: alles zu Fuß erreichbar, Gänge mindestens 2 breit, höchstens 30 Schritte zum Übergang zurück`, () => {
      const all = walkables(f);
      const start = all.find((k) => planAt(f, ...parse(k)) === back(f))!;
      expect(reachInFloor(f, parse(start), walk).size).toBe(all.length);
      expect(narrowSpots(f, walk)).toEqual([]);
      const steps = stepsBack(f);
      expect(steps.size).toBe(all.length);
      expect(Math.max(...steps.values())).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
    });

  for (const f of GARTEN_PLANS)
    it(`${f.id}: Höhen bis 3, Rampen je eine Stufe hoch; Sackgassen höchstens 6 Felder, jede ist ein Nebenraum mit Fund`, () => {
      expect(levelProblems(f, walk, PLAN_LIMITS.level)).toEqual([]);
      expect(rampProblems(f, walk)).toEqual([]);
      for (const p of pockets(f, walk, goal)) {
        expect(p.depth).toBeLessThanOrEqual(PLAN_LIMITS.deadEnd);
        expect(p.cells.some((k) => planAt(f, ...parse(k)) in FINDS)).toBe(true);
      }
    });

  it('je Zone 1 bis 3 genau ein Nebenraum mit Fund am Ende einer Sackgasse: Tropfquelle, Pilzecke, Tropfi-Teich; der Garten hat keinen', () => {
    const found = GARTEN_PLANS.map((f) => Object.keys(FINDS).filter((ch) => cellsOf(f, ch).length));
    expect(found).toEqual([['Q'], ['P'], ['C'], []]);
    for (const f of GARTEN_PLANS)
      for (const ch of Object.keys(FINDS))
        for (const [c, r] of cellsOf(f, ch)) {
          expect(cellsOf(f, ch)).toHaveLength(1);
          expect(pockets(f, walk, goal).some((p) => p.cells.includes(`${c},${r}`))).toBe(true);
        }
  });

  it('Wurzeltreppen: Tunnel–Moosstufen (U), Moosstufen–Glashaus (V), Glashaus–Garten (W), je 2 breit mit Absatz; es geht Zone für Zone hinauf', () => {
    expect(stairProblems(GARTEN_PLANS, GARTEN_STAIRS, GARTEN_DOOR, walk)).toEqual([]);
    expect(GARTEN_STAIRS.map((s) => s.floors)).toEqual([
      ['wurzeltunnel', 'moosstufen'],
      ['moosstufen', 'glashaus'],
      ['glashaus', 'garten'],
    ]);
    for (const f of GARTEN_PLANS) expect(arrival(f).length).toBeGreaterThanOrEqual(2);
  });

  it('der Hauptweg 1 bis 9: jeder Raum einmal, in der Reihe der Zonen, in jeder Zone weiter weg vom Übergang zurück', () => {
    const rooms = GARTEN_PLANS.map((f) => [...'123456789'].filter((ch) => cellsOf(f, ch).length));
    expect(rooms).toEqual([['1', '2', '3'], ['4', '5', '6'], ['7', '8'], ['9']]);
    for (const f of GARTEN_PLANS) {
      const steps = stepsBack(f);
      const far = [...'123456789']
        .filter((ch) => cellsOf(f, ch).length)
        .map((ch) => {
          expect(cellsOf(f, ch)).toHaveLength(1);
          return steps.get(cellsOf(f, ch)[0]!.join(','))!;
        });
      expect(far).toEqual([...far].sort((a, b) => a - b));
    }
  });

  it('das nächste Ziel ist vom Eingang jeder Zone in Sicht: die Treppe hinauf, im Garten die Sonnenblume', () => {
    for (const f of GARTEN_PLANS) {
      const to = cellsOf(f, ahead(f));
      expect(to.length).toBeGreaterThanOrEqual(2);
      for (const from of arrival(f)) expect(to.some((t) => inSight(f, from, t, walk))).toBe(true);
    }
  });
});

describe('Garten oben: Bett, Tür und Raus (#255 X1a)', () => {
  /** Eine Tür draußen in der Grotte, irgendwo (2 breit, die Reihe davor); wo sie steht, kommt mit Schritt b */
  const DOOR: InsideDoor = {
    door: [40, 30],
    gate: [
      [40, 30],
      [41, 30],
    ],
    porch: [
      [40, 31],
      [41, 31],
    ],
    open: () => true,
  };
  const STONE: Cell = { h: 3, ground: 'stone', deco: null, region: 'border', solid: true };
  const FLOOR: Cell = { h: 1, ground: 'stone', deco: null, region: 'hoehle', solid: false };
  const look = (bed: 'drinnen' | 'draussen') => ({
    fill: STONE,
    cellOf: (ch: string, level: number) => (walk(ch) ? { ...FLOOR, h: 1 + level } : { ...STONE, h: 3 + level }),
    walk,
    gap: ZONE_GAP,
    door: GARTEN_DOOR.ch,
    stairs: GARTEN_STAIRS,
    bed,
  });

  it('kein Bett drinnen: Das Höhlenbett unten ist das Bett (`bed: draussen`); gebaut in den Platz weit weg, mit Bett drinnen wäre es falsch', () => {
    expect(GARTEN_PLANS.some((f) => f.rows.join('').includes(BED))).toBe(false);
    const map = new Map<string, Cell>();
    const built = buildInside(farSlot('garten', DOOR), GARTEN_PLANS, map, look('draussen'));
    expect(built.bed).toBeUndefined();
    expect(map.size).toBe(FAR_SIZE.w * FAR_SIZE.h);
    const a = FAR_SLOTS.garten.area;
    expect([...map.keys()].map(parse).every(([x, y]) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1)).toBe(true);
    expect(built.way?.gate).toEqual(DOOR.gate); // hinein geht es draußen in der Grotte
    expect(built.way?.stairs.size).toBe(2 * 2 * GARTEN_STAIRS.length); // jede Wurzeltreppe in beide Richtungen
    expect(() => buildInside(farSlot('garten', DOOR), GARTEN_PLANS, new Map(), look('drinnen'))).toThrow(/Betten/);
  });

  it('die Tür: nur im Wurzeltunnel, 2 Felder nebeneinander am Rand, davor die Halle (1) wenige Schritte weit', () => {
    const doors = GARTEN_PLANS.map((f) => cellsOf(f, 'T').length);
    expect(doors).toEqual([2, 0, 0, 0]);
    const [a, b] = cellsOf(WURZELTUNNEL, 'T');
    expect(a![1]).toBe(b![1]);
    expect(Math.abs(a![0] - b![0])).toBe(1);
    expect(planAt(WURZELTUNNEL, a![0], a![1] - 1)).toBe('#'); // dahinter nur Wand: die Wurzeltreppe hinab
    expect(stairLanding(WURZELTUNNEL, 'T', walk).filter(([, r]) => r === a![1] + 1)).toHaveLength(2);
    expect(stepsBack(WURZELTUNNEL).get(cellsOf(WURZELTUNNEL, '1')[0]!.join(','))).toBeLessThanOrEqual(8);
  });

  it('raus geht von überall: jede Zone hängt über ihre Wurzeltreppe zurück an der Tür, der Weg drinnen kennt sie', () => {
    const built = buildInside(farSlot('garten', DOOR), GARTEN_PLANS, new Map(), look('draussen'));
    expect(built.way?.inner).toHaveLength(2);
    expect(built.way?.landing).toHaveLength(2);
    expect(GARTEN_PLACE.floors).toBe(GARTEN_PLANS);
    expect(GARTEN_PLACE.door).toBe(GARTEN_DOOR);
    for (const f of GARTEN_PLANS)
      expect(back(f)).toBe(f.id === 'wurzeltunnel' ? 'T' : GARTEN_STAIRS.find((s) => s.floors[1] === f.id)!.ch);
  });
});

describe('Garten oben: der Geheimweg, Toks Korb-Aufzug (#255 X1a)', () => {
  const korb = cellsOf(GARTEN, GARTEN_KORB.ch);
  /** Die begehbaren Nachbarn eines Felds des Korbs, die selbst kein Korb sind */
  const before = ([c, r]: FloorCell) =>
    NEAR.map(([dc, dr]) => [c + dc, r + dr] as [number, number]).filter(
      ([nc, nr]) => walk(planAt(GARTEN, nc, nr)) && planAt(GARTEN, nc, nr) !== GARTEN_KORB.ch,
    );
  /** Die Reihe vor dem Korb: je Feld des Korbs sein einziger begehbarer Nachbar */
  const front = korb.map((k) => before(k)[0]!);

  it('genau einer, im Garten (dem Schlussraum mit der 9): zwei Felder nebeneinander in einer Nische am Rand', () => {
    expect(GARTEN_PLANS.map((f) => cellsOf(f, 'K').length)).toEqual([0, 0, 0, 2]);
    expect(GARTEN_KORB.floor).toBe(GARTEN.id);
    expect(cellsOf(GARTEN, '9')).toHaveLength(1);
    const [a, b] = korb;
    expect(Math.abs(a![0] - b![0]) + Math.abs(a![1] - b![1])).toBe(1);
    for (const k of korb) expect(before(k)).toHaveLength(1); // eine Nische: nur von vorn hinein
  });

  it('nie nötig: ohne den Korb ist im Garten alles zu Fuß erreichbar; vom Absatz der Treppe höchstens 30 Schritte', () => {
    const noKorb = (ch: string) => walk(ch) && ch !== 'K';
    const start = arrival(GARTEN)[0]!;
    expect(reachInFloor(GARTEN, start, noKorb).size).toBe(walkables(GARTEN).length - korb.length);
    for (const k of korb) expect(stepsBack(GARTEN).get(k.join(','))).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
  });

  it('zurück Richtung Eingang: Er sinkt ans Bett draußen an der Tür und spart den ganzen Weg durch die Zonen (über 80 Schritte)', () => {
    expect(GARTEN_KORB.to).toBe('bett');
    // zu Fuß: vom Korb zur Treppe hinab, in jeder Zone darunter vom Absatz der Treppe hinauf zur Treppe hinab, bis zur Tür
    let walkBack = Math.min(...korb.map((k) => stepsBack(GARTEN).get(k.join(','))!));
    for (const f of GARTEN_PLANS.slice(0, -1)) {
      const steps = stepsBack(f);
      walkBack += Math.min(...stairLanding(f, ahead(f), walk).map((k) => steps.get(k.join(','))!));
    }
    expect(walkBack).toBeGreaterThan(80);
  });

  it('daneben Platz für den Wegweiser mit dem Bett (#255 K3): ein Feld Boden gleich neben der Reihe vor dem Korb', () => {
    const [a, b] = [front[0]!, front.at(-1)!];
    const along = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
    const spots = [
      [a[0] - along[0]!, a[1] - along[1]!],
      [b[0] + along[0]!, b[1] + along[1]!],
    ] as const;
    expect(spots.some(([c, r]) => planAt(GARTEN, c, r) === '.')).toBe(true);
  });
});

describe('Garten oben: Plätze der Wesen und der Geschichte (#255 X1a)', () => {
  /** Hat das feste Feld [c, r] einen begehbaren Nachbarn (dort steht Jonas zum Gießen, Drehen, Anschauen)? */
  const reachable = (f: InsideFloor, [c, r]: FloorCell) => NEAR.some(([dc, dr]) => walk(planAt(f, c + dc, r + dr)));

  it('Moosstufen: drei Stufen auf Höhe 0, 1 und 2, auf jeder mindestens zwei Erdhügel mit Knospis; dazwischen nur durch die Öffnung', () => {
    const hills = cellsOf(MOOSSTUFEN, 'h');
    const byLevel = [0, 1, 2].map((l) => hills.filter(([c, r]) => levelAt(MOOSSTUFEN, c, r) === l).length);
    for (const n of byLevel) expect(n).toBeGreaterThanOrEqual(2);
    expect(byLevel.reduce((x, y) => x + y)).toBe(hills.length);
    for (const h of hills) expect(reachable(MOOSSTUFEN, h)).toBe(true);
    const levels = new Set(walkables(MOOSSTUFEN).map((k) => levelAt(MOOSSTUFEN, ...parse(k))));
    expect([...levels].sort()).toEqual([0, 1, 2]);
    // Mauer an jeder Kante: Stufen wechseln nur in den beiden Öffnungen (je 4 Felder breit)
    const steps = walkables(MOOSSTUFEN).filter((k) => {
      const [c, r] = parse(k);
      return walk(planAt(MOOSSTUFEN, c, r - 1)) && levelAt(MOOSSTUFEN, c, r - 1) !== levelAt(MOOSSTUFEN, c, r);
    });
    expect(steps).toHaveLength(8);
  });

  it('Moosstufen: jede Kante zwischen zwei Stufen ist eine Öffnung oder eine niedrige Mauer, nie eine volle Wand', () => {
    const { w, h } = floorSize(MOOSSTUFEN);
    const edges: { ch: string; at: string }[] = [];
    for (let r = 1; r < h - 1; r++)
      for (let c = 1; c < w - 1; c++)
        for (const [dc, dr] of [NEAR[0], NEAR[2]]) {
          const [a, b] = [
            [c - dc, r - dr],
            [c + dc, r + dr],
          ] as const;
          const ch = planAt(MOOSSTUFEN, c, r);
          if (walk(ch) || !walk(planAt(MOOSSTUFEN, ...a)) || !walk(planAt(MOOSSTUFEN, ...b))) continue;
          if (levelAt(MOOSSTUFEN, ...a) !== levelAt(MOOSSTUFEN, ...b)) edges.push({ ch, at: `${c},${r}` });
        }
    expect(edges.length).toBeGreaterThan(0);
    expect(edges.filter((e) => e.ch !== LOW_WALL)).toEqual([]);
    // die beiden Mauern zwischen den Stufen, je unterbrochen von der Öffnung (4 Felder) in der Mitte
    const rows = new Set(cellsOf(MOOSSTUFEN, LOW_WALL).map(([, r]) => r));
    expect(rows.size).toBe(2);
    for (const r of rows) {
      const line = [...MOOSSTUFEN.rows[MOOSSTUFEN.rows.length - 1 - r]!];
      const from = line.indexOf(LOW_WALL);
      expect(line.slice(from, line.lastIndexOf(LOW_WALL) + 1).join('')).toMatch(/^m+\.{4}m+$/);
    }
    // nur dort: sonst nirgends eine niedrige Mauer
    expect(GARTEN_PLANS.filter((f) => f !== MOOSSTUFEN).flatMap((f) => cellsOf(f, LOW_WALL))).toEqual([]);
  });

  it('Wurzeltunnel: eine Folge aus Gängen und Räumen, Tunnel (2) und Kristallgang (3) sind Gänge von 2 bis 3 Feldern Breite', () => {
    const [one] = cellsOf(WURZELTUNNEL, '1');
    const way = shortestWay(WURZELTUNNEL, one!, 'U');
    const narrow = way.map(([c, r]) => widthAt(WURZELTUNNEL, c, r) <= 3);
    for (const [c, r] of way) expect(widthAt(WURZELTUNNEL, c, r)).toBeGreaterThanOrEqual(2);
    let longest = 0;
    for (let i = 0, run = 0; i < narrow.length; i++) longest = Math.max(longest, (run = narrow[i] ? run + 1 : 0));
    expect(longest).toBeGreaterThanOrEqual(12); // über viele Felder am Stück ein Gang
    for (const ch of ['2', '3']) expect(widthAt(WURZELTUNNEL, ...cellsOf(WURZELTUNNEL, ch)[0]!)).toBeLessThanOrEqual(3);
    // der Gang versetzt sich mindestens zweimal um ein Feld (Hub-Seite: „mit leichtem Versatz“)
    const sides = way
      .filter(([c, r]) => widthAt(WURZELTUNNEL, c, r) <= 3)
      .map(([c, r]) => {
        let x = c;
        while (walk(planAt(WURZELTUNNEL, x - 1, r))) x--;
        return x;
      });
    expect(sides.filter((x, i) => i > 0 && x !== sides[i - 1]).length).toBeGreaterThanOrEqual(2);
  });

  it('Wurzeltunnel: sanft bergauf von der Tür (0) bis zum Kristallgang (3); Glashaus: der Aufgang eine Stufe in den Saal; Garten eben', () => {
    const top = (f: InsideFloor) => Math.max(...walkables(f).map((k) => levelAt(f, ...parse(k))));
    expect([WURZELTUNNEL, MOOSSTUFEN, GLASHAUS, GARTEN].map(top)).toEqual([3, 2, 1, 0]);
    const [t] = cellsOf(WURZELTUNNEL, 'T');
    const [u] = cellsOf(WURZELTUNNEL, 'U');
    expect([levelAt(WURZELTUNNEL, ...t!), levelAt(WURZELTUNNEL, ...u!)]).toEqual([0, 3]);
    expect(levelAt(GLASHAUS, ...cellsOf(GLASHAUS, '8')[0]!)).toBe(1);
  });

  it('Glashaus: drei Lichtfänger im Saal, der Teich der Tropfis gleich neben dem Fund C; Garten: die Sonnenblume 2 × 2 hinten', () => {
    const catchers = cellsOf(GLASHAUS, 'L');
    expect(catchers).toHaveLength(3);
    for (const l of catchers) expect(reachable(GLASHAUS, l)).toBe(true);
    const [c] = cellsOf(GLASHAUS, 'C');
    expect(NEAR.some(([dc, dr]) => planAt(GLASHAUS, c![0] + dc, c![1] + dr) === '~')).toBe(true);
    const sun = cellsOf(GARTEN, 'O');
    expect(sun).toHaveLength(4);
    const [w] = cellsOf(GARTEN, 'W');
    expect(sun.every(([, r]) => r > w![1])).toBe(true); // hinten, nördlich der Ankunft
    expect(sun.some((s) => reachable(GARTEN, s))).toBe(true);
  });
});
