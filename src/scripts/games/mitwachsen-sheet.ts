// Glatte Feinteile als Quader der Ansicht (#188 Aufgabe F2): Schienen, Schwellen, Rinnen, Spuren und Seile liegen als
// Bänder genau auf dem Bogen (src/lib/games/ribbon.ts); hier wird ein Band zu einem `Box` mit Band, den 2D und 3D wie jeden
// Quader einreihen und dann als Band zeichnen. Gleich für 2D und 3D, ohne DOM und Three.js.
// Spezifikation: docs/specs/mitwachsen.md („Glatte Feinteile“)

import type { Fine } from '../../lib/games/front';
import { bounds, type Sheet } from '../../lib/games/ribbon';
import type { Box } from './mitwachsen-view';

/**
 * Ein glattes Feinteil als Quader (`Box` mit Band): die Ecken des Stücks (Paare links, rechts je x, y, z wie `Sheet.pts`)
 * relativ zu (x, y, z) mit seinen echten Enden (`Sheet.caps`), Dicke `h`; der Quader umschließt das Band
 */
export function sheetBox(
  x: number,
  y: number,
  z: number,
  { pts, caps }: Pick<Sheet, 'pts' | 'caps'>,
  h: number,
  side: string,
  top: string,
  kind?: 'see' | 'sway' | 'glow',
  fine?: Fine,
): Box {
  const { lo, size, rel } = bounds(pts);
  return [
    x + lo[0],
    y + lo[1],
    z + lo[2],
    size[0],
    size[1],
    size[2] + h,
    side,
    top,
    kind,
    fine,
    { pts: rel, h, ...(caps && { caps }) },
  ];
}
