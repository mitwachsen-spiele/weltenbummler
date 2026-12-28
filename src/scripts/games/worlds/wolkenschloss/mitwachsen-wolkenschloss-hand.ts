// Die Federn des Wolkenschlosses in der Hand (#255 X5d, `State.thing`; der Kern trägt sie ein, sobald das Paket ankommt:
// `WorldPack.things`, `addThings` in data/games/mitwachsen-dinge.ts, wie die Zutaten der Glutküche). Hub-Seite „Das
// Wolkenschloss“, Die Geschichte: „Die vier Töne sind als kleine leuchtende Federn im Schloss verstreut … Jonas trägt
// jede Feder zu ihrer Glocke.“ Eine kleine Feder je Ton, in ihrer Farbe (Rosa, blasses Gelb, Lila, Himmelblau), mit
// weißem Kiel, sie leuchtet leise. Gleich für 2D und 3D.
// Wo: in der linken Hand seitlich neben der Figur, aufrecht wie ein kleiner Fächer (wie die Zutaten der Glutküche: vorn
// vor dem Bauch verdeckte der eigene Körper sie über der Schulter). Kein Gold: In der Hand ist nichts eine Aktion.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Zone 4 und die Geschichte (#255 X5d)“)

import type { Fine, Part } from '../../../../lib/games/front';
import type { Thing } from '../../../../data/games/mitwachsen-dinge';
import { FEDER_ARTEN, FEDER_FARBEN, thingOf, type Feder } from './mitwachsen-wolkenschloss-geschichte';

const GLOW: Fine = { halo: true, noShadow: true };
/** Der Kiel jeder Feder: weiß */
export const KIEL = '#fbfaff';

/**
 * Eine Feder in der Hand: der Kiel von der Hand schräg hinauf, darum die Fahne in der Farbe des Tons, oben spitz zulaufend
 * (drei Stufen); die Mitte leuchtet leise. Lage wie die Dinge der Glutküche: rechts an der Hand (`r` bis −0,37)
 */
export function federHand(color: string, light: string): Part[] {
  return [
    [-0.02, -0.42, 0.3, 0.04, 0.05, 0.62, KIEL, KIEL], // der Kiel
    [-0.03, -0.56, 0.42, 0.06, 0.2, 0.18, color, light, undefined, GLOW],
    [-0.03, -0.53, 0.6, 0.06, 0.16, 0.16, color, light, undefined, GLOW],
    [-0.03, -0.49, 0.76, 0.06, 0.1, 0.12, light, light, undefined, GLOW],
  ];
}

/** Alle Federn des Wolkenschlosses je Kennung (`State.thing`, `thingOf` in mitwachsen-wolkenschloss-geschichte.ts) */
export const WOLKENSCHLOSS_THINGS: Readonly<Record<string, Thing>> = Object.fromEntries(
  FEDER_ARTEN.map((f: Feder) => [
    thingOf(f),
    { realm: 'wolkenschloss', parts: federHand(FEDER_FARBEN[f].color, FEDER_FARBEN[f].light) },
  ]),
);
