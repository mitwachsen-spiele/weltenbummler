// Das Gebiet des Tretboots der Wasserwelt (#336 R3a, Regeln in mitwachsen-tretboot.ts) – rein, ohne DOM: wo das Boot
// fahren darf (freies Wasser im Westteil des Sees, unter dem Bogen der Brücke, fern der Schwimmer, je Welt einmal), wo es
// am Steg liegt, ob es mit allen vier Ecken hineinpasst (`fits`), wie weit es geradeaus frei ist (`freeAhead`), der Weg
// allein zum Steg (`autoPath`) und an welches Ufer das Kind aussteigt (`ashoreAt`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt (#336 R3a: Tretboot)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { ARCH, WASSER, inBlock } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { TURN } from '../../../../lib/games/bend';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { Heralded } from '../../mitwachsen-herald';
import type { World } from '../../mitwachsen-world';
import { BOOT_EASE, BOOT_SPEC } from './mitwachsen-wasser-boot';
import { wasserPlan, type PlanCell } from './mitwachsen-wasser';
import { wasserField } from './mitwachsen-wasser-schwimmer';

/** Höchsttempo (Felder je Takt): wie Glasbodenboot und Zug */
export const V_MAX = BOOT_SPEC.pace ?? 0.8;
/** Anfahren: über `BOOT_EASE` Felder aus dem Stand auf das Höchsttempo, wie das Glasbodenboot (Felder je Takt²) */
export const ACCEL = (V_MAX * V_MAX) / (2 * BOOT_EASE);
/** Bremsen vor Ufer, Bojen und am Steg: gleichmäßig, aus dem Höchsttempo über `BOOT_EASE` Felder */
export const BRAKE = ACCEL;
/** Auslaufen nach dem Loslassen: sanfter, aus dem Höchsttempo über `GLIDE_LEN` Felder */
export const GLIDE_LEN = 7;
export const GLIDE = (V_MAX * V_MAX) / (2 * GLIDE_LEN);
/** So weit dreht der Bug je Takt höchstens (Bogenmaß): wie der Bogen der Fahrzeuge je Bild (`TURN`), zwei Bilder je Takt */
export const TURN_TICK = 2 * TURN;
/** Halbe Breite des Boots für das Anstoßen (Felder): Das Boot bleibt ganz im Gebiet */
export const HALF = 0.38;
/** Diese Felder vor dem Bremsweg sucht es nach Hindernissen ab (Felder) */
const LOOK = (V_MAX * V_MAX) / (2 * BRAKE) + 1;

/** Schlüssel eines Felds ("x,y") */
export const key = (x: number, y: number) => `${x},${y}`;
/** Feld, in dem ein Punkt der Karte liegt (Feldmitte bei ganzen Zahlen, wie `RideBody`) */
export const cellAt = (v: number) => Math.floor(v + 0.5);
/** Winkel in −π … π */
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Kurs einer Pfeilrichtung in der Karte (`Math.atan2(dy, dx)`) */
export const yawOf = (d: Dir) => Math.atan2(DIRS[d][1], DIRS[d][0]);

/**
 * Das Gebiet des Tretboots in einer Welt: Felder der Karte, die das Boot bedecken darf (`cells`, "x,y"), wo es liegt,
 * wenn niemand fährt (`home`, Mitte und Kurs: der Bug zeigt vom Steg auf den See), die Planken seines Stegs, die dem Boot
 * nächsten zuerst (`planks`), alle Planken des Stegs (`steg`, "x,y") und die Bojen (`buoys`, Felder)
 */
export type Gebiet = {
  cells: ReadonlySet<string>;
  home: { x: number; y: number; yaw: number };
  planks: readonly Point[];
  steg: ReadonlySet<string>;
  buoys: readonly Point[];
};

/** Liegt [quer, nach Norden] auf der Seite der Bojen, auf der das Tretboot fährt (Westteil)? */
export const westOf = (u: number, v: number) =>
  v <= WASSER.tretboot.south.v ? u <= WASSER.tretboot.south.u : u <= WASSER.tretboot.north.u;

const GEBIETE = new WeakMap<World, Gebiet | null>();

/**
 * Das Gebiet des Tretboots in dieser Welt (je Welt einmal): freies Wasser des Sees westlich der Bojen (kein Seegras, kein
 * Fels, keine Planke, weniger als `WASSER.tretboot.keep` Felder von keinem Schwimmer) und die Felder unter dem Bogen der Brücke, nur was vom Platz am Steg aus
 * zusammenhängt. Null ohne Wasserwelt
 */
