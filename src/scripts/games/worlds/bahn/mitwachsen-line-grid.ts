// Raster für die Trassen-Suche der Höhlenbahn (mitwachsen-trace.ts) – rein und deterministisch: welche Felder das Gleis
// nehmen darf, was jedes kostet (Damm durch einen Teich, Abstand zu Feldern, auf denen kein Gleis liegen darf) und ob
// zwei Felder überhaupt zusammenhängen; dazu die Reihe des Gleises an Bahnhof Fledermaus. Ausgelagert aus
// mitwachsen-line.ts (#197 H2). Teil des Pakets der Bahn.
// Spezifikation: docs/specs/mitwachsen.md („Tok und die Bahn“, Gleis als Boden)

import type { Point } from '../../../../data/games/mitwachsen';
import { LINE } from '../../../../data/games/worlds/bahn/mitwachsen-bahn';
import type { Cell } from '../../mitwachsen-cell';
import { key } from './mitwachsen-ground';
import { STEPS, gridOf, type Grid } from './mitwachsen-trace';

/**
 * Raster um die Felder `ends` (mit Rand), offen, wo `ok` gilt; Wasser (nur wo `ok` es zulässt) gilt als Damm auf Höhe 1,
 * der `LINE.dam` mehr kostet
 */
export function gridAround(
  map: Map<string, Cell>,
  ends: readonly Point[],
  ok: (c: Cell, x: number, y: number) => boolean,
): Grid {
  const xs = ends.map((p) => p[0]),
    ys = ends.map((p) => p[1]);
  const m = LINE.margin;
  const [x0, y0, x1, y1] = [Math.min(...xs) - m, Math.min(...ys) - m, Math.max(...xs) + m, Math.max(...ys) + m];
  // je Feld einmal (mit dem Rand für den Abstand): darf das Gleis dort liegen?
  const far = Math.max(...LINE.room.map(([d]) => d));
  const w = x1 - x0 + 1 + 2 * far;
  const free = new Uint8Array(w * (y1 - y0 + 1 + 2 * far));
  for (let y = y0 - far; y <= y1 + far; y++)
    for (let x = x0 - far; x <= x1 + far; x++) {
      const c = map.get(key(x, y));
      if (c && ok(c, x, y)) free[(y - y0 + far) * w + (x - x0 + far)] = 1;
    }
  const freeAt = (x: number, y: number) => free[(y - y0 + far) * w + (x - x0 + far)] === 1;
  // Abstand halten (#175 D2): je näher ein Feld, auf dem kein Gleis liegen darf (Schachbrett 1, 2), desto teurer; so
  // bleibt innen an jeder Ecke Platz für den Bogen und die Schwellen
  const room = (x: number, y: number) => {
    for (const [d, extra] of LINE.room) {
      for (let dy = -d; dy <= d; dy++)
        for (let dx = -d; dx <= d; dx++)
          if (Math.max(Math.abs(dx), Math.abs(dy)) === d && !freeAt(x + dx, y + dy)) return extra;
    }
    return 0;
  };
  return gridOf(x0, y0, x1, y1, (x, y) => {
    const c = map.get(key(x, y));
    if (!c || !freeAt(x, y)) return null;
    return c.ground === 'water' ? [1, LINE.dam + room(x, y)] : [c.h, room(x, y)];
  });
}

/** Hängen `from` und `to` über offene Felder des Rasters zusammen (vier Richtungen, ohne Regeln eines Gleises)? */
export function joined(grid: Grid, from: Point, to: Point): boolean {
  const idx = ([x, y]: Point) => (y - grid.y0) * grid.w + (x - grid.x0);
  const inside = ([x, y]: Point) => x >= grid.x0 && y >= grid.y0 && x < grid.x0 + grid.w && y < grid.y0 + grid.h;
  if (!inside(from) || !inside(to) || !grid.open[idx(from)]) return false;
  const seen = new Uint8Array(grid.w * grid.h);
  const queue: Point[] = [from];
  seen[idx(from)] = 1;
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    if (x === to[0] && y === to[1]) return true;
    for (const [dx, dy] of STEPS) {
      const q: Point = [x + dx, y + dy];
      if (!inside(q) || seen[idx(q)] || !grid.open[idx(q)]) continue;
      seen[idx(q)] = 1;
      queue.push(q);
    }
  }
  return false;
}

/** Gleis an Bahnhof Fledermaus: die Reihe längs neben dem Bahnsteig `platform` auf der Seite fern vom Höhlenbett */
export function batLane(platform: readonly Point[], bed: Point): Point[] {
  const xs = platform.map((p) => p[0]),
    ys = platform.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const alongY = y1 - y0 > x1 - x0;
  const lanes: Point[][] = alongY
    ? [x0 - 1, x1 + 1].map((x) => Array.from({ length: y1 - y0 + 1 }, (_, i): Point => [x, y0 + i]))
    : [y0 - 1, y1 + 1].map((y) => Array.from({ length: x1 - x0 + 1 }, (_, i): Point => [x0 + i, y]));
  const far = (l: Point[]) => Math.hypot(l[0]![0] - bed[0], l[0]![1] - bed[1]);
  return lanes.sort((a, b) => far(b) - far(a))[0]!;
}
