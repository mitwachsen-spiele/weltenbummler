// Flugstrecken (Spike der Wolkenwelt, docs/games/wolkenwelt.md, Abschnitt „Spike“) – rein, generisch, läuft im Browser:
// der Feldweg eines Flugs durch Wegpunkte (`flightPath`, die Treppe, die das Bogen-Modul bend.ts glättet), seine Höhe im
// Bild als Funktion des Fortschritts (`flightZ`, `flightTop`) und Kurs und Neigung aus Proben des Kurses (`yawAt`,
// `bankAt`). Die Regeln sehen nur die Felder, Höhe und Bogen kennt nur das Bild. Die Blickrichtung in 2D (`faces`,
// `faceAt`, `wrap`, `PER`) steht in facing.ts. Das frühere Flug-Mittel über den Feldweg (`smoothAt`, `courseAt`,
// `courses`, #65) ist seit #175 Aufgabe D7 entfernt: Alle Flüge fahren auf dem gemeinsamen Bogen-Modul (bend.ts).

import { PER, wrap } from './facing';

export { HYST, PER, axisOf, faceAt, faceFrom, faces, wrap } from './facing';

/** Ein Feld (x, y) */
export type Spot = readonly [x: number, y: number];

/**
 * Feldweg durch die Wegpunkte `points`, in ihrer Reihe: Jedes Feld liegt neben dem vorigen (genau ein Schritt in x oder
 * y, wie zu Fuß), jedes Teilstück folgt der geraden Linie so dicht wie möglich (bei Gleichstand zuerst in x). Das erste
 * Feld steht `hover` Mal zusätzlich am Anfang: So lange steigt der Flug senkrecht auf, ohne vom Fleck zu kommen (aus der
 * Grotte wie ein Aufzug). Ohne Wegpunkte leer
 */
export function flightPath(points: readonly Spot[], hover = 0): [number, number][] {
  const [first, ...rest] = points;
  if (!first) return [];
  const out: [number, number][] = Array.from({ length: Math.max(0, hover) + 1 }, () => [first[0], first[1]]);
  let [x0, y0] = first;
  for (const [tx, ty] of rest) {
    const [dx, dy, sx, sy] = [tx - x0, ty - y0, Math.sign(tx - x0), Math.sign(ty - y0)];
    const off = (x: number, y: number) => Math.abs((x - x0) * dy - (y - y0) * dx); // Abstand zur Linie (mal Länge)
    let [x, y] = [x0, y0];
    while (x !== tx || y !== ty) {
      if (x !== tx && (y === ty || off(x + sx, y) <= off(x, y + sy))) x += sx;
      else y += sy;
      out.push([x, y]);
    }
    [x0, y0] = [tx, ty];
  }
  return out;
}

/**
 * So weit dreht der Kurs im Bild höchstens (Bogenmaß je Feld): Kehrt die Strecke um, wendet er in drei Feldern. Eine
 * Quelle für die Grenze, die der gerade Flug am Wolkentor (`kinked` in worlds/wolken/mitwachsen-flight-way.ts,
 * `SWING / 4` je Viertelfeld) und der Test der Flüge (worlds/wolken/mitwachsen-glide.test.ts) teilen
 */
export const SWING = Math.PI / 3;

/** So hoch wölbt sich der Bogen in der Mitte des Flugs über die Reisehöhe (in Feldhöhen) */
export const ARC = 1;
/** So viele Feldhöhen fliegt es mindestens über dem höchsten Feld unter der Strecke */
export const CLEAR = 2;

/** Reisehöhe eines Flugs: `CLEAR` über der höchsten Höhe `heights` unter der Strecke (ohne Felder: `CLEAR`) */
export const flightTop = (heights: Iterable<number>): number => Math.max(0, ...heights) + CLEAR;

const ease = (t: number) => t * t * (3 - 2 * t);

/**
 * Höhe im Bild bei Fortschritt `pos` (0 … `len`) auf einer Strecke der Länge `len`, immer dieselbe Form: steigen,
 * Bogen, sinken. Vom Boden am Start `from` in den ersten `rise` Feldern sanft hinauf auf die Reisehöhe `top`, dazwischen
 * ein flacher Bogen bis `ARC` darüber, in den letzten `sink` Feldern sanft hinab auf den Boden am Ziel `to`. Sind
 * `rise` und `sink` zusammen länger als die Strecke, teilen sie sie im selben Verhältnis (dann ohne Bogen). Außerhalb
 * von 0 … `len` die Höhe am nächsten Ende; ohne Strecke (`len` 0) `from`
 */
export function flightZ(
  pos: number,
  len: number,
  { from, top, to, rise, sink }: { from: number; top: number; to: number; rise: number; sink: number },
): number {
  if (len <= 0) return from; // keine Strecke: am Boden des Starts
  const p = Math.min(len, Math.max(0, pos));
  const k = rise + sink > len ? len / (rise + sink) : 1;
  const [up, down] = [rise * k, sink * k];
  if (p < up) return from + (top - from) * ease(p / up);
  if (p > len - down) return to + (top - to) * ease((len - p) / down);
  const mid = len - up - down;
  return top + (mid > 0 ? ARC * Math.sin((Math.PI * (p - up)) / mid) : 0);
}

// Kurs und Neigung im Bild eines Flugs (#65, seit #175 D6 aus dem Bogen der Strecke): Die Regeln sehen die Felder unter
// dem Bogen, das Bild liest Kurs und Neigung aus Proben des Kurses längs des Bogens.

/** So weit neigt sich ein Flieger höchstens in die Kurve (Bogenmaß, nur 3D), so stark je Drehung pro Feld */
export const BANK = 0.35;
const LEAN = 0.6;

/**
 * Kurs bei Fortschritt `p` aus Proben des Kurses (`PER` je Feld, aus dem Bogen der Strecke, etwa `glide` in
 * mitwachsen-glide.ts), zwischen den Proben stufenlos; ohne Proben Süden
 */
export function yawAt(c: readonly number[], p: number): number {
  const s = Math.max(0, Math.min(c.length - 1, p * PER));
  const i = Math.floor(s);
  const [a, b] = [c[i], c[Math.min(i + 1, c.length - 1)]];
  if (a === undefined || b === undefined) return Math.PI / 2;
  return wrap(a + wrap(b - a) * (s - i));
}

/** Neigung in die Kurve bei Fortschritt `p` (Bogenmaß, positiv in eine Rechtskurve), höchstens `BANK` */
export function bankAt(c: readonly number[], p: number): number {
  const len = Math.max(0, (c.length - 1) / PER);
  const [a, b] = [Math.max(0, p - 0.5), Math.min(len, p + 0.5)];
  if (b - a <= 0) return 0;
  const turn = wrap(yawAt(c, b) - yawAt(c, a)) / (b - a);
  return Math.max(-BANK, Math.min(BANK, turn * LEAN));
}
