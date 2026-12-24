// Pyramide von innen (#234 P3b, Bau-Notiz in docs/games/pyramide-innen.md): die Gegend `pyramide` in der freien Stelle
// der Wüste (`SAND.inner`, 72 × 55 Felder hinter Pyramide und Sandbergen), gemeldet von deren Paket (`Kessel.inside`).
// Gebaut wird nur mit dem Schalter `PYRAMIDE_LIVE` (aus bis P11) oder dem Entwickler-Schalter `?entwickler=sand&innen=1`.
// Drei Etagen als L (Plan „Die Pyramide von innen“: die Rechtecke des Ausblicks passen nicht nebeneinander): unten links
// die Eingangshalle mit Bettkammer, rechts daneben der Irrgarten, über der Halle die Grabkammer; dazwischen 3 Felder
// Mauerwerk, keine Etage sieht in die andere. P3b baut nur die Halle als ersten Plan mit Bettkammer, Tür und Treppe;
// Irrgarten und Grabkammer halten hier nur ihren Platz, ihre Karten kommen mit P4. Bis P6/P7 (feine Wände aus Sandstein)
// schlichte Platzhalter aus den Blöcken des Geländes: Boden aus warmem Sand, Wände und Mauerwerk als Steinblöcke 2 über
// dem Boden, die Treppe aus hellem Weg, ein Holzbett. Kein Rot, kein Gold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramide innen: Gegend (#234 P3)“)

import type { Cell } from '../../mitwachsen-cell';
import { buildInside, type InsideFloor } from '../../mitwachsen-inside';
import type { InsideBuilt, InsideSlot } from '../../mitwachsen-pack-types';

/** Abstand der Etagen voneinander in der freien Stelle (Mauerwerk dazwischen) */
export const FLOOR_GAP = 3;

/**
 * Lage und Größe der drei Etagen [quer, nach Norden] in der freien Stelle (Plan: Halle etwa 24 × 24, Irrgarten etwa
 * 34 × 30, Grabkammer etwa 24 × 26), als L gelegt, quer in der Mitte (5 und 6 Felder Mauerwerk zum Rand), nach Norden
 * je 1 Feld zum Rand: So liegt neben jeder Etage Mauerwerk statt der Landschaft hinter der freien Stelle
 */
export const PYRAMIDE_FLOORS = {
  halle: { at: [5, 1], w: 24, h: 24 },
  irrgarten: { at: [32, 1], w: 34, h: 30 },
  grabkammer: { at: [5, 28], w: 24, h: 26 },
} as const;

/**
 * Zeichen der Pläne: `#` Wand, `.` Boden, `B` Bett der Bettkammer, `T` Innenseite der Tür nach draußen (das Tür-Ereignis
 * kommt mit P5), `S` Treppe in die nächste Etage (kurzes Abblenden, Paare mit P4)
 */
export const WALK = new Set(['.', 'B', 'T', 'S']);

/**
 * Die Eingangshalle (P3b, erster Plan; P4 zeichnet sie neu mit den Tests der Etagen): 24 × 24, Gänge mindestens 2 breit,
 * unten in der Mitte die Tür, oben die Treppe in den Irrgarten, vier Säulen. Gleich rechts neben der Tür die Bettkammer
 * (8 breit): Der Gang hinter der Tür führt geradeaus in die Halle und rechts unten offen in die Kammer, das Bett steht
 * vorn an ihrem Eingang (Plan: „gleich neben der Tür“, aufwachen und ein paar Schritte hinaus). Ringsum ist Boden, so
 * wacht die Figur in jeder Lage der Wüste (gedreht wie ihr Gang) auf freiem Feld auf
 */
export const HALLE: InsideFloor = {
  id: 'halle',
  at: PYRAMIDE_FLOORS.halle.at,
  rows: [
    '########################',
    '###########SS###########',
    '###########..###########',
    '#......................#',
    '#......................#',
    '#......................#',
    '#....##..........##....#',
    '#....##..........##....#',
    '#......................#',
    '#......................#',
    '#....##..........##....#',
    '#....##..........##....#',
    '#......................#',
    '#......................#',
    '#.............##########',
    '#.............#........#',
    '#.............#........#',
    '#.............#........#',
    '#.............#........#',
    '#.............#.B......#',
    '#......................#',
    '###########............#',
    '###########TT###########',
    '########################',
  ],
};

/** Boden der Etagen: warmer Sand, begehbar, Gegend `pyramide` */
const FLOOR: Cell = { h: 1, ground: 'sand', deco: null, region: 'pyramide', solid: false, biome: 'sand' };
/** Mauerwerk und Wände: Steinblöcke, 2 über dem Boden, fest (Rand wie die Sandberge der Wüste) */
export const MASONRY: Cell = { h: 3, ground: 'stone', deco: null, region: 'border', solid: true, biome: 'sand' };

/** Ein Feld der Pyramide aus seinem Zeichen im Plan */
export function cellOf(ch: string): Cell {
  switch (ch) {
    case 'B': // das Bett der Bettkammer (Himmelbett mit P10); ohne Welt im Bild ein Holzbett
      return { h: 1, ground: 'sand', deco: 'bed', region: 'pyramide', solid: true };
    case 'S': // Treppe in die nächste Etage, bis P4 eine Fläche aus hellem Sand
      return { ...FLOOR, ground: 'path' };
    case '.':
    case 'T': // Innenseite der Tür nach draußen (P5)
      return FLOOR;
    default:
      return MASONRY;
  }
}

/** Die Pyramide in die freie Stelle der Wüste bauen (`WorldPack.inside`): Mauerwerk überall, darin die Halle */
export const buildPyramide = (_seed: number, slot: InsideSlot, map: Map<string, Cell>): InsideBuilt =>
  buildInside(slot, [HALLE], map, { fill: MASONRY, cellOf, walk: (ch) => WALK.has(ch), gap: FLOOR_GAP });
