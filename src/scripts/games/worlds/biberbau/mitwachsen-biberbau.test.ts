// Der Biberbau von innen (#255 X6a „Pläne mit Prüfungen“): die vier Zonen als Text-Pläne, geprüft mit den neutralen
// Prüfungen aus mitwachsen-inside.ts, mitwachsen-inside-zonen.ts und test-inside-plans.ts wie die Zonen von Garten oben,
// Eisgrotte, Glutküche und Wolkenschloss, dazu was die Hub-Seite „Geheimorte für alle Welten“ für den Biberbau verlangt:
// höchstens 30 Schritte zum Übergang zurück, Gänge 2 breit, Rampen je eine Stufe hoch, keine Spitzkehre, das nächste
// Ziel vom Eingang jeder Zone in Sicht, 2 000 bis 3 000 begehbare Felder, erst hinab unter den Damm und dann hinauf in
// den Wohnkessel, das Blätterbett gleich hinter dem Eingang, Fenster in den Teich, drei Löcher, Nest, Nagebank,
// Moosregale und ein Geheimweg zurück zum Eingang.
// Plan: docs/games/biberbau.md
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
  BIBERBAU_DOOR,
  BIBERBAU_PLACE,
  BIBERBAU_PLANS,
  BIBERBAU_STAIRS,
  FENSTER,
  FINDS,
  FIXED,
  GOALS,
  HAUPTWEG_STUFEN,
  HINTER,
  HINTERTUER,
  HOLEN,
  LOCH,
  LOECHER,
  MOOS,
  NAGEBANK,
  NEST,
  PLAN_LIMITS,
  REGAL,
  STOECKCHEN,
  WALK,
  WESEN,
  ZONE_GAP,
} from './mitwachsen-biberbau';
import { BIBERBAU_ZONES, DAMMTUNNEL, TEICHGANG, VORRAT, WOHNKESSEL } from './mitwachsen-biberbau-zonen';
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
  groups,
  rimProblems,
  missingLevels,
  levelMoves,
  ringOf,
} = planTools({ plans: BIBERBAU_PLANS, stairs: BIBERBAU_STAIRS, door: BIBERBAU_DOOR, walk });
/** Das Ziel vorn in einer Zone: die Rampe tiefer hinein, im Wohnkessel die 9 vor dem Nest */
const ahead = (f: InsideFloor) => BIBERBAU_STAIRS.find((s) => s.floors[0] === f.id)?.ch ?? '9';
/** Der Hauptweg einer Zone: ein kürzester Weg vom Absatz des Eingangs zum Ziel vorn */
const mainWay = (f: InsideFloor) => shortestWay(f, arrival(f)[0]!, ahead(f));
const dist = (a: FloorCell, b: FloorCell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
/** Wie viele Felder eines Zeichens jede Zone hat */
const perZone = (ch: string) => BIBERBAU_PLANS.map((f) => cellsOf(f, ch).length);
/** Die Richtung von einem Stück in der Wand zum Boden davor ("dc,dr", Reihe von unten) */
const facing = (f: InsideFloor, k: FloorCell) => {
  const [fc, fr] = frontOf(f, k)[0]!;
  return `${fc - k[0]},${fr - k[1]}`;
};
const ROOMS = [...'123456789'];
/** Wie breit es in einer Reihe quer durch ein Feld begehbar ist (0, wenn das Feld selbst nicht begehbar ist) */
const across = (f: InsideFloor, c: number, r: number) => {
  if (!walk(planAt(f, c, r))) return 0;
  let n = 1;
  for (let x = c + 1; walk(planAt(f, x, r)); x++) n++;
  for (let x = c - 1; walk(planAt(f, x, r)); x--) n++;
  return n;
};

describe('Biberbau: vier Zonen (#255 X6a)', () => {
  it('vier Zonen in der Größe ihres Platzes, ringsum Wand, nur bekannte Zeichen; sie passen mit Abstand in den Platz weit weg', () => {
    expect(BIBERBAU_PLANS.map((f) => f.id)).toEqual(['dammtunnel', 'vorrat', 'teichgang', 'wohnkessel']);
    for (const f of BIBERBAU_PLANS) {
      const z = BIBERBAU_ZONES[f.id as keyof typeof BIBERBAU_ZONES];
      expect(floorSize(f)).toEqual({ w: z.w, h: z.h });
      expect(f.at).toEqual(z.at);
      expect(rimProblems(f, (ch) => ch === '#')).toEqual([]);
      expect([...f.rows.join('')].filter((ch) => !KNOWN.has(ch))).toEqual([]);
    }
    const area = { x0: 0, y0: 0, x1: FAR_SIZE.w - 1, y1: FAR_SIZE.h - 1 };
    expect(fitProblems(area, BIBERBAU_PLANS, ZONE_GAP)).toEqual([]);
  });

  it('zusammen 2 000 bis 3 000 begehbare Felder (XL wie die Pyramide), jede Zone mindestens 250', () => {
    const sizes = BIBERBAU_PLANS.map((f) => planArea(f, walk));
    const total = sizes.reduce((a, b) => a + b, 0);
    expect(total).toBeGreaterThanOrEqual(PLAN_LIMITS.size[0]);
    expect(total).toBeLessThanOrEqual(PLAN_LIMITS.size[1]);
    expect(sizes).toEqual([304, 544, 363, 806]); // gemessen; ändert sich ein Plan, hier mitziehen
    for (const n of sizes) expect(n).toBeGreaterThanOrEqual(250);
  });

  for (const f of BIBERBAU_PLANS)
    it(`${f.id}: alles erreichbar, Gänge mindestens 2 breit, höchstens 30 Schritte zum Übergang zurück`, () => {
      const steps = stepsBack(f);
      expect(steps.size).toBe(walkables(f).length);
      expect(narrowSpots(f, walk)).toEqual([]);
      expect(Math.max(...steps.values())).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
    });

  for (const f of BIBERBAU_PLANS)
    it(`${f.id}: Höhen bis 1, Rampen je eine Stufe hoch, jedes Feld mit seiner Höhe; Sackgassen höchstens 6 Felder, jede ist ein Nebenraum mit Fund`, () => {
      expect(levelProblems(f, walk, PLAN_LIMITS.level)).toEqual([]);
      expect(rampProblems(f, walk)).toEqual([]);
      expect(missingLevels(f)).toEqual([]);
      for (const p of pockets(f, walkBed, goal)) {
        expect(p.depth).toBeLessThanOrEqual(PLAN_LIMITS.deadEnd);
        expect(p.cells.some((k) => planAt(f, ...parse(k)) in FINDS)).toBe(true);
      }
    });

  it('vier Nebenräume mit Fund am Ende einer Sackgasse (Skizze 9b): Stockkammer am Dammtunnel, Rindenlager am Vorrat, Seerosen-Erker am Fenstergang, Spielecke am Wohnkessel', () => {
    const found = BIBERBAU_PLANS.map((f) => Object.keys(FINDS).filter((ch) => cellsOf(f, ch).length));
    expect(found).toEqual([['S'], ['C'], ['D'], ['E']]);
    for (const f of BIBERBAU_PLANS)
      for (const ch of Object.keys(FINDS))
        for (const [c, r] of cellsOf(f, ch)) {
          expect(cellsOf(f, ch)).toHaveLength(1);
          expect(pockets(f, walkBed, goal).some((p) => p.cells.includes(`${c},${r}`))).toBe(true);
        }
  });

  it('höchstens eine Abzweigung je Raum (Hub-Seite, Verlaufen): jeder Nebenraum zählt für den nächsten Raum 1 bis 9', () => {
    for (const f of BIBERBAU_PLANS) {
      const per = branchesPerRoom(f, ROOMS, pockets(f, walkBed, goal));
      for (const [room, n] of per) expect([f.id, room, n <= 1]).toEqual([f.id, room, true]);
    }
  });

  it('Rampen aus Ästen: U Dammtunnel–Vorrat, V Vorrat–Teichfenster-Gang, W Teichfenster-Gang–Wohnkessel, je 2 breit mit Absatz', () => {
    expect(stairProblems(BIBERBAU_PLANS, BIBERBAU_STAIRS, BIBERBAU_DOOR, walk)).toEqual([]);
    expect(BIBERBAU_STAIRS.map((s) => s.floors)).toEqual([
      ['dammtunnel', 'vorrat'],
      ['vorrat', 'teichgang'],
      ['teichgang', 'wohnkessel'],
    ]);
    for (const f of BIBERBAU_PLANS) expect(arrival(f)).toHaveLength(2);
  });

  it('erst hinab unter den Damm, dann hinauf in den Wohnkessel: auf dem Hauptweg jeder Zone genau eine Stufe, nur in eine Richtung', () => {
    const net = BIBERBAU_PLANS.map((f) => {
      const moves = levelMoves(f, mainWay(f)).filter((d) => d !== 0);
      expect([f.id, moves.length]).toEqual([f.id, 1]);
      return moves[0];
    });
    expect(net).toEqual([...HAUPTWEG_STUFEN]);
  });

  it('der Hauptweg 1 bis 9: jeder Raum einmal, in der Reihe der Zonen, in jeder Zone weiter weg vom Übergang zurück', () => {
    const rooms = BIBERBAU_PLANS.map((f) => ROOMS.filter((ch) => cellsOf(f, ch).length));
    expect(rooms).toEqual([
      ['1', '2', '3'],
      ['4', '5'],
      ['6', '7'],
      ['8', '9'],
    ]);
    for (const f of BIBERBAU_PLANS) {
      const steps = stepsBack(f);
      const far = ROOMS.filter((ch) => cellsOf(f, ch).length).map((ch) => {
        expect(cellsOf(f, ch)).toHaveLength(1);
        return steps.get(cellsOf(f, ch)[0]!.join(','))!;
      });
      expect(far).toEqual([...far].sort((a, b) => a - b));
    }
  });

  it('das nächste Ziel ist vom Eingang jeder Zone in Sicht: die Rampen aus Ästen, im Wohnkessel die 9 vor dem Nest', () => {
    for (const f of BIBERBAU_PLANS) {
      const to = cellsOf(f, ahead(f));
      expect(to.length).toBeGreaterThanOrEqual(1);
      for (const from of arrival(f)) expect([f.id, to.some((t) => inSight(f, from, t, walk))]).toEqual([f.id, true]);
    }
  });

  it('keine Spitzkehre: der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher', () => {
    for (const f of BIBERBAU_PLANS) expect([f.id, turnsBack(mainWay(f))]).toEqual([f.id, []]);
  });

  it('Gänge und Räume (Skizze 9a: „Gänge aus Holz, 2 Felder breit“): Tunnel (2) und Gang (8) genau 2 breit, der Fenstergang (7) mindestens 4, die Räume 1, 4, 5, 6, 9 mindestens 6', () => {
    for (const [f, ch] of [
      [DAMMTUNNEL, '2'],
      [WOHNKESSEL, '8'],
    ] as const)
      expect([ch, widthAt(f, ...cellsOf(f, ch)[0]!)]).toEqual([ch, 2]);
    expect(widthAt(TEICHGANG, ...cellsOf(TEICHGANG, '7')[0]!)).toBeGreaterThanOrEqual(4);
    for (const [f, ch] of [
      [DAMMTUNNEL, '1'],
      [VORRAT, '4'],
      [VORRAT, '5'],
      [TEICHGANG, '6'],
      [WOHNKESSEL, '9'],
    ] as const)
      expect([ch, widthAt(f, ...cellsOf(f, ch)[0]!) >= 6]).toEqual([ch, true]);
  });

  it('der lange Gang am Damm (3): 3 bis 4 breit, mindestens dreimal so lang, geradeaus vom Tunnel zur Rampe, nur an der Stockkammer breiter', () => {
    const [c, r] = cellsOf(DAMMTUNNEL, '3')[0]!;
    const breit = widthAt(DAMMTUNNEL, c, r);
    expect(breit).toBeGreaterThanOrEqual(3);
    expect(breit).toBeLessThanOrEqual(4);
    // Reihe für Reihe vom Merkfeld 3 aus nach beiden Seiten, solange der Gang mindestens 3 breit ist (der Tunnel und die
    // Rampe U sind 2 breit und beenden ihn)
    const reihen = (dr: number) => {
      const out: number[] = [];
      for (let y = r + dr; across(DAMMTUNNEL, c, y) >= 3; y += dr) out.push(y);
      return out;
    };
    const gang = [...reihen(-1), r, ...reihen(1)];
    expect(gang.length).toBeGreaterThanOrEqual(3 * breit);
    expect(gang.filter((y) => across(DAMMTUNNEL, c, y) > 4)).toHaveLength(2); // nur die Mündung der Stockkammer
    // der Hauptweg läuft den Gang entlang: unten der Tunnel (2 breit, das Merkfeld 2 in derselben Spalte), oben die Rampe U
    expect(across(DAMMTUNNEL, c, Math.min(...gang) - 1)).toBe(2);
    expect(cellsOf(DAMMTUNNEL, '2')[0]![0]).toBe(c);
    expect(planAt(DAMMTUNNEL, c, Math.max(...gang) + 1)).toBe('U');
  });
});

describe('Biberbau: Bett, Tür und Raus (#255 X6a)', () => {
  /** Ein Eingang draußen an der Biberburg, irgendwo (2 breit, die Reihe davor); wo er liegt, kommt mit Schritt b */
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
  const WOOD: Cell = { h: 3, ground: 'stone', deco: null, region: 'border', solid: true };
  const FLOOR: Cell = { h: 1, ground: 'stone', deco: null, region: 'wald', solid: false };
  const look = (bed: 'drinnen' | 'draussen') => ({
    fill: WOOD,
    cellOf: (ch: string, level: number) =>
      ch === BED
        ? { ...FLOOR, h: 1 + level, deco: 'bed' as const, solid: true }
        : walk(ch)
          ? { ...FLOOR, h: 1 + level }
          : { ...WOOD, h: 3 + level },
    walk: walkBed,
    gap: ZONE_GAP,
    door: BIBERBAU_DOOR.ch,
    stairs: BIBERBAU_STAIRS,
    bed,
  });

  it('ein Bett drinnen, das Blätterbett im Dammtunnel: gebaut in den Platz weit weg (nur dort, ganz), mit dem Bett draußen wäre es falsch', () => {
    expect(perZone(BED)).toEqual([1, 0, 0, 0]);
    const map = new Map<string, Cell>();
    const built = buildInside(farSlot('biberbau', DOOR), BIBERBAU_PLANS, map, look('drinnen'));
    expect(built.bed).toBeDefined();
    expect(map.size).toBe(FAR_SIZE.w * FAR_SIZE.h);
    const a = FAR_SLOTS.biberbau.area;
    const inSlot = ([x, y]: readonly number[]) => x! >= a.x0 && x! <= a.x1 && y! >= a.y0 && y! <= a.y1;
    expect([...map.keys()].map(parse).every(inSlot)).toBe(true);
    expect(inSlot(built.bed!)).toBe(true);
    expect(built.way?.gate).toEqual(DOOR.gate);
    expect(built.way?.stairs.size).toBe(2 * 2 * BIBERBAU_STAIRS.length); // jede Rampe in beide Richtungen
    expect(() => buildInside(farSlot('biberbau', DOOR), BIBERBAU_PLANS, new Map(), look('draussen'))).toThrow(/Betten/);
  });

  it('das Blätterbett gleich hinter dem Eingang: ringsum Boden (Aufwachen in jeder Drehung), höchstens 5 Schritte, nicht am Hauptweg', () => {
    const bed = cellsOf(DAMMTUNNEL, BED)[0]!;
    expect(ringOf(DAMMTUNNEL, bed).filter((ch) => ch !== '.')).toEqual([]);
    const steps = stepsBack(DAMMTUNNEL);
    const beside = NEAR.map(([dc, dr]) => steps.get(`${bed[0] + dc},${bed[1] + dr}`)!);
    expect(Math.min(...beside)).toBeLessThanOrEqual(PLAN_LIMITS.bed);
    expect(mainWay(DAMMTUNNEL).filter(([c, r]) => Math.abs(c - bed[0]) <= 1 && Math.abs(r - bed[1]) <= 1)).toEqual([]);
  });

  it('das Blätterbett in einer warmen Nische: an drei Seiten Wand nah am Bett, ein Raum für sich am Raum am Eingang; als Ziel keine Abzweigung', () => {
    const bed = cellsOf(DAMMTUNNEL, BED)[0]!;
    // in drei der vier Richtungen steht höchstens 3 Felder vom Bett Wand (der Ring ums Bett ist Boden), in der vierten der Mund
    const zu = NEAR.filter(([dc, dr]) =>
      [1, 2, 3].some((n) => planAt(DAMMTUNNEL, bed[0] + dc * n, bed[1] + dr * n) === '#'),
    );
    expect(zu).toHaveLength(3);
    // wäre das Bett kein Ziel, wäre die Nische eine kleine Sackgasse am Raum am Eingang, mit dem ganzen Ring ums Bett darin
    const um = pockets(DAMMTUNNEL, walkBed, () => false).filter((p) => p.cells.includes(bed.join(',')));
    const nische = um.reduce((a, b) => (b.cells.length < a.cells.length ? b : a));
    expect(nische.cells.length).toBeLessThanOrEqual(30);
    const ring = [-1, 0, 1].flatMap((dc) => [-1, 0, 1].map((dr) => `${bed[0] + dc},${bed[1] + dr}`));
    expect(ring.every((k) => nische.cells.includes(k))).toBe(true);
    expect(nische.cells.some((k) => ROOMS.includes(planAt(DAMMTUNNEL, ...parse(k))))).toBe(false);
    // als Ziel (`GOALS`) ist sie keine Sackgasse und zählt nicht als Abzweigung des Raums am Eingang
    expect(pockets(DAMMTUNNEL, walkBed, goal).some((p) => p.cells.includes(bed.join(',')))).toBe(false);
  });

  it('der Eingang: nur im Dammtunnel, 2 Felder nebeneinander am Rand, dahinter fest, davor der Raum am Eingang (1) wenige Schritte weit', () => {
    expect(perZone('T')).toEqual([2, 0, 0, 0]);
    const [a, b] = cellsOf(DAMMTUNNEL, 'T');
    expect(a![1]).toBe(b![1]);
    expect(Math.abs(a![0] - b![0])).toBe(1);
    expect(planAt(DAMMTUNNEL, a![0], a![1] - 1)).toBe('#');
    expect(stairLanding(DAMMTUNNEL, 'T', walk).filter(([, r]) => r === a![1] + 1)).toHaveLength(2);
    expect(stepsBack(DAMMTUNNEL).get(cellsOf(DAMMTUNNEL, '1')[0]!.join(','))).toBeLessThanOrEqual(8);
  });

  it('raus geht von überall: jede Zone hängt über ihre Rampe zurück am Eingang, der Weg drinnen kennt ihn', () => {
    const built = buildInside(farSlot('biberbau', DOOR), BIBERBAU_PLANS, new Map(), look('drinnen'));
    expect(built.way?.inner).toHaveLength(2);
    expect(built.way?.landing).toHaveLength(2);
    expect(BIBERBAU_PLACE.floors).toBe(BIBERBAU_PLANS);
    expect(BIBERBAU_PLACE.door).toBe(BIBERBAU_DOOR);
    expect(BIBERBAU_PLACE.walk(MOOS)).toBe(true);
    expect(BIBERBAU_PLACE.walk(NEST)).toBe(false);
    for (const f of BIBERBAU_PLANS)
      expect(back(f)).toBe(f.id === 'dammtunnel' ? 'T' : BIBERBAU_STAIRS.find((s) => s.floors[1] === f.id)!.ch);
  });
});

describe('Biberbau: der Geheimweg, die Hintertür (#255 X6a)', () => {
  const way = secretWay(HINTERTUER, ahead);

  it('genau einer, im Wohnkessel (dem Schlussraum mit der 9): zwei Felder Hintertür in der geraden Wand, davor je ein Feld Boden', () => {
    expect(perZone(HINTER.wall)).toEqual([0, 0, 0, 2]);
    expect(HINTERTUER.floor).toBe(WOHNKESSEL.id);
    expect(cellsOf(WOHNKESSEL, HINTER.wall)).toEqual(expect.arrayContaining(way.wall));
    expect(way.problems).toEqual([]);
    const [a, b] = way.wall;
    const along: FloorCell = [b![0] - a![0], b![1] - a![1]];
    for (const [c, r] of [
      [a![0] - along[0], a![1] - along[1]],
      [b![0] + along[0], b![1] + along[1]],
    ] as const)
      expect(planAt(WOHNKESSEL, c, r)).toBe('#');
  });

  it('nie nötig und nah: ohne sie ist alles zu Fuß erreichbar (sie ist Wand), höchstens 30 Schritte von der Ankunft', () => {
    expect(walk(HINTER.wall)).toBe(false);
    expect(way.fromSteps).toBeLessThanOrEqual(PLAN_LIMITS.wayBack);
  });

  it('durch die Röhre zurück zum Eingang: drüben Boden vor dem Ende der Röhre im Dammtunnel, wenige Schritte zum Eingang und zum Bett', () => {
    expect(HINTERTUER.toFloor).toBe(DAMMTUNNEL.id);
    expect(perZone(HINTER.back)).toEqual([2, 0, 0, 0]);
    expect(cellsOf(DAMMTUNNEL, HINTER.back)).toEqual(expect.arrayContaining(way.pic));
    expect(inWallProblems(DAMMTUNNEL, way.pic)).toEqual([]);
    expect(way.toBack).toBeLessThanOrEqual(10);
    expect(way.toBed).toBeLessThanOrEqual(15);
  });

  it('er spart den Weg zurück durch alle Zonen (über 90 Schritte zu Fuß); daneben Platz für den Wegweiser (#255 K3)', () => {
    expect(way.walkBack).toBeGreaterThan(90);
    expect(way.signSpot).toBe(true);
  });
});

describe('Biberbau: Fenster, Löcher, Nest, Werkstatt, Vorrat und Plätze der Wesen (#255 X6a)', () => {
  /** Die Fenster: zusammenhängende Stücke `O`, jedes ein Fenster */
  const fenster = groups(cellsOf(TEICHGANG, FENSTER));

  it('Fenster nur im Teichfenster-Gang: drei in der Nordwand des langen Gangs (7), alle zur selben Seite, nur von innen zu sehen', () => {
    expect(perZone(FENSTER).map((n) => n > 0)).toEqual([false, false, true, false]);
    for (const w of fenster) expect(inWallProblems(TEICHGANG, w)).toEqual([]);
    const sides = new Set(fenster.flatMap((w) => w.map((k) => facing(TEICHGANG, k))));
    expect([...sides]).toEqual(['0,-1']); // der Boden liegt südlich: die Fenster schauen nach Norden in den Teich
    // drei im Gang (7) selbst: ihr Boden davor liegt in der Reihe des Gangs, je 2 Felder
    const seven = cellsOf(TEICHGANG, '7')[0]!;
    const imGang = fenster.filter((w) => w.every((k) => Math.abs(frontOf(TEICHGANG, k)[0]![1] - seven[1]) <= 3));
    expect(imGang.map((w) => w.length)).toEqual([2, 2, 2]);
  });

  it('der Seerosen-Erker hat das größte Fenster, gleich hinter dem Fund D', () => {
    const big = fenster.reduce((a, b) => (b.length > a.length ? b : a));
    expect(fenster.filter((w) => w.length >= big.length)).toHaveLength(1);
    const d = cellsOf(TEICHGANG, 'D')[0]!;
    expect(Math.min(...big.map((k) => dist(k, d)))).toBe(1);
  });

  it('drei Löcher, durch die es zieht: eins im Fenstergang gegenüber den Fenstern, zwei in der Wand des Wohnkessels', () => {
    expect(perZone(LOCH)).toEqual(BIBERBAU_PLANS.map((f) => LOECHER[f.id as keyof typeof LOECHER]));
    expect(Object.values(LOECHER).reduce((a: number, b) => a + b, 0)).toBe(3);
    for (const f of BIBERBAU_PLANS) for (const k of cellsOf(f, LOCH)) expect(inWallProblems(f, [k])).toEqual([]);
    // im Gang rechts, wenn Jonas nach Osten geht: in der Südwand, der Boden davor liegt nördlich (die Fenster gegenüber)
    expect(cellsOf(TEICHGANG, LOCH).map((k) => facing(TEICHGANG, k))).toEqual(['0,1']);
    const seven = cellsOf(TEICHGANG, '7')[0]!;
    expect(dist(cellsOf(TEICHGANG, LOCH)[0]!, seven)).toBeLessThanOrEqual(6);
  });

  it('das große Blätternest: 4 × 4 frei im Wohnkessel (ringsum Boden), die 9 gleich davor, vom Absatz der Rampe zu sehen', () => {
    const nest = cellsOf(WOHNKESSEL, NEST);
    expect(perZone(NEST)).toEqual([0, 0, 0, 16]);
    expect(groups(nest)).toHaveLength(1);
    expect(new Set(nest.map(([c]) => c)).size).toBe(4);
    expect(leansOnWall(WOHNKESSEL, nest)).toBe(false);
    const nine = cellsOf(WOHNKESSEL, '9')[0]!;
    expect(Math.min(...nest.map((k) => dist(k, nine)))).toBeLessThanOrEqual(2);
    expect(arrival(WOHNKESSEL).some((from) => nest.some((t) => inSight(WOHNKESSEL, from, t, walk)))).toBe(true);
  });

  it('die Werkstatt: die Nagebank an der Wand (kein Weg rundherum), die Stöckchen 2 × 2 gleich davor', () => {
    expect(perZone(NAGEBANK).map((n) => n > 0)).toEqual([false, true, false, false]);
    const bank = cellsOf(VORRAT, NAGEBANK);
    expect(groups(bank)).toHaveLength(1);
    expect(leansOnWall(VORRAT, bank)).toBe(true);
    const sticks = cellsOf(VORRAT, STOECKCHEN);
    expect(sticks).toHaveLength(4);
    expect(sticks.some((k) => bank.some((b) => dist(k, b) === 1))).toBe(true);
    const five = cellsOf(VORRAT, '5')[0]!;
    expect(Math.min(...bank.map((k) => dist(k, five)))).toBeLessThanOrEqual(10);
  });

  it('die Vorratskammer: drei Moosregale in der Wand, jedes mit Boden davor, das Moos 2 × 2 nah an einem Regal', () => {
    expect(perZone(REGAL)).toEqual([0, 3, 0, 0]);
    for (const k of cellsOf(VORRAT, REGAL)) expect(inWallProblems(VORRAT, [k])).toEqual([]);
    const moos = cellsOf(VORRAT, MOOS);
    expect(moos).toHaveLength(4);
    expect(groups(moos)).toHaveLength(1);
    const regale = cellsOf(VORRAT, REGAL);
    expect(Math.min(...moos.flatMap((m) => regale.map((k) => dist(m, k))))).toBeLessThanOrEqual(3);
    // Moos und Stöckchen in der Zone Vorrat und Werkstatt, das Moos in der Vorratskammer (näher am Eingang als die 5)
    expect(Object.keys(HOLEN)).toEqual([VORRAT.id]);
    const steps = stepsBack(VORRAT);
    const five = steps.get(cellsOf(VORRAT, '5')[0]!.join(','))!;
    for (const k of moos) expect(steps.get(k.join(','))).toBeLessThan(five);
  });

  it('drei Wesen an ihren Plätzen: die Biberfamilie (Nest und Nagebank), die Moospuschel, die Teichfische', () => {
    expect(Object.keys(WESEN)).toEqual(['biberfamilie', 'moospuschel', 'teichfische']);
    for (const w of Object.values(WESEN))
      for (const ch of w.at)
        expect([w.name, ch, BIBERBAU_PLANS.some((f) => cellsOf(f, ch).length)]).toEqual([w.name, ch, true]);
  });
});
