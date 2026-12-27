// Kleine Helfer für die Körper der Orte der Wasserwelt (#235 W6): Stillstand, Bögen, Quader und gemerkte Modelle –
// rein, ohne DOM und Three.js. Gebraucht von mitwachsen-wasser-orte-bild.ts und seinen Teilen (Leuchtturm, Wasserfall,
// Flaschenpost). Teil des Welt-Pakets der Wasserwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Orte)

import type { Part } from '../../../../lib/games/front';
import type { RideAt } from '../../mitwachsen-ride-view';
/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
export const still = (at: RideAt) => at.reduced || !!at.calm;
/** Ein Bogen hinauf und zurück (0 … 1 … 0) */
export const arc = (p: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, p)));
const clamp01 = (p: number) => Math.max(0, Math.min(1, p));
export const ease = (p: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(p));

const memo = new Map<string, readonly Part[]>();
/** Teile je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
export const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/** Ein Quader in einer Farbe (Seite gleich Oberseite) */
export const cube = (f: number, r: number, z: number, l: number, w: number, h: number, color: string): Part => [
  f,
  r,
  z,
  l,
  w,
  h,
  color,
  color,
];
/** Teile eines Modells verkleinert (ohne Bänder: die bräuchten ihre Ecken mit) */
export const scaled = (parts: readonly Part[], s: number, dz = 0): Part[] =>
  parts
    .filter((p) => p[10] === undefined)
    .map(([f, r, z, l, w, h, ...rest]) => [f * s, r * s, z * s + dz, l * s, w * s, h * s, ...rest] as unknown as Part);
