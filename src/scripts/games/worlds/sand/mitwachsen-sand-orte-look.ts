// Aussehen der Orte der Wüstenwelt, die antworten (#217 Aufgabe 5, Regeln in mitwachsen-sand-orte.ts), gleich für 2D
// und 3D (Quader `Box`, Entwurf „Feine Grafik“) – rein, ohne DOM und Three.js. Nur was still steht; was sich bewegt
// (Sandkörner, Köpfe der Erdmännchen, Türme, Blüten, Knospen, Glitzer) sind Körper in mitwachsen-sand-orte-bild.ts:
// - Klangkrug: bauchiger Krug aus glasiertem Ton in einem Farbton des Chamäleons, heller Rand, dunkle Öffnung; je tiefer
//   der Ton, desto größer der Krug.
// - Sandburg: eine Mauer aus feuchtem Sand mit Zinnen und dunklem Tor, daneben das Förmchen aus Palmholz. Ihre Türme
//   wachsen als Körper.
// - Kaktus des Kakteengartens: drei runde Kugeln übereinander und eine kleine daneben, etwas blauer als die der Oase,
//   ohne Stacheln; Knospe und Blüte sind Körper.
// - Erdmännchenbau: ein flacher Hügel aus dunklerem Sand mit drei Löchern; die Köpfe sind Körper.
// - Halt der Dattelbahn (Platzhalter bis Aufgabe 8): eine Bohle aus Palmholz am Boden, hinten ein Pfosten mit einem
//   Schild in Vanille, darauf eine Dattel.
// Kein Rot, kein Gold (Gold nur für Aktion), Schmuck in Vanille. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Orte)

import type { Fine } from '../../../../lib/games/front';
import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { CHAMAELEON_HUES } from '../../../../data/games/worlds/sand/mitwachsen-sand-models';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box, DrawDeco, Spot } from '../../mitwachsen-view';

const LACK: Fine = { skin: 'lack' },
  HOLZ: Fine = { skin: 'holz' },
  BLATT: Fine = { skin: 'blatt' },
  STEIN: Fine = {};
/** Dicke der Plättchen vorn auf einer Fläche (Öffnung, Tor, Dattel) */
const PLATE = 0.005;

/** Ein Quader mit Muster */
const q = (
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  [side, top]: readonly [string, string],
  fine?: Fine,
): Box => [x, y, z, w, d, h, side, top, undefined, fine];
const flat = (c: string) => [c, c] as const;

/** Farben eines Klangkrugs mit dem Ton `note` (0 … 4): Seite, Oberseite, dunkel, hell, aus den Farbtönen des Chamäleons */
export function jugColors(note: number): readonly [string, string, string, string] {
  const hue = CHAMAELEON_HUES[C.krug[Math.max(0, Math.min(C.krug.length - 1, note))]!]!;
  return hue;
}
/** Größe eines Klangkrugs: der tiefste (0) am größten */
export const jugScale = (note: number) => 1.25 - 0.07 * note;
/** Höhe der Öffnung eines Klangkrugs über dem Boden (dort hüpft der Sand heraus) */
export const jugTop = (note: number) => 0.65 * jugScale(note);

/**
 * Klangkrug: schmaler Fuß, runder Bauch (unten und oben enger, in der Mitte ein helles Band), Schulter, enger Hals,
 * heller Rand mit dunkler Öffnung, seitlich ein Henkel; mittig im Feld, je tiefer der Ton, desto größer
 */
export function jugBoxes(c: Cell, x: number, y: number): Box[] {
  const n = c.note ?? 0;
  const s = jugScale(n);
  const [body, top, deep, light] = jugColors(n);
  const at = (w: number, d: number, z: number, h: number, col: readonly [string, string], fine?: Fine, dx = 0): Box =>
    q(x + 0.5 - (w * s) / 2 + dx * s, y + 0.5 - (d * s) / 2, c.h + z * s, w * s, d * s, h * s, col, fine);
  return [
    at(0.24, 0.24, 0, 0.05, [deep, body], LACK), // Fuß
    at(0.4, 0.4, 0.05, 0.08, [body, top], LACK), // Bauch unten
    at(0.52, 0.52, 0.13, 0.22, [body, top], LACK), // Bauch
    at(0.58, 0.4, 0.16, 0.16, [body, top], LACK), // seine runden Flanken
    at(0.4, 0.58, 0.16, 0.16, [body, top], LACK),
    at(0.54, 0.54, 0.22, 0.04, [light, light], LACK), // helles Band
    at(0.4, 0.4, 0.35, 0.07, [body, top], LACK), // Bauch oben
    at(0.26, 0.26, 0.42, 0.05, [body, top], LACK), // Schulter
    at(0.16, 0.16, 0.47, 0.12, [deep, body], LACK), // Hals
    at(0.28, 0.28, 0.59, 0.05, flat(C.krugRand), STEIN), // Rand
    at(0.16, 0.16, 0.64, PLATE * 2, flat(C.loch), STEIN), // Öffnung
    at(0.06, 0.08, 0.5, 0.04, [deep, body], LACK, 0.14), // Henkel oben
    at(0.05, 0.08, 0.3, 0.24, [deep, body], LACK, 0.31), // Henkel außen
  ];
}

