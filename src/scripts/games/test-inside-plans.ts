// Nur für Tests: Werkzeug für die Prüfungen der Text-Pläne eines Geheimorts (#255), neutral für alle Orte. Der Garten
// oben (worlds/garten/mitwachsen-garten.test.ts) und die Eisgrotte (worlds/eisgrotte/mitwachsen-eisgrotte.test.ts)
// teilen es; jeder Ort gibt nur seine Pläne, Treppen, Tür und was begehbar ist (`planTools`).

import {
  floorSize,
  planAt,
  stairLanding,
  stepsFrom,
  wayBack,
  type FloorCell,
  type InsideFloor,
  type InsideStair,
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
};

/** Die Helfer der Plan-Prüfungen für einen Ort */
export function planTools({ plans, stairs, door, walk }: PlanSetup) {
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
  /** Das Zeichen des Wegs zurück in einer Zone: die Tür oder die Treppe Richtung Eingang */
  const back = (f: InsideFloor) => wayBack(f.id, stairs, door)!;
  /** Schritte in der Zone vom Weg zurück (Tür oder Treppe Richtung Eingang) */
  const stepsBack = (f: InsideFloor) => stepsFrom(f, (ch) => ch === back(f), walk);
  /** Die Ankunft in einer Zone: der Absatz vor dem Weg zurück (vor der Tür, am Fuß der Treppe) */
  const arrival = (f: InsideFloor) => stairLanding(f, back(f), walk);
  /** Die begehbaren Nachbarn eines festen Felds (dort steht das Kind zum Anschauen) */
  const frontOf = (f: InsideFloor, [c, r]: FloorCell) =>
    NEAR.map(([dc, dr]) => [c + dc, r + dr] as FloorCell).filter(([nc, nr]) => walk(planAt(f, nc, nr)));
  return {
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
