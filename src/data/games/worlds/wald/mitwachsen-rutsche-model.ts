// Modell und Farben der Baumrutsche am Riesenbaum der Wald-Welt (#168 Aufgabe C4), nur im Welt-Paket der Wald-Welt
// (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): die runde
// Moosmatte, auf der das Kind hinabgleitet (zwei gekreuzte flache Polster aus Moos, obenauf ein helles Blatt), mit dem
// Kind darauf sitzend (`mattParts`); Glitzi sitzt rechts neben ihm auf der Matte (`MATT_SPARE`). Bis zur ersten Fahrt hat
// die Matte einen goldenen Rand, wie der Korb des Seilzugs. Farben der Rinne (Holz, die Wangen etwas dunkler), der
// Pfosten (Rinde wie der Stamm) und des Laubkissens am Fuß (Laub in Grün, dazwischen ein paar goldene Blätter). Kein Rot,
// keine Spitzen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Baumrutsche)

import type { Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';

export const RUTSCHE_COLORS = {
  chute: ['#a77d4f', '#c79b66'], // Boden der Rinne: helles, glattes Holz
  rail: ['#8a6a45', '#a77d4f'], // Wangen der Rinne: etwas dunkleres Holz
  post: ['#6b4a2b', '#7d5836'], // Pfosten: Rinde wie der Stamm des Riesenbaums
  board: ['#9a7448', '#b88d5a'], // Startbrett: Holz wie das Baumhaus
  moss: ['#5d8f3a', '#7aad4c'], // Moosmatte
  leaf: ['#9fcf6a', '#b9e08a'], // helles Blatt obenauf
  cushion: ['#4f8f3a', '#6aab48'], // Laubkissen am Fuß: grünes Laub
  fallen: ['#d9a441', '#e7bb5c'], // ein paar goldene Blätter im Kissen (wie die Blätterdecke des Betts)
} as const;

/** Feinheit: Holz an Rinne und Brett, Rinde an den Pfosten, Moos und Laub weich */
export const RUTSCHE_DRESS: Dress = {
  [RUTSCHE_COLORS.chute[0]]: { skin: 'holz' },
  [RUTSCHE_COLORS.rail[0]]: { skin: 'holz' },
  [RUTSCHE_COLORS.board[0]]: { skin: 'holz' },
  [RUTSCHE_COLORS.post[0]]: { skin: 'rinde' },
  [RUTSCHE_COLORS.moss[0]]: { skin: 'fell' },
  [RUTSCHE_COLORS.cushion[0]]: { skin: 'blatt' },
};

/** Dicke der Matte: Sie liegt auf der Rinne, das Kind sitzt darauf */
export const MATT_H = 0.08;

/**
 * Die Moosmatte, ihre Unterseite bei 0: zwei gekreuzte flache Polster aus Moos (bis zur ersten Fahrt mit goldenem Rand,
 * `gold`), obenauf ein helles Blatt; mit dem Kind darauf (`rider`, sitzend: ohne Beine, etwas tiefer)
 */
export function mattParts(k: { gold?: boolean; rider?: boolean }): Part[] {
  const [side, top]: readonly [string, string] = k.gold ? [GOLD.side, GOLD.top] : RUTSCHE_COLORS.moss;
  const pads: Part[] = [
    [-0.36, -0.28, 0, 0.72, 0.56, MATT_H, side, top],
    [-0.28, -0.36, 0, 0.56, 0.72, MATT_H, side, top],
  ];
  return [
    ...(k.gold ? pads : dress(pads, RUTSCHE_DRESS)),
    ...dress([[-0.24, -0.24, MATT_H, 0.48, 0.48, 0.02, ...RUTSCHE_COLORS.moss]], RUTSCHE_DRESS),
    [-0.16, -0.08, MATT_H + 0.02, 0.32, 0.16, 0.01, ...RUTSCHE_COLORS.leaf],
    ...(k.rider
      ? figureParts(LOOK)
          .slice(FIGURE_LEGS)
          .map(([f, r, z, ...rest]): Part => [f - 0.02, r, z - 0.12 + MATT_H, ...rest])
      : []),
  ];
}

/** Glitzi sitzt rechts neben dem Kind auf der Matte (`RideSpec.perch`, `RideBody.spare`): verkleinert */
export const MATT_SPARE = { f: -0.12, r: 0.3, z: MATT_H + 0.02, scale: 0.28 } as const;
