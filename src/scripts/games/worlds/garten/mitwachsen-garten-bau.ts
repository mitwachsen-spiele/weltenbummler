// Garten oben von innen – Bau (#255 X1, Schritt b „Tür und Zone 1“; Plan docs/games/garten-oben.md): die Zonen aus den
// Text-Plänen (mitwachsen-garten.ts) in den Platz des Gartens an der Stelle weit weg (`FAR_SLOTS.garten`), mit dem
// neutralen Baukasten (`buildInside` aus mitwachsen-inside.ts) wie die Etagen der Pyramide. Kein Bett drinnen
// (`bed: 'draussen'`): Das Höhlenbett unten an der Wurzeltreppe ist das Bett, Mond-Knopf, Schlaf und Neustart führen
// dorthin (#255 K1, `homeIn`). Gebaut wird nur, was schon fertig ist (`GARTEN_BUILT`): seit Schritt b der Wurzeltunnel,
// seit Schritt c auch die Moosstufen und das Kristall-Glashaus, seit Schritt d (#255 X1d) der Garten im Lichtschacht.
// Alle Wurzeltreppen `U`, `V` und `W` sind offen. (Eine Treppe, deren Zone fehlt, wäre zu: ein Stück Wurzelwerk, gegen
// das man sanft stößt; so war es bis Schritt d mit `W`.)
// Felder: Boden aus festgetretener Erde (Gelände `grotto` der Grotte), Höhen aus dem Plan (der Tunnel steigt bis 3);
// Wände 2 über dem Boden neben ihnen, aus dem Fels der Grotte. Die festen Stücke der Zonen (niedrige Mauer `m`, Erdhügel
// `h`, Lichtfänger `L`, Teich `~`, Sonnenblume `O`) liegen in der Gegend auf der Höhe des Bodens neben ihnen und sind fest
// (wie der Sarkophag der Pyramide): So zählt die Ansicht sie zum Raum und zeichnet sie als Dinge, nicht als Fels.
// Was man sieht, zeichnet die Ansicht drinnen (mitwachsen-garten-look.ts), nicht das Gelände.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Garten oben: Tür und Zone 1 (#255 X1b)“ und „Garten oben: Zonen
// 2 und 3 (#255 X1c)“)

import type { Cell } from '../../mitwachsen-cell';
import { buildInside, type InsideFloor, type InsideStair } from '../../mitwachsen-inside';
import type { InsideBuilt, InsideSlot } from '../../mitwachsen-pack-types';
import {
  FIXED,
  GARTEN,
  GARTEN_DOOR,
  GARTEN_STAIRS,
  GLASHAUS,
  MOOSSTUFEN,
  WALK,
  WURZELTUNNEL,
  ZONE_GAP,
} from './mitwachsen-garten';

/**
 * Die Zonen, die schon gebaut werden, in der Reihe des Hauptwegs: seit Schritt b der Wurzeltunnel, seit Schritt c die
 * Moosstufen und das Glashaus, seit Schritt d der Garten im Lichtschacht: alle vier
 */
export const GARTEN_BUILT: readonly InsideFloor[] = [WURZELTUNNEL, MOOSSTUFEN, GLASHAUS, GARTEN];

/** Wurzeltreppen zwischen gebauten Zonen (beide Enden gebaut); seit Schritt c `U` und `V`, seit Schritt d auch `W` */
export const builtStairs = (floors: readonly InsideFloor[]): InsideStair[] =>
  GARTEN_STAIRS.filter((s) => s.floors.every((id) => floors.some((f) => f.id === id)));

/** Die Wurzeltreppe hinauf, deren nächste Zone noch nicht gebaut ist: zu (Zeichen der Treppen ohne Paar) */
export const closedStairs = (floors: readonly InsideFloor[]): Set<string> => {
  const open = new Set(builtStairs(floors).map((s) => s.ch));
  return new Set(GARTEN_STAIRS.filter((s) => !open.has(s.ch)).map((s) => s.ch));
};

/** Boden der Zonen: festgetretene Erde der Grotte, begehbar, Gegend `garten` */
const FLOOR: Cell = { h: 1, ground: 'grotto', deco: null, region: 'garten', solid: false, biome: 'hoehle' };
/** Mauerwerk und Wände: Fels der Grotte, 2 über dem Boden, fest (Rand, wie die Klippen der Grotte) */
export const ROCK: Cell = { h: 3, ground: 'grotto', deco: null, region: 'border', solid: true, biome: 'hoehle' };

/**
 * Ein Feld des Gartens aus seinem Zeichen im Plan und seiner Höhe (`level`, Boden 0): Der Boden liegt so viel höher,
 * eine Wand steht 2 über dem höchsten Boden neben ihr. `closed`: Zeichen der Wurzeltreppen, die noch zu sind (fest, in
 * der Gegend: Die Ansicht zeichnet dort das Wurzelwerk). Ein festes Stück (`FIXED`) liegt fest in der Gegend auf der
 * Höhe des höchsten Bodens neben ihm (die niedrige Mauer also auf der oberen Stufe); die Ansicht zeichnet es
 */
export function cellOf(ch: string, level = 0, closed: ReadonlySet<string> = new Set()): Cell {
  if (closed.has(ch) || FIXED.has(ch)) return { ...FLOOR, h: 1 + level, solid: true };
  if (WALK.has(ch)) return level ? { ...FLOOR, h: 1 + level } : FLOOR;
  return level ? { ...ROCK, h: 3 + level } : ROCK;
}

/**
 * Den Garten in seinen Platz an der Stelle weit weg bauen (`WorldPack.inside`, aus `buildWithin` in mitwachsen-ferne.ts):
 * Fels überall, darin die gebauten Zonen, ohne Bett, mit dem Weg durch die Tür `T` (die Wurzeltreppe hinab ans
 * Höhlenbett) und den Wurzeltreppen zwischen gebauten Zonen (`InsideBuilt.way`)
 */
export function buildGarten(
  _seed: number,
  slot: InsideSlot,
  map: Map<string, Cell>,
  floors: readonly InsideFloor[] = GARTEN_BUILT,
): InsideBuilt {
  const closed = closedStairs(floors);
  return buildInside(slot, floors, map, {
    fill: ROCK,
    cellOf: (ch, level) => cellOf(ch, level, closed),
    walk: (ch) => WALK.has(ch) && !closed.has(ch),
    gap: ZONE_GAP,
    door: GARTEN_DOOR.ch,
    stairs: builtStairs(floors),
    bed: 'draussen',
  });
}
