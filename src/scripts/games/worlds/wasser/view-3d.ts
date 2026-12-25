// 3D-Teil des Welt-Pakets der Wasserwelt: Was die 3D-Ansicht nur für die Wasserwelt baut. W0 (#235): noch nichts
// Eigenes (die Körper der See-Probe zeichnet die 3D-Ansicht aus `View2D.bodies` wie jedes Fahrzeug). Braucht Three.js
// (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`, index.ts): im Build
// `_astro/welt-wasser-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { View3D } from '../../mitwachsen-view-3d';

export const view3d: View3D = {
  gate: 'wasser',
  decos: {},
  ground: () => null,
};
