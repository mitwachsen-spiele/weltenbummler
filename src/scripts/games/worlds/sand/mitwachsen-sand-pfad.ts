// Der helle Pfad der Wüstenwelt (#217 Review B; Hub-Seite „Wüste im Review“, Vorschlag 3 „Spur als heller Pfad“):
// Sandspur und Ringweg sind ein zusammenhängender, heller, festgetretener Pfad (`Cell.trail`, Farben `SAND_TRAIL` im
// Kern, in 2D, 3D und auf der Karte gleich) statt der erdigen Flecken des Wegs aus dem Atlas. Auf gut jedem dritten Feld
// liegt der ovale Abdruck eines Kamel-Hufs in warmem Sand (`hufDot`): in 2D als flacher Quader obenauf (`hufBox`), in 3D als
// Einlage im Boden (`pfadOf`). Fest je Feld, still, nichts bewegt sich. Rein, Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Weiche Dünen)

import { hash } from '../../../../lib/games/rng';
import type { Cell } from '../../mitwachsen-cell';
import { SAND_TRAIL } from '../../mitwachsen-ground-2d';
import type { Box } from '../../mitwachsen-view';
import type { Ground } from '../../mitwachsen-view-3d';

/** Maße eines Kamel-Hufs (Feld): so breit und tief ist der Abdruck, so hoch liegt er in 2D obenauf */
export const HUF = { w: 0.22, d: 0.14, h: 0.02 } as const;

/** Liegt auf dem Feld (x, y) des Pfads ein Kamel-Huf (gut jedes dritte), und wo (Ecke links hinten im Feld)? */
export function hufDot(x: number, y: number): readonly [number, number] | null {
  const n = hash(217, x, y, 23);
  if (n % 3) return null;
  return [0.15 + ((n >>> 4) % 5) * 0.11, 0.15 + ((n >>> 8) % 5) * 0.12];
}

/** Ist das Feld ein Stück des hellen Pfads der Wüste? */
export const onPfad = (c: Pick<Cell, 'trail' | 'biome'>) => !!c.trail && c.biome === 'sand';

/** Kamel-Huf eines Felds des Pfads in 2D als flacher Quader obenauf, sonst null */
export function hufBox(c: Cell, x: number, y: number): Box | null {
  const dot = onPfad(c) ? hufDot(x, y) : null;
  if (!dot) return null;
  return [x + dot[0], y + dot[1], c.h, HUF.w, HUF.d, HUF.h, SAND_TRAIL.huf, SAND_TRAIL.huf];
}

/** Boden des Pfads in 3D: heller Sand in den Farben der 2D-Ansicht (`SAND_TRAIL`), fein gekörnt, der Huf wie in 2D */
export function pfadOf(x: number, y: number): Ground {
  const dot = hufDot(x, y);
  const ground: Ground = { tiles: ['fur', 'fur', 'fur'], top: SAND_TRAIL.top, side: SAND_TRAIL.side };
  return dot ? { ...ground, inlay: { color: SAND_TRAIL.huf, rect: [dot[0], dot[1], HUF.w, HUF.d] } } : ground;
}
