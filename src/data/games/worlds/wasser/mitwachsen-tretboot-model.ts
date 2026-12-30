// Modell des Tretboots „Plitsch“ der Wasserwelt (#336 R3a), nur im Welt-Paket der Wasserwelt (Teile wie in `front.ts`:
// vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik). Teil 1 ist ein Platzhalter: ein rundes
// Boot in Meertürkis und Creme (gestuft rund, keine Spitze), ein kleines Schaufelrad hinten, das Kind sitzt in der Mitte;
// bis zur ersten Fahrt eine goldene Leiste auf dem Bord (Aktion: hier steigt man ein). Den Pelikankopf vorn bringt R3b.
// Dazu die Bojen, die das Gebiet des Tretboots von der Runde des Glasbodenboots trennen: hell, rund, mit einem
// türkisfarbenen Band, kein Rot, kein Gold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt (#336 R3a: Tretboot)“)

import type { Fine, Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';

/** Farben des Tretboots und der Bojen, je Seite und Oberseite */
export const TRET_COLORS = {
  hull: ['#3f9fb6', '#56b5c9'], // Meertürkis (wie die Decke des Betts und der Streifen des Glasbodenboots)
  rim: ['#efe3c6', '#f8f0dc'], // Creme auf dem Bord
  keel: '#2f7487', // Unterkante, nass
  seat: ['#efe3c6', '#f8f0dc'], // der Sitz in Creme
  floor: ['#8fcfdb', '#b4e2ea'], // Boden innen, hell
  wheel: ['#efe3c6', '#f8f0dc'], // Schaufelrad hinten
  hub: '#2f7487',
  buoy: ['#f1ece0', '#fbf8f0'], // Boje: hell
  band: ['#3f9fb6', '#56b5c9'], // ihr Band in Meertürkis
} as const;

const LACK: Fine = { skin: 'lack' };

/** So tief liegt der Rumpf im Wasser (unter der Wasserlinie) */
export const TRET_DRAFT = 0.1;
/** Halber Durchmesser des runden Rumpfs (Felder) */
export const TRET_R = 0.46;
const WALL = 0.3; // Höhe der Bordwand
/** Oberkante des Sitzes über dem Kiel */
export const TRET_SEAT = 0.22;
/** So weit sitzt die Figur tiefer als sie steht: Ihr Rumpf (über den Beinen bei 0,34) beginnt auf dem Sitz */
const SIT_DROP = 0.34 - TRET_SEAT;

/** So viele Lagen quer hat alles Runde (gestuft rund) */
const SLICES = 7;
/** Halbe Breite eines Kreises mit Halbmesser `r` in der Lage `i` (Mitte der Lage) */
const halfAt = (r: number, i: number) => {
  const mid = -r + (2 * r * (i + 0.5)) / SLICES;
  return Math.sqrt(Math.max(0, r * r - mid * mid)) * 1.03;
};

/** Eine runde Scheibe aus Quadern (gestuft rund): Lagen quer, zum Rand hin schmaler */
function round(r: number, z: number, h: number, side: string, top: string): Part[] {
  return Array.from({ length: SLICES }, (_, i): Part => {
    const half = halfAt(r, i);
    return [-r + (2 * r * i) / SLICES, -half, z, (2 * r) / SLICES, 2 * half, h, side, top];
  });
}

/**
 * Ein runder Ring aus Quadern (Bord): außen Halbmesser `r`, `w` breit; je Lage zwei Stücke links und rechts, vorn und
 * hinten, wo innen nichts mehr ist, die ganze Lage
 */
function ring(r: number, w: number, z: number, h: number, side: string, top: string): Part[] {
  const inner = r - w;
  return Array.from({ length: SLICES }, (_, i): Part[] => {
    const f0 = -r + (2 * r * i) / SLICES;
    const len = (2 * r) / SLICES;
    const ho = halfAt(r, i);
    const mid = f0 + len / 2;
    const hi = Math.abs(mid) < inner ? Math.sqrt(inner * inner - mid * mid) : 0;
    if (hi < 0.04) return [[f0, -ho, z, len, 2 * ho, h, side, top]];
    return [
      [f0, -ho, z, len, ho - hi, h, side, top],
      [f0, hi, z, len, ho - hi, h, side, top],
    ];
  }).flat();
}

/** Rumpf, Bordwand, innen der helle Boden und der Sitz; hinten das kleine Schaufelrad */
const HULL: readonly Part[] = [
  ...round(TRET_R - 0.05, 0, 0.06, TRET_COLORS.keel, TRET_COLORS.keel),
  ...round(TRET_R, 0.04, 0.12, ...TRET_COLORS.hull), // der Boden des Rumpfs
  ...round(TRET_R - 0.09, 0.16, 0.006, ...TRET_COLORS.floor), // innen hell
  ...ring(TRET_R, 0.09, 0.16, WALL - 0.18, ...TRET_COLORS.hull), // Bordwand
  ...ring(TRET_R + 0.01, 0.11, WALL - 0.02, 0.05, ...TRET_COLORS.rim), // Creme oben auf dem Bord
  [-0.11, -0.2, 0.16, 0.22, 0.4, TRET_SEAT - 0.16, ...TRET_COLORS.seat],
  // das Schaufelrad hinten: Nabe und vier Schaufeln
  [-TRET_R - 0.08, -0.05, 0.12, 0.08, 0.1, 0.1, TRET_COLORS.hub, TRET_COLORS.hub],
  [-TRET_R - 0.18, -0.14, 0.02, 0.06, 0.28, 0.3, ...TRET_COLORS.wheel],
  [-TRET_R - 0.3, -0.14, 0.14, 0.3, 0.28, 0.06, ...TRET_COLORS.wheel],
];

/**
 * Die Figur sitzt genau in der Mitte auf dem Sitz: ohne Beine, ihr Rumpf beginnt auf dem Sitz (`SIT_DROP` tiefer als im
 * Stehen), Kopf und Schultern schauen über das Bord. So passt der Kopf unter den Bogen der Brücke und streift dort nie
 * die Stufen an seinen Enden, wie das Boot auch gedreht ist (Test)
 */
const FIGURE: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f, r, z - SIT_DROP, ...rest]);

/** Goldene Leiste oben auf dem Bord bis zur ersten Fahrt */
const GOLD_RIM: readonly Part[] = ring(TRET_R + 0.02, 0.08, WALL + 0.03, 0.03, GOLD.side, GOLD.top);

const TRET_DRESS: Dress = Object.fromEntries([...TRET_COLORS.hull, ...TRET_COLORS.rim].map((c) => [c, LACK]));
const FINE_HULL = dress(HULL, TRET_DRESS);

/** Das Tretboot: `rider` das Kind sitzt darin, `gold` goldene Leiste bis zur ersten Fahrt */
export type TretLook = { rider?: boolean; gold?: boolean };
export const tretParts = (k: TretLook): Part[] => [
  ...FINE_HULL,
  ...(k.rider ? FIGURE : []),
  ...(k.gold ? GOLD_RIM : []),
];

/** So tief liegt eine Boje im Wasser */
export const BUOY_DRAFT = 0.08;
/** Eine Boje: rund und hell mit einem Band in Meertürkis, oben eine kleine Kappe */
export const buoyParts = (): Part[] => [
  ...round(0.14, 0, 0.1, ...TRET_COLORS.buoy),
  ...round(0.15, 0.1, 0.06, ...TRET_COLORS.band),
  ...round(0.12, 0.16, 0.08, ...TRET_COLORS.buoy),
  [-0.04, -0.04, 0.24, 0.08, 0.08, 0.06, ...TRET_COLORS.band],
];
