// Ein Streifen längs eines Bogens, je Feld genau an dessen Kanten geschnitten (#352 F4, Rückschau: der Keil unter den
// Rutschen) – rein, generisch, läuft im Browser. Anders als `stripSheets` (ribbon.ts), das jedes Stück des Streifens,
// das eine Kante quert, für sich lässt (an einer schrägen Kante ein Dutzend kleine Stücke), gibt `cellStrips` je Feld,
// über das der Streifen zusammenhängend läuft, ein einziges Band: Paare quer über den Streifen, jedes auf das Feld
// beschnitten, mit einem Paar mehr genau dort, wo ein Rand des Streifens eine Kante quert oder die Strecke quer über ihn
// eine Ecke eines Felds überstreicht (so folgt das Band der Kante ohne Kerbe). Die Stücke aneinander decken den Streifen lückenlos.
// Spezifikation: docs/specs/mitwachsen.md („Fahren auf dem Bogen“, Glatte Rutschen)

import { curveProbes } from './ribbon';

/** Ein Bogen, wie curve.ts ihn liefert (hier nur seine Form) */
type Curve = { length: number; at(s: number): { x: number; y: number; yaw: number } };

/**
 * Ein Stück des Streifens über einem Feld (`cell`, Mitte bei ganzen Zahlen wie die Proben): Paare quer über den Streifen
 * in Reihe längs des Bogens, je Paar flach ax, ay (Seite `from`), bx, by (Seite `to`) in Feld-Koordinaten und die Stelle
 * s längs des Bogens. Mindestens zwei Paare
 */
export type CellStrip = { readonly cell: readonly [number, number]; readonly pairs: readonly number[] };

/** Ein Paar quer über den Streifen an der Stelle s: Rand `from` (l) und Rand `to` (r) */
type Pair = { lx: number; ly: number; rx: number; ry: number; s: number };

const EPS = 1e-9;
/** Werte je Paar in `CellStrip.pairs` */
export const PAIR = 5;

const lerp = (a: Pair, b: Pair, t: number): Pair => ({
  lx: a.lx + (b.lx - a.lx) * t,
  ly: a.ly + (b.ly - a.ly) * t,
  rx: a.rx + (b.rx - a.rx) * t,
  ry: a.ry + (b.ry - a.ry) * t,
  s: a.s + (b.s - a.s) * t,
});

/** Die Stellen t in (0, 1), an denen v von `a` nach `b` eine Kante der Felder quert (halbe Zahlen) */
function edgesBetween(a: number, b: number): number[] {
  const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
  const out: number[] = [];
  for (let e = Math.ceil(lo - 0.5) + 0.5; e < hi; e++) if (e > lo) out.push((e - a) / (b - a));
  return out;
}

/**
 * Die Stellen t in (0, 1), an denen die Strecke quer über den Streifen (von Paar `a` nach `b` gerade weiter) über eine
 * Ecke der Felder streicht: Dort knickt der Rand eines Stücks von einer Kante auf die andere
 */
function cornersBetween(a: Pair, b: Pair): number[] {
  const xs = [a.lx, a.rx, b.lx, b.rx];
  const ys = [a.ly, a.ry, b.ly, b.ry];
  const out: number[] = [];
  const [d0x, d0y] = [a.rx - a.lx, a.ry - a.ly];
  const [dlx, dly] = [b.lx - a.lx, b.ly - a.ly];
  const [ddx, ddy] = [b.rx - b.lx - d0x, b.ry - b.ly - d0y];
  for (let cy = Math.ceil(Math.min(...ys) - 0.5) + 0.5; cy < Math.max(...ys); cy++)
    for (let cx = Math.ceil(Math.min(...xs) - 0.5) + 0.5; cx < Math.max(...xs); cx++) {
      // (d0 + t dd) × (c − l0 − t dl) = 0: quadratisch in t
      const [w0x, w0y] = [cx - a.lx, cy - a.ly];
      const c0 = d0x * w0y - d0y * w0x;
      const c1 = ddx * w0y - d0x * dly - ddy * w0x + d0y * dlx;
      const c2 = ddy * dlx - ddx * dly;
      const roots =
        Math.abs(c2) < EPS
          ? Math.abs(c1) < EPS
            ? []
            : [-c0 / c1]
          : (() => {
              const disc = c1 * c1 - 4 * c2 * c0;
              if (disc < 0) return [];
              const q = Math.sqrt(disc);
              return [(-c1 - q) / (2 * c2), (-c1 + q) / (2 * c2)];
            })();
      for (const t of roots) {
        if (!(t > EPS && t < 1 - EPS)) continue;
        // nur, wenn die Ecke auf der Strecke liegt, nicht auf ihrer Verlängerung
        const p = lerp(a, b, t);
        const [dx, dy] = [p.rx - p.lx, p.ry - p.ly];
        const u = ((cx - p.lx) * dx + (cy - p.ly) * dy) / (dx * dx + dy * dy || 1);
        if (u >= -EPS && u <= 1 + EPS) out.push(t);
      }
    }
  return out;
}

/**
 * Der Teil [u0, u1] der Strecke l–r eines Paars (0 bei l, 1 bei r) über dem Feld (cx, cy), Rand eingeschlossen (auch ein
 * Punkt); undefined, wenn sie es nicht berührt
 */
