// Welt-Paket Riff, 3D-Teil (#255 X2b): die Szene drinnen über der Schulter (neutral, mitwachsen-inside-3d.ts) mit dem
// Aussehen des Riffs. Kommt erst mit der 3D-Ansicht: `_astro/welt-riff-3d.<hash>.js`
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Riff: Tür und Zone 1 (#255 X2b)“)

import type { View3D } from '../../mitwachsen-view-3d';
import { InsideScene } from '../../mitwachsen-inside-3d';
import { RIFF_LOOK } from './mitwachsen-riff-look';

export const view3d: View3D = {
  decos: {},
  ground: () => null,
  inside: new InsideScene(RIFF_LOOK),
};
