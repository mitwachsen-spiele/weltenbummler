// Der Biberbau von innen – die Wesen (#255 X6; Hub-Seite „Der Biberbau“, Wesen: „Hier wohnt die Biberfamilie: zwei
// Biberkinder im Nest, ein großer Biber in der Werkstatt. Sie dösen, kichern im Schlaf, bleiben an ihrem Platz … Dazu
// zwei Wesen, die es nur hier gibt: die Moospuschel, kleine Moosbällchen mit Augen, die in der Vorratskammer schlafen
// und sich umdrehen, wenn Jonas vorbeigeht, und die Teichfische hinter den Fenstern, nur zum Schauen“). Wo sie liegen und
// was sie tun; die Regeln dafür sind neutral (mitwachsen-inside-wesen.ts, wie die Wesen der Glutküche und des
// Wolkenschlosses), Bild und Ton liegen in mitwachsen-biberbau-wesen-look.ts.
// Schritt b bringt das erste Wesen: die Moospuschel. Im Dammtunnel hat die Hub-Seite kein Wesen; am nächsten liegen sie
// in der warmen Nische beim Blätterbett (wie die Fünkchen der Glutküche in der Gästestube beim Ofenbett): drei schlafen
// dort in den Ecken, fern vom Ring ums Bett, von Futter, Wasser und dem Mund der Nische. Geht Jonas vorbei (höchstens
// `MOOSPUSCHEL_NAH` Schritte zu Fuß), dreht sich jedes einmal je Besuch zu ihm um und schaut (`near`, stumm); läuft er
// in eins hinein, blinzelt es, plustert sich und macht ein leises „mpf“. Sie bleiben an ihrem Platz (keine Bahn; die
// Hub-Seite lässt alle Wesen des Biberbaus liegen, darum gibt es hier kein Folgen, docs/games/biberbau.md), gesammelt
// werden sie nie.
// Seit Schritt c (#255 X6c) die Wesen von Vorrat und Werkstatt und vom Teichfenster-Gang:
// - Drei weitere Moospuschel schlafen auf den Moosregalen der Vorratskammer (je eins auf einem Regal, `regal`): Ihr Feld
//   ist der Boden vor dem Regal (dort läuft Jonas hinein), gezeichnet sitzen sie oben auf dem Moospolster des Bretts.
// - Der große Biber der Biberfamilie döst an seiner Nagebank in der Werkstatt, auf dem Feld gleich neben der Bank (nicht
//   vor den Stöckchen). Läuft Jonas in ihn hinein, kichert er im Schlaf (die Schultern hüpfen, er lächelt, die Augen
//   bleiben zu) und döst weiter; er bleibt an seinem Platz.
// - Die Teichfische schwimmen hinter den Fenstern, nur zum Schauen: je Fenster einer, sein Feld ist der Boden vor dem
//   Fenster (`steppedOn`: Jonas geht darüber, statt anzustoßen). Tritt Jonas davor, kommt der Fisch ans Glas, schaut ihn
//   an und lässt eine Blase aufsteigen, einmal je Annäherung. Sonst zieht er langsam hinter dem Glas hin und her (nur
//   Bild). Hinter dem größten Fenster im Seerosen-Erker schwimmt der größte.
// Seit Schritt d (#255 X6d) die zwei Biberkinder im großen Blätternest des Wohnkessels: Jedes liegt auf einer Hälfte des
// Nests (ihre Felder sind die Felder des Nests, fest), läuft Jonas in das Nest, kichert das Kind auf dieser Hälfte. Bis
// die Löcher zu sind, können sie nicht schlafen (wach, zappeln, die Blätterdecke unten); mit jedem Loch ziehen sie die
// Decke höher, am Ende schlafen sie aneinandergekuschelt (Bild in mitwachsen-biberbau-tiere-look.ts nach dem Stand der
// Geschichte).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Biberbau: Tür und Zone 1 (#255 X6b)“, „Biberbau: Zonen 2 und
// 3 (#255 X6c)“ und „Biberbau: Zone 4 und die Geschichte (#255 X6d)“)

