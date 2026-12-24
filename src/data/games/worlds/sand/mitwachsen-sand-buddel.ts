// Buddelstellen der Wüstenwelt (#217 Aufgabe 11b, Wunsch von Jonas, entschieden am 24.12.2026; Plan
// docs/games/wuestenwelt.md) – reine Daten: wie lange Buddeln, Zeigen des Funds und Zuwehen dauern, die Farben des
// weichen, gewellten Sands und des Lochs und die sechs Funde mit ihrem Modell (eigene Voxel-Grafik, fein; Teile wie in
// `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben). Die Lagen der Stellen stehen in `SAND.buddel`
// (mitwachsen-sand.ts); Stelle `n` hat den Fund `n`. Nichts Gruseliges, kein Rot, kein Gold (Gold ist nur für Aktion).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Buddelstellen)

import type { Part } from '../../../../lib/games/front';
import { ERD_COLORS, SANDROSE_FINE } from './mitwachsen-erdmaennchen-model';

/**
 * Wie lange (Takte zu 0,1 s): `dig` buddelt die Figur mit den Händen (so lange bleibt sie stehen, kurz: kein langes
 * Warten), `show` zeigt sich der Fund (er steigt aus dem Loch, schwebt mit einem Glitzern und sinkt neben das Loch; der
 * Skarabäus krabbelt davon, die Quelle sprudelt), `fill` weht der Wind das Loch langsam zu (danach liegt glatter Sand
 * da, bis zum nächsten Spieltag), `hand` ms je Handbewegung beim Buddeln (vier Bilder)
 */
export const BUDDEL = { dig: 14, show: 30, fill: 900, hand: 170 } as const;

/**
 * Größe im Bild (#217 Aufgabe 11d): Halbmesser des runden Flecks aus weichem Sand (Felder, größer als ein Feld, so sieht
 * man die Stelle von weitem) und des fertig gebuddelten Lochs
 */
export const BUDDEL_LOOK = { patch: 0.62, hole: 0.3 } as const;

/**
 * Farben der Buddelstellen: weicher Sand (heller als der Boden) mit einem Saum zum Boden hin, Wellen (Schatten, Kamm),
 * Loch, Hügel und Häufchen aus Aushub
 */
export const BUDDEL_COLORS = {
  soft: ['#efd8a6', '#f6e4b8'] as const,
  saum: '#ead09c',
  welle: ['#b8864a', '#fbecc6'] as const,
  loch: ['#a8743a', '#7e5a34'] as const,
  rand: ['#e2bc86', '#f2d8a8'] as const,
  /** Seiten der Häufchen aus geworfenem Sand rund um das Loch (etwas dunkler, so heben sie sich ab) */
  haufen: '#cf9f62',
  /** Sand, der beim Buddeln fliegt und mit dem Wind ins Loch weht (wie die Körner der Orte: man sieht sie auf dem Sand) */
  korn: ['#a8743a', '#d49a52', '#fff2d0'] as const,
  wasser: [ERD_COLORS.water, ERD_COLORS.waterTop] as const,
  /** weicher Schatten auf dem Sand unter dem Fund, der über dem Loch schwebt (so hebt er sich vom hellen Fleck ab) */
  schatten: '#cfa066',
};

/** Ein Teil an der Mitte (Lage quer `x`, nach vorn `y`), wie `mp` in der Pyramide: Blick nach Norden */
const pt = (x: number, y: number, z: number, w: number, d: number, h: number, side: string, top = side): Part => [
  -(y + d),
  x,
  z,
  d,
  w,
  h,
  side,
  top,
];

/** Eine bunte Scherbe: ein flaches, schräg liegendes Stück Ton mit Glasur in Türkis, darauf Streifen in Vanille und Blau */
const SCHERBE: readonly Part[] = [
  pt(-0.15, -0.1, 0, 0.3, 0.2, 0.035, '#2f8f88', '#4fb8ac'),
  pt(-0.1, 0.06, 0.035, 0.2, 0.1, 0.03, '#2f8f88', '#4fb8ac'),
  pt(-0.15, -0.02, 0.036, 0.26, 0.04, 0.006, '#e8d27a', '#fbe9a6'), // Streifen in Vanille
  pt(-0.12, -0.08, 0.036, 0.2, 0.03, 0.006, '#3d6fc0', '#5a8fe0'), // Streifen in Blau
  pt(-0.06, 0.09, 0.066, 0.1, 0.03, 0.006, '#3d6fc0', '#5a8fe0'),
];

/** Ein Skarabäus: runder, schimmernder Panzer in Blaugrün, dunkler Kopf, sechs kurze Beine, keine Zangen */
const SKARABAEUS: readonly Part[] = [
  pt(-0.09, -0.11, 0.03, 0.18, 0.2, 0.08, '#1f6f64', '#2f9a86'),
  pt(-0.06, -0.13, 0.03, 0.12, 0.24, 0.07, '#1f6f64', '#2f9a86'),
  pt(-0.005, -0.11, 0.1, 0.01, 0.2, 0.012, '#164a44'), // Naht zwischen den Flügeldecken
  pt(-0.06, -0.16, 0.03, 0.12, 0.07, 0.06, '#24403c', '#2f5a54'), // Kopf vorn (Blick nach Norden)
  pt(-0.04, -0.05, 0.11, 0.05, 0.08, 0.01, '#8ee0c8'), // Glanz
  ...[-0.07, 0, 0.07].flatMap((y): Part[] => [
    pt(-0.15, y - 0.01, 0, 0.06, 0.02, 0.03, '#24403c'),
    pt(0.09, y - 0.01, 0, 0.06, 0.02, 0.03, '#24403c'),
  ]),
];

