// Der Biberbau von innen – Bau (#255 X6, Schritt b „Tür und Zone 1“; Plan docs/games/biberbau.md): die Zonen aus den
// Text-Plänen (mitwachsen-biberbau-zonen.ts) in den Platz des Biberbaus an der Stelle weit weg (`FAR_SLOTS.biberbau`),
// mit dem neutralen Baukasten (`buildInside` aus mitwachsen-inside.ts) wie die Zonen der Glutküche und des
// Wolkenschlosses. Das Bett steht drinnen (`bed: 'drinnen'`): das Blätterbett in der warmen Nische gleich rechts hinter
// dem runden Eingang; Mond-Knopf, Schlaf und Neustart führen dorthin (wie die Bettkammer der Pyramide). Gebaut wird nur,
// was schon fertig ist (`BIBERBAU_BUILT`): seit Schritt b der Dammtunnel, seit Schritt c (#255 X6c) dazu Vorrat und
// Werkstatt und der Teichfenster-Gang, seit Schritt d (#255 X6d) der Wohnkessel; alle Rampen `U`, `V` und `W` sind offen.
// Eine Rampe zu einer Zone, die noch nicht gebaut ist, wäre zu (`stairsClosed`): ein Gitter aus Ästen, gegen das man
// sanft stößt (so war es bis Schritt c mit `U` und bis Schritt d mit `W`). Die Nagebank `n` der Werkstatt und seit
// Schritt d das große Blätternest `N` im Wohnkessel stehen fest in der Gegend auf der Höhe des Bodens (wie Tafel und
// Bänke der Glutküche); die Ansicht zeichnet Klotz und Nest darüber. Die Löcher `L` und die Hintertür `H` sind Wand.
// Felder: Boden aus weicher Erde mit Laub (Gelände `moss`; kein Weg, sonst stünde an den Wänden nichts), Höhen aus dem Plan; Wände 2 über dem Boden neben ihnen, aus
// Holz und Erde. Die Stücke in der Wand (das Ende der Röhre `h`, durch das später der Geheimweg zurückkommt) sind Wand;
// die Ansicht drinnen malt sie auf die Seite zum Gang. Was man sieht, zeichnet die Ansicht drinnen
// (mitwachsen-biberbau-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Biberbau: Tür und Zone 1 (#255 X6b)“, „Biberbau: Zonen 2
// und 3 (#255 X6c)“ und „Biberbau: Zone 4 und die Geschichte (#255 X6d)“)

import type { Cell } from '../../mitwachsen-cell';
import { BED, buildInside, type InsideFloor } from '../../mitwachsen-inside';
import { stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { InsideBuilt, InsideSlot } from '../../mitwachsen-pack-types';
import { BIBERBAU_DOOR, BIBERBAU_STAIRS, NAGEBANK, NEST, WALK, ZONE_GAP } from './mitwachsen-biberbau';
import { DAMMTUNNEL, TEICHGANG, VORRAT, WOHNKESSEL } from './mitwachsen-biberbau-zonen';

/**
 * Die Zonen, die schon gebaut werden, in der Reihe des Hauptwegs: seit Schritt b der Dammtunnel, seit Schritt c Vorrat
 * und Werkstatt und der Teichfenster-Gang, seit Schritt d der Wohnkessel (alle vier)
 */
export const BIBERBAU_BUILT: readonly InsideFloor[] = [DAMMTUNNEL, VORRAT, TEICHGANG, WOHNKESSEL];

/**
 * Boden der Zonen: weiche Erde mit Laub, begehbar, Gegend `biberbau`. Als Boden `ochre` (warmes Erdbraun auf der Karte; das
 * Bild drinnen malt das Paket): `moss` wäre auf der Karte lila wie das Leuchtmoos der Höhle, `path` hielte die kleinen Dinge
 * an den Wänden fern (`wallSpots`)
 */
const FLOOR: Cell = { h: 1, ground: 'ochre', deco: null, region: 'biberbau', solid: false, biome: 'wald' };
/** Wände und die Erde dazwischen: Holz und Erde, 2 über dem Boden, fest (Rand) */
export const ERDE: Cell = { h: 3, ground: 'path', deco: null, region: 'border', solid: true, biome: 'wald' };

/**
 * Ein Feld des Biberbaus aus seinem Zeichen im Plan und seiner Höhe (`level`, Boden 0): Der Boden liegt so viel höher,
 * eine Wand steht 2 über dem höchsten Boden neben ihr. Das Blätterbett `B` ist fest (gezeichnet als Bett der Nische);
 * jede Rampe, die noch zu ist (`closed`), seit Schritt c die Nagebank `n` und seit Schritt d das Blätternest `N` (der
 * Baukasten gibt ihnen die Höhe ihrer begehbaren Nachbarn) liegen fest in der Gegend auf der Höhe des Bodens
 */
export function cellOf(ch: string, level = 0, closed: ReadonlySet<string> = new Set()): Cell {
  const h = 1 + level;
  if (ch === BED) return { ...FLOOR, h, deco: 'bed', solid: true };
  if (closed.has(ch) || ch === NAGEBANK || ch === NEST) return { ...FLOOR, h, solid: true };
  if (WALK.has(ch)) return level ? { ...FLOOR, h } : FLOOR;
  return level ? { ...ERDE, h: 3 + level } : ERDE;
}

/**
 * Den Biberbau in seinen Platz an der Stelle weit weg bauen (`WorldPack.inside`, aus `buildWithin` in
 * mitwachsen-ferne.ts): Erde überall, darin die gebauten Zonen mit dem Blätterbett, mit dem Weg durch die Tür `T` (den
 * runden Eingang) und den Rampen zwischen gebauten Zonen (`InsideBuilt.way`)
 */
export function buildBiberbau(
  _seed: number,
  slot: InsideSlot,
  map: Map<string, Cell>,
  floors: readonly InsideFloor[] = BIBERBAU_BUILT,
): InsideBuilt {
  const closed = stairsClosed(BIBERBAU_STAIRS, floors);
  // das Blätternest ist 4 × 4 Felder groß: Seine inneren Felder haben keinen begehbaren Nachbarn, der Baukasten gäbe
  // ihnen Höhe 0; es liegt aber ganz auf der Höhe seiner Zone (des Kessels, höchster Boden dort)
  const top = new Map(
    floors.map((f) => [
      f.id,
      Math.max(0, ...(f.levels ?? []).flatMap((r) => [...r].map(Number)).filter((n) => n >= 0)),
    ]),
  );
  return buildInside(slot, floors, map, {
    fill: ERDE,
    cellOf: (ch, level, floor) => cellOf(ch, ch === NEST ? (top.get(floor) ?? level) : level, closed),
    walk: (ch) => WALK.has(ch) && !closed.has(ch),
    gap: ZONE_GAP,
    door: BIBERBAU_DOOR.ch,
    stairs: stairsBuilt(BIBERBAU_STAIRS, floors),
    bed: 'drinnen',
  });
}