export function tretGebiet(world: World): Gebiet | undefined {
  if (GEBIETE.has(world)) return GEBIETE.get(world) ?? undefined;
  const built = buildGebiet(world);
  GEBIETE.set(world, built);
  return built ?? undefined;
}

function buildGebiet(world: World): Gebiet | null {
  const at = wasserField(world);
  if (!at) return null;
  const { raw, steg } = rawCells(world, at);
  const [hu, hv] = WASSER.tretboot.home;
  const [hx, hy] = at(hu, hv);
  const [nx, ny] = at(hu, hv + 1);
  const start: Point = [cellAt(hx), cellAt(hy)];
  if (!raw.has(key(...start))) return null;
  const near = ([x, y]: Point) => Math.hypot(x - hx, y - hy);
  return {
    cells: linked(raw, start),
    home: { x: hx, y: hy, yaw: Math.atan2(ny - hy, nx - hx) },
    planks: [...steg].sort((a, b) => near(a) - near(b) || a[1] - b[1] || a[0] - b[0]),
    steg: new Set(steg.map((p) => key(...p))),
    buoys: WASSER.tretboot.buoys.map(([u, v]) => at(u, v)),
  };
}

/**
 * Alle Felder, die zum Gebiet gehören können (`raw`, "x,y"): freies Wasser westlich der Bojen und fern der Schwimmer, die
 * Felder unter dem Bogen der Brücke; dazu die Planken des Stegs (`steg`)
 */
function rawCells(world: World, at: (u: number, v: number) => Point) {
  const swimmers = Object.values(WASSER.swimmers).flatMap((ps) => ps.map(([u, v]) => at(u, v)));
  const nearSwimmer = (x: number, y: number) =>
    swimmers.some(([sx, sy]) => Math.hypot(sx - x, sy - y) < WASSER.tretboot.keep);
  const raw = new Set<string>();
  const steg: Point[] = [];
  for (const c of wasserPlan().values()) {
    const [x, y] = at(c.u, c.v);
    if (world.realm(x, y) !== 'wasser') continue;
    if (c.kind === 'jetty' && inBlock(WASSER.tretboot.steg, c.u, c.v)) steg.push([x, y]);
    if (westOf(c.u, c.v) && !nearSwimmer(x, y) && open(world.cell(x, y), c)) raw.add(key(x, y));
  }
  return { raw, steg };
}

/** Freies Wasser des Sees (kein Seegras, kein Fels) oder ein Feld unter dem Bogen der Brücke */
const open = (cell: Cell, c: PlanCell) =>
  c.kind === 'water'
    ? cell.ground === 'water' && !cell.deco && !cell.solid
    : c.kind === 'bridge' && !!c.arch && cell.deco === 'planke' && ((cell.note ?? 0) & ARCH) !== 0;

/** Was von `start` aus über die vier Nachbarn in `raw` zusammenhängt */
function linked(raw: ReadonlySet<string>, start: Point): Set<string> {
  const cells = new Set<string>([key(...start)]);
  const queue: Point[] = [start];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    for (const [dx, dy] of Object.values(DIRS)) {
      const k = key(x + dx, y + dy);
      if (raw.has(k) && !cells.has(k)) {
        cells.add(k);
        queue.push([x + dx, y + dy]);
      }
    }
  }
  return cells;
}

/** Passt das Boot mit der Mitte (x, y) ganz ins Gebiet (alle vier Ecken)? */
export function fits(g: Pick<Gebiet, 'cells'>, x: number, y: number): boolean {
  for (const sx of [-HALF, HALF])
    for (const sy of [-HALF, HALF]) if (!g.cells.has(key(cellAt(x + sx), cellAt(y + sy)))) return false;
  return true;
}

/** So weit (Felder) kommt das Boot von (x, y) in Richtung `yaw`, bevor es anstößt (höchstens `max`) */
export function freeAhead(g: Pick<Gebiet, 'cells'>, x: number, y: number, yaw: number, max = LOOK): number {
  const [cx, cy] = [Math.cos(yaw), Math.sin(yaw)];
  if (!fits(g, x, y)) return 0;
  const STEP = 0.05;
  let ok = 0;
  for (let d = STEP; d <= max + 1e-9; d += STEP) {
    if (!fits(g, x + cx * d, y + cy * d)) {
      let [lo, hi] = [ok, d];
      for (let i = 0; i < 7; i++) {
        const mid = (lo + hi) / 2;
        if (fits(g, x + cx * mid, y + cy * mid)) lo = mid;
        else hi = mid;
      }
      return lo;
    }
    ok = d;
  }
  return max;
}

