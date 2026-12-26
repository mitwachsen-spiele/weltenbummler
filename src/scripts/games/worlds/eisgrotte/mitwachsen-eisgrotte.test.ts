// Die Eisgrotte von innen (#255 X3a „Pläne mit Prüfungen“): die vier Zonen als Text-Pläne, geprüft mit den neutralen
// Prüfungen aus mitwachsen-inside.ts und mitwachsen-inside-zonen.ts wie die Zonen des Gartens oben, dazu was die
// Hub-Seite „Geheimorte für alle Welten“ für die Eisgrotte verlangt: höchstens 30 Schritte zum Übergang zurück, Rampen
// je eine Stufe hoch, Ecken nur als leichter Versatz, das nächste Ziel vom Eingang jeder Zone in Sicht, 2 000 bis 3 000
// begehbare Felder, die Iglu-Bettkammer gleich hinter dem Spalt, acht Fenster, ein Geheimweg zurück zur Bettkammer.
// Plan: docs/games/eisgrotte.md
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
  EIS,
  EISGANG,
  EISGROTTE_DOOR,
  EISGROTTE_PLACE,
  EISGROTTE_PLANS,
  EISGROTTE_STAIRS,
  EISGROTTE_ZONES,
  EISSEE,
  FENSTER,
  FINDS,
  FIXED,
  FLOCKE,
  FLOCKENSAAL,
  GOALS,
  KLANGHALLE,
  PLAN_LIMITS,
  SCHMELZ,
  SCHMELZWAND,
  SPIEGEL,
  WALK,
  ZAPFEN,
  ZONE_GAP,
} from './mitwachsen-eisgrotte';

/** Für die Prüfungen der Pläne ist das Bett fest wie in der gebauten Welt: Es darf keinen Gang verengen (wie in der Pyramide) */
const walk = (ch: string) => ch !== BED && WALK.has(ch);
/** Für die Sackgassen zählt das Bett als Ziel (`GOALS`), darum steht es dort mit auf dem Weg */
const walkBed = (ch: string) => WALK.has(ch);
const goal = (ch: string) => GOALS.has(ch);
/** Alle Zeichen der Pläne: Wand, alles Begehbare und das Feste */
const KNOWN = new Set([...WALK, '#', ...FIXED]);
const parse = (k: string) => k.split(',').map(Number) as [number, number];
const NEAR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
/** Alle Felder einer Zone als [c, r] (Reihe von unten), auf die `keep` passt */
const cellsWhere = (f: InsideFloor, keep: (ch: string) => boolean): FloorCell[] => {
  const { w, h } = floorSize(f);
  const out: FloorCell[] = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (keep(planAt(f, c, r))) out.push([c, r]);
  return out;
};
/** Felder eines Zeichens als [c, r] (Reihe von unten) */
const cellsOf = (f: InsideFloor, ch: string) => cellsWhere(f, (x) => x === ch);
const walkables = (f: InsideFloor) => cellsWhere(f, walk);
/** Vom Text (Spalte, Zeile von oben, wie in `GeheimPlan`) in die Reihe von unten */
const fromText = (f: InsideFloor, [c, r]: readonly [number, number]): FloorCell => [c, f.rows.length - 1 - r];
const floorById = (id: string) => EISGROTTE_PLANS.find((f) => f.id === id)!;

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
/** Wie breit der Weg an einem begehbaren Feld ist: das Kürzere aus der Reihe quer und der Spalte längs, die es trägt */
const widthAt = (f: InsideFloor, c: number, r: number) => {
  const run = (dc: number, dr: number) => {
    let n = 0;
    while (walk(planAt(f, c + dc * (n + 1), r + dr * (n + 1)))) n++;
    return n;
  };
  return Math.min(1 + run(1, 0) + run(-1, 0), 1 + run(0, 1) + run(0, -1));
};
const back = (f: InsideFloor) => wayBack(f.id, EISGROTTE_STAIRS, EISGROTTE_DOOR)!;
/** Schritte in der Zone vom Weg zurück (Tür oder Treppe hinauf) */
const stepsBack = (f: InsideFloor) => stepsFrom(f, (ch) => ch === back(f), walk);
/** Die Ankunft in einer Zone: der Absatz vor dem Weg zurück (vor der Tür, am Fuß der Treppe) */
const arrival = (f: InsideFloor) => stairLanding(f, back(f), walk);
/** Das Ziel vorn in einer Zone: die Treppe tiefer hinein, im Flockensaal die große Flocke */
const ahead = (f: InsideFloor) => EISGROTTE_STAIRS.find((s) => s.floors[0] === f.id)?.ch ?? FLOCKE;
/** Hat das feste Feld [c, r] einen begehbaren Nachbarn (dort steht Jonas zum Anschauen, Freipusten)? */
const frontOf = (f: InsideFloor, [c, r]: FloorCell) =>
  NEAR.map(([dc, dr]) => [c + dc, r + dr] as FloorCell).filter(([nc, nr]) => walk(planAt(f, nc, nr)));