/** Sandburg: Mauer mit Zinnen und dunklem Tor, daneben das Förmchen aus Palmholz (die Türme wachsen als Körper) */
export function castleBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const sand = C.burg;
  const top = h + CASTLE_TOP;
  return [
    q(x + 0.1, y + 0.16, h, 0.68, 0.56, CASTLE_TOP, sand, STEIN), // Mauer
    ...[0.1, 0.3, 0.5, 0.66].map((zx) => q(x + zx, y + 0.6, top, 0.12, 0.12, 0.08, sand, STEIN)), // Zinnen vorn
    q(x + 0.36, y + 0.72, h, 0.16, PLATE, 0.18, flat(C.loch), STEIN), // Tor vorn
    q(x + 0.36, y + 0.72, h + 0.18, 0.16, PLATE, 0.03, flat(C.burg[0]), STEIN), // Bogen darüber
    q(x + 0.8, y + 0.7, h, 0.16, 0.16, 0.14, C.palmholz, HOLZ), // Förmchen
    q(x + 0.82, y + 0.72, h + 0.14, 0.12, 0.12, PLATE, flat(C.burg[0]), STEIN), // Sand darin
  ];
}
/** Wo die Türme der Sandburg stehen (in ihrem Feld, die Mitte jedes Turms): hinten links, hinten rechts, hinten Mitte */
export const TOWER_SPOTS: readonly (readonly [number, number])[] = [
  [0.24, 0.3],
  [0.64, 0.3],
  [0.44, 0.4],
];
/** Höhe der Mauer der Sandburg (dort stehen die Türme) */
export const CASTLE_TOP = 0.28;

/** Kaktus des Kakteengartens: drei runde Kugeln übereinander, eine kleine daneben (Knospe und Blüte sind Körper) */
export function gardenBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const g = (bx: number, by: number, z: number, w: number, d: number, hh: number) =>
    q(x + bx, y + by, h + z, w, d, hh, C.garten, BLATT);
  return [
    g(0.26, 0.28, 0, 0.48, 0.44, 0.3), // untere Kugel
    g(0.22, 0.32, 0.06, 0.56, 0.36, 0.2), // ihre runden Flanken
    g(0.3, 0.32, 0.3, 0.4, 0.36, 0.24), // mittlere Kugel
    g(0.36, 0.36, 0.54, 0.28, 0.28, 0.2), // obere Kugel
    g(0.68, 0.4, 0.14, 0.2, 0.2, 0.2), // kleine Kugel daneben
  ];
}
/** Höhe der Spitze eines Kaktus im Kakteengarten (dort sitzen Knospe und Blüte) */
export const GARDEN_TOP = 0.74;

/** Wo die drei Löcher im Erdmännchenbau liegen (in seinem Feld): links, hinten in der Mitte, rechts */
export const HOLES: readonly (readonly [number, number])[] = [
  [0.24, 0.5],
  [0.5, 0.32],
  [0.76, 0.52],
];
/** Höhe des Erdmännchenbaus (dort sind die Löcher) */
export const BURROW_TOP = 0.3;

/** Erdmännchenbau: ein flacher Hügel aus dunklerem Sand in zwei Lagen, oben drei dunkle Löcher */
export function burrowBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  return [
    q(x + 0.04, y + 0.1, h, 0.92, 0.82, 0.16, C.bau, STEIN),
    q(x + 0.14, y + 0.2, h + 0.16, 0.72, 0.6, BURROW_TOP - 0.16, C.bau, STEIN),
    ...HOLES.map(([hx, hy]) => q(x + hx - 0.08, y + hy - 0.07, h + BURROW_TOP, 0.16, 0.14, PLATE * 2, flat(C.loch))),
  ];
}

/** Halt der Dattelbahn (Platzhalter): Bohle am Boden, hinten links ein Pfosten mit Schild in Vanille und einer Dattel */
export function haltBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  return [
    q(x + 0.08, y + 0.3, h, 0.84, 0.46, 0.05, C.palmholz, HOLZ), // Bohle
    q(x + 0.12, y + 0.16, h, 0.07, 0.07, 0.86, C.palmholz, HOLZ), // Pfosten
    q(x + 0.06, y + 0.22, h + 0.6, 0.38, 0.04, 0.24, flat(C.vanille), HOLZ), // Schild
    q(x + 0.2, y + 0.26, h + 0.68, 0.1, PLATE, 0.08, flat(C.dattel)), // Dattel darauf
  ];
}

/** Dinge der Orte je Deko-Art, sonst null */
export const orteDeco: DrawDeco = (_world, c, x, y) => {
  switch (c.deco) {
    case 'klangkrug':
      return jugBoxes(c, x, y);
    case 'sandburg':
      return castleBoxes(c, x, y);
    case 'gartenkaktus':
      return gardenBoxes(c, x, y);
    case 'erdbau':
      return burrowBoxes(c, x, y);
    case 'dattelhalt':
      return haltBoxes(c, x, y);
    default:
      return null;
  }
};

/** Deko-Arten der Orte (alle zeichnet `orteDeco`) */
export const ORTE_DECOS: readonly Deco[] = ['klangkrug', 'sandburg', 'gartenkaktus', 'erdbau', 'dattelhalt'];

/** Weicher Fleck unter Krug, Burg, Kaktus und Bau in 2D (die Bohle liegt flach) */
export const orteFoot = (c: Cell, x: number, y: number): Spot | null =>
  c.deco && c.deco !== 'dattelhalt' && ORTE_DECOS.includes(c.deco) ? [x + 0.5, y + 0.5, c.h, 0.36, 0.28] : null;
