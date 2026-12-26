// Aussehen der Dinge der Wasserwelt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). W1
// (Grundriss, #235): nur Platzhalter, damit man den Grundriss sieht: das Riff am Rand als zwei Stufen heller Felsen (W2
// baut Form, Schaum am Fuß und Kontrast), die Stege und die Plankenbrücke als Bretter quer zur Laufrichtung knapp über
// dem Wasser, der Sockel des Leuchtturms als weißer Block (der Leuchtturm kommt mit W6). Strand, Wiese und Wasser
// zeichnet der Kern wie überall (Atlas). Jedes Ding bleibt in seinem Feld; nichts ist golden (Gold nur für Aktion). Rein
// (ohne DOM und Three.js), Teil des Welt-Pakets der Wasserwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { Fine } from '../../../../lib/games/front';
import { RUN_X, WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';

const STEIN: Fine = {};

/** Riff am Rand: zwei Stufen heller Felsen (Platzhalter bis W2) */
function riffBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.riff;
  return [
    [x, y, c.h, 1, 1, 1, side, top, undefined, STEIN],
    [x + 0.15, y + 0.15, c.h + 1, 0.7, 0.7, 0.6, side, top, undefined, STEIN],
  ];
}

/**
 * Planken eines Stegs oder der Brücke: zwei flache Bretter mit Fuge auf der Höhe des Landes (das Feld ist begehbar), quer
 * zur Laufrichtung: Läuft man längs x (`RUN_X` in `note`), liegen sie längs y
 */
function plankBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.planks;
  if ((c.note ?? 0) & RUN_X)
    return [
      [x + 0.04, y, c.h, 0.44, 1, 0.08, side, top, undefined, STEIN],
      [x + 0.52, y, c.h, 0.44, 1, 0.08, side, top, undefined, STEIN],
    ];
  return [
    [x, y + 0.04, c.h, 1, 0.44, 0.08, side, top, undefined, STEIN],
    [x, y + 0.52, c.h, 1, 0.44, 0.08, side, top, undefined, STEIN],
  ];
}

/** Fußfeld des Leuchtturms: ein weißer Sockel (Platzhalter bis W6) */
function towerBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.tower;
  return [[x, y, c.h, 1, 1, 0.8, side, top, undefined, STEIN]];
}

const LOOKS: Partial<Record<Deco, (c: Cell, x: number, y: number) => Box[]>> = {
  riff: riffBoxes,
  steg: plankBoxes,
  planke: plankBoxes,
  leuchtturm: towerBoxes,
};

/** Die Deko-Arten, die nur die Wasserwelt zeichnet */
export const WASSER_DECOS = Object.keys(LOOKS) as Deco[];

/** Dinge der Wasserwelt je Deko-Art, sonst null */
export function wasserBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  return (c.deco && LOOKS[c.deco]?.(c, x, y)) || null;
}
