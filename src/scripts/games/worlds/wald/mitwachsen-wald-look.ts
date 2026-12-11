// Aussehen der Dinge der Wald-Welt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). Aufgabe 1
// (Grundriss, #147): Stamm und Wurzeln des Riesenbaums und der Wurzelbogen (Rinde), die Rinde des hohlen Baumfußes am
// Waldbett, Trittsteine mit Moos, der Biberdamm aus Ästen und das Tannendickicht am Rand (dunkle Tannen mit hellem
// Moossaum, Platzhalter bis Aufgabe 2). Jedes Ding bleibt in seinem Feld; nichts ist rot. Rein (ohne DOM und Three.js),
// Teil des Welt-Pakets der Wald-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { Fine } from '../../../../lib/games/front';
import { WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';

const RINDE: Fine = { skin: 'rinde' };
const NADEL: Fine = { skin: 'nadel' };
const HOLZ: Fine = { skin: 'holz' };
const STEIN: Fine = {};

/** So hoch ragt der Stamm des Riesenbaums über seinen Hügel (die Krone kommt mit Aufgabe 3) */
export const TRUNK_H = 5;

/** Ein Feld Stamm des Riesenbaums: Rinde bis `TRUNK_H` hoch, an seinem Fuß eine dunkle Fuge */
function trunkBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.bark;
  return [
    [x, y, c.h, 1, 1, 0.2, C.seam, side, undefined, RINDE],
    [x, y, c.h + 0.2, 1, 1, TRUNK_H - 0.2, side, top, undefined, RINDE],
  ];
}

/** Eine Wurzel: flacher Rindenbuckel, in der Mitte am höchsten */
function rootBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.bark;
  return [
    [x + 0.05, y + 0.05, c.h, 0.9, 0.9, 0.35, side, top, undefined, RINDE],
    [x + 0.2, y + 0.2, c.h + 0.35, 0.6, 0.6, 0.25, side, top, undefined, RINDE],
  ];
}

/** Wurzelbogen: die Wurzel hebt sich vom Boden, ein Bogen aus Rinde hoch über dem Durchgang (begehbar darunter) */
function archBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.bark;
  return [[x, y + 0.3, c.h + 1.6, 1, 0.4, 0.35, side, top, 'see', RINDE]];
}

/** Rinde des hohlen Baumfußes: eine hohe Wand aus Rinde, oben mit Moos */
function footBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.bark;
  return [
    [x, y, c.h, 1, 1, 2.2, side, top, undefined, RINDE],
    [x + 0.1, y + 0.1, c.h + 2.2, 0.8, 0.8, 0.15, C.moss, C.moss, undefined, STEIN],
  ];
}

/** Trittstein: ein flacher grauer Stein mit Moos, knapp über dem Wasser */
function stoneBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.stone;
  return [
    [x + 0.1, y + 0.1, c.h - 0.1, 0.8, 0.8, 0.12, side, top, undefined, STEIN],
    [x + 0.3, y + 0.2, c.h + 0.02, 0.3, 0.25, 0.04, C.moss, C.moss, undefined, STEIN],
  ];
}

/** Biberdamm: drei Äste quer, dazwischen Zweige */
function damBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.log;
  return [0, 1, 2].map((i): Box => [x, y + 0.1 + i * 0.3, c.h - 0.05, 1, 0.22, 0.12, side, top, undefined, HOLZ]);
}

/** Tannendickicht am Rand: dunkle Tanne aus zwei Stufen auf hellem Moossaum (Platzhalter bis Aufgabe 2) */
function thicketBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.thicket;
  return [
    [x, y, c.h, 1, 1, 0.1, C.mossSeam, C.mossSeam, undefined, STEIN],
    [x, y, c.h + 0.1, 1, 1, 1.4, side, top, undefined, NADEL],
    [x + 0.2, y + 0.2, c.h + 1.5, 0.6, 0.6, 0.9, side, top, undefined, NADEL],
  ];
}

const LOOKS: Partial<Record<Deco, (c: Cell, x: number, y: number) => Box[]>> = {
  riesenstamm: trunkBoxes,
  wurzel: rootBoxes,
  wurzelbogen: archBoxes,
  baumfuss: footBoxes,
  trittstein: stoneBoxes,
  biberdamm: damBoxes,
  dickicht: thicketBoxes,
};

/** Die Deko-Arten, die nur die Wald-Welt zeichnet */
export const WALD_DECOS = Object.keys(LOOKS) as Deco[];

/** Dinge der Wald-Welt je Deko-Art, sonst null */
export function waldBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  return (c.deco && LOOKS[c.deco]?.(c, x, y)) || null;
}
