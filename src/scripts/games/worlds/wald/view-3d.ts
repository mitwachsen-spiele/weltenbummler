// 3D-Teil des Welt-Pakets der Wald-Welt: Was die 3D-Ansicht nur für die Wald-Welt baut. Aufgabe 1 (Grundriss, #147):
// Stamm, Wurzeln und Wurzelbogen des Riesenbaums, Rinde des hohlen Baumfußes, Trittsteine und Biberdamm (Quader aus
// mitwachsen-wald-look.ts, wie in 2D). Aufgabe 2 (Rand): das Tannendickicht aus einfachen Quadern mit Dachplatte,
// Moospolstern und Nebel, der Ringweg aus Laub und Sand mit seinen Blättern und die Luft der Wald-Welt (Waldnebel,
// mitwachsen-wald-rand-look.ts). Braucht Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will
// (`pack.view3d`, index.ts): im Build `_astro/welt-wald-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { View3D } from '../../mitwachsen-view-3d';
import type { DrawDeco } from '../../mitwachsen-view';
import { WALD_DECOS, waldBoxes } from './mitwachsen-wald-look';
import { WALD_AIR, ringOf, thicketDeco } from './mitwachsen-wald-rand-look';

const look: DrawDeco = (_world, c, x, y) => waldBoxes(c, x, y);

export const view3d: View3D = {
  gate: 'wald',
  air: WALD_AIR,
  decos: { ...Object.fromEntries(WALD_DECOS.map((d) => [d, look])), dickicht: thicketDeco },
  // Ringweg in Laub und Sand wie in 2D; Waldboden, Waldweg und Wasser wie im Atlas (mitwachsen-geo.ts)
  ground: (c, _open, x, y) => (c.trail && c.biome === 'wald' ? ringOf(x, y) : null),
};
