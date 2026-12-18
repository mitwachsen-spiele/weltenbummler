// Die runde Runde der Schneeraupe (#197 H1) – rein und deterministisch: Wie die Runde (mitwachsen-loop.ts) um das Tal
// liegt, damit ihr Bogen weit bleibt (Mindesthalbmesser `ROUND`, nie unter `ROUND_NARROW`). Zuerst eine Linie um die
// Mitte einer Ellipse, je Winkel so weit draußen, wie Platz ist, dann geglättet (`roundLoop`); findet sie keinen Platz,
// die alte Runde von Punkt zu Punkt (in mitwachsen-loop.ts), wie ein Gummiband geglättet (`smoothLoop`). Daraus je die
// Felder, je Schritt eins in x oder y, die sich nirgends berühren (`simple`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Schneeraupe“)

import type { Point } from '../../../../data/games/mitwachsen';
import { CAT_LOOP, KESSEL } from '../../../../data/games/worlds/eis/mitwachsen-kessel';
import type { Spot } from '../../../../lib/games/curve';
import { key } from './mitwachsen-flood';

const SIDES = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

/** Schließt sich `path` zu einer Runde, die sich nirgends berührt? Jedes Feld grenzt an genau seinen Vorgänger und Nachfolger */
export function simple(path: readonly Point[]): boolean {
  const on = new Set(path.map((p) => key(...p)));
  if (on.size !== path.length || path.length < 8) return false;
  return path.every(([x, y], i) => {
    const next = path[(i + 1) % path.length]!;
    const touch = SIDES.filter(([dx, dy]) => on.has(key(x + dx, y + dy))).length;
    return touch === 2 && Math.abs(next[0] - x) + Math.abs(next[1] - y) === 1;
  });
}

/** Lage und Größe der Ellipse, um die `roundLoop` die Runde legt (wie `CAT_LOOP`) */
export type LoopShape = { out: number; across: number; along: number };
/**
 * Diese Ellipsen probiert `roundLoop` der Reihe nach, je erst mit zwei Feldern Abstand zu dem, was nie weicht, dann mit
 * einem: zuerst `CAT_LOOP`, dann länger, breiter oder näher am Bett, das nahe Ende (der Halt) nie weiter vom Bett (in
 * wenigen Tälern liegt quer über allen Weiten der ersten Ellipse etwas, um das sie nicht herum kommt, etwa der Auslauf
 * des Rodelbergs neben einem See)
 */
export const SHAPES: readonly LoopShape[] = [
  CAT_LOOP,
  { ...CAT_LOOP, out: CAT_LOOP.out + 8, along: CAT_LOOP.along + 8 },
  { ...CAT_LOOP, across: CAT_LOOP.across + 8 },
  { ...CAT_LOOP, out: CAT_LOOP.out - 6, across: CAT_LOOP.across + 6 },
  { ...CAT_LOOP, along: CAT_LOOP.along + 10 },
  { ...CAT_LOOP, along: CAT_LOOP.along + 10, across: CAT_LOOP.across + 8 },
];
/** Darf die Runde über (x, y)? */
export type Ok = (x: number, y: number) => boolean;
/** Ist (x, y) erlaubt samt allen Feldern bis `r` ringsum? */
export type Roomy = (x: number, y: number, r?: number) => boolean;

/**
 * So viele Stellen hat die runde Linie (`roundLoop`), gleich verteilt über den Winkel: bei etwa 210 Feldern Umfang
 * etwa je Feld eine
 */
export const ROUND_LOOP_SAMPLES = 180;
/** Vielfache der Ellipse, die eine Stelle der runden Linie probiert (aufsteigend, je `SCALE_STEP`, von 0,25 bis 1,9) */
const SCALE_STEP = 0.03;
const SCALES = Array.from({ length: 56 }, (_, i) => 0.25 + i * SCALE_STEP);
/** So viele Stufen von `SCALE_STEP` darf sich die Linie von einer Stelle zur nächsten höchstens rücken */
const REACH = 4;
/**
 * Diese Vielfachen der Ellipse probiert `steadiest` für die erste Stelle (am nahen Ende, dort liegt der Halt) zuerst:
 * höchstens 0,35 näher an der Mitte, bis 0,6 näher am Bett; sonst auch die übrigen (ob der Halt nah genug am Bett
 * liegt, prüft `HALT_FAR`)
 */
