// Rahmen des Eingangs der Pyramide (#217 Aufgabe 11c) – rein, ohne DOM: Der Eingang wird einmal in eigenen Maßen gebaut
// (`r` nach rechts, wie ein Kind vor der Tür es sieht, `f` von der Vorderseite des Steinflügels in die Pyramide hinein,
// `z` über dem Sand) und je Welt in Felder der Karte gelegt. So steht Sekhmet in jeder Lage der Wüste links der Treppe
// (die Abbildung des Grundrisses spiegelt in zwei der vier Lagen, `sandField`; dieser Rahmen nie). Teil des Welt-Pakets
// der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramidenplatte und Eingang)

import type { Fine, Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { pyramidOf } from './mitwachsen-sand-fackeln';

/** Ein Quader in den Maßen des Eingangs: [r, f, z, Breite (r), Tiefe (f), Höhe, Seite, Oberseite, Feinheit, Laub?] */
export type Local = readonly [number, number, number, number, number, number, string, string, Fine?, 'see'?];

/**
 * Lage des Eingangs in einer Welt: Ursprung `o` (Mitte der Vorderseite des Steinflügels, Felder in Bruchteilen),
 * Richtungen `R` (rechts, wie das Kind es sieht) und `F` (in die Pyramide, gleich `out` des Sandtors), Höhe des Sands
 * `h` (die der Türnische)
 */
export type Frame = { o: readonly [number, number]; R: Point; F: Point; h: number };

/** Lage in einer gedachten Welt mit der Tür nach Süden (die Postkarte in 2D sieht den Eingang von vorn) */
export const FRONT_FRAME: Frame = { o: [0, 0], R: [1, 0], F: [0, -1], h: 0 };

const frames = new WeakMap<World, Frame | null>();
/** Rahmen des Eingangs in dieser Welt (je Welt einmal), null ohne Pyramide */
export function frameOf(world: World): Frame | null {
  const known = frames.get(world);
  if (known !== undefined) return known;
  const pyr = pyramidOf(world);
  const [a, b] = pyr?.door ?? [];
  let out: Frame | null = null;
  if (pyr && a && b) {
    const F: Point = [-pyr.face[0], -pyr.face[1]];
    // Mitte zwischen den beiden Feldern der Tür, an ihrer Seite zur Nische
    const o = [(a[0] + b[0]) / 2 + 0.5 - F[0] * 0.5, (a[1] + b[1]) / 2 + 0.5 - F[1] * 0.5] as const;
    out = { o, R: [-F[1], F[0]], F, h: world.cell(...pyr.niche[0]!).h };
  }
  frames.set(world, out);
  return out;
}

/** Punkt (r, f) des Eingangs in Feldern der Karte (Bruchteile) */
export const toMap = (fr: Frame, r: number, f: number): [number, number] => [
  fr.o[0] + fr.R[0] * r + fr.F[0] * f,
  fr.o[1] + fr.R[1] * r + fr.F[1] * f,
];

/** Feld der Karte, in dem (r, f) liegt */
export const cellAt = (fr: Frame, r: number, f: number): Point => {
  const [x, y] = toMap(fr, r, f);
  return [Math.floor(x + 1e-9), Math.floor(y + 1e-9)];
};

/** Rechteck [x, y, Breite, Tiefe] der Karte zu einem Rechteck des Eingangs */
function rectOf(fr: Frame, r: number, f: number, w: number, d: number) {
  const [x0, y0] = toMap(fr, r, f);
  const [x1, y1] = toMap(fr, r + w, f + d);
  return [Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)] as const;
}

/** Quader des Eingangs als Quader der Karte (auf der Höhe des Sands) */
export function boxOf(fr: Frame, q: Local): Box {
  const [r, f, z, w, d, h, side, top, fine, kind] = q;
  const [x, y, bw, bd] = rectOf(fr, r, f, w, d);
  return [x, y, fr.h + z, bw, bd, h, side, top, kind, fine];
}

/**
 * Quader der Karte in Stücke je Reihe (2D zeichnet je Reihe, die Vorderkante zählt; 3D braucht sie je Feld): an jeder
 * ganzen Reihe geteilt
 */
export function byRows(b: Box): Box[] {
  const [x, y, z, w, d, ...rest] = b;
  const out: Box[] = [];
  for (let y0 = y; y0 < y + d - 1e-6;) {
    const y1 = Math.min(y + d, Math.floor(y0 + 1e-6) + 1);
    out.push([x, y0, z, w, y1 - y0, ...rest] as Box);
    y0 = y1;
  }
  return out;
}

/**
 * Teil eines Körpers in den Maßen des Eingangs, relativ zu seinem Anker (r, f wie dort, z über dem Anker), als Teil
 * eines Körpers mit Blick nach Norden (wie `mp` in mitwachsen-sand-pyramide-look.ts: Felder der Karte relativ zum Anker)
 */
export function partOf(fr: Frame, q: Local): Part {
  const [r, f, z, w, d, h, side, top, fine] = q;
  const [x0, y0] = [fr.R[0] * r + fr.F[0] * f, fr.R[1] * r + fr.F[1] * f];
  const [x1, y1] = [fr.R[0] * (r + w) + fr.F[0] * (f + d), fr.R[1] * (r + w) + fr.F[1] * (f + d)];
  const [x, y, bw, bd] = [Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)];
  return [-(y + bd), x, z, bd, bw, h, side, top, undefined, fine]; // wie `mp` in mitwachsen-sand-pyramide-look.ts
}
