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
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Tür und Zone 1 (#255 X3b)“)

import type { BeingKind, BeingPlan, Beings } from '../../mitwachsen-inside-wesen';
import { beingsOnPlan, type BeingOnPlan } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { EISGROTTE_PLACE } from './mitwachsen-eisgrotte';
import { EISGROTTE_BUILT } from './mitwachsen-eisgrotte-bau';

/** Die Arten der Wesen in der Eisgrotte (seit Schritt b die Eiskrümel) */
export type EisgrotteArt = 'kruemel';

/**
 * Was jede Art tut (Takte zu 100 ms): Ein Krümel antwortet 2,5 s lang (er rollt einen kleinen Kreis und schläft
 * weiter); das Krümelkind rollt auf seiner Bahn alle 4 bis 7 s ein Feld weiter (langsam, nie im Takt)
 */
export const EISGROTTE_ARTEN: Readonly<Record<EisgrotteArt, BeingKind>> = {
  kruemel: { answer: 25, roll: { every: 40, spread: 30 } },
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

/** Größe eines Krümels nach seiner Kennung: die Großen, ein mittlerer, die Kleinen (Anteil der vollen Größe) */
export function kruemelSize(id: string): number {
  if (id.endsWith('gross')) return 1;
  if (id.endsWith('mittel')) return 0.88;
  return 0.72;
}

/** Die Wesen der gebauten Eisgrotte auf der Karte (ohne Innenraum keine; nur in gebauten Zonen; je Welt einmal) */
export const eisgrotteWesenOf = (world: World): readonly BeingPlan[] =>
  beingsOnPlan(world, 'eisgrotte', EISGROTTE_PLACE, EISGROTTE_BUILT, EISGROTTE_WESEN_PLAN);

/** Die Wesen der Eisgrotte für die neutralen Regeln (`withBeings`) und das Bild */
export const EISGROTTE_WESEN: Beings = {
  pack: 'eisgrotte',
  realm: 'eisgrotte',
  kinds: EISGROTTE_ARTEN,
  of: eisgrotteWesenOf,
};
