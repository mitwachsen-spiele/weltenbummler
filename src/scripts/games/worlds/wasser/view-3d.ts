// 3D-Teil des Welt-Pakets der Wasserwelt: Was die 3D-Ansicht nur für die Wasserwelt baut. W0 (#235): Die Körper der
// See-Probe zeichnet die 3D-Ansicht aus `View2D.bodies` wie jedes Fahrzeug. W1 (Grundriss): die Platzhalter für Riff,
// Stege, Plankenbrücke und den Sockel des Leuchtturms wie in 2D (mitwachsen-wasser-look.ts); Strand, Wiese und Wasser wie
// im Atlas. Braucht Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`,
// index.ts): im Build `_astro/welt-wasser-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { View3D } from '../../mitwachsen-view-3d';
import type { DrawDeco } from '../../mitwachsen-view';
import { WASSER_DECOS, wasserBoxes } from './mitwachsen-wasser-look';

const look: DrawDeco = (_world, c, x, y) => wasserBoxes(c, x, y);

export const view3d: View3D = {
  gate: 'wasser',
  decos: Object.fromEntries(WASSER_DECOS.map((d) => [d, look])),
  ground: () => null,
};
