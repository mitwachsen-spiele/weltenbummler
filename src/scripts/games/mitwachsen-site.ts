// Wo die Kristallgrotte liegt – rein und deterministisch, hängt nur vom Gang hinter dem Höhlentor und vom freien Platz
// (`beyond`: hinter dem Felsring, fern der anderen Gänge, außerhalb der Hülle der Eis-Welt) ab, nicht vom Seed.
// Am liebsten gerade hinter dem Gang wie der Gletscherkessel. Liegt dort die Eis-Welt im Weg (ihr Tor steht gleich
// daneben und zeigt in dieselbe Richtung), führt die Verlängerung des Gangs um eine Ecke: erst ein Stück geradeaus,
// dann quer, von der Eis-Welt weg; die Grotte liegt dann mit ihrer Länge in dieser Richtung. Gewählt wird die kürzeste
// Verlängerung, eine Ecke kostet so viel wie `TURN_COST` Felder geradeaus. Die Grotte liegt so herum (wenn nötig
// gespiegelt, quer zum Gang), dass die Spur des Gleises (u −2 der Bucht vor dem Tor, mitwachsen-bay.ts) in der Grotte auf
// der Seite des Bahnhofs ankommt (u +2, `GROTTE.station`): So kreuzt das Gleis nie den Weg durch die Mitte.
// Seit Umbau U4 (#48) im Kern: Das Paket der Höhlenwelt baut die Grotte dort (mitwachsen-grotte.ts), der Kern weiß damit,
// wo die Grotte liegt, ohne ihr Paket, und hält die Wolkenwelt fern, wenn sie neben ihren Gang rückt (mitwachsen-behind.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Kristallgrotte“)

import type { Point } from '../../data/games/mitwachsen';
import type { Beyond, Gang } from './mitwachsen-pack-types';

/**
 * Lage der Grotte: ihr Raster (`at`: Feld für die Lage u quer, v vorwärts von ihrer Mitte aus; `uv` umgekehrt), die
 * Felder der Verlängerung des Gangs vom Ende des Felsrings bis an ihre Klippen (`floor` Boden, `walls` Fels daneben)
 * und ob sie um eine Ecke führt (`turn`, für Tests)
 */
export type Site = {
  at(u: number, v: number): Point;
  uv(x: number, y: number): Point;
  floor: readonly Point[];
  walls: readonly Point[];
  turn: boolean;
};

/** So viele Felder geradeaus kostet eine Ecke: Lieber etwas länger geradeaus als um die Ecke */
export const TURN_COST = 8;
/** Länger wird die Verlängerung nie gesucht; dann liegt die Grotte gerade hinter dem Gang, so weit es eben braucht */
const MAX_COST = 240;
/** Mit zwei Ecken (`zigzag`) rückt die zweite Gerade höchstens so viele Felder neben den Gang */
const MAX_SIDE = 120;
/** So viele nicht freie Wandfelder merkt sich die Suche (`blocked` in `searchOf`) */
const MAX_BLOCKED = 64;

type V = readonly [number, number];
/** Rechteck im Raster des Gangs: u von, u bis, t von, t bis (je einschließlich; leer, wenn t von > t bis) */
type Rect = readonly [number, number, number, number];
const add = (p: V, d: V, k: number): Point => [p[0] + d[0] * k, p[1] + d[1] * k];

/** Raster mit Mitte `c`, quer `a` und vorwärts `f` (Einheitsvektoren der Achsen) */
function frame(c: V, a: V, f: V): Pick<Site, 'at' | 'uv'> {
  return {
    at: (u, v) => [c[0] + a[0] * u + f[0] * v, c[1] + a[1] * u + f[1] * v],
    uv: (x, y) => [(x - c[0]) * a[0] + (y - c[1]) * a[1], (x - c[0]) * f[0] + (y - c[1]) * f[1]],
  };
}

/** Liegt die ganze Ellipse mit den Halbachsen A (quer) und B (vorwärts) um die Mitte des Rasters in `beyond`? (am Rand geprüft) */
function hullFree(at: Site['at'], A: number, B: number, beyond: Beyond): boolean {
  // zuerst die vier Scheitel (sie gehören zum Rand): Meist liegt schon einer im Weg, das spart den ganzen Rand
  if (![at(-A, 0), at(A, 0), at(0, -B), at(0, B)].every(([x, y]) => beyond(x, y))) return false;
  for (let u = -A; u <= A; u++) {
    const h = Math.ceil(B * Math.sqrt(1 - (u / A) ** 2));
    if (!beyond(...at(u, -h)) || !beyond(...at(u, h))) return false;
  }
  for (let v = -B; v <= B; v++) {
    const h = Math.ceil(A * Math.sqrt(1 - (v / B) ** 2));
    if (!beyond(...at(-h, v)) || !beyond(...at(h, v))) return false;
  }
  return true;
}

