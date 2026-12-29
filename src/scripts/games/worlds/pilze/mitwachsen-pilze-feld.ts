// Feld des Pilzwalds (#298 PZ10, aus mitwachsen-pilze-orte.ts gezogen): Punkte des Grundrisses [quer, nach Norden] in
// Feldern dieser Welt. Eigenes Modul, damit Schnirkel (mitwachsen-schnirkel.ts) und die Orte (Glitzerspur auf ihrer
// Strecke) es beide nutzen, ohne einander im Kreis zu importieren.

import type { Point } from '../../../../data/games/mitwachsen';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { fieldOf } from '../../mitwachsen-reach';
import type { World } from '../../mitwachsen-world';

/**
 * Feld des Pilzwalds [quer, nach Norden] dieser Welt (aus dem Pilzbett und der Richtung des Pilztors, `fieldOf`);
 * undefined ohne Pilzwald
 */
export function pilzField(world: World): ((u: number, v: number) => Point) | undefined {
  const bed = world.homes.pilze?.bed;
  if (!bed || world.realm(...bed) !== 'pilze') return undefined;
  return fieldOf(world, 'pilze', bed, PILZE.bed);
}
