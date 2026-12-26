// Die Eisgrotte von innen – Bau (#255 X3, Schritte b „Tür und Zone 1“, c „Zonen 2 und 3“ und d „Zone 4 mit der
// Geschichte“; Plan docs/games/eisgrotte.md): die Zonen aus den Text-Plänen (mitwachsen-eisgrotte.ts) in den Platz der Eisgrotte an der Stelle weit weg (`FAR_SLOTS.eisgrotte`), mit
// dem neutralen Baukasten (`buildInside` aus mitwachsen-inside.ts) wie die Zonen des Gartens oben. Das Bett steht
// drinnen (`bed: 'drinnen'`): das Schneebett der Iglu-Bettkammer gleich hinter dem Spalt; Mond-Knopf, Schlaf und
// Neustart führen dorthin (wie die Bettkammer der Pyramide). Gebaut wird nur, was schon fertig ist (`EISGROTTE_BUILT`):
// seit Schritt b der Eisgang, seit Schritt c (#255 X3c) dazu die Klingende Halle und der Stille Eissee, seit Schritt d
// (#255 X3d) der Flockensaal: alle vier, alle Eistreppen `U`, `V` und `W` offen. Eine Eistreppe, deren andere Zone noch
// fehlt, wäre zu (`stairsClosed`): ein gefrorener Vorhang aus Eiszapfen, gegen den man sanft stößt; so war es bis
// Schritt d mit `W` hinab in den Flockensaal.
// Felder: Boden aus festem Schnee (Gelände `snow`, die Schritte knirschen), Höhen aus dem Plan; Wände 2 über dem Boden
// neben ihnen, aus Eis. Die Stücke in der Wand (Fenster `F`, Spiegelwand `Y`, Schmelzwand `G` und ihr Bild `g`) sind
// Wand; die Ansicht drinnen malt sie auf die Seite zum Gang. Die große Flocke `X` liegt fest in der Gegend auf der Höhe
// des Bodens (wie der Sarkophag der Pyramide). Der See ist Boden aus Eis (Gelände `ice`), auch seine Mitte `7`: eben auf
// der Höhe des Ufers, nichts bricht, nichts rutscht (das Eis-Gelände rutscht nur draußen auf Schlittschuhbahnen). Was man sieht, zeichnet die Ansicht drinnen (mitwachsen-eisgrotte-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Eisgrotte: Tür und Zone 1 (#255 X3b)“, „Eisgrotte: Zonen 2
// und 3 (#255 X3c)“ und „Eisgrotte: Zone 4 und die Geschichte (#255 X3d)“)

import type { Cell } from '../../mitwachsen-cell';
import { BED, buildInside, type InsideFloor } from '../../mitwachsen-inside';
import { stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { InsideBuilt, InsideSlot } from '../../mitwachsen-pack-types';
import {
  EIS,
  EISGANG,
  EISGROTTE_DOOR,
  EISGROTTE_STAIRS,
  EISSEE,
  FLOCKE,
  FLOCKENSAAL,
  KLANGHALLE,
  WALK,
  ZONE_GAP,
} from './mitwachsen-eisgrotte';

/**
 * Die Zonen, die schon gebaut werden, in der Reihe des Hauptwegs: seit Schritt b der Eisgang, seit Schritt c die
 * Klingende Halle und der Stille Eissee, seit Schritt d der Flockensaal: alle vier
 */
export const EISGROTTE_BUILT: readonly InsideFloor[] = [EISGANG, KLANGHALLE, EISSEE, FLOCKENSAAL];

/** Felder aus Eis im See: das dicke Eis `e` und die Mitte des Sees (Raum 7, im Plan nur ein Merkfeld) */
export const ON_ICE: ReadonlySet<string> = new Set([EIS, '7']);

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
  if (ON_ICE.has(ch)) return { ...FLOOR, h, ground: 'ice' };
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
