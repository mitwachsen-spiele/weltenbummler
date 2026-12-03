// 3D-Teil des Welt-Pakets der Lava-Welt: Was die 3D-Ansicht nur für die Lava-Welt baut. Aufgabe 1 (Grundriss, #96): die
// Steinknubbel am Geländer der Basaltbrücken (Quader aus mitwachsen-lava-look.ts, wie in 2D). Braucht Three.js (wie die
// 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`, index.ts): im Build
// `_astro/welt-lava-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import type { View3D } from '../../mitwachsen-view-3d';
import type { DrawDeco } from '../../mitwachsen-view';
import { lavaBoxes } from './mitwachsen-lava-look';

const look: DrawDeco = (_world, c, x, y) => lavaBoxes(c, x, y);

export const view3d: View3D = {
  gate: 'lava',
  decos: { lavaknob: look },
  ground: () => null, // Lava, Basalt, Moos und Sand wie im Atlas (mitwachsen-geo.ts)
};
