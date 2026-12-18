// Runde Linie über eine Treppe mit schrägen Stücken (#197 H3, Gleis der Grubenbahn) – rein, generisch, läuft im Browser:
// Eine Treppe aus Feldern (je eins neben dem vorigen, vier Richtungen), die einer gewellten Wand folgt, hat neben ihren
// großen Ecken viele Stufen von einem Feld. `cornerLine` (bend-corner.ts) machte aus jeder Stufe eine Ecke, `bendLine`
// (bend.ts) glättet über viele Felder und zieht dabei Kehren zusammen, die schmaler sind als sein Fenster. Hier werden
// die Stufen zu schrägen Geraden (Wegpunkte nach Douglas-Peucker: die Linie weicht höchstens `SLANT_TOL` Felder von den
// Mitten der Felder ab), die großen Ecken und die Knicke zwischen zwei Schrägen werden Kreisbögen, so weit die Geraden es
// zulassen. Wo die Linie nicht passt (`Faults` im Bogen-Modul), wird der nächste Bogen Schritt für Schritt enger, nie
// unter dem letzten Schritt. Auf festen Stücken bleibt sie genau auf den Feldern: Ihre Enden sind Wegpunkte.
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“, Gleis der Grubenbahn)

import { cellsAlong, roundPath, type Spot } from './curve';
import type { Faults, Laid, Square } from './bend';

/** So weit (Felder) weicht die Linie aus Geraden höchstens von den Mitten der Felder der Treppe ab */
export const SLANT_TOL = 0.75;
/**
 * So weit (Halbmesser, Felder) rundet `slantLine` jeden Wegpunkt zuerst (`roundPath` nimmt davon, was zwischen die
 * Nachbarn passt: an einer Stufe viel, an einer engen Kehre wenig), und in diesen Schritten enger, wo es klemmt; nie
 * enger als der letzte (`ROUND_NARROW` im Bogen-Modul)
 */
export const SLANT_RADII = [8, 6, 5, 4, 3.5, 3, 2.5, 2.25, 2] as const;

/** Abstand des Punkts `p` von der Strecke `a`–`b` (Felder) */
function offLine(p: Spot, a: Spot, b: Spot): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/**
 * Wegpunkte der Linie über die Treppe `g` (Index in `g`, aufsteigend): Anfang und Ende, dazu nach Douglas-Peucker so
 * viele, dass jede Mitte eines Felds höchstens `tol` Felder von der Linie liegt, und jedes Ende eines festen Stücks
 * (`fixed`); im Innern eines festen Stücks keiner (dort ist die Treppe gerade). Auch für eine geschlossene Runde (das
 * letzte Feld ist das erste)
 */
export function slantMarks(g: readonly Square[], fixed: (i: number) => boolean, tol = SLANT_TOL): number[] {
  const n = g.length - 1;
  if (n < 1) return n === 0 ? [0] : [];
  const keep = new Set([0, n]);
  const split = (lo: number, hi: number) => {
    let [far, at] = [tol, -1];
    for (let i = lo + 1; i < hi; i++) {
      const d = offLine(g[i]!, g[lo]!, g[hi]!);
      if (d > far + 1e-9) [far, at] = [d, i];
    }
    if (at < 0) return;
    keep.add(at);
    split(lo, at);
    split(at, hi);
  };
  split(0, n);
  for (let i = 1; i < n; i++) {
    const inner = fixed(i) && fixed(i - 1) && fixed(i + 1);
    if (inner) keep.delete(i);
    else if (fixed(i)) keep.add(i);
  }
  return [...keep].sort((a, b) => a - b);
}

/** Knick der Linie am Wegpunkt `k` von `pts` (Bogenmaß, 0 an den Enden) */
function turnOf(pts: readonly Spot[], k: number): number {
  const [a, p, b] = [pts[k - 1], pts[k], pts[k + 1]];
  if (!a || !p || !b) return 0;
  const d = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]);
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)));
}

/**
 * Halbmesser, den `roundPath` je Wegpunkt von `pts` wirklich legt, wenn er `radii` verlangt (Infinity ohne Knick, an
 * den Enden): Passt der Bogen nicht zwischen die Nachbarn, teilt es die Gerade im Verhältnis, der Bogen wird enger
 */
export function laidRadii(pts: readonly Spot[], radii: readonly number[]): number[] {
  const n = pts.length;
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]));
  const tan = pts.map((_, k) => Math.tan(Math.min(turnOf(pts, k), Math.PI * 0.999) / 2));
  const want = tan.map((t, k) => (k === 0 || k === n - 1 || t < 1e-9 ? 0 : radii[k]! * t));
  const share = (i: number, j: number) => {
    const [a, b, len] = [want[i]!, want[j]!, seg[Math.min(i, j)]!];
    return a + b <= len ? a : (len * a) / (a + b);
  };
  return want.map((w, k) => (w ? Math.min(share(k, k - 1), share(k, k + 1)) / tan[k]! : Infinity));
}

