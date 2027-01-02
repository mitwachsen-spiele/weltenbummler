// Das Lichternetz (#255 X7a „Pläne mit Prüfungen“): die vier Zonen als Text-Pläne, geprüft mit den neutralen Prüfungen
// aus mitwachsen-inside.ts, mitwachsen-inside-zonen.ts und test-inside-plans.ts wie die Zonen von Garten oben, Eisgrotte,
// Glutküche, Wolkenschloss und Biberbau, dazu was die Hub-Seite „Pilzwelt öffnen“ (Teil H) für das Lichternetz verlangt:
// höchstens 30 Schritte zum Übergang zurück, Gänge 2 breit, Löcher je eine Stufe, keine Spitzkehre, das nächste Ziel vom
// Eingang jeder Zone in Sicht, 2 000 bis 2 400 begehbare Felder, erst hinab unter den Wald und dann hinauf ins Herz, das
// Moosnest gleich hinter der Hutklappe, drei schlafende Knoten, Glimmers Halte, die Mulden der Knollos, die Lamellen, der
// große Fadenknoten mit der Schleierdame und ein Geheimweg zurück zur Hutklappe.
// Plan: docs/games/lichternetz.md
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
  stairLanding,
  stairProblems,
  type FloorCell,
  type InsideFloor,
} from '../../mitwachsen-inside';
import { inSight, planArea, rampProblems } from '../../mitwachsen-inside-zonen';
import type { InsideDoor } from '../../mitwachsen-pack-types';
import {
  FADENVORHANG,
  FINDS,
  FIXED,
  GLIMMER_HALTE,
  GOALS,
  HAUPTWEG_STUFEN,
  HERZKNOTEN,
  KNOTEN,
  KNOTEN_RAUM,
  LAMELLE,
  LICHTERNETZ_DOOR,
  LICHTERNETZ_PLACE,
  LICHTERNETZ_PLANS,
  LICHTERNETZ_STAIRS,
  MULDE,
  PLAN_LIMITS,
  SCHLEIERDAME,
  VORHANG,
  WALK,
  WESEN,
  ZONE_GAP,
} from './mitwachsen-lichternetz';
import { FADENGAENGE, HERZ, KNOLLENKELLER, LAMELLENSAAL, LICHTERNETZ_ZONES } from './mitwachsen-lichternetz-zonen';
import { NEAR, parse, planTools } from '../../test-inside-plans';

