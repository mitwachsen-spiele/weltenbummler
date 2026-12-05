// Feinere Lava (#96, Aufgabe 16): Die Lava der Lava-Welt ist kein Flickenteppich aus Feldern in Gelb, Orange und Vanille
// mehr, sondern fließt wie Honig. Rein gerechnet, gleich für 2D und 3D: ein weiches Muster aus Gelb mit Adern in Orange
// und Glanz in Vanille, das sich alle `HONEY_PER` Felder wiederholt (`honeyLevel`, `honeyRgb`), langsam weiterfließt
// (`flowAt`, bei reduzierter Bewegung steht es), zum Ufer hin weich in tieferes Orange übergeht (`rimOf` über den
// Abstand zum Ufer aus lib/games/shore.ts) und an den inneren Ecken des Ufers runde Bögen aus Kruste bekommt
// (`glutShore`). Kein Rot: Jede Farbe liegt zwischen den Farben der Glut bzw. der abgekühlten Herdplatte.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { hash } from '../../../../lib/games/rng';
import { fillets, localFillets, shoreDistance, type Around, type Fillet } from '../../../../lib/games/shore';
import type { Cell, World } from '../../mitwachsen-world';
import { isGlut } from './mitwachsen-lava-look';

/** Farben der Lava bei einem Abkühlen (`glutPalette`) */
export type Glut = { orange: string; yellow: string; glint: string };
export type Rgb = readonly [number, number, number];

/** So viele Felder lang ist das Muster, dann wiederholt es sich (in beiden Richtungen) */
export const HONEY_PER = 4;
/** Gitter des Musters je Wiederholung: grob (Adern) und fein (kleine Wellen) */
const COARSE = 6;
const FINE = 16;
/** So weit (in Feldern) reicht der weiche Übergang zum Ufer */
export const RIM = 0.45;
/** So stark wird die Lava am Ufer orange (0 … 1) */
const RIM_K = 0.8;
/** Tempo des Fließens in Feldern je Sekunde (quer, vom Tor weg): langsam wie Honig */
export const FLOW = [0.05, 0.035] as const;

const smooth = (t: number) => t * t * (3 - 2 * t);
const wrap = (i: number, n: number) => ((i % n) + n) % n;

/** Wertrauschen, das sich alle `n` Gitterpunkte wiederholt (u, v in Gitterpunkten) */
function periodic(salt: number, u: number, v: number, n: number): number {
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [fu, fv] = [smooth(u - i), smooth(v - j)];
  const at = (a: number, b: number) => hash(salt, wrap(a, n), wrap(b, n)) / 4294967296;
  const top = at(i, j) + (at(i + 1, j) - at(i, j)) * fu;
  const bottom = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * fu;
  return top + (bottom - top) * fv;
}

/**
 * Wert des Honigmusters an der Stelle (x, y) in Feldern (0 … 1): weiche Adern und kleine Wellen, wiederholt sich alle
 * `HONEY_PER` Felder, ohne Naht
 */
export function honeyLevel(x: number, y: number): number {
  const [u, v] = [x / HONEY_PER, y / HONEY_PER];
  const a = periodic(96, u * COARSE, v * COARSE, COARSE);
  const b = periodic(97, u * FINE, v * FINE, FINE);
  return Math.min(1, Math.max(0, a * 0.72 + b * 0.28));
}

const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * k) as unknown as Rgb;

/** Unter diesem Wert eine Ader in Orange (höchstens `VEIN_K` Orange), darüber Gelb, ab `GLOSS` Glanz in Vanille */
const VEIN = 0.3;
const VEIN_K = 0.7;
const GLOSS = 0.62;

/**
 * Farbe des Honigs zum Wert `level` (0 … 1): unten Adern in Orange, meist Gelb, oben ein Glanz in Vanille; weich
 * dazwischen
 */
export function honeyRgb(level: number, g: Glut): Rgb {
  const [o, y, v] = [rgbOf(g.orange), rgbOf(g.yellow), rgbOf(g.glint)];
  if (level < VEIN) return mix(y, o, VEIN_K * (1 - smooth(Math.max(0, level - 0.12) / (VEIN - 0.12))));
  if (level < GLOSS) return y;
  return mix(y, v, smooth(Math.min(1, (level - GLOSS) / 0.16)));
}

/** Wie orange die Lava im Abstand `d` (Felder) zum Ufer ist: am Ufer am meisten, ab `RIM` gar nicht */
export const rimOf = (d: number) => RIM_K * (1 - smooth(Math.min(1, Math.max(0, d) / RIM)));

/** Farbe der Lava an der Stelle (x, y) mit dem Abstand `d` zum Ufer: Honig, zum Ufer weich in Orange */
export const glutRgb = (x: number, y: number, d: number, g: Glut): Rgb =>
  mix(honeyRgb(honeyLevel(x, y), g), rgbOf(g.orange), rimOf(d));

/**
 * Wie weit das Muster zur Zeit `now` (ms) geflossen ist, in Feldern (quer, vom Tor weg; je in [0, `HONEY_PER`)): langsam
 * und stetig; bei reduzierter Bewegung steht es
 */
