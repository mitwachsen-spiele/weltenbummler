// Pyramide von innen (#234 P3b, Bau-Notiz in docs/games/pyramide-innen.md): die Gegend `pyramide` in der freien Stelle
// der Wüste (`SAND.inner`, 72 × 55 Felder hinter Pyramide und Sandbergen), gemeldet von deren Paket (`Kessel.inside`).
// Gebaut wird nur mit dem Schalter `PYRAMIDE_LIVE` (aus bis P11) oder dem Entwickler-Schalter `?entwickler=sand&innen=1`.
// Drei Etagen als L (Plan „Die Pyramide von innen“: die Rechtecke des Ausblicks passen nicht nebeneinander): unten links
// die Eingangshalle mit Bettkammer, rechts daneben der Irrgarten, über der Halle die Grabkammer; dazwischen 3 Felder
// Mauerwerk, keine Etage sieht in die andere. Seit P4 alle drei als Text-Pläne von Hand, mit Treppen-Paaren und Höhen;
// die Tests prüfen sie mit den Prüfungen aus mitwachsen-inside.ts (erreichbar, Gänge 2 breit, Sackgassen höchstens 4 und
// mit etwas am Ende, Rückweg höchstens 40, Rampen bis Höhe 2 je eine Stufe, Treppen-Paare). Bis P6/P7 (feine Wände aus
// Sandstein) schlichte Platzhalter aus den Blöcken des Geländes: Boden aus warmem Sand, Wände und Mauerwerk als
// Steinblöcke 2 über dem Boden, Treppen aus hellem Weg, ein Holzbett, der Sarkophag als niedriger Steinblock. Kein Rot,
// kein Gold. Seit P9 stehen Mumien, Krug und der Pharao auf ihren Plätzen (mitwachsen-pyramide-wesen.ts); Schatz und Bild
// sind bis P11 nur ihr Platz.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Pyramide innen: Gegend (#234 P3)“ und „Etagen-Karten (#234 P4)“)

import type { Cell } from '../../mitwachsen-cell';
import { buildInside, type InsideFloor, type InsideStair } from '../../mitwachsen-inside';
import type { InsidePlace } from '../../mitwachsen-inside-zonen';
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
 * kommt mit P5), `S` und `G` Treppen (Paare in `PYRAMIDE_STAIRS`, kurzes Abblenden mit P5), `P` Platz des Pharaos vor
 * seinem Sarkophag `Z` (fest), dazu die Funde am Ende der Sackgassen (`FINDS`)
 */
export const WALK = new Set(['.', 'B', 'T', 'S', 'G', 'P', 'K', 'M', 'X', 'W']);

/**
 * Was am Ende einer Sackgasse wartet (Plan: „jede Sackgasse lohnt sich“): Krug, der als Antwort „tsss“ macht, dösende
 * Mumie in ihrer Nische, Schatz, Bild, das antwortet. Krug und Mumie sind seit P9 Wesen (mitwachsen-pyramide-wesen.ts),
 * Schatz und Bild bis P11 nur ihr Platz, gezeichnet als Boden
 */
export const FINDS = { K: 'Krug', M: 'Mumie', X: 'Schatz', W: 'Bild' } as const;

/** Ziele: Hier endet keine Sackgasse, hierhin will man (Tür, Treppen, Bett, der Pharao) */
export const GOALS = new Set(['T', 'S', 'G', 'B', 'P']);

/** Die Tür nach draußen: in der Halle, Zeichen `T` */
export const PYRAMIDE_DOOR = { floor: 'halle', ch: 'T' } as const;

/** Treppen-Paare (Plan: „Treppen sind Paare in einer Tabelle“), die erste Etage liegt näher an der Tür */
export const PYRAMIDE_STAIRS: readonly InsideStair[] = [
  { ch: 'S', floors: ['halle', 'irrgarten'] },
  { ch: 'G', floors: ['irrgarten', 'grabkammer'] },
];

/**
 * Grenzen der Pläne (Plan „Was die Tests garantieren“): Sackgassen höchstens 4 Felder, von jedem Feld höchstens 40
 * Schritte bis zur Tür oder zur Treppe zurück, Rampen bis Höhe 2
 */
export const PLAN_LIMITS = { deadEnd: 4, wayBack: 40, level: 2 } as const;

