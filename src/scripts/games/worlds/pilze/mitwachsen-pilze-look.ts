// Aussehen der Dinge des Pilzwalds, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). PZ1
// (Grundriss, #298): nur Platzhalter, damit man den Grundriss sieht: der Pilzwall am Rand als Moosbank mit einem hellen
// Stiel und einem blauen Hut darauf (PZ2 baut Riesenpilze Stiel an Stiel, die Moosbank davor und den Kontrast), der
// Stiel des Weltenpilzes als heller, hoher Block (PZ5 baut Rampe und Hut). Moos, Erdpfad und den Tauteich zeichnet der
// Kern wie überall (Atlas). Jedes Ding bleibt in seinem Feld; nichts ist golden (Gold nur für Aktion) und nichts rot
// (Fliegenpilzrot nur auf Hüten und beim Marienkäfer, kommt mit PZ2 und PZ4). Rein (ohne DOM und Three.js), Teil des
// Welt-Pakets des Pilzwalds.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { Fine } from '../../../../lib/games/front';
import { PILZE_COLORS as C } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';

const GLATT: Fine = {};

/** Pilzwall am Rand: Moosbank, darauf ein heller Stiel mit blauem Hut (Platzhalter bis PZ2) */
function wallBoxes(c: Cell, x: number, y: number): Box[] {
  return [
    [x, y, c.h, 1, 1, 0.5, ...C.wall, undefined, GLATT],
    [x + 0.35, y + 0.35, c.h + 0.5, 0.3, 0.3, 1.2, ...C.stalk, undefined, GLATT],
    [x + 0.05, y + 0.05, c.h + 1.7, 0.9, 0.9, 0.4, ...C.cap, undefined, GLATT],
  ];
}

/** Stiel des Weltenpilzes: ein heller, hoher Block je Feld (Platzhalter bis PZ5) */
function stemBoxes(c: Cell, x: number, y: number): Box[] {
  return [[x, y, c.h, 1, 1, 3, ...C.stem, undefined, GLATT]];
}

const LOOKS: Partial<Record<Deco, (c: Cell, x: number, y: number) => Box[]>> = {
  pilzwall: wallBoxes,
  weltenpilz: stemBoxes,
};

/** Die Deko-Arten, die nur der Pilzwald zeichnet */
export const PILZE_DECOS = Object.keys(LOOKS) as Deco[];

/** Dinge des Pilzwalds je Deko-Art, sonst null */
export function pilzBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  return (c.deco && LOOKS[c.deco]?.(c, x, y)) || null;
}