import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { beingsOnPlan, type BeingOnPlan } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { BIBERBAU_PLACE } from './mitwachsen-biberbau';
import { BIBERBAU_BUILT } from './mitwachsen-biberbau-bau';

/**
 * Die Arten der Wesen im Biberbau (seit Schritt b die Moospuschel, seit Schritt c der große Biber der Biberfamilie und
 * die Teichfische, seit Schritt d die Biberkinder)
 */
export type BiberbauArt = 'moospuschel' | 'biber' | 'teichfisch' | 'biberkind';

/** So nah (Schritte zu Fuß) muss Jonas kommen, damit sich ein Moospuschel zu ihm umdreht */
export const MOOSPUSCHEL_NAH = 3;

/**
 * Was jede Art tut (Takte zu 100 ms): Ein Moospuschel antwortet 2 s lang (es blinzelt und plustert sich, dann schläft es
 * weiter) und dreht sich einmal je Besuch zu Jonas um, wenn er vorbeigeht; es rollt nicht (keine Bahn). Der große Biber
 * kichert 3 s lang im Schlaf. Ein Teichfisch antwortet 3 s lang, wenn Jonas vor sein Fenster tritt (`steppedOn`); er
 * hält kein Feld, der Gang vor den Fenstern bleibt frei. Ein Biberkind kichert 3 s lang (seit Schritt d)
 */
export const BIBERBAU_ARTEN: Readonly<Record<BiberbauArt, BeingKind>> = {
  moospuschel: { answer: 20, near: MOOSPUSCHEL_NAH },
  biber: { answer: 30 },
  teichfisch: { answer: 30, steppedOn: true },
  biberkind: { answer: 30 },
};

/**
 * Ein Wesen des Biberbaus im Plan (neutral `BeingOnPlan`); `regal`: Es sitzt oben auf dem Moosregal in der Wand, auf die
 * es schaut, sein Feld ist der Boden davor
 */
export type BiberbauWesenPlan = BeingOnPlan & { readonly kind: BiberbauArt; readonly regal?: true };

/**
 * Seit Schritt c: die Wesen von Vorrat und Werkstatt und vom Teichfenster-Gang (Plan der Zone, Spalte, Zeile wie im
 * Text). Moospuschel auf den drei Moosregalen (das Feld davor, Blick in den Raum, weg vom Regal): Nordwand (11, 17) mit
 * dem Feld (11, 18) gleich neben dem Moos, Westwand (1, 22) und (1, 23) mit (2, 22) und (2, 23); keins in den zwei Reihen
 * vor einer Südwand, die 2D zudeckt. Der große Biber neben der Nagebank auf (11, 7), der Blick nach Süden in die
 * Werkstatt; die Stöckchen davor bleiben frei. Die Teichfische auf den Feldern vor ihren Fenstern (Blick ins Fenster,
 * nach Norden): drei im langen Gang (je 2 Felder), der größte vor dem Fenster des Seerosen-Erkers (4 Felder, darunter
 * der Fund `D`)
 */
const ZONE_ZWEI_DREI: readonly BiberbauWesenPlan[] = [
  { id: 'moospuschel-4', kind: 'moospuschel', floor: 'vorrat', at: [11, 18], look: [0, 1], regal: true },
  { id: 'moospuschel-5', kind: 'moospuschel', floor: 'vorrat', at: [2, 22], look: [1, 0], regal: true },
  { id: 'moospuschel-6', kind: 'moospuschel', floor: 'vorrat', at: [2, 23], look: [1, 0], regal: true },
  { id: 'biber', kind: 'biber', floor: 'vorrat', at: [11, 7], look: [0, 1] },
  { id: 'teichfisch-1', kind: 'teichfisch', floor: 'teichgang', at: [20, 10], look: [0, -1], more: [[21, 10]] },
  { id: 'teichfisch-2', kind: 'teichfisch', floor: 'teichgang', at: [23, 10], look: [0, -1], more: [[24, 10]] },
  { id: 'teichfisch-3', kind: 'teichfisch', floor: 'teichgang', at: [26, 10], look: [0, -1], more: [[27, 10]] },
  {
    id: 'teichfisch-erker',
    kind: 'teichfisch',
    floor: 'teichgang',
    at: [16, 5],
    look: [0, -1],
    more: [
      [17, 5],
      [18, 5],
      [19, 5],
    ],
  },
];

