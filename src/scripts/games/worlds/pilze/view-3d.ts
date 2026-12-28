// 3D-Teil des Welt-Pakets des Pilzwalds: Was die 3D-Ansicht nur für den Pilzwald baut. PZ0 (#298): Die Körper der
// Pilz-Probe zeichnet die 3D-Ansicht aus `View2D.bodies` wie jedes Fahrzeug. PZ1 (Grundriss): die Platzhalter für den
// Pilzwall und den Stiel des Weltenpilzes wie in 2D (mitwachsen-pilze-look.ts); Moos, Erdpfad und Tauteich wie im
// Atlas. Braucht Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`,
// index.ts): im Build `_astro/welt-pilze-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { DrawDeco } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { PILZE_DECOS, pilzBoxes } from './mitwachsen-pilze-look';

const look: DrawDeco = (_world, c, x, y) => pilzBoxes(c, x, y);

export const view3d: View3D = {
  gate: 'pilze',
  decos: Object.fromEntries(PILZE_DECOS.map((d) => [d, look])),
  ground: () => null,
};
