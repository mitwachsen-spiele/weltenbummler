// Test-Gang der Pyramide (#234 P0) – der Plan, rein, ohne DOM: ein kleiner, von Hand gezeichneter Irrgarten von 20 × 20
// Feldern als Text. Gänge sind 2 Felder breit, es gibt zwei Ecken, eine kurze Sackgasse (4 Felder, am Ende eine
// Laterne), eine Rampe der Höhe 1 und eine kleine Kammer, in der ein freundliches Wesen döst. Nur der Entwickler-Schalter
// `?entwickler=pyramide` zeigt ihn (mitwachsen-gang.ts); er gehört zu keiner Welt und keinem Spielstand.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Test-Gang der Pyramide“)

import type { Dir } from '../../../lib/games/front';
import { CLOCK } from '../mitwachsen-inside-turn';

/**
 * Zeichen des Plans: `#` Wand, `.` Boden, `^` erhöhter Boden (Höhe 1), `r` Rampe (steigt zum Nachbarn mit `^`),
 * `S` Start (Boden, Blick nach Norden; zwei Felder Gang dahinter, damit die Kamera über die Schulter Platz hat), `Z` Boden
 * der Kammer mit dem dösenden Wesen (Höhe 1; die Figur geht nicht hinein)
 */
export const PLAN: readonly string[] = [
  '####################',
  '####################',
  '##........r^^^^^####',
  '##........r^^^^^####',
  '##..##########^^####',
  '##..##########^^####',
  '##..##########^^####',
  '##..##########^^####',
  '##..##########^^####',
  '##......######^^####',
  '##......######^^####',
  '##..##########^^####',
  '##..######^^^^^^^###',
  '##..######^^Z^^^^###',
  '##..######^^^^^^^###',
  '##..######^^^^^^^###',
  '##S.################',
  '##..################',
  '##..################',
  '####################',
];

/** Ein Feld des Gangs: Wand oder Boden mit Höhe (Mitte des Feldes; die Rampe 0,5) und Richtung, in die sie steigt */
export type GangCell = { readonly wall: boolean; readonly h: number; readonly ramp: Dir | null };

/** Eine Laterne an der Wand: Feld davor (Boden) und Richtung zur Wand */
export type Lantern = { readonly x: number; readonly y: number; readonly to: Dir };

export type GangPlan = {
  readonly w: number;
  readonly h: number;
  readonly cells: readonly GangCell[];
  readonly start: { readonly x: number; readonly y: number; readonly dir: Dir };
  readonly being: { readonly x: number; readonly y: number; readonly dir: Dir };
  readonly lanterns: readonly Lantern[];
};

/** Laternen: zwei im ersten Gang, eine an der ersten Ecke, eine am Ende der Sackgasse, eine oben, eine in der Kammer */
export const LANTERNS: readonly Lantern[] = [
  { x: 2, y: 15, to: 'w' },
  { x: 3, y: 7, to: 'e' },
  { x: 5, y: 2, to: 'n' },
  { x: 7, y: 10, to: 'e' },
  { x: 14, y: 7, to: 'w' },
  { x: 12, y: 12, to: 'n' },
];

export const STEP: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
/** Richtungen im Uhrzeigersinn, ab Norden: Vierteldrehung nach rechts ist +1 */
export { CLOCK }; // seit #234 P5 im neutralen Modul (mitwachsen-inside-turn.ts), auch für den echten Innenraum

const WALL: GangCell = { wall: true, h: 0, ramp: null };

/** Plan aus Text: Höhen, Rampen (Richtung zum erhöhten Nachbarn), Start und Wesen */
export function parsePlan(rows: readonly string[] = PLAN, lanterns: readonly Lantern[] = LANTERNS): GangPlan {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const ch = (x: number, y: number) => rows[y]?.[x] ?? '#';
  const cells: GangCell[] = [];
  let start = { x: 0, y: 0, dir: 'n' as Dir };
  let being = { x: 0, y: 0, dir: 's' as Dir };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = ch(x, y);
      if (c === 'S') start = { x, y, dir: 'n' };
      if (c === 'Z') being = { x, y, dir: 's' };
      if (c === '#') cells.push(WALL);
      else if (c === 'r') {
        const up = CLOCK.find((d) => ch(x + STEP[d][0], y + STEP[d][1]) === '^') ?? 'n';
        cells.push({ wall: false, h: 0.5, ramp: up });
      } else cells.push({ wall: false, h: c === '^' || c === 'Z' ? 1 : 0, ramp: null });
    }
  return { w, h, cells, start, being, lanterns };
}

/** Feld (x, y); außerhalb Wand */
export const cellAt = (p: GangPlan, x: number, y: number): GangCell =>
  x < 0 || y < 0 || x >= p.w || y >= p.h ? WALL : (p.cells[y * p.w + x] ?? WALL);

/**
 * Darf die Figur von (x, y) einen Schritt in Richtung `d` gehen? Nie in eine Wand, nie auf das dösende Wesen, nie mehr
 * als eine halbe Stufe
 */
export function canStep(p: GangPlan, x: number, y: number, d: Dir): boolean {
  const [nx, ny] = [x + STEP[d][0], y + STEP[d][1]];
  const a = cellAt(p, x, y);
  const b = cellAt(p, nx, ny);
  const being = nx === p.being.x && ny === p.being.y;
  return !a.wall && !b.wall && !being && Math.abs(a.h - b.h) <= 0.5;
}

/**
 * Höhe des Bodens unter einem Punkt (x, y in Feldern, Mitte eines Feldes ganzzahlig): auf der Rampe die Schräge von
 * ihrem tiefen Rand (0) zum hohen (1), sonst die Höhe des Feldes, auf dem der Punkt liegt
 */
export function floorAt(p: GangPlan, x: number, y: number): number {
  const [cx, cy] = [Math.round(x), Math.round(y)];
  const c = cellAt(p, cx, cy);
  if (!c.ramp) return c.h;
  const [dx, dy] = STEP[c.ramp];
  const s = (x - cx) * dx + (y - cy) * dy; // −0,5 am tiefen Rand, +0,5 am hohen
  return Math.max(0, Math.min(1, s + 0.5));
}

/** Höhe der Decke über einem Boden-Feld: 2 Blöcke über dem Boden, über der Rampe über ihrem hohen Ende */
export const ceilingOf = (c: GangCell): number => (c.ramp ? 1 : c.h) + 2;

/** Alle Boden-Felder, die vom Start aus zu Fuß erreichbar sind (Schlüssel `x,y`) */
export function reachable(p: GangPlan): Set<string> {
  const seen = new Set<string>([`${p.start.x},${p.start.y}`]);
  const queue: [number, number][] = [[p.start.x, p.start.y]];
  for (let next = queue.shift(); next; next = queue.shift()) {
    const [x, y] = next;
    for (const d of CLOCK) {
      const [nx, ny] = [x + STEP[d][0], y + STEP[d][1]];
      if (!canStep(p, x, y, d) || seen.has(`${nx},${ny}`)) continue;
      seen.add(`${nx},${ny}`);
      queue.push([nx, ny]);
    }
  }
  return seen;
}
