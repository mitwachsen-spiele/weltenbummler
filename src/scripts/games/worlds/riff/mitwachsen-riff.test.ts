// Das Riff (#255 X2a „Pläne mit Prüfungen“): die vier Zonen als Text-Pläne, geprüft mit den neutralen Prüfungen aus
// mitwachsen-inside.ts, mitwachsen-inside-zonen.ts und test-inside-plans.ts wie die Zonen von Garten oben, Eisgrotte,
// Glutküche, Wolkenschloss, Biberbau und Lichternetz, dazu was die Hub-Seite „Geheimorte für alle Welten“ (Das Riff)
// verlangt: höchstens 30 Schritte zum Übergang zurück, Wege 3 breit, Übergänge je eine Stufe, keine Spitzkehre, das
// nächste Ziel vom Eingang jeder Zone in Sicht, 2 000 bis 2 800 begehbare Felder, jede Zone etwas tiefer, kein Bett unter
// Wasser, die Luftglocke zum Ausruhen, zwei Bögen, der Tang, das Wrack mit Rippen und Bullaugen, drei Perlen, die Wesen und
// der Blasenlift als Geheimweg zurück auf den Lichterfisch-Platz.
// Plan: docs/games/riff.md
import { describe, expect, it } from 'vitest';
import { FAR_SIZE, FAR_SLOTS } from '../../../../data/games/mitwachsen-geheimorte';
import type { Cell } from '../../mitwachsen-cell';
import { farSlot } from '../../mitwachsen-ferne';
import {
  BED,
  buildInside,
  fitProblems,
  floorSize,
  levelProblems,
  narrowSpots,
  planAt,
  pockets,
  reachInFloor,
  stairLanding,
  stairProblems,
  type FloorCell,
  type InsideFloor,
} from '../../mitwachsen-inside';
import { inSight, planArea, rampProblems } from '../../mitwachsen-inside-zonen';
import type { InsideDoor } from '../../mitwachsen-pack-types';
import {
  BLASENLIFT,
  BOGEN,
  BULLAUGE,
  FINDS,
  FIXED,
  GOALS,
  GUCK_HALTE,
  HAUPTWEG_STUFEN,
  KRAKE,
  LIFT,
  MUSCHEL,
  PERLE,
  PERLEN_RAUM,
  PLAN_LIMITS,
  PLANKE,
  RAST,
  RIFF_BED,
  RIFF_DOOR,
  RIFF_PLACE,
  RIFF_PLANS,
  RIFF_STAIRS,
  RINGE,
  RIPPE,
  TANG,
  WALK,
  WESEN,
  ZONE_GAP,
} from './mitwachsen-riff';
import { FLACHRIFF, RIFF_ZONES, SEETANGWALD, SENKE, WRACK } from './mitwachsen-riff-zonen';
import { NEAR, parse, planTools } from '../../test-inside-plans';

