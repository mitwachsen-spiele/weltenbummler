// 3D-Teil des Pakets des Gartens oben (#255 X1b), nachgeladen, sobald die 3D-Ansicht ihn will (`view3d` in index.ts):
// `_astro/welt-garten-3d.<hash>.js` mit eigener Zeile im Bundle-Gate. Die eigene Ansicht drinnen über der Schulter und
// von oben (`View3D.inside`), gebaut aus der neutralen Szene (mitwachsen-inside-3d.ts) mit dem Aussehen des Gartens.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Garten oben: Tür und Zone 1 (#255 X1b)“)

import type { View3D } from '../../mitwachsen-view-3d';
import { InsideScene } from '../../mitwachsen-inside-3d';
import { GARTEN_LOOK } from './mitwachsen-garten-look';

export const view3d: View3D = {
  decos: {},
  ground: () => null,
  inside: new InsideScene(GARTEN_LOOK),
};
