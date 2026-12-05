// Lava-Damm der Lava-Welt (#125 Aufgabe 2, Bett-Tor A, statt des Basaltstegs zwischen Wänden) – rein und deterministisch:
// vom Ende des Gangs durch den Felsring bis zur Mündung ein Damm so breit wie der Gang, links und rechts Lava, dahinter
// die Dampfbank; liegt die Welt neben dem Gang, in weiten Bögen statt Ecken (`damOf`). Teil des Welt-Pakets der Lava-Welt,
// gebaut aus `buildLava` (mitwachsen-lava.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Lava-Damm“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import { stegOf } from '../../mitwachsen-behind';
import type { Aside, Gang } from '../../mitwachsen-pack-types';

const key = (x: number, y: number) => `${x},${y}`;
const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
/** Lage der Welt neben dem Gang (Mitte, Versatz, Reihe der Ecke), wie `placeLava` sie liefert */
type Place = Pick<Aside, 'centre' | 'side' | 'turn'>;

/** Feld der Dampfbank ganz außen am Rand (#125 Aufgabe 2): fest, warmweiß, auf dunklem Grund; hier endet die Welt */
export const STEAM: Cell = { h: 0, ground: 'basalt', deco: 'dampfbank', region: 'border', solid: true, biome: 'lava' };
/** Ein Feld Lava der Lava-Welt (eine Stufe unter dem Saum, nie begehbar) */
export const GLUT: Cell = { h: 0, ground: 'lava', deco: null, region: 'lava', solid: false, biome: 'lava' };

/** So viele Felder liegen neben dem Damm: zwei Felder Lava, dahinter Dampf (#125 Aufgabe 2) */
export const RIM = 3;
/** So weit reicht ein Bogen des Damms höchstens über das Rechteck des Stegs mit Ecke hinaus (`damOf`) */
export const BEND = 2;
/** Halbmesser der Bögen des Damms um die Ecken (Mitte des Damms), höchstens */
export const DAM_TURN = 4;

/** Abstand des Punkts (u, t) von der Strecke a–b */
function segDist(u: number, t: number, [au, at]: Point, [bu, bt]: Point): number {
  const [du, dt] = [bu - au, bt - at];
  const k = Math.max(0, Math.min(1, ((u - au) * du + (t - at) * dt) / (du * du + dt * dt || 1)));
  return Math.hypot(u - au - k * du, t - at - k * dt);
}

/**
 * Boden des Lava-Damms vom Ende des Gangs bis zur Reihe `last` vor der Mündung als (u, t) im Raster des Gangs, so breit
 * wie der Gang (#125 Aufgabe 2, Bett-Tor A). Gerade hinter dem Gang (`side` 0) ein gerades Stück; liegt die Welt neben
 * dem Gang (Aufgabe 15), führt er wie der Steg mit Ecke (`stegOf` in mitwachsen-behind.ts) erst geradeaus, dann quer,
 * dann wieder geradeaus, aber um jede Ecke in einem weiten Bogen (Halbmesser bis `DAM_TURN`, höchstens halb so lang wie
 * das kürzere Stück daneben) statt einer Ecke: Er bleibt so höchstens `BEND` Felder neben dem Rechteck des Stegs, wo der
 * Kern Platz geprüft hat
 */
export function damOf(gang: Pick<Gang, 'end' | 'half'>, { side, turn }: Pick<Place, 'side' | 'turn'>, last: number) {
  const h = gang.half;
  const first = gang.end + 1;
  const out: Point[] = [];
  if (!side) {
    for (let t = first; t <= last; t++) for (let u = -h; u <= h; u++) out.push([u, t]);
    return out;
  }
  // Mittellinie: (0, first) → (0, turn) → (side, turn) → (side, last), die Ecken als Viertelkreise
  const s = Math.sign(side);
  const r = Math.max(0, Math.min(DAM_TURN, Math.abs(side) / 2, turn - first, last - turn));
  const a: Point = [0, turn - r];
  const b: Point = [s * r, turn];
  const c: Point = [side - s * r, turn];
  const d: Point = [side, turn + r];
  const arcs: { m: Point; p: Point; q: Point }[] = [
    { m: [s * r, turn - r], p: a, q: b }, // Mitte, Anfang, Ende
    { m: [side - s * r, turn + r], p: c, q: d },
  ];
  const dist = (u: number, t: number) => {
    let best = Math.min(segDist(u, t, [0, first], a), segDist(u, t, b, c), segDist(u, t, d, [side, last]));
    for (const { m, p, q } of arcs) {
      const [x, y] = [u - m[0], t - m[1]];
      if (r > 0 && x * (p[0] - m[0]) + y * (p[1] - m[1]) >= 0 && x * (q[0] - m[0]) + y * (q[1] - m[1]) >= 0)
        best = Math.min(best, Math.abs(Math.hypot(x, y) - r));
    }
    return best;
  };
  const [lo, hi] = [Math.min(0, side) - h - BEND, Math.max(0, side) + h + BEND];
  for (let t = first; t <= last; t++) for (let u = lo; u <= hi; u++) if (dist(u, t) <= h + 0.5) out.push([u, t]);
  return out;
}

