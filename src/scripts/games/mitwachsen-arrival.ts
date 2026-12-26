// Weg vom Ende des Gangs in eine Welt, die gerade hinter ihm oder daneben liegt (`Gang.aside`) – rein, für Welt-Pakete
// beim Bau ihrer Welt: Wald (Waldweg zwischen Dickicht), Wüste (Sandspur zwischen Sandbergen) und Wasserwelt (Sandweg
// zwischen Riff-Felsen) legen ihn gleich, nur Boden und Wand sind ihre eigenen. Der Boden folgt dem Steg des Kerns
// (`stegOf` in mitwachsen-behind.ts): gerade oder geradeaus, quer, wieder geradeaus.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Welt-Pakete“)

import type { Point } from '../../data/games/mitwachsen';
import type { Cell } from './mitwachsen-cell';
import { stegOf } from './mitwachsen-behind';
import type { Aside, Gang } from './mitwachsen-pack-types';

const AROUND = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;
const key = (x: number, y: number) => `${x},${y}`;

/** Wie eine Welt ihren Weg vom Gang legt: ihre Gegend, was der Boden des Wegs über dem Gang trägt (`way`) und ihre Wand */
export type Arrival = { region: NonNullable<Cell['biome']> & Cell['region']; way: Partial<Cell>; wall: Cell };

/**
 * Weg vom Ende des Gangs bis zur Reihe `mouth` (vor der ersten Reihe der Fläche der Welt) in die Karte legen: Boden aus
 * dem Gang (`passage`) mit `way`, ohne Deko, in der Gegend der Welt; daneben ihre Wand (`wall`), auch schräg. Neben
 * dem Ende des Gangs nur, wo der Felsring schon endet; Boden der Welt selbst (ihre Gegend, nicht ihre Wand) bleibt.
 * Liefert seine Felder und die des Gangs als "x,y" (dort wohnt kein Tier)
 */
export function arrivalOf(
  gang: Gang,
  aside: Aside,
  mouth: number,
  passage: (x: number, y: number) => Cell,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
  { region, way, wall: rock }: Arrival,
): Set<string> {
  const cells = stegOf(gang, aside, mouth);
  const on = new Set(cells.map(([u, t]) => key(u, t)));
  for (const [u, t] of cells) {
    const p = gang.at(u, t);
    put(p, { ...passage(...p), ...way, deco: null, region, biome: region });
  }
  const wall = (u: number, t: number) =>
    t > gang.end || (Math.abs(u) > gang.half + gang.wall && !map.has(key(...gang.at(u, t))));
  for (const [u, t] of cells)
    for (const [du, dt] of AROUND) {
      const [nu, nt] = [u + du, t + dt];
      const here = map.get(key(...gang.at(nu, nt)));
      const floor = here?.region === region && here.deco !== rock.deco;
      if (!on.has(key(nu, nt)) && !floor && wall(nu, nt)) put(gang.at(nu, nt), rock);
    }
  const out = new Set<string>();
  for (const [u, t] of cells) out.add(key(...gang.at(u, t)));
  for (let t = gang.depth; t <= gang.end; t++)
    for (let u = -gang.half; u <= gang.half; u++) out.add(key(...gang.at(u, t)));
  return out;
}
