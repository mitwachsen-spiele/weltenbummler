// Aussehen der Dinge der Wüstenwelt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). Seit
// Aufgabe 2b (#217) die Sandberge am Rand als runde Dünen (mitwachsen-sand-berg-look.ts). Aufgabe 2 (Grundriss): noch
// Platzhalter, damit man den Grundriss sieht: die Fußfelder der Pyramide als niedrige Stufe aus Sandstein (das große Modell
// kommt mit Aufgabe 11), die Plätze der Feuerschalen als flache Steine (Schale und Feuer mit Aufgabe 11) und der
// Sandsteinfelsen. Sand, Wege, Pflaster und Wasser zeichnet der Kern wie überall (Atlas). Jedes Ding bleibt in seinem
// Feld; nichts ist rot, nichts golden (Gold nur für Aktion). Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { Fine } from '../../../../lib/games/front';
import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';
import { duneBoxes, type BergWorld, type DuneView } from './mitwachsen-sand-berg-look';

const STEIN: Fine = {};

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

const LOOKS: Partial<
  Record<Deco, (c: Cell, x: number, y: number, world: BergWorld, view: DuneView) => readonly Box[]>
> = {
  sandberg: (c, x, y, world, view) => duneBoxes(world, c, x, y, view),
  pyramide: pyramidBoxes,
  feuerschale: bowlBoxes,
  sandfels: rockBoxes,
};

/** Die Deko-Arten, die nur die Wüste zeichnet */
export const SAND_DECOS = Object.keys(LOOKS) as Deco[];

/**
 * Dinge der Wüste je Deko-Art in der Welt `world` (die Sandberge fragen ihre Nachbarn; in 3D ohne die Säulen innen im
 * Wall, `DuneView`), sonst null
 */
export function sandBoxes(
  world: BergWorld,
  c: Cell,
  x: number,
  y: number,
  view: DuneView = '2d',
): readonly Box[] | null {
  return (c.deco && LOOKS[c.deco]?.(c, x, y, world, view)) || null;
}
