// Zeichenteile der Wald-Welt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wald-Welt. Aufgabe 1
// (Grundriss, #147): Stamm, Wurzeln und Wurzelbogen des Riesenbaums, Rinde des hohlen Baumfußes, Trittsteine,
// Biberdamm und Tannendickicht (Quader aus mitwachsen-wald-look.ts, am Haken `drawDeco` des Kerns). Waldboden, Weg,
// Wasser und die Bäume zeichnet der Kern wie überall (Atlas, Blöcke 8 × 8, feine Baummodelle).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { WALD_DECOS, waldBoxes } from './mitwachsen-wald-look';

/** Dinge der Wald-Welt: Quader wie in 3D */
export const look: DrawDeco = (_world, c, x, y) => waldBoxes(c, x, y);

/** Zeichenteile der Wald-Welt */
export const view: View2D = {
  decos: Object.fromEntries(WALD_DECOS.map((d) => [d, look])),
  ground: () => null,
};
