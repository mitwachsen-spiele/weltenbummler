// Walderdbeeren des Pilzwalds (#298 PZ3, Zuhause; Plan docs/games/pilzwelt.md): ihre Farben (eine Quelle für den Korb der
// Figur, die Erdbeerbüsche, den Futtertrog aus dem hohlen Pilzhut und die Funken) und der Korb mit Walderdbeeren auf dem
// Rücken der Figur. Im Kern, weil die Figur den Korb trägt (mitwachsen-carry.ts); Büsche und Tröge zeichnet das
// Welt-Paket des Pilzwalds. Wasser trägt sie im Eimer wie auf der Lichtung, geschöpft am Tauteich (Konzept: „Wasser
// schöpft Jonas am Tauteich“). Pilze sind hier nie Futter (Konzept: „Kein Pilz kommt in den Korb“). Muster: Kokosnüsse
// und Seegras der Wasserwelt (mitwachsen-strand.ts, derselbe Korb). Kein Gold (Gold nur für Aktion); die Beeren in
// Erdbeerrot, heller und rosiger als Fliegenpilzrot (das bleibt den Hüten und dem Marienkäfer, Test).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Zuhause)

import type { Fine, Part } from '../../lib/games/front';
import { basket } from './mitwachsen-oase';

const LACK: Fine = { skin: 'lack' },
  BLATT: Fine = { skin: 'blatt' };

/** Was im Korb liegt, wenn es aus dem Pilzwald kommt: Walderdbeeren von den kleinen Büschen */
export type ForestFruit = 'walderdbeeren';

/**
 * Farben: Seite und Oberseite (Walderdbeere in Erdbeerrot, unreif hellgrün; Blätter Waldgrün; Blüte weiß). Erdbeerrot ist
 * nicht Fliegenpilzrot (#c8323a): heller, mit mehr Blau (Test)
 */
export const ERDBEER_FRUIT = {
  beere: ['#d9405c', '#ec6178'], // Walderdbeere: Erdbeerrot
  beereHell: ['#e8607a', '#f48a9c'],
  unreif: ['#a8cf7a', '#c4e39a'], // nach dem Pflücken: kleine, noch grüne Beeren
  blatt: ['#3e7f3c', '#4f9a48'], // Blätter: Waldgrün
  blattHell: ['#55a04e', '#6cb862'],
  bluete: ['#f4f1ea', '#ffffff'], // kleine weiße Blüte
} as const;

/** Eine Walderdbeere als Teil (vorn, rechts, unten), Kantenlänge `s` */
const berry = (f: number, r: number, z: number, s: number, [side, top]: readonly [string, string]): Part => [
  f,
  r,
  z,
  s,
  s,
  s * 1.1,
  side,
  top,
  undefined,
  LACK,
];

/** Korb mit Walderdbeeren auf dem Rücken (nach dem Erdbeerbusch, bis zum Futtertrog): ein Häufchen kleiner Beeren, ein Blatt */
export const ERDBEER_BASKET_PARTS: Part[] = basket([
  [-0.31, -0.12, 0.66, 0.16, 0.22, 0.03, ...ERDBEER_FRUIT.blatt, undefined, BLATT], // Blatt unter den Beeren
  berry(-0.31, -0.13, 0.68, 0.08, ERDBEER_FRUIT.beere),
  berry(-0.3, -0.04, 0.68, 0.08, ERDBEER_FRUIT.beereHell),
  berry(-0.3, 0.05, 0.68, 0.08, ERDBEER_FRUIT.beere),
  berry(-0.27, -0.09, 0.75, 0.07, ERDBEER_FRUIT.beere),
  berry(-0.26, 0.0, 0.75, 0.07, ERDBEER_FRUIT.beereHell),
]);

/** Funken beim Pflücken im Pilzwald und beim Füttern mit Walderdbeeren: Erdbeerrot, Weiß wie die Blüte, Waldgrün */
export const ERDBEER_SPARKS = [
  ERDBEER_FRUIT.beereHell[1],
  ERDBEER_FRUIT.bluete[1],
  ERDBEER_FRUIT.blattHell[1],
  '#f6d6de',
] as const;
