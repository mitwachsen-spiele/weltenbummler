// Das Lichternetz von innen – Bau (#255 X7, Schritt b „Tür und Zone 1“; Plan docs/games/lichternetz.md): die Zonen aus
// den Text-Plänen (mitwachsen-lichternetz-zonen.ts) in den Platz des Lichternetzes an der Stelle weit weg
// (`FAR_SLOTS.lichternetz`), mit dem neutralen Baukasten (`buildInside` aus mitwachsen-inside.ts) wie die Zonen des
// Biberbaus. Das Bett steht drinnen (`bed: 'drinnen'`): das Moosnest in der Nische gleich rechts hinter der Hutklappe;
// Mond-Knopf, Schlaf und Neustart führen dorthin (wie die Bettkammer der Pyramide). Gebaut wird nur, was schon fertig
// ist (`LICHTERNETZ_BUILT`): seit Schritt b die Fadengänge, seit Schritt c (#255 X7c) dazu der Knollenkeller und der
// Lamellensaal, seit Schritt d (#255 X7d) das Herz des Netzes. Alle Löcher `U`, `V` und `W` sind offen (kurzes
// Abblenden); ein Loch zu einer Zone, die noch nicht gebaut ist, wäre zu (`stairsClosed`): ein Netz aus Fäden liegt
// darüber, gegen das man sanft stößt (so war es bis Schritt c mit `U` und bis Schritt d mit `W`). Der große Fadenknoten
// `G` und die Schleierdame `Q` im Herz stehen fest in der Gegend auf der Höhe des Schlussraums (wie das Blätternest des
// Biberbaus); das Bild zeichnet Knoten und Schleierdame darüber. Der Fadenvorhang `F` ist Wand.
// Felder: Boden aus Erde (Gelände `ochre`, auf der Karte erdbraun; das Bild drinnen malt das Paket), Höhen aus dem Plan;
// Wände 2 über dem Boden neben ihnen, aus warmer Erde mit Wurzeln. Das Ende der Fadenröhre `f` (durch das später der
// Geheimweg zurückkommt) ist Wand; die Ansicht drinnen malt es auf die Seite zum Gang. Ein schlafender Knoten `k` ist
// Boden: Jonas läuft hinein (geweckt wird er mit Schritt d). Seit Schritt c: Eine Mulde `o`, in der ein Knollo döst,
// ist eine kleine Nische in der Wand, fest in der Gegend auf der Höhe des Bodens davor (so sieht man den Knollo darin,
// und Jonas läuft in ihn hinein statt gegen Erde); eine Lamelle `l` ist Wand, 1 breit, frei im Saal. Was man sieht,
// zeichnet die Ansicht drinnen (mitwachsen-lichternetz-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Lichternetz: Tür und Zone 1 (#255 X7b)“, „Lichternetz:
// Zonen 2 und 3 (#255 X7c)“ und „Lichternetz: Zone 4 und die Geschichte (#255 X7d)“)

import type { Cell } from '../../mitwachsen-cell';
import { BED, buildInside, type InsideFloor } from '../../mitwachsen-inside';
import { stairsBuilt, stairsClosed } from '../../mitwachsen-inside-zonen';
import type { InsideBuilt, InsideSlot } from '../../mitwachsen-pack-types';
import {
  HERZKNOTEN,
  LICHTERNETZ_DOOR,
  LICHTERNETZ_STAIRS,
  MULDE,
  SCHLEIERDAME,
  WALK,
  ZONE_GAP,
} from './mitwachsen-lichternetz';
import { FADENGAENGE, HERZ, KNOLLENKELLER, LAMELLENSAAL } from './mitwachsen-lichternetz-zonen';

/**
 * Die Zonen, die schon gebaut werden, in der Reihe des Hauptwegs: seit Schritt b die Fadengänge, seit Schritt c der
 * Knollenkeller und der Lamellensaal, seit Schritt d das Herz des Netzes (alle vier)
 */
