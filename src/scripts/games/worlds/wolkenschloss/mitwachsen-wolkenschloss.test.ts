// Das Wolkenschloss von innen (#255 X5a „Pläne mit Prüfungen“): die vier Zonen als Text-Pläne, geprüft mit den neutralen
// Prüfungen aus mitwachsen-inside.ts, mitwachsen-inside-zonen.ts und test-inside-plans.ts wie die Zonen von Garten
// oben, Eisgrotte und Glutküche, dazu was die Hub-Seite „Geheimorte für alle Welten“ für das Wolkenschloss verlangt:
// höchstens 30 Schritte zum Übergang zurück, Rampen je eine Stufe hoch, keine Spitzkehre, das nächste Ziel vom Eingang
// jeder Zone in Sicht, 2 000 bis 3 000 begehbare Felder, jede Zone höher als die vorige, das Himmelbett gleich hinter
// dem Tor, zwei goldene Hüpfkanten auf dem Hauptweg (nur geradeaus, jede genau ein Ziel und ein Rückweg), daneben je ein
// Pendel-Wölkchen, der Wulst am Rand und ein Geheimweg zurück in den Hof.
// Plan: docs/games/wolkenschloss.md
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
  stairLanding,
  stairProblems,
  type FloorCell,
  type InsideFloor,
} from '../../mitwachsen-inside';
import { inSight, planArea, rampProblems } from '../../mitwachsen-inside-zonen';
import type { InsideDoor } from '../../mitwachsen-pack-types';
import {
  FEDER,
  FEDERN,
  FINDS,
  FIXED,
  GOALS,
  HARFE,
  HIMMEL,
  HUEPFKANTEN,
  KANTE,
  KISSEN,
  KUSCHEL,
  KUSCHELWAND,
  PENDEL,
  PENDEL_HALT,
  PLAN_LIMITS,
  SIMS,
  STERNMITTE,
  WALK,
  WESEN,
  WOLKENSCHLOSS_DOOR,
  WOLKENSCHLOSS_PLACE,
  WOLKENSCHLOSS_PLANS,
  WOLKENSCHLOSS_STAIRS,
  ZONE_GAP,
  type Sprung,
} from './mitwachsen-wolkenschloss';
import { GLOCKENSAAL, SCHLOSSHOF, TUERME, WOLKENSCHLOSS_ZONES, WOLKENWEGE } from './mitwachsen-wolkenschloss-zonen';
import { NEAR, parse, planTools } from '../../test-inside-plans';

/** Für die Prüfungen der Pläne ist das Bett fest wie in der gebauten Welt: Es darf keinen Gang verengen (wie in der Pyramide) */
const walk = (ch: string) => ch !== BED && WALK.has(ch);
/** Für die Sackgassen zählt das Bett als Ziel (`GOALS`), darum steht es dort mit auf dem Weg */
const walkBed = (ch: string) => WALK.has(ch);
const goal = (ch: string) => GOALS.has(ch);
/** Alle Zeichen der Pläne: Wand, Himmel, alles Begehbare und das Feste */
const KNOWN = new Set([...WALK, '#', HIMMEL, ...FIXED]);
/** Die Felder eines Sprungs als Paare [Kante, Ziel] in Reihen von unten, wie die Werkzeuge rechnen */
const pairsOf = (f: InsideFloor, list: readonly Sprung[]) =>
  list
    .filter((s) => s.floor === f.id)
    .flatMap((s) =>
      s.from.map(
        ([c, r], i) =>
          [
            [c, f.rows.length - 1 - r],
            [s.to[i]![0], f.rows.length - 1 - s.to[i]![1]],
          ] as const satisfies readonly [FloorCell, FloorCell],
      ),
    );
