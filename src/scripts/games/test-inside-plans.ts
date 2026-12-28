// Nur für Tests: Werkzeug für die Prüfungen der Text-Pläne eines Geheimorts (#255), neutral für alle Orte. Der Garten
// oben (worlds/garten/mitwachsen-garten.test.ts), die Eisgrotte (worlds/eisgrotte/mitwachsen-eisgrotte.test.ts) und die
// Glutküche (worlds/glutkueche/mitwachsen-glutkueche.test.ts) teilen es; jeder Ort gibt nur seine Pläne, Treppen, Tür
// und was begehbar ist (`planTools`). Seit #255 X4a dazu: Stücke in der Wand (`inWallProblems`), feste Stücke ohne Weg
// rundherum (`leansOnWall`), Spitzkehren (`turnsBack`), der Geheimweg über Zonen in Zahlen (`secretWay`) und die
// Abzweigungen je Raum (`branchesPerRoom`, Hub-Seite: „höchstens eine Abzweigung je Raum“). Seit #255 X5a wahlweise
// Sprünge (`links`, die Hüpfkanten des Wolkenschlosses): Ein Sprung über eine Lücke zählt wie ein Schritt, mit ihm
// rechnen Rückweg (`stepsBack`) und Hauptweg (`shortestWay`); ohne `links` bleibt alles wie vorher. Seit #255 X6a
// (Biberbau) die Prüfungen, die jeder Ort bisher selbst schrieb, als neutrale Helfer: der geschlossene Rand
// (`rimProblems`), die Ziffer unter jedem begehbaren Feld und dem Bett (`missingLevels`), die Stufen auf einem Weg
// (`levelMoves`) und die acht Nachbarn eines Felds (`ringOf`, etwa der Boden rings ums Bett).

import type { GeheimPlan, PlanCell } from './mitwachsen-inside-geheim';
import {
  BED,
  floorSize,
  levelAt,
  planAt,
  stairLanding,
  stepsFrom,
  wayBack,
  type FloorCell,
  type InsideFloor,
  type InsideStair,
  type Pocket,
} from './mitwachsen-inside';

/** Die vier Nachbarn eines Felds */
export const NEAR = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** "c,r" zurück in [c, r] */
export const parse = (k: string) => k.split(',').map(Number) as [number, number];