function clip(p: Pair, cx: number, cy: number): [number, number] | undefined {
  const [dx, dy] = [p.rx - p.lx, p.ry - p.ly];
  let [u0, u1] = [0, 1];
  const bounds: [number, number][] = [
    [-dx, p.lx - (cx - 0.5)],
    [dx, cx + 0.5 - p.lx],
    [-dy, p.ly - (cy - 0.5)],
    [dy, cy + 0.5 - p.ly],
  ];
  for (const [d, q] of bounds) {
    if (Math.abs(d) < EPS) {
      if (q < -EPS) return undefined;
      continue;
    }
    const r = q / d;
    if (d < 0) u0 = Math.max(u0, r);
    else u1 = Math.min(u1, r);
  }
  if (u0 > u1 + EPS) return undefined;
  return [u0, Math.max(u0, u1)];
}

/** Fläche eines Stücks (Paare wie `CellStrip.pairs`), je Viereck zwischen zwei Paaren */
export function stripArea(pairs: readonly number[]): number {
  let area = 0;
  for (let k = 0; k + 2 * PAIR - 1 < pairs.length; k += PAIR) {
    const q = [k, k + 2, k + PAIR + 2, k + PAIR].map((i) => [pairs[i]!, pairs[i + 1]!] as const);
    let quad = 0;
    for (let i = 0; i < 4; i++) {
      const [a, b] = [q[i]!, q[(i + 1) % 4]!];
      quad += (a[0] * b[1] - b[0] * a[1]) / 2;
    }
    area += Math.abs(quad);
  }
  return area;
}

/**
 * Der Streifen von `from` bis `to` Felder neben der Mittellinie des Bogens `curve` (links negativ), alle `step` Felder
 * abgetastet, je Feld, über das er zusammenhängend läuft, als ein Stück (`CellStrip`). Stücke ohne Fläche (der Streifen
 * streift ein Feld nur an einer Ecke) fehlen
 */
export function cellStrips(curve: Curve, from: number, to: number, step: number): CellStrip[] {
  const side = (p: { x: number; y: number; yaw: number }, u: number) =>
    [p.x - Math.sin(p.yaw) * u, p.y + Math.cos(p.yaw) * u] as const;
  const probes = curveProbes(curve, step).map((p): Pair => {
    const [[lx, ly], [rx, ry]] = [side(p, from), side(p, to)];
    return { lx, ly, rx, ry, s: p.s };
  });
  // ein Paar mehr, wo ein Rand eine Kante quert und wo die Strecke quer über eine Ecke streicht: Dazwischen liegt jeder
  // Rand über einem Feld, und jedes Stück endet an derselben Kante
  const pairs: Pair[] = probes.slice(0, 1);
  for (let i = 0; i + 1 < probes.length; i++) {
    const [a, b] = [probes[i]!, probes[i + 1]!];
    const ts = [
      ...edgesBetween(a.lx, b.lx),
      ...edgesBetween(a.ly, b.ly),
      ...edgesBetween(a.rx, b.rx),
      ...edgesBetween(a.ry, b.ry),
      ...cornersBetween(a, b),
    ]
      .filter((t) => t > EPS && t < 1 - EPS)
      .sort((p, q) => p - q);
    for (const t of ts) pairs.push(lerp(a, b, t));
    pairs.push(b);
  }
  const out: CellStrip[] = [];
  const open = new Map<string, { cell: [number, number]; pairs: number[]; last: number }>();
  const close = (k: string) => {
    const run = open.get(k)!;
    open.delete(k);
    if (run.pairs.length >= 2 * PAIR && stripArea(run.pairs) > EPS) out.push({ cell: run.cell, pairs: run.pairs });
  };
  pairs.forEach((p, i) => {
    const [x0, x1] = [Math.min(p.lx, p.rx), Math.max(p.lx, p.rx)];
    const [y0, y1] = [Math.min(p.ly, p.ry), Math.max(p.ly, p.ry)];
    for (let cy = Math.floor(y0 + 0.5 - EPS); cy <= Math.floor(y1 + 0.5 + EPS); cy++)
      for (let cx = Math.floor(x0 + 0.5 - EPS); cx <= Math.floor(x1 + 0.5 + EPS); cx++) {
        const u = clip(p, cx, cy);
        if (!u) continue;
        const k = `${cx},${cy}`;
        // genau im Feld (ein Punkt auf der Kante liegt auf ihr, ohne Rest der Rechnung darüber hinaus)
        const inside = (v: number, c: number) => Math.min(c + 0.5, Math.max(c - 0.5, v));
        const at = (t: number) => [inside(p.lx + (p.rx - p.lx) * t, cx), inside(p.ly + (p.ry - p.ly) * t, cy)];
        const vals = [...at(u[0]), ...at(u[1]), p.s];
        const run = open.get(k);
        if (run && run.last === i - 1) {
          run.pairs.push(...vals);
          run.last = i;
        } else {
          if (run) close(k);
          open.set(k, { cell: [cx, cy], pairs: vals, last: i });
        }
      }
    for (const [k, run] of open) if (run.last < i) close(k);
  });
  for (const k of [...open.keys()]) close(k);
  return out;
}
