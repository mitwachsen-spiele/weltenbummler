// Das Riff von innen – Bau (#255 X2, Schritt b „Tür und Zone 1“; Plan docs/games/riff.md): die Zonen aus den
// Text-Plänen (mitwachsen-riff-zonen.ts) in den Platz des Riffs an der Stelle weit weg (`FAR_SLOTS.riff`), mit dem
// neutralen Baukasten (`buildInside` aus mitwachsen-inside.ts) wie die Zonen des Lichternetzes. Kein Bett drinnen
// (`bed: 'draussen'`, Entscheidung vom 24.12.2026): Mond-Knopf, Schlaf und Neustart führen ins Pfahlhaus der Wasserwelt
// (wie im Garten oben). Gebaut wird nur, was schon fertig ist (`RIFF_BUILT`): seit Schritt b das Flachriff. Die
// Korallenrampe `U` hinab in den Seetangwald ist zu, bis Schritt c die Zone baut (`stairsClosed`): ein Vorhang aus Tang
// hängt davor, gegen den man sanft stößt.
// Felder: Boden aus hellem Sand (auf der Karte sandfarben; das Bild drinnen malt das Paket), Höhen aus dem Plan; Wände
// 2 über dem Boden neben ihnen, aus Fels und Korallen. Das Ende des Blasenlifts `L` (durch das mit Schritt d der Geheimweg
// zurückkommt) ist Wand; die Ansicht drinnen malt es auf die Seite zum Platz. Bögen `a` und die Perle `p` sind Boden:
// Jonas schwebt unter den Bögen durch und zur Perle hin (die Geschichte kommt mit Schritt d). Was man sieht, zeichnet die
// Ansicht drinnen (mitwachsen-riff-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Riff: Tür und Zone 1 (#255 X2b)“)

import type { Cell } from '../../mitwachsen-cell';
import { buildInside, type InsideFloor } from '../../mitwachsen-inside';
import { stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { InsideBuilt, InsideSlot } from '../../mitwachsen-pack-types';
import { RIFF_BED, RIFF_DOOR, RIFF_STAIRS, WALK, ZONE_GAP } from './mitwachsen-riff';
import { FLACHRIFF } from './mitwachsen-riff-zonen';

/** Die Zonen, die schon gebaut werden, in der Reihe des Hauptwegs: seit Schritt b das Flachriff */
export const RIFF_BUILT: readonly InsideFloor[] = [FLACHRIFF];

/** Boden der Zonen: heller Sand, begehbar, Gegend `riff` */
const FLOOR: Cell = { h: 1, ground: 'sand', deco: null, region: 'riff', solid: false, biome: 'wasser' };
/** Wände und der Fels dazwischen: Fels und Korallen, 2 über dem Boden, fest (Rand) */
export const FELS: Cell = { h: 3, ground: 'stone', deco: null, region: 'border', solid: true, biome: 'wasser' };

/**
 * Ein Feld des Riffs aus seinem Zeichen im Plan und seiner Höhe (`level`, Boden 0): Der Boden liegt so viel höher, eine
 * Wand steht 2 über dem höchsten Boden neben ihr. Jede Rampe, die noch zu ist (`closed`), liegt fest in der Gegend auf
 * der Höhe des Bodens
 */
export function cellOf(ch: string, level = 0, closed: ReadonlySet<string> = new Set()): Cell {
  const h = 1 + level;
  if (closed.has(ch)) return { ...FLOOR, h, solid: true };
  if (WALK.has(ch)) return level ? { ...FLOOR, h } : FLOOR;
  return level ? { ...FELS, h: 3 + level } : FELS;
}

/**
 * Das Riff in seinen Platz an der Stelle weit weg bauen (`WorldPack.inside`, aus `buildWithin` in mitwachsen-ferne.ts):
 * Fels überall, darin die gebauten Zonen ohne Bett, mit dem Weg durch die Tür `T` (den Tauchsteg) und den Rampen
 * zwischen gebauten Zonen (`InsideBuilt.way`)
 */
export function buildRiff(
  _seed: number,
  slot: InsideSlot,
  map: Map<string, Cell>,
  floors: readonly InsideFloor[] = RIFF_BUILT,
): InsideBuilt {
  const closed = stairsClosed(RIFF_STAIRS, floors);
  return buildInside(slot, floors, map, {
    fill: FELS,
    cellOf: (ch, level) => cellOf(ch, level, closed),
    walk: (ch) => WALK.has(ch) && !closed.has(ch),
    gap: ZONE_GAP,
    door: RIFF_DOOR.ch,
    stairs: stairsBuilt(RIFF_STAIRS, floors),
    bed: RIFF_BED,
  });
}