/** Zusammenhängende Stücke (vier Nachbarn) der Felder `cells` */
export const groups = (cells: readonly FloorCell[]): FloorCell[][] => {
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

export type PlanSetup = {
  /** Die Zonen des Orts */
  plans: readonly InsideFloor[];
  /** Die Treppen zwischen den Zonen */
  stairs: readonly InsideStair[];
  /** Die Tür nach draußen */
  door: { floor: string; ch: string };
  /** Was für die Prüfungen begehbar ist (ein Bett drinnen zählt fest, wie in der gebauten Welt) */
  walk: (ch: string) => boolean;
  /**
   * Wahlweise (seit #255 X5a): Sprünge einer Zone als Paare von Feldern [Kante, Ziel] (Reihe von unten), die in beide
   * Richtungen wie ein Schritt zählen, etwa die Hüpfkanten über eine Lücke im Wolkenschloss
   */
  links?: (f: InsideFloor) => readonly (readonly [FloorCell, FloorCell])[];
};

/** Sprünge über Lücken (seit #255 X5a): Nachbarn über `links` und Schritte zu Fuß samt Sprüngen */
function jumpTools({ walk, links }: Pick<PlanSetup, 'walk' | 'links'>) {
  /** Die Sprünge einer Zone je Feld ("c,r" → Ziele), in beide Richtungen */
  const jumpsOf = (f: InsideFloor) => {
    const out = new Map<string, FloorCell[]>();
    for (const [a, b] of links?.(f) ?? [])
      for (const [x, y] of [
        [a, b],
        [b, a],
      ] as const)
        out.set(x.join(','), [...(out.get(x.join(',')) ?? []), y]);
    return out;
  };
  /** Die Nachbarn eines Felds zu Fuß (vier Nachbarn) und über Sprünge */
  const nextTo = (jumps: ReadonlyMap<string, readonly FloorCell[]>, [c, r]: FloorCell): FloorCell[] => [
    ...NEAR.map(([dc, dr]) => [c + dc, r + dr] as FloorCell),
    ...(jumps.get(`${c},${r}`) ?? []),
  ];
  /**
   * Schritte von den Feldern mit einem Zeichen aus `from` zu jedem begehbaren Feld wie `stepsFrom`, dazu über die
   * Sprünge der Zone (`links`); ohne Sprünge genau `stepsFrom`
   */
  const stepsVia = (f: InsideFloor, from: (ch: string) => boolean) => {
    const jumps = jumpsOf(f);
    if (!jumps.size) return stepsFrom(f, from, walk);
    const { w, h } = floorSize(f);
    const dist = new Map<string, number>();
    for (let r = 0; r < h; r++)
      for (let c = 0; c < w; c++) if (walk(planAt(f, c, r)) && from(planAt(f, c, r))) dist.set(`${c},${r}`, 0);
    const todo: FloorCell[] = [...dist.keys()].map(parse);
    for (let i = 0; i < todo.length; i++) {
      const here = todo[i]!; // i < Länge
      for (const n of nextTo(jumps, here))
        if (walk(planAt(f, ...n)) && !dist.has(n.join(','))) {
          dist.set(n.join(','), dist.get(here.join(','))! + 1); // here hat schon eine Weite
          todo.push(n);
        }
    }
    return dist;
  };
  return { jumpsOf, nextTo, stepsVia };
}

/** Die Grundhelfer: Felder, Wege, Breite, Übergang zurück */
function baseTools({ plans, stairs, door, walk, links }: PlanSetup) {
  const { jumpsOf, nextTo, stepsVia } = jumpTools({ walk, links });
  /** Alle Felder einer Zone als [c, r] (Reihe von unten), auf die `keep` passt */
  const cellsWhere = (f: InsideFloor, keep: (ch: string) => boolean): FloorCell[] => {
    const { w, h } = floorSize(f);
    const out: FloorCell[] = [];
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (keep(planAt(f, c, r))) out.push([c, r]);
    return out;
  };
  /** Felder eines Zeichens als [c, r] (Reihe von unten) */
  const cellsOf = (f: InsideFloor, ch: string) => cellsWhere(f, (x) => x === ch);
  /** Begehbare Felder einer Zone als [c, r] */
  const walkables = (f: InsideFloor) => cellsWhere(f, walk);
  /** Die Zone mit dieser Id */
  const floorById = (id: string) => plans.find((f) => f.id === id)!;
  /** Ein kürzester Weg in der Zone von Feld `from` zum Zeichen `to`, Feld für Feld (Breitensuche rückwärts) */
  const shortestWay = (f: InsideFloor, from: FloorCell, to: string): FloorCell[] => {
    const steps = stepsVia(f, (ch) => ch === to);
    const jumps = jumpsOf(f);
    const way: FloorCell[] = [from];
    for (let here = from; steps.get(here.join(','))! > 0;) {
      const n = steps.get(here.join(','))!;
      here = nextTo(jumps, here).find((k) => steps.get(k.join(',')) === n - 1)!;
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
  /** Das Zeichen des Wegs zurück in einer Zone: die Tür oder die Treppe Richtung Eingang */
  const back = (f: InsideFloor) => wayBack(f.id, stairs, door)!;
  /** Schritte in der Zone vom Weg zurück (Tür oder Treppe Richtung Eingang) */
  const stepsBack = (f: InsideFloor) => stepsVia(f, (ch) => ch === back(f));
  /** Die Ankunft in einer Zone: der Absatz vor dem Weg zurück (vor der Tür, am Fuß der Treppe) */
  const arrival = (f: InsideFloor) => stairLanding(f, back(f), walk);
  /** Die begehbaren Nachbarn eines festen Felds (dort steht das Kind zum Anschauen) */
  const frontOf = (f: InsideFloor, [c, r]: FloorCell) =>
    NEAR.map(([dc, dr]) => [c + dc, r + dr] as FloorCell).filter(([nc, nr]) => walk(planAt(f, nc, nr)));
  return {
    ...checkTools(walk),
    stepsVia,
    cellsWhere,
    cellsOf,
    walkables,
    floorById,
    shortestWay,
    widthAt,
    back,
    stepsBack,
    arrival,
    frontOf,
    groups,
  };
}

/** Prüfungen, die jeder Ort braucht: Rand, Höhen, Stufen, Nachbarn (seit #255 X6a) */
function checkTools(walk: PlanSetup['walk']) {
  /** Was am Rand einer Zone steht und nicht `closed` ist, als "Zeichen c,r" (leer: ringsum geschlossen) */
  const rimProblems = (f: InsideFloor, closed: (ch: string) => boolean): string[] => {
    const { w, h } = floorSize(f);
    const out: string[] = [];
    for (let r = 0; r < h; r++)
      for (let c = 0; c < w; c++)
        if ((r === 0 || c === 0 || r === h - 1 || c === w - 1) && !closed(planAt(f, c, r)))
          out.push(`${planAt(f, c, r)} ${c},${r}`);
    return out;
  };
  /** Begehbare Felder und das Bett ohne Ziffer in `levels`, als "Zeichen c,r" (leer: jedes hat seine Höhe) */
  const missingLevels = (f: InsideFloor): string[] => {
    const { w, h } = floorSize(f);
    const out: string[] = [];
    for (let r = 0; r < h; r++)
      for (let c = 0; c < w; c++) {
        const ch = planAt(f, c, r);
        const d = f.levels?.[h - 1 - r]?.[c] ?? '';
        if ((walk(ch) || ch === BED) && !/[0-9]/.test(d)) out.push(`${ch} ${c},${r}`);
      }
    return out;
  };
  /** Die Stufen auf einem Weg: je Schritt der Unterschied der Höhe (hinauf positiv) */
  const levelMoves = (f: InsideFloor, way: readonly FloorCell[]): number[] =>
    way.slice(1).map(([c, r], i) => levelAt(f, c, r) - levelAt(f, ...way[i]!)); // i < Länge − 1
  /** Die Zeichen der acht Nachbarn eines Felds */
  const ringOf = (f: InsideFloor, [c, r]: FloorCell): string[] =>
    [-1, 0, 1].flatMap((dc) => [-1, 0, 1].filter((dr) => dc || dr).map((dr) => planAt(f, c + dc, r + dr)));
  return { rimProblems, missingLevels, levelMoves, ringOf };
}

/** Helfer für Stücke in der Wand, feste Stücke im Raum und Wege (seit #255 X4a) */
function wallTools(walk: PlanSetup['walk'], frontOf: (f: InsideFloor, k: FloorCell) => FloorCell[]) {
  /** Vom Text (Spalte, Zeile von oben, wie in `GeheimPlan`) in die Reihe von unten */
  const fromText = (f: InsideFloor, [c, r]: PlanCell): FloorCell => [c, f.rows.length - 1 - r];
  /**
   * Was an einem Stück in der Wand nicht stimmt (Fenster, Ofen, Durchreiche; leer: alles gut): Seine Felder hängen
   * zusammen, jedes hat genau einen begehbaren Nachbarn (nur von einer Seite zu sehen, davor Boden zum Stehenbleiben),
   * dahinter liegt nichts Begehbares, und alle schauen in dieselbe Richtung
   */
  const inWallProblems = (f: InsideFloor, cells: readonly FloorCell[]): string[] => {
    const out: string[] = [];
    if (!cells.length) return [`${f.id}: kein Feld`];
    if (groups(cells).length !== 1) out.push(`${f.id}: nicht an einem Stück`);
    const dirs = new Set<string>();
    for (const k of cells) {
      const front = frontOf(f, k);
      if (front.length !== 1) {
        out.push(`${f.id} ${k.join(',')}: ${front.length} Felder davor`);
        continue;
      }
      const [fc, fr] = front[0]!;
      if (walk(planAt(f, 2 * k[0] - fc, 2 * k[1] - fr))) out.push(`${f.id} ${k.join(',')}: dahinter begehbar`);
      dirs.add(`${fc - k[0]},${fr - k[1]}`);
    }
    if (dirs.size > 1) out.push(`${f.id}: schaut in ${dirs.size} Richtungen`);
    return out;
  };
  /**
   * Lehnt das feste Stück `cells` an der Wand? Alles Nicht-Begehbare, das es über die acht Nachbarn berührt, reicht bis an
   * den Rand des Plans. Dann führt kein Weg rundherum (ein Weg über die vier Nachbarn könnte es nur umrunden, wenn es
   * frei stünde): der Kessel der Glutküche, ihre Tafel
   */
  const leansOnWall = (f: InsideFloor, cells: readonly FloorCell[]): boolean => {
    const { w, h } = floorSize(f);
    const seen = new Set(cells.map((k) => k.join(',')));
    const todo = [...cells];
    while (todo.length) {
      const [c, r] = todo.pop()!; // nicht leer
      if (c <= 0 || r <= 0 || c >= w - 1 || r >= h - 1) return true;
      for (let dc = -1; dc <= 1; dc++)
        for (let dr = -1; dr <= 1; dr++) {
          const n: FloorCell = [c + dc, r + dr];
          if (!seen.has(n.join(',')) && !walk(planAt(f, ...n))) {
            seen.add(n.join(','));
            todo.push(n);
          }
        }
    }
    return false;
  };
  /** Wo ein Weg seinem ersten Feld wieder näher kommt (Schritte über die vier Nachbarn, ohne Wände): eine Spitzkehre */
  const turnsBack = (way: readonly FloorCell[]): FloorCell[] => {
    const [c0, r0] = way[0] ?? [0, 0];
    const far = way.map(([c, r]) => Math.abs(c - c0) + Math.abs(r - r0));
    return way.filter((_, i) => i > 0 && far[i]! < far[i - 1]!);
  };
  /** Schritte in einer Zone von den Feldern `cells` zu jedem begehbaren Feld (Breitensuche) */
  const stepsFromCells = (f: InsideFloor, cells: readonly FloorCell[]) => {
    const dist = new Map(cells.map((k) => [k.join(','), 0]));
    const todo = [...cells];
    for (let i = 0; i < todo.length; i++) {
      const [c, r] = todo[i]!; // i < Länge
      for (const [dc, dr] of NEAR) {
        const n: FloorCell = [c + dc, r + dr];
        if (walk(planAt(f, ...n)) && !dist.has(n.join(','))) {
          dist.set(n.join(','), dist.get(`${c},${r}`)! + 1); // schon gesetzt
          todo.push(n);
        }
      }
    }
    return dist;
  };
  return { fromText, inWallProblems, leansOnWall, turnsBack, stepsFromCells };
}

/** Abzweigungen je Raum (seit #255 X4a, Review) */
function branchTools(walk: PlanSetup['walk'], cellsOf: (f: InsideFloor, ch: string) => FloorCell[]) {
  /** Nur die ganzen Sackgassen: `pockets` nennt eine an jeder Engstelle längs ihres Gangs einmal */
  const wholePockets = (list: readonly Pocket[]) => {
    const sets = list.map((p) => new Set(p.cells));
    return list.filter(
      (p, i) => !sets.some((o, j) => j !== i && o.size > p.cells.length && p.cells.every((k) => o.has(k))),
    );
  };
  /** Ist der Weg an [c, r] breiter als 4 (ein Raum, kein Gang)? Gemessen nur über `core` */
  const isWide = (core: (c: number, r: number) => boolean, c: number, r: number) => {
    const run = (dc: number, dr: number) => {
      let n = 0;
      while (core(c + dc * (n + 1), r + dr * (n + 1))) n++;
      return n;
    };
    return Math.min(1 + run(1, 0) + run(-1, 0), 1 + run(0, 1) + run(0, -1)) > 4;
  };
  /** Der Raum um das Feld `m`: zusammenhängend, was über `core` so breit ist wie `m` selbst */
  const regionOf = (core: (c: number, r: number) => boolean, m: FloorCell) => {
    const kind = isWide(core, ...m);
    const region = new Set([m.join(',')]);
    const todo = [m];
    for (let i = 0; i < todo.length; i++) {
      const [c, r] = todo[i]!; // i < Länge
      for (const [dc, dr] of NEAR) {
        const n: FloorCell = [c + dc, r + dr];
        if (region.has(n.join(',')) || !core(...n) || isWide(core, ...n) !== kind) continue;
        region.add(n.join(','));
        todo.push(n);
      }
    }
    return region;
  };
  /**
   * Abzweigungen je Raum (Hub-Seite: „höchstens eine Abzweigung je Raum“): wie viele Nebenräume aus `list` (`pockets`)
   * von jedem Raum mit einem Merkfeld aus `rooms` abgehen; es zählt nur die ganze Sackgasse. Der Raum eines Merkfelds
   * ist, was ohne die Nebenräume zusammenhängend so breit ist wie das Merkfeld selbst: ein Saal (breiter als 4) bis an
   * seine Gänge, ein Gang (höchstens 4 breit) bis an die Räume. Ein Nebenraum geht von dem Raum ab, in dem ein Feld vor
   * seinem Eingang liegt. Ein fester Umkreis um das Merkfeld passt nicht: Ein großer Saal reicht weiter als ein Gang
   */
  const branchesPerRoom = (f: InsideFloor, rooms: readonly string[], list: readonly Pocket[]) => {
    const whole = wholePockets(list);
    const inPocket = new Set(whole.flatMap((p) => p.cells));
    const core = (c: number, r: number) => walk(planAt(f, c, r)) && !inPocket.has(`${c},${r}`);
    const touches = (p: Pocket, region: ReadonlySet<string>) =>
      p.cells.some((k) => {
        const [c, r] = parse(k);
        return NEAR.some(([dc, dr]) => region.has(`${c + dc},${r + dr}`));
      });
    const out = new Map<string, number>();
    for (const ch of rooms)
      for (const m of cellsOf(f, ch)) {
        const region = regionOf(core, m);
        out.set(ch, whole.filter((p) => touches(p, region)).length);
      }
    return out;
  };
  return { branchesPerRoom };
}

/** Der Geheimweg eines Orts in Zahlen (seit #255 X4a) */
function secretTools(
  { plans, walk }: PlanSetup,
  base: ReturnType<typeof baseTools>,
  wall: ReturnType<typeof wallTools>,
) {
  const { floorById, frontOf, stepsBack } = base;
  const { fromText, inWallProblems, stepsFromCells } = wall;
  /**
   * Der Geheimweg `g` in Zahlen, für jeden Ort gleich (Garten oben ohne Wand, Eisgrotte, Glutküche): seine Felder in
   * Reihen von unten, was an der Wand diesseits und am Bild drüben nicht stimmt (`problems`, leer: alles gut), wie weit
   * die Felder davor höchstens von der Ankunft der Zone liegen (`fromSteps`), wie weit es drüben höchstens zum Übergang
   * zurück (`toBack`) und zum Bett ist (`toBed`, ohne Bett in der Zone `undefined`), wie lang der Weg zu Fuß zurück bis
   * zu den Feldern drüben wäre (`walkBack`, über die Treppen der Zonen dazwischen; `ahead` nennt das Zeichen der Treppe
   * tiefer hinein) und ob gleich neben der Reihe davor ein Feld Boden für den Wegweiser liegt (`signSpot`, #255 K3)
   */
  const secretWay = (g: GeheimPlan, ahead: (f: InsideFloor) => string) => {
    const here = floorById(g.floor);
    const there = floorById(g.toFloor ?? g.floor);
    const wall = g.wall.map((k) => fromText(here, k));
    const from = g.from.map((k) => fromText(here, k));
    const to = g.to.map((k) => fromText(there, k));
    const pic = g.back.map((k) => fromText(there, k));
    const problems = [...inWallProblems(here, wall)];
    wall.forEach((k, i) => {
      const f = from[i];
      if (!f || frontOf(here, k).some((n) => n.join(',') !== f.join(',')))
        problems.push(`vor ${k.join(',')}: nicht davor`);
    });
    to.forEach(([c, r], i) => {
      const [pc, pr] = pic[i] ?? [-9, -9];
      if (planAt(there, c, r) !== '.') problems.push(`drüben ${c},${r}: kein Boden`);
      if (Math.abs(c - pc) + Math.abs(r - pr) !== 1) problems.push(`drüben ${c},${r}: nicht vor dem Bild`);
    });
    if (pic.some((k) => walk(planAt(there, ...k)))) problems.push('Bild drüben begehbar');
    const [t0c, t0r] = to[0] ?? [0, 0];
    if (!walk(planAt(there, t0c + g.look[0], t0r - g.look[1]))) problems.push('Blick drüben in die Wand');
    const most = (dist: ReadonlyMap<string, number>, cells: readonly FloorCell[]) =>
      Math.max(...cells.map((k) => dist.get(k.join(',')) ?? Infinity));
    const least = (dist: ReadonlyMap<string, number>, cells: readonly FloorCell[]) =>
      Math.min(...cells.map((k) => dist.get(k.join(',')) ?? Infinity));
    const hasBed = there.rows.some((row) => row.includes(BED));
    const toBed = hasBed
      ? most(
          stepsFrom(
            there,
            (ch) => ch === BED,
            (ch) => walk(ch) || ch === BED,
          ),
          to,
        )
      : undefined;
    const [s, t] = [plans.indexOf(here), plans.indexOf(there)];
    let walkBack: number;
    if (s === t) walkBack = least(stepsFromCells(here, to), from);
    else {
      walkBack = least(stepsBack(here), from);
      for (const f of plans.slice(t + 1, s)) walkBack += least(stepsBack(f), stairLanding(f, ahead(f), walk));
      walkBack += least(stepsFromCells(there, to), stairLanding(there, ahead(there), walk));
    }
    const [a, b] = [from[0] ?? [0, 0], from.at(-1) ?? [0, 0]];
    const along = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])] as const;
    const signSpot = [
      [a[0] - along[0], a[1] - along[1]],
      [b[0] + along[0], b[1] + along[1]],
    ].some(([c, r]) => planAt(here, c!, r!) === '.');
    return {
      wall,
      from,
      to,
      pic,
      problems,
      fromSteps: most(stepsBack(here), from),
      toBack: most(stepsBack(there), to),
      toBed,
      walkBack,
      signSpot,
    };
  };
  return secretWay;
}

/** Die Helfer der Plan-Prüfungen für einen Ort */
export function planTools(setup: PlanSetup) {
  const base = baseTools(setup);
  const wall = wallTools(setup.walk, base.frontOf);
  return {
    ...base,
    ...wall,
    ...branchTools(setup.walk, base.cellsOf),
    secretWay: secretTools(setup, base, wall),
  };
}
