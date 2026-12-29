// Der Weltenpilz in der Mitte des Pilzwalds (#298 PZ5, Plan docs/games/pilzwelt.md; Konzept „Pilzwelt öffnen“ Nr. 3:
// „Weltenpilz mit der Rampe außen um den Stiel, oben der Hut mit den acht Flecken“). Der Grundriss legt Hut und Rampe
// (`weltenpilzAt` in mitwachsen-pilze.ts, Maße `PILZE.weltenpilz`): Die Rampe aus Erdpfad steigt in drei Stücken je eine
// Stufe, vom obersten tritt man auf den Hut (vier Stufen über dem Moos), in der Mitte die Kuppe eine Stufe höher. Hier
// die Regel an seinen Kanten und seine Lage in der gebauten Welt:
// - Kante (`kanteBump`, `rules.bump` des Pakets): Wo es mehr als eine Stufe hinabginge (vom Rand des Huts, von der
//   Rampe), bleibt die Figur stehen und stößt sanft an wie an jeder Wand; nichts fällt (wie oben auf der Krone des
//   Riesenbaums, #161 B3). Hinab geht es nur über die Rampe. Ob es eine solche Kante ist, sagt der Kern (`kante` in
//   mitwachsen-world.ts, `ledges` am Pilzwald): Dort halten auch die Tiere an (`canWalk`, für ihre Schritte und ihren
//   Weg heim), sonst stiege ein Tier die Rampe hinauf und spränge vom Hut auf das Moos.
// - Lage (`weltenpilzOf`): die Mitte des Stiels in Feldern der Karte und die Felder des Huts, je Welt einmal gesucht
//   (das Bild rechnet Stiel, Hut und Rand daraus, in jeder Lage des Tors gleich rund).
// Rein und deterministisch, Teil des Welt-Pakets des Pilzwalds.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, PZ5)

import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { kante, type World } from '../../mitwachsen-world';

/**
 * Die Figur will von `here` auf das Feld `c`: Ginge es im Pilzwald mehr als eine Stufe hinab (vom Hut oder von der Rampe
 * des Weltenpilzes), bleibt sie stehen und stößt sanft an (true). Alles andere geht weiter wie immer
 */
export const kanteBump: WorldRules['bump'] = (_s, c, _x, _y, events, { here, walks }) => {
  if (!walks || !kante(here, c)) return false;
  events.push({ type: 'bump' });
  return true;
};

/** Der Weltenpilz in der gebauten Welt: Mitte des Stiels (Feld-Koordinaten der Karte, Punkt) und die Felder des Huts */
export type Weltenpilz = {
  readonly mid: readonly [number, number];
  readonly cells: readonly (readonly [number, number])[];
};

const found = new WeakMap<World, Weltenpilz | null>();

/**
 * Wo der Weltenpilz in der Welt steht (je Welt einmal gesucht, um das Pilzbett im Umkreis des ganzen Pilzwalds): die
 * Felder seines Huts (`weltenpilz`) und ihre Mitte, die Mitte des Stiels (der Hut ist rund um sie, in jeder Lage des
 * Tors). Ohne Pilzwald null
 */
export function weltenpilzOf(world: World): Weltenpilz | null {
  if (found.has(world)) return found.get(world)!;
  const cells: (readonly [number, number])[] = [];
  const home = world.homes?.pilze;
  if (home) {
    const reach = 2 * (PILZE.shape.ry + PILZE.rim.north);
    const [bx, by] = home.bed;
    for (let y = by - reach; y <= by + reach; y++)
      for (let x = bx - reach; x <= bx + reach; x++)
        if (world.cell(x, y).deco === 'weltenpilz' && world.realm(x, y) === 'pilze') cells.push([x, y]);
  }
  const out = cells.length
    ? {
        mid: [
          cells.reduce((a, [x]) => a + x, 0) / cells.length + 0.5,
          cells.reduce((a, [, y]) => a + y, 0) / cells.length + 0.5,
        ] as const,
        cells,
      }
    : null;
  found.set(world, out);
  return out;
}
