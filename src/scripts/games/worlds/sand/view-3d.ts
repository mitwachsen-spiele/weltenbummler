// 3D-Teil des Welt-Pakets der Wüstenwelt: Was die 3D-Ansicht nur für die Wüste baut. Aufgabe 0 (#217): noch nichts
// Eigenes (die Körper der Bildraten-Probe zeichnet die 3D-Ansicht aus `View2D.bodies` wie jedes Fahrzeug). Braucht
// Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`, index.ts): im Build
// `_astro/welt-sand-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { View3D } from '../../mitwachsen-view-3d';

export const view3d: View3D = {
  gate: 'sand',
  decos: {},
  ground: () => null,
};