/**
 * Boden des Damms (`damOf`), Bögen aber nur, wo der Platz frei ist: Liegt ein Feld eines Bogens neben dem geprüften Steg
 * (Rechteck samt einem Feld ringsum) schon in jemandes anderem Land (`map` ohne `realm`), bleibt es beim Steg mit Ecke
 */
function damFloor(
  gang: Gang,
  place: Place,
  mouth: number,
  map: ReadonlyMap<string, Cell>,
  realm: ReadonlySet<string>,
): Point[] {
  const plain = stegOf(gang, place, mouth - 1);
  const checked = new Set(plain.flatMap(([u, t]) => AROUND.map(([du, dt]) => key(u + du, t + dt))));
  for (const [u, t] of plain) checked.add(key(u, t));
  const taken = (u: number, t: number) => {
    const p = key(...gang.at(u, t));
    return !checked.has(key(u, t)) && map.has(p) && !realm.has(p);
  };
  const bent = damOf(gang, place, mouth - 1);
  return bent.some(([u, t]) => taken(u, t)) ? plain : bent;
}

/**
 * Was neben den Damm kommt (Feld (u, t) im Raster des Gangs, `d` Felder neben ihm, `here` was dort schon liegt, `mine`
 * gehört es der Lava-Welt?): Lava bis `RIM` − 1, dahinter Dampf; nichts, wo der Boden der Welt liegt, wo der Felsring
 * neben dem Ende des Gangs noch steht oder wo jemand anderes sein Land hat (außer gleich neben dem Damm, dort hat der Kern
 * Platz geprüft); Lava des Rands der Welt bleibt Lava
 */
function sideOf(gang: Gang, u: number, t: number, d: number, here: Cell | undefined, mine: boolean): Cell | null {
  if (mine && here?.ground !== 'lava' && here?.deco !== 'dampfbank') return null; // Boden der Welt bleibt
  const free = mine || !here;
  const room = t > gang.end ? d === 1 || free : Math.abs(u) > gang.half + gang.wall && free;
  if (!room) return null;
  return d < RIM ? GLUT : mine ? null : STEAM;
}

/**
 * Lava-Damm vom Ende des Gangs bis in die Bucht (bis vor die Reihe `mouth`; #125 Aufgabe 2, Bett-Tor A statt des Stegs
 * zwischen Wänden): Basaltboden auf der Höhe des Gangs, am Rand dunkle Kruste; links und rechts zwei Felder Lava der
 * Lava-Welt, dahinter die Dampfbank (`RIM`). Gehört zur Lava-Welt. Neben das Ende des Gangs kommt nur etwas, wo der
 * Felsring schon endet; was schon jemand anderem gehört (`map` ohne `realm`), bleibt, außer gleich neben dem Damm, wo der
 * Kern Platz geprüft hat; vom Grundriss der Welt wird nur ihr Rand (Lava, Dampfbank) überschrieben
 */
export function dam(
  gang: Gang,
  place: Place,
  mouth: number,
  passage: (x: number, y: number) => Cell,
  map: ReadonlyMap<string, Cell>,
  realm: ReadonlySet<string>,
  put: (p: Point, c: Cell) => void,
) {
  const floor = damFloor(gang, place, mouth, map, realm);
  const on = new Set(floor.map(([u, t]) => key(u, t)));
  const near = new Map<string, number>(); // Abstand (Chebyshev) neben dem Damm
  for (const [u, t] of floor)
    for (let dt = -RIM; dt <= RIM; dt++)
      for (let du = -RIM; du <= RIM; du++) {
        const k = key(u + du, t + dt);
        const d = Math.max(Math.abs(du), Math.abs(dt));
        if (!on.has(k) && d < (near.get(k) ?? Infinity)) near.set(k, d);
      }
  const lava = new Set<string>();
  for (const [k, d] of near) {
    const [u, t] = k.split(',').map(Number) as [number, number];
    const p = gang.at(u, t);
    const side = sideOf(gang, u, t, d, map.get(key(...p)), realm.has(key(...p)));
    if (side) put(p, side);
    if (side === GLUT) lava.add(k);
  }
  for (const [u, t] of floor) {
    const cell: Cell = { ...passage(...gang.at(u, t)), deco: null, region: 'lava', biome: 'lava', ground: 'basalt' };
    const rim = AROUND.some(([du, dt]) => lava.has(key(u + du, t + dt)));
    put(gang.at(u, t), rim ? { ...cell, crust: true } : cell);
  }
}
