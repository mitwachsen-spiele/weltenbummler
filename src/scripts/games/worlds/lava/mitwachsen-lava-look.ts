// Aussehen der Dinge der Lava-Welt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“): die Glutfugen im dunklen
// Krustensaum (`crustDot`, #125 Aufgabe 1) und die einzelnen Basaltbrocken an den Orten (`brockenBoxes`). Fein: Stein
// ohne Muster wie der Klangstein (`STEIN`). Die Basaltbrücken mit ihren Knubbeln gibt es seit dem Krater nicht mehr
// (#125 Aufgabe 2). Die Lava selbst zeichnet der Kern als Block-Lava
// (mitwachsen-glut-block.ts), überall gleich. Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { Fine } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import type { Cell } from '../../mitwachsen-cell';
import { BASALT, CRUST } from '../../mitwachsen-ground-2d';
import type { Box, DrawDeco } from '../../mitwachsen-view';

const STEIN: Fine = {};

/** Ist das Feld Lava der Lava-Welt (See, Rand, Pfütze)? */
export const isGlut = (c: Pick<Cell, 'ground' | 'region'>) => c.ground === 'lava' && c.region === 'lava';

/** Größe einer Glutfuge (Anteil eines Felds): ein Bildpunkt des 8 × 8-Rasters */
export const DOT = 1 / 8;

/**
 * Glutfuge auf dem Krustensaum (x, y): ein kleiner glühend roter Riss (seit #137 Aufgabe 3, vorher ein Punkt Honig) an
 * einer Fuge des Blocks [quer, nach vorn] als Anteil eines Felds, auf gut jedem dritten Feld, fest je Feld; sonst null.
 * Nur wenige und klein, dunkler als jede Lava: So bleibt die Lava das Hellste
 */
export function crustDot(x: number, y: number): readonly [number, number] | null {
  const n = hash(125, x, y, 7);
  if (n % 3) return null;
  const i = 1 + ((n >>> 4) % 6);
  return (n >>> 8) % 2 ? [i * DOT, 3 * DOT] : [4 * DOT, i * DOT]; // auf der waagrechten oder der senkrechten Fuge
}

/** Glutfuge eines Krustenfelds in 2D als flacher Quader auf der Kruste, sonst null */
export function crustBox(c: Cell, x: number, y: number): Box | null {
  const dot = c.crust ? crustDot(x, y) : null;
  if (!dot) return null;
  return [x + dot[0], y + dot[1], c.h, DOT, DOT, 0.02, CRUST.fuge, CRUST.fuge];
}

/**
 * Basaltbrocken (`brocken`, #125 Aufgabe 1, Ufer C): ein runder, fester Stein am Ufer an einem Ort, aus drei
 * Quadern übereinander, unten breit, oben schmal, im Schokobraun des Bodens mit dunklem Fuß; damit sich eine Stelle
 * wiedererkennen lässt („der See mit den großen Steinen“). Höhe je Feld fest (ein oder fast zwei Blöcke)
 */
export function brockenBoxes(c: Cell, x: number, y: number): Box[] {
  const tall = hash(125, x, y, 9) % 2 ? 0.35 : 0;
  const h = c.h;
  return [
    [x + 0.1, y + 0.12, h, 0.8, 0.76, 0.42, CRUST.top, BASALT.side, undefined, STEIN],
    [x + 0.18, y + 0.2, h + 0.42, 0.64, 0.6, 0.3 + tall, BASALT.side, BASALT.top, undefined, STEIN],
    [x + 0.3, y + 0.3, h + 0.72 + tall, 0.4, 0.38, 0.16, BASALT.side, BASALT.fleck, undefined, STEIN],
  ];
}

/** Basaltbrocken an einem Ort für die Ansichten (Haken `drawDeco`) */
export const brocken: DrawDeco = (_world, c, x, y) => (c.deco === 'brocken' ? brockenBoxes(c, x, y) : null);