export function flowAt(now: number, reduced: boolean): readonly [number, number] {
  if (reduced) return [0, 0];
  const s = now / 1000;
  return [wrap(s * FLOW[0], HONEY_PER), wrap(s * FLOW[1], HONEY_PER)];
}

/* ---------- Ufer ---------- */

/** Ist das Feld Lava (gleich welcher Gegend: auch die Lava draußen ist kein Rand) */
const lavaAt = (c: Pick<Cell, 'ground'>) => c.ground === 'lava';

/**
 * Nachbarn eines Lavafelds: offen ist Lava; Rand, an dem eine Ecke rund gefüllt wird, ist fester Boden mit Höhe (nicht
 * Wasser, Himmel oder Lava), gleich bei gleichem Boden und gleicher Höhe
 */
export function aroundOf(world: Pick<World, 'cell'>, x: number, y: number): Around {
  return {
    open: (dx, dy) => lavaAt(world.cell(x + dx, y + dy)),
    rim: (dx, dy) => {
      const n = world.cell(x + dx, y + dy);
      return n.ground === 'lava' || n.ground === 'water' || n.ground === 'sky' || n.h < 1 ? null : `${n.ground}:${n.h}`;
    },
  };
}

/** Ufer eines Lavafelds der Lava-Welt: Nachbarn, gefüllte Ecken (Lagen in der Welt); sonst null */
export type GlutShore = { around: Around; fillets: readonly Fillet[] };
export function glutShore(world: Pick<World, 'cell'>, x: number, y: number): GlutShore | null {
  if (!isGlut(world.cell(x, y))) return null;
  const around = aroundOf(world, x, y);
  return { around, fillets: fillets(x, y, around) };
}

/**
 * Farben eines Lavafelds als Gitter von (n + 1) × (n + 1) Punkten, Zeile für Zeile von hinten (y) nach vorn, je Zeile
 * von links: Honig an der Stelle, zum Ufer und zu den runden Ecken weich in Orange (für die Ecken in 3D)
 */
export function glutGrid(shore: GlutShore, x: number, y: number, n: number, g: Glut): Rgb[] {
  const fs = localFillets(shore.fillets, x, y);
  const out: Rgb[] = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const [u, v] = [i / n, j / n];
      out.push(glutRgb(x + u, y + v, shoreDistance(u, v, shore.around.open, fs), g));
    }
  return out;
}

/* ---------- Bilder ---------- */

/**
 * Honig als Bild: `HONEY_PER` × `HONEY_PER` Felder, je `px` Bildpunkte, `times` mal in jeder Richtung hintereinander
 * (zweimal: Jedes Feld samt Fließen lässt sich als Ausschnitt nehmen, ohne über den Rand zu laufen). RGBA, Zeile für Zeile
 */
export function honeyPixels(g: Glut, px: number, times = 1): Uint8ClampedArray {
  const size = HONEY_PER * px;
  const tile: Rgb[] = [];
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) tile.push(honeyRgb(honeyLevel((i + 0.5) / px, (j + 0.5) / px), g));
  const n = times * size;
  const out = new Uint8ClampedArray(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const c = tile[(j % size) * size + (i % size)]!;
      out.set([Math.round(c[0]), Math.round(c[1]), Math.round(c[2]), 255], (j * n + i) * 4);
    }
  return out;
}

/**
 * Wellen für 3D (`View3D.flow`): Grauwerte knapp unter Weiß (0,86 … 1) aus dem feinen Teil des Musters, `size` ×
 * `size`, wiederholt sich ohne Naht; über die Farbe der Lava gelegt und langsam verschoben. So dunkelt es höchstens
 * leicht ab und tönt nie (kein Rot)
 */
export function ripplePixels(size: number): Uint8Array {
  const out = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const w = periodic(98, (i / size) * 8, (j / size) * 8, 8);
      const k = Math.round(255 * (0.86 + 0.14 * w));
      out.set([k, k, k, 255], (j * size + i) * 4);
    }
  return out;
}

/** Schlüssel der Nachbarn eines Lavafelds (welche der acht Lava sind, welche Ecken gefüllt), für Bilder je Ufer */
export function shoreKey(shore: GlutShore): string {
  let k = '';
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) if (dx || dy) k += shore.around.open(dx, dy) ? '1' : '0';
  return `${k}:${shore.fillets.map((f) => f.s.join('')).join(',')}`;
}

/**
 * Weicher Rand als Bild über dem Honig eines Felds (2D): `px` × `px`, in der Farbe `rgb`, deckend nach `rimOf` über den
 * Abstand zum Ufer. RGBA
 */
export function rimPixels(shore: GlutShore, x: number, y: number, rgb: Rgb, px: number): Uint8ClampedArray {
  const fs = localFillets(shore.fillets, x, y);
  const out = new Uint8ClampedArray(px * px * 4);
  for (let j = 0; j < px; j++)
    for (let i = 0; i < px; i++) {
      const d = shoreDistance((i + 0.5) / px, (j + 0.5) / px, shore.around.open, fs);
      out.set(
        [Math.round(rgb[0]), Math.round(rgb[1]), Math.round(rgb[2]), Math.round(255 * rimOf(d))],
        (j * px + i) * 4,
      );
    }
  return out;
}

export { rgbOf };
