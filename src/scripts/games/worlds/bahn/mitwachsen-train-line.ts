// Das Gleis des Zugs der Höhlenbahn in Reihe – rein, ohne DOM: der Zug in `RIDES`, wie viele Felder er am Halt belegt
// (`CARS`), wo die Figur sitzt (`SEAT`), der Prellbock an Bahnhof Bär (`bearEnd`) und die Felder der Linie von dort bis
// an den Prellbock in der Bucht oder bis hinter Bahnhof Fledermaus (`lineOf`). Eigene Datei, weil Zug
// (mitwachsen-train.ts) und Bau 2 (mitwachsen-build2.ts) beide sie brauchen und einander nicht im Kreis importieren.
// Teil des Pakets der Bahn.
// Spezifikation: docs/specs/mitwachsen.md („Tok und die Bahn“, Fahren)

import { reversePath, roundPath, spreadArcs, type Curve, type Spot } from '../../../../lib/games/curve';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import type { World } from '../../mitwachsen-world';
import { LETTERS, STEPS } from './mitwachsen-trace';

/** Der Zug in `RIDES` */
export const TRAIN = RIDES.find((r) => r.id === 'hoehle')!;
/** So viele Felder des Gleises belegt der haltende Zug (Lok und zwei Wagen, gut 5 Felder lang) */
export const CARS = 6;
/** Feld des Sitzes (Mitte des mittleren Wagens), vom Ende des Gleises an gezählt */
export const SEAT = 3;
/** So weit ums Bett der Lichtung wird nach dem Prellbock von Bahnhof Bär gesucht (er liegt 12 bis 16 Felder weg) */
const SEARCH = 24;

/** Der Prellbock am Anfang der Linie auf der Lichtung (Bahnhof Bär), gesucht ums Bett */
export function bearEnd(world: World): Point | undefined {
  const [bx, by] = world.homes.lichtung.bed;
  for (let y = by - SEARCH; y <= by + SEARCH; y++)
    for (let x = bx - SEARCH; x <= bx + SEARCH; x++) {
      const c = world.cell(x, y);
      if (c.rail?.part === 'end' && c.rail.stage === 1 && c.region === 'lichtung') return [x, y];
    }
  return undefined;
}

const lines = new WeakMap<World, Map<boolean, Point[]>>();
/**
 * Das Gleis, auf dem der Zug fährt, in Reihe von Bahnhof Bär an (je Welt einmal): bis an den Prellbock in der Bucht
 * (`far` false; ohne Grotte endet das Gleis dort ohnehin), sonst bis an das Ende hinter Bahnhof Fledermaus; leer ohne Gleis
 */
export function lineOf(world: World, far: boolean): Point[] {
  let byFar = lines.get(world);
  if (!byFar) lines.set(world, (byFar = new Map<boolean, Point[]>()));
  const known = byFar.get(far);
  if (known) return known;
  const line: Point[] = [];
  for (let p = bearEnd(world); p && line.length < 600;) {
    line.push(p);
    const r = world.cell(...p).rail;
    if (!r || (line.length > 1 && (r.part === 'end' || (r.part === 'buffer' && !far)))) break;
    const on = line.length === 1 ? r.to[0] : r.to[1];
    if (!on) break;
    const [dx, dy] = STEPS[LETTERS.indexOf(on)]!;
    p = [p[0] + dx, p[1] + dy];
  }
  byFar.set(far, line);
  return line;
}

/**
 * So weit (Felder) rundet der Bogen des Zugs die Ecken zwischen den Punkten der Mittellinie (`Rail.spots`, je ein Achtel
 * Feld): weiter als jeder Bogen des Gleises, so teilen sich je zwei Nachbarn das Stück zwischen ihnen und der Bogen
 * folgt dem gelegten genau (auf einer Geraden bleibt er gerade)
 */
const SPOT_ROUND = 50;

/**
 * Der Bogen des Gleises (#175 Aufgabe D2, gemeinsames Bogen-Modul): `curve` von Bahnhof Bär an (aus `roundPath`), `back`
 * genau derselbe Bogen vom anderen Ende her (`reversePath`), `arcs` je Feld der Linie (`lineOf`) die Stelle auf `curve` (wie
 * `cellsAlong`: die Mitte der Strecke über dem Feld, sanft gemittelt)
 */
export type LineBend = { curve: Curve; back: Curve; arcs: number[] };

const bends = new WeakMap<World, Map<boolean, LineBend | null>>();
/**
 * Der Bogen der Linie bis zum Prellbock (`far` false) oder bis hinter Bahnhof Fledermaus (je Welt einmal), zusammengesetzt
 * aus den Punkten der Mittellinie je Feld (`Rail.spots`, die das Paket beim Legen schreibt); null ohne Gleis
 */
export function lineBend(world: World, far: boolean): LineBend | null {
  let byFar = bends.get(world);
  if (!byFar) bends.set(world, (byFar = new Map<boolean, LineBend | null>()));
  if (byFar.has(far)) return byFar.get(far)!;
  const line = lineOf(world, far);
  const pts: Spot[] = [];
  const spans: [number, number][] = [];
  let s = 0;
  line.forEach((p, i) => {
    let spots = world.cell(...p).rail?.spots ?? [p];
    // am Ende der Linie (der Prellbock in der Bucht bei Ausbau 2): nur bis zur Mitte des Felds
    if (i === line.length - 1) {
      const k = spots.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6);
      if (k >= 0) spots = spots.slice(0, k + 1);
    }
    const from = s;
    for (const q of spots) {
      const last = pts.at(-1);
      if (last) {
        const d = Math.hypot(q[0] - last[0], q[1] - last[1]);
        if (d < 1e-6) continue;
        s += d;
      }
      pts.push(q);
    }
    spans.push([from, s]);
  });
  if (pts.length < 2) {
    byFar.set(far, null);
    return null;
  }
  const curve = roundPath(pts, SPOT_ROUND);
  // vom anderen Ende her genau derselbe Bogen (nicht neu gerundet): Die Regeln fahren auf `back`, das Bild zeichnet die
  // Wagen auf `curve`, beide liegen Punkt für Punkt aufeinander
  const back = reversePath(curve);
  const k = curve.length / Math.max(1e-9, s); // Sehnen gegen Bogen: gleicht die Stellen an die Länge an
  const found = {
    curve,
    back,
    arcs: spreadArcs(
      spans.map(([a, b]) => [a * k, b * k]),
      curve.length,
    ),
  };
  byFar.set(far, found);
  return found;
}