/** Für die Prüfungen der Pläne ist das Bett fest wie in der gebauten Welt: Es darf keinen Gang verengen (wie in der Pyramide) */
const walk = (ch: string) => ch !== BED && WALK.has(ch);
/** Für die Sackgassen zählt das Bett als Ziel (`GOALS`), darum steht es dort mit auf dem Weg */
const walkBed = (ch: string) => WALK.has(ch);
const goal = (ch: string) => GOALS.has(ch);
/** Alle Zeichen der Pläne: Wand, alles Begehbare und das Feste */
const KNOWN = new Set([...WALK, '#', ...FIXED]);
const {
  cellsOf,
  cellsWhere,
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
} = planTools({ plans: LICHTERNETZ_PLANS, stairs: LICHTERNETZ_STAIRS, door: LICHTERNETZ_DOOR, walk });
/** Das Ziel vorn in einer Zone: das Loch tiefer hinein, im Herz die 9 vor dem großen Fadenknoten */
const ahead = (f: InsideFloor) => LICHTERNETZ_STAIRS.find((s) => s.floors[0] === f.id)?.ch ?? '9';
/** Der Hauptweg einer Zone: ein kürzester Weg vom Absatz des Eingangs zum Ziel vorn */
const mainWay = (f: InsideFloor) => shortestWay(f, arrival(f)[0]!, ahead(f));
const dist = (a: FloorCell, b: FloorCell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
/** Der kleinste Abstand zwischen zwei Gruppen von Feldern */
const gap = (a: readonly FloorCell[], b: readonly FloorCell[]) =>
  Math.min(...a.flatMap((x) => b.map((y) => dist(x, y))));
/** Wie viele Felder eines Zeichens jede Zone hat */
const perZone = (ch: string) => LICHTERNETZ_PLANS.map((f) => cellsOf(f, ch).length);
/** Das Merkfeld eines Raums (genau eins je Raum) */
const mark = (f: InsideFloor, ch: string) => cellsOf(f, ch)[0]!;
const ROOMS = [...'123456789'];
/**
 * Der Eingang eines Nebenraums, Feld für Feld: die begehbaren Felder draußen (das Bett mitgezählt), an die ein Feld des
 * Nebenraums grenzt; nur über sie hängt er am Rest der Zone
 */
const mouthOf = (f: InsideFloor, cells: readonly string[]): FloorCell[] => {
  const own = new Set(cells);
  const ok = new Set(cellsWhere(f, walkBed).map((k) => k.join(',')));
  const out = new Map<string, FloorCell>();
  for (const [c, r] of cells.map(parse))
    for (const [dc, dr] of NEAR) {
      const n = `${c + dc},${r + dr}`;
      if (ok.has(n) && !own.has(n)) out.set(n, [c + dc, r + dr]);
    }
  return [...out.values()];
};
/** Wie breit es in einer Reihe quer durch ein Feld begehbar ist (0, wenn das Feld selbst nicht begehbar ist) */
const across = (f: InsideFloor, c: number, r: number) => {
  if (!walk(planAt(f, c, r))) return 0;
  let n = 1;
  for (let x = c + 1; walk(planAt(f, x, r)); x++) n++;
  for (let x = c - 1; walk(planAt(f, x, r)); x--) n++;
  return n;
};

describe('Lichternetz: vier Zonen (#255 X7a)', () => {
  it('vier Zonen in der Größe ihres Platzes, ringsum Wand, nur bekannte Zeichen; sie passen mit Abstand in den Platz weit weg', () => {
    expect(LICHTERNETZ_PLANS.map((f) => f.id)).toEqual(['fadengaenge', 'knollenkeller', 'lamellensaal', 'herz']);
    for (const f of LICHTERNETZ_PLANS) {
      const z = LICHTERNETZ_ZONES[f.id as keyof typeof LICHTERNETZ_ZONES];
      expect(floorSize(f)).toEqual({ w: z.w, h: z.h });
      expect(f.at).toEqual(z.at);
      expect(rimProblems(f, (ch) => ch === '#')).toEqual([]);
      expect([...f.rows.join('')].filter((ch) => !KNOWN.has(ch))).toEqual([]);
    }
    const area = { x0: 0, y0: 0, x1: FAR_SIZE.w - 1, y1: FAR_SIZE.h - 1 };
    expect(fitProblems(area, LICHTERNETZ_PLANS, ZONE_GAP)).toEqual([]);
  });

  it('wie Skizze 8: Fadengänge unten links, Knollenkeller unten rechts, Lamellensaal oben rechts, Herz oben links', () => {
    const [a, b, c, d] = LICHTERNETZ_PLANS.map((f) => f.at);
    expect(a![0] < b![0] && a![1] === b![1]).toBe(true);
    expect(c![0] > d![0] && c![1] === d![1]).toBe(true);
    expect(d![1] > a![1] && c![1] > b![1]).toBe(true);
  });

  it('zusammen 2 000 bis 2 400 begehbare Felder (Issue: 2 000 bis 3 000, Hub-Seite: 1 800 bis 2 400), jede Zone mindestens 250', () => {
    const sizes = LICHTERNETZ_PLANS.map((f) => planArea(f, walk));
    const total = sizes.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(PLAN_LIMITS.size[0]);
    expect(total).toBeLessThanOrEqual(PLAN_LIMITS.size[1]);
    expect(sizes).toEqual([323, 556, 660, 575]); // gemessen; ändert sich ein Plan, hier mitziehen (#255 X7c Review: Erker am Lichtfenster, vorher 658)
    for (const n of sizes) expect(n).toBeGreaterThanOrEqual(250);
  });

  for (const f of LICHTERNETZ_PLANS)
    it(`${f.id}: alles erreichbar, Gänge mindestens 2 breit, höchstens 30 Schritte zum Übergang zurück`, () => {
      const steps = stepsBack(f);
      expect(steps.size).toBe(walkables(f).length);
      expect(narrowSpots(f, walk)).toEqual([]);
      expect(Math.max(...steps.values())).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
    });

  for (const f of LICHTERNETZ_PLANS)
    it(`${f.id}: Höhen bis 1, Löcher und Treppen je eine Stufe, jedes Feld mit seiner Höhe; Sackgassen höchstens 6 Felder, jede ist ein Nebenraum mit Fund`, () => {
      expect(levelProblems(f, walk, PLAN_LIMITS.level)).toEqual([]);
      expect(rampProblems(f, walk)).toEqual([]);
      expect(missingLevels(f)).toEqual([]);
      for (const p of pockets(f, walkBed, goal)) {
        expect(p.depth).toBeLessThanOrEqual(PLAN_LIMITS.deadEnd);
        expect(p.cells.some((k) => planAt(f, ...parse(k)) in FINDS)).toBe(true);
      }
    });

  it('vier Nebenräume mit Fund am Ende einer Sackgasse (Skizze 8): Wurzelkammer, Knollenlager, Lichtfenster, Sporenkammer, je Zone einer', () => {
    const found = LICHTERNETZ_PLANS.map((f) => Object.keys(FINDS).filter((ch) => cellsOf(f, ch).length));
    expect(found).toEqual([['S'], ['C'], ['D'], ['E']]);
    for (const f of LICHTERNETZ_PLANS)
      for (const ch of Object.keys(FINDS))
        for (const [c, r] of cellsOf(f, ch)) {
          expect(cellsOf(f, ch)).toHaveLength(1);
          expect(pockets(f, walkBed, goal).some((p) => p.cells.includes(`${c},${r}`))).toBe(true);
        }
  });

  it('kein Durchschlupf: je zwei begehbare Nachbarn liegen in einem gemeinsamen Quadrat 2 × 2 aus Boden (das Bett fest), auch schräg versetzt', () => {
    // narrowSpots prüft nur, ob jedes Feld in irgendeinem Quadrat liegt; zwei Felder in verschiedenen Quadraten, die sich
    // nur an einer Kante berühren, wären ein Gang 1 breit, den die Figur Feld für Feld doch geht
    for (const f of LICHTERNETZ_PLANS) {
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
          // die Quadrate, die beide Felder enthalten: bei einem Paar nebeneinander das obere und das untere, untereinander
          // das linke und das rechte
          const shared = dc ? [square(c, r - 1), square(c, r)] : [square(c - 1, r), square(c, r)];
          if (!shared.some(Boolean)) pinches.push(`${c},${r}→${c + dc},${r + dr}`);
        }
      expect([f.id, pinches]).toEqual([f.id, []]);
    }
  });

  it('jeder Nebenraum ist auch Feld für Feld eine Sackgasse: genau ein Eingang, 2 Felder breit (die Figur geht Feld für Feld, nicht in Quadraten)', () => {
    for (const f of LICHTERNETZ_PLANS)
      for (const p of pockets(f, walkBed, goal).filter((q) => q.cells.some((k) => planAt(f, ...parse(k)) in FINDS))) {
        const mouth = mouthOf(f, p.cells);
        const name = p.cells.map((k) => planAt(f, ...parse(k))).find((ch) => ch in FINDS);
        expect([f.id, name, groups(mouth).length, mouth.length]).toEqual([f.id, name, 1, 2]);
      }
  });

  it('höchstens eine Abzweigung je Raum: jeder Nebenraum zählt für den nächsten Raum 1 bis 9', () => {
    for (const f of LICHTERNETZ_PLANS) {
      const per = branchesPerRoom(f, ROOMS, pockets(f, walkBed, goal));
      for (const [room, n] of per) expect([f.id, room, n <= 1]).toEqual([f.id, room, true]);
    }
  });

  it('Löcher zwischen den Zonen: U Fadengänge–Knollenkeller, V Knollenkeller–Lamellensaal, W Lamellensaal–Herz, je 2 breit mit Absatz', () => {
    expect(stairProblems(LICHTERNETZ_PLANS, LICHTERNETZ_STAIRS, LICHTERNETZ_DOOR, walk)).toEqual([]);
    expect(LICHTERNETZ_STAIRS.map((s) => s.floors)).toEqual([
      ['fadengaenge', 'knollenkeller'],
      ['knollenkeller', 'lamellensaal'],
      ['lamellensaal', 'herz'],
    ]);
    for (const f of LICHTERNETZ_PLANS) expect(arrival(f)).toHaveLength(2);
  });

  it('erst hinab unter den Wald und in den Keller, dann hinauf unter den Hut und ins Herz: auf dem Hauptweg jeder Zone genau eine Stufe', () => {
    const net = LICHTERNETZ_PLANS.map((f) => {
      const moves = levelMoves(f, mainWay(f)).filter((d) => d !== 0);
      expect([f.id, moves.length]).toEqual([f.id, 1]);
      return moves[0];
    });
    expect(net).toEqual([...HAUPTWEG_STUFEN]);
  });

  it('der Hauptweg 1 bis 9: jeder Raum einmal, in der Reihe der Zonen, in jeder Zone weiter weg vom Übergang zurück', () => {
    const rooms = LICHTERNETZ_PLANS.map((f) => ROOMS.filter((ch) => cellsOf(f, ch).length));
    expect(rooms).toEqual([
      ['1', '2', '3'],
      ['4', '5'],
      ['6', '7'],
      ['8', '9'],
    ]);
    for (const f of LICHTERNETZ_PLANS) {
      const steps = stepsBack(f);
      const far = ROOMS.filter((ch) => cellsOf(f, ch).length).map((ch) => {
        expect(cellsOf(f, ch)).toHaveLength(1);
        return steps.get(mark(f, ch).join(','))!;
      });
      expect(far).toEqual([...far].sort((a, b) => a - b));
    }
  });

  it('das nächste Ziel ist vom Eingang jeder Zone in Sicht: die Löcher, im Herz die 9 vor dem großen Fadenknoten', () => {
    for (const f of LICHTERNETZ_PLANS) {
      const to = cellsOf(f, ahead(f));
      expect(to.length).toBeGreaterThanOrEqual(1);
      for (const from of arrival(f)) expect([f.id, to.some((t) => inSight(f, from, t, walk))]).toEqual([f.id, true]);
    }
  });

  it('keine Spitzkehre: der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher', () => {
    for (const f of LICHTERNETZ_PLANS) expect([f.id, turnsBack(mainWay(f))]).toEqual([f.id, []]);
  });

  it('Gänge und Räume (Skizze 9: „Gänge 2 Felder breit“): der lange Gang (2) und der Gang ins Herz (8) genau 2 breit, die Räume 1, 3, 4, 5, 6, 7, 9 mindestens 6', () => {
    for (const [f, ch] of [
      [FADENGAENGE, '2'],
      [HERZ, '8'],
    ] as const)
      expect([ch, widthAt(f, ...mark(f, ch))]).toEqual([ch, 2]);
    for (const [f, ch] of [
      [FADENGAENGE, '1'],
      [FADENGAENGE, '3'],
      [KNOLLENKELLER, '4'],
      [KNOLLENKELLER, '5'],
      [LAMELLENSAAL, '6'],
      [LAMELLENSAAL, '7'],
      [HERZ, '9'],
    ] as const)
      expect([ch, widthAt(f, ...mark(f, ch)) >= 6]).toEqual([ch, true]);
  });

  it('der lange Gang (2) zwischen Erdwänden: genau 2 breit über mindestens 8 Reihen, geradeaus nach Norden vom Raum am Eingang zum ersten Knoten, breiter nur an der Mündung der Wurzelkammer', () => {
    const [c, r] = mark(FADENGAENGE, '2');
    // Reihe für Reihe vom Merkfeld 2 aus nach beiden Seiten, solange es schmaler ist als ein Raum (der Raum am Eingang und
    // der Raum mit dem ersten Knoten sind mindestens 10 breit und beenden den Gang)
    const reihen = (dr: number) => {
      const out: number[] = [];
      for (let y = r + dr; across(FADENGAENGE, c, y) > 0 && across(FADENGAENGE, c, y) < 10; y += dr) out.push(y);
      return out;
    };
    const gang = [...reihen(-1), r, ...reihen(1)];
    expect(gang.filter((y) => across(FADENGAENGE, c, y) === 2).length).toBeGreaterThanOrEqual(8);
    const breit = gang.filter((y) => across(FADENGAENGE, c, y) !== 2);
    expect(breit).toHaveLength(2); // nur die Mündung der Wurzelkammer
    const s = mark(FADENGAENGE, 'S');
    expect(breit).toContain(s[1]);
    const [lo, hi] = [Math.min(...gang), Math.max(...gang)];
    expect(mark(FADENGAENGE, '1')[1]).toBeLessThan(lo);
    expect(mark(FADENGAENGE, '3')[1]).toBeGreaterThan(hi);
    expect(across(FADENGAENGE, c, lo - 1)).toBeGreaterThanOrEqual(10);
    expect(across(FADENGAENGE, c, hi + 1)).toBeGreaterThanOrEqual(10);
  });
});