/** Eine kleine Quelle (im Album ein Tropfen; im Loch sprudelt das Wasser selbst): runder Tropfen mit hellem Glanz */
const QUELLE: readonly Part[] = [
  pt(-0.09, -0.09, 0, 0.18, 0.18, 0.13, ERD_COLORS.water, ERD_COLORS.waterTop),
  pt(-0.06, -0.06, 0.13, 0.12, 0.12, 0.06, ERD_COLORS.water, ERD_COLORS.waterTop),
  pt(-0.03, -0.03, 0.19, 0.06, 0.06, 0.05, ERD_COLORS.water, ERD_COLORS.waterTop),
  pt(-0.06, 0.04, 0.1, 0.04, 0.04, 0.04, '#f2fbff'), // Glanz
];

/** Ein Schneckenstein (Ammonit): flacher, runder Stein in Sandgrau, darauf eine Spirale aus dunkleren Rippen */
const AMMONIT: readonly Part[] = [
  pt(-0.15, -0.11, 0, 0.3, 0.22, 0.05, '#a8987e', '#c8b89a'),
  pt(-0.11, -0.15, 0, 0.22, 0.3, 0.05, '#a8987e', '#c8b89a'),
  pt(-0.1, -0.1, 0.05, 0.2, 0.02, 0.012, '#7a6a52'),
  pt(0.08, -0.1, 0.05, 0.02, 0.18, 0.012, '#7a6a52'),
  pt(-0.1, 0.06, 0.05, 0.18, 0.02, 0.012, '#7a6a52'),
  pt(-0.1, -0.06, 0.05, 0.02, 0.12, 0.012, '#7a6a52'),
  pt(-0.06, -0.06, 0.05, 0.1, 0.02, 0.012, '#7a6a52'),
  pt(0.02, -0.04, 0.05, 0.02, 0.07, 0.012, '#7a6a52'),
  pt(-0.03, 0.01, 0.05, 0.05, 0.02, 0.012, '#7a6a52'),
];

/** Eine Glasperle: rund aus zwei gekreuzten Quadern in hellem Blau, mit Loch in der Mitte und hellem Glanz */
const PERLE: readonly Part[] = [
  pt(-0.11, -0.07, 0, 0.22, 0.14, 0.15, '#5a8fd8', '#8fb8f0'),
  pt(-0.07, -0.11, 0, 0.14, 0.22, 0.15, '#5a8fd8', '#8fb8f0'),
  pt(-0.03, -0.03, 0.15, 0.06, 0.06, 0.003, '#2f4f8a'), // Loch
  pt(0.03, 0.04, 0.12, 0.04, 0.03, 0.035, '#eef6ff'), // Glanz
];

/**
 * Die Sandrose als Fund (über dem Loch und im Album): dieselbe Rose mit dunkleren Seiten (die Oberseiten bleiben hell)
 * und ohne den Schimmer der Nacht (`halo`, am Tag ein heller Fleck über ihr), so hebt sie sich vom hellen, weichen Sand
 * und vom hellen Platz im Album ab; auf der Bettdecke bleibt sie, wie sie ist
 */
const DARKER: Readonly<Record<string, string>> = { [ERD_COLORS.roseDeep]: '#9c7244', [ERD_COLORS.rose]: '#b98c58' };
const SANDROSE_SHOW: readonly Part[] = SANDROSE_FINE.map(([f, r, z, l, w, h, side, top, face]): Part => [
  f,
  r,
  z,
  l,
  w,
  h,
  DARKER[side] ?? side,
  top,
  face,
]);

/** Ein Fund: Kennung, Name (Spec, Tests), Modell, Größe im Album und wie er sich zeigt */
export type Fund = {
  id: string;
  name: string;
  parts: readonly Part[];
  /** Größe des Modells (Album: Platz zu drei Vierteln gefüllt; im Spiel steigt er so groß aus dem Loch) */
  scale: number;
  /** so zeigt er sich über dem Loch und im Album, wenn anders als `parts` (die helle Sandrose mit dunkleren Seiten) */
  show?: readonly Part[];
  /** `krabbelt`: läuft nach dem Zeigen davon und gräbt sich ein; `quelle`: Wasser sprudelt im Loch; sonst liegt er da */
  way?: 'krabbelt' | 'quelle';
};

/**
 * Die sechs Funde (Entwurf: „zum Beispiel Sandrose, bunte Scherbe, Skarabäus, der davonkrabbelt, oder eine kleine
 * Quelle“), Nummer = Stelle in `SAND.buddel`. Die Sandrose ist dieselbe wie die der Nacht (mitwachsen-erdmaennchen-model.ts)
 */
export const FUNDE: readonly Fund[] = [
  { id: 'sandrose', name: 'Sandrose', parts: SANDROSE_FINE, show: SANDROSE_SHOW, scale: 1.2 },
  { id: 'scherbe', name: 'bunte Scherbe', parts: SCHERBE, scale: 1.2 },
  { id: 'skarabaeus', name: 'Skarabäus', parts: SKARABAEUS, scale: 1.2, way: 'krabbelt' },
  { id: 'quelle', name: 'kleine Quelle', parts: QUELLE, scale: 1.3, way: 'quelle' },
  { id: 'ammonit', name: 'Schneckenstein', parts: AMMONIT, scale: 1.2 },
  { id: 'perle', name: 'Glasperle', parts: PERLE, scale: 1.2 },
];
