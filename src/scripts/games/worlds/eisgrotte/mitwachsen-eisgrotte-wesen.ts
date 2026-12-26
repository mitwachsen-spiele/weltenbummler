// Die Eisgrotte von innen – die Wesen (#255 X3; Hub-Seite „Die Eisgrotte“, Wesen: „Drei: die Eiskrümel-Familie, der
// schlafende Silberfisch hinter seinem Fenster und die Fische, die langsam unter dem Eissee ziehen. Jonas schaut ihnen
// zu, die Krümel rollen einen Kreis, wenn er vorbeigeht. Das Eisbärkind wartet draußen.“). Wo sie stehen und was sie
// tun; die Regeln dafür sind neutral (mitwachsen-inside-wesen.ts, wie die Wesen der Pyramide und des Gartens), Bild und
// Ton liegen in mitwachsen-eisgrotte-wesen-look.ts.
// Schritt b bringt das erste Wesen: die Eiskrümel-Familie in der Krümel-Kammer (3) des Eisgangs (Hub-Seite, Was Jonas
// tut: „Kleine Schneeball-Wesen in den Ecken rollen einen Kreis und schlafen weiter. Im Kinderzimmer (F) liegen die
// kleinsten.“). Drei sitzen in den Ecken der runden Kammer und schlafen, einer, das Krümelkind, rollt langsam auf
// einer kurzen Bahn vor der Südwand hin und her (nie auf Jonas zu, nie hinter ihn; ist er nah, wartet es), Jonas darf
// ihm folgen. Läuft Jonas in einen Krümel, rollt der einmal einen kleinen Kreis und schläft weiter. Gesammelt werden sie
// nie; keiner steht im Weg zur Eistreppe, vor der Spiegelwand oder vor dem Fenster.
// Seit Schritt c (#255 X3c) die Wesen der Zonen 2 und 3, dazu die klingenden Eiszapfen der Halle:
// - Der Silberfisch schläft hinter dem beschlagenen Fenster am Ende des Silberfisch-Beckens (D) der Klingenden Halle;
//   bis das Fenster frei ist (Schritt d), sieht man ihn nur als blassen Schatten hinter dem Glas. Sein Feld ist der Fund
//   `D` vor dem Fenster (dort steht ein kleines, leeres Becken aus Eis): Läuft Jonas hinein, kommt der Fisch ans Glas,
//   öffnet ein Auge, schlägt mit der Schwanzflosse, eine Luftblase steigt, dazu ein leises „blubb“; dann schläft er
//   weiter. Er bleibt hinter seinem Fenster.
// - Drei Fische ziehen langsam unter dem Eis des Sees (7), jeder auf seiner langen Bahn hin und her (alle 3 bis 5 s ein
//   Feld, nie im Takt). Sie sind unter dem Eis: Jonas geht über sie hinweg (neutral `steppedOn`), sie halten kein Feld.
//   Tritt er über einen, schlägt der Fisch kurz mit der Flosse, und ein Ring kleiner Blasen legt sich unter das Eis
//   („plopp“, leise). Nach den neutralen Regeln schwimmen sie nie auf ihn zu und nie unter ihn; ist er nah, warten sie,
//   und er darf ihnen folgen.
// - Die kleinsten Eiskrümel liegen im Krümel-Kinderzimmer (F, Fund `K`) am See, drei winzige in ihrem Schneenest; sie
//   antworten wie die großen mit einem kleinen Kreis.
// - Die sieben Eiszapfen der Halle (5, Hub-Seite: „Unter jedem Eiszapfen klingt ein Ton, nur wenn Jonas darunter geht,
//   nie im Takt“) antworten wie die Fische, wenn Jonas darunter tritt (`steppedOn`): Jeder hat seinen eigenen, leisen Ton,
//   einmal je Darunter-Gehen. Sie sind kein Wesen der Hub-Seite, nur ein Ding, das antwortet, und nutzen dieselben Regeln.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Eisgrotte: Tür und Zone 1 (#255 X3b)“ und „Eisgrotte: Zonen 2
// und 3 (#255 X3c)“)

import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { beingsOnPlan, planCells, type BeingOnPlan } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { EISGROTTE_PLACE, ZAPFEN } from './mitwachsen-eisgrotte';
import { EISGROTTE_BUILT } from './mitwachsen-eisgrotte-bau';