/**
 * Die Eingangshalle (P3b; P4 rückt die Wand der Bettkammer um 1 nach links, damit neben dem festen Bett 2 Felder frei
 * bleiben): 24 × 24, Gänge mindestens 2 breit, unten in der Mitte die Tür, oben die Treppe in den Irrgarten, vier
 * Säulen. Gleich rechts neben der Tür die Bettkammer (9 breit): Der Gang hinter der Tür führt geradeaus in die Halle und rechts unten offen in die Kammer, das Bett steht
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
    '#............###########',
    '#............#.........#',
    '#............#.........#',
    '#............#.........#',
    '#............#.........#',
    '#............#..B......#',
    '#......................#',
    '###########............#',
    '###########TT###########',
    '########################',
  ],
};

/**
 * Der Irrgarten (P4): 34 × 30, eine Acht aus drei Flügeln um den Mittelgang (Plan: „Gänge in drei Farben“, die Farben
 * kommen mit P6/P7). Unten in der Mitte kommt die Treppe `S` aus der Halle in den Ankunftsraum, oben in der Mitte liegt
 * der rosige Raum mit der Treppe `G` zur Grabkammer; der Mittelgang verbindet beide geradeaus. Links der blaue Flügel,
 * rechts der grüne, beide ein Raum mit einer Säule als Merkpunkt, oben und unten mit den beiden Räumen verbunden: zwei
 * Schleifen, man muss nie denselben langen Weg zurück. Der grüne Flügel liegt auf Höhe 2, zwei breite Rampen führen
 * hinauf, je Schritt eine Stufe (`levels`). Vier Sackgassen von 4 Feldern mit etwas am Ende: Krug, Mumie, Schatz (oben im
 * grünen Flügel), Bild. Sechs Abzweigungen (Plan: „höchstens etwa 6“)
 */
export const IRRGARTEN: InsideFloor = {
  id: 'irrgarten',
  at: PYRAMIDE_FLOORS.irrgarten.at,
  rows: [
    '##################################',
    '################GG################',
    '############..........############',
    '########..................########',
    '########......##..##......########',
    '########..##..##..##..##..########',
    '##KK####..##..........##..####XX##',
    '##..####..##..........##..####..##',
    '##..####..######..######..####..##',
    '##..####..######..######..####..##',
    '##........######..######........##',
    '##........######..######........##',
    '##........######..######........##',
    '##...##...######..######...##...##',
    '##...##...######..######...##...##',
    '##........######..######........##',
    '##........######..######........##',
    '##........######..######........##',
    '##..############..############..##',
    '##..############..############..##',
    '##..##MM####..........####WW##..##',
    '##..##..####..........####..##..##',
    '##..##..####..........####..##..##',
    '##..##..####..........####..##..##',
    '##..............................##',
    '##..............................##',
    '############..........############',
    '############..........############',
    '################SS################',
    '##################################',
  ],
  levels: [
    '##################################',
    '################00################',
    '############0000000000############',
    '########000000000000000000########',
    '########000000##00##000000########',
    '########00##00##00##00##11########',
    '##00####00##0000000000##22####22##',
    '##00####00##0000000000##22####22##',
    '##00####00######00######22####22##',
    '##00####00######00######22####22##',
    '##00000000######00######22222222##',
    '##00000000######00######22222222##',
    '##00000000######00######22222222##',
    '##000##000######00######222##222##',
    '##000##000######00######222##222##',
    '##00000000######00######22222222##',
    '##00000000######00######22222222##',
    '##00000000######00######22222222##',
    '##00############00############22##',
    '##00############00############22##',
    '##00##00####0000000000####22##22##',
    '##00##00####0000000000####22##22##',
    '##00##00####0000000000####22##22##',
    '##00##00####0000000000####22##22##',
    '##000000000000000000000012222222##',
    '##000000000000000000000012222222##',
    '############0000000000############',
    '############0000000000############',
    '################00################',
    '##################################',
  ],
};

/**
 * Die Grabkammer (P4): 24 × 26. Unten kommt die Treppe `G` aus dem Irrgarten in die Vorkammer; von dort führen drei Wege
 * hinauf in die große Kammer, geradeaus und links und rechts herum (Schleifen). In der Kammer vier Säulen, in der Mitte
 * der Sarkophag `Z`, davor der Platz des müden Pharaos `P` (P9), von der Treppe aus geradeaus zu sehen. Zwei Nischen an
 * der Vorkammer mit einer dösenden Mumie und einem Schatz. Sonnenscheibe, Spiegel und Lichtschacht kommen mit P11
 */