const START = { from: 0.65, to: 1.6 };
const inStart = (s: number) => s >= START.from - 1e-9 && s <= START.to + 1e-9;
/**
 * So weit (Felder) liegt der Halt höchstens vom Schneebett: Der Weg vom Bett zur Raupe bleibt kurz, und `loopOf` findet
 * den Halt. Bis #197 H1 hielt `CAT_LOOP.reach` ihn bis 34 weg; seither 36, weil in Seed 108 der Auslauf des Rodelbergs
 * vor dem nahen Ende liegt und die runde Runde dort 34,2 Felder vom Bett hält (sonst nur die alte mit Halbmesser 0,34)
 */
export const HALT_FAR = 36;
/** So viel (Felder) weiter darf der Halt liegen, damit er auf einem geraden Stück liegt (`closeLine`) */
const HALT_BEND = 4;
/** Reihe des Schneebetts (längs, von der Mitte des Tals, wie in mitwachsen-kessel.ts) */
const BED_V = -KESSEL.shape.ry + KESSEL.bed;
/** So weit (Felder, Schachbrett) hält die runde Linie Abstand von dem, was nie weicht (`kept`) */
export const KEEP_WIDE = 2;
/** So oft wird die Linie geglättet (je Stelle nur, wo sie danach weiter frei liegt) */
const PASSES = 60;
/** So viele Stellen davor und danach mittelt jede beim Glätten */
const SMOOTH = 6;

/**
 * Die Felder auf der Strecke von `a` nach `b` (je Viertel Feld eine Probe, ohne das Feld von `a`), je Schritt eins in x
 * oder y; ein Schritt schräg über das Eckfeld, das erlaubt ist und näher an der Strecke liegt. `from`: das Feld davor.
 * Undefined, wo ein Feld nicht erlaubt ist (`ok`) oder ein Schritt mehr als eine Stufe hätte
 */
export function cellsOn(
  from: Point,
  a: Spot,
  b: Spot,
  ok: Ok,
  height: (x: number, y: number) => number,
): Point[] | undefined {
  // die runde Runde fragt das viele tausend Mal je Tal: ohne Listen je Schritt, die Höhe des letzten Felds gemerkt
  const out: Point[] = [];
  let last = from;
  let lastH = height(...from);
  const go = (x: number, y: number) => {
    if (!ok(x, y)) return false;
    const h = height(x, y);
    if (Math.abs(h - lastH) > 1) return false;
    last = [x, y];
    lastH = h;
    out.push(last);
    return true;
  };
  const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4));
  for (let k = 1; k <= steps; k++) {
    const [px, py] = [a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps];
    const [x, y] = [Math.round(px), Math.round(py)];
    const [dx, dy] = [x - last[0], y - last[1]];
    if (!dx && !dy) continue;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) return undefined;
    if (dx && dy) {
      // über das Eckfeld näher an der Strecke, bei gleichem Abstand zuerst das in x
      const [ax, ay, bx, by] = [last[0] + dx, last[1], last[0], last[1] + dy];
      const near = Math.hypot(bx - px, by - py) < Math.hypot(ax - px, ay - py);
      if (!(near ? go(bx, by) || go(ax, ay) : go(ax, ay) || go(bx, by))) return undefined;
    }
    if (!go(x, y)) return undefined;
  }
  return out;
}

/**
 * Die Runde rund (#197 H1): eine Linie um die Mitte der Ellipse (`CAT_LOOP`), je Winkel (`ROUND_LOOP_SAMPLES` Stellen)
 * ein Vielfaches der Ellipse (`SCALES`), wo das Feld samt seinen acht Nachbarn erlaubt ist und die Strecke zur nächsten
 * Stelle frei (`cellsOn`). Zuerst die Wahl mit den kleinsten Sprüngen, am nächsten an der Ellipse (`steadiest`), dann
 * `PASSES` Mal geglättet, je Stelle nur, wo sie danach frei bleibt: So weicht sie Seen, Eisberg und Rodelberg in weiten
 * Bögen aus statt rechtwinklig (bis dahin legte `stairLoop` sie von Punkt zu Punkt auf den günstigsten Weg, mit Haken
 * und Kehren, Halbmesser bis 0,31). Daraus die Felder (je Schritt eins in x oder y), vom Feld am nächsten am ersten
 * Punkt (am Bett) an. Undefined, wo sie keinen Platz findet oder sich berührte (dann `stairLoop`)
 */
