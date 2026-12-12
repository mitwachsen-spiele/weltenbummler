// Modell der Apfelnester oben auf der Krone des Riesenbaums (#161 Aufgabe B4), nur im Welt-Paket der Wald-Welt (Teile
// wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): ein kleines,
// rundliches Nest aus dunklem Laub mit zwei Zweiglein aus Holz, etwas höher als die Büschel der Krone (sonst steckten
// die Äpfel in einem Büschel), darin drei Äpfel mit Stiel nebeneinander, je Nest zwei in seiner Farbe und einer in der
// anderen (rot und grün, Farben aus src/data/games/mitwachsen-apfel.ts, wie im Korb der Figur). Leer liegt nur das Nest da. Keine
// Spitzen, nichts leuchtet, kein Gold (die Äpfel sind keine Aktion, man geht einfach darüber).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Äpfel auf der Krone)

import type { Fine, Part } from '../../../../lib/games/front';
import { apple } from '../../mitwachsen-apfel';

const BLATT: Fine = { skin: 'blatt' };
const HOLZ: Fine = { skin: 'holz' };

/** Farben des Nests: Laub (dunkler als die Krone, so hebt es sich ab), Zweiglein aus Holz */
export const NEST_COLORS = {
  leaf: ['#2b6e30', '#3d8a3a'],
  twig: ['#6b4a2b', '#7d5836'],
} as const;

/** Höhe des Nests über der Oberseite der Krone: etwas über den Büscheln (`TUFT` 0,25), die Äpfel liegen obenauf */
export const NEST_H = 0.28;
/** Kantenlänge eines Apfels */
export const APPLE = 0.21;
/** Halbe Breite des Nests: Es bleibt in seinem Feld */
const HW = 0.34;

/**
 * Teile eines Apfelnests: voll (`full`) mit drei Äpfeln nebeneinander, außen zwei in der Farbe des Nests (`red`: rot, sonst
 * grün), in der Mitte einer in der anderen, der erste mit einem Blatt; leer nur das Nest
 */
export function nestParts(full: boolean, red: boolean): Part[] {
  const [leaf, leafTop] = NEST_COLORS.leaf;
  const [twig, twigTop] = NEST_COLORS.twig;
  const parts: Part[] = [
    [-HW, -HW, 0, 2 * HW, 2 * HW, NEST_H, leaf, leafTop, undefined, BLATT],
    [-HW - 0.06, -0.05, NEST_H - 0.1, 0.06, 0.1, 0.06, twig, twigTop, undefined, HOLZ], // Zweiglein hinten
    [HW, 0.08, NEST_H - 0.12, 0.06, 0.1, 0.06, twig, twigTop, undefined, HOLZ], // … und vorn
  ];
  if (!full) return parts;
  return [
    ...parts,
    // nebeneinander quer zum Blick (in 2D von vorn sieht man alle drei), leicht gegeneinander versetzt; ihre Mitten liegen
    // vor der Mitte des Nests, so malt 2D sie nach ihm (`drawModel` ordnet die Teile nach ihrer Mitte)
    ...apple(-0.06, -0.32, NEST_H, APPLE, red, true),
    ...apple(0, -0.105, NEST_H, APPLE, !red),
    ...apple(-0.08, 0.11, NEST_H, APPLE, red),
  ];
}