export const LICHTERNETZ_BUILT: readonly InsideFloor[] = [FADENGAENGE, KNOLLENKELLER, LAMELLENSAAL, HERZ];

/** Was im Herz fest auf dem Boden steht (seit Schritt d): der große Fadenknoten und die Schleierdame */
const STANDS = new Set([HERZKNOTEN, SCHLEIERDAME]);

/**
 * Boden der Zonen: Erde, begehbar, Gegend `lichternetz`. Als Boden `ochre` (warmes Erdbraun auf der Karte, wie im
 * Biberbau): `moss` wäre auf der Karte lila wie das Moos oben, `path` hielte die kleinen Dinge an den Wänden fern
 */
const FLOOR: Cell = { h: 1, ground: 'ochre', deco: null, region: 'lichternetz', solid: false, biome: 'pilze' };
/** Wände und die Erde dazwischen: warme Erde mit Wurzeln, 2 über dem Boden, fest (Rand) */
export const ERDE: Cell = { h: 3, ground: 'path', deco: null, region: 'border', solid: true, biome: 'pilze' };

/**
 * Ein Feld des Lichternetzes aus seinem Zeichen im Plan und seiner Höhe (`level`, Boden 0): Der Boden liegt so viel
 * höher, eine Wand steht 2 über dem höchsten Boden neben ihr. Das Moosnest `B` ist fest (gezeichnet als Nest der
 * Nische); jedes Loch, das noch zu ist (`closed`), jede Mulde eines Knollos und seit Schritt d der große Fadenknoten
 * und die Schleierdame liegen fest in der Gegend auf der Höhe des Bodens
 */
export function cellOf(ch: string, level = 0, closed: ReadonlySet<string> = new Set()): Cell {
  const h = 1 + level;
  if (ch === BED) return { ...FLOOR, h, deco: 'bed', solid: true };
  if (closed.has(ch) || ch === MULDE || STANDS.has(ch)) return { ...FLOOR, h, solid: true };
  if (WALK.has(ch)) return level ? { ...FLOOR, h } : FLOOR;
  return level ? { ...ERDE, h: 3 + level } : ERDE;
}

/**
 * Das Lichternetz in seinen Platz an der Stelle weit weg bauen (`WorldPack.inside`, aus `buildWithin` in
 * mitwachsen-ferne.ts): Erde überall, darin die gebauten Zonen mit dem Moosnest, mit dem Weg durch die Tür `T` (die
 * Hutklappe) und den Löchern zwischen gebauten Zonen (`InsideBuilt.way`)
 */
export function buildLichternetz(
  _seed: number,
  slot: InsideSlot,
  map: Map<string, Cell>,
  floors: readonly InsideFloor[] = LICHTERNETZ_BUILT,
): InsideBuilt {
  const closed = stairsClosed(LICHTERNETZ_STAIRS, floors);
  // Fadenknoten (4 × 4) und Schleierdame (2 × 2): Ihre inneren Felder haben keinen begehbaren Nachbarn, der Baukasten
  // gäbe ihnen Höhe 0; sie stehen aber ganz auf der Höhe ihrer Zone (des Schlussraums, höchster Boden dort)
  const top = new Map(
    floors.map((f) => [
      f.id,
      Math.max(0, ...(f.levels ?? []).flatMap((r) => [...r].map(Number)).filter((n) => n >= 0)),
    ]),
  );
  return buildInside(slot, floors, map, {
    fill: ERDE,
    cellOf: (ch, level, floor) => cellOf(ch, STANDS.has(ch) ? (top.get(floor) ?? level) : level, closed),
    walk: (ch) => WALK.has(ch) && !closed.has(ch),
    gap: ZONE_GAP,
    door: LICHTERNETZ_DOOR.ch,
    stairs: stairsBuilt(LICHTERNETZ_STAIRS, floors),
    bed: 'drinnen',
  });
}
