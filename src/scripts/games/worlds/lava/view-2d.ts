// Zeichenteile der Lava-Welt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Lava-Welt. Aufgabe 1
// (Grundriss, #96): die Lava wie Honig in Orange und Gelb mit Vanille-Glanz, nie Rot (`ground`, für die Felder mit Lava
// der Gegend `lava`). Aufgabe 4 (Lavarand und Brücken): Knubbel am Geländer der Basaltbrücken mit Laternen (blass oder
// an) und der Glutstein am Brückenkopf (Quader aus mitwachsen-lava-bruecken-look.ts, am Haken `drawDeco` des Kerns),
// die Laternen, die nacheinander angehen (`bodies`), und die Töne: Tonleiter beim Anschalten, Steinxylophon auf den
// Platten (`score`). Basalt, Moos und Sand zeichnet der Kern wie überall (Atlas, Blöcke 8 × 8).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { View2D } from '../../mitwachsen-view';
import { glutBox } from './mitwachsen-lava-look';
import { bridgeDeco, glowScore, lanternBodies, xyloScore } from './mitwachsen-lava-bruecken-look';

/** Zeichenteile der Lava-Welt */
export const view: View2D = {
  decos: { lavaknob: bridgeDeco, lavaswitch: bridgeDeco },
  ground: (c, x, y) => glutBox(c, x, y), // Lava wie Honig
  bodies: (state, world, at) => lanternBodies(state, world, at), // Laternen gehen nacheinander an
  // Laternen einer Brücke gehen an, eine Platte klingt
  score: (e) => (e.type === 'glutbridge' ? glowScore() : e.type === 'xylo' ? xyloScore(e.n) : undefined),
};
