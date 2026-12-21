// Aussehen der Dinge der Wüstenwelt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). Aufgabe 2
// (Grundriss, #217): nur Platzhalter, damit man den Grundriss sieht: die Sandberge am Rand als Stufen aus dunklerem
// Sand (Aufgabe 2b baut die runden Dünen), die Fußfelder der Pyramide als niedrige Stufe aus Sandstein (das große Modell
// kommt mit Aufgabe 11), die Plätze der Feuerschalen als flache Steine (Schale und Feuer mit Aufgabe 11) und der
// Sandsteinfelsen. Sand, Wege, Pflaster und Wasser zeichnet der Kern wie überall (Atlas). Jedes Ding bleibt in seinem
// Feld; nichts ist rot, nichts golden (Gold nur für Aktion). Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { Fine } from '../../../../lib/games/front';
import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';

const STEIN: Fine = {};

/** Sandberg am Rand: zwei Stufen aus dunklerem Sand (Platzhalter bis Aufgabe 2b) */
function bergBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.berg;
  return [
    [x, y, c.h, 1, 1, 1, side, top, undefined, STEIN],
    [x + 0.15, y + 0.15, c.h + 1, 0.7, 0.7, 0.6, side, top, undefined, STEIN],
  ];
}

/** Fußfeld der Pyramide: eine niedrige Stufe aus Sandstein (Platzhalter bis Aufgabe 11) */
function pyramidBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.pyramid;
  return [[x, y, c.h, 1, 1, 0.5, side, top, undefined, STEIN]];
}

/** Platz einer Feuerschale: ein flacher runder Stein (Platzhalter bis Aufgabe 11) */
function bowlBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.bowl;
  return [[x + 0.2, y + 0.2, c.h, 0.6, 0.6, 0.35, side, top, undefined, STEIN]];
}

/** Sandsteinfelsen: ein Block, oben etwas schmaler */
function rockBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.rock;
  return [
    [x + 0.05, y + 0.05, c.h, 0.9, 0.9, 1.1, side, top, undefined, STEIN],
    [x + 0.2, y + 0.2, c.h + 1.1, 0.6, 0.6, 0.4, side, top, undefined, STEIN],
  ];
}

const LOOKS: Partial<Record<Deco, (c: Cell, x: number, y: number) => Box[]>> = {
  sandberg: bergBoxes,
  pyramide: pyramidBoxes,
  feuerschale: bowlBoxes,
  sandfels: rockBoxes,
};

/** Die Deko-Arten, die nur die Wüste zeichnet */
export const SAND_DECOS = Object.keys(LOOKS) as Deco[];

/** Dinge der Wüste je Deko-Art, sonst null */
export function sandBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  return (c.deco && LOOKS[c.deco]?.(c, x, y)) || null;
}
