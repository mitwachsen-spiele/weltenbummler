// Zeichenteile der Wald-Welt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wald-Welt. Aufgabe 1
// (Grundriss, #147): Stamm, Wurzeln und Wurzelbogen des Riesenbaums, Rinde des hohlen Baumfußes, Trittsteine und
// Biberdamm (Quader aus mitwachsen-wald-look.ts, am Haken `drawDeco` des Kerns). Aufgabe 2 (Rand): das Tannendickicht
// mit Dachplatte, Moospolstern und Nebel und das Blatt auf dem Ringweg (mitwachsen-wald-rand-look.ts). Aufgabe 3 (Feine
// Bäume): Spechtlöcher am Stamm, Krone des Riesenbaums und der hohle Baum mit Baumhaus und Laterne über dem Waldbett als
// große Dinge über mehrere Reihen (`wide`), die Blätterdecke auf dem Bett (`bedFrame`), und Laub wird durchscheinend, wo
// es Figur, Tiere oder Fahrzeuge verdeckt (`crowns`, mitwachsen-wald-baum-look.ts und mitwachsen-crowns.ts). Waldboden, Weg,
// Ringweg (Laub und Sand, `WALD_RING` im Kern), Wasser und die Bäume zeichnet der Kern wie überall (Atlas, Blöcke 8 × 8,
// feine Baummodelle).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { WALD_DECOS, waldBoxes } from './mitwachsen-wald-look';
import { WALD_BED, WALD_WIDE } from './mitwachsen-wald-baum-look';
import { leafBox, thicketDeco } from './mitwachsen-wald-rand-look';

/** Dinge der Wald-Welt: Quader wie in 3D */
export const look: DrawDeco = (world, c, x, y) => waldBoxes(world, c, x, y);

/** Zeichenteile der Wald-Welt */
export const view: View2D = {
  decos: { ...Object.fromEntries(WALD_DECOS.map((d) => [d, look])), dickicht: thicketDeco },
  ground: (c, x, y) => leafBox(c, x, y), // ein Blatt auf dem Ringweg
  bedFrame: (c) => (c.biome === 'wald' ? WALD_BED : null), // Blätterdecke
  wide: WALD_WIDE, // Krone des Riesenbaums, Baumhaus
  crowns: true,
};
