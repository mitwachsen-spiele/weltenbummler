// Garten oben von innen – Dinge der Zone 4, des Gartens im Lichtschacht (#255 X1d): Toks Korb-Aufzug in seiner Nische,
// kleine Blumen im Moos in den Farben der Knospis und der Kranz aus lila Kristall am Rand (Hub-Seite: „am Rand ein Kranz
// aus lila Kristall, damit es nach Grotte aussieht und nicht nach Lichtung oder Wald“). Neben mitwachsen-garten-look.ts,
// das sie zu den Dingen des Gartens legt; rein, ohne DOM. Kein Gold, kein Rot.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Garten oben: Zone 4 und die Geschichte (#255 X1d)“)

import type { Part } from '../../../../lib/games/front';
import { cellHash, wallSpots, type LookGrid, type WallSpot } from '../../mitwachsen-inside-look';
import { planCells, placeMap } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { GARTEN, GARTEN_PLACE, WALK } from './mitwachsen-garten';

/** Farben: Weidenkorb, Seil, Querholz aus Wurzel, Moos, lila Kristall, die helle Mitte der Blümchen */
export const OBEN_COLORS = {
  wicker: '#a8845a',
  wickerTop: '#c4a274',
  band: '#5c4430',
  rope: '#d8c8a8',
  root: '#7b5b3e',
  rootLight: '#9a7650',
  moss: '#86b45a',
  crystal: '#cbacff',
  crystalLight: '#e6d8ff',
  flowerHeart: '#fff6dc',
} as const;
const C = OBEN_COLORS;

/** Felder eines Zeichens im Garten (Zone 4) auf der Karte */
function cellsOn(world: World, ch: string): (readonly [number, number])[] {
  const at = placeMap(world, 'garten', GARTEN_PLACE);
  return at ? planCells(GARTEN_PLACE, GARTEN.id, ch).map(([c, r]) => at(GARTEN.id, c, r)) : [];
}

/** Alle Felder des Gartens (Zone 4) auf der Karte, als „x,y“ */
function gardenKeys(world: World): Set<string> {
  const at = placeMap(world, 'garten', GARTEN_PLACE);
  const out = new Set<string>();
  if (at)
    GARTEN.rows.forEach((row, r) =>
      [...row].forEach((ch, c) => {
        if (WALK.has(ch)) out.add(at(GARTEN.id, c, r).join(','));
      }),
    );
  return out;
}

/** Höhe des Querholzes über dem Korb-Aufzug, an dem die Seile hängen (Felder über dem Boden) */
export const KORB_BEAM = 2.6;

/**
 * Toks Korb-Aufzug in seiner Nische (`K`, zwei Felder): ein runder Weidenkorb über beide Felder, offen nach vorn, mit
 * einem Rand oben; zwei Seile von seinen Ecken hinauf zu einem Querholz aus Wurzel, das in den Wänden steckt. Kein Gold
 */
export function korbParts(world: World, grid: LookGrid): Part[] {
  const cells = cellsOn(world, 'K');
  if (!cells.length) return [];
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs) + 1, Math.min(...ys), Math.max(...ys) + 1];
  const h = grid.cell(cells[0]![0], cells[0]![1]).h;
  const [w, d] = [x1 - x0, y1 - y0];
  const out: Part[] = [
    // Boden und Wand des Korbs (etwas kleiner als die Nische), ein heller Rand obenauf
    [x0 + 0.12, y0 + 0.12, h, w - 0.24, d - 0.24, 0.08, C.wicker, C.wickerTop],
    [x0 + 0.12, y0 + 0.12, h + 0.08, w - 0.24, 0.1, 0.42, C.wicker, C.wickerTop],
    [x0 + 0.12, y1 - 0.22, h + 0.08, w - 0.24, 0.1, 0.42, C.wicker, C.wickerTop],
    [x0 + 0.12, y0 + 0.12, h + 0.08, 0.1, d - 0.24, 0.42, C.wicker, C.wickerTop],
    [x1 - 0.22, y0 + 0.12, h + 0.08, 0.1, d - 0.24, 0.42, C.wicker, C.wickerTop],
    [x0 + 0.1, y0 + 0.1, h + 0.5, w - 0.2, d - 0.2, 0.05, C.wickerTop, C.wickerTop],
  ];
  // die Flechtstreifen: dunklere Bänder um den Korb
  for (const z of [0.2, 0.34]) out.push([x0 + 0.1, y0 + 0.1, h + z, w - 0.2, d - 0.2, 0.03, C.band, C.band]);
  // zwei Seile an den Ecken hinauf zum Querholz, das quer über der Nische liegt
  const long = w >= d;
  const ends: [number, number][] = long
    ? [
        [x0 + 0.3, (y0 + y1) / 2],
        [x1 - 0.3, (y0 + y1) / 2],
      ]
    : [
        [(x0 + x1) / 2, y0 + 0.3],
        [(x0 + x1) / 2, y1 - 0.3],
      ];
  for (const [ex, ey] of ends) out.push([ex - 0.03, ey - 0.03, h + 0.55, 0.06, 0.06, KORB_BEAM - 0.55, C.rope, C.rope]);
  out.push(
    long
      ? [x0 - 0.1, (y0 + y1) / 2 - 0.09, h + KORB_BEAM, w + 0.2, 0.18, 0.18, C.root, C.rootLight]
      : [(x0 + x1) / 2 - 0.09, y0 - 0.1, h + KORB_BEAM, 0.18, d + 0.2, 0.18, C.root, C.rootLight],
  );
  return out;
}