const setup = { plans: WOLKENSCHLOSS_PLANS, stairs: WOLKENSCHLOSS_STAIRS, door: WOLKENSCHLOSS_DOOR, walk };
/** Die Werkzeuge mit den Hüpfkanten: so geht der Hauptweg, so zählt der Rückweg */
const tools = planTools({ ...setup, links: (f) => pairsOf(f, HUEPFKANTEN) });
/** Dieselben Werkzeuge nur mit den Pendel-Wölkchen: der Weg für alle, die nicht springen mögen */
const slow = planTools({ ...setup, links: (f) => pairsOf(f, PENDEL) });
/** Ganz ohne Sprung und Pendel: nur zu Fuß */
const foot = planTools(setup);
const {
  stepsVia,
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
  turnsBack,
  secretWay,
  fromText,
  groups,
} = tools;
/** Das Ziel vorn in einer Zone: der Übergang tiefer hinein, im Glockensaal die Kissen unter den Glocken */
const ahead = (f: InsideFloor) => WOLKENSCHLOSS_STAIRS.find((s) => s.floors[0] === f.id)?.ch ?? KISSEN;
/** Der Hauptweg einer Zone: ein kürzester Weg vom Absatz des Eingangs zum Ziel vorn, über die Hüpfkanten */
const mainWay = (f: InsideFloor) => shortestWay(f, arrival(f)[0]!, ahead(f));
const dist = (a: FloorCell, b: FloorCell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
/** Über die Lücken sieht man hinweg: Himmel verdeckt nichts (Wolkenwege) */
const open = (ch: string) => walk(ch) || ch === HIMMEL;
const ROOMS = [...'12345678'];

describe('Wolkenschloss: vier Zonen (#255 X5a)', () => {
  it('vier Zonen in der Größe ihres Platzes, ringsum nicht begehbar, nur bekannte Zeichen; sie passen mit Abstand in den Platz weit weg', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => f.id)).toEqual(['wolkenwege', 'schlosshof', 'tuerme', 'glockensaal']);
    for (const f of WOLKENSCHLOSS_PLANS) {
      const z = WOLKENSCHLOSS_ZONES[f.id as keyof typeof WOLKENSCHLOSS_ZONES];
      expect(floorSize(f)).toEqual({ w: z.w, h: z.h });
      expect(f.at).toEqual(z.at);
      const { w, h } = floorSize(f);
      const rim: string[] = [];
      for (let c = 0; c < w; c++) rim.push(planAt(f, c, 0), planAt(f, c, h - 1));
      for (let r = 0; r < h; r++) rim.push(planAt(f, 0, r), planAt(f, w - 1, r));
      expect(rim.filter((ch) => ch !== '#' && ch !== HIMMEL)).toEqual([]);
      expect([...f.rows.join('')].filter((ch) => !KNOWN.has(ch))).toEqual([]);
    }
    // Himmel gibt es nur in den Wolkenwegen; im Schloss ist ringsum Mauer
    expect(WOLKENSCHLOSS_PLANS.map((f) => f.rows.join('').includes(HIMMEL))).toEqual([true, false, false, false]);
    const area = { x0: 0, y0: 0, x1: FAR_SIZE.w - 1, y1: FAR_SIZE.h - 1 };
    expect(fitProblems(area, WOLKENSCHLOSS_PLANS, ZONE_GAP)).toEqual([]);
  });

  it('zusammen 2 000 bis 3 000 begehbare Felder (XL wie die Pyramide), die Wolkenwege mindestens 250, jede Zone im Schloss mindestens 250', () => {
    const sizes = WOLKENSCHLOSS_PLANS.map((f) => planArea(f, walk));
    const total = sizes.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(PLAN_LIMITS.size[0]);
    expect(total).toBeLessThanOrEqual(PLAN_LIMITS.size[1]);
    expect(sizes).toEqual([258, 627, 270, 882]); // gemessen; ändert sich ein Plan, hier mitziehen
    for (const n of sizes) expect(n).toBeGreaterThanOrEqual(250);
  });

  for (const f of WOLKENSCHLOSS_PLANS)
    it(`${f.id}: alles erreichbar (über die Hüpfkanten, ebenso über die Pendel-Wölkchen), Gänge mindestens 2 breit, höchstens 30 Schritte zum Übergang zurück`, () => {
      const all = walkables(f);
      const steps = stepsBack(f);
      expect(steps.size).toBe(all.length);
      expect(slow.stepsBack(f).size).toBe(all.length);
      expect(narrowSpots(f, walk)).toEqual([]);
      expect(Math.max(...steps.values())).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
      expect(Math.max(...slow.stepsBack(f).values())).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
    });

  for (const f of WOLKENSCHLOSS_PLANS)
    it(`${f.id}: Höhen bis 1, Rampen je eine Stufe hoch; Sackgassen höchstens 6 Felder, jede ist ein Nebenraum mit Fund`, () => {
      expect(levelProblems(f, walk, PLAN_LIMITS.level)).toEqual([]);
      expect(rampProblems(f, walk)).toEqual([]);
      // jedes begehbare Feld und das Bett hat in `levels` seine Ziffer (unter dem Bett die Höhe des Bodens ringsum)
      const missing = f.rows.flatMap((row, r) =>
        [...row].flatMap((ch, c) =>
          WALK.has(ch) && !/[0-9]/.test(f.levels?.[r]?.[c] ?? '') ? [`${ch} ${c},${r}`] : [],
        ),
      );
      expect(missing).toEqual([]);
      for (const p of pockets(f, walkBed, goal)) {
        expect(p.depth).toBeLessThanOrEqual(PLAN_LIMITS.deadEnd);
        expect(p.cells.some((k) => planAt(f, ...parse(k)) in FINDS)).toBe(true);
      }
    });

  it('vier Nebenräume mit Fund am Ende einer Sackgasse (Skizze 6b): Kissengarten an den Wolkenwegen, Kissenkammer im Hof, Sternbild-Kammer bei den Türmen, Balkon am Glockensaal', () => {
    const found = WOLKENSCHLOSS_PLANS.map((f) => Object.keys(FINDS).filter((ch) => cellsOf(f, ch).length));
    expect(found).toEqual([['G'], ['C'], ['D'], ['E']]);
    for (const f of WOLKENSCHLOSS_PLANS)
      for (const ch of Object.keys(FINDS))
        for (const [c, r] of cellsOf(f, ch)) {
          expect(cellsOf(f, ch)).toHaveLength(1);
          expect(pockets(f, walkBed, goal).some((p) => p.cells.includes(`${c},${r}`))).toBe(true);
        }
  });

  it('der Kissengarten über einen festen Steg, ohne Sprung: zu Fuß vom Weg davor erreichbar', () => {
    const [g] = cellsOf(WOLKENWEGE, 'G');
    const three = cellsOf(WOLKENWEGE, '3')[0]!;
    expect(foot.shortestWay(WOLKENWEGE, three, 'G').length).toBeGreaterThan(1);
    expect(dist(g!, three)).toBeLessThanOrEqual(12);
  });

  it('höchstens eine Abzweigung je Raum (Hub-Seite, Verlaufen): jeder Nebenraum zählt für den nächsten Raum 1 bis 8', () => {
    for (const f of WOLKENSCHLOSS_PLANS) {
      const per = branchesPerRoom(f, ROOMS, pockets(f, walkBed, goal));
      for (const [room, n] of per) expect([f.id, room, n <= 1]).toEqual([f.id, room, true]);
    }
  });

  it('Übergänge: Tor (U) Wolkenwege–Hof, Wendeltreppe (V) Hof–Türme, Treppe (W) Türme–Glockensaal, je 2 breit mit Absatz', () => {
    expect(stairProblems(WOLKENSCHLOSS_PLANS, WOLKENSCHLOSS_STAIRS, WOLKENSCHLOSS_DOOR, walk)).toEqual([]);
    expect(WOLKENSCHLOSS_STAIRS.map((s) => s.floors)).toEqual([
      ['wolkenwege', 'schlosshof'],
      ['schlosshof', 'tuerme'],
      ['tuerme', 'glockensaal'],
    ]);
    for (const f of WOLKENSCHLOSS_PLANS) expect(arrival(f)).toHaveLength(2);
  });

  it('jede Zone liegt höher als die vorige: auf dem Hauptweg jeder Zone nur hinauf, je eine Stufe', () => {
    const steps = WOLKENSCHLOSS_PLANS.map((f) => {
      const levels = mainWay(f).map(([c, r]) => levelAt(f, c, r));
      const moves = levels.slice(1).map((l, i) => l - levels[i]!);
      expect(moves.filter((d) => d < 0)).toEqual([]);
      return moves.reduce((a, b) => a + b, 0);
    });
    expect(steps).toEqual([1, 1, 1, 1]);
  });

  it('der Hauptweg 1 bis 8: jeder Raum einmal, in der Reihe der Zonen, in jeder Zone weiter weg vom Übergang zurück', () => {
    const rooms = WOLKENSCHLOSS_PLANS.map((f) => ROOMS.filter((ch) => cellsOf(f, ch).length));
    expect(rooms).toEqual([['1', '2', '3', '4'], ['5'], ['6', '7'], ['8']]);
    for (const f of WOLKENSCHLOSS_PLANS) {
      const steps = stepsBack(f);
      const far = ROOMS.filter((ch) => cellsOf(f, ch).length).map((ch) => {
        expect(cellsOf(f, ch)).toHaveLength(1);
        return steps.get(cellsOf(f, ch)[0]!.join(','))!;
      });
      expect(far).toEqual([...far].sort((a, b) => a - b));
    }
  });

  it('das nächste Ziel ist vom Eingang jeder Zone in Sicht: das Tor über die Lücken hinweg, die Wendeltreppe, die Treppe zum Saal, die Glocken', () => {
    for (const f of WOLKENSCHLOSS_PLANS) {
      const to = cellsOf(f, ahead(f));
      expect(to.length).toBeGreaterThanOrEqual(2);
      const see = f === WOLKENWEGE ? open : walk;
      for (const from of arrival(f)) expect([f.id, to.some((t) => inSight(f, from, t, see))]).toEqual([f.id, true]);
    }
  });

  it('keine Spitzkehre: der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher', () => {
    for (const f of WOLKENSCHLOSS_PLANS) expect([f.id, turnsBack(mainWay(f))]).toEqual([f.id, []]);
  });

  it('Gänge und Räume: die Regenbogenbrücke (4) 4 breit, der Wandelgang mindestens 6 lang und 2 breit, die Räume 1, 5, 6, 7, 8 mindestens 6 breit', () => {
    expect(widthAt(WOLKENWEGE, ...cellsOf(WOLKENWEGE, '4')[0]!)).toBe(4);
    // der Wandelgang (Skizze 6b): auf dem Hauptweg zwischen den beiden Türmen die Felder, wo es nur 2 breit ist
    const [six, seven] = ['6', '7'].map((ch) => cellsOf(TUERME, ch)[0]!);
    const gang = mainWay(TUERME).filter(([c, r]) => c > six![0] && c < seven![0] && widthAt(TUERME, c, r) <= 2);
    expect(gang.length).toBeGreaterThanOrEqual(6);
    for (const [c, r] of gang) expect(widthAt(TUERME, c, r)).toBe(2);
    // ein Stück am Stück, quer über die Lücke zwischen den Türmen
    const cols = gang.map(([c]) => c).sort((a, b) => a - b);
    expect(cols.at(-1)! - cols[0]!).toBe(cols.length - 1);
    for (const [f, ch] of [
      [WOLKENWEGE, '1'],
      [SCHLOSSHOF, '5'],
      [TUERME, '6'],
      [TUERME, '7'],
      [GLOCKENSAAL, '8'],
    ] as const)
      expect([ch, widthAt(f, ...cellsOf(f, ch)[0]!) >= 6]).toEqual([ch, true]);
  });
});

