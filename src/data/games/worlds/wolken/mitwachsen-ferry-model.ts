// Modell der Trage-Wölkchen der Wolkenwelt, nur im Welt-Paket der Wolkenwelt (Teile wie in `front.ts`: vorn, rechts,
// unten, Länge, Breite, Höhe, Farbe, oben). Nach dem Plan docs/games/wolkenwelt.md (Teil B, Trage-Wölkchen): ein kleines
// rundes Wölkchen mit Gesicht (zwei Augen, rosa Bäckchen, ein Lächeln), oben eine weiche Mulde, in der die Figur sitzt.
// Kein Gold: Es ist ein Spielgerät, sein Halt lockt über die Sehenswürdigkeit (Ton und Flugwesen). Dazu die
// Mini-Wölkchen, auf denen folgende Tiere hinterherschweben, und seit U7 (#51) die treibenden Wölkchen über dem Himmel.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Trage-Wölkchen)

import { eyes, type Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress } from '../../mitwachsen-fine';

const SIDE = '#eef4fb';
const TOP = '#ffffff';
const EYE = '#2b3a52';
const CHEEK = '#f7b3c2';

/** Das Wölkchen (vorn ist +x): runder Bauch, oben zwei Bausche um die Mulde, vorn das Gesicht */
const CLOUD: readonly Part[] = [
  [-0.36, -0.3, 0, 0.72, 0.6, 0.22, SIDE, TOP], // Bauch
  [-0.28, -0.38, 0.04, 0.56, 0.08, 0.16, SIDE, TOP], // runde Seiten
  [-0.28, 0.3, 0.04, 0.56, 0.08, 0.16, SIDE, TOP],
  [-0.36, -0.22, 0.22, 0.14, 0.44, 0.12, SIDE, TOP], // Bausch hinten (Lehne)
  [0.2, -0.22, 0.22, 0.12, 0.44, 0.06, SIDE, TOP], // Bausch vorn
  ...eyes(0.36, 0.3, 0.1, 0.05, 0.05, 0.08, EYE),
  [0.34, -0.2, 0.06, 0.03, 0.05, 0.03, CHEEK, null, 'f'], // Bäckchen
  [0.34, 0.15, 0.06, 0.03, 0.05, 0.03, CHEEK, null, 'f'],
  [0.34, -0.04, 0.04, 0.03, 0.08, 0.02, EYE, null, 'f'], // Lächeln
];

/** Fein: weiche Wolke (Muster `schnee`) */
const FINE = { [SIDE]: { skin: 'schnee' as const }, [TOP]: { skin: 'schnee' as const } };

/** Die Figur sitzt in der Mulde (ohne Beine, sie stecken in der Wolke) */
const RIDER: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f - 0.04, r, z - 0.06, ...rest]);

/** Ein Trage-Wölkchen; `seated`: die Figur sitzt darin */
export const ferryParts = (seated: boolean): Part[] => [...dress(CLOUD, FINE), ...(seated ? RIDER : [])];

/** Mini-Wölkchen unter einem folgenden Tier, das hinterherschwebt: flach, weich */
export const CLOUDLET: readonly Part[] = dress(
  [
    [-0.3, -0.24, 0, 0.6, 0.48, 0.08, SIDE, TOP],
    [-0.2, -0.3, 0.02, 0.4, 0.6, 0.06, SIDE, TOP],
  ],
  FINE,
);

/**
 * Treibendes Wölkchen über dem Himmel (U7 #51, nur Bild, ohne Gesicht): ein flacher Bauch, obenauf zwei Bausche, weich
 * wie die Trage-Wölkchen (Muster `schnee`)
 */
export const DRIFT: readonly Part[] = dress(
  [
    [-0.6, -0.34, 0, 1.2, 0.68, 0.2, SIDE, TOP],
    [-0.42, -0.24, 0.2, 0.5, 0.48, 0.16, SIDE, TOP],
    [0.02, -0.2, 0.2, 0.4, 0.4, 0.22, SIDE, TOP],
  ],
  FINE,
);
