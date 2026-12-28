// 3D-Teil des Pakets des Biberbaus (#255 X6b), nachgeladen, sobald die 3D-Ansicht ihn will (`view3d` in index.ts):
// `_astro/welt-biberbau-3d.<hash>.js` mit eigener Zeile im Bundle-Gate. Die eigene Ansicht drinnen über der Schulter und
// von oben (`View3D.inside`), gebaut aus der neutralen Szene (mitwachsen-inside-3d.ts) mit dem Aussehen des Biberbaus.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Tür und Zone 1 (#255 X6b)“)

import type { View3D } from '../../mitwachsen-view-3d';
import { InsideScene } from '../../mitwachsen-inside-3d';
import { BIBERBAU_LOOK } from './mitwachsen-biberbau-look';

export const view3d: View3D = {
  decos: {},
  ground: () => null,
  inside: new InsideScene(BIBERBAU_LOOK),
};