export function roundLoop(
  at: (u: number, v: number) => Point,
  ok: Ok,
  height: (x: number, y: number) => number,
  shape: LoopShape = CAT_LOOP,
): Point[] | undefined {
  const roomy = (x: number, y: number, r: number) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!ok(x + dx, y + dy)) return false;
    return true;
  };
  const { out, across, along } = shape;
  // die Lage im Tal ist eine Drehung um Vielfache von 90° samt Versatz: aus drei Feldern für jede Lage, auch zwischen Feldern
  const o = at(0, 0);
  const [eu, ev] = [at(1, 0), at(0, 1)].map(([x, y]) => [x - o[0], y - o[1]] as const) as [Spot, Spot];
  const n = ROUND_LOOP_SAMPLES;
  const spot = (i: number, s: number): Spot => {
    const a = -Math.PI / 2 + ((i % n) / n) * 2 * Math.PI;
    const [u, v] = [across * s * Math.cos(a), out + along * s * Math.sin(a)];
    return [o[0] + u * eu[0] + v * ev[0], o[1] + u * eu[1] + v * ev[1]];
  };
  const cell = (q: Spot): Point => [Math.round(q[0]), Math.round(q[1])];
  const fits = (i: number, s: number) => ok(...cell(spot(i, s)));
  const clear = (i: number, s: number, t: number) => {
    const [a, b] = [spot(i, s), spot(i + 1, t)];
    return !!cellsOn(cell(a), a, b, ok, height);
  };
  let picked: number[] | undefined;
  {
    const room = Array.from({ length: n }, (_, i) => SCALES.map((s) => fits(i, s)));
    // die Stellen je Wahl einmal gerechnet: `steadiest` fragt jede viele Male (#197 H1, Zeit beim Laden der Welt)
    const spots = Array.from({ length: n + 1 }, (_, i) => SCALES.map((s) => spot(i, s)));
    picked = steadiest(
      room,
      (i, j, k) => {
        const [a, b] = [spots[i]![j]!, spots[i + 1]![k]!];
        return !!cellsOn(cell(a), a, b, ok, height);
      },
      (j) => roomy(...cell(spot(0, SCALES[j]!)), CAT_LOOP.room),
    );
  }
  if (!picked) return undefined;
  const scale = picked.map((j) => SCALES[j]!);
  for (let pass = 0; pass < PASSES; pass++)
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let d = -SMOOTH; d <= SMOOTH; d++) sum += scale[(i + d + n) % n]!;
      const v = sum / (2 * SMOOTH + 1);
      const [before, after] = [scale[(i - 1 + n) % n]!, scale[(i + 1) % n]!];
      const halt = i > 0 || inStart(v) || !inStart(scale[0]!); // der Halt bleibt nah am Bett
      if (halt && fits(i, v) && clear((i - 1 + n) % n, before, v) && clear(i, v, after)) scale[i] = v;
    }
  const line = scale.map((v, i) => spot(i, v));
  // der Halt höchstens `HALT_FAR` vom Bett (die Lage im Tal ist eine Drehung: quer und längs aus dem Skalarprodukt)
  const nearBed = ([x, y]: Point) => {
    const [hx, hy] = [x - o[0], y - o[1]];
    const [hu, hv] = [hx * eu[0] + hy * eu[1], hx * ev[0] + hy * ev[1]];
    return Math.hypot(hu, hv - BED_V) <= HALT_FAR;
  };
  return closeLine(line, ok, height, spot(0, 1), nearBed);
}

/**
 * Die Felder unter der geschlossenen Linie `line` (je Schritt eins in x oder y, `cellsOn`), vom Feld am nächsten an
 * ihrem ersten Punkt an (dem Bett am nächsten); Zipfel (ein Feld zweimal) und Buckel (ein Schlenker über zwei Felder, wo
 * die Linie genau zwischen zwei Feldern lag) fallen weg; der Halt nur auf einem Feld, wo `halt` es erlaubt. Undefined,
 * wo ein Feld nicht erlaubt ist, ein Schritt mehr als eine Stufe hätte, die Runde sich berührte (`simple`) oder kein
 * Feld für den Halt da ist
 */