export const GRABKAMMER: InsideFloor = {
  id: 'grabkammer',
  at: PYRAMIDE_FLOORS.grabkammer.at,
  rows: [
    '########################',
    '########################',
    '##....................##',
    '##....................##',
    '##...##..........##...##',
    '##...##...ZZZZ...##...##',
    '##........ZZZZ........##',
    '##........ZZZZ........##',
    '##...##....PP....##...##',
    '##...##..........##...##',
    '##....................##',
    '##....................##',
    '##..#######..#######..##',
    '##..#######..#######..##',
    '##..#######..#######..##',
    '##..###MM##..##XX###..##',
    '##..###..##..##..###..##',
    '##..###..##..##..###..##',
    '##..###..##..##..###..##',
    '##..###..........###..##',
    '##....................##',
    '##....................##',
    '#######..........#######',
    '#######..........#######',
    '###########GG###########',
    '########################',
  ],
};

/** Alle Etagen, die Halle zuerst */
export const PYRAMIDE_PLANS: readonly InsideFloor[] = [HALLE, IRRGARTEN, GRABKAMMER];

/**
 * Die Etagen als Ort für die neutralen Zonen (#255 K1, mitwachsen-inside-zonen.ts): Pläne, Tür und was begehbar ist; so
 * rechnen Wegweiser, Wesen, Glitzi und Geheimgang vom Plan auf die Karte wie jeder Geheimort
 */
export const PYRAMIDE_PLACE: InsidePlace = { floors: PYRAMIDE_PLANS, door: PYRAMIDE_DOOR, walk: (ch) => WALK.has(ch) };

/** Boden der Etagen: warmer Sand, begehbar, Gegend `pyramide` */
const FLOOR: Cell = { h: 1, ground: 'sand', deco: null, region: 'pyramide', solid: false, biome: 'sand' };
/** Mauerwerk und Wände: Steinblöcke, 2 über dem Boden, fest (Rand wie die Sandberge der Wüste) */
export const MASONRY: Cell = { h: 3, ground: 'stone', deco: null, region: 'border', solid: true, biome: 'sand' };

/**
 * Ein Feld der Pyramide aus seinem Zeichen im Plan und seiner Höhe (`level`, Boden 0): Der Boden liegt so viel höher,
 * eine Wand steht 2 über dem höchsten Boden neben ihr
 */
export function cellOf(ch: string, level = 0): Cell {
  switch (ch) {
    case 'B': // das Bett der Bettkammer, drinnen als Himmelbett gezeichnet (P10, `bedParts`)
      return { h: 1 + level, ground: 'sand', deco: 'bed', region: 'pyramide', solid: true };
    case 'S': // Treppen zwischen den Etagen, bis P6 eine Fläche aus hellem Sand
    case 'G':
      return { ...FLOOR, h: 1 + level, ground: 'path' };
    case 'Z': // der Sarkophag des Pharaos: ein niedriger Steinblock, fest (Form mit der Geschichte des Pharaos, P11)
      return { ...MASONRY, h: 2 + level, region: 'pyramide' };
    case '.':
    case 'T': // Innenseite der Tür: Wer darauf tritt, geht hinaus (P5, `InsideWay.inner`)
    case 'P': // Platz des Pharaos (seit P9 sitzt er dort, mitwachsen-pyramide-wesen.ts)
    case 'K': // Funde am Ende der Sackgassen (`FINDS`, P9/P11)
    case 'M':
    case 'X':
    case 'W':
      return level ? { ...FLOOR, h: 1 + level } : FLOOR;
    default:
      return level ? { ...MASONRY, h: 3 + level } : MASONRY;
  }
}

/**
 * Die Pyramide in die freie Stelle der Wüste bauen (`WorldPack.inside`): Mauerwerk überall, darin die drei Etagen; seit
 * P5 mit dem Weg durch die Tür `T` und den Treppen-Paaren (`InsideBuilt.way`)
 */
export const buildPyramide = (_seed: number, slot: InsideSlot, map: Map<string, Cell>): InsideBuilt =>
  buildInside(slot, PYRAMIDE_PLANS, map, {
    fill: MASONRY,
    cellOf,
    walk: (ch) => WALK.has(ch),
    gap: FLOOR_GAP,
    door: PYRAMIDE_DOOR.ch,
    stairs: PYRAMIDE_STAIRS,
  });
