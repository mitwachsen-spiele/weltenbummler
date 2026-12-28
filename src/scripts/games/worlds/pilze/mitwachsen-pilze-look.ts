// Aussehen der Dinge des Pilzwalds, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). PZ1
// (Grundriss, #298): Platzhalter, damit man den Grundriss sieht: der Stiel des Weltenpilzes als heller, hoher Block (PZ5
// baut Rampe und Hut). Den Pilzwall am Rand zeichnet seit PZ2 mitwachsen-pilzwall-look.ts (er braucht die Welt: offene
// Seiten, vor der Figur). Moos, Erdpfad und den Tauteich zeichnet der Kern wie überall (Atlas). Jedes Ding bleibt in
// seinem Feld; nichts ist golden (Gold nur für Aktion) und nichts rot (Fliegenpilzrot nur auf Hüten und beim
// Marienkäfer). Rein (ohne DOM und Three.js), Teil des Welt-Pakets des Pilzwalds.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { Fine } from '../../../../lib/games/front';
import { PILZE_COLORS as C } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';

const GLATT: Fine = {};

/** Stiel des Weltenpilzes: ein heller, hoher Block je Feld (Platzhalter bis PZ5) */
function stemBoxes(c: Cell, x: number, y: number): Box[] {
  return [[x, y, c.h, 1, 1, 3, ...C.stem, undefined, GLATT]];
}

const LOOKS: Partial<Record<Deco, (c: Cell, x: number, y: number) => Box[]>> = {
  weltenpilz: stemBoxes,
};

/** Die Deko-Arten, die nur der Pilzwald zeichnet */
export const PILZE_DECOS = Object.keys(LOOKS) as Deco[];

/** Dinge des Pilzwalds je Deko-Art, sonst null */
export function pilzBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  return (c.deco && LOOKS[c.deco]?.(c, x, y)) || null;
}
