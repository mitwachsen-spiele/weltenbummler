// Ausschnitt der Karte oben rechts und der Heimweg darauf – rein, ohne DOM, damit testbar. Sonst zeigt die Karte
// `MAP_RADIUS` Felder um die Figur. In einer Welt, die ganz auf die Karte passt (die Lava-Welt seit dem Krater, #125
// Aufgabe 2, Wege D: „eine Karte, die die ganze Welt zeigt“), zeigt sie die ganze Welt fest, samt ihrem Rand, und die
// Figur wandert darauf. Dort zeigt sie auch den Weg zum Bett zu Fuß: kleine Punkte entlang des kürzesten Wegs (um den
// See herum statt in Luftlinie quer über die Lava), so wie der Pfeil sonst in Luftlinie zeigt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Krater, Rand und Wege“)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import { DIRS } from '../../lib/games/front';
import type { Cell } from './mitwachsen-cell';

/** Welten, die die Karte ganz zeigt (fester Ausschnitt um die ganze Welt) */
export const WHOLE: ReadonlySet<RegionId> = new Set<RegionId>(['lava']);
/** So viele Felder Rand zeigt die Karte um die erreichbaren Felder einer ganzen Welt (Lava und Dampfbank) */
export const FRAME_PAD = 5;

/** Ausschnitt der Karte: Mitte (Felder) und wie viele Felder von der Mitte bis zum Rand */
export type MapFrame = { cx: number; cy: number; r: number };

/** Was der Ausschnitt von der Welt braucht */
type Framed = {
  realm(x: number, y: number): RegionId;
  spotsOf(realm: RegionId): readonly Point[];
};

const frames = new WeakMap<object, Map<RegionId, MapFrame | null>>();

/**
 * Fester Ausschnitt um die ganze Welt, in der die Figur bei (x, y) steht, wenn die Karte sie ganz zeigt (`WHOLE`): um
 * alle Felder, auf denen ihre Tiere wohnen dürfen, samt `FRAME_PAD` Feldern Rand; je Welt einmal gerechnet. Sonst null
 * (die Karte folgt der Figur), auch wenn die Figur außerhalb des Ausschnitts steht: auf dem Lava-Damm oder in der
 * zweiten Hälfte des Gangs, die schon zur Welt gehören (neben dem Gang ist der Damm bis 150 Felder lang); so liegen
 * Figur und Heimweg immer auf der Karte
 */
export function mapFrame(world: Framed, x: number, y: number): MapFrame | null {
  const realm = world.realm(x, y);
  if (!WHOLE.has(realm)) return null;
  const frame = frameOf(world, realm);
  return frame && Math.max(Math.abs(x - frame.cx), Math.abs(y - frame.cy)) <= frame.r - 1 ? frame : null;
}

/** Ausschnitt um alle Wohnplätze der Gegend `realm` samt Rand, je Welt einmal gerechnet; null ohne Wohnplätze */
function frameOf(world: Framed, realm: RegionId): MapFrame | null {
  let known = frames.get(world);
  if (!known) frames.set(world, (known = new Map<RegionId, MapFrame | null>()));
  if (known.has(realm)) return known.get(realm) ?? null;
  const spots = world.spotsOf(realm);
  let frame: MapFrame | null = null;
  if (spots.length) {
    const xs = spots.map(([sx]) => sx);
    const ys = spots.map(([, sy]) => sy);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    frame = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, r: Math.ceil(Math.max(x1 - x0, y1 - y0) / 2) + FRAME_PAD };
  }
  known.set(realm, frame);
  return frame;
}

/** Kann man auf dem Feld stehen (fest, Tor, Wasser und Lava nicht)? */
const stand = (c: Cell) => !c.solid && !c.gate && c.ground !== 'water' && c.ground !== 'lava';
const key = (x: number, y: number) => `${x},${y}`;

/**
 * Kürzester Weg zu Fuß von `from` bis neben das Bett `bed` in derselben Gegend (eine Stufe hinauf, hinab immer), als
 * Felder ab dem ersten Schritt; leer, wenn es keinen gibt oder die Figur schon daneben steht. Höchstens `limit` Felder
 * werden besucht (eine ganze Welt passt hinein)
 */
export function homeWay(
  world: Framed & { cell(x: number, y: number): Cell },
  from: Point,
  bed: Point,
  limit = 20000,
): Point[] {
  const realm = world.realm(...from);
  const next = new Map<string, Point | null>([[key(...from), null]]);
  const queue: Point[] = [from];
  let goal: Point | undefined;
  for (let i = 0; i < queue.length && next.size < limit; i++) {
    const p = queue[i]!;
    if (Math.abs(p[0] - bed[0]) + Math.abs(p[1] - bed[1]) <= 1) {
      goal = p;
      break;
    }
    const h = world.cell(...p).h;
    for (const [dx, dy] of Object.values(DIRS)) {
      const q: Point = [p[0] + dx, p[1] + dy];
      if (next.has(key(...q)) || world.realm(...q) !== realm) continue;
      const c = world.cell(...q);
      if (!stand(c) || c.h - h > 1) continue;
      next.set(key(...q), p);
      queue.push(q);
    }
  }
  const way: Point[] = [];
  for (let p = goal; p && next.get(key(...p)); p = next.get(key(...p)) ?? undefined) way.unshift(p);
  return way;
}
