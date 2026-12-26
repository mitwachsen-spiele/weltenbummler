// Die Eisgrotte von innen – Bau (#255 X3, Schritt b „Tür und Zone 1“; Plan docs/games/eisgrotte.md): die Zonen aus den
// Text-Plänen (mitwachsen-eisgrotte.ts) in den Platz der Eisgrotte an der Stelle weit weg (`FAR_SLOTS.eisgrotte`), mit
// dem neutralen Baukasten (`buildInside` aus mitwachsen-inside.ts) wie die Zonen des Gartens oben. Das Bett steht
// drinnen (`bed: 'drinnen'`): das Schneebett der Iglu-Bettkammer gleich hinter dem Spalt; Mond-Knopf, Schlaf und
// Neustart führen dorthin (wie die Bettkammer der Pyramide). Gebaut wird nur, was schon fertig ist (`EISGROTTE_BUILT`):
// seit Schritt b der Eisgang. Eine Eistreppe, deren andere Zone noch fehlt, ist zu (`stairsClosed`): ein gefrorener
// Vorhang aus Eiszapfen, gegen den man sanft stößt; so ist es bis Schritt c mit `U` hinab in die Klingende Halle.
// Felder: Boden aus festem Schnee (Gelände `snow`, die Schritte knirschen), Höhen aus dem Plan; Wände 2 über dem Boden
// neben ihnen, aus Eis. Die Stücke in der Wand (Fenster `F`, Spiegelwand `Y`, Schmelzwand `G` und ihr Bild `g`) sind
// Wand; die Ansicht drinnen malt sie auf die Seite zum Gang. Die große Flocke `X` liegt fest in der Gegend auf der Höhe
// des Bodens (wie der Sarkophag der Pyramide). Was man sieht, zeichnet die Ansicht drinnen (mitwachsen-eisgrotte-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Tür und Zone 1 (#255 X3b)“)

import type { Cell } from '../../mitwachsen-cell';
import { BED, buildInside, type InsideFloor } from '../../mitwachsen-inside';
import { stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { InsideBuilt, InsideSlot } from '../../mitwachsen-pack-types';
import { EIS, EISGANG, EISGROTTE_DOOR, EISGROTTE_STAIRS, FLOCKE, WALK, ZONE_GAP } from './mitwachsen-eisgrotte';

/** Die Zonen, die schon gebaut werden, in der Reihe des Hauptwegs: seit Schritt b der Eisgang */
export const EISGROTTE_BUILT: readonly InsideFloor[] = [EISGANG];

/** Boden der Zonen: fester Schnee, begehbar, Gegend `eisgrotte` */
const FLOOR: Cell = { h: 1, ground: 'snow', deco: null, region: 'eisgrotte', solid: false, biome: 'eis' };
/** Wände und das Eis dazwischen: blaues Eis, 2 über dem Boden, fest (Rand, wie die Eisklippen des Tals) */
export const ICE: Cell = { h: 3, ground: 'ice', deco: null, region: 'border', solid: true, biome: 'eis' };

/**
 * Ein Feld der Eisgrotte aus seinem Zeichen im Plan und seiner Höhe (`level`, Boden 0): Der Boden liegt so viel höher,
 * eine Wand steht 2 über dem höchsten Boden neben ihr. Das Schneebett `B` ist fest (gezeichnet als Bett der
 * Iglu-Bettkammer); das dicke Eis des Sees `e` ist Boden aus Eis; die große Flocke und jede Eistreppe, die noch zu ist
 * (`closed`), liegen fest in der Gegend auf der Höhe des Bodens
 */
export function cellOf(ch: string, level = 0, closed: ReadonlySet<string> = new Set()): Cell {
  const h = 1 + level;
  if (ch === BED) return { ...FLOOR, h, deco: 'bed', solid: true };
  if (closed.has(ch) || ch === FLOCKE) return { ...FLOOR, h, solid: true };
  if (ch === EIS) return { ...FLOOR, h, ground: 'ice' };
  if (WALK.has(ch)) return level ? { ...FLOOR, h } : FLOOR;
  return level ? { ...ICE, h: 3 + level } : ICE;
}

/**
 * Die Eisgrotte in ihren Platz an der Stelle weit weg bauen (`WorldPack.inside`, aus `buildWithin` in mitwachsen-ferne.ts):
 * Eis überall, darin die gebauten Zonen mit dem Schneebett, mit dem Weg durch die Tür `T` (der Spalt im Eisfall) und den
 * Eistreppen zwischen gebauten Zonen (`InsideBuilt.way`)
 */
export function buildEisgrotte(
  _seed: number,
  slot: InsideSlot,
  map: Map<string, Cell>,
  floors: readonly InsideFloor[] = EISGROTTE_BUILT,
): InsideBuilt {
  const closed = stairsClosed(EISGROTTE_STAIRS, floors);
  return buildInside(slot, floors, map, {
    fill: ICE,
    cellOf: (ch, level) => cellOf(ch, level, closed),
    walk: (ch) => WALK.has(ch) && !closed.has(ch),
    gap: ZONE_GAP,
    door: EISGROTTE_DOOR.ch,
    stairs: stairsBuilt(EISGROTTE_STAIRS, floors),
    bed: 'drinnen',
  });
}
