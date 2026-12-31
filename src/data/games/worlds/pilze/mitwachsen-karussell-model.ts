// Modell des Pilzkarussells im Tanzkreis des Pilzwalds (#298 PZ9, Konzept „Die Rundfahrt: das Pilzkarussell“: „Ein
// großer, flacher Pilz, dessen Hut sich langsam dreht. Darauf sitzen kleine Pilzsitze“), nur im Paket des Pilzwalds
// (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein). Der Hut
// ist rund, flach und niedrig, aus zwei gestuften Scheiben (Rand dunkler, oben das Orange der Hüte am Tanzkreis) auf
// einem kurzen, dicken Stiel; aus seiner Mitte steigt ein schlanker Mast mit einer kleinen Kuppe am Fuß und oben einem
// kleinen Pilzhut als Spitze, auf der Glitzi sitzt (`SPITZE_SPARE`). Auf dem Hut vier kleine Pilzsitze (Hüte in Blau und
// Rot auf hellen Stielchen) und cremeweiße Tupfen; Sitze und Tupfen sind eigene Körper, die sich mit dem Hut um die Mitte
// drehen (mitwachsen-karussell-look.ts). Weil der Hut rund ist, sieht er in jeder Drehung gleich aus: Die 2D-Ansicht
// zeichnet ihn in drei Streifen, je einen in der Reihe seiner Felder (`hutStrip`), damit Sitze, Tupfen und Figur auf
// seinem hinteren Teil nicht vom vorderen verdeckt werden. Gold nur am Rand des Sitzes am Halt bis zur ersten Fahrt (nur
// dort kann das Kind etwas tun: einsteigen); nichts Rotes außer den kleinen Hüten.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Pilzkarussell)

