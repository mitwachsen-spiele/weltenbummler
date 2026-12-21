// 3D-Teil des Welt-Pakets der Wüstenwelt: Was die 3D-Ansicht nur für die Wüste baut. Aufgabe 0 (#217): die Körper der
// Bildraten-Probe zeichnet die 3D-Ansicht aus `View2D.bodies` wie jedes Fahrzeug. Aufgabe 2 (Grundriss): die Platzhalter
// für Sandberge, Pyramide, Feuerschalen und Sandsteinfelsen wie in 2D (mitwachsen-sand-look.ts); Sand, Wege, Pflaster und
// Wasser wie im Atlas. Braucht
// Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`, index.ts): im Build
// `_astro/welt-sand-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { View3D } from '../../mitwachsen-view-3d';
import type { DrawDeco } from '../../mitwachsen-view';
import { SAND_DECOS, sandBoxes } from './mitwachsen-sand-look';

const look: DrawDeco = (_world, c, x, y) => sandBoxes(c, x, y);

export const view3d: View3D = {
  gate: 'sand',
  decos: Object.fromEntries(SAND_DECOS.map((d) => [d, look])),
  ground: () => null,
};
