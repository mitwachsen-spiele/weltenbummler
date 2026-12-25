// Nebelrand der 2D-Ansicht (Dunst am Rand des Erkundeten) – rein, ohne DOM. Der Boden bekommt ihn als helle Fläche über
// seiner Säule (`Renderer.haze`); Quader, die über dem Boden liegen und in der Reihe ihrer Vorderkante kommen (der glatte
// Hang der weichen Dünen der Wüste, `View2D.swell`, #217 Review B), denselben Schleier in ihren Farben (`veilBoxes`):
// Ein Hang am Rand des Erkundeten liegt so genauso im Nebel wie ein ebenes Feld an derselben Stelle.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Weiche Dünen)

import type { Box } from './mitwachsen-view';
import { mix } from './mitwachsen-world';

/** Farbe des Nebelrands (#rrggbb; der Boden bekommt sie als `hazeFill` mit der Dichte als Deckkraft) */
export const HAZE = '#d6eaf6';

/** Dunst am Rand des Erkundeten auf Feld (x, y): je mehr Nebel ringsum (5 × 5), desto dichter (0 … 0,85) */
export function hazeAt(sc: { explored(x: number, y: number): boolean }, x: number, y: number): number {
  let fog = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (!sc.explored(x + dx, y + dy)) fog++;
  return Math.min(0.85, fog / 14);
}

/** Füllung des Nebelrands über dem Boden mit der Dichte `veil` (wie `HAZE`, Deckkraft auf zwei Stellen) */
export const hazeFill = (veil: number) => `rgba(214,234,246,${veil.toFixed(2)})`;

const HEX = /^#[0-9a-f]{6}$/i;
/** Eine Farbe unter dem Schleier `veil`: wie die Füllung `hazeFill` über ihr (andere Schreibweisen bleiben) */
const veiled = (color: string, veil: number) => (HEX.test(color) ? mix(color, HAZE, Number(veil.toFixed(2))) : color);

/** Quader unter dem Nebelrand der Dichte `veil`: Seiten und Oberseite zum Nebel hin gemischt; ohne Dunst dieselben */
export function veilBoxes(boxes: readonly Box[], veil: number): readonly Box[] {
  if (!veil) return boxes;
  return boxes.map((b) => [...b.slice(0, 6), veiled(b[6], veil), veiled(b[7], veil), ...b.slice(8)] as unknown as Box);
}