/** Die Felder einer Hälfte des Nests (Plan des Wohnkessels: das Nest liegt in den Spalten 18 bis 21, Zeilen 9 bis 12) */
const nestHalf = (c0: number): [number, number][] =>
  [12, 11, 10, 9].flatMap((r) => [c0, c0 + 1].map((c): [number, number] => [c, r]));

/**
 * Seit Schritt d: die zwei Biberkinder im großen Blätternest des Wohnkessels, eins auf der linken, eins auf der rechten
 * Hälfte (je 2 × 4 Felder des Nests, fest), den Blick nach Süden zur 9 und zum Gang, auf dem Jonas kommt
 */
const ZONE_VIER: readonly BiberbauWesenPlan[] = [1, 2].map((n): BiberbauWesenPlan => {
  const [at, ...more] = nestHalf(n === 1 ? 18 : 20);
  return { id: `biberkind-${n}`, kind: 'biberkind', floor: 'wohnkessel', at: at!, look: [0, 1], more };
});

/**
 * Die Moospuschel in der warmen Nische des Dammtunnels (Plan: innen Spalten 15 bis 19, Zeilen 27 bis 31; das Blätterbett
 * `B` in der Mitte bei Spalte 17, Zeile 29, der Mund im Westen in den Zeilen 29 und 30): zwei hinten in den Ecken am
 * Kopfende, eins rechts gleich davor an der Ostwand, alle mit dem Blick zum Bett, weit vom Mund. Ring ums Bett, Futter und
 * Wasser (Spalten 15 und 19 in Zeile 30) und der Mund bleiben frei, und keins sitzt in den zwei Reihen vor der Südwand
 * (Zeilen 30 und 31): Die deckt 2D zu, dort schwebte ein Wesen auf der Wand (#255 X6b Review)
 */
export const BIBERBAU_WESEN_PLAN: readonly BiberbauWesenPlan[] = [
  { id: 'moospuschel-1', kind: 'moospuschel', floor: 'dammtunnel', at: [15, 27], look: [1, 0] },
  { id: 'moospuschel-2', kind: 'moospuschel', floor: 'dammtunnel', at: [19, 27], look: [-1, 0] },
  { id: 'moospuschel-3', kind: 'moospuschel', floor: 'dammtunnel', at: [19, 28], look: [-1, 0] },
  ...ZONE_ZWEI_DREI,
  ...ZONE_VIER,
];

/** Größe eines Moospuschels nach seiner Kennung (Anteil der vollen Größe): nicht alle gleich groß */
export function puschelSize(id: string): number {
  return id.endsWith('-2') || id.endsWith('-5') ? 0.85 : id.endsWith('-3') || id.endsWith('-6') ? 0.92 : 1;
}

/** Sitzt das Wesen oben auf einem Moosregal (`regal` im Plan)? */
export const onShelf = (id: string): boolean => BIBERBAU_WESEN_PLAN.some((p) => p.id === id && p.regal);

/** Die Wesen des gebauten Biberbaus auf der Karte (ohne Innenraum keine; nur in gebauten Zonen; je Welt einmal) */
export const biberbauWesenOf = (world: World): readonly BeingPlan[] =>
  beingsOnPlan(world, 'biberbau', BIBERBAU_PLACE, BIBERBAU_BUILT, BIBERBAU_WESEN_PLAN);

/** Die Wesen des Biberbaus für die neutralen Regeln (`withBeings`) und das Bild */
export const BIBERBAU_WESEN: Beings = {
  pack: 'biberbau',
  realm: 'biberbau',
  kinds: BIBERBAU_ARTEN,
  of: biberbauWesenOf,
};