const walk = (ch: string) => WALK.has(ch);
const goal = (ch: string) => GOALS.has(ch);
/** Alle Zeichen der Pläne: Fels, alles Begehbare und das Feste */
const KNOWN = new Set([...WALK, '#', ...FIXED]);
const {
  cellsOf,
  walkables,
  shortestWay,
  widthAt,
  back,
  stepsBack,
  arrival,
  branchesPerRoom,
  inWallProblems,
  leansOnWall,
  turnsBack,
  secretWay,
  groups,
  rimProblems,
  missingLevels,
  levelMoves,
  ringOf,
} = planTools({ plans: RIFF_PLANS, stairs: RIFF_STAIRS, door: RIFF_DOOR, walk });
/** Das Ziel vorn in einer Zone: der Übergang tiefer hinein, in der Senke die 9 vor der großen Muschel */
const ahead = (f: InsideFloor) => RIFF_STAIRS.find((s) => s.floors[0] === f.id)?.ch ?? '9';
/** Der Hauptweg einer Zone: ein kürzester Weg vom Absatz des Eingangs zum Ziel vorn */
const mainWay = (f: InsideFloor) => shortestWay(f, arrival(f)[0]!, ahead(f));
const dist = (a: FloorCell, b: FloorCell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
/** Der kleinste Abstand zwischen zwei Gruppen von Feldern */
const gap = (a: readonly FloorCell[], b: readonly FloorCell[]) =>
  Math.min(...a.flatMap((x) => b.map((y) => dist(x, y))));
/** Wie viele Felder eines Zeichens jede Zone hat */
const perZone = (ch: string) => RIFF_PLANS.map((f) => cellsOf(f, ch).length);
/** Das Merkfeld eines Raums (genau eins je Raum) */
const mark = (f: InsideFloor, ch: string) => cellsOf(f, ch)[0]!;
const ROOMS = [...'123456789'];
/**
 * Die Nebenräume mit Fund einer Zone, je einer als ganze Sackgasse: `pockets` nennt eine an jeder Engstelle längs ihres
 * Gangs einmal, hier bleibt nur die größte
 */
const findPockets = (f: InsideFloor) => {
  const all = pockets(f, walk, goal).filter((q) => q.cells.some((k) => planAt(f, ...parse(k)) in FINDS));
  return all.filter(
    (p) => !all.some((o) => o.cells.length > p.cells.length && p.cells.every((k) => o.cells.includes(k))),
  );
};
/**
 * Der Eingang eines Nebenraums, Feld für Feld: die begehbaren Felder draußen, an die ein Feld des Nebenraums grenzt; nur
 * über sie hängt er am Rest der Zone
 */
const mouthOf = (f: InsideFloor, cells: readonly string[]): FloorCell[] => {
  const own = new Set(cells);
  const ok = new Set(walkables(f).map((k) => k.join(',')));
  const out = new Map<string, FloorCell>();
  for (const [c, r] of cells.map(parse))
    for (const [dc, dr] of NEAR) {
      const n = `${c + dc},${r + dr}`;
      if (ok.has(n) && !own.has(n)) out.set(n, [c + dc, r + dr]);
    }
  return [...out.values()];
};
/** Wie breit es in einer Reihe quer durch ein Feld begehbar ist, gezählt nur über Felder, auf die `keep` passt */
const across = (f: InsideFloor, c: number, r: number, keep: (ch: string) => boolean = walk) => {
  if (!keep(planAt(f, c, r))) return 0;
  let n = 1;
  for (let x = c + 1; keep(planAt(f, x, r)); x++) n++;
  for (let x = c - 1; keep(planAt(f, x, r)); x--) n++;
  return n;
};
/** Kommt man in der Zone vom Absatz des Eingangs zum Ziel vorn, wenn nur `keep` begehbar ist? */
const throughOnly = (f: InsideFloor, keep: (ch: string) => boolean) => {
  const seen = reachInFloor(f, arrival(f)[0]!, keep);
  return cellsOf(f, ahead(f)).some((k) => seen.has(k.join(',')));
};

describe('Riff: vier Zonen (#255 X2a)', () => {
  it('vier Zonen in der Größe ihres Platzes, ringsum Fels, nur bekannte Zeichen; sie passen mit Abstand in den Platz weit weg', () => {
    expect(RIFF_PLANS.map((f) => f.id)).toEqual(['flachriff', 'seetangwald', 'wrack', 'senke']);
    for (const f of RIFF_PLANS) {
      const z = RIFF_ZONES[f.id as keyof typeof RIFF_ZONES];
      expect(floorSize(f)).toEqual({ w: z.w, h: z.h });
      expect(f.at).toEqual(z.at);
      expect(rimProblems(f, (ch) => ch === '#')).toEqual([]);
      expect([...f.rows.join('')].filter((ch) => !KNOWN.has(ch))).toEqual([]);
    }
    const area = { x0: 0, y0: 0, x1: FAR_SIZE.w - 1, y1: FAR_SIZE.h - 1 };
    expect(fitProblems(area, RIFF_PLANS, ZONE_GAP)).toEqual([]);
  });

  it('wie Skizze 4b: Flachriff unten links, Seetangwald unten rechts, Wrack oben rechts, Tiefe Senke oben links', () => {
    const [a, b, c, d] = RIFF_PLANS.map((f) => f.at);
    expect(a![0] < b![0] && a![1] === b![1]).toBe(true);
    expect(c![0] > d![0] && c![1] === d![1]).toBe(true);
    expect(d![1] > a![1] && c![1] > b![1]).toBe(true);
  });

  it('zusammen 2 000 bis 2 800 begehbare Felder (Issue: 2 000 bis 3 000, Hub-Seite: 2 000 bis 2 800), jede Zone mindestens 250', () => {
    const sizes = RIFF_PLANS.map((f) => planArea(f, walk));
    const total = sizes.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(PLAN_LIMITS.size[0]);
    expect(total).toBeLessThanOrEqual(PLAN_LIMITS.size[1]);
    expect(sizes).toEqual([423, 591, 476, 581]); // gemessen; ändert sich ein Plan, hier mitziehen
    for (const n of sizes) expect(n).toBeGreaterThanOrEqual(250);
  });

  for (const f of RIFF_PLANS)
    it(`${f.id}: alles erreichbar, Gänge mindestens 2 breit, höchstens 30 Schritte zum Übergang zurück`, () => {
      const steps = stepsBack(f);
      expect(steps.size).toBe(walkables(f).length);
      expect(narrowSpots(f, walk)).toEqual([]);
      expect(Math.max(...steps.values())).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
    });

  for (const f of RIFF_PLANS)
    it(`${f.id}: Höhen bis 1, Übergänge je eine Stufe, jedes Feld mit seiner Höhe; Sackgassen höchstens 6 Felder, jede ist ein Nebenraum mit Fund`, () => {
      expect(levelProblems(f, walk, PLAN_LIMITS.level)).toEqual([]);
      expect(rampProblems(f, walk)).toEqual([]);
      expect(missingLevels(f)).toEqual([]);
      for (const p of pockets(f, walk, goal)) {
        expect(p.depth).toBeLessThanOrEqual(PLAN_LIMITS.deadEnd);
        expect(p.cells.some((k) => planAt(f, ...parse(k)) in FINDS)).toBe(true);
      }
    });

  it('sieben Nebenräume mit Fund am Ende einer Sackgasse (Skizze 4b): Glockenblüten-Nische und Schneckengarten, zwei Guckpuschel-Höhlen, Kajüte und Kapitänskiste, Perlschnecken-Nische', () => {
    const found = RIFF_PLANS.map((f) => Object.keys(FINDS).filter((ch) => cellsOf(f, ch).length));
    expect(found).toEqual([['A', 'S'], ['C'], ['D', 'E'], ['F']]);
    expect(perZone('C')).toEqual([0, 2, 0, 0]);
    expect(RIFF_PLANS.map((f) => findPockets(f).length)).toEqual([2, 2, 2, 1]);
    for (const f of RIFF_PLANS)
      for (const ch of Object.keys(FINDS))
        for (const [c, r] of cellsOf(f, ch))
          expect([f.id, ch, findPockets(f).filter((p) => p.cells.includes(`${c},${r}`)).length]).toEqual([f.id, ch, 1]);
  });

  it('kein Durchschlupf: je zwei begehbare Nachbarn liegen in einem gemeinsamen Quadrat 2 × 2 aus Boden, auch schräg versetzt', () => {
    for (const f of RIFF_PLANS) {
      const ok = new Set(walkables(f).map((k) => k.join(',')));
      const square = (c: number, r: number) =>
        [
          [c, r],
          [c + 1, r],
          [c, r + 1],
          [c + 1, r + 1],
        ].every((k) => ok.has(k.join(',')));
      const pinches: string[] = [];
      for (const [c, r] of walkables(f))
        for (const [dc, dr] of [
          [1, 0],
          [0, 1],
        ] as const) {
          if (!ok.has(`${c + dc},${r + dr}`)) continue;
          const shared = dc ? [square(c, r - 1), square(c, r)] : [square(c - 1, r), square(c, r)];
          if (!shared.some(Boolean)) pinches.push(`${c},${r}→${c + dc},${r + dr}`);
        }
      expect([f.id, pinches]).toEqual([f.id, []]);
    }
  });

  it('jeder Nebenraum ist auch Feld für Feld eine Sackgasse: genau ein Eingang, 2 Felder breit (kurz, Hub-Seite: „Jeder Nebenraum ist kurz“)', () => {
    for (const f of RIFF_PLANS)
      for (const p of findPockets(f)) {
        const mouth = mouthOf(f, p.cells);
        const name = p.cells.map((k) => planAt(f, ...parse(k))).find((ch) => ch in FINDS);
        expect([f.id, name, groups(mouth).length, mouth.length]).toEqual([f.id, name, 1, 2]);
      }
  });

  it('höchstens eine Abzweigung je Raum: jeder Nebenraum zählt für den nächsten Raum 1 bis 9', () => {
    for (const f of RIFF_PLANS) {
      const per = branchesPerRoom(f, ROOMS, pockets(f, walk, goal));
      for (const [room, n] of per) expect([f.id, room, n <= 1]).toEqual([f.id, room, true]);
    }
  });

  it('Übergänge zwischen den Zonen: U Flachriff–Seetangwald, V Seetangwald–Wrack, W Wrack–Senke, je 2 breit mit Absatz', () => {
    expect(stairProblems(RIFF_PLANS, RIFF_STAIRS, RIFF_DOOR, walk)).toEqual([]);
    expect(RIFF_STAIRS.map((s) => s.floors)).toEqual([
      ['flachriff', 'seetangwald'],
      ['seetangwald', 'wrack'],
      ['wrack', 'senke'],
    ]);
    for (const f of RIFF_PLANS) expect(arrival(f)).toHaveLength(2);
  });

  it('jede Zone etwas tiefer: auf dem Hauptweg jeder Zone genau eine Stufe, immer hinab', () => {
    const net = RIFF_PLANS.map((f) => {
      const moves = levelMoves(f, mainWay(f)).filter((d) => d !== 0);
      expect([f.id, moves.length]).toEqual([f.id, 1]);
      return moves[0];
    });
    expect(net).toEqual([...HAUPTWEG_STUFEN]);
  });

  it('der Hauptweg 1 bis 9: jeder Raum einmal, in der Reihe der Zonen, in jeder Zone weiter weg vom Übergang zurück', () => {
    const rooms = RIFF_PLANS.map((f) => ROOMS.filter((ch) => cellsOf(f, ch).length));
    expect(rooms).toEqual([
      ['1', '2', '3'],
      ['4', '5'],
      ['6', '7'],
      ['8', '9'],
    ]);
    for (const f of RIFF_PLANS) {
      const steps = stepsBack(f);
      const far = ROOMS.filter((ch) => cellsOf(f, ch).length).map((ch) => {
        expect(cellsOf(f, ch)).toHaveLength(1);
        return steps.get(mark(f, ch).join(','))!;
      });
      expect(far).toEqual([...far].sort((a, b) => a - b));
    }
  });

  it('das nächste Ziel ist vom Eingang jeder Zone in Sicht („Die nächste Zone leuchtet schon vorn“): die Übergänge, in der Senke die 9', () => {
    for (const f of RIFF_PLANS) {
      const to = cellsOf(f, ahead(f));
      expect(to.length).toBeGreaterThanOrEqual(1);
      for (const from of arrival(f)) expect([f.id, to.some((t) => inSight(f, from, t, walk))]).toEqual([f.id, true]);
    }
  });

  it('keine Spitzkehre: der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher', () => {
    for (const f of RIFF_PLANS) expect([f.id, turnsBack(mainWay(f))]).toEqual([f.id, []]);
  });

  it('Wege 3 Felder breit (Hub-Seite: „Gänge 2 Felder breit (im Riff 3, wegen der Korallen)“): jedes Feld des Hauptwegs mindestens 3 breit, nur Tür und Übergänge 2; die Räume 1, 3 bis 9 mindestens 6', () => {
    const narrow = (f: InsideFloor) =>
      mainWay(f)
        .filter(([c, r]) => !['T', ...RIFF_STAIRS.map((s) => s.ch)].includes(planAt(f, c, r)))
        .filter(([c, r]) => widthAt(f, c, r) < PLAN_LIMITS.weg)
        .map((k) => k.join(','));
    for (const f of RIFF_PLANS) expect([f.id, narrow(f)]).toEqual([f.id, []]);
    for (const [f, ch] of [
      [FLACHRIFF, '1'],
      [FLACHRIFF, '3'],
      [SEETANGWALD, '4'],
      [SEETANGWALD, '5'],
      [WRACK, '6'],
      [WRACK, '7'],
      [SENKE, '8'],
      [SENKE, '9'],
    ] as const)
      expect([ch, widthAt(f, ...mark(f, ch)) >= 6]).toEqual([ch, true]);
  });

  it('die Korallen-Allee (2): genau 3 breit über mindestens 5 Reihen, geradeaus nach Norden vom Steg zum Lichterfisch-Platz, breiter nur an der Mündung der Glockenblüten-Nische', () => {
    const [c, r] = mark(FLACHRIFF, '2');
    expect(widthAt(FLACHRIFF, c, r)).toBe(PLAN_LIMITS.weg);
    const reihen = (dr: number) => {
      const out: number[] = [];
      for (let y = r + dr; across(FLACHRIFF, c, y) > 0 && across(FLACHRIFF, c, y) < 10; y += dr) out.push(y);
      return out;
    };
    const allee = [...reihen(-1), r, ...reihen(1)];
    expect(allee.filter((y) => across(FLACHRIFF, c, y) === 3).length).toBeGreaterThanOrEqual(5);
    const breit = allee.filter((y) => across(FLACHRIFF, c, y) !== 3);
    expect(breit).toHaveLength(2); // nur die Mündung der Nische
    expect(breit).toContain(mark(FLACHRIFF, 'A')[1]);
    const [lo, hi] = [Math.min(...allee), Math.max(...allee)];
    expect(mark(FLACHRIFF, '1')[1]).toBeLessThan(lo);
    expect(mark(FLACHRIFF, '3')[1]).toBeGreaterThan(hi);
  });
});

describe('Riff: kein Bett unter Wasser, Tauchsteg, Raus und Rast (#255 X2a)', () => {
  /** Ein Tauchsteg draußen am Pfahlhaus, irgendwo (2 breit, die Reihe davor); wo er liegt, kommt mit Schritt b */
  const DOOR: InsideDoor = {
    door: [20, 20],
    gate: [
      [20, 20],
      [21, 20],
    ],
    porch: [
      [20, 21],
      [21, 21],
    ],
    open: () => true,
  };
  const ROCK: Cell = { h: 3, ground: 'stone', deco: null, region: 'border', solid: true };
  const SAND: Cell = { h: 1, ground: 'sand', deco: null, region: 'wasser', solid: false };
  const look = (bed: 'drinnen' | 'draussen') => ({
    fill: ROCK,
    cellOf: (ch: string, level: number) => (walk(ch) ? { ...SAND, h: 1 + level } : { ...ROCK, h: 3 + level }),
    walk,
    gap: ZONE_GAP,
    door: RIFF_DOOR.ch,
    stairs: RIFF_STAIRS,
    bed,
  });

  it('kein Bett drinnen: Glitzi fliegt Jonas ins Pfahlhaus (`bed: draussen`); gebaut in den Platz des Riffs weit weg (nur dort, ganz), mit Bett drinnen wäre es falsch', () => {
    expect(RIFF_BED).toBe('draussen');
    expect(perZone(BED)).toEqual([0, 0, 0, 0]);
    expect(FAR_SLOTS.riff.host).toBe('wasser');
    const map = new Map<string, Cell>();
    const built = buildInside(farSlot('riff', DOOR), RIFF_PLANS, map, look(RIFF_BED));
    expect(built.bed).toBeUndefined();
    expect(map.size).toBe(FAR_SIZE.w * FAR_SIZE.h);
    const a = FAR_SLOTS.riff.area;
    expect([...map.keys()].map(parse).every(([x, y]) => x >= a.x0 && x <= a.x1 && y >= a.y0 && y <= a.y1)).toBe(true);
    expect(built.way?.gate).toEqual(DOOR.gate); // hinein und hinaus geht es draußen am Tauchsteg
    expect(built.way?.stairs.size).toBe(2 * 2 * RIFF_STAIRS.length); // jeder Übergang in beide Richtungen
    expect(() => buildInside(farSlot('riff', DOOR), RIFF_PLANS, new Map(), look('drinnen'))).toThrow(/Betten/);
  });

  it('der Tauchsteg: nur im Flachriff, 2 Felder nebeneinander am Rand, dahinter fest, davor der Steg (1) wenige Schritte weit', () => {
    expect(perZone('T')).toEqual([2, 0, 0, 0]);
    const [a, b] = cellsOf(FLACHRIFF, 'T');
    expect(a![1]).toBe(b![1]);
    expect(Math.abs(a![0] - b![0])).toBe(1);
    expect(planAt(FLACHRIFF, a![0], a![1] - 1)).toBe('#');
    expect(stairLanding(FLACHRIFF, 'T', walk).filter(([, r]) => r === a![1] + 1)).toHaveLength(2);
    expect(stepsBack(FLACHRIFF).get(mark(FLACHRIFF, '1').join(','))).toBeLessThanOrEqual(8);
  });

  it('raus geht von überall: jede Zone hängt über ihren Übergang zurück am Tauchsteg, der Weg drinnen kennt ihn', () => {
    const built = buildInside(farSlot('riff', DOOR), RIFF_PLANS, new Map(), look(RIFF_BED));
    expect(built.way?.inner).toHaveLength(2);
    expect(built.way?.landing).toHaveLength(2);
    expect(RIFF_PLACE.floors).toBe(RIFF_PLANS);
    expect(RIFF_PLACE.door).toBe(RIFF_DOOR);
    expect(RIFF_PLACE.walk(TANG)).toBe(true);
    expect(RIFF_PLACE.walk(KRAKE)).toBe(false);
    for (const f of RIFF_PLANS)
      expect(back(f)).toBe(f.id === 'flachriff' ? 'T' : RIFF_STAIRS.find((s) => s.floors[1] === f.id)!.ch);
  });

  it('die Luftglocke zum Ausruhen: ein Feld in der Kajüte des Wracks (ein Nebenraum am Rumpf 7), ringsum Sand, kein Bett', () => {
    expect(perZone(RAST)).toEqual([0, 0, 1, 0]);
    const d = mark(WRACK, RAST);
    expect(ringOf(WRACK, d).filter((ch) => ch !== '.')).toEqual([]);
    const kajuete = findPockets(WRACK).find((p) => p.cells.includes(d.join(',')))!;
    // die Kajüte geht vom Rumpf ab, nicht vom Laderaum: durch eine Lücke in den Planken neben dem Rumpf
    expect(branchesPerRoom(WRACK, ['6', '7'], [kajuete])).toEqual(
      new Map([
        ['6', 0],
        ['7', 1],
      ]),
    );
  });
});

describe('Riff: der Geheimweg, der Blasenlift (#255 X2a)', () => {
  const way = secretWay(BLASENLIFT, ahead);

  it('genau einer, in der Senke (dem Schlussraum mit der 9): zwei Felder Blasenlift in der geraden Wand, davor je ein Feld Sand', () => {
    expect(perZone(LIFT.wall)).toEqual([0, 0, 0, 2]);
    expect(BLASENLIFT.floor).toBe(SENKE.id);
    expect(cellsOf(SENKE, LIFT.wall)).toEqual(expect.arrayContaining(way.wall));
    expect(way.problems).toEqual([]);
    const [a, b] = way.wall;
    const along: FloorCell = [b![0] - a![0], b![1] - a![1]];
    for (const [c, r] of [
      [a![0] - along[0], a![1] - along[1]],
      [b![0] + along[0], b![1] + along[1]],
    ] as const)
      expect(planAt(SENKE, c, r)).toBe('#');
    // im Perlensaal: vor dem Lift liegt der Saal mit der 9, weiter weg vom Übergang als der Krakenplatz
    const steps = stepsBack(SENKE);
    expect(Math.min(...way.from.map((k) => steps.get(k.join(','))!))).toBeGreaterThan(
      steps.get(mark(SENKE, '8').join(','))!,
    );
  });

  it('nie nötig und nah: ohne ihn ist alles zu Fuß erreichbar (er ist Wand), höchstens 30 Schritte von der Ankunft', () => {
    expect(walk(LIFT.wall)).toBe(false);
    expect(way.fromSteps).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
  });

  it('zurück auf den Lichterfisch-Platz: drüben Sand vor dem Ende des Lifts in der Wand des Platzes, nah an der 3; kein Bett', () => {
    expect(BLASENLIFT.toFloor).toBe(FLACHRIFF.id);
    expect(perZone(LIFT.back)).toEqual([2, 0, 0, 0]);
    expect(cellsOf(FLACHRIFF, LIFT.back)).toEqual(expect.arrayContaining(way.pic));
    expect(inWallProblems(FLACHRIFF, way.pic)).toEqual([]);
    expect(gap(way.to, [mark(FLACHRIFF, '3')])).toBeLessThanOrEqual(12);
    expect(way.to.every((k) => inSight(FLACHRIFF, k, mark(FLACHRIFF, '3'), walk))).toBe(true);
    expect(way.toBack).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
    expect(way.toBed).toBeUndefined();
  });

  it('er spart den Weg zurück durch alle Zonen (über 80 Schritte zu Fuß); daneben Platz für den Wegweiser (#255 K3)', () => {
    expect(way.walkBack).toBeGreaterThan(80);
    expect(way.signSpot).toBe(true);
  });
});

describe('Riff: Bögen, Tang, Wrack, Perlen, Muschel und Wesen (#255 X2a)', () => {
  it('zwei Korallenbögen über der Allee, je eine ganze Reihe quer (3 Felder), nur im Flachriff; unter jedem muss Jonas durch', () => {
    expect(perZone(BOGEN)).toEqual([6, 0, 0, 0]);
    const boegen = groups(cellsOf(FLACHRIFF, BOGEN));
    expect(boegen).toHaveLength(2);
    for (const b of boegen) {
      expect(new Set(b.map(([, r]) => r)).size).toBe(1);
      const [c, r] = b[0]!;
      expect(across(FLACHRIFF, c, r)).toBe(b.length);
      expect(b.length).toBe(PLAN_LIMITS.weg);
    }
    expect(throughOnly(FLACHRIFF, (ch) => walk(ch) && ch !== BOGEN)).toBe(false);
  });

  it('der Tang: nur im Seetangwald, begehbar; der Tangweg (4) aus Sand genau 3 breit zwischen Tang; durch ein Band aus Tang muss Jonas hindurch', () => {
    expect(perZone(TANG).map((n) => n > 0)).toEqual([false, true, false, false]);
    const [c, r] = mark(SEETANGWALD, '4');
    const sand = (ch: string) => ch !== TANG && walk(ch);
    expect(across(SEETANGWALD, c, r, sand)).toBe(PLAN_LIMITS.weg);
    const row = [...SEETANGWALD.rows[SEETANGWALD.rows.length - 1 - r]!];
    const [lo, hi] = [c - 1, c + 1];
    expect([row[lo - 1], row[hi + 1]]).toEqual([TANG, TANG]);
    expect(throughOnly(SEETANGWALD, sand)).toBe(false);
    expect(throughOnly(SEETANGWALD, walk)).toBe(true);
  });

  it('das Wrack: Planken nur im Wrack, der Rumpf (7) mit drei Rippen quer über die ganze Breite, unter denen Jonas durchschwebt; vier Bullaugen in den Planken', () => {
    expect(perZone(PLANKE).map((n) => n > 0)).toEqual([false, false, true, false]);
    expect(perZone(RIPPE).map((n) => n > 0)).toEqual([false, false, true, false]);
    const rippen = groups(cellsOf(WRACK, RIPPE));
    expect(rippen).toHaveLength(3);
    for (const g of rippen) {
      expect(new Set(g.map(([, r]) => r)).size).toBe(1);
      const [c, r] = g[0]!;
      expect(across(WRACK, c, r)).toBe(g.length); // von Planke zu Planke
      expect([
        planAt(WRACK, Math.min(...g.map(([x]) => x)) - 1, r),
        planAt(WRACK, Math.max(...g.map(([x]) => x)) + 1, r),
      ]).toEqual([PLANKE, PLANKE]);
    }
    expect(throughOnly(WRACK, (ch) => walk(ch) && ch !== RIPPE)).toBe(false);
    const augen = cellsOf(WRACK, BULLAUGE);
    expect(augen).toHaveLength(4);
    for (const k of augen) {
      expect(inWallProblems(WRACK, [k])).toEqual([]);
      expect(NEAR.some(([dc, dr]) => planAt(WRACK, k[0] + dc, k[1] + dr) === PLANKE)).toBe(true);
    }
  });

  it('das Wrack offen an Heck und Bug: Jonas kommt am Heck vor dem Schiff an und verlässt es am Bug, Laderaum (6) und Rumpf (7) zwischen Planken', () => {
    const planks = cellsOf(WRACK, PLANKE);
    const [top, bottom] = [Math.max(...planks.map(([, r]) => r)), Math.min(...planks.map(([, r]) => r))];
    for (const k of arrival(WRACK)) expect(k[1]).toBeLessThan(bottom);
    for (const k of cellsOf(WRACK, 'W')) expect(k[1]).toBeGreaterThan(top);
    for (const ch of ['6', '7']) {
      const [c, r] = mark(WRACK, ch);
      const row = WRACK.rows[WRACK.rows.length - 1 - r]!;
      expect([row.lastIndexOf(PLANKE, c) >= 0, row.indexOf(PLANKE, c) > c]).toEqual([true, true]);
    }
  });

  it('drei Leuchtperlen, je ein Feld, bei den Lichterfischen (3), im Tangwald (5) und im Laderaum (6), nah am Merkfeld und zu sehen, neben dem Hauptweg', () => {
    expect(perZone(PERLE)).toEqual([1, 1, 1, 0]);
    for (const f of RIFF_PLANS.slice(0, 3)) {
      const p = mark(f, PERLE);
      const m = mark(f, PERLEN_RAUM[f.id as keyof typeof PERLEN_RAUM]);
      expect([f.id, dist(p, m) <= 5]).toEqual([f.id, true]);
      expect([f.id, inSight(f, m, p, walk)]).toEqual([f.id, true]);
      const w = mainWay(f);
      expect([f.id, gap([p], w) >= 1 && gap([p], w) <= 4]).toEqual([f.id, true]);
    }
  });

  it('die Blubberkrake: 2 × 2 frei auf dem Krakenplatz (8), nah an ihm, nicht im Weg; ihre Blasenringe gleich neben ihr quer über den Hauptweg', () => {
    const k = cellsOf(SENKE, KRAKE);
    expect(perZone(KRAKE)).toEqual([0, 0, 0, 4]);
    expect(groups(k)).toHaveLength(1);
    expect(new Set(k.map(([c]) => c)).size).toBe(2);
    expect(leansOnWall(SENKE, k)).toBe(false);
    expect(gap(k, [mark(SENKE, '8')])).toBeLessThanOrEqual(5);
    const ringe = cellsOf(SENKE, RINGE);
    expect(perZone(RINGE).map((n) => n > 0)).toEqual([false, false, false, true]);
    expect(groups(ringe)).toHaveLength(1);
    expect(gap(ringe, k)).toBe(1);
    const w = mainWay(SENKE);
    expect(w.some(([c, r]) => planAt(SENKE, c, r) === RINGE)).toBe(true);
    expect(gap(k, w)).toBeGreaterThanOrEqual(2);
  });

  it('die große Muschel: 4 × 2 an der Nordwand des Perlensaals, die 9 gleich davor, vom Absatz des Übergangs zu sehen', () => {
    const m = cellsOf(SENKE, MUSCHEL);
    expect(perZone(MUSCHEL)).toEqual([0, 0, 0, 8]);
    expect(groups(m)).toHaveLength(1);
    expect(new Set(m.map(([c]) => c)).size).toBe(4);
    expect(leansOnWall(SENKE, m)).toBe(true);
    expect(gap(m, [mark(SENKE, '9')])).toBeLessThanOrEqual(2);
    expect(Math.min(...m.map(([, r]) => r))).toBeGreaterThan(mark(SENKE, '9')[1]);
    expect(arrival(SENKE).every((from) => inSight(SENKE, from, mark(SENKE, '9'), walk))).toBe(true);
  });

  it('der Guckpuschel taucht an den Räumen des Hauptwegs auf, der Reihe nach weiter weg; jeder Halt ist vom vorigen zu sehen, vom letzten der Übergang tiefer hinein', () => {
    for (const [id, list] of Object.entries(GUCK_HALTE)) {
      const f = RIFF_PLANS.find((p) => p.id === id)!;
      const halte = list.map((ch) => mark(f, ch));
      const steps = stepsBack(f);
      const far = halte.map((k) => steps.get(k.join(','))!);
      expect(far).toEqual([...far].sort((a, b) => a - b));
      for (const from of arrival(f)) expect([f.id, inSight(f, from, halte[0]!, walk)]).toEqual([f.id, true]);
      for (const [i, k] of halte.slice(1).entries()) {
        expect([f.id, i, inSight(f, halte[i]!, k, walk)]).toEqual([f.id, i, true]);
        expect(far[i + 1]! - far[i]!).toBeLessThanOrEqual(16);
      }
      expect([f.id, cellsOf(f, ahead(f)).some((t) => inSight(f, halte.at(-1)!, t, walk))]).toEqual([f.id, true]);
    }
  });

  it('vier Wesen, die es nur hier gibt: die Lichterfische, der Guckpuschel (Jonas folgt ihm), die Blubberkrake, der Sternenrochen; jedes mit seinen Plätzen', () => {
    expect(Object.keys(WESEN)).toEqual(['lichterfische', 'guckpuschel', 'blubberkrake', 'sternenrochen']);
    expect(Object.values(WESEN).map((w) => w.folgt)).toEqual([false, true, false, false]);
    for (const w of Object.values(WESEN))
      for (const ch of w.at)
        expect([w.name, ch, RIFF_PLANS.some((f) => cellsOf(f, ch).length)]).toEqual([w.name, ch, true]);
  });
});