export function closeLine(
  line: readonly Spot[],
  ok: Ok,
  height: (x: number, y: number) => number,
  home: Spot | undefined = line[0],
  halt: (p: Point) => boolean = () => true,
): Point[] | undefined {
  const n = line.length;
  const first = line[0];
  if (!first || n < 8) return undefined;
  const cells: Point[] = [[Math.round(first[0]), Math.round(first[1])]];
  for (let i = 0; i < n; i++) {
    const piece = cellsOn(cells.at(-1)!, line[i]!, line[(i + 1) % n]!, ok, height);
    if (!piece) return undefined;
    cells.push(...piece);
  }
  cells.pop(); // zu: Das letzte Feld ist das erste
  const path: Point[] = [];
  const where = new Map<string, number>();
  for (const p of cells) {
    const was = where.get(key(...p));
    if (was === undefined) {
      where.set(key(...p), path.length);
      path.push(p);
    } else for (const c of path.splice(was + 1)) where.delete(key(...c));
  }
  for (let i = 0; i < path.length && path.length > 8;) {
    const [a, d] = [path[i]!, path[(i + 3) % path.length]!];
    if (Math.abs(a[0] - d[0]) + Math.abs(a[1] - d[1]) !== 1) {
      i++;
      continue;
    }
    // die beiden Felder dazwischen; liegt eins davon am Anfang, zählt die Stelle danach von dort
    const cut = [(i + 1) % path.length, (i + 2) % path.length].sort((x, y) => y - x);
    for (const c of cut) path.splice(c, 1);
    i = Math.max(0, Math.min(i, path.length - 1) - 3);
  }
  // der Halt auf einem geraden Stück (Vorgänger und Nachfolger gegenüber): Dort bleiben Felder daneben zum Warten und
  // Aussteigen frei, auf einer schrägen Treppe lägen sie unter dem Bogen
  const [hx, hy] = home ?? first;
  const straight = (i: number) => {
    const [a, b] = [path[(i - 1 + path.length) % path.length]!, path[(i + 1) % path.length]!];
    return a[0] === b[0] || a[1] === b[1];
  };
  const far = (i: number) => Math.hypot(path[i]![0] - hx, path[i]![1] - hy) + (straight(i) ? 0 : HALT_BEND);
  let start = -1;
  path.forEach((p, i) => {
    if (halt(p) && (start < 0 || far(i) < far(start))) start = i;
  });
  if (start < 0) return undefined;
  const loop = [...path.slice(start), ...path.slice(0, start)];
  return simple(loop) ? loop : undefined;
}

/** So oft glättet `smoothLoop` die Runde, je einmal ziehend und einmal schiebend (gegen das Schrumpfen) */
const ELASTIC_PASSES = 30;
/** So viele Felder davor und danach mittelt `smoothLoop` je Feld */
const ELASTIC_WIN = 4;
/** So weit (Anteil) zieht jeder Schritt zum Mittel und schiebt danach zurück (λ und μ nach Taubin) */
const PULL = 0.5;
const PUSH = -0.53;

/**
 * Die Runde von Punkt zu Punkt (`stairLoop`, rechtwinklig, mit Haken) geglättet wie ein Gummiband (#197 H1): Jedes
 * Feld rückt abwechselnd zum Mittel seiner Nachbarn und ein wenig zurück (so schrumpft die Runde nicht), aber nur, wo
 * es danach erlaubt ist und die Strecken zu seinen Nachbarn frei bleiben; an Hindernissen bleibt es, wo es ist. Daraus
 * die Felder (`closeLine`); undefined, wenn das nicht geht (dann bleibt die Runde, wie sie war)
 */
