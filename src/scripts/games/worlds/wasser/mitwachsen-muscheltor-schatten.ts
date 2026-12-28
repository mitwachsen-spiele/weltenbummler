// Der Schatten des Muscheltors (#235 W11, aus mitwachsen-wellen-platz.ts gezogen) – rein, ohne DOM: Die Kamera schaut aus
// Süden. Liegt die Wasserwelt nach Süden, verdeckt das hohe Haus des Muscheltors mit seiner Wasserwand, was gleich
// nördlich davon auf der Lichtung liegt. Dort hält das Muschelboot auf der Fahrt der Öffnung nicht (`TorSpec.avoid` in
// mitwachsen-ride-tor.ts), und dort liegen keine Wellensteine (`wellenOf`): Boot, Otter und Steine sind im Bild.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Öffnung)

import type { Point } from '../../../../data/games/mitwachsen';
import type { GatePlace } from '../../mitwachsen-world';

/** So viele Reihen nördlich seiner Tür verdeckt das Haus eines Tors im Bild, was dort liegt (Wasserwand und Pfosten) */
export const SHADE = 6;

/**
 * Liegt `p` im Schatten des Tors `g` (vom Süden aus gesehen hinter seinem Haus)? Nur, wenn seine Welt nicht nach Norden
 * liegt (sonst steht das Haus hinter allem auf der Lichtung): quer über die Tür und zwei Felder daneben, von der Tür bis
 * `SHADE` Reihen nördlich davon
 */
export function shaded(g: Pick<GatePlace, 'cells' | 'out'>, [x, y]: Point): boolean {
  if (g.out[1] < 0) return false;
  const xs = g.cells.map((c) => c[0]);
  const ys = g.cells.map((c) => c[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return x >= x0 - 2 && x <= x1 + 2 && y <= y1 && y >= y0 - SHADE;
}