/** Wände um den Boden: alle Felder bis `wall` weit (auch schräg), die nicht Boden sind */
function wallsOf(floor: readonly Point[], wall: number): Point[] {
  const keys = new Set(floor.map(([x, y]) => `${x},${y}`));
  const out = new Map<string, Point>();
  for (const [x, y] of floor)
    for (let dy = -wall; dy <= wall; dy++)
      for (let dx = -wall; dx <= wall; dx++) {
        const k = `${x + dx},${y + dy}`;
        if (!keys.has(k)) out.set(k, [x + dx, y + dy]);
      }
  return [...out.values()];
}

/**
 * Wo die Grotte mit den Halbachsen `rx` × `ry` samt Klippen (und `gap` Feldern Abstand ringsum) liegt: die Lage mit der
 * kürzesten Verlängerung des Gangs, deren Hülle und Verlängerung (samt Wänden) ganz in `beyond` liegen. Gerade: die
 * Mitte `ry + C` Felder hinter dem Ende des Gangs. Um die Ecke: `k` Felder geradeaus, dann quer zur Seite `side`,
 * `m` Felder bis an die Klippen; Kosten `k + m + TURN_COST`.
 */
export function siteOf(
  gang: Gang,
  beyond: Beyond,
  room: { rx: number; ry: number; gap: number },
  ring: Beyond, // ganz hinter dem Felsring (`beyondRing` in mitwachsen-world.ts)
): Site {
  const site = unmirrored(gang, beyond, room, ring);
  // Spur des Gleises in der Bucht: u −2 dort, wo u nach [−out.y, out.x] wächst (mitwachsen-bay.ts). Gerade wie um die
  // Ecke kommt die Spur u des Gangs (`gang.at`) in der Grotte bei demselben u an; liegt sie bei u −2, wird gespiegelt
  const o = gang.at(0, 0);
  const across = [gang.at(1, 0)[0] - o[0], gang.at(1, 0)[1] - o[1]] as const;
  const out = [gang.at(0, 1)[0] - o[0], gang.at(0, 1)[1] - o[1]] as const;
  if (across[0] * out[1] - across[1] * out[0] > 0) return site; // die Spur liegt bei u +2 des Gangs
  return { ...site, at: (u, v) => site.at(-u, v), uv: (x, y) => [-site.uv(x, y)[0], site.uv(x, y)[1]] };
}

/** Werkzeug der Suche: Raster des Gangs, freier Platz und was sich je Lage nicht neu rechnen muss */
type Search = {
  gang: Gang;
  A: number;
  B: number;
  ry: number;
  across: V;
  out: V;
  beyond: Beyond;
  /** Bis zu dieser Reihe ist der Weg geradeaus frei */
  down: number;
  /** Quer nach der Ecke hinter `k` Feldern zur Seite `side`: bis so viele Felder neben der Mitte frei */
  reach(k: number, side: 1 | -1): number;
  /** Liegt neben dem Boden aus diesen Rechtecken eine Wand, die schon einmal nicht frei war? */
  walled(rects: readonly Rect[]): boolean;
  /** Die Lage mit diesem Boden, wenn Boden und Wände frei sind */
  site(f: Pick<Site, 'at' | 'uv'>, floor: Point[], turn: boolean): Site | null;
};

