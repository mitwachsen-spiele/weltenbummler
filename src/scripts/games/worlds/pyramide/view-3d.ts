// 3D-Teil des Pakets der Pyramide (#234 P6), nachgeladen, sobald die 3D-Ansicht ihn will (`view3d` in index.ts):
// `_astro/welt-pyramide-3d.<hash>.js` mit eigener Zeile im Bundle-Gate. Die eigene Ansicht drinnen über die Schulter
// (`View3D.inside`), gebaut aus der neutralen Szene (mitwachsen-inside-3d.ts) mit dem Aussehen der Pyramide.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramiden-Ansicht (#234 P6)“)

import type { View3D } from '../../mitwachsen-view-3d';
import { InsideScene } from '../../mitwachsen-inside-3d';
import { PYRAMIDE_LOOK } from './mitwachsen-pyramide-look';

export const view3d: View3D = {
  decos: {},
  ground: () => null,
  inside: new InsideScene(PYRAMIDE_LOOK),
};
