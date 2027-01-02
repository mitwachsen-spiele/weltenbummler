// Kleine Helfer für Dinge drinnen an Wänden und auf Feldern (#255 X7c, aus Biberbau und Lichternetz gezogen) – rein,
// ohne DOM und Three.js, nur für Welt-Pakete (Architektur-Regel `inside-is-for-packs`): eine Fläche an der Wand quer
// über Felder, die Wände neben einem Boden-Feld, zusammenhängende Stücke von Feldern, runde Flecken an der Wand und am
// Boden. In den Typen kommt kein bestimmter Ort vor.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Zonen 2 und 3 (#255 X7c)“)

import type { Dir, Fine, Part } from '../../lib/games/front';
import { STEP, across, type LookGrid } from './mitwachsen-inside-look';

/**
 * Eine Fläche an der Wand quer über `cells` (Richtung `to` von den Feldern in die Wand): liefert einen Quader von `lo`
 * bis `hi` entlang der Wand, auf Höhe `z`, `dz` hoch, `depth` tief in den Gang (#255 X7c aus Biberbau und Lichternetz
 * hierher, für Fenster, Klappen und Nischen, die man vom Gang aus sieht)
 */
export function wallFace(cells: readonly (readonly [number, number])[], to: Dir) {
  const { x0, x1, y0, y1, flat } = across(cells, to);
  const [dx, dy] = STEP[to];
  return (
    lo: number,
    hi: number,
    z: number,
    dz: number,
    depth: number,
    color: string,
    top: string,
    fine?: Fine,
  ): Part =>
    flat
      ? [lo, dy > 0 ? y1 - depth : y0, z, hi - lo, depth, dz, color, top, undefined, fine]
      : [dx > 0 ? x1 - depth : x0, lo, z, depth, hi - lo, dz, color, top, undefined, fine];
}

/** Eine Fläche an der Wand, wie `wallFace` sie liefert */
export type WallFace = ReturnType<typeof wallFace>;

/**
 * Richtungen von einem Boden-Feld zu Wänden neben ihm, in der Reihe Westen, Osten, Norden, Süden (für Dinge an der
 * Rückwand eines Nebenraums; #255 X7c aus Biberbau und Lichternetz hierher)
 */
export function wallsBeside(grid: LookGrid, x: number, y: number): Dir[] {
  return (['w', 'e', 'n', 's'] as const).filter((d) => grid.cell(x + STEP[d][0], y + STEP[d][1]).wall);
}

/**
 * Zusammenhängende Stücke von Feldern (Kante an Kante), etwa die Felder eines Fensters oder eines Knotens, in der Reihe
 * ihres ersten Felds (#255 X7c aus dem Biberbau hierher)
 */
export function cellGroups(cells: readonly (readonly [number, number])[]): (readonly [number, number])[][] {
  const left = new Map(cells.map((p) => [`${p[0]},${p[1]}`, p]));
  const out: (readonly [number, number])[][] = [];
  for (const p of cells) {
    if (!left.delete(`${p[0]},${p[1]}`)) continue;
    const group = [p];
    for (let i = 0; i < group.length; i++) {
      const [x, y] = group[i]!;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const q = left.get(`${x + dx},${y + dy}`);
        if (q && left.delete(`${x + dx},${y + dy}`)) group.push(q);
      }
    }
    out.push(group);
  }
  return out;
}

/**
 * Ein runder Fleck an einer Wand (`face` aus `wallFace`): in `rows` Reihen, Mitte `mid` entlang und `zm` hoch, Halbmesser
 * `r`, `depth` tief in den Gang (#255 X7c aus dem Lichternetz hierher, für Fenster, Mulden und Klappen)
 */
export function roundOnWall(
  face: WallFace,
  mid: number,
  zm: number,
  r: number,
  rows: number,
  depth: number,
  color: string,
  top: string,
  fine?: Fine,
): Part[] {
  const out: Part[] = [];
  for (let i = 0; i < rows; i++) {
    const dz = -r + ((2 * r) / rows) * (i + 0.5);
    const half = Math.sqrt(Math.max(0, r * r - dz * dz));
    out.push(face(mid - half, mid + half, zm + dz - r / rows, (2 * r) / rows, depth, color, top, fine));
  }
  return out;
}

/**
 * Eine runde, flache Scheibe am Boden um (cx, cy) mit Halbmessern `rx`, `ry`, in `rows` Streifen, auf Höhe `z`, `dz`
 * hoch (#255 X7c aus dem Lichternetz hierher, für Löcher, Polster und Knoten)
 */
export function roundOnFloor(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  z: number,
  dz: number,
  rows: number,
  color: string,
  top: string,
  fine?: Fine,
): Part[] {
  const out: Part[] = [];
  for (let i = 0; i < rows; i++) {
    const dy = -ry + ((2 * ry) / rows) * (i + 0.5);
    const half = rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2));
    out.push([cx - half, cy + dy - ry / rows, z, 2 * half, (2 * ry) / rows, dz, color, top, undefined, fine]);
  }
  return out;
}
