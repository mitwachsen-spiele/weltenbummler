// Gleis der Höhlenbahn auf dem Boden der Karte (#175 Aufgabe D2) – rein: die Treppe der Trassen-Suche auf den Bogen legen
// (`bendOnto`, mit `bendRails` aus mitwachsen-rail-bend.ts) und dabei den Boden darunter anpassen (Damm, Einschnitt,
// Felder unter überstehenden Schwellen), dazu die Prüfung, ob eine Kette von Feldern sich nirgends selbst berührt
// (`clean`), die Einfahrt vor Bahnhof Fledermaus (`entryWay`). Teil des Pakets der Bahn (mitwachsen-line.ts).
// Spezifikation: docs/specs/mitwachsen.md („Tok und die Bahn“, Gleis als Boden)

import { tightest } from '../../../../lib/games/bend';
import type { Point } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import { key, settle } from './mitwachsen-ground';
import { bendRails, type RailGround, type RailLay } from './mitwachsen-rail-bend';
import { LINE } from '../../../../data/games/worlds/bahn/mitwachsen-bahn';
import { STEPS, dirOf, trace, type Grid, type Leg, type TraceRules } from './mitwachsen-trace';

/** Hängen die Felder als Kette von Nachbarn zusammen, ohne ein Feld zweimal und ohne sich selbst zu berühren? */
export function clean(cells: readonly Point[]): boolean {
  const at = new Map(cells.map((p, i) => [key(...p), i]));
  if (at.size !== cells.length) return false;
  return cells.every((p, i) =>
    STEPS.every(([dx, dy]) => {
      const j = at.get(key(p[0] + dx, p[1] + dy));
      return j === undefined || Math.abs(j - i) === 1;
    }),
  );
}

/**
 * Das Gleis aus der Treppe `cells` (Höhen `z`) auf den Bogen legen (`bendRails`): Felder unter dem Bogen wie bei der
 * Trassen-Suche (`ok`), auf der Lichtung mit Einschnitt und Damm, in der Grotte genau auf dem Boden; `fixed` die festen
 * geraden Stücke (Indizes in `cells`). Felder unter dem Bogen bekommen die Höhe des Gleises (ein Damm durch Wasser wird
 * Gras, ein Einschnitt senkt), Felder unter überstehenden Schwellen ebenso (ohne Büschel und flache Zierde); undefined,
 * wenn es nicht passt (die Karte bleibt dann, wie sie ist). `tidy`: Berührt sich die Linie selbst, wird sie dort
 * schmaler, statt nicht zu passen (der letzte Versuch, `RailGround.tidy`)
 */
export function bendOnto(
  map: Map<string, Cell>,
  cells: readonly Point[],
  z: readonly number[],
  fixed: (i: number) => boolean,
  ok: (c: Cell, x: number, y: number) => boolean,
  cut: boolean,
  bend = 0,
  tidy = false,
  core?: (i: number) => boolean,
): RailLay | undefined {
  const ground: RailGround = {
    tidy,
    fixed,
    ...(core && { core }),
    free: (x, y) => {
      const c = map.get(key(x, y));
      return !!c && ok(c, x, y);
    },
    z: (i) => z[i]!,
    h: (x, y) => {
      const c = map.get(key(x, y));
      return !c || c.ground === 'water' ? undefined : c.h;
    },
    cut,
  };
  const lay = bendRails(cells, ground);
  if (!lay || !clean(lay.path) || tightest(lay.curve) < bend) return undefined;
  lay.path.forEach((p, i) => {
    const c = map.get(key(...p))!;
    if (c.ground === 'water') map.set(key(...p), { ...c, h: 1, ground: 'grass', deco: null });
    else if (lay.z[i]! < c.h) map.set(key(...p), { ...c, h: lay.z[i]! });
  });
  for (const { at, z: h } of lay.foot) {
    const c = map.get(key(...at))!;
    const dam = c.ground === 'water' ? { ground: 'grass' as const } : {};
    map.set(key(...at), { ...c, ...dam, h, tufts: undefined, ...(c.deco && !c.solid && { deco: null }) });
  }
  if (cut) settle(map, [...lay.path, ...lay.foot.map((f) => f.at)], 3);
  return lay;
}

