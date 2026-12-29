// Blumen und Pilze wachsen nach – rein, ohne DOM, damit testbar. Mit jedem Tag (jedes Schlafen zählt einen Tag)
// blühen auf der Lichtung mehr Blumen, und es sprießen Pilze; im Pilzwald sprießen kleine Pilze auf dem Moos (#298
// PZ7, Konzept „Pilze sprießen … wie auf der Lichtung“). Was einmal gewachsen ist, bleibt an späteren Tagen.
// Nur Zierde: Die Regeln kennen das Nachwachsen nicht (Blumen und Pilze versperren nichts).
// Spezifikation: docs/specs/mitwachsen.md

import { hash, rand01 } from '../../lib/games/rng';
import { GAME_COLORS } from '../../data/games/mitwachsen';
import type { Cell } from './mitwachsen-world';

export const FLOWERS_PER_DAY = 0.012; // Anteil freier Wiese, der je Tag dazu blüht
export const MAX_FLOWERS = 0.12; // mehr wird es nicht, damit die Wiese frei bleibt
export const MUSHROOMS_PER_DAY = 0.003;
export const MAX_MUSHROOMS = 0.03;
// Pilzwald: Anteil des freien Mooses mit Hutfarbe, auf dem je Tag kleine Pilze sprießen (gut 1 000 Felder: zwei, drei
// Stellen je Morgen), und wie viel es höchstens wird (nach gut einem Monat, etwa 80 Stellen)
export const PILZCHEN_PER_DAY = 0.0025;
export const MAX_PILZCHEN = 0.08;

/**
 * Ein Feld mit allem, was bis zum Tag `day` darauf gewachsen ist: auf freier Wiese der Lichtung Blumen und Pilze, auf
 * freiem Moos des Pilzwalds, das beim Bau die Hutfarbe seiner Gegend bekam (`color`), kleine Pilze in dieser Farbe
 * (`pilzchen`, 1 … 3 in `note`, wie die des Grundrisses)
 */
export function grown(seed: number, day: number, x: number, y: number, c: Cell): Cell {
  if (day <= 0 || c.deco || c.solid) return c;
  if (c.region === 'pilze' && c.ground === 'moss' && c.color && !c.garden)
    return rand01(seed, x, y, 24) < Math.min(MAX_PILZCHEN, day * PILZCHEN_PER_DAY)
      ? { ...c, deco: 'pilzchen', note: 1 + (hash(seed, x, y, 25) % 3) }
      : c;
  if (c.region !== 'lichtung' || c.ground !== 'grass') return c;
  if (rand01(seed, x, y, 21) < Math.min(MAX_FLOWERS, day * FLOWERS_PER_DAY))
    return { ...c, deco: 'flower', color: GAME_COLORS.flowers[hash(seed, x, y, 23) % GAME_COLORS.flowers.length] };
  if (rand01(seed, x, y, 22) < Math.min(MAX_MUSHROOMS, day * MUSHROOMS_PER_DAY)) return { ...c, deco: 'mushroom' };
  return c;
}
