// Geschwungene Fahrt (#96, Aufgabe 19 „Ballon geschmeidig“) – rein, generisch, läuft im Browser: ein Weg durch
// Wegpunkte, dessen Ecken zu Kreisbögen gerundet sind (`roundPath`: Geraden und Bögen, der Kurs springt nirgends), die
// Felder, über die er führt (`cellsAlong`: je Feld eins neben dem vorigen, wie `flightPath` in flight.ts, dazu je Feld
// seine Stelle auf dem Bogen, sanft gemittelt); sanftes Anfahren und Ankommen steht in ramp.ts. Die Regeln fahren Feld
// für Feld über diese Felder, das Bild liest die Stelle auf dem Bogen
// (`arcAt`, `curve.at`): Die Felder folgen dem Bogen, das Bild zeigt ihn ohne Treppe und ohne Ecke.

import { wrap } from './facing';

/** Ein Punkt (x, y) in Feldern */
export type Spot = readonly [x: number, y: number];

/** Lage und Kurs auf dem Weg (`yaw` wie `Math.atan2(dy, dx)` in Feldern: x nach Osten, y nach Süden) */
export type CurvePoint = { x: number; y: number; yaw: number };

/** Ein geschwungener Weg: Länge (Felder längs des Bogens) und Lage samt Kurs bei Bogenlänge `s` (außerhalb am Ende) */
export type Curve = { length: number; at(s: number): CurvePoint };

const rounds = new WeakSet<Curve>();
/** Kommt der Weg `c` aus `roundPath` (Geraden und Kreisbögen, der Kurs springt nirgends)? Das Bogen-Modul (bend.ts) nimmt nur solche */
export const isRound = (c: Curve): boolean => rounds.has(c);
const radii = new WeakMap<Curve, number>();
/**
 * Engster Kreisbogen des Wegs `c` aus `roundPath` (Halbmesser, Felder; Infinity ohne Bogen, auch für fremde Wege): Auf
 * Geraden dreht der Kurs nicht, auf einem Bogen um 1 / Halbmesser je Feld, nie springt er. So dreht er sich auf `d`
 * Feldern höchstens um d / `radiusOf(c)`
 */
export const radiusOf = (c: Curve): number => radii.get(c) ?? Infinity;
/** Merkt `c` als Weg aus `roundPath` mit dem engsten Bogen `r` */
function round(c: Curve, r = Infinity): Curve {
  rounds.add(c);
  radii.set(c, r);
  return c;
}

type Piece =
  | { line: true; x: number; y: number; dx: number; dy: number; len: number }
  | { line: false; cx: number; cy: number; r: number; a0: number; sweep: number; len: number };

const unit = (dx: number, dy: number): [number, number] => {
  const l = Math.hypot(dx, dy);
  return [dx / l, dy / l];
};

/** Wegpunkte ohne gleiche hintereinander (einer zählt), je Punkt sein Halbmesser (`roundPath`) */
function distinct(points: readonly Spot[], radius: number | readonly number[]) {
  const keep = points.map((p, i) => i === 0 || p[0] !== points[i - 1]![0] || p[1] !== points[i - 1]![1]);
  const at = (i: number) => (typeof radius === 'number' ? radius : (radius[i] ?? radius.at(-1) ?? 0));
  return { pts: points.filter((_, i) => keep[i]), radii: points.flatMap((_, i) => (keep[i] ? [at(i)] : [])) };
}

/**
 * Weg durch die Wegpunkte `points` (der erste und der letzte genau), jede Ecke als Kreisbogen mit Halbmesser `radius`:
 * Der Bogen beginnt und endet je `radius · tan(Winkel / 2)` vor und hinter der Ecke, auf ihren beiden Geraden. Ist ein
 * Stück zwischen zwei Ecken dafür zu kurz, teilen sie es im Verhältnis ihres Bedarfs (der Bogen wird dort enger); ein
 * Wegpunkt ohne Knick braucht nichts, die Ecken daneben dürfen das ganze Stück bis zu ihm nehmen (so bleibt eine
 * Gerade durch ihn gerade). Gleiche Punkte hintereinander zählen einmal. Ohne Punkte die Länge 0 bei [0, 0]. `radius`
 * auch je Wegpunkt (gleich lang wie `points`; fehlt einer, gilt der letzte): So bleibt der Bogen nur an einer engen
 * Stelle eng (`bendLine` mit `local`, #175 D7)
 */
