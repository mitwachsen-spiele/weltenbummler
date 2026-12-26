// Die Glutküche von innen (#255 X4a „Pläne mit Prüfungen“): die vier Zonen als Text-Pläne, geprüft mit den neutralen
// Prüfungen aus mitwachsen-inside.ts, mitwachsen-inside-zonen.ts und test-inside-plans.ts wie die Zonen des Gartens oben
// und der Eisgrotte, dazu was die Hub-Seite „Geheimorte für alle Welten“ für die Glutküche verlangt: höchstens 30
// Schritte zum Übergang zurück, Rampen je eine Stufe hoch, keine Spitzkehre, das nächste Ziel vom Eingang jeder Zone in
// Sicht, 2 000 bis 3 000 begehbare Felder, die Gästestube gleich hinter der Ofenklappe, der Kochplatz geradeaus vor dem
// Kessel ohne Weg um ihn herum, die Tafel ohne Weg um sie herum, die Topf-Orgel nicht im Takt, ein Geheimweg zurück in
// den warmen Gang.
// Plan: docs/games/glutkueche.md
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
  type FloorCell,
  type InsideFloor,
} from '../../mitwachsen-inside';
import { inSight, planArea, rampProblems } from '../../mitwachsen-inside-zonen';
import type { InsideDoor } from '../../mitwachsen-pack-types';
import {
  BACKSTUBE,
  BANK,
  DURCH,
  DURCHREICHE,
  FINDS,
  FIXED,
  GLUTKUECHE_DOOR,
  GLUTKUECHE_PLACE,
  GLUTKUECHE_PLANS,
  GLUTKUECHE_STAIRS,
  GLUTKUECHE_ZONES,
  GOALS,
  KESSEL,
  KOCHPLATZ,
  KUECHENHALLE,
  OFEN,
  OFENBANK,
  PLAN_LIMITS,
  SPEISESAAL,
  TAFEL,
  TOPF,
  TRITT,
  WALK,
  WARMGANG,
  WESEN,
  ZONE_GAP,
  ZUTATEN,
} from './mitwachsen-glutkueche';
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
  walkables,
  shortestWay,
  widthAt,
  back,
  stepsBack,
  arrival,
  frontOf,
  branchesPerRoom,
  inWallProblems,
  leansOnWall,
  turnsBack,
  secretWay,
} = planTools({ plans: GLUTKUECHE_PLANS, stairs: GLUTKUECHE_STAIRS, door: GLUTKUECHE_DOOR, walk });
/** Das Ziel vorn in einer Zone: die Treppe tiefer hinein, in der Küchenhalle der Kessel */
const ahead = (f: InsideFloor) => GLUTKUECHE_STAIRS.find((s) => s.floors[0] === f.id)?.ch ?? KESSEL;
/** Wohin der Hauptweg einer Zone führt: zur Treppe tiefer hinein, in der Küchenhalle auf den Kochplatz */
const goalOf = (f: InsideFloor) => (ahead(f) === KESSEL ? KOCHPLATZ : ahead(f));
/** Der Hauptweg einer Zone: ein kürzester Weg vom Absatz des Eingangs zum Ziel vorn */
const mainWay = (f: InsideFloor) => shortestWay(f, arrival(f)[0]!, goalOf(f));
const dist = (a: FloorCell, b: FloorCell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

describe('Glutküche: vier Zonen (#255 X4a)', () => {
  it('vier Zonen in der Größe ihres Platzes, ringsum Wand, nur bekannte Zeichen; sie passen mit Abstand in den Platz weit weg', () => {
    expect(GLUTKUECHE_PLANS.map((f) => f.id)).toEqual(['warmgang', 'backstube', 'speisesaal', 'kuechenhalle']);
    for (const f of GLUTKUECHE_PLANS) {
      const z = GLUTKUECHE_ZONES[f.id as keyof typeof GLUTKUECHE_ZONES];
      expect(floorSize(f)).toEqual({ w: z.w, h: z.h });
      expect(f.at).toEqual(z.at);
      const { w, h } = floorSize(f);
      for (let c = 0; c < w; c++) expect([planAt(f, c, 0), planAt(f, c, h - 1)]).toEqual(['#', '#']);
      for (let r = 0; r < h; r++) expect([planAt(f, 0, r), planAt(f, w - 1, r)]).toEqual(['#', '#']);
      expect([...f.rows.join('')].filter((ch) => !KNOWN.has(ch))).toEqual([]);
    }
    const area = { x0: 0, y0: 0, x1: FAR_SIZE.w - 1, y1: FAR_SIZE.h - 1 };
    expect(fitProblems(area, GLUTKUECHE_PLANS, ZONE_GAP)).toEqual([]);
  });

  it('zusammen 2 000 bis 3 000 begehbare Felder (XL wie die Pyramide), der warme Gang mindestens 250, jede Halle mindestens 500', () => {
    const sizes = GLUTKUECHE_PLANS.map((f) => planArea(f, walk));
    const total = sizes.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(PLAN_LIMITS.size[0]);
    expect(total).toBeLessThanOrEqual(PLAN_LIMITS.size[1]);
    expect(sizes).toEqual([269, 559, 641, 666]); // gemessen; ändert sich ein Plan, hier mitziehen
    expect(sizes[0]).toBeGreaterThanOrEqual(250);
    for (const n of sizes.slice(1)) expect(n).toBeGreaterThanOrEqual(500);
  });

  for (const f of GLUTKUECHE_PLANS)
    it(`${f.id}: alles zu Fuß erreichbar, Gänge mindestens 2 breit, höchstens 30 Schritte zum Übergang zurück`, () => {
      const all = walkables(f);
      const start = all.find(([c, r]) => planAt(f, c, r) === back(f))!;
      expect(reachInFloor(f, start, walk).size).toBe(all.length);
      expect(narrowSpots(f, walk)).toEqual([]);
      const steps = stepsBack(f);
      expect(steps.size).toBe(all.length);
      expect(Math.max(...steps.values())).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
    });

  for (const f of GLUTKUECHE_PLANS)
    it(`${f.id}: Höhen bis 1, Rampen je eine Stufe hoch; Sackgassen höchstens 6 Felder, jede ist ein Nebenraum mit Fund`, () => {
      expect(levelProblems(f, walk, PLAN_LIMITS.level)).toEqual([]);
      expect(rampProblems(f, walk)).toEqual([]);
      for (const p of pockets(f, walkBed, goal)) {
        expect(p.depth).toBeLessThanOrEqual(PLAN_LIMITS.deadEnd);
        expect(p.cells.some((k) => planAt(f, ...parse(k)) in FINDS)).toBe(true);
      }
    });

  it('sechs Nebenräume mit Fund am Ende einer Sackgasse (Skizze 7b): Vorrats- und Gewürzstube im warmen Gang, Mühlenkammer und Aschenest in der Backstube, Teestube im Saal, Blasebalgkammer in der Halle', () => {
    const found = GLUTKUECHE_PLANS.map((f) => Object.keys(FINDS).filter((ch) => cellsOf(f, ch).length));
    expect(found).toEqual([['R', 'C'], ['D', 'E'], ['F'], ['G']]);
    for (const f of GLUTKUECHE_PLANS)
      for (const ch of Object.keys(FINDS))
        for (const [c, r] of cellsOf(f, ch)) {
          expect(cellsOf(f, ch)).toHaveLength(1);
          expect(pockets(f, walkBed, goal).some((p) => p.cells.includes(`${c},${r}`))).toBe(true);
        }
  });

  it('höchstens eine Abzweigung je Raum (Hub-Seite, Verlaufen): jeder Nebenraum zählt für den nächsten Raum 1 bis 9', () => {
    for (const f of GLUTKUECHE_PLANS) {
      const per = branchesPerRoom(f, [...'123456789'], pockets(f, walkBed, goal));
      for (const [room, n] of per) expect([f.id, room, n <= 1]).toEqual([f.id, room, true]);
    }
  });

  it('Treppen: Gang–Backstube (U), Backstube–Speisesaal (V), Speisesaal–Küchenhalle (W), je 2 breit mit Absatz', () => {
    expect(stairProblems(GLUTKUECHE_PLANS, GLUTKUECHE_STAIRS, GLUTKUECHE_DOOR, walk)).toEqual([]);
    expect(GLUTKUECHE_STAIRS.map((s) => s.floors)).toEqual([
      ['warmgang', 'backstube'],
      ['backstube', 'speisesaal'],
      ['speisesaal', 'kuechenhalle'],
    ]);
    for (const f of GLUTKUECHE_PLANS) expect(arrival(f)).toHaveLength(2);
  });

  it('ein Haus mit Stockwerken: auf dem Hauptweg jeder Zone je eine Stufe in eine Richtung, die Backstube tiefer, der Saal hinauf', () => {
    const steps = GLUTKUECHE_PLANS.map((f) => {
      const levels = mainWay(f).map(([c, r]) => levelAt(f, c, r));
      const moves = levels.slice(1).map((l, i) => l - levels[i]!);
      expect(moves.filter((d) => d > 0).length * moves.filter((d) => d < 0).length).toBe(0); // nie hinauf und hinab
      return moves.reduce((a, b) => a + b, 0);
    });
    expect(steps).toEqual([0, -1, 1, -1]);
  });

  it('der Hauptweg 1 bis 9: jeder Raum einmal, in der Reihe der Zonen, in jeder Zone weiter weg vom Übergang zurück', () => {
    const rooms = GLUTKUECHE_PLANS.map((f) => [...'123456789'].filter((ch) => cellsOf(f, ch).length));
    expect(rooms).toEqual([
      ['1', '2', '3'],
      ['4', '5'],
      ['6', '7'],
      ['8', '9'],
    ]);
    for (const f of GLUTKUECHE_PLANS) {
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

  it('das nächste Ziel ist vom Eingang jeder Zone in Sicht: die Treppe tiefer hinein, in der Küchenhalle der Kessel', () => {
    for (const f of GLUTKUECHE_PLANS) {
      const to = cellsOf(f, ahead(f));
      expect(to.length).toBeGreaterThanOrEqual(2);
      for (const from of arrival(f)) expect(to.some((t) => inSight(f, from, t, walk))).toBe(true);
    }
  });

  it('keine Spitzkehre: der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher', () => {
    for (const f of GLUTKUECHE_PLANS) expect([f.id, turnsBack(mainWay(f))]).toEqual([f.id, []]);
  });

  it('Gänge und Räume: Gang (2), Mehlgang (4), Aufgang (6) und Gang (8) 3 breit, der Gang mit der Topf-Orgel (3) 4; je Zone mindestens 5 Felder Gang am Hauptweg; die Räume mindestens 6 breit', () => {
    for (const [f, ch, w] of [
      [WARMGANG, '2', 3],
      [WARMGANG, '3', 4],
      [BACKSTUBE, '4', 3],
      [SPEISESAAL, '6', 3],
      [KUECHENHALLE, '8', 3],
    ] as const)
      expect([ch, widthAt(f, ...cellsOf(f, ch)[0]!)]).toEqual([ch, w]);
    for (const f of GLUTKUECHE_PLANS) {
      const corridor = mainWay(f).filter(([c, r]) => widthAt(f, c, r) <= 4);
      expect(corridor.length).toBeGreaterThanOrEqual(5);
    }
    for (const [f, ch] of [
      [WARMGANG, '1'],
      [BACKSTUBE, '5'],
      [SPEISESAAL, '7'],
      [KUECHENHALLE, '9'],
    ] as const)
      expect(widthAt(f, ...cellsOf(f, ch)[0]!)).toBeGreaterThanOrEqual(6);
  });
});

describe('Glutküche: Bett, Tür und Raus (#255 X4a)', () => {
  /** Eine Ofenklappe draußen am Berg, irgendwo (2 breit, die Reihe davor); wo sie steht, kommt mit Schritt b */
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
  const STONE: Cell = { h: 3, ground: 'stone', deco: null, region: 'border', solid: true };
  const FLOOR: Cell = { h: 1, ground: 'stone', deco: null, region: 'lava', solid: false };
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
    door: GLUTKUECHE_DOOR.ch,
    stairs: GLUTKUECHE_STAIRS,
    bed,
  });

  it('ein Bett drinnen, Oma Glimms Ofenbett: gebaut in den Platz weit weg (nur dort, ganz), mit dem Bett draußen wäre es falsch', () => {
    expect(GLUTKUECHE_PLANS.map((f) => cellsOf(f, BED).length)).toEqual([1, 0, 0, 0]);
    const map = new Map<string, Cell>();
    const built = buildInside(farSlot('glutkueche', DOOR), GLUTKUECHE_PLANS, map, look('drinnen'));
    expect(built.bed).toBeDefined();
    expect(map.size).toBe(FAR_SIZE.w * FAR_SIZE.h);
    const a = FAR_SLOTS.glutkueche.area;
    const inSlot = ([x, y]: readonly number[]) => x! >= a.x0 && x! <= a.x1 && y! >= a.y0 && y! <= a.y1;
    expect([...map.keys()].map(parse).every(inSlot)).toBe(true);
    expect(inSlot(built.bed!)).toBe(true);
    expect(built.way?.gate).toEqual(DOOR.gate); // hinein geht es draußen durch die Ofenklappe
    expect(built.way?.stairs.size).toBe(2 * 2 * GLUTKUECHE_STAIRS.length); // jede Treppe in beide Richtungen
    expect(() => buildInside(farSlot('glutkueche', DOOR), GLUTKUECHE_PLANS, new Map(), look('draussen'))).toThrow(
      /Betten/,
    );
  });

  it('die Gästestube gleich hinter der Ofenklappe: ringsum ums Bett Boden (Aufwachen in jeder Drehung), höchstens 5 Schritte, nicht am Hauptweg', () => {
    const [bc, br] = cellsOf(WARMGANG, BED)[0]!;
    const around = [-1, 0, 1].flatMap((dc) =>
      [-1, 0, 1].filter((dr) => dc || dr).map((dr) => planAt(WARMGANG, bc + dc, br + dr)),
    );
    expect(around.filter((ch) => ch !== '.')).toEqual([]);
    const steps = stepsBack(WARMGANG);
    const beside = NEAR.map(([dc, dr]) => steps.get(`${bc + dc},${br + dr}`)!);
    expect(Math.min(...beside)).toBeLessThanOrEqual(PLAN_LIMITS.bed);
    // der Hauptweg von der Ofenklappe zur Treppe führt am Bett vorbei, nie durch den Ring ums Bett
    expect(mainWay(WARMGANG).filter(([c, r]) => Math.abs(c - bc) <= 1 && Math.abs(r - br) <= 1)).toEqual([]);
  });

  it('die Ofenklappe: nur im warmen Gang, 2 Felder nebeneinander am Rand, dahinter Wand, davor der Raum an der Klappe (1) wenige Schritte weit', () => {
    expect(GLUTKUECHE_PLANS.map((f) => cellsOf(f, 'T').length)).toEqual([2, 0, 0, 0]);
    const [a, b] = cellsOf(WARMGANG, 'T');
    expect(a![1]).toBe(b![1]);
    expect(Math.abs(a![0] - b![0])).toBe(1);
    expect(planAt(WARMGANG, a![0], a![1] - 1)).toBe('#'); // dahinter der Berg: die Klappe hinaus
    expect(stairLanding(WARMGANG, 'T', walk).filter(([, r]) => r === a![1] + 1)).toHaveLength(2);
    expect(stepsBack(WARMGANG).get(cellsOf(WARMGANG, '1')[0]!.join(','))).toBeLessThanOrEqual(8);
  });

  it('raus geht von überall: jede Zone hängt über ihre Treppe zurück an der Ofenklappe, der Weg drinnen kennt sie', () => {
    const built = buildInside(farSlot('glutkueche', DOOR), GLUTKUECHE_PLANS, new Map(), look('drinnen'));
    expect(built.way?.inner).toHaveLength(2);
    expect(built.way?.landing).toHaveLength(2);
    expect(GLUTKUECHE_PLACE.floors).toBe(GLUTKUECHE_PLANS);
    expect(GLUTKUECHE_PLACE.door).toBe(GLUTKUECHE_DOOR);
    expect(GLUTKUECHE_PLACE.walk(KOCHPLATZ)).toBe(true);
    expect(GLUTKUECHE_PLACE.walk(KESSEL)).toBe(false);
    for (const f of GLUTKUECHE_PLANS)
      expect(back(f)).toBe(f.id === 'warmgang' ? 'T' : GLUTKUECHE_STAIRS.find((s) => s.floors[1] === f.id)!.ch);
  });
});

describe('Glutküche: der Geheimweg, die Durchreiche (#255 X4a)', () => {
  const way = secretWay(DURCHREICHE, ahead);

  it('genau einer, in der Küchenhalle (dem Schlussraum mit der 9): zwei Felder Durchreiche in der geraden Wand, davor je ein Feld Boden', () => {
    expect(GLUTKUECHE_PLANS.map((f) => cellsOf(f, DURCH.wall).length)).toEqual([0, 0, 0, 2]);
    expect(DURCHREICHE.floor).toBe(KUECHENHALLE.id);
    expect(cellsOf(KUECHENHALLE, DURCH.wall)).toEqual(expect.arrayContaining(way.wall));
    expect(way.problems).toEqual([]);
    // in einer geraden Wand: die Felder neben der Durchreiche in derselben Wand sind auch Wand
    const [a, b] = way.wall;
    const along: FloorCell = [b![0] - a![0], b![1] - a![1]];
    for (const [c, r] of [
      [a![0] - along[0], a![1] - along[1]],
      [b![0] + along[0], b![1] + along[1]],
    ] as const)
      expect(planAt(KUECHENHALLE, c, r)).toBe('#');
  });

  it('nie nötig und nah: ohne sie ist alles zu Fuß erreichbar (sie ist Wand), höchstens 30 Schritte von der Ankunft', () => {
    expect(walk(DURCH.wall)).toBe(false);
    expect(way.fromSteps).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
  });

  it('zurück in den warmen Gang: drüben Boden vor dem Bild der Durchreiche im Gang (2), wenige Schritte zur Ofenklappe und zum Bett', () => {
    expect(DURCHREICHE.toFloor).toBe(GLUTKUECHE_DOOR.floor);
    expect(GLUTKUECHE_PLANS.map((f) => cellsOf(f, DURCH.back).length)).toEqual([2, 0, 0, 0]);
    expect(cellsOf(WARMGANG, DURCH.back)).toEqual(expect.arrayContaining(way.pic));
    expect(inWallProblems(WARMGANG, way.pic)).toEqual([]);
    const two = cellsOf(WARMGANG, '2')[0]!;
    for (const k of way.to) expect(dist(k, two)).toBeLessThanOrEqual(3);
    expect(way.toBack).toBeLessThanOrEqual(15);
    expect(way.toBed).toBeLessThanOrEqual(15);
  });

  it('er spart den ganzen Weg zurück durch die Zonen (über 80 Schritte zu Fuß); daneben Platz für den Wegweiser (#255 K3)', () => {
    expect(way.walkBack).toBeGreaterThan(80);
    expect(way.signSpot).toBe(true);
  });
});

describe('Glutküche: Kochplatz, Tafel, Topf-Orgel und Plätze der Wesen (#255 X4a)', () => {
  it('Küchenhalle: der Kessel 4 × 3 an der Rückwand, kein Weg um ihn herum; Oma Glimms Ofenbank daneben, auch an der Wand', () => {
    expect(GLUTKUECHE_PLANS.map((f) => cellsOf(f, KESSEL).length)).toEqual([0, 0, 0, 12]);
    const kessel = cellsOf(KUECHENHALLE, KESSEL);
    expect(new Set(kessel.map(([c]) => c)).size).toBe(4);
    expect(leansOnWall(KUECHENHALLE, kessel)).toBe(true);
    const bank = cellsOf(KUECHENHALLE, OFENBANK);
    expect(bank).toHaveLength(2);
    expect(bank.some((b) => kessel.some((k) => dist(b, k) === 1))).toBe(true);
    for (const k of bank) expect(frontOf(KUECHENHALLE, k)).toHaveLength(1); // Oma Glimm schaut in die Halle
  });

  it('der goldene Kochplatz: 2 × 2 gleich vor dem Kessel, vom Gang (8) geradeaus erreicht; den Kessel sieht Jonas schon vom Gang aus', () => {
    expect(GLUTKUECHE_PLANS.map((f) => cellsOf(f, KOCHPLATZ).length)).toEqual([0, 0, 0, 4]);
    const platz = cellsOf(KUECHENHALLE, KOCHPLATZ);
    const kessel = cellsOf(KUECHENHALLE, KESSEL);
    const top = Math.max(...platz.map(([, r]) => r));
    // der Topf steht genau vor dem Kochplatz: Dorthin schaut die Kamera, ohne um eine Mitte zu drehen
    for (const [c, r] of platz.filter(([, r]) => r === top)) expect(planAt(KUECHENHALLE, c, r + 1)).toBe(KESSEL);
    expect(Math.min(...kessel.map(([c]) => c))).toBeLessThan(Math.min(...platz.map(([c]) => c)));
    expect(Math.max(...kessel.map(([c]) => c))).toBeGreaterThan(Math.max(...platz.map(([c]) => c)));
    // geradeaus: vom Absatz der Treppe in derselben Spalte bis auf den Kochplatz, nur über Boden
    for (const from of arrival(KUECHENHALLE)) {
      const straight = platz.filter(([c]) => c === from[0]);
      expect(straight.length).toBeGreaterThan(0);
      expect(straight.some((t) => inSight(KUECHENHALLE, from, t, walk))).toBe(true);
    }
    expect(turnsBack(mainWay(KUECHENHALLE))).toEqual([]);
    expect(mainWay(KUECHENHALLE).every(([c]) => c === mainWay(KUECHENHALLE)[0]![0])).toBe(true);
  });

  it('Speisesaal: die lange Tafel an der Wand (der Weg geht an ihr entlang, nicht um sie herum), Bänke für die Fünkchen daneben', () => {
    expect(GLUTKUECHE_PLANS.map((f) => cellsOf(f, TAFEL).length > 0)).toEqual([false, false, true, false]);
    const tafel = cellsOf(SPEISESAAL, TAFEL);
    const cols = new Set(tafel.map(([c]) => c));
    const rows = new Set(tafel.map(([, r]) => r));
    expect(cols.size).toBe(2);
    expect(rows.size).toBeGreaterThanOrEqual(8); // lang, in der Richtung des Wegs
    expect(leansOnWall(SPEISESAAL, tafel)).toBe(true);
    const banks = cellsOf(SPEISESAAL, BANK);
    expect(banks.length).toBeGreaterThanOrEqual(12);
    for (const b of banks) expect(tafel.some((t) => dist(b, t) === 1)).toBe(true);
    for (const b of banks) expect(frontOf(SPEISESAAL, b).length).toBeGreaterThanOrEqual(1);
    // der Hauptweg zur Treppe geht neben der Tafel her: Er läuft an ihr vorbei, ohne sie zu queren
    const way = mainWay(SPEISESAAL);
    expect(way.some(([, r]) => rows.has(r))).toBe(true);
    expect(way.every(([c]) => c > Math.max(...cols))).toBe(true);
  });

  it('Topf-Orgel: sieben Töpfe nur im Gang (3), in einer Reihe längs der Ostwand (rechts, Skizze 7a), in ungleichen Abständen (nie im Takt)', () => {
    expect(GLUTKUECHE_PLANS.map((f) => cellsOf(f, TOPF).length)).toEqual([7, 0, 0, 0]);
    const toepfe = cellsOf(WARMGANG, TOPF).sort((a, b) => a[1] - b[1]);
    expect(new Set(toepfe.map(([c]) => c)).size).toBe(1);
    const three = cellsOf(WARMGANG, '3')[0]!;
    for (const k of toepfe) expect(Math.abs(k[1] - three[1])).toBeLessThanOrEqual(6);
    const gaps = toepfe.slice(1).map(([, r], i) => r - toepfe[i]![1]);
    expect(new Set(gaps).size).toBeGreaterThan(1);
    for (const k of toepfe) expect(widthAt(WARMGANG, ...k)).toBe(4); // im Gang, nicht im Raum davor
    for (const [c, r] of toepfe) expect(planAt(WARMGANG, c + 1, r)).toBe('#'); // rechts, wenn Jonas nach Norden geht
  });

  it('Backstube: der Plätzchen-Ofen 2 Felder in der Wand, die Trittplatte 2 Felder gleich davor; nur dort', () => {
    expect(GLUTKUECHE_PLANS.map((f) => [cellsOf(f, OFEN).length, cellsOf(f, TRITT).length])).toEqual([
      [0, 0],
      [2, 2],
      [0, 0],
      [0, 0],
    ]);
    const ofen = cellsOf(BACKSTUBE, OFEN);
    expect(inWallProblems(BACKSTUBE, ofen)).toEqual([]);
    for (const k of ofen) expect(planAt(BACKSTUBE, ...frontOf(BACKSTUBE, k)[0]!)).toBe(TRITT);
  });

  it('die Geschichte hat ihren Platz: aus jeder der ersten drei Zonen eine Zutat, in der Küchenhalle der Kessel', () => {
    for (const f of GLUTKUECHE_PLANS) {
      const chars = ZUTATEN[f.id as keyof typeof ZUTATEN];
      expect([f.id, chars.some((ch) => cellsOf(f, ch).length > 0)]).toEqual([f.id, true]);
    }
  });

  it('zwei eigene Wesen an ihren Plätzen: Oma Glimm auf der Ofenbank, die Fünkchen auf den Bänken und im Aschenest', () => {
    expect(Object.keys(WESEN)).toEqual(['glimm', 'fuenkchen']);
    for (const w of Object.values(WESEN))
      for (const ch of w.at)
        expect([w.name, ch, GLUTKUECHE_PLANS.some((f) => cellsOf(f, ch).length)]).toEqual([w.name, ch, true]);
  });
});
