// Aussehen der Dinge der Lava-Welt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“). Aufgabe 1 (Grundriss,
// #96): die runden Steinknubbel am Geländer der Basaltbrücken, dunkel und rund (Sockel, Bauch, Kappe), fest. Sie
// leuchten nie offen; ihre Laternen gehen erst mit dem Glutstein der Brücke an (Aufgabe 4). Fein: Stein ohne Muster wie
// der Klangstein (`STEIN`). Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { Fine } from '../../../../lib/games/front';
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
