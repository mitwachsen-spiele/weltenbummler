// Neben der Runde der Schneeraupe ebnet sich der Schnee (#197 H1) – rein und deterministisch, nach dem Bau der Runde
// (mitwachsen-loop.ts): Hügel auf und neben ihr sinken sanft, so holt ihr Bogen über die Felder daneben aus.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Schneeraupe“)

import type { Point } from '../../../../data/games/mitwachsen';
import { fromKey } from '../../../../lib/games/chunks';
import type { Cell } from '../../mitwachsen-cell';
import { key } from './mitwachsen-flood';

const SIDES = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

/** So weit (Felder, Schachbrett) neben der Runde ebnet sich der Schnee sanft (#197 H1, `levelBeside`) */
export const LEVEL_BAND = 3;
/** So hoch liegt der Schnee auf und neben der Runde höchstens (`levelBeside`): Seen und Talboden liegen auf 1 */
export const LEVEL_TOP = 2;
/** Boden, auf dem man steht oder den Stufen trennen (wie beim Ebnen des Kessels): weder fest noch Wasser */
const land = (c: Cell | undefined): c is Cell => !!c && !c.solid && c.ground !== 'water';

type Cells = ReadonlyMap<string, Cell>;
type Heights = (x: number, y: number) => number;

/**
 * Auf und neben der Runde `path` ebnet sich der Schnee bis `LEVEL_BAND` Felder weit sanft auf höchstens `LEVEL_TOP`
 * (#197 H1), wo `may` (Feld "x,y") es erlaubt: Bis dahin stieg die Runde oft auf einen Hügel drei Stufen hoch, gleich
 * neben einem See oder Talboden auf 1; dort durfte ihr Bogen nicht über die Ecke ausholen (höchstens eine Stufe neben
 * der Runde) und wurde eng. Was dadurch zu hoch neben gesenktem Schnee läge, sinkt mit (wie beim Ebnen des Kessels, nie
 * mehr als eine Stufe zwischen Nachbarn), aber nie tiefer als eine Stufe je Feld Abstand unter Feldern, die bleiben
 * (Seen, Eisblöcke, Rodelberg, Strecke des Schlittens, Wiese, Plattform, Rand, der Schnee rings um Kristalle,
 * Schneehaufen, Fischkisten und Eiszapfen); Tannen sinken mit ihrem Boden. Entstünde trotzdem irgendwo eine Stufe über eins, die es vorher nicht gab, bleibt alles, wie
 * es war
 */
export function levelBeside(path: readonly Point[], map: Map<string, Cell>, may: (k: string) => boolean) {
  const on = new Set(path.map((p) => key(...p)));
  const movable = (k: string) => {
    const c = map.get(k);
    return (
      !besideThing(map, k) &&
      land(c) &&
      may(k) &&
      c.region === 'eis' &&
      c.ground === 'snow' &&
      !c.slide &&
      !c.portal &&
      !c.garden &&
      !c.stop &&
      (!c.ride || on.has(k))
    );
  };
  const to = sinkPlan(path, map, movable);
  if (!to.size || newSteps(map, to)) return;
  for (const [k, h] of to) map.set(k, { ...map.get(k)!, h });
  sinkThings(map, to.keys());
}

/**
 * Liegt neben dem Feld "x,y" (auch schräg) etwas Festes, das keine Tanne ist (Kristall, Schneehaufen, Fischkiste,
 * Eiszapfen)? Ringsum bleibt der Schnee, wie er war: Um sie herum ist alles gleich hoch, man läuft immer um sie herum
 */
function besideThing(map: Cells, k: string): boolean {
  const [x, y] = fromKey(k);
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const n = map.get(key(x + dx, y + dy));
      if (n?.solid && n.tree !== 'snowpine' && n.region === 'eis') return true;
    }
  return false;
}

