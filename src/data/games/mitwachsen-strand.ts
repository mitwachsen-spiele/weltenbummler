// Kokosnüsse und Seegras der Wasserwelt (#235 W4, Zuhause; Plan docs/games/wasserwelt.md): ihre Farben (eine Quelle für
// den Korb der Figur, die Kokospalmen und das Seegras am Ufer, den Futtertrog und die Funken) und der Korb mit
// Kokosnüssen bzw. Seegras auf dem Rücken der Figur. Im Kern, weil die Figur den Korb trägt (mitwachsen-carry.ts);
// Palmen, Seegras und Tröge zeichnet das Welt-Paket der Wasserwelt. Wasser trägt sie im Eimer wie auf der Lichtung
// (Konzept: „Wasser füllt die Kanne an jedem tiefen Wasser, wie heute“). Muster: die Oase der Wüste
// (mitwachsen-oase.ts, derselbe Korb). Kein Rot, kein Gold (Gold nur für Aktion): Kokosnüsse in warmem Braun mit
// weißem Fruchtfleisch, Seegras in Meergrün.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Zuhause)

import type { Fine, Part } from '../../lib/games/front';
import type { ForestFruit } from './mitwachsen-erdbeere';
import { basket, type OasisFruit } from './mitwachsen-oase';

const LACK: Fine = { skin: 'lack' },
  BLATT: Fine = { skin: 'blatt' };

/** Was im Korb liegt, wenn es aus der Wasserwelt kommt: Kokosnüsse von der Kokospalme, Seegras vom Ufer */
export type ShoreFruit = 'kokos' | 'seegras';
/**
 * Was außer Beeren, Äpfeln und Kürbissen im Korb liegen kann: Früchte der Oase, der Wasserwelt oder Walderdbeeren des
 * Pilzwalds (#298 PZ3, mitwachsen-erdbeere.ts)
 */
export type BasketFruit = OasisFruit | ShoreFruit | ForestFruit;

/** Farben: Seite und Oberseite (Kokosnuss braun, aufgebrochen weiß; Seegras Meergrün in zwei Tönen) */
export const STRAND_FRUIT = {
  kokos: ['#6e4a2c', '#86603c'], // Kokosnuss: warmes Braun, faserig
  kokosHell: ['#8a6440', '#a07a50'],
  fleisch: ['#efe9dc', '#fbf8f0'], // aufgebrochene Hälfte: weißes Fruchtfleisch
  seegras: ['#4a9e72', '#62b88a'], // Seegras: Meergrün
  seegrasHell: ['#78c693', '#96d9ac'],
} as const;

/** Eine Kokosnuss als Teil (vorn, rechts, unten), Kantenlänge `s` */
const nut = (f: number, r: number, z: number, s: number, [side, top]: readonly [string, string]): Part => [
  f,
  r,
  z,
  s,
  s * 0.9,
  s * 0.9,
  side,
  top,
  undefined,
  LACK,
];

/** Korb mit Kokosnüssen auf dem Rücken (nach der Kokospalme, bis zum Futtertrog): drei runde Nüsse */
export const KOKOS_BASKET_PARTS: Part[] = basket([
  nut(-0.31, -0.15, 0.67, 0.14, STRAND_FRUIT.kokos),
  nut(-0.3, 0.01, 0.67, 0.13, STRAND_FRUIT.kokosHell),
  nut(-0.27, -0.08, 0.78, 0.12, STRAND_FRUIT.kokos),
]);

/** Korb mit Seegras auf dem Rücken (vom Ufer, bis zum Futtertrog): ein Büschel langer Halme, die oben überhängen */
export const SEEGRAS_BASKET_PARTS: Part[] = basket([
  [-0.3, -0.14, 0.66, 0.16, 0.26, 0.06, ...STRAND_FRUIT.seegras, undefined, BLATT], // Bündel obenauf
  [-0.28, -0.12, 0.7, 0.04, 0.04, 0.22, ...STRAND_FRUIT.seegrasHell, undefined, BLATT], // Halme
  [-0.27, -0.02, 0.7, 0.04, 0.04, 0.28, ...STRAND_FRUIT.seegras, undefined, BLATT],
  [-0.26, 0.07, 0.7, 0.04, 0.04, 0.2, ...STRAND_FRUIT.seegrasHell, undefined, BLATT],
  [-0.36, -0.06, 0.9, 0.1, 0.04, 0.03, ...STRAND_FRUIT.seegras, undefined, BLATT], // hängt nach hinten über
]);

/** Funken beim Pflücken in der Wasserwelt und beim Füttern mit ihren Früchten: Kokosbraun, Weiß, Meergrün, Sandhell */
export const STRAND_SPARKS = [
  STRAND_FRUIT.kokos[1],
  STRAND_FRUIT.fleisch[1],
  STRAND_FRUIT.seegrasHell[1],
  '#f3e6c4',
] as const;