/** Anteil der Moosfelder im Garten mit kleinen Blumen; nie auf Treppe, Ankunft, Korb oder vor der Sonnenblume */
export const BLUMEN = { share: 0.07 } as const;

/**
 * Kleine Blumen im Moos des Gartens: je ein Stiel mit einer Blüte aus vier Blättchen um eine helle Mitte, in den Farben
 * der Knospis (fest je Feld); so flach, dass sie nie im Weg sind
 */
export function blumenParts(world: World, grid: LookGrid): Part[] {
  const keep = new Set(['W', 'K', '9'].flatMap((ch) => cellsOn(world, ch)).map(([x, y]) => `${x},${y}`));
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, '.')) {
    if (keep.has(`${x},${y}`) || cellHash(x, y, 53) >= BLUMEN.share) continue;
    const h = grid.cell(x, y).h;
    const color = BLUMEN_FARBEN[Math.floor(cellHash(x, y, 54) * BLUMEN_FARBEN.length)]!;
    const [mx, my] = [x + 0.25 + cellHash(x, y, 55) * 0.5, y + 0.25 + cellHash(x, y, 56) * 0.5];
    out.push(
      [mx - 0.02, my - 0.02, h, 0.04, 0.04, 0.16, C.moss, C.moss],
      [mx - 0.1, my - 0.03, h + 0.16, 0.2, 0.06, 0.03, color, color],
      [mx - 0.03, my - 0.1, h + 0.16, 0.06, 0.2, 0.03, color, color],
      [mx - 0.03, my - 0.03, h + 0.17, 0.06, 0.06, 0.03, C.flowerHeart, C.flowerHeart],
    );
  }
  return out;
}

/** Die Farben der Blümchen im Moos: dieselben wie die Blüten der Knospis (kein Rot, kein Gold) */
const BLUMEN_FARBEN = ['#c9a6ff', '#ffb3dc', '#9fd4ff', '#fff2a8', '#f6f2ff'] as const;

/** Der Kranz aus lila Kristall am Rand des Gartens (Schritt d): dichter als im Saal */
export const KRANZ = { share: 0.45, gap: 2 } as const;

/**
 * Wo am Rand des Gartens lila Kristalle stehen (der Kranz), nie an den Feldern `keep` (Tür, Treppen, Funde, Korb,
 * Ankunft) und nicht dort, wo schon Moos steht (`taken`, die Plätze von `gartenClutterSpots`)
 */
export function kranzSpots(
  world: World,
  grid: LookGrid,
  keep: readonly (readonly [number, number])[],
  taken: ReadonlySet<string>,
): WallSpot[] {
  const garden = gardenKeys(world);
  return wallSpots(grid, world, {
    share: KRANZ.share,
    salt: 57,
    gap: KRANZ.gap,
    keep,
    near: 1,
    skip: (x, y) => !garden.has(`${x},${y}`) || taken.has(`${x},${y}`),
  });
}

/** Ein lila Kristall des Kranzes dicht an der Wand (Mitte `mx`, `my`): hoch, mit zwei kleinen daneben, fest je Feld */
export function kranzCrystal(x: number, y: number, h: number, mx: number, my: number): Part[] {
  const tall = 0.8 + cellHash(x, y, 58) * 0.9;
  return [
    [mx - 0.12, my - 0.12, h, 0.24, 0.24, tall, C.crystal, C.crystalLight],
    [mx - 0.06, my - 0.06, h + tall, 0.12, 0.12, 0.12, C.crystalLight, C.crystalLight],
    [mx + 0.1, my - 0.2, h, 0.14, 0.14, tall * 0.55, C.crystalLight, C.crystalLight],
    [mx - 0.22, my + 0.08, h, 0.12, 0.12, tall * 0.4, C.crystal, C.crystalLight],
  ];
}
