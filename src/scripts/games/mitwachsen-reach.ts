// Felder, die man vom Bett einer Welt aus zu Fuß erreicht – rein, für Welt-Pakete beim Bau ihrer Welt: Wer seine Welt
// baut, macht daraus, was man nie betritt, zu Rand (keine Ecke, die man sieht, aber nie betritt) und verteilt seine
// Tiere nur auf Erreichbares. Dieselbe Regel wie beim Gehen: eine Stufe hinauf, hinab immer; festes Feld, Tor und Wasser
// nie. Die Wasserwelt (#235 W1) nutzt sie von hier; Wald und Wüste haben noch je eine gleiche Kopie in ihrem Paket.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Welt-Pakete“)

import type { Point } from '../../data/games/mitwachsen';
import type { Cell } from './mitwachsen-cell';

const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const key = (x: number, y: number) => `${x},${y}`;

/** Kann man auf dem Feld stehen? Nicht fest, kein Tor, kein Wasser */
export const standable = (c: Cell | undefined): c is Cell => !!c && !c.solid && !c.gate && c.ground !== 'water';

/** Felder, die von den Plätzen zum Aufwachen `wake` aus zu Fuß erreichbar sind (eine Stufe hinauf, herunter immer), als "x,y" */
export function reachOf(wake: readonly Point[], map: ReadonlyMap<string, Cell>): Set<string> {
  const seen = new Set<string>();
  const queue = wake.filter(([x, y]) => standable(map.get(key(x, y))));
  for (const [x, y] of queue) seen.add(key(x, y));
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    const c = map.get(key(x, y))!; // nur Felder, auf denen man steht, kommen in die Liste
    for (const [dx, dy] of NEIGHBOURS) {
      const k = key(x + dx, y + dy);
      const n = map.get(k);
      if (seen.has(k) || !standable(n) || n.h - c.h > 1) continue;
      seen.add(k);
      queue.push([x + dx, y + dy]);
    }
  }
  return seen;
}