describe('Lichternetz: Moosnest, Hutklappe und Raus (#255 X7a)', () => {
  /** Eine Hutklappe draußen am Weltenpilz, irgendwo (2 breit, die Reihe davor); wo sie liegt, kommt mit Schritt b */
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
  const EARTH: Cell = { h: 3, ground: 'stone', deco: null, region: 'border', solid: true };
  const FLOOR: Cell = { h: 1, ground: 'stone', deco: null, region: 'pilze', solid: false };
  const look = (bed: 'drinnen' | 'draussen') => ({
    fill: EARTH,
    cellOf: (ch: string, level: number) =>
      ch === BED
        ? { ...FLOOR, h: 1 + level, deco: 'bed' as const, solid: true }
        : walk(ch)
          ? { ...FLOOR, h: 1 + level }
          : { ...EARTH, h: 3 + level },
    walk: walkBed,
    gap: ZONE_GAP,
    door: LICHTERNETZ_DOOR.ch,
    stairs: LICHTERNETZ_STAIRS,
    bed,
  });

  it('ein Bett drinnen, das Moosnest in den Fadengängen: gebaut in den Platz des Lichternetzes weit weg (nur dort, ganz), mit dem Bett draußen wäre es falsch', () => {
    expect(perZone(BED)).toEqual([1, 0, 0, 0]);
    const map = new Map<string, Cell>();
    const built = buildInside(farSlot('lichternetz', DOOR), LICHTERNETZ_PLANS, map, look('drinnen'));
    expect(built.bed).toBeDefined();
    expect(map.size).toBe(FAR_SIZE.w * FAR_SIZE.h);
    const a = FAR_SLOTS.lichternetz.area;
    const inSlot = ([x, y]: readonly number[]) => x! >= a.x0 && x! <= a.x1 && y! >= a.y0 && y! <= a.y1;
    expect([...map.keys()].map(parse).every(inSlot)).toBe(true);
    expect(inSlot(built.bed!)).toBe(true);
    expect(built.way?.gate).toEqual(DOOR.gate);
    expect(built.way?.stairs.size).toBe(2 * 2 * LICHTERNETZ_STAIRS.length); // jedes Loch in beide Richtungen
    expect(() => buildInside(farSlot('lichternetz', DOOR), LICHTERNETZ_PLANS, new Map(), look('draussen'))).toThrow(
      /Betten/,
    );
  });

  it('das Moosnest gleich hinter dem Eingang: ringsum Boden (Aufwachen in jeder Drehung), höchstens 5 Schritte, nicht am Hauptweg', () => {
    const bed = mark(FADENGAENGE, BED);
    expect(ringOf(FADENGAENGE, bed).filter((ch) => ch !== '.')).toEqual([]);
    const steps = stepsBack(FADENGAENGE);
    const beside = NEAR.map(([dc, dr]) => steps.get(`${bed[0] + dc},${bed[1] + dr}`)!);
    expect(Math.min(...beside)).toBeLessThanOrEqual(PLAN_LIMITS.bed);
    expect(mainWay(FADENGAENGE).filter(([c, r]) => Math.abs(c - bed[0]) <= 1 && Math.abs(r - bed[1]) <= 1)).toEqual([]);
  });

  it('das Moosnest in einer Nische: an drei Seiten Erde nah am Nest, ein Raum für sich am Raum am Eingang; als Ziel keine Abzweigung', () => {
    const bed = mark(FADENGAENGE, BED);
    const zu = NEAR.filter(([dc, dr]) =>
      [1, 2, 3].some((n) => planAt(FADENGAENGE, bed[0] + dc * n, bed[1] + dr * n) === '#'),
    );
    expect(zu).toHaveLength(3);
    const um = pockets(FADENGAENGE, walkBed, () => false).filter((p) => p.cells.includes(bed.join(',')));
    const nische = um.reduce((a, b) => (b.cells.length < a.cells.length ? b : a));
    expect(nische.cells.length).toBeLessThanOrEqual(30);
    const ring = [-1, 0, 1].flatMap((dc) => [-1, 0, 1].map((dr) => `${bed[0] + dc},${bed[1] + dr}`));
    expect(ring.every((k) => nische.cells.includes(k))).toBe(true);
    expect(nische.cells.some((k) => ROOMS.includes(planAt(FADENGAENGE, ...parse(k))))).toBe(false);
    expect(pockets(FADENGAENGE, walkBed, goal).some((p) => p.cells.includes(bed.join(',')))).toBe(false);
  });

  it('die Hutklappe: nur in den Fadengängen, 2 Felder nebeneinander am Rand, dahinter fest, davor der Raum am Eingang (1) wenige Schritte weit', () => {
    expect(perZone('T')).toEqual([2, 0, 0, 0]);
    const [a, b] = cellsOf(FADENGAENGE, 'T');
    expect(a![1]).toBe(b![1]);
    expect(Math.abs(a![0] - b![0])).toBe(1);
    expect(planAt(FADENGAENGE, a![0], a![1] - 1)).toBe('#');
    expect(stairLanding(FADENGAENGE, 'T', walk).filter(([, r]) => r === a![1] + 1)).toHaveLength(2);
    expect(stepsBack(FADENGAENGE).get(mark(FADENGAENGE, '1').join(','))).toBeLessThanOrEqual(8);
  });

  it('raus geht von überall: jede Zone hängt über ihr Loch zurück an der Hutklappe, der Weg drinnen kennt sie', () => {
    const built = buildInside(farSlot('lichternetz', DOOR), LICHTERNETZ_PLANS, new Map(), look('drinnen'));
    expect(built.way?.inner).toHaveLength(2);
    expect(built.way?.landing).toHaveLength(2);
    expect(LICHTERNETZ_PLACE.floors).toBe(LICHTERNETZ_PLANS);
    expect(LICHTERNETZ_PLACE.door).toBe(LICHTERNETZ_DOOR);
    expect(LICHTERNETZ_PLACE.walk(KNOTEN)).toBe(true);
    expect(LICHTERNETZ_PLACE.walk(HERZKNOTEN)).toBe(false);
    for (const f of LICHTERNETZ_PLANS)
      expect(back(f)).toBe(f.id === 'fadengaenge' ? 'T' : LICHTERNETZ_STAIRS.find((s) => s.floors[1] === f.id)!.ch);
  });
});

