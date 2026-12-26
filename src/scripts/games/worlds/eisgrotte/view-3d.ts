// 3D-Teil des Pakets der Eisgrotte (#255 X3b), nachgeladen, sobald die 3D-Ansicht ihn will (`view3d` in index.ts):
// `_astro/welt-eisgrotte-3d.<hash>.js` mit eigener Zeile im Bundle-Gate. Die eigene Ansicht drinnen über der Schulter und
// von oben (`View3D.inside`), gebaut aus der neutralen Szene (mitwachsen-inside-3d.ts) mit dem Aussehen der Eisgrotte.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Tür und Zone 1 (#255 X3b)“)

import type { View3D } from '../../mitwachsen-view-3d';
import { InsideScene } from '../../mitwachsen-inside-3d';
import { EISGROTTE_LOOK } from './mitwachsen-eisgrotte-look';

export const view3d: View3D = {
  decos: {},
  ground: () => null,
  inside: new InsideScene(EISGROTTE_LOOK),
};