/** Die sieben Eiszapfen der Klingenden Halle, je eine eigene Art (so hat jeder seinen Ton), in der Reihe des Plans */
export const ZAPFEN_ARTEN = [
  'zapfen-1',
  'zapfen-2',
  'zapfen-3',
  'zapfen-4',
  'zapfen-5',
  'zapfen-6',
  'zapfen-7',
] as const;
export type ZapfenArt = (typeof ZAPFEN_ARTEN)[number];

/**
 * Die Arten der Wesen in der Eisgrotte (seit Schritt b die Eiskrümel, seit c der Silberfisch, die Fische unter dem Eis
 * und die klingenden Eiszapfen)
 */
export type EisgrotteArt = 'kruemel' | 'silberfisch' | 'fisch' | ZapfenArt;

/** Ein Eiszapfen klingt 1,5 s lang (er schimmert, Glitzer rieselt); man geht unter ihm hindurch */
const ZAPFEN_ART: BeingKind = { answer: 15, steppedOn: true };

/**
 * Was jede Art tut (Takte zu 100 ms): Ein Krümel antwortet 2,5 s lang (er rollt einen kleinen Kreis und schläft
 * weiter); das Krümelkind rollt auf seiner Bahn alle 4 bis 7 s ein Feld weiter (langsam, nie im Takt). Der Silberfisch
 * antwortet 3 s lang und bleibt hinter seinem Fenster. Ein Fisch unter dem Eis antwortet 2 s lang, wenn Jonas über ihn tritt,
 * und zieht alle 3 bis 5 s ein Feld weiter. Die Eiszapfen klingen, wenn Jonas darunter tritt
 */
export const EISGROTTE_ARTEN: Readonly<Record<EisgrotteArt, BeingKind>> = {
  kruemel: { answer: 25, roll: { every: 40, spread: 30 } },
  silberfisch: { answer: 30 },
  fisch: { answer: 20, roll: { every: 30, spread: 20 }, steppedOn: true },
  ...(Object.fromEntries(ZAPFEN_ARTEN.map((a) => [a, ZAPFEN_ART])) as Record<ZapfenArt, BeingKind>),
};

/** Ein Wesen der Eisgrotte im Plan (neutral `BeingOnPlan`) */
export type EisgrotteWesenPlan = BeingOnPlan & { readonly kind: EisgrotteArt };

/**
 * Die Eiskrümel-Familie in der Krümel-Kammer des Eisgangs (Plan: die runde Kammer, Zeilen 2 bis 11; die Eistreppe `U`
 * oben in der Mitte, der Gang herauf unten in der Mitte, die Spiegelwand `Y` links, das Fenster `F` rechts): oben links
 * und oben rechts je ein großer Krümel (Spalten 10 und 21, Zeilen 3 und 4), unten rechts ein kleinerer (Spalte 20,
 * Zeile 10), alle mit dem Blick nach unten zur Mitte, woher Jonas kommt; das Krümelkind rollt unten links (Zeile 9,
 * Spalten 8 bis 11) hin und her. Die Mitte (Spalten 14 bis 18), die Felder vor Spiegelwand und Fenster und der Absatz
 * der Treppe bleiben frei
 */
export const EISGROTTE_WESEN_PLAN: readonly EisgrotteWesenPlan[] = [
  { id: 'kruemel-gross', kind: 'kruemel', floor: 'eisgang', at: [10, 3], look: [0, 1] },
  { id: 'kruemel-mittel', kind: 'kruemel', floor: 'eisgang', at: [21, 4], look: [0, 1] },
  { id: 'kruemel-klein', kind: 'kruemel', floor: 'eisgang', at: [20, 10], look: [0, -1] },
  {
    id: 'kruemel-kind',
    kind: 'kruemel',
    floor: 'eisgang',
    at: [8, 9],
    look: [1, 0],
    lane: [
      [8, 9],
      [9, 9],
      [10, 9],
      [11, 9],
    ],
  },
];

/** Eine Zeile einer Bahn im Plan: von Spalte `c0` bis `c1` in Zeile `r` */
const row = (r: number, c0: number, c1: number): [number, number][] =>
  Array.from({ length: c1 - c0 + 1 }, (_, i) => [c0 + i, r]);