function searchOf(
  gang: Gang,
  beyond: Beyond,
  { rx, ry, gap }: { rx: number; ry: number; gap: number },
  beyondRing: Beyond,
): Search {
  const { half: h, wall, end } = gang;
  const o = gang.at(0, 0);
  const across: V = [gang.at(1, 0)[0] - o[0], gang.at(1, 0)[1] - o[1]];
  const out: V = [gang.at(0, 1)[0] - o[0], gang.at(0, 1)[1] - o[1]];
  const tOf = (x: number, y: number) => (x - o[0]) * out[0] + (y - o[1]) * out[1];
  /**
   * Felder hinter dem Ende des Gangs, an denen schon eine Wand nicht frei war, im Raster des Gangs [u, t]: Liegt eines
   * davon wieder neben dem Boden einer Lage (höchstens `wall` weit, auch schräg) und nicht auf ihm, ist auch diese Lage
   * nicht frei (`walled`). Das spart, Boden und Wände jeder Lage neu zu sammeln, wenn die Grotte weit draußen liegt
   * (Seed 80 seit dem Krater der Lava-Welt, #125)
   */
  const blocked: Point[] = [];
  const walled = (rects: readonly Rect[]) =>
    blocked.some(
      ([u, t]) =>
        !rects.some(([u0, u1, t0, t1]) => u >= u0 && u <= u1 && t >= t0 && t <= t1) &&
        rects.some(
          ([u0, u1, t0, t1]) => t0 <= t1 && u >= u0 - wall && u <= u1 + wall && t >= t0 - wall && t <= t1 + wall,
        ),
    );
  /**
   * Wände um den Boden der Verlängerung: hinter dem Ende des Gangs alle (sie müssen frei sein); daneben, wo der Felsring
   * schon endet (quer weiter als der Gang samt seinen Wänden, Land hinter dem Ring, auch nah am Ausgang eines anderen
   * Gangs), ebenfalls, sonst bliebe der Weg quer am Ring entlang zum Land hin offen (Seed 221); die müssen nicht frei
   * sein, sie schließen nur den Weg. Die Wände des Gangs im Felsring stehen schon
   */
  const site = (f: Pick<Site, 'at' | 'uv'>, floor: Point[], turn: boolean): Site | null => {
    if (!floor.every(([x, y]) => beyond(x, y))) return null; // erst der Boden, die Wände zu sammeln kostet mehr
    const walls = wallsOf(floor, wall).filter(([x, y]) => {
      const u = (x - o[0]) * across[0] + (y - o[1]) * across[1];
      return tOf(x, y) > end || (Math.abs(u) > h + wall && beyondRing(x, y));
    });
    const bad = walls.find(([x, y]) => tOf(x, y) > end && !beyond(x, y));
    if (!bad) return { ...f, floor, walls, turn };
    if (blocked.length < MAX_BLOCKED)
      blocked.push([(bad[0] - o[0]) * across[0] + (bad[1] - o[1]) * across[1], tOf(...bad)]);
    return null;
  };
  // Wie weit der Weg frei ist, je einmal gerechnet (sonst kostete die Suche den Boden jeder Lage neu)
  const lineFree = (cells: (i: number) => Point) => {
    for (let i = -h; i <= h; i++) if (!beyond(...cells(i))) return false;
    return true;
  };
  let down = end;
  while (down < end + 2 * MAX_COST + 2 * h && lineFree((u) => gang.at(u, down + 1))) down++;
  const reaches = new Map<number, number>();
  const reach = (k: number, side: 1 | -1) => {
    const t1 = end + 1 + h + k;
    let s = reaches.get(side * (k + 1));
    if (s === undefined) {
      s = h;
      while (s < h + 1 + Math.max(MAX_COST, 3 * h + 1 + MAX_SIDE) && lineFree((w) => gang.at(side * (s! + 1), t1 + w)))
        s++;
      reaches.set(side * (k + 1), s);
    }
    return s;
  };
  return { gang, A: rx + gap, B: ry + gap, ry, across, out, beyond, down, reach, walled, site };
}

/** Boden geradeaus von der Reihe `from` bis `to` in den Spalten um `u0` (Feld für Feld an `floor`) */
function strip(gang: Gang, floor: Point[], from: number, to: number, u0 = 0) {
  for (let t = from; t <= to; t++) for (let u = u0 - gang.half; u <= u0 + gang.half; u++) floor.push(gang.at(u, t));
}

/** Gerade: die Mitte `ry + c` Felder hinter dem Ende des Gangs */
function straightAt(S: Search, c: number): Site | null {
  const { gang, ry } = S;
  if (gang.end + c > S.down) return null;
  const f = frame(gang.at(0, gang.end + ry + c), S.across, S.out);
  if (S.walled([[-gang.half, gang.half, gang.end + 1, gang.end + c]])) return null;
  if (!hullFree(f.at, S.A, S.B, S.beyond)) return null;
  const floor: Point[] = [];
  strip(gang, floor, gang.end + 1, gang.end + c);
  return S.site(f, floor, false);
}

/** Um die Ecke: `k` Felder geradeaus, dann quer zur Seite `side`, `m` Felder bis an die Klippen */
function bentAt(S: Search, k: number, m: number, side: 1 | -1): Site | null {
  const { gang, ry, across, out } = S;
  const { half: h, end } = gang;
  const t1 = end + 1 + h + k; // Reihe der Ecke
  if (t1 + h > S.down || h + 1 + m > S.reach(k, side)) return null;
  const turn = gang.at(0, t1);
  const f: V = [across[0] * side, across[1] * side];
  const a: V = [-out[0] * side, -out[1] * side]; // gedreht wie das Raster des Gangs
  const at = frame(add(turn, f, h + 1 + m + ry), a, f);
  const [q0, q1] = side > 0 ? [h + 1, h + 1 + m] : [-(h + 1 + m), -(h + 1)];
  if (
    S.walled([
      [-h, h, end + 1, t1 + h],
      [q0, q1, t1 - h, t1 + h],
    ])
  )
    return null; // vor der Hülle, das ist billiger
  if (!hullFree(at.at, S.A, S.B, S.beyond)) return null;
  const floor: Point[] = [];
  strip(gang, floor, end + 1, t1 + h);
  for (let s = h + 1; s <= h + 1 + m; s++) for (let w = -h; w <= h; w++) floor.push(add(add(turn, f, s), out, w));
  return S.site(at, floor, true);
}