/** Zusammenhängende Stücke (vier Nachbarn) der Felder `cells` */
const groups = (cells: readonly FloorCell[]): FloorCell[][] => {
  const left = new Set(cells.map((k) => k.join(',')));
  const out: FloorCell[][] = [];
  for (const k of cells) {
    if (!left.delete(k.join(','))) continue;
    const group: FloorCell[] = [k];
    for (let i = 0; i < group.length; i++)
      for (const [dc, dr] of NEAR) {
        const n: FloorCell = [group[i]![0] + dc, group[i]![1] + dr];
        if (left.delete(n.join(','))) group.push(n);
      }
    out.push(group);
  }
  return out;
};

describe('Eisgrotte: vier Zonen (#255 X3a)', () => {
  it('vier Zonen in der Größe ihres Platzes, ringsum Wand, nur bekannte Zeichen; sie passen mit Abstand in den Platz weit weg', () => {
    expect(EISGROTTE_PLANS.map((f) => f.id)).toEqual(['eisgang', 'klanghalle', 'eissee', 'flockensaal']);
    for (const f of EISGROTTE_PLANS) {
      const z = EISGROTTE_ZONES[f.id as keyof typeof EISGROTTE_ZONES];
      expect(floorSize(f)).toEqual({ w: z.w, h: z.h });
      expect(f.at).toEqual(z.at);
      const { w, h } = floorSize(f);
      for (let c = 0; c < w; c++) expect([planAt(f, c, 0), planAt(f, c, h - 1)]).toEqual(['#', '#']);
      for (let r = 0; r < h; r++) expect([planAt(f, 0, r), planAt(f, w - 1, r)]).toEqual(['#', '#']);
      expect([...f.rows.join('')].filter((ch) => !KNOWN.has(ch))).toEqual([]);
    }
    const area = { x0: 0, y0: 0, x1: FAR_SIZE.w - 1, y1: FAR_SIZE.h - 1 };
    expect(fitProblems(area, EISGROTTE_PLANS, ZONE_GAP)).toEqual([]);
  });

  it('zusammen 2 000 bis 3 000 begehbare Felder (XL wie die Pyramide), jede Zone mindestens 350', () => {
    const sizes = EISGROTTE_PLANS.map((f) => planArea(f, walk));
    const total = sizes.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(PLAN_LIMITS.size[0]);
    expect(total).toBeLessThanOrEqual(PLAN_LIMITS.size[1]);
    expect(sizes).toEqual([364, 488, 429, 871]); // gemessen; ändert sich ein Plan, hier mitziehen
    for (const n of sizes) expect(n).toBeGreaterThanOrEqual(350);
  });

  for (const f of EISGROTTE_PLANS)
    it(`${f.id}: alles zu Fuß erreichbar, Gänge mindestens 2 breit, höchstens 30 Schritte zum Übergang zurück`, () => {
      const all = walkables(f);
      const start = all.find(([c, r]) => planAt(f, c, r) === back(f))!;
      expect(reachInFloor(f, start, walk).size).toBe(all.length);
      expect(narrowSpots(f, walk)).toEqual([]);
      const steps = stepsBack(f);
      expect(steps.size).toBe(all.length);
      expect(Math.max(...steps.values())).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
    });

  for (const f of EISGROTTE_PLANS)
    it(`${f.id}: Höhen bis 2, Rampen je eine Stufe hoch; Sackgassen höchstens 6 Felder, jede ist ein Nebenraum mit Fund`, () => {
      expect(levelProblems(f, walk, PLAN_LIMITS.level)).toEqual([]);
      expect(rampProblems(f, walk)).toEqual([]);
      for (const p of pockets(f, walkBed, goal)) {
        expect(p.depth).toBeLessThanOrEqual(PLAN_LIMITS.deadEnd);
        expect(p.cells.some((k) => planAt(f, ...parse(k)) in FINDS)).toBe(true);
      }
    });

  it('fünf Nebenräume mit Fund am Ende einer Sackgasse: Spiegel-Nische im Eisgang, Schal und Silberfisch in der Halle, Schlitten und Kinderzimmer am See', () => {
    const found = EISGROTTE_PLANS.map((f) => Object.keys(FINDS).filter((ch) => cellsOf(f, ch).length));
    expect(found).toEqual([['S'], ['C', 'D'], ['E', 'K'], []]);
    for (const f of EISGROTTE_PLANS)
      for (const ch of Object.keys(FINDS))
        for (const [c, r] of cellsOf(f, ch)) {
          expect(cellsOf(f, ch)).toHaveLength(1);
          expect(pockets(f, walkBed, goal).some((p) => p.cells.includes(`${c},${r}`))).toBe(true);
        }
  });

  it('Eistreppen: Eisgang–Halle (U), Halle–Eissee (V), Eissee–Flockensaal (W), je 2 breit mit Absatz; Zone für Zone tiefer hinein', () => {
    expect(stairProblems(EISGROTTE_PLANS, EISGROTTE_STAIRS, EISGROTTE_DOOR, walk)).toEqual([]);
    expect(EISGROTTE_STAIRS.map((s) => s.floors)).toEqual([
      ['eisgang', 'klanghalle'],
      ['klanghalle', 'eissee'],
      ['eissee', 'flockensaal'],
    ]);
    for (const f of EISGROTTE_PLANS) expect(arrival(f).length).toBeGreaterThanOrEqual(2);
  });

  it('tiefer in den Berg: in jeder Zone geht es vom Übergang zurück zum Ziel vorn nur hinab oder eben, je eine Stufe', () => {
    const levelOf = (f: InsideFloor, ch: string) => levelAt(f, ...cellsOf(f, ch)[0]!);
    const drops = EISGROTTE_PLANS.map(
      (f) => levelOf(f, back(f)) - levelOf(f, ahead(f) === FLOCKE ? back(f) : ahead(f)),
    );
    expect(drops).toEqual([1, 1, 2, 0]);
    for (const f of EISGROTTE_PLANS) {
      const way = shortestWay(f, arrival(f)[0]!, ahead(f) === FLOCKE ? '9' : ahead(f));
      const levels = way.map(([c, r]) => levelAt(f, c, r));
      for (let i = 1; i < levels.length; i++) expect(levels[i]!).toBeLessThanOrEqual(levels[i - 1]!);
    }
  });

  it('der Hauptweg 1 bis 9: jeder Raum einmal, in der Reihe der Zonen, in jeder Zone weiter weg vom Übergang zurück', () => {
    const rooms = EISGROTTE_PLANS.map((f) => [...'123456789'].filter((ch) => cellsOf(f, ch).length));
    expect(rooms).toEqual([['1', '2', '3'], ['4', '5'], ['6', '7', '8'], ['9']]);
    for (const f of EISGROTTE_PLANS) {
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

  it('das nächste Ziel ist vom Eingang jeder Zone in Sicht: die Treppe tiefer hinein, im Flockensaal die große Flocke', () => {
    for (const f of EISGROTTE_PLANS) {
      const to = cellsOf(f, ahead(f));
      expect(to.length).toBeGreaterThanOrEqual(2);
      for (const from of arrival(f)) expect(to.some((t) => inSight(f, from, t, walk))).toBe(true);
    }
  });

  it('Ecken nur als leichter Versatz, keine Spitzkehre: der Weg vom Eingang zum Ziel vorn geht nie zurück Richtung Eingang', () => {
    for (const f of EISGROTTE_PLANS) {
      const way = shortestWay(f, arrival(f)[0]!, ahead(f) === FLOCKE ? '9' : ahead(f));
      for (let i = 1; i < way.length; i++) expect(way[i]![1]).toBeGreaterThanOrEqual(way[i - 1]![1]);
    }
  });

  it('Gänge und Räume: Eisgang (2), Eisröhre (4), Eisgang am See (6) und Gang hinab (8) sind Gänge von 3 Feldern; je Zone mindestens 6 Felder Gang am Hauptweg', () => {
    for (const [f, ch] of [
      [EISGANG, '2'],
      [KLANGHALLE, '4'],
      [EISSEE, '6'],
      [EISSEE, '8'],
    ] as const)
      expect(widthAt(f, ...cellsOf(f, ch)[0]!)).toBe(3);
    for (const f of [EISGANG, KLANGHALLE, EISSEE]) {
      const corridor = shortestWay(f, arrival(f)[0]!, ahead(f)).filter(([c, r]) => widthAt(f, c, r) <= 3);
      expect(corridor.length).toBeGreaterThanOrEqual(6);
    }
    // die Räume am Hauptweg sind breiter als die Gänge
    for (const [f, ch] of [
      [EISGANG, '1'],
      [EISGANG, '3'],
      [KLANGHALLE, '5'],
      [EISSEE, '7'],
      [FLOCKENSAAL, '9'],
    ] as const)
      expect(widthAt(f, ...cellsOf(f, ch)[0]!)).toBeGreaterThanOrEqual(6);
  });
});

describe('Eisgrotte: Bett, Tür und Raus (#255 X3a)', () => {
  /** Eine Tür draußen im Eisfall, irgendwo (2 breit, die Reihe davor); wo sie steht, kommt mit Schritt b */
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
  const FLOOR: Cell = { h: 1, ground: 'snow', deco: null, region: 'eis', solid: false };
  const look = (bed: 'drinnen' | 'draussen') => ({
    fill: STONE,
    cellOf: (ch: string, level: number) =>
      ch === BED
        ? { ...FLOOR, h: 1 + level, deco: 'bed' as const, solid: true }
        : walk(ch)
          ? { ...FLOOR, h: 1 + level }
          : { ...STONE, h: 3 + level },
    walk: walkBed,
    gap: ZONE_GAP,
    door: EISGROTTE_DOOR.ch,
    stairs: EISGROTTE_STAIRS,
    bed,
  });

  it('ein Bett drinnen, die Iglu-Bettkammer: gebaut in den Platz weit weg (nur dort, ganz), mit dem Bett draußen wäre es falsch', () => {
    expect(EISGROTTE_PLANS.map((f) => cellsOf(f, BED).length)).toEqual([1, 0, 0, 0]);
    const map = new Map<string, Cell>();
    const built = buildInside(farSlot('eisgrotte', DOOR), EISGROTTE_PLANS, map, look('drinnen'));
    expect(built.bed).toBeDefined();
    expect(map.size).toBe(FAR_SIZE.w * FAR_SIZE.h);
    const a = FAR_SLOTS.eisgrotte.area;
    const inSlot = ([x, y]: readonly number[]) => x! >= a.x0 && x! <= a.x1 && y! >= a.y0 && y! <= a.y1;
    expect([...map.keys()].map(parse).every(inSlot)).toBe(true);
    expect(inSlot(built.bed!)).toBe(true);
    expect(built.way?.gate).toEqual(DOOR.gate); // hinein geht es draußen im Eisfall
    expect(built.way?.stairs.size).toBe(2 * 2 * EISGROTTE_STAIRS.length); // jede Eistreppe in beide Richtungen
    expect(() => buildInside(farSlot('eisgrotte', DOOR), EISGROTTE_PLANS, new Map(), look('draussen'))).toThrow(
      /Betten/,
    );
  });

  it('die Bettkammer gleich hinter dem Spalt: ringsum ums Bett Boden (Aufwachen in jeder Drehung), höchstens 6 Schritte, nicht am Hauptweg', () => {
    const [bc, br] = cellsOf(EISGANG, BED)[0]!;
    const around = [-1, 0, 1].flatMap((dc) =>
      [-1, 0, 1].filter((dr) => dc || dr).map((dr) => planAt(EISGANG, bc + dc, br + dr)),
    );
    expect(around.filter((ch) => ch !== '.')).toEqual([]);
    const steps = stepsBack(EISGANG);
    const beside = NEAR.map(([dc, dr]) => steps.get(`${bc + dc},${br + dr}`)!);
    expect(Math.min(...beside)).toBeLessThanOrEqual(PLAN_LIMITS.bed);
    // der Hauptweg von der Tür zur Treppe führt am Bett vorbei, nie durch den Ring ums Bett
    const way = shortestWay(EISGANG, arrival(EISGANG)[0]!, 'U');
    expect(way.filter(([c, r]) => Math.abs(c - bc) <= 1 && Math.abs(r - br) <= 1)).toEqual([]);
  });

  it('die Tür: nur im Eisgang, 2 Felder nebeneinander am Rand, dahinter Wand, davor der Raum am Spalt (1) wenige Schritte weit', () => {
    expect(EISGROTTE_PLANS.map((f) => cellsOf(f, 'T').length)).toEqual([2, 0, 0, 0]);
    const [a, b] = cellsOf(EISGANG, 'T');
    expect(a![1]).toBe(b![1]);
    expect(Math.abs(a![0] - b![0])).toBe(1);
    expect(planAt(EISGANG, a![0], a![1] - 1)).toBe('#'); // dahinter nur Eis: der Spalt hinaus
    expect(stairLanding(EISGANG, 'T', walk).filter(([, r]) => r === a![1] + 1)).toHaveLength(2);
    expect(stepsBack(EISGANG).get(cellsOf(EISGANG, '1')[0]!.join(','))).toBeLessThanOrEqual(8);
  });

  it('raus geht von überall: jede Zone hängt über ihre Eistreppe zurück an der Tür, der Weg drinnen kennt sie', () => {
    const built = buildInside(farSlot('eisgrotte', DOOR), EISGROTTE_PLANS, new Map(), look('drinnen'));
    expect(built.way?.inner).toHaveLength(2);
    expect(built.way?.landing).toHaveLength(2);
    expect(EISGROTTE_PLACE.floors).toBe(EISGROTTE_PLANS);
    expect(EISGROTTE_PLACE.door).toBe(EISGROTTE_DOOR);
    expect(EISGROTTE_PLACE.walk('e')).toBe(true);
    expect(EISGROTTE_PLACE.walk('#')).toBe(false);
    for (const f of EISGROTTE_PLANS)
      expect(back(f)).toBe(f.id === 'eisgang' ? 'T' : EISGROTTE_STAIRS.find((s) => s.floors[1] === f.id)!.ch);
  });
});

describe('Eisgrotte: der Geheimweg, die Schmelzwand (#255 X3a)', () => {
  const saal = floorById(SCHMELZWAND.floor);
  const kammer = floorById(SCHMELZWAND.toFloor!);
  const wall = SCHMELZWAND.wall.map((k) => fromText(saal, k));
  const from = SCHMELZWAND.from.map((k) => fromText(saal, k));
  const to = SCHMELZWAND.to.map((k) => fromText(kammer, k));
  const pic = SCHMELZWAND.back.map((k) => fromText(kammer, k));

  it('genau einer, im Flockensaal (dem Schlussraum mit der 9): zwei Felder Schmelzwand in der Wand, davor je ein Feld Boden', () => {
    expect(EISGROTTE_PLANS.map((f) => cellsOf(f, SCHMELZ.wall).length)).toEqual([0, 0, 0, 2]);
    expect(SCHMELZWAND.floor).toBe(FLOCKENSAAL.id);
    expect(cellsOf(FLOCKENSAAL, '9')).toHaveLength(1);
    expect(cellsOf(FLOCKENSAAL, SCHMELZ.wall)).toEqual(expect.arrayContaining(wall));
    const [a, b] = wall;
    expect(Math.abs(a![0] - b![0]) + Math.abs(a![1] - b![1])).toBe(1);
    wall.forEach(([c, r], i) => {
      const [fc, fr] = from[i]!;
      expect(walk(planAt(saal, fc, fr))).toBe(true);
      expect(Math.abs(c - fc) + Math.abs(r - fr)).toBe(1);
      // in der Wand: hinter ihr kein Boden, neben ihr in der Reihe der Wand Eis
      expect(walk(planAt(saal, 2 * c - fc, 2 * r - fr))).toBe(false);
      expect(frontOf(saal, [c, r])).toEqual([[fc, fr]]);
    });
  });

  it('nie nötig und nah: ohne sie ist alles zu Fuß erreichbar (sie ist Wand), höchstens 30 Schritte von der Ankunft', () => {
    for (const k of from) expect(stepsBack(saal).get(k.join(','))).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
    expect(walk(SCHMELZ.wall)).toBe(false);
  });

  it('zurück zur Bettkammer am Spalt: drüben Boden vor dem Bild der Wand, wenige Schritte bis ans Bett und zur Tür', () => {
    expect(SCHMELZWAND.toFloor).toBe(EISGROTTE_DOOR.floor);
    expect(EISGROTTE_PLANS.map((f) => cellsOf(f, SCHMELZ.back).length)).toEqual([2, 0, 0, 0]);
    expect(cellsOf(kammer, SCHMELZ.back)).toEqual(expect.arrayContaining(pic));
    to.forEach(([c, r], i) => {
      expect(planAt(kammer, c, r)).toBe('.');
      const [pc, pr] = pic[i]!;
      expect(Math.abs(c - pc) + Math.abs(r - pr)).toBe(1);
    });
    const [lc, lr] = SCHMELZWAND.look;
    expect(walk(planAt(kammer, to[0]![0] + lc, to[0]![1] - lr))).toBe(true); // Blick in die Kammer, nicht in die Wand
    const toBed = stepsFrom(kammer, (ch) => ch === BED, walkBed);
    for (const k of to) expect(toBed.get(k.join(','))).toBeLessThanOrEqual(8);
    for (const k of to) expect(stepsBack(kammer).get(k.join(','))).toBeLessThanOrEqual(15);
  });

  it('er spart den ganzen Weg zurück durch die Zonen (über 80 Schritte zu Fuß)', () => {
    let walkBack = Math.min(...from.map((k) => stepsBack(saal).get(k.join(','))!));
    for (const f of EISGROTTE_PLANS.slice(0, -1)) {
      const steps = stepsBack(f);
      walkBack += Math.min(...stairLanding(f, ahead(f), walk).map((k) => steps.get(k.join(','))!));
    }
    expect(walkBack).toBeGreaterThan(80);
  });

  it('daneben Platz für den Wegweiser mit dem Bett (#255 K3): ein Feld Boden gleich neben der Reihe vor der Wand', () => {
    const [a, b] = [from[0]!, from.at(-1)!];
    const along = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
    const spots = [
      [a[0] - along[0]!, a[1] - along[1]!],
      [b[0] + along[0]!, b[1] + along[1]!],
    ] as const;
    expect(spots.some(([c, r]) => planAt(saal, c, r) === '.')).toBe(true);
  });
});

describe('Eisgrotte: Fenster und Plätze der Wesen (#255 X3a)', () => {
  /** Die Fenster einer Zone: Stücke aus Feldern `F` */
  const windowsOf = (f: InsideFloor) => groups(cellsOf(f, FENSTER));

  it('acht beschlagene Fenster, zwei je Zone, je 2 Felder in der Wand, davor je ein Feld Boden zum Stehenbleiben', () => {
    expect(EISGROTTE_PLANS.map((f) => windowsOf(f).length)).toEqual([2, 2, 2, 2]);
    for (const f of EISGROTTE_PLANS)
      for (const win of windowsOf(f)) {
        expect(win).toHaveLength(2);
        for (const k of win) {
          const front = frontOf(f, k);
          expect(front).toHaveLength(1); // nur von einer Seite zu sehen: es sitzt in der Wand
          const [fc, fr] = front[0]!;
          expect(walk(planAt(f, 2 * k[0] - fc, 2 * k[1] - fr))).toBe(false);
        }
        // beide Felder schauen in dieselbe Richtung
        const dirs = win.map((k) => {
          const [fc, fr] = frontOf(f, k)[0]!;
          return `${fc - k[0]},${fr - k[1]}`;
        });
        expect(new Set(dirs).size).toBe(1);
      }
  });

  it('Schal, Silberfisch und Schlitten hinter dem Fenster am Ende ihres Nebenraums; im Flockensaal zwei Fenster in der Rückwand hinter der Flocke', () => {
    for (const [f, ch] of [
      [KLANGHALLE, 'C'],
      [KLANGHALLE, 'D'],
      [EISSEE, 'E'],
    ] as const) {
      const [c, r] = cellsOf(f, ch)[0]!;
      expect(NEAR.some(([dc, dr]) => planAt(f, c + dc, r + dr) === FENSTER)).toBe(true);
    }
    const flake = Math.max(...cellsOf(FLOCKENSAAL, FLOCKE).map(([, r]) => r));
    for (const win of windowsOf(FLOCKENSAAL)) for (const [, r] of win) expect(r).toBeGreaterThan(flake);
  });

  it('Eisgang: die Krümel-Kammer (3) mit der Spiegelwand, 2 Felder glattes Eis in ihrer Wand; Spiegel nur dort', () => {
    expect(EISGROTTE_PLANS.map((f) => cellsOf(f, SPIEGEL).length)).toEqual([2, 0, 0, 0]);
    const steps = stepsFrom(EISGANG, (ch) => ch === '3', walk);
    for (const k of cellsOf(EISGANG, SPIEGEL)) {
      const front = frontOf(EISGANG, k);
      expect(front).toHaveLength(1);
      expect(steps.get(front[0]!.join(','))).toBeLessThanOrEqual(12); // in der Kammer, nicht im Gang davor
    }
  });

  it('Klingende Halle: sieben Eiszapfen in der Halle (5), nie in der Röhre, je mindestens 4 Schritte auseinander (nie im Takt)', () => {
    expect(EISGROTTE_PLANS.map((f) => cellsOf(f, ZAPFEN).length)).toEqual([0, 7, 0, 0]);
    const zapfen = cellsOf(KLANGHALLE, ZAPFEN);
    const hall = levelAt(KLANGHALLE, ...cellsOf(KLANGHALLE, '5')[0]!);
    for (const z of zapfen) expect(levelAt(KLANGHALLE, ...z)).toBe(hall);
    for (const a of zapfen)
      for (const b of zapfen)
        if (a !== b) expect(Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])).toBeGreaterThanOrEqual(4);
    // ungleiche Abstände: kein Zapfen hat zu seinem nächsten Nachbarn denselben Abstand wie alle anderen
    const nearest = zapfen.map((a) =>
      Math.min(...zapfen.filter((b) => b !== a).map((b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]))),
    );
    expect(new Set(nearest).size).toBeGreaterThan(1);
  });

  it('Stiller Eissee: ein See aus dickem Eis um die 7, eben, auf der Höhe des Ufers ringsum (nichts rutscht), nur dort', () => {
    expect(EISGROTTE_PLANS.map((f) => cellsOf(f, EIS).length > 0)).toEqual([false, false, true, false]);
    const ice = cellsWhere(EISSEE, (ch) => ch === EIS || ch === '7');
    expect(groups(ice)).toHaveLength(1);
    expect(ice.length).toBeGreaterThanOrEqual(150); // groß genug, dass Fische darunter ziehen
    const level = levelAt(EISSEE, ...cellsOf(EISSEE, '7')[0]!);
    for (const k of ice) {
      expect(levelAt(EISSEE, ...k)).toBe(level);
      for (const n of frontOf(EISSEE, k)) expect(levelAt(EISSEE, ...n)).toBe(level);
    }
    // ringsum Ufer: kein Feld Eis grenzt an die Wand
    for (const [c, r] of ice) for (const [dc, dr] of NEAR) expect(walk(planAt(EISSEE, c + dc, r + dr))).toBe(true);
  });

  it('Flockensaal: die große Flocke 2 × 2 hinten, nördlich der Ankunft, mit Boden ringsum', () => {
    const flake = cellsOf(FLOCKENSAAL, FLOCKE);
    expect(flake).toHaveLength(4);
    expect(EISGROTTE_PLANS.map((f) => cellsOf(f, FLOCKE).length)).toEqual([0, 0, 0, 4]);
    const [w] = cellsOf(FLOCKENSAAL, 'W');
    expect(flake.every(([, r]) => r > w![1])).toBe(true);
    for (const k of flake) expect(frontOf(FLOCKENSAAL, k).length).toBeGreaterThanOrEqual(2);
  });
});
