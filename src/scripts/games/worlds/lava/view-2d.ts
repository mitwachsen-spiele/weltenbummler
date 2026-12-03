// Zeichenteile der Lava-Welt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Lava-Welt. Aufgabe 1
// (Grundriss, #96): die Steinknubbel am Geländer der Basaltbrücken (Quader aus mitwachsen-lava-look.ts, am Haken
// `drawDeco` des Kerns) und die Lava wie Honig in Orange und Gelb mit Vanille-Glanz, nie Rot (`ground`, für die Felder
// mit Lava der Gegend `lava`). Basalt, Moos und Sand zeichnet der Kern wie überall (Atlas, Blöcke 8 × 8).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { glutBox, lavaBoxes } from './mitwachsen-lava-look';

/** Dinge der Lava-Welt: Quader wie in 3D */
export const look: DrawDeco = (_world, c, x, y) => lavaBoxes(c, x, y);

/** Zeichenteile der Lava-Welt */
export const view: View2D = {
  decos: { lavaknob: look },
  ground: (c, x, y) => glutBox(c, x, y), // Lava wie Honig
};