import type { Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { PILZE_COLORS } from './mitwachsen-pilze';

const C = PILZE_COLORS.karussell;

/**
 * Maße des Huts (Felder, Höhen über dem Boden): Rand (`rim`, unten dunkler) und Hut (`cap`) als runde Scheiben, oben bei
 * `top` (darauf stehen Sitze und Tupfen), unten bei `low` (darunter der Stiel, `stem` dick); die Kuppe um den Mast
 * (`kuppe`, so breit und hoch)
 */
export const HAT = { rim: 1.46, cap: 1.34, low: 0.22, mid: 0.32, top: 0.42, stem: 0.32, kuppe: 0.42, kuppeH: 0.06 };
/** Der Mast: so dick, oben bei `top` die Spitze, ein kleiner Hut (`cap` breit, `capH` hoch) mit Knopf obenauf */
export const MAST = { w: 0.14, top: 1.32, cap: 0.3, capH: 0.12, knob: 0.12, knobH: 0.06 };
/** So fein (Felder) ist der runde Hut in Scheiben geschnitten: Die Grenzen der drei Streifen (±0,5) liegen darauf */
const SLICE = 1 / 6;

/** Feinheit: Hut und Spitze glatt wie die Hüte der Pilze, Stiel und Mast matt */
const KARUSSELL_DRESS: Dress = {
  [C.hut[0]]: {},
  [C.rand[0]]: {},
  [C.stiel[0]]: {},
};

/**
 * Eine runde Scheibe mit Halbmesser `r` von `z` bis `z + h`, in Scheiben quer zur Reihe (je `SLICE` tief), nur der Teil
 * in der Reihe `row` (−1 hinten, 0 Mitte, 1 vorn; Felder in y von `row − 0,5` bis `row + 0,5`), gerechnet von der Mitte
 * dieser Reihe aus. Teile wie bei Blickrichtung Osten: vorn ist x, rechts ist y
 */
function discIn(row: number, r: number, z: number, h: number, col: readonly [string, string]): Part[] {
  const out: Part[] = [];
  for (let k = 0; k < Math.round(1 / SLICE); k++) {
    const y0 = row - 0.5 + k * SLICE;
    const y1 = y0 + SLICE;
    const mid = (y0 + y1) / 2;
    const w = r * r - mid * mid;
    if (w <= 0) continue;
    const half = Math.sqrt(w);
    out.push([-half, y0 - row, z, 2 * half, SLICE, h, ...col]);
  }
  return out;
}

/**
 * Der Teil des Huts in der Reihe `row` (−1, 0, 1) samt Stiel (nur in der Mitte): Rand, Hut und Kuppe um den Mast, unten
 * bei 0 (dem Boden unter dem Karussell)
 */
export function hutStrip(row: -1 | 0 | 1): Part[] {
  const parts = [
    ...discIn(row, HAT.rim, HAT.low, HAT.mid - HAT.low, C.rand),
    ...discIn(row, HAT.cap, HAT.mid, HAT.top - HAT.mid, C.hut),
    ...discIn(row, HAT.kuppe, HAT.top, HAT.kuppeH, C.kuppe),
    ...(row === 0 ? discIn(0, HAT.stem, 0, HAT.low, C.stiel) : []),
  ];
  return dress(parts, KARUSSELL_DRESS);
}

/** Ein runder kleiner Körper (acht Ecken) um die Mitte, Halbmesser `r`, von `z` bis `z + h` */
const round = (r: number, z: number, h: number, col: readonly [string, string]): Part[] => [
  [-r, -r * 0.62, z, 2 * r, r * 1.24, h, ...col],
  [-r * 0.62, -r, z, r * 1.24, 2 * r, h, ...col],
];

/** Die Spitze: der Mast von der Kuppe bis oben, darauf ein kleiner orange Hut mit Knopf (dort sitzt Glitzi) */
export const SPITZE: readonly Part[] = dress(
  [
    [-MAST.w / 2, -MAST.w / 2, HAT.top, MAST.w, MAST.w, MAST.top - HAT.top, ...C.stiel],
    ...round(MAST.cap, MAST.top, MAST.capH, C.spitze),
    ...round(MAST.knob, MAST.top + MAST.capH, MAST.knobH, C.kuppe),
  ],
  KARUSSELL_DRESS,
);

/**
 * Glitzi sitzt oben auf der Spitze (`RideSpec.perch`, `RideBody.spare`; Konzept: „Glitzi sitzt oben auf der Spitze“):
 * verkleinert, hoch über dem Kopf des Kinds, von jeder Seite zu sehen
 */
export const SPITZE_SPARE = { f: 0, r: 0, z: MAST.top + MAST.capH + MAST.knobH, scale: 0.5 } as const;

/** Maße eines Pilzsitzes (über dem Hut): Stielchen so dick und hoch, darauf ein kleiner Hut so breit und hoch */
export const SEAT = { stalk: 0.12, stalkH: 0.14, cap: 0.19, capH: 0.08 } as const;
/** Oberkante eines Pilzsitzes über dem Hut: Dort sitzt das Kind */
export const SEAT_TOP = SEAT.stalkH + SEAT.capH;
/** So viele Pilzsitze stehen auf dem Hut (gleich weit auseinander); der erste ist der des Kinds */
export const SEATS = 4;
/** Hutfarbe der Sitze der Reihe nach: Blau und Rot im Wechsel (die Hutfarben des Pilzwalds) */
export const SEAT_HATS = ['blau', 'rot', 'blau', 'rot'] as const;

/** Wie ein Sitz gerade aussieht: Hutfarbe, goldener Rand (bis zur ersten Fahrt am Halt), mit dem Kind */
export type SeatLook = { hat: (typeof SEAT_HATS)[number]; gold?: boolean; rider?: boolean };
/** Schlüssel des Modells eines Sitzes (je Aussehen eines) */
export const seatKey = (k: SeatLook) => `karussell:sitz:${k.hat}:${+!!k.gold}${+!!k.rider}`;

/**
 * Ein Pilzsitz, unten bei 0 (auf dem Hut): helles Stielchen, kleiner runder Hut; bis zur ersten Fahrt am Sitz des Halts
 * ein goldener Ring um seinen Fuß und ein goldener Rand unter dem Hut (`gold`); mit dem Kind (`rider`, sitzend: ohne Beine, auf dem Hut, nach vorn)
 */
export function seatParts(k: SeatLook): Part[] {
  const cap = PILZE_COLORS.hut[k.hat].cap;
  const out: Part[] = [
    ...dress([[-SEAT.stalk / 2, -SEAT.stalk / 2, 0, SEAT.stalk, SEAT.stalk, SEAT.stalkH, ...C.stiel]], KARUSSELL_DRESS),
    ...round(SEAT.cap, SEAT.stalkH, SEAT.capH, cap),
    ...round(SEAT.cap * 0.55, SEAT_TOP, 0.012, PILZE_COLORS.riese.tupfen), // ein heller Tupfen oben
  ];
  // bis zur ersten Fahrt: ein goldener Ring um den Fuß des Sitzes auf dem Hut und ein goldener Rand unter seinem Hut
  if (k.gold)
    out.push(
      ...round(SEAT.cap + 0.1, 0, 0.03, [GOLD.side, GOLD.top]),
      ...round(SEAT.cap + 0.04, SEAT.stalkH - 0.03, 0.05, [GOLD.side, GOLD.top]),
    );
  if (k.rider)
    out.push(
      ...figureParts(LOOK)
        .slice(FIGURE_LEGS)
        .map(([f, r, z, ...rest]): Part => [f - 0.04, r, z - 0.12 + SEAT_TOP, ...rest]),
    );
  return out;
}

/**
 * Der Einstieg vor dem Halt (#352 F2: „deutlicher Einstieg, ein Feld davor“): ein flacher, runder Trittpilz auf dem
 * Feld vor dem Sitz am Halt (`PILZE.karussell.exit[0]`), hellorange wie die Kuppe mit drei cremeweißen Tupfen, so groß,
 * dass man ihn von weitem sieht; bis zur ersten Fahrt mit goldenem Ring (Aktion, wie der Sitz am Halt). Unten bei 0
 */
export const TRITT = { r: 0.4, h: 0.07, ring: 0.06 } as const;
export const trittKey = (gold: boolean) => `karussell:tritt:${+gold}`;
export function trittParts(gold: boolean): Part[] {
  const out: Part[] = [
    ...round(TRITT.r, 0, TRITT.h * 0.5, C.rand),
    ...round(TRITT.r - 0.05, TRITT.h * 0.5, TRITT.h * 0.5, C.kuppe),
    ...[
      [0.14, 0],
      [-0.08, 0.13],
      [-0.08, -0.13],
    ].map(([f, r]): Part => [f! - 0.05, r! - 0.05, TRITT.h, 0.1, 0.1, 0.012, ...C.tupfen]),
  ];
  if (gold) out.push(...round(TRITT.r + TRITT.ring, 0, 0.03, [GOLD.side, GOLD.top]));
  return dress(out, KARUSSELL_DRESS);
}

/** Ein cremeweißer Tupfen flach auf dem Hut (unten bei 0), Größe `s` (Felder) */
export const tupfenParts = (s: number): Part[] => round(s / 2, 0, 0.018, C.tupfen);

/**
 * Die Tupfen auf dem Hut: je [Abstand von der Mitte, Winkel hinter dem Sitz des Kinds (Bogenmaß), Größe]; zwischen den
 * Sitzen, nie unter ihnen
 */
export const TUPFEN: readonly (readonly [number, number, number])[] = [
  [0.66, 0, 0.14],
  [0.66, Math.PI / 2, 0.14],
  [0.66, Math.PI, 0.14],
  [0.66, (3 * Math.PI) / 2, 0.14],
  [1.18, Math.PI / 4, 0.18],
  [1.18, (3 * Math.PI) / 4, 0.18],
  [1.18, (5 * Math.PI) / 4, 0.18],
  [1.18, (7 * Math.PI) / 4, 0.18],
];