describe('Wolkenschloss: Hüpfkanten, Pendel-Wölkchen und Wulst (#255 X5a)', () => {
  /** Die Felder eines Sprungs in Reihen von unten: Kante, Ziel und die Felder Himmel dazwischen */
  const cellsOfJump = (s: Sprung) => {
    const f = WOLKENWEGE;
    const from = s.from.map((k) => fromText(f, k));
    const to = s.to.map((k) => fromText(f, k));
    const step: FloorCell = [s.look[0], -s.look[1]];
    const between = from.map(([c, r], i) => {
      const out: string[] = [];
      for (let n = 1; c + step[0] * n !== to[i]![0] || r + step[1] * n !== to[i]![1]; n++)
        out.push(planAt(f, c + step[0] * n, r + step[1] * n));
      return out;
    });
    return { from, to, step, between };
  };

  it('genau zwei Hüpfkanten, beide in den Wolkenwegen, jede 2 Felder Gold auf jeder Seite der Lücke, keine sonst', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, KANTE).length)).toEqual([8, 0, 0, 0]);
    expect(HUEPFKANTEN).toHaveLength(2);
    const listed = HUEPFKANTEN.flatMap((s) => [...s.from, ...s.to].map((k) => fromText(WOLKENWEGE, k).join(',')));
    expect(new Set(listed).size).toBe(8); // jede Kante gehört zu genau einem Sprung: genau ein Ziel
    expect(
      cellsOf(WOLKENWEGE, KANTE)
        .map((k) => k.join(','))
        .sort(),
    ).toEqual([...listed].sort());
    for (const s of HUEPFKANTEN) {
      expect(s.from).toHaveLength(2);
      expect(groups(s.from.map((k) => fromText(WOLKENWEGE, k)))).toHaveLength(1);
      expect(groups(s.to.map((k) => fromText(WOLKENWEGE, k)))).toHaveLength(1);
    }
  });

  for (const [name, list, ch] of [
    ['Hüpfkante', HUEPFKANTEN, KANTE],
    ['Pendel-Wölkchen', PENDEL, PENDEL_HALT],
  ] as const)
    it(`${name}: nur geradeaus über 2 Felder Himmel, Anlauf und Ankunft geradeaus, zurück in der Gegenrichtung`, () => {
      for (const s of list) {
        const { from, to, step, between } = cellsOfJump(s);
        expect(Math.abs(s.look[0]) + Math.abs(s.look[1])).toBe(1); // eine der vier Richtungen, nie schräg
        for (const k of [...from, ...to]) expect(planAt(WOLKENWEGE, ...k)).toBe(ch);
        for (const b of between) expect(b).toEqual(Array<string>(PLAN_LIMITS.gap).fill(HIMMEL));
        // Anlauf: hinter der Kante Boden in Blickrichtung, ebenso hinter dem Ziel für den Weg zurück
        for (const [c, r] of from) expect(walk(planAt(WOLKENWEGE, c - step[0], r - step[1]))).toBe(true);
        for (const [c, r] of to) expect(walk(planAt(WOLKENWEGE, c + step[0], r + step[1]))).toBe(true);
        // quer zur Richtung kein Himmel: Es gibt nur den einen Sprung geradeaus
        for (const [c, r] of [...from, ...to])
          for (const [dc, dr] of NEAR.filter(([dc, dr]) => dc * step[0] + dr * step[1] === 0))
            expect(planAt(WOLKENWEGE, c + dc, r + dr)).not.toBe(HIMMEL);
      }
    });

  it('zwei Sprünge auf dem Hauptweg, nicht mehr: der Weg vom Absatz der Tür zum Tor springt genau zweimal', () => {
    const way = mainWay(WOLKENWEGE);
    const jumps = way.slice(1).filter((k, i) => dist(k, way[i]!) > 1);
    expect(jumps).toHaveLength(2);
    // die Merkfelder 2 und 3 liegen gleich vor ihrer Kante
    for (const [mark, s] of [
      ['2', HUEPFKANTEN[0]!],
      ['3', HUEPFKANTEN[1]!],
    ] as const) {
      const m = cellsOf(WOLKENWEGE, mark)[0]!;
      expect(Math.min(...s.from.map((k) => dist(m, fromText(WOLKENWEGE, k))))).toBeLessThanOrEqual(3);
    }
  });

  it('ohne Sprung und Pendel kommt niemand über eine Lücke: zu Fuß nur bis vor die erste Kante', () => {
    expect(foot.stepsBack(WOLKENWEGE).size).toBeLessThan(walkables(WOLKENWEGE).length);
    expect(foot.stepsBack(WOLKENWEGE).has(fromText(WOLKENWEGE, HUEPFKANTEN[0]!.to[0]!).join(','))).toBe(false);
  });

  it('je Hüpfkante ein Pendel-Wölkchen gleich daneben, über dieselbe Lücke', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, PENDEL_HALT).length)).toEqual([8, 0, 0, 0]);
    expect(PENDEL).toHaveLength(HUEPFKANTEN.length);
    HUEPFKANTEN.forEach((s, i) => {
      const p = PENDEL[i]!;
      expect(p.look).toEqual(s.look);
      const [a, b] = [cellsOfJump(s), cellsOfJump(p)];
      expect(a.from.map(([, r]) => r)).toEqual(b.from.map(([, r]) => r));
      expect(Math.min(...a.from.flatMap((k) => b.from.map((q) => dist(k, q))))).toBeLessThanOrEqual(3);
    });
  });

  it('der Wulst hält Jonas: nur Hüpfkanten und Pendel-Halte grenzen an den Himmel, jeder andere Weg hat ringsum den Wulst', () => {
    for (const f of WOLKENSCHLOSS_PLANS) {
      const bad = walkables(f).filter(
        ([c, r]) =>
          ![KANTE, PENDEL_HALT].includes(planAt(f, c, r)) &&
          NEAR.some(([dc, dr]) => planAt(f, c + dc, r + dr) === HIMMEL),
      );
      expect([f.id, bad]).toEqual([f.id, []]);
    }
  });
});