/** Die Felder unter dem Boot mit der Mitte (x, y) */
export function underBoat(x: number, y: number): Point[] {
  const out = new Map<string, Point>();
  for (const sx of [-HALF, HALF])
    for (const sy of [-HALF, HALF]) {
      const p: Point = [cellAt(x + sx), cellAt(y + sy)];
      out.set(key(...p), p);
    }
  return [...out.values()];
}

/**
 * Ist das Feld (x, y) Land, auf das das Kind aus dem Boot steigt: Strand oder Wiese der Wasserwelt (eben auf der Höhe des
 * Landes, nichts darauf, kein Tier) oder eine Planke des eigenen Stegs? Nie ins Wasser, nie auf Brücke, Felsen oder
 * Riff
 */
export function ashoreAt(s: Pick<Heralded, 'animals'>, world: World, g: Gebiet, x: number, y: number): boolean {
  const c = world.cell(x, y);
  if (world.realm(x, y) !== 'wasser' || c.solid || c.ground === 'water' || c.bath || c.h !== WASSER.floor) return false;
  if (s.animals.some((a) => !a.aloft && a.x === x && a.y === y)) return false;
  return c.deco === null ? c.ground === 'sand' || c.ground === 'grass' : g.steg.has(key(x, y));
}

/**
 * Kann das Boot geradeaus von a nach b fahren, ohne anzustoßen? Geprobt wie beim Fahren (`freeAhead`): Sonst sah der Weg
 * allein eine Ecke als frei, an der das Boot dann anlag und stehen blieb (#336 R3a, Steg am Brückenkopf)
 */
export const clear = (g: Gebiet, [ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]) => {
  const d = Math.hypot(bx - ax, by - ay);
  if (d < 1e-9) return fits(g, bx, by);
  return freeAhead(g, ax, ay, Math.atan2(by - ay, bx - ax), d) >= d - 1e-9 && fits(g, bx, by);
};

/**
 * Der Weg allein zum Steg: von (x, y) über die Mitten der Felder, in die das Boot ganz passt (Breitensuche über die acht
 * Nachbarn, schräg nur, wo beide Ecken frei sind), dann so gerade wie möglich (ein Punkt nur, wo es nicht geradeaus
 * weitergeht), am Ende der Platz am Steg. Ohne Weg (sollte nie sein, Test): gleich der Platz am Steg
 */
export function autoPath(g: Gebiet, x: number, y: number): [number, number][] {
  const goal: [number, number] = [g.home.x, g.home.y];
  const ok = (cx: number, cy: number) => fits(g, cx, cy);
  const from: Point = [cellAt(x), cellAt(y)];
  const end: Point = [cellAt(goal[0]), cellAt(goal[1])];
  const prev = new Map<string, string | null>([[key(...from), null]]);
  const queue: Point[] = [from];
  for (let i = 0; i < queue.length && !prev.has(key(...end)); i++) {
    const [cx, cy] = queue[i]!;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const) {
      const [nx, ny] = [cx + dx, cy + dy];
      const k = key(nx, ny);
      if (prev.has(k) || !ok(nx, ny)) continue;
      if (dx && dy && (!ok(cx + dx, cy) || !ok(cx, cy + dy))) continue;
      prev.set(k, key(cx, cy));
      queue.push([nx, ny]);
    }
  }
  if (!prev.has(key(...end))) return [goal];
  const cells: [number, number][] = [];
  for (let k: string | null = key(...end); k; k = prev.get(k) ?? null) {
    const [a, b] = k.split(',').map(Number) as [number, number];
    cells.unshift([a, b]);
  }
  cells[cells.length - 1] = goal;
  // gerade ziehen: von jedem Punkt so weit voraus, wie das Boot geradeaus kommt
  const out: [number, number][] = [];
  let here: [number, number] = [x, y];
  let i = 0;
  while (i < cells.length) {
    let j = cells.length - 1;
    while (j > i && !clear(g, here, cells[j]!)) j--;
    here = cells[j]!;
    out.push(here);
    i = j + 1;
  }
  return out;
}
