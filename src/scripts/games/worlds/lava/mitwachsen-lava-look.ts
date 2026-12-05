// Aussehen der Dinge der Lava-Welt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“). Aufgabe 1 (Grundriss,
// #96): die runden Steinknubbel am Geländer der Basaltbrücken, dunkel und rund (Sockel, Bauch, Laterne mit Steinhut),
// fest. Ihre Laternen sind blass und gehen erst mit dem Glutstein der Brücke an (Aufgabe 4). Fein: Stein ohne Muster wie
// der Klangstein (`STEIN`). Dazu die Lava selbst wie Honig (`glutTop`, `glutBox`): Orange und Gelb mit Glanz in Vanille,
// nie das dunkle Rost der Lava draußen (Plan, „Farben und Licht“). Rein (ohne DOM und Three.js), Teil des Welt-Pakets
// der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { Fine } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import { CRUST } from '../../mitwachsen-ground-2d';
import type { Box } from '../../mitwachsen-view';
import { glutPalette } from './mitwachsen-lava-wetter-look';

/** Farben der Lava: Seiten, Honig und Glanz */
type Glut = { orange: string; yellow: string; glint: string };

const STEIN: Fine = {};

/** Laterne oben auf einem Knubbel: Glas aus (blass) oder an (Vanille und Honig, weicher Schein); darüber ein Steinhut */
export const LANTERN = { at: 0.32, w: 0.36, z: 0.42, h: 0.14 } as const;
const SCHEIN: Fine = { halo: true };

/**
 * Steinknubbel des Geländers auf dem Feld (x, y): breiter Sockel, runder Bauch, darauf eine Laterne mit Steinhut, ringsum
 * Luft. `lit`: Der Glutstein der Brücke ist angeschaltet, die Laterne leuchtet (Aufgabe 4); sonst blass
 */
export function knobBoxes(c: Cell, x: number, y: number, lit = false): Box[] {
  const [side, top] = C.knob;
  const h = c.h;
  const [gs, gt] = lit ? C.lantern.on : C.lantern.off;
  const { at, w, z, h: lh } = LANTERN;
  return [
    [x + 0.24, y + 0.24, h, 0.52, 0.52, 0.12, C.shade, side, undefined, STEIN],
    [x + 0.18, y + 0.18, h + 0.12, 0.64, 0.64, 0.3, side, top, undefined, STEIN],
    [x + at, y + at, h + z, w, w, lh, gs, gt, undefined, lit ? SCHEIN : STEIN],
    [x + 0.34, y + 0.34, h + z + lh, 0.32, 0.32, 0.05, side, top, undefined, STEIN],
  ];
}

/** Ist das Feld Lava der Lava-Welt (See, Fluss, Pfütze)? Die Lava draußen in der Landschaft bleibt, wie sie ist */
export const isGlut = (c: Pick<Cell, 'ground' | 'region'>) => c.ground === 'lava' && c.region === 'lava';

/**
 * Oberseite der Lava auf dem Feld (x, y) wie Honig: meist Gelb, jedes vierte Feld Orange, jedes elfte ein Glanz in
 * Vanille (fest je Feld, flackert nicht)
 */
export function glutTop(x: number, y: number, g: Glut = C.glut): string {
  const n = hash(96, x, y) % 44;
  return n < 4 ? g.glint : n < 15 ? g.orange : g.yellow;
}

/**
 * Lava der Lava-Welt auf dem Feld (x, y) als flacher Block eine Stufe unter dem Saum (wie die Lava des Kerns), sonst
 * null; `cool` (0 … 1, Aufgabe 9): zur Bettzeit und nachts dunkler wie eine ausgeschaltete Herdplatte
 */
export function glutBox(c: Cell, x: number, y: number, cool = 0): Box | null {
  if (!isGlut(c)) return null;
  const g = glutPalette(cool);
  return [x, y, 0, 1, 1, 0.6, g.orange, glutTop(x, y, g)];
}

/** Breite der dunklen Fuge um den hellen Stein des Krustensaums in 2D (Anteil eines Felds) */
export const CRUST_SEAM = 0.09;

/**
 * Heller, abgetretener Stein des Krustensaums in 2D (Aufgabe 18 „Rand sichtbar“): etwas kleiner flach auf dem dunklen
 * Block (`flatColors`), so rahmt ihn ringsum eine feine dunkle Fuge, wie Bordsteine in einer Reihe; sonst null. Er
 * leuchtet nie
 */
export function crustBox(c: Cell, x: number, y: number): Box | null {
  if (!c.crust) return null;
  const s = CRUST_SEAM;
  return [x + s, y + s, c.h, 1 - 2 * s, 1 - 2 * s, 0.02, CRUST.side, CRUST.top];
}