/**
 * Zwei Ecken, in einer Spalte: quer zur Seite `side` bis in die Spalte `m` Felder neben dem Gang, dort die nächste freie
 * Lage der Grotte gerade dahinter (Mitte bei `T`) mit dem kleinsten `k` (Felder geradeaus vor der ersten Ecke), mit dem
 * der ganze Weg frei ist; nur, wenn sie günstiger ist als `best`
 */
function zigzagAt(S: Search, side: 1 | -1, m: number, best: number): { cost: number; site: Site } | undefined {
  const { gang, ry } = S;
  const { half: h, end } = gang;
  const uc = side * (2 * h + 1 + m);
  for (let T = end + 1 + 2 * h + ry; T <= end + MAX_COST * 2 + ry; T += 2) {
    const cost = m + T - ry - end + 2 * TURN_COST;
    if (cost >= best) return undefined; // weiter weg als die beste bisher
    const f = frame(gang.at(uc, T), S.across, S.out);
    if (!hullFree(f.at, S.A, S.B, S.beyond)) continue;
    for (let k = 0; end + 1 + 2 * h + k <= Math.min(T - ry, S.down); k++) {
      const t1 = end + 1 + h + k;
      if (S.reach(k, side) < 3 * h + 1 + m) continue;
      const [q0, q1] = side > 0 ? [h + 1, 3 * h + 1 + m] : [-(3 * h + 1 + m), -(h + 1)];
      const rects: Rect[] = [
        [-h, h, end + 1, t1 + h],
        [q0, q1, t1 - h, t1 + h],
        [uc - h, uc + h, t1 + h + 1, T - ry],
      ];
      if (S.walled(rects)) continue;
      const floor: Point[] = [];
      strip(gang, floor, end + 1, t1 + h);
      for (let t = t1 - h; t <= t1 + h; t++)
        for (let u = side * (h + 1); u !== uc + side * (h + 1); u += side) floor.push(gang.at(u, t));
      strip(gang, floor, t1 + h + 1, T - ry, uc);
      const site = S.site(f, floor, true);
      if (site) return { cost, site };
    }
    return undefined; // die nächste freie Lage dieser Spalte hat keinen freien Weg
  }
  return undefined;
}

/**
 * Zwei Ecken, nur wenn es mit einer nirgends geht (zwei Welten liegen links und rechts im Weg, Seed 221 mit der
 * Wolkenwelt): geradeaus, quer, wieder geradeaus; die Grotte liegt dann gerade dahinter. Die günstigste über alle Spalten
 */
function zigzag(S: Search): Site | null {
  let best: { cost: number; site: Site } | undefined;
  for (const side of [1, -1] as const)
    for (let m = 0; m <= MAX_SIDE; m++) best = zigzagAt(S, side, m, best?.cost ?? Infinity) ?? best;
  return best?.site ?? null;
}

function unmirrored(gang: Gang, beyond: Beyond, room: { rx: number; ry: number; gap: number }, ring: Beyond): Site {
  const S = searchOf(gang, beyond, room, ring);
  for (let cost = 0; cost <= MAX_COST; cost++) {
    const s = straightAt(S, cost);
    if (s) return s;
    for (let k = cost - TURN_COST; k >= 0; k--)
      for (const side of [1, -1] as const) {
        const b = bentAt(S, k, cost - TURN_COST - k, side);
        if (b) return b;
      }
  }
  const z = zigzag(S);
  if (z) return z;
  // Nirgends Platz (kommt nicht vor, Test): gerade hinter dem Gang, so weit es braucht
  let c = MAX_COST;
  while (!straightAt(S, c) && c < 600) c++;
  return (
    straightAt(S, c) ?? {
      ...frame(gang.at(0, gang.end + room.ry + c), S.across, S.out),
      floor: [],
      walls: [],
      turn: false,
    }
  );
}

/**
 * Was die Grotte an der Lage `site` belegt (für eine Welt, die ihr ausweicht, Umbau U4 #48): ihre Hülle (Ellipse samt
 * Abstand, `room`) und die Verlängerung ihres Gangs samt Wänden und einem Feld ringsum
 */
export function footprintOf(site: Site, { rx, ry, gap }: { rx: number; ry: number; gap: number }): Beyond {
  const near = new Set<string>();
  for (const [x, y] of [...site.floor, ...site.walls])
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near.add(`${x + dx},${y + dy}`);
  const [A, B] = [rx + gap, ry + gap];
  return (x, y) => {
    const [u, v] = site.uv(x, y);
    return (u / A) ** 2 + (v / B) ** 2 < 1 || near.has(`${x},${y}`);
  };
}
