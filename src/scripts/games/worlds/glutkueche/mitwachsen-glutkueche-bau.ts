// Die Glutküche von innen – Bau (#255 X4, Schritt b „Tür und Zone 1“; Plan docs/games/glutkueche.md): die Zonen aus den
// Text-Plänen (mitwachsen-glutkueche.ts) in den Platz der Glutküche an der Stelle weit weg (`FAR_SLOTS.glutkueche`), mit
// dem neutralen Baukasten (`buildInside` aus mitwachsen-inside.ts) wie die Zonen des Gartens oben und der Eisgrotte. Das
// Bett steht drinnen (`bed: 'drinnen'`): Oma Glimms Ofenbett in der Gästestube gleich hinter der Ofenklappe; Mond-Knopf,
// Schlaf und Neustart führen dorthin (wie die Bettkammer der Pyramide). Gebaut wird nur, was schon fertig ist
// (`GLUTKUECHE_BUILT`): seit Schritt b der warme Gang. Die Treppe `U` hinab in die Backstube ist zu, bis Schritt c die
// Backstube baut (`stairsClosed`): eine kleine Holztür mit Kupferbeschlag, gegen die man sanft stößt.
// Felder: Boden aus Terrakotta-Platten (Gelände `basalt`, gebrannter Stein), Höhen aus dem Plan; Wände 2 über dem Boden
// neben ihnen, aus dunklem Basalt. Die Stücke in der Wand (das Bild der Durchreiche `h`) sind Wand; die Ansicht drinnen
// malt sie auf die Seite zum Gang. Was man sieht, zeichnet die Ansicht drinnen (mitwachsen-glutkueche-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Tür und Zone 1 (#255 X4b)“)

import type { Cell } from '../../mitwachsen-cell';
import { BED, buildInside, type InsideFloor } from '../../mitwachsen-inside';
import { stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { InsideBuilt, InsideSlot } from '../../mitwachsen-pack-types';
import { GLUTKUECHE_DOOR, GLUTKUECHE_STAIRS, WALK, WARMGANG, ZONE_GAP } from './mitwachsen-glutkueche';

/** Die Zonen, die schon gebaut werden, in der Reihe des Hauptwegs: seit Schritt b der warme Gang */
export const GLUTKUECHE_BUILT: readonly InsideFloor[] = [WARMGANG];

/** Boden der Zonen: Terrakotta-Platten, begehbar, Gegend `glutkueche` */
const FLOOR: Cell = { h: 1, ground: 'basalt', deco: null, region: 'glutkueche', solid: false, biome: 'lava' };
/** Wände und das Mauerwerk dazwischen: dunkler Basalt, 2 über dem Boden, fest (Rand) */
export const MAUER: Cell = { h: 3, ground: 'basalt', deco: null, region: 'border', solid: true, biome: 'lava' };

/**
 * Ein Feld der Glutküche aus seinem Zeichen im Plan und seiner Höhe (`level`, Boden 0): Der Boden liegt so viel höher,
 * eine Wand steht 2 über dem höchsten Boden neben ihr. Das Ofenbett `B` ist fest (gezeichnet als Bett der Gästestube);
 * jede Treppe, die noch zu ist (`closed`), liegt fest in der Gegend auf der Höhe des Bodens
 */
export function cellOf(ch: string, level = 0, closed: ReadonlySet<string> = new Set()): Cell {
  const h = 1 + level;
  if (ch === BED) return { ...FLOOR, h, deco: 'bed', solid: true };
  if (closed.has(ch)) return { ...FLOOR, h, solid: true };
  if (WALK.has(ch)) return level ? { ...FLOOR, h } : FLOOR;
  return level ? { ...MAUER, h: 3 + level } : MAUER;
}

/**
 * Die Glutküche in ihren Platz an der Stelle weit weg bauen (`WorldPack.inside`, aus `buildWithin` in
 * mitwachsen-ferne.ts): Basalt überall, darin die gebauten Zonen mit dem Ofenbett, mit dem Weg durch die Tür `T` (die
 * Ofenklappe) und den Treppen zwischen gebauten Zonen (`InsideBuilt.way`)
 */
export function buildGlutkueche(
  _seed: number,
  slot: InsideSlot,
  map: Map<string, Cell>,
  floors: readonly InsideFloor[] = GLUTKUECHE_BUILT,
): InsideBuilt {
  const closed = stairsClosed(GLUTKUECHE_STAIRS, floors);
  return buildInside(slot, floors, map, {
    fill: MAUER,
    cellOf: (ch, level) => cellOf(ch, level, closed),
    walk: (ch) => WALK.has(ch) && !closed.has(ch),
    gap: ZONE_GAP,
    door: GLUTKUECHE_DOOR.ch,
    stairs: stairsBuilt(GLUTKUECHE_STAIRS, floors),
    bed: 'drinnen',
  });
}
