// Aussehen der Dinge der Lava-Welt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“). Aufgabe 1 (Grundriss,
// #96): die runden Steinknubbel am Geländer der Basaltbrücken, dunkel und rund (Sockel, Bauch, Kappe), fest. Sie
// leuchten nie offen; ihre Laternen gehen erst mit dem Glutstein der Brücke an (Aufgabe 4). Fein: Stein ohne Muster wie
// der Klangstein (`STEIN`). Dazu die Lava selbst wie Honig (`glutTop`, `glutBox`): Orange und Gelb mit Glanz in Vanille,
// nie das dunkle Rost der Lava draußen (Plan, „Farben und Licht“). Rein (ohne DOM und Three.js), Teil des Welt-Pakets
// der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { Fine } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';

const STEIN: Fine = {};

/** Steinknubbel des Geländers auf dem Feld (x, y): breiter Sockel, runder Bauch, kleine Kappe, ringsum Luft */
export function knobBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.knob;
  const h = c.h;
  return [
    [x + 0.24, y + 0.24, h, 0.52, 0.52, 0.12, C.shade, side, undefined, STEIN],
    [x + 0.18, y + 0.18, h + 0.12, 0.64, 0.64, 0.3, side, top, undefined, STEIN],
    [x + 0.3, y + 0.3, h + 0.42, 0.4, 0.4, 0.1, side, top, undefined, STEIN],
  ];
}

/** Dinge der Lava-Welt je Deko-Art, sonst null */
export function lavaBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  return c.deco === 'lavaknob' ? knobBoxes(c, x, y) : null;
}

/** Ist das Feld Lava der Lava-Welt (See, Fluss, Pfütze)? Die Lava draußen in der Landschaft bleibt, wie sie ist */
export const isGlut = (c: Pick<Cell, 'ground' | 'region'>) => c.ground === 'lava' && c.region === 'lava';

/**
 * Oberseite der Lava auf dem Feld (x, y) wie Honig: meist Gelb, jedes vierte Feld Orange, jedes elfte ein Glanz in
 * Vanille (fest je Feld, flackert nicht)
 */
export function glutTop(x: number, y: number): string {
  const n = hash(96, x, y) % 44;
  return n < 4 ? C.glut.glint : n < 15 ? C.glut.orange : C.glut.yellow;
}

/** Lava der Lava-Welt auf dem Feld (x, y) als flacher Block eine Stufe unter dem Saum (wie die Lava des Kerns), sonst null */
export function glutBox(c: Cell, x: number, y: number): Box | null {
  return isGlut(c) ? [x, y, 0, 1, 1, 0.6, C.glut.orange, glutTop(x, y)] : null;
}
