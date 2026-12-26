// Nur für Tests: Kontrast wie WCAG (relative Luminanz) und wie 2D Quader und Böden zeichnet, für die Tests des Rands
// einer Welt: die Sandberge der Wüste (worlds/sand/mitwachsen-sand-berg.test.ts) und das Riff der Wasserwelt (#235 W2,
// worlds/wasser/mitwachsen-wasser-riff.test.ts) rechnen beide hiermit, eine Rechnung an einer Stelle. Die Töne der Böden kommen aus den Paletten der Blöcke
// (src/lib/voxel/textures.ts), dieselben in 2D und 3D, nicht abgeschrieben.

import { PAL_GRASS, PAL_PATH, PAL_SAND, type Palette } from '../../lib/voxel/textures';

export type Rgb = readonly [number, number, number];
export const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;

/** Relative Luminanz wie WCAG (Farbe als Hex oder schon als RGB) */
export const lum = (hex: string | Rgb) => {
  const [r, g, b] = (typeof hex === 'string' ? rgbOf(hex) : hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as unknown as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Kontrast zweier Farben wie WCAG (1 bis 21) */
export const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Kleinster Kontrast von `hex` gegen alle Töne eines Bodens */
export const least = (hex: string, ground: readonly string[]) => Math.min(...ground.map((g) => contrast(hex, g)));

/** `a` Anteile von `to` in `hex` gemischt */
export const mix = (hex: string, to: string, a: number) =>
  `#${rgbOf(hex)
    .map((v, i) => Math.round(v * (1 - a) + rgbOf(to)[i]! * a))
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;

/** Die Töne eines Blocks zu den Schlüsseln `keys` der Palette */
const tonesOf = (p: Palette, keys: readonly string[]) => keys.map((k) => p[k]![0]![0]);
/** Oberseite der Böden, auf denen man steht: Sand, Gras (oben grün) und Weg, je die drei Töne ihres Blocks */
export const GROUND_TOPS = {
  sand: tonesOf(PAL_SAND, ['D', 'd', 'e']),
  grass: tonesOf(PAL_GRASS, ['G', 'g', 'l']),
  path: tonesOf(PAL_PATH, ['D', 'd', 'e']),
} as const;

/**
 * Wie 2D einen Quader zeichnet (front.ts): oben `box` mit dem Maler 10 % bis 2 % Weiß, ein glattes Stück (`flat`,
 * `ribbon`) 5 % Weiß; die Seiten `box` 14 % bis 30 % Schwarz, `flat` 18 % (je das Hellste zählt)
 */
export const drawnTop = (hex: string, flat = false) => mix(hex, '#ffffff', flat ? 0.05 : 0.1);
export const drawnSide = (hex: string, flat = false) => mix(hex, '#000000', flat ? 0.18 : 0.14);
/** Wie 2D den Boden zeichnet (`frontBlock`: oben 5 % Weiß über den Tönen des Blocks) */
export const drawnGround = (tones: readonly string[]) => tones.map((t) => mix(t, '#ffffff', 0.05));
