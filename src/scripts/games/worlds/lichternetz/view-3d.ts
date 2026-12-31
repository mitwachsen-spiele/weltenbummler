// 3D-Teil des Pakets des Lichternetzes (#255 X7b), nachgeladen, sobald die 3D-Ansicht ihn will (`view3d` in index.ts):
// `_astro/welt-lichternetz-3d.<hash>.js` mit eigener Zeile im Bundle-Gate. Die eigene Ansicht drinnen über der Schulter
// und von oben (`View3D.inside`), gebaut aus der neutralen Szene (mitwachsen-inside-3d.ts) mit dem Aussehen des
// Lichternetzes.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Tür und Zone 1 (#255 X7b)“)

import type { View3D } from '../../mitwachsen-view-3d';
import { InsideScene } from '../../mitwachsen-inside-3d';
import { LICHTERNETZ_LOOK } from './mitwachsen-lichternetz-look';

export const view3d: View3D = {
  decos: {},
  ground: () => null,
  inside: new InsideScene(LICHTERNETZ_LOOK),
};