export function roundPath(points: readonly Spot[], radius: number | readonly number[]): Curve {
  const { pts, radii } = distinct(points, radius);
  const n = pts.length;
  if (n < 2) {
    const [x, y] = pts[0] ?? [0, 0];
    return round({ length: 0, at: () => ({ x, y, yaw: Math.PI / 2 }) });
  }
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i]![0], p[1] - pts[i]![1]));
  const dirs = pts.slice(1).map((p, i) => unit(p[0] - pts[i]![0], p[1] - pts[i]![1]));
  // Knick je Wegpunkt (0 an den Enden) und wie viel Gerade sein Bogen je Seite braucht
  const turn = pts.map((_, i) => {
    if (i === 0 || i === n - 1) return 0;
    const [a, b] = [dirs[i - 1]!, dirs[i]!];
    return Math.abs(wrap(Math.atan2(b[1], b[0]) - Math.atan2(a[1], a[0])));
  });
  const want = turn.map((t, i) => (t < 1e-9 ? 0 : radii[i]! * Math.tan(Math.min(t, Math.PI * 0.999) / 2)));
  // je Stück: passt der Bedarf beider Enden nicht, im Verhältnis teilen
  const share = (i: number, j: number) => {
    const [a, b, len] = [want[i]!, want[j]!, seg[Math.min(i, j)]!];
    return a + b <= len ? a : (len * a) / (a + b);
  };
  const cut = pts.map((_, i) => (want[i]! ? Math.min(share(i, i - 1), share(i, i + 1)) : 0));
  const pieces: Piece[] = [];
  let [x, y] = pts[0]!;
  const lineTo = (tx: number, ty: number) => {
    const len = Math.hypot(tx - x, ty - y);
    if (len > 1e-9) pieces.push({ line: true, x, y, dx: (tx - x) / len, dy: (ty - y) / len, len });
    [x, y] = [tx, ty];
  };
  for (let i = 1; i < n - 1; i++) {
    const t = cut[i]!;
    const [p, a, b] = [pts[i]!, dirs[i - 1]!, dirs[i]!];
    if (t < 1e-9) {
      lineTo(p[0], p[1]);
      continue;
    }
    lineTo(p[0] - a[0] * t, p[1] - a[1] * t);
    const side = Math.sign(a[0] * b[1] - a[1] * b[0]) || 1; // +1: Rechtskurve (y nach Süden)
    const r = t / Math.tan(Math.min(turn[i]!, Math.PI * 0.999) / 2);
    const [cx, cy] = [x - a[1] * r * side, y + a[0] * r * side];
    const sweep = side * turn[i]!;
    pieces.push({ line: false, cx, cy, r, a0: Math.atan2(y - cy, x - cx), sweep, len: r * turn[i]! });
    [x, y] = [p[0] + b[0] * t, p[1] + b[1] * t];
  }
  const last = pts[n - 1]!;
  lineTo(last[0], last[1]);
  const starts: number[] = [];
  let total = 0;
  for (const q of pieces) {
    starts.push(total);
    total += q.len;
  }
  const end = { x: last[0], y: last[1], yaw: Math.atan2(dirs[n - 2]![1], dirs[n - 2]![0]) };
  const tight = pieces.reduce((m, q) => (q.line ? m : Math.min(m, q.r)), Infinity);
  return round(
    {
      length: total,
      at(s) {
        if (!pieces.length || s >= total) return end;
        const q = Math.max(0, s);
        // das letzte Stück, das bei q oder davor beginnt (halbiert gesucht: Lange Wege tasten das Bogen-Modul und
        // `cellsAlong` alle 0,05 Felder ab, linear gesucht wüchse das mit dem Quadrat der Länge)
        let [k, hi] = [0, pieces.length - 1];
        while (k < hi) {
          const mid = (k + hi + 1) >> 1;
          if (starts[mid]! <= q) k = mid;
          else hi = mid - 1;
        }
        const piece = pieces[k]!;
        const f = q - starts[k]!;
        if (piece.line)
          return { x: piece.x + piece.dx * f, y: piece.y + piece.dy * f, yaw: Math.atan2(piece.dy, piece.dx) };
        const ang = piece.a0 + (piece.sweep * f) / piece.len;
        return {
          x: piece.cx + piece.r * Math.cos(ang),
          y: piece.cy + piece.r * Math.sin(ang),
          yaw: wrap(ang + (Math.sign(piece.sweep) * Math.PI) / 2),
        };
      },
    },
    tight,
  );
}

/**
 * Derselbe Weg vom anderen Ende her: bei `s` die Lage von `c` bei `c.length - s`, der Kurs umgedreht. Kein neu
 * gerundeter Weg, sondern genau dieselben Punkte (wer vorwärts zeichnet und wer rückwärts fährt, liegt auf einer Linie);
 * kommt `c` aus `roundPath`, gilt das auch für die Umkehrung, mit demselben engsten Bogen
 */
export function reversePath(c: Curve): Curve {
  const back: Curve = {
    length: c.length,
    at(s) {
      const p = c.at(c.length - Math.max(0, Math.min(c.length, s)));
      return { x: p.x, y: p.y, yaw: wrap(p.yaw + Math.PI) };
    },
  };
  return isRound(c) ? round(back, radiusOf(c)) : back;
}

