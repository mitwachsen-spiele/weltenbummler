// Schalter der Wolkenwelt (`WOLKEN_LIVE`, src/data/games/mitwachsen-live.ts): Solange er aus ist, ändert sich für das
// Kind nichts. Ein Fingerabdruck je Seed hält fest, was die Welt ohne den Schalter baut (Felder der Lichtung, der Gänge,
// des Gletschertals und der Grotte, Wohnorte, Klangsteine, Portale, Betten); gemessen vor Lieferung 1 der Wolkenwelt.
// Plan: docs/games/wolkenwelt.md (Teil F, Schritt 1; Tests „Welt“)
import { describe, expect, it } from 'vitest';
import type { World } from './mitwachsen-world';
import { bareOf, worldOf } from './test-worlds';

/** FNV-1a über einen Text, als Hex */
function fnv(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** So weit reicht der Blick des Fingerabdrucks in jede Richtung (Felder): Lichtung, Felsring, Gänge und Welten dahinter */
const REACH = 320;

/** Fingerabdruck einer Welt: alle Felder im Quadrat `REACH` um die Mitte, dazu Wohnorte, Steine, Portale und Betten */
function printOf(world: World): string {
  const rows: string[] = [];
  for (let y = -REACH; y <= REACH; y++) {
    let row = '';
    for (let x = -REACH; x <= REACH; x++) row += JSON.stringify(world.cell(x, y));
    rows.push(fnv(row));
  }
  const homes = (['lichtung', 'eis', 'hoehle'] as const).map((r) => JSON.stringify(world.homes[r]));
  const extra = [
    [...world.spawns].sort(),
    [...world.stones].sort(),
    [...world.portals].sort(),
    [...world.waystones].sort(),
    world.worlds.filter((r) => r !== 'wolken'),
    homes,
  ].map((x) => JSON.stringify(x));
  return fnv([...rows, ...extra].join('|'));
}

describe('ohne WOLKEN_LIVE bleibt die Welt des Kindes, wie sie war', () => {
  it.each([
    [1, '6f3e3080'],
    [42, 'cfbff2a5'],
  ])('Seed %i mit Eis-Welt und Grotte', (seed, print) => {
    expect(printOf(worldOf(seed))).toBe(print);
  });

  it.each([[7, '6fa7ca53']])('Seed %i ohne Pakete', (seed, print) => {
    expect(printOf(bareOf(seed))).toBe(print);
  });
});