describe('Wolkenschloss: Bett, Tür und Raus (#255 X5a)', () => {
  /** Ein Aufzug-Wölkchen draußen an der Kuschelwolke, irgendwo (2 breit, die Reihe davor); wo es steht, kommt mit Schritt b */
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
  const FLOOR: Cell = { h: 1, ground: 'stone', deco: null, region: 'wolken', solid: false };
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
    door: WOLKENSCHLOSS_DOOR.ch,
    stairs: WOLKENSCHLOSS_STAIRS,
    bed,
  });

  it('ein Bett drinnen, das Himmelbett im Gästezimmer am Tor: gebaut in den Platz weit weg (nur dort, ganz), mit dem Bett draußen wäre es falsch', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, BED).length)).toEqual([0, 1, 0, 0]);
    const map = new Map<string, Cell>();
    const built = buildInside(farSlot('wolkenschloss', DOOR), WOLKENSCHLOSS_PLANS, map, look('drinnen'));
    expect(built.bed).toBeDefined();
    expect(map.size).toBe(FAR_SIZE.w * FAR_SIZE.h);
    const a = FAR_SLOTS.wolkenschloss.area;
    const inSlot = ([x, y]: readonly number[]) => x! >= a.x0 && x! <= a.x1 && y! >= a.y0 && y! <= a.y1;
    expect([...map.keys()].map(parse).every(inSlot)).toBe(true);
    expect(inSlot(built.bed!)).toBe(true);
    expect(built.way?.gate).toEqual(DOOR.gate); // hinein geht es draußen über das Aufzug-Wölkchen
    expect(built.way?.stairs.size).toBe(2 * 2 * WOLKENSCHLOSS_STAIRS.length); // jeder Übergang in beide Richtungen
    expect(() => buildInside(farSlot('wolkenschloss', DOOR), WOLKENSCHLOSS_PLANS, new Map(), look('draussen'))).toThrow(
      /Betten/,
    );
  });

  it('das Gästezimmer gleich hinter dem Tor: ringsum ums Bett Boden (Aufwachen in jeder Drehung), höchstens 5 Schritte, nicht am Hauptweg', () => {
    const [bc, br] = cellsOf(SCHLOSSHOF, BED)[0]!;
    const around = [-1, 0, 1].flatMap((dc) =>
      [-1, 0, 1].filter((dr) => dc || dr).map((dr) => planAt(SCHLOSSHOF, bc + dc, br + dr)),
    );
    expect(around.filter((ch) => ch !== '.')).toEqual([]);
    const steps = stepsBack(SCHLOSSHOF);
    const beside = NEAR.map(([dc, dr]) => steps.get(`${bc + dc},${br + dr}`)!);
    expect(Math.min(...beside)).toBeLessThanOrEqual(PLAN_LIMITS.bed);
    // der Hauptweg vom Tor zur Wendeltreppe führt am Bett vorbei, nie durch den Ring ums Bett
    expect(mainWay(SCHLOSSHOF).filter(([c, r]) => Math.abs(c - bc) <= 1 && Math.abs(r - br) <= 1)).toEqual([]);
    // so muss Jonas nie über die Hüpfkanten zurück: Das Bett liegt hinter ihnen, in der Zone nach den Wolkenwegen
    expect(WOLKENSCHLOSS_STAIRS[0]!.floors).toEqual([WOLKENSCHLOSS_DOOR.floor, SCHLOSSHOF.id]);
  });

  it('die Tür: nur in den Wolkenwegen, 2 Felder nebeneinander am Rand, dahinter fest, davor die breite Wolke (1) wenige Schritte weit', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, 'T').length)).toEqual([2, 0, 0, 0]);
    const [a, b] = cellsOf(WOLKENWEGE, 'T');
    expect(a![1]).toBe(b![1]);
    expect(Math.abs(a![0] - b![0])).toBe(1);
    expect(planAt(WOLKENWEGE, a![0], a![1] - 1)).toBe('#'); // dahinter wartet das Aufzug-Wölkchen
    expect(stairLanding(WOLKENWEGE, 'T', walk).filter(([, r]) => r === a![1] + 1)).toHaveLength(2);
    expect(stepsBack(WOLKENWEGE).get(cellsOf(WOLKENWEGE, '1')[0]!.join(','))).toBeLessThanOrEqual(8);
  });

  it('raus geht von überall: jede Zone hängt über ihren Übergang zurück an der Tür, der Weg drinnen kennt sie', () => {
    const built = buildInside(farSlot('wolkenschloss', DOOR), WOLKENSCHLOSS_PLANS, new Map(), look('drinnen'));
    expect(built.way?.inner).toHaveLength(2);
    expect(built.way?.landing).toHaveLength(2);
    expect(WOLKENSCHLOSS_PLACE.floors).toBe(WOLKENSCHLOSS_PLANS);
    expect(WOLKENSCHLOSS_PLACE.door).toBe(WOLKENSCHLOSS_DOOR);
    expect(WOLKENSCHLOSS_PLACE.walk(KANTE)).toBe(true);
    expect(WOLKENSCHLOSS_PLACE.walk(HIMMEL)).toBe(false);
    for (const f of WOLKENSCHLOSS_PLANS)
      expect(back(f)).toBe(f.id === 'wolkenwege' ? 'T' : WOLKENSCHLOSS_STAIRS.find((s) => s.floors[1] === f.id)!.ch);
  });
});