export function smoothLoop(
  path: readonly Point[],
  ok: Ok,
  roomy: Roomy,
  height: (x: number, y: number) => number,
): Point[] | undefined {
  const n = path.length;
  const line: Spot[] = path.map(([x, y]) => [x, y]);
  const cell = (q: Spot): Point => [Math.round(q[0]), Math.round(q[1])];
  const clear = (a: Spot, b: Spot) => !!cellsOn(cell(a), a, b, ok, height);
  for (let pass = 0; pass < 2 * ELASTIC_PASSES; pass++) {
    const f = pass % 2 ? PUSH : PULL;
    for (let i = 0; i < n; i++) {
      let [sx, sy] = [0, 0];
      for (let d = -ELASTIC_WIN; d <= ELASTIC_WIN; d++) {
        const q = line[(i + d + n) % n]!;
        sx += q[0];
        sy += q[1];
      }
      const m = 2 * ELASTIC_WIN + 1;
      const p = line[i]!;
      const to: Spot = [p[0] + f * (sx / m - p[0]), p[1] + f * (sy / m - p[1])];
      const [before, after] = [line[(i - 1 + n) % n]!, line[(i + 1) % n]!];
      if (roomy(...cell(to), 1) && clear(before, to) && clear(to, after)) line[i] = to;
    }
  }
  return closeLine(line, ok, height);
}

/**
 * Je Stelle (Index in `room`, rundum) einen Index in `SCALES`, wo `room` Platz meldet und `clear(i, j, k)` die Strecke
 * von Stelle i (Wahl j) zur nächsten (Wahl k) frei, von Stelle zu Stelle höchstens `REACH` Stufen weiter: der Weg mit
 * den kleinsten Sprüngen und am nächsten an der Ellipse (kürzester Weg über alle Stellen, geschlossen an der ersten
 * Stelle, für jede ihrer Wahlen in `START` probiert, die nächsten an 1 zuerst, mit Platz ringsum `wide` vor den
 * anderen). Undefined ohne geschlossenen Weg
 */
export function steadiest(
  room: readonly (readonly boolean[])[],
  clear: (i: number, j: number, k: number) => boolean,
  wide?: (j: number) => boolean,
): number[] | undefined {
  const m = SCALES.length;
  const n = room.length;
  const cost = (j: number, k: number) => 100 * (SCALES[j]! - SCALES[k]!) ** 2 + (SCALES[j]! - 1) ** 2;
  // je Strecke einmal gefragt: 0 noch nicht, 1 nicht frei, 2 frei
  const memo = new Uint8Array(n * m * m);
  const isClear = (i: number, j: number, k: number) => {
    const id = (i * m + j) * m + k;
    if (!memo[id]) memo[id] = clear(i, j, k) ? 2 : 1;
    return memo[id] === 2;
  };
  const starts = SCALES.map((s, j) => ({ s, j }))
    .filter(({ j }) => room[0]?.[j])
    .sort((a, b) => Math.abs(a.s - 1) - Math.abs(b.s - 1))
    .sort((a, b) => Number(!!wide?.(b.j)) - Number(!!wide?.(a.j)))
    .sort((a, b) => Number(inStart(b.s)) - Number(inStart(a.s)));
  // je Stelle die günstigste Wahl, von der ersten Stelle (Wahl j0) an rundum bis zurück zu ihr
  const round = (j0: number): number[] | undefined => {
    let best = SCALES.map((_, j) => (j === j0 ? 0 : Infinity));
    const from: Int8Array[] = [];
    const step = (i: number, j: number, next: number[], back: Int8Array) => {
      for (let k = Math.max(0, j - REACH); k <= Math.min(m - 1, j + REACH); k++) {
        if (!Number.isFinite(best[k]!) || !isClear(i - 1, k, j)) continue;
        const c = best[k]! + cost(j, k);
        if (c < next[j]!) [next[j], back[j]] = [c, k];
      }
    };
    for (let i = 1; i <= n; i++) {
      const r = room[i % n]!;
      const next = new Array<number>(m).fill(Infinity);
      const back = new Int8Array(m).fill(-1);
      for (let j = 0; j < m; j++) if (r[j] && (i < n || j === j0)) step(i, j, next, back);
      best = next;
      from.push(back);
    }
    if (!Number.isFinite(best[j0]!)) return undefined;
    const out = new Array<number>(n);
    let j = j0;
    for (let i = n; i >= 1; i--) {
      j = from[i - 1]![j]!;
      out[i - 1] = j;
    }
    return out;
  };
  for (const { j } of starts) {
    const out = round(j);
    if (out) return out;
  }
  return undefined;
}
