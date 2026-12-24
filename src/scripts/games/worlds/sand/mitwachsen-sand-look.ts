// Aussehen der Dinge der Wüstenwelt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). Seit
// Aufgabe 2b (#217) die Sandberge am Rand als runde Dünen (mitwachsen-sand-berg-look.ts). Seit Aufgabe 11 die große
// Pyramide und die Feuerschalen (mitwachsen-sand-pyramide-look.ts, mitwachsen-sand-feuer-look.ts); dazu der Sandsteinfelsen. Sand, Wege, Pflaster und
// Wasser zeichnet der Kern wie überall (Atlas). Jedes Ding bleibt in seinem Feld; nichts ist rot, nichts golden (Gold
// nur für Aktion). Seit Aufgabe 11c der Eingang der Pyramide mit Treppe, Statuen und goldener Platte
// (mitwachsen-sand-eingang-look.ts). Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { Fine } from '../../../../lib/games/front';
import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { duneBoxes, type BergWorld, type DuneView } from './mitwachsen-sand-berg-look';
import { pyramidBoxes3d } from './mitwachsen-sand-pyramide-look';
import { bowlBoxes } from './mitwachsen-sand-feuer-look';

const STEIN: Fine = {};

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
  // die große Pyramide (Aufgabe 11): in 3D in wenigen großen Platten; 2D zeichnet sie je Reihe als großes Ding (`View2D.wide`)
  pyramide: (_c, x, y, world, view) => (view === '3d' ? pyramidBoxes3d(world as World, x, y) : []),
  feuerschale: (c, x, y) => bowlBoxes(c, x, y), // Säule und Bronzeschale (Aufgabe 11); Feuer und Rand als Körper
  // Pyramidenplatte und Eingang (Aufgabe 11c): Treppe, Absatz, Sockel und Statuen, Platte; in 3D je Feld ihrer Mitte, 2D
  // zeichnet sie mit der Pyramide je Reihe (mitwachsen-sand-eingang-look.ts)
  pyramidentreppe: (_c, x, y, world, view) => (view === '3d' ? pyramidBoxes3d(world as World, x, y) : []),
  pyramidenplatte: (_c, x, y, world, view) => (view === '3d' ? pyramidBoxes3d(world as World, x, y) : []),
  katzensockel: (_c, x, y, world, view) => (view === '3d' ? pyramidBoxes3d(world as World, x, y) : []),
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