describe('Lichternetz: der Geheimweg, der Fadenvorhang (#255 X7a)', () => {
  const way = secretWay(FADENVORHANG, ahead);

  it('genau einer, im Herz (dem Schlussraum mit der 9): zwei Felder Vorhang in der geraden Wand, davor je ein Feld Boden', () => {
    expect(perZone(VORHANG.wall)).toEqual([0, 0, 0, 2]);
    expect(FADENVORHANG.floor).toBe(HERZ.id);
    expect(cellsOf(HERZ, VORHANG.wall)).toEqual(expect.arrayContaining(way.wall));
    expect(way.problems).toEqual([]);
    const [a, b] = way.wall;
    const along: FloorCell = [b![0] - a![0], b![1] - a![1]];
    for (const [c, r] of [
      [a![0] - along[0], a![1] - along[1]],
      [b![0] + along[0], b![1] + along[1]],
    ] as const)
      expect(planAt(HERZ, c, r)).toBe('#');
  });

  it('nie nötig und nah: ohne ihn ist alles zu Fuß erreichbar (er ist Wand), höchstens 30 Schritte von der Ankunft', () => {
    expect(walk(VORHANG.wall)).toBe(false);
    expect(way.fromSteps).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
  });

  it('durch die Fadenröhre zurück zur Hutklappe: drüben Boden vor dem Ende der Röhre, wenige Schritte zur Klappe und zum Moosnest', () => {
    expect(FADENVORHANG.toFloor).toBe(FADENGAENGE.id);
    expect(perZone(VORHANG.back)).toEqual([2, 0, 0, 0]);
    expect(cellsOf(FADENGAENGE, VORHANG.back)).toEqual(expect.arrayContaining(way.pic));
    expect(inWallProblems(FADENGAENGE, way.pic)).toEqual([]);
    expect(way.toBack).toBeLessThanOrEqual(10);
    expect(way.toBed).toBeLessThanOrEqual(15);
  });

  it('er spart den Weg zurück durch alle Zonen (über 90 Schritte zu Fuß); daneben Platz für den Wegweiser mit dem Bett (#255 K3)', () => {
    expect(way.walkBack).toBeGreaterThan(90);
    expect(way.signSpot).toBe(true);
  });
});

