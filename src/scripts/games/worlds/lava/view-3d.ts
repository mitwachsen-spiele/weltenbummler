// 3D-Teil des Welt-Pakets der Lava-Welt: Was die 3D-Ansicht nur für die Lava-Welt baut. Aufgabe 1 (Grundriss, #96): die
// Steinknubbel am Geländer der Basaltbrücken (Quader aus mitwachsen-lava-look.ts, wie in 2D) und die Lava wie Honig:
// glatt, oben je Feld fest wie in 2D (`glutTop`: meist Gelb, mal Orange, mal Vanille-Glanz), leuchtet in Orange, nie Rot
// (`ground`, nur auf Lava der Gegend `lava`; die Lava draußen bleibt). Braucht Three.js (wie die
// 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`, index.ts): im Build
// `_astro/welt-lava-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Ground, View3D } from '../../mitwachsen-view-3d';
import type { DrawDeco } from '../../mitwachsen-view';
import { glutTop, isGlut, lavaBoxes } from './mitwachsen-lava-look';

const look: DrawDeco = (_world, c, x, y) => lavaBoxes(c, x, y);

/**
 * Lava der Lava-Welt: glatte Kachel, leuchtet in Orange (statt Rost mit Rot-Orange wie die Lava draußen); oben Gelb, auf
 * dem Feld selbst die Farbe aus `glutTop` wie in 2D (`ground`)
 */
export const GLUT: Ground = { tiles: ['white', 'white', 'white'], top: C.glut.yellow, glow: C.glut.orange };

export const view3d: View3D = {
  gate: 'lava',
  decos: { lavaknob: look },
  // Basalt, Moos und Sand wie im Atlas (mitwachsen-geo.ts)
  ground: (c, _open, x, y) => (isGlut(c) ? { ...GLUT, top: glutTop(x, y) } : null),
};
