// 3D-Teil des Welt-Pakets des Pilzwalds: Was die 3D-Ansicht nur für den Pilzwald baut. PZ0 (#298): Die Körper der
// Pilz-Probe zeichnet die 3D-Ansicht aus `View2D.bodies` wie jedes Fahrzeug. PZ1 (Grundriss): der Platzhalter für den
// Stiel des Weltenpilzes wie in 2D (mitwachsen-pilze-look.ts); Moos, Erdpfad und Tauteich wie im Atlas. PZ2: der
// Pilzwall wie in 2D (mitwachsen-pilzwall-look.ts), vor Figur und Tieren durchscheinend (`crowns`). Braucht Three.js (wie die 3D-Ansicht) und kommt darum erst, wenn die 3D-Ansicht es will (`pack.view3d`,
// index.ts): im Build `_astro/welt-pilze-3d.<hash>.js` mit eigener Grenze (scripts/verify-bundles.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“)

import type { DrawDeco } from '../../mitwachsen-view';
import type { View3D } from '../../mitwachsen-view-3d';
import { PILZE_DECOS, pilzBoxes } from './mitwachsen-pilze-look';
import { pilzwallDeco } from './mitwachsen-pilzwall-look';

const look: DrawDeco = (_world, c, x, y) => pilzBoxes(c, x, y);

export const view3d: View3D = {
  gate: 'pilze',
  decos: {
    ...Object.fromEntries(PILZE_DECOS.map((d) => [d, look])),
    pilzwall: pilzwallDeco, // der Pilzwall am Rand wie in 2D (PZ2), vor der Figur durchscheinend (`see`)
  },
  ground: () => null,
  crowns: true, // die Pilze vorn scheinen auch vor Tieren durch, wie in 2D (`View2D.crowns`)
};
