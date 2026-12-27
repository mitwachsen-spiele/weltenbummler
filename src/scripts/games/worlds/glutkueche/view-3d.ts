// 3D-Teil des Pakets der Glutküche (#255 X4b), nachgeladen, sobald die 3D-Ansicht ihn will (`view3d` in index.ts):
// `_astro/welt-glutkueche-3d.<hash>.js` mit eigener Zeile im Bundle-Gate. Die eigene Ansicht drinnen über der Schulter und
// von oben (`View3D.inside`), gebaut aus der neutralen Szene (mitwachsen-inside-3d.ts) mit dem Aussehen der Glutküche.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Tür und Zone 1 (#255 X4b)“)

import type { View3D } from '../../mitwachsen-view-3d';
import { InsideScene } from '../../mitwachsen-inside-3d';
import { GLUTKUECHE_LOOK } from './mitwachsen-glutkueche-look';

export const view3d: View3D = {
  decos: {},
  ground: () => null,
  inside: new InsideScene(GLUTKUECHE_LOOK),
};
