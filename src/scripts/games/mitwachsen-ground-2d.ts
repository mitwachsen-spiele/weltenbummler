// Böden der Welten hinter den Toren in der 2D-Ansicht (Schnee, Eis, Basalt, Höhle, Grotte, Wolken, Moos, Ockergras) als einfache Blöcke in
// ihren Farben, dazu die Eisklippen der Eis-Welt und ihr Schneebett. Die Eis-Welt bringt ihre übrigen Farben mit ihrem
// Welt-Paket (`ICE_COLORS` in src/data/games/worlds/eis/mitwachsen-ice-colors.ts); Klippen und Schneebett braucht der
// Kern auch, solange das Paket lädt (dann steht hinter dem Gang des Eistors eine Eisklippe), darum stehen sie hier.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt Gletscherkessel, „Bild“)

import { RAINBOW_SOFT } from '../../data/games/mitwachsen-wolken';
import type { Cell } from './mitwachsen-world';

type Colors = readonly [string, string]; // Seite, Oberseite

/** Rahmen des Schneebetts der Eis-Welt (wie `ICE_COLORS.snow` im Welt-Paket, gleich gehalten durch den Test) */
export const BED_SNOW: Colors = ['#d5e4f0', '#f6f9fc'];
/** Eis (wie `ICE_COLORS.ice` im Welt-Paket, gleich gehalten durch den Test) und Schnee obenauf */
const ICE: Colors = ['#9fd6ef', '#d4f1ff'];
const SNOW_TOP = '#f4f8fb';
/**
 * Ockergras der Lava-Welt (Dampftal, Wiese am Kachelofen-Bett; #96, Nachtrag „Lücken aus der Abnahme“): Seite warme
 * Erde, oben Ocker, olivgrüne Moospolster (`moss`, im Bau als `color` auf einzelne Felder gelegt); nie Lila wie das Moos
 * der Pilzwelt. Dieselben Farben auf der Karte und in 3D (worlds/lava/view-3d.ts)
 */
export const OCHRE = { side: '#7a5636', top: '#c9a04a', moss: '#7d8a3a' } as const;
/**
 * Krustensaum der Lava-Welt (`Cell.crust`, #96 Aufgabe 18 „Rand sichtbar“): dunkler Basalt (`side`) mit hellem, abgetretenem
 * Stein obenauf (`top`), wie eine Bordsteinkante. In 2D liegt der helle Stein etwas kleiner auf dem dunklen Block, so
 * rahmt ihn eine feine dunkle Fuge (`crustBox`, worlds/lava/mitwachsen-lava-look.ts); in 3D (worlds/lava/view-3d.ts)
 * ebenso (`Ground.inlay`), die Seiten zur Lava dunkel; auf der Karte hell mit dunkler Fuge zur Lava (`crustEdges` in
 * mitwachsen-map.ts). An die Lava stößt nie der helle Stein. Gemessen: hell gegen den Basaltboden 6,4 : 1, dunkel gegen
 * die Lava mindestens 3,7 : 1 (auch in der Herdplatten-Nacht), hell gegen dunkel 8,3 : 1; neutrales Grau, kaum Farbe
 * (Buntheit 2), damit er sich auch vom hellsten Funkeln der Lava (#ffe9a8) klar abhebt; er glüht nie.
 * Geprüft in worlds/lava/mitwachsen-lava-fill.test.ts
 */
export const CRUST = { side: '#2e2824', top: '#c4c4c0' } as const;
const FLAT: Partial<Record<Cell['ground'], Colors>> = {
  snow: ['#cfd8de', SNOW_TOP],
  ice: ICE,
  basalt: ['#2a2b30', '#3a3b42'],
  cave: ['#2a2c33', '#3c3f47'],
  cloud: ['#e6eef7', '#ffffff'],
  moss: ['#6a4a3a', '#8a76cc'],
  ochre: [OCHRE.side, OCHRE.top],
  grotto: ['#b4aecb', '#cfc9e0'], // Kristallgrotte: zart lila getöntes Grau wie die Schichten am Höhlentor
};
/** Gefärbtes Eis der Eis-Welt: Klippen und Eisfall, auf dem Boden die Stufen des Eisbergs (`color`) */
const iceWall = (c: Cell) => c.biome === 'eis' && (c.region === 'border' || (c.ground === 'ice' && !!c.color));

/**
 * Farben eines Bodens hinter den Toren, sonst undefined (Gras, Sand, Weg, Stein zeichnet die Ansicht mit Texturen). Eine
 * Eisklippe hat Eis an der Seite und Schnee obenauf; eine Regenbogenbrücke der Wolkenwelt ihr Band (`color`) obenauf; eine gefärbte (`color`: der Eisfall am Talende, die Stufen des
 * Eisbergs) Seiten in ihrer Farbe und glattes Eis obenauf.
 */
export const flatColors = (c: Cell): Colors | undefined =>
  c.crust
    ? [CRUST.side, CRUST.side] // Krustensaum der Lava-Welt: dunkler Block, den hellen Stein legt das Paket darauf
    : iceWall(c)
      ? c.color
        ? [c.color, ICE[1]]
        : [ICE[0], SNOW_TOP]
      : c.ground === 'rainbow'
        ? [FLAT.cloud![0], c.color ?? RAINBOW_SOFT[0]] // Regenbogenbrücke: ihr Band obenauf, Seiten aus Wolke
        : c.ground === 'ochre'
          ? [OCHRE.side, c.color ?? OCHRE.top] // Ockergras, ein Moospolster obenauf in Oliv
          : FLAT[c.ground];