/**
 * Linie aus der Treppe `g` mit schrägen Geraden und Kreisbögen: Wegpunkte aus `slantMarks`, jeder zuerst mit
 * `SLANT_RADII[0]` gerundet (`roundPath` teilt die Geraden). Der Reihe nach mit den Untergrenzen aus `SLANT_FLOORS`:
 * Legt `roundPath` an einem Wegpunkt einen Bogen enger als die Untergrenze (zwei Knicke zu nah beieinander, etwa an einer
 * Stufe zurück), fällt er oder ein Nachbar weg, wo das geht (nicht fest, die Linie bleibt höchstens `DROP_TOL` von den
 * Feldern): Die Linie läuft dort gerade über die Stufe; sonst geht es mit dieser Untergrenze nicht. Je Stelle, die
 * `faults` meldet (`pts` ist die Treppe selbst, Index wie in `g`), wird der nächste Wegpunkt mit Knick einen Schritt
 * enger, nie unter die Untergrenze, je Durchgang und Wegpunkt höchstens einen. Auf festen Stücken (`fixed`) bleibt sie
 * genau auf den Feldern. Undefined, wenn sie mit keiner Untergrenze passt oder nicht auf dem ersten und letzten Feld der
 * Treppe beginnt und endet
 */
export function slantLine(
  g: readonly Square[],
  faults: Faults,
  fixed: (i: number) => boolean,
  tol = SLANT_TOL,
): Laid | undefined {
  if (g.length < 2) return undefined;
  for (const least of SLANT_FLOORS) {
    const laid = slantTry(g, faults, fixed, tol, least);
    if (laid) return laid;
  }
  return undefined;
}

/**
 * Wie eng (Halbmesser, Felder) `slantLine` die Bögen höchstens legt, der Reihe nach versucht: erst nirgends unter 3
 * Feldern (`ROUND` im Bogen-Modul), dann 2,5, zuletzt 2 (`ROUND_NARROW`)
 */
export const SLANT_FLOORS = [3, 2.5, 2] as const;

/** So weit (Felder) darf die Linie von den Mitten der Felder abweichen, wenn ein zu enger Wegpunkt wegfällt */
export const DROP_TOL = 1.5;
/** So viel (Felder) enger als verlangt zählt noch (ein Bogen von genau 3 Feldern zwischen zwei Ecken 6 auseinander) */
const SLACK = 0.02;

/** So weit (Felder) weicht die Linie ohne den Wegpunkt `marks[k]` höchstens von den Mitten der Felder dazwischen ab */
function offWithout(g: readonly Square[], marks: readonly number[], k: number): number {
  const [lo, hi] = [marks[k - 1]!, marks[k + 1]!];
  let far = 0;
  for (let i = lo + 1; i < hi; i++) far = Math.max(far, offLine(g[i]!, g[lo]!, g[hi]!));
  return far;
}

/** Ein Versuch von `slantLine`: kein Bogen enger als `least` (Wegpunkte fallen weg, Schritte enden dort) */
function slantTry(
  g: readonly Square[],
  faults: Faults,
  fixed: (i: number) => boolean,
  tol: number,
  least: number,
): Laid | undefined {
  const marks = slantMarks(g, fixed, tol);
  const step = new Map(marks.map((i) => [i, 0]));
  const last = SLANT_RADII.findIndex((r) => r <= least + 1e-9);
  const same = (a: Square, b: Square) => a[0] === b[0] && a[1] === b[1];
  for (;;) {
    const pts = marks.map((i) => g[i]!);
    const radii = marks.map((i) => SLANT_RADII[step.get(i)!]!);
    // zu enge Bögen zwischen zu nahen Knicken: den engsten Wegpunkt weglassen, der nicht fest ist und ohne den die Linie
    // höchstens `DROP_TOL` von den Feldern abweicht (eine Stufe zurück); sonst geht es so eng nicht
    const laid = laidRadii(pts, radii);
    const tight = laid.flatMap((r, k) => (r < least - SLACK ? [k] : []));
    if (tight.length) {
      const k = tight.sort((x, y) => laid[x]! - laid[y]!)[0]!;
      // der Wegpunkt selbst oder ein Nachbar (zwei Knicke zu nah: einer fällt weg), der, ohne den die Linie am nächsten bleibt
      const drop = [k, k - 1, k + 1]
        .filter((j) => j > 0 && j < marks.length - 1 && !fixed(marks[j]!))
        .map((j) => ({ j, off: offWithout(g, marks, j) }))
        .filter((d) => d.off <= DROP_TOL)
        .sort((x, y) => x.off - y.off)[0];
      if (!drop) return undefined;
      marks.splice(drop.j, 1);
      continue;
    }
    const curve = roundPath(pts, radii);
    const { path, arcs } = cellsAlong(curve);
    const bad = faults(g, curve, path);
    if (!bad.length) return same(path[0]!, g[0]!) && same(path.at(-1)!, g.at(-1)!) ? { curve, path, arcs } : undefined;
    // nur Wegpunkte mit Knick werden enger (ein Ende eines festen Stücks auf der Geraden hat keinen Bogen)
    const bends = marks.filter((i, k) => turnOf(pts, k) > 1e-6 && step.get(i)! < last);
    const tighten = new Set<number>();
    for (const i of new Set(bad)) {
      let best: number | undefined;
      for (const m of bends) if (best === undefined || Math.abs(m - i) < Math.abs(best - i)) best = m;
      if (best !== undefined) tighten.add(best);
    }
    if (!tighten.size) return undefined;
    for (const m of tighten) step.set(m, step.get(m)! + 1);
  }
}
