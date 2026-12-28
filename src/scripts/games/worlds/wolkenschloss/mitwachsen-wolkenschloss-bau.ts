// Das Wolkenschloss von innen – Bau (#255 X5, Schritt b „Tür und Zone 1“; Plan docs/games/wolkenschloss.md): die Zonen
// aus den Text-Plänen (mitwachsen-wolkenschloss.ts) in den Platz des Wolkenschlosses an der Stelle weit weg
// (`FAR_SLOTS.wolkenschloss`), mit dem neutralen Baukasten (`buildInside` aus mitwachsen-inside.ts) wie die Zonen der
// Glutküche. Gebaut wird nur, was schon fertig ist (`WOLKENSCHLOSS_BUILT`): seit Schritt b die Wolkenwege. Das Tor `U`
// in den Schlosshof ist zu, bis Schritt c den Hof baut (`stairsClosed`): ein Tor aus Wolkenstein mit zwei Flügeln, gegen
// das man sanft stößt. Das Himmelbett steht im Gästezimmer des Hofs; bis dahin gibt es drinnen kein Bett (`bed:
// 'draussen'`): Mond-Knopf, Schlaf und Neustart führen ins Wolkenbett draußen, wenige Schritte vom Aufzug-Wölkchen (wie
// das Höhlenbett des Gartens oben).
// Felder: Boden aus Wolke (Gelände `cloud`), Höhen aus dem Plan; der weiche Wulst am Rand (`#`) eine halbe Stufe über
// dem Boden neben ihm (Hub-Seite: „Der Wulst am Rand hält ihn“), so sieht man über ihn hinweg in den Himmel; der offene
// Himmel (`~`) ist fest und liegt tief unten (`SKY_H`): Dort zeichnet die Ansicht drinnen den Dunst (Hub-Seite: „unten
// Dunst statt Abgrund“), er gehört zur Gegend, damit die Kamera ihn wie Boden sieht und über ihn hinwegschaut. Was man
// sieht, zeichnet die Ansicht drinnen (mitwachsen-wolkenschloss-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Tür und Zone 1 (#255 X5b)“)

import type { Cell } from '../../mitwachsen-cell';
import { BED, buildInside, type InsideFloor } from '../../mitwachsen-inside';
import { stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { InsideBuilt, InsideSlot } from '../../mitwachsen-pack-types';
import { HIMMEL, WALK, WOLKENSCHLOSS_DOOR, WOLKENSCHLOSS_STAIRS, ZONE_GAP } from './mitwachsen-wolkenschloss';
import { WOLKENWEGE } from './mitwachsen-wolkenschloss-zonen';

/** Die Zonen, die schon gebaut werden, in der Reihe des Hauptwegs: seit Schritt b die Wolkenwege */
export const WOLKENSCHLOSS_BUILT: readonly InsideFloor[] = [WOLKENWEGE];

/** Höhe des Bodens auf Höhe 0 des Plans; der Dunst des offenen Himmels liegt so tief (`SKY_H`) */
export const BASE_H = 2;
/** Höhe des offenen Himmels: zwei Stufen unter den Wolkenwegen, dort liegt der Dunst */
export const SKY_H = 0;

/** Boden der Zonen: Wolke, begehbar, Gegend `wolkenschloss` */
const FLOOR: Cell = { h: BASE_H, ground: 'cloud', deco: null, region: 'wolkenschloss', solid: false, biome: 'wolken' };
/** So hoch steht der weiche Wulst über dem Boden daneben: niedrig, ein weicher Rand, kein Mauerwerk */
export const WULST_UP = 0.5;
/** Der weiche Wulst am Rand: Wolke, eine halbe Stufe über dem Boden daneben, fest (Rand) */
export const WULST: Cell = {
  h: BASE_H + WULST_UP,
  ground: 'cloud',
  deco: null,
  region: 'border',
  solid: true,
  biome: 'wolken',
};
/** Offener Himmel: fest, tief unten (der Dunst), gehört zur Gegend (die Ansicht drinnen zeichnet ihn) */
export const SKY: Cell = {
  h: SKY_H,
  ground: 'cloud',
  deco: null,
  region: 'wolkenschloss',
  solid: true,
  biome: 'wolken',
};
/** Was zwischen den Zonen liegt: Himmel unter den Zonen, auf der Höhe des Dunstes, fest (Rand) */
export const FUELLE: Cell = { h: SKY_H, ground: 'cloud', deco: null, region: 'border', solid: true, biome: 'wolken' };

/**
 * Ein Feld des Wolkenschlosses aus seinem Zeichen im Plan und seiner Höhe (`level`, Boden 0): Der Boden liegt so viel
 * höher, der Wulst eine halbe Stufe über dem höchsten Boden neben ihm, der Himmel tief unten; jede Treppe, die noch zu ist
 * (`closed`), liegt fest in der Gegend auf der Höhe des Bodens
 */
export function cellOf(ch: string, level = 0, closed: ReadonlySet<string> = new Set()): Cell {
  const h = BASE_H + level;
  if (ch === HIMMEL) return SKY;
  if (closed.has(ch)) return { ...FLOOR, h, solid: true };
  if (WALK.has(ch)) return level ? { ...FLOOR, h } : FLOOR;
  return level ? { ...WULST, h: h + WULST_UP } : WULST;
}

/**
 * Das Wolkenschloss in seinen Platz an der Stelle weit weg bauen (`WorldPack.inside`, aus `buildWithin` in
 * mitwachsen-ferne.ts): Himmel überall, darin die gebauten Zonen, mit dem Weg durch die Tür `T` (dort setzt das
 * Aufzug-Wölkchen ab) und den Treppen zwischen gebauten Zonen (`InsideBuilt.way`); seit Schritt b ohne Bett drinnen
 */
export function buildWolkenschloss(
  _seed: number,
  slot: InsideSlot,
  map: Map<string, Cell>,
  floors: readonly InsideFloor[] = WOLKENSCHLOSS_BUILT,
): InsideBuilt {
  const closed = stairsClosed(WOLKENSCHLOSS_STAIRS, floors);
  return buildInside(slot, floors, map, {
    fill: FUELLE,
    cellOf: (ch, level) => cellOf(ch, level, closed),
    walk: (ch) => WALK.has(ch) && !closed.has(ch),
    gap: ZONE_GAP,
    door: WOLKENSCHLOSS_DOOR.ch,
    stairs: stairsBuilt(WOLKENSCHLOSS_STAIRS, floors),
    bed: floors.some((f) => f.rows.some((r) => r.includes(BED))) ? 'drinnen' : 'draussen',
  });
}