/** So fein (Felder längs des Bogens) tastet `cellsAlong` den Bogen ab */
const PROBE = 0.05;
/** So viele Felder je Seite mittelt `cellsAlong` die Stelle auf dem Bogen, zweimal (zusammen ein Dreieck) */
export const SPREAD = 2;

/**
 * Die Felder längs des Wegs `curve` (`path`: Start und Ziel sind die gerundeten Enden, je Feld eins neben dem vorigen,
 * genau ein Schritt in x oder y wie zu Fuß; ein Hin und Zurück über dasselbe Feld fällt weg) und je Feld die Stelle
 * auf dem Bogen (`arcs`: die Mitte der Strecke, die der Bogen darüber führt, zweimal über `SPREAD` Felder je Seite
 * gemittelt, am Start 0 und am Ziel die Länge; nie abnehmend). Auf einer Treppe springt die Mitte von Feld zu Feld
 * ungleich weit, gemittelt gleitet das Bild gleichmäßig
 */
export function cellsAlong(curve: Curve): { path: [number, number][]; arcs: number[] } {
  const cell = (s: number): [number, number] => {
    const p = curve.at(s);
    // + 0 macht aus einer gerundeten -0 eine 0: Felder vergleichen Tests und Aufrufer mit toEqual/Object.is
    return [Math.round(p.x) + 0, Math.round(p.y) + 0];
  };
  const path: [number, number][] = [cell(0)];
  const span: [number, number][] = [[0, 0]];
  const steps = Math.max(1, Math.ceil(curve.length / PROBE));
  for (let k = 1; k <= steps; k++) {
    const s = (curve.length * k) / steps;
    const [x, y] = cell(s);
    const [px, py] = path.at(-1)!;
    if (x === px && y === py) {
      span.at(-1)![1] = s;
      continue;
    }
    if (x !== px && y !== py) {
      // schräg über eine Ecke: das Nachbarfeld, das dem Bogen dort näher liegt
      const m = curve.at(s - PROBE / 2);
      const [a, b]: [[number, number], [number, number]] = [
        [x, py],
        [px, y],
      ];
      const near = Math.hypot(a[0] - m.x, a[1] - m.y) <= Math.hypot(b[0] - m.x, b[1] - m.y) ? a : b;
      path.push(near);
      span.push([s - PROBE / 2, s - PROBE / 2]);
    }
    const back = path.at(-2);
    if (back && back[0] === x && back[1] === y) {
      path.pop(); // hin und gleich zurück: das Feld dazwischen fällt weg
      span.pop();
      span.at(-1)![1] = s;
      continue;
    }
    path.push([x, y]);
    span.push([s, s]);
  }
  return { path, arcs: spreadArcs(span, curve.length) };
}

/**
 * Je Feld die Stelle auf dem Bogen (wie `cellsAlong`): aus der Strecke `spans` (von, bis; Bogenlänge), die der Bogen
 * über jedem Feld führt, deren Mitte, zweimal über `SPREAD` Felder je Seite gemittelt, am Start 0 und am Ziel `length`
 */
export function spreadArcs(spans: readonly (readonly [number, number])[], length: number): number[] {
  const n = spans.length - 1;
  const mids = spans.map(([a, b]) => (a + b) / 2);
  mids[0] = 0;
  mids[n] = length;
  const arcs = n < 1 ? mids : smooth(smooth(mids, SPREAD), SPREAD);
  if (n >= 1) [arcs[0], arcs[n]] = [0, length];
  return arcs;
}

/** Gleitendes Mittel über `h` Werte je Seite; jenseits der Enden punktgespiegelt (die Enden bleiben, wo sie sind) */
function smooth(v: readonly number[], h: number): number[] {
  const n = v.length - 1;
  const at = (k: number) =>
    k < 0 ? 2 * v[0]! - v[Math.min(n, -k)]! : k > n ? 2 * v[n]! - v[Math.max(0, 2 * n - k)]! : v[k]!;
  return v.map((_, i) => {
    let sum = 0;
    for (let k = i - h; k <= i + h; k++) sum += at(k);
    return sum / (2 * h + 1);
  });
}

/** Stelle auf dem Bogen bei Fortschritt `p` (Felder, 0 … Länge), linear zwischen den Feldern; außerhalb am Ende */
export function arcAt(arcs: readonly number[], p: number): number {
  const n = arcs.length - 1;
  if (n < 1) return arcs[0] ?? 0;
  const q = Math.max(0, Math.min(n, p));
  const i = Math.min(n - 1, Math.floor(q));
  return arcs[i]! + (arcs[i + 1]! - arcs[i]!) * (q - i);
}
