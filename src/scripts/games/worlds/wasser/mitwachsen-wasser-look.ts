// Aussehen der Dinge der Wasserwelt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). W1
// (Grundriss, #235): nur Platzhalter, damit man den Grundriss sieht: die Stege und die Plankenbrücke als Bretter quer
// zur Laufrichtung knapp über dem Wasser. Seit W6 auf den Fußfeldern des Leuchtturms sein Sockel aus hellem Stein (den
// Turm selbst zeichnet mitwachsen-wasser-orte-bild.ts als Körper, so sieht man ihn von weitem).
// Strand, Wiese und Wasser zeichnet der Kern wie überall (Atlas); das Riff am Rand seit W2 in
// mitwachsen-wasser-riff-look.ts. Jedes Ding bleibt in seinem Feld; nichts ist golden (Gold nur für Aktion). Rein (ohne
// DOM und Three.js), Teil des Welt-Pakets der Wasserwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { Fine } from '../../../../lib/games/front';
import { RUN_X, WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';

const STEIN: Fine = {};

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

/** Höhe des Sockels des Leuchtturms über dem Land (dort steht der Turm, mitwachsen-wasser-orte-bild.ts) */
export const PLINTH = 0.3;

/** Fußfeld des Leuchtturms (W6): ein Sockel aus hellem Stein in zwei Lagen, die obere etwas eingerückt */
function towerBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.sockel;
  return [
    [x, y, c.h, 1, 1, PLINTH - 0.1, side, top, undefined, STEIN],
    [x + 0.04, y + 0.04, c.h + PLINTH - 0.1, 0.92, 0.92, 0.1, side, top, undefined, STEIN],
  ];
}

const LOOKS: Partial<Record<Deco, (c: Cell, x: number, y: number) => Box[]>> = {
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
