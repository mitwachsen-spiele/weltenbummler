// Früchte und Kanne der Oase der Wüstenwelt (#217 Aufgabe 3, Zuhause; Plan docs/games/wuestenwelt.md): die Farben der
// Datteln und Kaktusfeigen (eine Quelle für den Korb der Figur, die Palmen und Kakteen der Oase, die Tröge und die
// Funken), der Korb mit Datteln bzw. Feigen auf dem Rücken der Figur und die Kanne aus hellem Ton, in der sie das Wasser
// vom Schöpfrad-Brunnen trägt. Im Kern, weil die Figur Korb und Kanne trägt (mitwachsen-carry.ts); Palmen, Kakteen,
// Brunnen und Tröge zeichnet das Welt-Paket der Wüste. Kein Rot, kein Gold (Gold nur für Aktion): Datteln in warmem
// Braun und Bernstein, Kaktusfeigen glatt in Rosa-Orange wie im Entwurf.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Oase)

import type { Fine, Part } from '../../lib/games/front';
import { CARRY_DRESS, dress } from './mitwachsen-fine';

const LACK: Fine = { skin: 'lack' };

/** Was im Korb liegt, wenn es aus der Oase kommt: Datteln von der Dattelpalme, Feigen vom Kaktus */
export type OasisFruit = 'datteln' | 'feigen';

/** Farben der Früchte: Seite und Oberseite (Datteln in Bernstein und Braun, Feigen Rosa-Orange), Stiele */
export const OASE_FRUIT = {
  dattel: ['#8f5228', '#a8673a'], // reife Datteln: warmes Braun
  dattelHell: ['#b0703c', '#c4865a'], // hellere Datteln im Büschel (Bernstein)
  feige: ['#e8946a', '#f6b48a'], // Kaktusfeige: glatt, Rosa-Orange, kein Rot
  feigeHell: ['#f2b07c', '#fbcb9c'],
  stiel: '#7a5a2a',
} as const;

/** Eine Dattel oder Feige als Teil (vorn, rechts, unten), Kantenlänge `s` */
const fruit = (f: number, r: number, z: number, s: number, [side, top]: readonly [string, string]): Part => [
  f,
  r,
  z,
  s,
  s * 0.8,
  s * 0.9,
  side,
  top,
  undefined,
  LACK,
];

/**
 * Derselbe Korb wie bei den Beeren (dasselbe Tragen), obenauf `top`; seit #235 W4 auch für Kokosnüsse und Seegras der
 * Wasserwelt (mitwachsen-strand.ts)
 */
export const basket = (top: readonly Part[]): Part[] =>
  dress(
    [
      [-0.33, -0.17, 0.38, 0.21, 0.34, 0.3, '#b0803c', '#c9984e'], // Korb aus Weide
      [-0.335, -0.175, 0.47, 0.22, 0.35, 0.03, '#8a5f2a'], // Flechtband
      [-0.335, -0.175, 0.6, 0.22, 0.35, 0.03, '#8a5f2a'],
      [-0.12, -0.15, 0.7, 0.25, 0.04, 0.03, '#8a5f2a'], // Riemen über den Schultern
      [-0.12, 0.11, 0.7, 0.25, 0.04, 0.03, '#8a5f2a'],
      ...top,
    ],
    CARRY_DRESS,
  );

/** Korb mit Datteln auf dem Rücken (nach der Dattelpalme, bis zum Futtertrog): ein Büschel am Stiel, braun und bernstein */
export const DATE_BASKET_PARTS: Part[] = basket([
  fruit(-0.31, -0.14, 0.68, 0.08, OASE_FRUIT.dattel),
  fruit(-0.3, -0.05, 0.68, 0.08, OASE_FRUIT.dattelHell),
  fruit(-0.3, 0.04, 0.68, 0.08, OASE_FRUIT.dattel),
  fruit(-0.27, -0.1, 0.74, 0.07, OASE_FRUIT.dattelHell),
  fruit(-0.26, -0.01, 0.74, 0.07, OASE_FRUIT.dattel),
  [-0.23, -0.06, 0.79, 0.03, 0.12, 0.03, OASE_FRUIT.stiel], // Stiel des Büschels
]);

/** Korb mit Kaktusfeigen auf dem Rücken (nach dem Kaktus, bis zum Futtertrog): drei glatte, runde Feigen */
export const FIG_BASKET_PARTS: Part[] = basket([
  fruit(-0.31, -0.15, 0.68, 0.12, OASE_FRUIT.feige),
  fruit(-0.3, 0.0, 0.68, 0.12, OASE_FRUIT.feigeHell),
  fruit(-0.26, -0.08, 0.77, 0.1, OASE_FRUIT.feige),
]);

/**
 * Kanne aus hellem Ton in der rechten Hand (Wasser vom Schöpfrad-Brunnen, bis zum Wasserbecken): dieselbe Form wie die
 * Kanne der Grotte (`JUG_PARTS`), in warmem Sandton, oben Wasser
 */
export const CLAY_JUG_PARTS: Part[] = [
  [-0.1, 0.27, 0.06, 0.2, 0.2, 0.2, '#c99a62', '#dcb47e'], // bauchige Kanne
  [-0.08, 0.29, 0.26, 0.16, 0.16, 0.03, '#dcb47e', '#5fc8d8'], // Hals, oben Wasser
  [0.1, 0.33, 0.16, 0.05, 0.06, 0.04, '#c99a62'], // Tülle nach vorn
  [-0.14, 0.34, 0.1, 0.04, 0.05, 0.14, '#b4864f'], // Henkel hinten
];

/** Funken beim Pflücken in der Oase und beim Füttern mit ihren Früchten: Dattelbraun, Bernstein, Rosa-Orange, Vanille */
export const OASE_SPARKS = [OASE_FRUIT.dattel[1], OASE_FRUIT.dattelHell[1], OASE_FRUIT.feige[1], '#fbe9a6'] as const;