/** Wie tief jedes Feld sinkt (Feld "x,y" → Höhe; nur, was sinkt), nach `levelBeside` */
function sinkPlan(path: readonly Point[], map: Cells, movable: (k: string) => boolean): Map<string, number> {
  const at = (x: number, y: number) => map.get(key(x, y));
  // nie tiefer als eine Stufe je Feld Abstand unter Boden, der bleibt (höchstens fünf Stufen hoch: vier Felder weit)
  const floors = new Map<string, number>();
  const floorOf = (x: number, y: number) => {
    const k = key(x, y);
    let f = floors.get(k);
    if (f !== undefined) return f;
    f = 0;
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = Math.abs(dy) - 4; dx <= 4 - Math.abs(dy); dx++) {
        const c = at(x + dx, y + dy);
        if (land(c) && !movable(key(x + dx, y + dy))) f = Math.max(f, c.h - Math.abs(dx) - Math.abs(dy));
      }
    floors.set(k, f);
    return f;
  };
  const to = new Map<string, number>();
  const heightOf = (x: number, y: number) => to.get(key(x, y)) ?? at(x, y)!.h;
  const todo: Point[] = [];
  const band = new Set<string>();
  for (const [x, y] of path)
    for (let dy = -LEVEL_BAND; dy <= LEVEL_BAND; dy++)
      for (let dx = -LEVEL_BAND; dx <= LEVEL_BAND; dx++) band.add(key(x + dx, y + dy));
  for (const k of band) {
    const c = map.get(k);
    if (!c || c.h <= LEVEL_TOP || !movable(k)) continue;
    const [x, y] = fromKey(k);
    const h = Math.max(LEVEL_TOP, floorOf(x, y));
    if (h >= c.h) continue;
    to.set(k, h);
    todo.push([x, y]);
  }
  // was danach mehr als eine Stufe über einem gesenkten Nachbarn läge, sinkt mit
  while (todo.length) {
    const [x, y] = todo.pop()!;
    const h = heightOf(x, y);
    for (const [dx, dy] of SIDES) {
      const [nx, ny] = [x + dx, y + dy];
      if (!movable(key(nx, ny)) || heightOf(nx, ny) <= h + 1) continue;
      to.set(key(nx, ny), Math.max(h + 1, floorOf(nx, ny)));
      todo.push([nx, ny]);
    }
  }
  return to;
}

/** Entstünde mit den Höhen `to` irgendwo eine Stufe über eins zwischen zwei Nachbarn, die es vorher nicht gab? */
function newSteps(map: Cells, to: ReadonlyMap<string, number>): boolean {
  const at = (x: number, y: number) => map.get(key(x, y));
  const now: Heights = (x, y) => to.get(key(x, y)) ?? at(x, y)!.h;
  const was: Heights = (x, y) => at(x, y)!.h;
  const steep = (x: number, y: number, h: Heights) =>
    land(at(x, y)) && SIDES.some(([dx, dy]) => land(at(x + dx, y + dy)) && Math.abs(h(x + dx, y + dy) - h(x, y)) > 1);
  for (const k of to.keys()) {
    const [x, y] = fromKey(k);
    // nur Stufen, die es vorher nicht gab (am Rand einer Senke gab es schon welche)
    if (steep(x, y, now) && !steep(x, y, was)) return true;
    const beside = SIDES.map(([dx, dy]): Point => [x + dx, y + dy]).filter((p) => !to.has(key(...p)));
    if (beside.some((p) => steep(...p, now) && !steep(...p, was))) return true;
  }
  return false;
}

/** Tannen neben gesenktem Boden `sunk` sinken mit: nie höher als ihr höchster Nachbar */
function sinkThings(map: Map<string, Cell>, sunk: Iterable<string>) {
  const at = (x: number, y: number) => map.get(key(x, y));
  for (const k of sunk) {
    const [x, y] = fromKey(k);
    for (const [dx, dy] of SIDES) {
      const n = at(x + dx, y + dy);
      if (n?.tree !== 'snowpine' || n.region !== 'eis') continue;
      const ground = SIDES.map(([ex, ey]) => at(x + dx + ex, y + dy + ey))
        .filter(land)
        .map((c) => c.h);
      const top = Math.max(...ground);
      if (ground.length && n.h > top) map.set(key(x + dx, y + dy), { ...n, h: top });
    }
  }
}
