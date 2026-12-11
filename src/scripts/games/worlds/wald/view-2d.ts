// Zeichenteile der Wald-Welt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wald-Welt. Aufgabe 1
// (Grundriss, #147): Stamm, Wurzeln und Wurzelbogen des Riesenbaums, Rinde des hohlen Baumfußes, Trittsteine und
// Biberdamm (Quader aus mitwachsen-wald-look.ts, am Haken `drawDeco` des Kerns). Aufgabe 2 (Rand): das Tannendickicht
// mit Dachplatte, Moospolstern und Nebel und das Blatt auf dem Ringweg (mitwachsen-wald-rand-look.ts). Waldboden, Weg,
// Ringweg (Laub und Sand, `WALD_RING` im Kern), Wasser und die Bäume zeichnet der Kern wie überall (Atlas, Blöcke 8 × 8,
// feine Baummodelle).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { WALD_DECOS, waldBoxes } from './mitwachsen-wald-look';
import { leafBox, thicketDeco } from './mitwachsen-wald-rand-look';

/** Dinge der Wald-Welt: Quader wie in 3D */
export const look: DrawDeco = (_world, c, x, y) => waldBoxes(c, x, y);

/** Zeichenteile der Wald-Welt */
export const view: View2D = {
  decos: { ...Object.fromEntries(WALD_DECOS.map((d) => [d, look])), dickicht: thicketDeco },
  ground: (c, x, y) => leafBox(c, x, y), // ein Blatt auf dem Ringweg
};
