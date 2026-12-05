// Aussehen der Dinge der Lava-Welt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“). Aufgabe 1 (Grundriss,
// #96): die runden Steinknubbel am Geländer der Basaltbrücken, dunkel und rund (Sockel, Bauch, Laterne mit Steinhut),
// fest. Ihre Laternen sind blass und gehen erst mit dem Glutstein der Brücke an (Aufgabe 4). Fein: Stein ohne Muster wie
// der Klangstein (`STEIN`). Dazu die Glutfugen im dunklen Krustensaum (`crustDot`, #125 Aufgabe 1) und die einzelnen
// Basaltbrocken an den Orten (`brockenBoxes`). Die Lava selbst zeichnet der Kern als Block-Lava
// (mitwachsen-glut-block.ts), überall gleich. Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { Fine } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import { BASALT, CRUST } from '../../mitwachsen-ground-2d';
import type { Box, DrawDeco } from '../../mitwachsen-view';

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

/** Ist das Feld Lava der Lava-Welt (See, Fluss, Pfütze)? */
export const isGlut = (c: Pick<Cell, 'ground' | 'region'>) => c.ground === 'lava' && c.region === 'lava';

/** Größe einer Glutfuge (Anteil eines Felds): ein Bildpunkt des 8 × 8-Rasters */
export const DOT = 1 / 8;

/**
 * Glutfuge auf dem Krustensaum (x, y): ein kleiner Punkt Honig an einer Fuge des Blocks [quer, nach vorn] als Anteil
 * eines Felds, auf gut jedem dritten Feld, fest je Feld; sonst null. Nur wenige, klein und gedämpft: Er leuchtet nie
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
