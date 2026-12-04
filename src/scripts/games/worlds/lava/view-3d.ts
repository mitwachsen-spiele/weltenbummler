// 3D-Teil des Welt-Pakets der Lava-Welt: Was die 3D-Ansicht nur für die Lava-Welt baut. Aufgabe 1 (Grundriss, #96): die
// Lava wie Honig: glatt, oben je Feld fest wie in 2D (`glutTop`: meist Gelb, mal Orange, mal Vanille-Glanz), leuchtet in
// Orange, nie Rot (`ground`, nur auf Lava der Gegend `lava`; die Lava draußen bleibt). Aufgabe 4 (Brücken): Knubbel mit
// Laternen und der Glutstein am Brückenkopf (Quader aus mitwachsen-lava-bruecken-look.ts, wie in 2D); geht eine Brücke
// an, baut 3D die Stücke neu (`stamp`). Seit Aufgabe 9 Geysirsteine, Glutbäume und Blubberschlamm (Quader wie in 2D)
// und die Herdplatten-Nacht (`cool`). Aufgabe 7: Basaltkreis und Zahlensteine des Stapftopfs (mitwachsen-topf-look.ts;
// den Topf selbst zeichnet die Ebene der Körper). Braucht Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht
// es will (`pack.view3d`, index.ts): im Build
// `_astro/welt-lava-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Ground, View3D } from '../../mitwachsen-view-3d';
import { glutTop, isGlut } from './mitwachsen-lava-look';
import { bridgeDeco, lavaBridgeStamp } from './mitwachsen-lava-bruecken-look';
import { coolNow, wetterDeco } from './mitwachsen-lava-wetter-look';
import { topfDeco } from './mitwachsen-topf-look';

/**
 * Lava der Lava-Welt: glatte Kachel, leuchtet in Orange (statt Rost mit Rot-Orange wie die Lava draußen); oben Gelb, auf
 * dem Feld selbst die Farbe aus `glutTop` wie in 2D (`ground`)
 */
export const GLUT: Ground = { tiles: ['white', 'white', 'white'], top: C.glut.yellow, glow: C.glut.orange };

export const view3d: View3D = {
  gate: 'lava',
  decos: {
    lavaknob: bridgeDeco,
    lavaswitch: bridgeDeco,
    geysir: wetterDeco,
    glutbaum: wetterDeco,
    lavamud: wetterDeco,
    potstop: topfDeco, // Stapftopf (Aufgabe 7): Kreis und Zahlensteine
    potstone: topfDeco,
  },
  // Basalt, Moos und Sand wie im Atlas (mitwachsen-geo.ts)
  ground: (c, _open, x, y) => (isGlut(c) ? { ...GLUT, top: glutTop(x, y) } : null),
  stamp: (packs) => lavaBridgeStamp(packs), // geht eine Brücke an: Laternen an, Rand fort
  cool: coolNow, // Herdplatten-Nacht: Die Lava kühlt zur Bettzeit und nachts zu tiefem Bernstein ab (Aufgabe 9)
};