describe('Lichternetz: Knoten, Glimmer, Knollos, Lamellen, Herz und Schleierdame (#255 X7a)', () => {
  it('drei schlafende Knoten, je 2 × 2 Boden, in den Räumen 3, 5 und 7, vom Merkfeld zu sehen und nah daran; im Herz keiner', () => {
    expect(perZone(KNOTEN)).toEqual([4, 4, 4, 0]);
    for (const f of LICHTERNETZ_PLANS.slice(0, 3)) {
      const k = cellsOf(f, KNOTEN);
      expect(groups(k)).toHaveLength(1);
      expect(new Set(k.map(([c]) => c)).size).toBe(2);
      const m = mark(f, KNOTEN_RAUM[f.id as keyof typeof KNOTEN_RAUM]);
      expect([f.id, gap(k, [m]) <= 4]).toEqual([f.id, true]);
      expect([f.id, k.some((t) => inSight(f, m, t, walk))]).toEqual([f.id, true]);
      // der Knoten liegt neben dem Hauptweg, nicht darauf: Jonas geht zu ihm hin und läuft hinein
      expect([f.id, gap(k, mainWay(f)) <= 4]).toEqual([f.id, true]);
    }
  });

  it('Glimmer wartet an jedem Raum des Hauptwegs, der Reihe nach weiter weg; jeder Halt ist vom vorigen zu sehen, vom letzten das Loch tiefer hinein', () => {
    expect(Object.keys(GLIMMER_HALTE)).toEqual(LICHTERNETZ_PLANS.map((f) => f.id));
    for (const f of LICHTERNETZ_PLANS) {
      const halte = GLIMMER_HALTE[f.id as keyof typeof GLIMMER_HALTE].map((ch) => mark(f, ch));
      const steps = stepsBack(f);
      const far = halte.map((k) => steps.get(k.join(','))!);
      expect(far).toEqual([...far].sort((a, b) => a - b));
      // vom Absatz des Eingangs sieht Jonas den ersten Halt, von jedem Halt den nächsten (höchstens 16 Schritte weiter)
      for (const from of arrival(f)) expect([f.id, inSight(f, from, halte[0]!, walk)]).toEqual([f.id, true]);
      for (const [i, k] of halte.slice(1).entries()) {
        expect([f.id, i, inSight(f, halte[i]!, k, walk)]).toEqual([f.id, i, true]);
        expect(far[i + 1]! - far[i]!).toBeLessThanOrEqual(16);
      }
      const last = halte.at(-1)!;
      expect([f.id, cellsOf(f, ahead(f)).some((t) => inSight(f, last, t, walk))]).toEqual([f.id, true]);
    }
  });

  it('die Knollos dösen in sechs Mulden in der Wand der zwei runden Kammern des Knollenkellers, je drei, jede mit Boden davor', () => {
    expect(perZone(MULDE)).toEqual([0, 6, 0, 0]);
    const mulden = cellsOf(KNOLLENKELLER, MULDE);
    for (const k of mulden) expect(inWallProblems(KNOLLENKELLER, [k])).toEqual([]);
    const four = mark(KNOLLENKELLER, '4');
    expect(mulden.filter(([c]) => c < four[0])).toHaveLength(3);
    expect(mulden.filter(([c]) => c > four[0])).toHaveLength(3);
    // die Kammern liegen links und rechts des Hauptwegs, nicht auf ihm: Jonas geht an den Knollos vorbei
    expect(gap(mulden, mainWay(KNOLLENKELLER))).toBeGreaterThanOrEqual(6);
  });

  it('die Lamellen: dünne Wände (1 breit, mindestens 4 lang) frei im Lamellensaal, nebeneinander je 2 Felder Gang dazwischen, in der Mitte der Weg geradeaus', () => {
    expect(perZone(LAMELLE).map((n) => n > 0)).toEqual([false, false, true, false]);
    const lam = groups(cellsOf(LAMELLENSAAL, LAMELLE)).sort((a, b) => a[0]![0] - b[0]![0]);
    expect(lam).toHaveLength(8);
    for (const l of lam) {
      expect(new Set(l.map(([c]) => c)).size).toBe(1);
      expect(l.length).toBeGreaterThanOrEqual(4);
      expect(leansOnWall(LAMELLENSAAL, l)).toBe(false);
    }
    const cols = lam.map((l) => l[0]![0]);
    const steps = cols.slice(1).map((c, i) => c - cols[i]!);
    expect(steps).toEqual([3, 3, 3, 5, 3, 3, 3]); // je 2 Felder Gang, in der Mitte 4
    // nach außen kürzer wie unter einem runden Hut, links und rechts gleich
    const len = lam.map((l) => l.length);
    expect(len).toEqual([...len].reverse());
    expect(len.slice(0, 4)).toEqual([...len.slice(0, 4)].sort((a, b) => a - b));
    // die Mitte ist der Weg: vom 6 sieht man zwischen den mittleren Lamellen hindurch zum 7
    const [six, seven] = [mark(LAMELLENSAAL, '6'), mark(LAMELLENSAAL, '7')];
    expect(six[0] > cols[3]! && six[0] < cols[4]! && seven[0] > cols[3]! && seven[0] < cols[4]!).toBe(true);
  });

  it('der große Fadenknoten: 4 × 4 frei im Herz (ringsum Boden), die 9 gleich davor, vom Absatz des Lochs zu sehen', () => {
    const g = cellsOf(HERZ, HERZKNOTEN);
    expect(perZone(HERZKNOTEN)).toEqual([0, 0, 0, 16]);
    expect(groups(g)).toHaveLength(1);
    expect(new Set(g.map(([c]) => c)).size).toBe(4);
    expect(leansOnWall(HERZ, g)).toBe(false);
    expect(gap(g, [mark(HERZ, '9')])).toBeLessThanOrEqual(2);
    expect(arrival(HERZ).some((from) => g.some((t) => inSight(HERZ, from, t, walk)))).toBe(true);
  });

  it('die Schleierdame: 2 × 2 frei im Herz schräg hinter dem großen Fadenknoten (weiter weg vom Loch), nah an ihm, vom Gang zu sehen', () => {
    const q = cellsOf(HERZ, SCHLEIERDAME);
    expect(perZone(SCHLEIERDAME)).toEqual([0, 0, 0, 4]);
    expect(groups(q)).toHaveLength(1);
    expect(leansOnWall(HERZ, q)).toBe(false);
    const g = cellsOf(HERZ, HERZKNOTEN);
    expect(gap(q, g)).toBeLessThanOrEqual(4);
    expect(Math.min(...q.map(([, r]) => r))).toBeGreaterThan(Math.max(...g.map(([, r]) => r)));
    // schräg hinter dem Knoten, nicht in seinem Schatten: vom Gang (8) aus am Knoten vorbei zu sehen (Review #255 X7d:
    // genau dahinter verdeckte er sie bei der Ankunft ganz)
    expect(q.some((t) => inSight(HERZ, mark(HERZ, '8'), t, walk))).toBe(true);
  });

  it('drei Wesen, die es nur hier gibt: Glimmer (Jonas folgt ihm), die Knollos in den Mulden, die Schleierdame; jedes mit seinen Plätzen', () => {
    expect(Object.keys(WESEN)).toEqual(['glimmer', 'knollos', 'schleierdame']);
    expect(Object.values(WESEN).map((w) => w.folgt)).toEqual([true, false, false]);
    for (const w of Object.values(WESEN))
      for (const ch of w.at)
        expect([w.name, ch, LICHTERNETZ_PLANS.some((f) => cellsOf(f, ch).length)]).toEqual([w.name, ch, true]);
  });
});
