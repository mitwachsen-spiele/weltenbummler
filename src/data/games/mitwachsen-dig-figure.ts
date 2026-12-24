// Die Figur kniet und buddelt mit den Händen (Wüstenwelt, Buddelstellen, #217 Aufgabe 11b): Teile wie die stehende
// Figur (`figureParts` in mitwachsen.ts), nur anders gehalten; gezeichnet vom Kern in 2D und 3D, sobald ein Welt-Paket
// sagt, dass sie buddelt (`View2D.digging`). Eigene Voxel-Grafik.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Buddelstellen)

import type { Part } from '../../lib/games/front';
import { figureParts, hangingArm, type Look } from './mitwachsen';
import { FIGURE_LEGS } from './mitwachsen-fine';

/** So tief kniet die Figur beim Buddeln (Ebenen; `digFigure`); was sie trägt, kommt ebenso tiefer (`kneeled`) */
export const KNEEL = 0.17;
/** Teile der Figur oder dessen, was sie trägt, beim Knien: `KNEEL` tiefer und ein wenig nach vorn gebeugt */
export const kneeled = (parts: readonly Part[]): Part[] =>
  parts.map(([f, r, z, ...rest]): Part => [f + 0.03, r, Math.max(0, z - KNEEL), ...rest]);
/** Wie hoch die linke und die rechte Hand je Bild beim Buddeln über dem Sand sind (abwechselnd, `digFigure`) */
const SCOOP: readonly (readonly [number, number])[] = [
  [0, 0.2],
  [0.1, 0.1],
  [0.2, 0],
  [0.1, 0.1],
];
/**
 * Die Figur buddelt mit den Händen (Wüstenwelt, #217 Aufgabe 11b): Sie kniet (die Unterschenkel liegen flach nach
 * hinten, alles darüber `KNEEL` tiefer und etwas nach vorn gebeugt), die hängenden Arme fallen weg, an kurzen Oberarmen
 * greifen die Unterarme nach vorn hinunter, die Hände schaufeln abwechselnd im Sand (`frame` 0 … 3)
 */
export const digFigure = (l: Look, frame: number): Part[] => {
  const all = figureParts(l);
  const [left, right] = SCOOP[((frame % 4) + 4) % 4]!;
  const legs: Part[] = all.slice(0, 2).flatMap(([f, r, , , w, , ...rest]): Part[] => [
    [f - 0.26, r, 0, 0.36, w, 0.12, ...rest], // Unterschenkel flach nach hinten
    [f + 0.02, r, 0.1, 0.14, w, 0.1, ...rest], // Oberschenkel bis zur Hüfte
  ]);
  const feet: Part[] = all
    .slice(2, 4)
    .map(([f, r, , , w, , ...rest]): Part => [f - 0.34, r, 0, 0.08, w, 0.08, ...rest]); // Schuhspitzen hinten
  const upper = kneeled(all.slice(FIGURE_LEGS).filter((p) => !hangingArm(p)));
  const arm = (r: number, lift: number): Part[] => [
    [0.0, r, 0.33, 0.16, 0.08, 0.1, l.sleeve], // Oberarm nach vorn
    [0.13, r, lift + 0.06, 0.08, 0.08, 0.37 - lift - 0.06, l.sleeve], // Unterarm hinunter in den Sand
    [0.15, r - 0.005, lift, 0.11, 0.09, 0.07, l.skin], // Hand
  ];
  return [...legs, ...feet, ...upper, ...arm(-0.28, left), ...arm(0.2, right)];
};
