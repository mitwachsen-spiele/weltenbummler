// 3D-Teil des Pakets des Wolkenschlosses (#255 X5b), nachgeladen, sobald die 3D-Ansicht ihn will (`view3d` in
// index.ts): `_astro/welt-wolkenschloss-3d.<hash>.js` mit eigener Zeile im Bundle-Gate. Die eigene Ansicht drinnen über
// der Schulter und von oben (`View3D.inside`), gebaut aus der neutralen Szene (mitwachsen-inside-3d.ts) mit dem
// Aussehen des Wolkenschlosses.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Tür und Zone 1 (#255 X5b)“)

import type { View3D } from '../../mitwachsen-view-3d';
import { InsideScene } from '../../mitwachsen-inside-3d';
import { WOLKENSCHLOSS_LOOK } from './mitwachsen-wolkenschloss-look';

export const view3d: View3D = {
  decos: {},
  ground: () => null,
  inside: new InsideScene(WOLKENSCHLOSS_LOOK),
};
