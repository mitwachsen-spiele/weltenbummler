// Äpfel der Wald-Welt (#161 Aufgabe B4, Wunsch des Sohnes vom 12.12.2026: „äpfel sammeln für die tiere“): ihre Farben
// (eine Quelle für den Korb der Figur, die Apfelnester oben auf der Krone des Riesenbaums und die Funken), der Korb mit
// Äpfeln auf dem Rücken der Figur und die Funken beim Pflücken und Füttern. Im Kern, weil die Figur den Korb trägt
// (mitwachsen-carry.ts); die Nester auf der Krone bringt das Welt-Paket der Wald-Welt mit
// (src/data/games/worlds/wald/mitwachsen-apfel-model.ts). Rot und Grün: Seit #161 dürfen Äpfel (und die Lichterketten)
// im Wald rot sein, sonst bleibt die Kappe des Spechts das einzige Rot.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Äpfel auf der Krone)

import type { Fine, Part } from '../../lib/games/front';
import { CARRY_DRESS, dress } from './mitwachsen-fine';

const LACK: Fine = { skin: 'lack' };

/** Farben der Äpfel: Seite und Oberseite, rot und grün; Stiel und Blatt */
export const APPLE_COLORS = {
  red: ['#c8323a', '#e8524a'], // wie die Beeren (glänzen wie Lack)
  green: ['#79b83a', '#9ad257'], // hell, deutlich heller als das Laub der Krone
  stem: '#5b3a1e',
  leaf: ['#3f9a3c', '#5ab651'],
} as const;

/** Ein Apfel als Teil (vorn, rechts, unten), Kantenlänge `s`, mit Stiel und bei `leaf` einem kleinen Blatt */
export function apple(f: number, r: number, z: number, s: number, red: boolean, leaf = false): Part[] {
  const [side, top] = red ? APPLE_COLORS.red : APPLE_COLORS.green;
  const k = s * 0.18;
  return [
    [f, r, z, s, s, s * 0.9, side, top, undefined, LACK],
    [f + s / 2 - k / 2, r + s / 2 - k / 2, z + s * 0.9, k, k, s * 0.3, APPLE_COLORS.stem],
    ...(leaf
      ? ([[f + s / 2, r + s / 2, z + s * 0.95, s * 0.35, s * 0.2, s * 0.08, ...APPLE_COLORS.leaf]] as Part[])
      : []),
  ];
}

/**
 * Korb mit Äpfeln auf dem Rücken der Figur (nach dem Sammeln oben auf der Krone, bis zum Futtertrog): derselbe Korb wie
 * bei den Beeren (dasselbe Tragen), obenauf zwei rote und ein grüner Apfel
 */
export const APPLE_BASKET_PARTS: Part[] = dress(
  [
    [-0.33, -0.17, 0.38, 0.21, 0.34, 0.3, '#b0803c', '#c9984e'], // Korb aus Weide
    [-0.335, -0.175, 0.47, 0.22, 0.35, 0.03, '#8a5f2a'], // Flechtband
    [-0.335, -0.175, 0.6, 0.22, 0.35, 0.03, '#8a5f2a'],
    [-0.12, -0.15, 0.7, 0.25, 0.04, 0.03, '#8a5f2a'], // Riemen über den Schultern
    [-0.12, 0.11, 0.7, 0.25, 0.04, 0.03, '#8a5f2a'],
    ...apple(-0.32, -0.15, 0.66, 0.13, true, true),
    ...apple(-0.3, 0.01, 0.66, 0.13, false),
    ...apple(-0.26, -0.07, 0.74, 0.11, true),
  ],
  CARRY_DRESS,
);

/** Funken beim Pflücken der Äpfel und beim Füttern mit ihnen: Rot, Grün und ein helles Gelb */
export const APPLE_SPARKS = [APPLE_COLORS.red[1], APPLE_COLORS.green[1], '#fff0b8'] as const;
