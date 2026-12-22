// Fußspuren im Schnee der Eis-Welt in 3D, im 3D-Teil ihres Welt-Pakets: das Mesh der Fußspuren
// (mitwachsen-footprints-3d.ts, generisch) in kühlem Blaugrau wie in 2D, gefüllt aus `prints` (mitwachsen-prints.ts).
// Die weiche Maske und die Ecken einer Marke teilt es mit der Schneespur des Schlittens (view-3d-sled.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Was angezeigt wird“, Zeile „Fußspuren“)

import { footLayer } from '../../mitwachsen-footprints-3d';
import { PRINT_RGB, prints, type Prints } from './mitwachsen-prints';

export { MAX_MARKS, OPACITY, softCorners, softMask } from '../../mitwachsen-footprints-3d';

/** Mesh der Fußspuren im Schnee einer 3D-Ansicht; liest die Spuren `from` */
export const printLayer = (from: Pick<Prints, 'seen' | 'rev'>) => footLayer(from, PRINT_RGB);

/** Die Fußspuren des Spiels in 3D */
export const layer = printLayer(prints);