/** Eine Spalte einer Bahn im Plan: von Zeile `r0` bis `r1` in Spalte `c` */
const column = (c: number, r0: number, r1: number): [number, number][] =>
  Array.from({ length: r1 - r0 + 1 }, (_, i) => [c, r0 + i]);

/**
 * Seit Schritt c: die Wesen der Zonen 2 und 3. In der Klingenden Halle der Silberfisch auf dem Fund `D` am Ende seines
 * Nebenraums (Spalte 28, Zeile 27): Dort läuft Jonas hinein; gezeichnet wird er hinter dem Fenster daneben (Spalte 29),
 * die Seite mit dem Auge zum Gang, woher Jonas kommt (`look`). Das Feld vor dem Fenster darüber (Spalte 28, Zeile 26)
 * bleibt frei. Die Eiszapfen auf ihren Feldern `z`. Am Eissee drei Fische unter dem Eis: einer
 * zieht im Norden quer (Zeile 10, Spalten 12 bis 27), einer im Süden quer (Zeile 15, Spalten 11 bis 28), einer längs
 * auf der Ostseite (Spalte 24, Zeilen 9 bis 16). Im Kinderzimmer die drei kleinsten Krümel im Nest am Ende (Spalten 25
 * und 26, Zeilen 24 und 25, einer liegt auf dem Fund `K`); das Feld davor (Spalte 25, Zeile 25) bleibt frei, dort
 * steht Jonas bei ihnen
 */
const ZONEN_2_UND_3: readonly EisgrotteWesenPlan[] = [
  { id: 'silberfisch', kind: 'silberfisch', floor: 'klanghalle', at: [28, 27], look: [-1, 0] },
  ...planCells(EISGROTTE_PLACE, 'klanghalle', ZAPFEN).map(([c, r], i): EisgrotteWesenPlan => ({
    id: `zapfen-${i + 1}`,
    kind: ZAPFEN_ARTEN[i] ?? 'zapfen-1',
    floor: 'klanghalle',
    at: [c, r],
    look: [0, 1],
  })),
  { id: 'fisch-nord', kind: 'fisch', floor: 'eissee', at: [12, 10], look: [1, 0], lane: row(10, 12, 27) },
  { id: 'fisch-sued', kind: 'fisch', floor: 'eissee', at: [28, 15], look: [-1, 0], lane: row(15, 11, 28).reverse() },
  { id: 'fisch-ost', kind: 'fisch', floor: 'eissee', at: [24, 9], look: [0, 1], lane: column(24, 9, 16) },
  { id: 'kruemel-winzig-1', kind: 'kruemel', floor: 'eissee', at: [26, 24], look: [-1, 0] },
  { id: 'kruemel-winzig-2', kind: 'kruemel', floor: 'eissee', at: [26, 25], look: [-1, 0] },
  { id: 'kruemel-winzig-3', kind: 'kruemel', floor: 'eissee', at: [25, 24], look: [0, 1] },
];

/** Alle Wesen der Eisgrotte im Plan: die Krümel-Familie im Eisgang, seit Schritt c die der Halle und des Sees */
export const EISGROTTE_ALLE_WESEN: readonly EisgrotteWesenPlan[] = [...EISGROTTE_WESEN_PLAN, ...ZONEN_2_UND_3];

/**
 * Größe eines Krümels nach seiner Kennung: die Großen, ein mittlerer, die Kleinen, seit Schritt c die winzigen im
 * Kinderzimmer (Anteil der vollen Größe)
 */
export function kruemelSize(id: string): number {
  if (id.endsWith('gross')) return 1;
  if (id.endsWith('mittel')) return 0.88;
  if (id.includes('winzig')) return 0.52;
  return 0.72;
}

/** Die Wesen der gebauten Eisgrotte auf der Karte (ohne Innenraum keine; nur in gebauten Zonen; je Welt einmal) */
export const eisgrotteWesenOf = (world: World): readonly BeingPlan[] =>
  beingsOnPlan(world, 'eisgrotte', EISGROTTE_PLACE, EISGROTTE_BUILT, EISGROTTE_ALLE_WESEN);

/** Die Wesen der Eisgrotte für die neutralen Regeln (`withBeings`) und das Bild */
export const EISGROTTE_WESEN: Beings = {
  pack: 'eisgrotte',
  realm: 'eisgrotte',
  kinds: EISGROTTE_ARTEN,
  of: eisgrotteWesenOf,
};