describe('Wolkenschloss: der Geheimweg, die Kuschelwand (#255 X5a)', () => {
  const way = secretWay(KUSCHELWAND, ahead);

  it('genau einer, im Glockensaal (dem Schlussraum mit der 8): zwei Felder Kuschelwand in der geraden Wand, davor je ein Feld Boden', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, KUSCHEL.wall).length)).toEqual([0, 0, 0, 2]);
    expect(KUSCHELWAND.floor).toBe(GLOCKENSAAL.id);
    expect(cellsOf(GLOCKENSAAL, KUSCHEL.wall)).toEqual(expect.arrayContaining(way.wall));
    expect(way.problems).toEqual([]);
    const [a, b] = way.wall;
    const along: FloorCell = [b![0] - a![0], b![1] - a![1]];
    for (const [c, r] of [
      [a![0] - along[0], a![1] - along[1]],
      [b![0] + along[0], b![1] + along[1]],
    ] as const)
      expect(planAt(GLOCKENSAAL, c, r)).toBe('#');
  });

  it('nie nötig und nah: ohne sie ist alles zu Fuß erreichbar (sie ist Wand), höchstens 30 Schritte von der Ankunft', () => {
    expect(walk(KUSCHEL.wall)).toBe(false);
    expect(way.fromSteps).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
  });

  it('hinunter in den Hof: drüben Boden vor dem Halt des kleinen Aufzug-Wölkchens in der Torhalle, wenige Schritte zum Tor und zum Bett', () => {
    expect(KUSCHELWAND.toFloor).toBe(SCHLOSSHOF.id);
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, KUSCHEL.back).length)).toEqual([0, 2, 0, 0]);
    expect(cellsOf(SCHLOSSHOF, KUSCHEL.back)).toEqual(expect.arrayContaining(way.pic));
    expect(inWallProblems(SCHLOSSHOF, way.pic)).toEqual([]);
    expect(way.toBack).toBeLessThanOrEqual(15);
    expect(way.toBed).toBeLessThanOrEqual(15);
  });

  it('er spart den Weg zurück durch die Türme (über 60 Schritte zu Fuß, gemessen 73); daneben Platz für den Wegweiser (#255 K3)', () => {
    expect(way.walkBack).toBeGreaterThan(60);
    expect(way.signSpot).toBe(true);
  });
});