/** Liegt `p` im Raster `grid` und ist dort offen? */
const openIn = (grid: Grid, p: Point) =>
  p[0] >= grid.x0 &&
  p[1] >= grid.y0 &&
  p[0] < grid.x0 + grid.w &&
  p[1] < grid.y0 + grid.h &&
  !!grid.open[(p[1] - grid.y0) * grid.w + (p[0] - grid.x0)];

/**
 * Trasse in der Grotte bis an das Gleis am Bahnsteig `platformLane` (in Fahrtrichtung), mit gerader Einfahrt davor
 * (#175 D2): so viele Felder wie möglich bis `LINE.lead + 1` in der Flucht des Gleises, dort läuft der Bogen aus, ohne
 * eng um die Ecke zu müssen; passt das nicht, ohne Einfahrt. Die Trasse führt nicht schon vorher über oder an Einfahrt
 * und Gleis am Bahnsteig entlang, berührt die Linie davor (`before`) nicht und liegt auf dem Bahnsteig eben. `rules` die Regeln des Gleises, `leg` die
 * Suche bis zum Feld `to` in Richtung `toDir`. Felder ohne den Anfang, Höhen, Kosten; null, wenn nichts passt
 */
export function entryWay(
  map: Map<string, Cell>,
  grid: Grid,
  platformLane: readonly Point[],
  before: readonly Point[],
  used: ReadonlySet<string>,
  rules: TraceRules,
  leg: (to: Point, toDir: number) => Leg,
): { cells: Point[]; z: number[]; cost: number } | null {
  const h = map.get(key(...platformLane[0]!))?.h;
  const [a, b] = [platformLane[0]!, platformLane[1]!];
  const d: Point = [a[0] - b[0], a[1] - b[1]];
  let most = 0;
  while (most < LINE.lead + 1) {
    const q: Point = [a[0] + d[0] * (most + 1), a[1] + d[1] * (most + 1)];
    if (!openIn(grid, q) || map.get(key(...q))?.h !== h || used.has(key(...q))) break;
    most++;
  }
  // rund (#197 H2): mit drei Feldern gerade vor dem Bahnsteig (sonst zwei), dort läuft der Bogen der letzten Ecke aus
  // (das Gleis am Bahnsteig und das Feld davor bleiben genau gerade)
  const leads = rules.round ? [3, 2].filter((n) => n <= most) : [...new Set([most, 0])];
  for (const lead of leads) {
    const way = [
      ...Array.from({ length: lead }, (_, j): Point => [a[0] + d[0] * (lead - j), a[1] + d[1] * (lead - j)]),
      ...platformLane,
    ];
    const shut = { ...grid, open: grid.open.slice(), room: grid.room ?? grid.open };
    const close = (p: Point) => {
      if (openIn(grid, p) && (p[0] !== way[0]![0] || p[1] !== way[0]![1]))
        shut.open[(p[1] - grid.y0) * grid.w + (p[0] - grid.x0)] = 0;
    };
    for (const p of way.slice(1)) for (const [dx, dy] of [[0, 0] as const, ...STEPS]) close([p[0] + dx, p[1] + dy]);
    const found = trace(shut, leg(way[0]!, dirOf(way[0]!, way[1]!)), rules);
    const flat = way.every((p) => openIn(grid, p) && map.get(key(...p))?.h === h);
    const cells = found ? [...found.cells.slice(1), ...way.slice(1)] : [];
    if (found && flat && clean([...before, ...cells]))
      return { cells, z: [...found.z.slice(1), ...way.slice(1).map(() => h!)], cost: found.cost };
  }
  return null;
}