describe('Wolkenschloss: Glocken, Federn, Sternenzimmer, Windharfe und Plätze der Wesen (#255 X5a)', () => {
  it('Glockensaal: vier Kissen 2 × 2 unter den Glocken, frei im Saal (ringsum Boden), alle vier von der Treppe aus zu sehen', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, KISSEN).length)).toEqual([0, 0, 0, 16]);
    const kissen = groups(cellsOf(GLOCKENSAAL, KISSEN));
    expect(kissen).toHaveLength(4);
    for (const k of kissen) {
      expect(new Set(k.map(([c]) => c)).size).toBe(2);
      expect(new Set(k.map(([, r]) => r)).size).toBe(2);
      for (const [c, r] of k) for (const [dc, dr] of NEAR) expect(walk(planAt(GLOCKENSAAL, c + dc, r + dr))).toBe(true);
      expect(arrival(GLOCKENSAAL).some((from) => k.some((t) => inSight(GLOCKENSAAL, from, t, walk)))).toBe(true);
    }
  });

  it('vier Federn für vier Glocken: bei den Pusteln im Hof, je eine in jedem Turm, auf dem Balkon', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, FEDER).length)).toEqual(
      WOLKENSCHLOSS_PLANS.map((f) => FEDERN[f.id as keyof typeof FEDERN]),
    );
    expect(Object.values(FEDERN).reduce((a: number, b) => a + b, 0)).toBe(4);
    // im Hof nah bei einer Pustel
    const [hf] = cellsOf(SCHLOSSHOF, FEDER);
    expect(Math.min(...cellsOf(SCHLOSSHOF, SIMS).map((k) => dist(k, hf!)))).toBeLessThanOrEqual(3);
    // in den Türmen eine im rosa (näher an der Wendeltreppe als die 6 weit ist), eine im lila Turm
    const [six, seven] = ['6', '7'].map((ch) => cellsOf(TUERME, ch)[0]!);
    const federn = cellsOf(TUERME, FEDER);
    const towers = federn.map((k) => (dist(k, six!) < dist(k, seven!) ? '6' : '7'));
    expect([...towers].sort()).toEqual(['6', '7']);
    // die im rosa Turm im Sternenzimmer: höchstens 4 Schritte von der Mitte `m`
    const rosa = federn[towers.indexOf('6')]!;
    expect(stepsVia(TUERME, (ch) => ch === STERNMITTE).get(rosa.join(','))).toBeLessThanOrEqual(4);
    // die im lila Turm in der Windharfe: höchstens 3 Schritte vom Boden vor der Harfe `H` (dort geht das Federvögelchen hin)
    const lila = federn[towers.indexOf('7')]!;
    const vorHarfe = cellsOf(TUERME, HARFE).flatMap((k) => frontOf(TUERME, k));
    expect(vorHarfe.length).toBeGreaterThan(0);
    // Schritte von den Federn: Quellen sind beide, die rosa liegt aber über 10 Felder weg, also zählt hier die lila
    const fromFedern = stepsVia(TUERME, (ch) => ch === FEDER);
    expect(Math.min(...vorHarfe.map((k) => dist(rosa, k)))).toBeGreaterThan(10);
    expect(Math.min(...vorHarfe.map((k) => dist(lila, k)))).toBeLessThanOrEqual(3);
    expect(Math.min(...vorHarfe.map((k) => fromFedern.get(k.join(',')) ?? Infinity))).toBeLessThanOrEqual(3);
    // auf dem Balkon: in einer Sackgasse mit dem Balkon am Ende
    const [bf] = cellsOf(GLOCKENSAAL, FEDER);
    const balkon = pockets(GLOCKENSAAL, walkBed, goal).filter((p) =>
      p.cells.some((k) => planAt(GLOCKENSAAL, ...parse(k)) === 'E'),
    );
    expect(balkon.some((p) => p.cells.includes(bf!.join(',')))).toBe(true);
  });

  it('Sternenzimmer: die Mitte 2 × 2 mitten im rosa Turm (6), gerade auf dem Weg von der Wendeltreppe', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, STERNMITTE).length)).toEqual([0, 0, 4, 0]);
    const mitte = cellsOf(TUERME, STERNMITTE);
    const six = cellsOf(TUERME, '6')[0]!;
    for (const k of mitte) expect(dist(k, six)).toBeLessThanOrEqual(4);
    expect(mainWay(TUERME).some((k) => planAt(TUERME, ...k) === STERNMITTE)).toBe(true);
  });

  it('Windharfe: 2 Felder in der Wand des lila Turms (7), nur von einer Seite zu sehen', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, HARFE).length)).toEqual([0, 0, 2, 0]);
    const harfe = cellsOf(TUERME, HARFE);
    expect(inWallProblems(TUERME, harfe)).toEqual([]);
    const seven = cellsOf(TUERME, '7')[0]!;
    for (const k of harfe) expect(dist(k, seven)).toBeLessThanOrEqual(10);
  });

  it('Pusteln auf den Simsen: fünf Simse in der Wand des Hofs, jeder mit Boden davor', () => {
    expect(WOLKENSCHLOSS_PLANS.map((f) => cellsOf(f, SIMS).length)).toEqual([0, 5, 0, 0]);
    for (const k of cellsOf(SCHLOSSHOF, SIMS)) expect(frontOf(SCHLOSSHOF, k)).toHaveLength(1);
  });

  it('drei eigene Wesen an ihren Plätzen: die Pusteln, die Aufzug-Wölkchen, das Federvögelchen', () => {
    expect(Object.keys(WESEN)).toEqual(['pusteln', 'aufzug', 'federvogel']);
    for (const w of Object.values(WESEN))
      for (const ch of w.at)
        expect([w.name, ch, WOLKENSCHLOSS_PLANS.some((f) => cellsOf(f, ch).length)]).toEqual([w.name, ch, true]);
  });
});
