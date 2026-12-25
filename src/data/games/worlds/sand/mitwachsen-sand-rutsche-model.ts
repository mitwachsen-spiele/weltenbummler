// Modell und Farben der Dünenrutsche der Wüstenwelt (#217 Aufgabe 6), nur im Welt-Paket der Wüste (Teile wie in
// `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): die runde
// Palmblatt-Schale, in der das Kind hinabgleitet (ein großes Palmblatt, zur Schale gebogen: flacher Boden mit hellen
// Rippen, ringsum ein niedriger Rand aus Blatt, vorn die Spitze leicht hochgebogen, hinten der Stiel aus Palmholz), mit
// dem Kind darin sitzend (`schaleParts`); Glitzi sitzt vorn rechts auf dem Rand neben der Spitze (`SCHALE_SPARE`). Bis zur ersten
// Fahrt hat die Schale einen goldenen Rand (Aktion, wie die Matte der Baumrutsche). Farben der Rinne (heller, glatter
// Sand mit feinen Riffeln, ohne Mittellinie, zwei weiche Sandwälle), des Sands unter ihr, der Sandsteinplatte des
// Startplatzes, des Sandkissens am Fuß und der Körner, die hinter der Schale rieseln. Kein Rot, keine Spitzen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Dünenrutsche)

import type { Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';

export const DUENEN_COLORS = {
  leaf: ['#4f8f3a', '#6aae4c'], // Palmblatt der Schale: Grün wie die Wedel der Oase
  rib: ['#8fc463', '#a9d77c'], // helle Rippen des Blatts
  stalk: ['#b08a5a', '#c9a36e'], // Stiel aus Palmholz
  bed: ['#d8bd80', '#f0dfae'], // Boden der Rinne: heller, glatter Sand
  ripple: ['#e2cb93', '#ebd8a5'], // feine Riffeln quer über den Boden, kaum dunkler als der Boden (keine Mittellinie)
  wall: ['#d2b574', '#e7d099'], // zwei weiche Sandwälle an den Seiten
  fill: ['#d4bd7d', '#e3cf95'], // Sand unter der Rinne, wie der Boden der Wüste
  slab: ['#b8a68a', '#cdbd9f'], // Sandsteinplatte des Startplatzes (wie die Treppe und der Brunnen)
  cushion: ['#e4cc96', '#f3e3b6'], // Sandkissen am Fuß: lockerer, heller Sand
  grain: ['#c99a5e', '#e2bc86', '#f6e6c0'], // Körner, die hinter der Schale rieseln und am Fuß stieben
} as const;

/** Feinheit: Blatt an der Schale, Holz am Stiel */
export const DUENEN_DRESS: Dress = {
  [DUENEN_COLORS.leaf[0]]: { skin: 'blatt' },
  [DUENEN_COLORS.stalk[0]]: { skin: 'holz' },
};

/** Höhe des Bodens der Schale: Das Kind sitzt darauf */
export const SCHALE_H = 0.06;

/**
 * Die Palmblatt-Schale, ihre Unterseite bei 0, die Spitze vorn (in Fahrtrichtung): Boden aus zwei gekreuzten flachen
 * Blattstücken mit hellen Rippen, ringsum ein niedriger Rand aus Blatt (bis zur ersten Fahrt golden, `gold`), vorn die
 * Spitze leicht hochgebogen, hinten der Stiel; mit dem Kind darin (`rider`, sitzend: ohne Beine, etwas tiefer)
 */
export function schaleParts(k: { gold?: boolean; rider?: boolean }): Part[] {
  const { leaf, rib, stalk } = DUENEN_COLORS;
  const [rs, rt]: readonly [string, string] = k.gold ? [GOLD.side, GOLD.top] : leaf;
  const floor: Part[] = [
    [-0.36, -0.27, 0, 0.72, 0.54, SCHALE_H, ...leaf],
    [-0.27, -0.36, 0, 0.54, 0.72, SCHALE_H, ...leaf],
  ];
  const rim: Part[] = [
    [-0.3, -0.4, SCHALE_H, 0.58, 0.08, 0.1, rs, rt], // links
    [-0.3, 0.32, SCHALE_H, 0.58, 0.08, 0.1, rs, rt], // rechts
    [-0.42, -0.28, SCHALE_H, 0.08, 0.56, 0.14, rs, rt], // hinten, etwas höher (Lehne)
    [0.3, -0.26, SCHALE_H, 0.08, 0.52, 0.07, rs, rt], // vorn niedrig
    [0.36, -0.08, SCHALE_H, 0.1, 0.16, 0.12, rs, rt], // die Spitze, leicht hochgebogen
  ];
  const ribs: Part[] = [
    [-0.34, -0.01, SCHALE_H, 0.68, 0.02, 0.008, ...rib], // Mittelrippe des Blatts
    [-0.2, -0.22, SCHALE_H, 0.02, 0.44, 0.008, ...rib],
    [0.08, -0.2, SCHALE_H, 0.02, 0.4, 0.008, ...rib],
  ];
  const stem: Part[] = [[-0.56, -0.04, 0.03, 0.16, 0.08, 0.05, ...stalk]];
  return [
    ...dress(floor, DUENEN_DRESS),
    ...(k.gold ? rim : dress(rim, DUENEN_DRESS)),
    ...ribs,
    ...dress(stem, DUENEN_DRESS),
    ...(k.rider
      ? figureParts(LOOK)
          .slice(FIGURE_LEGS)
          .map(([f, r, z, ...rest]): Part => [f - 0.04, r, z - 0.12 + SCHALE_H, ...rest])
      : []),
  ];
}

/**
 * Glitzi sitzt vorn rechts auf der Ecke des Rands, wo der vordere und der rechte Rand sich treffen, neben der
 * hochgebogenen Spitze (`RideSpec.perch`, `RideBody.spare`): verkleinert, vor dem Kind und ein Stück neben ihm, so ragt
 * er von vorn, von der Seite und von hinten aus dem Umriss des Kinds heraus und über den Rand der Schale (im Bild
 * nachgemessen: neben dem Kind saß er in dessen Schatten, von vorn verdeckt). Seit dem Review der Wüste (#217: „Glitzi
 * braucht einen sichtbaren Platz in der Schale, zum Beispiel vorn auf dem Rand“) ein Stück weiter vorn auf dem Rand und
 * etwas größer (vorher f 0,22, Größe 0,4); weiter vorn oder mitten auf den vorderen Rand geht nicht: Dort ragte er weit
 * über die Spitze hinaus und von hinten nicht mehr neben dem Kind hervor (Test in mitwachsen-ride-pillion.test.ts)
 */
export const SCHALE_SPARE = { f: 0.27, r: 0.24, z: SCHALE_H + 0.1, scale: 0.42 } as const;

/** Ein Sandkorn, das hinter der Schale rieselt (Teile um seine Mitte, unten bei 0) */
export const grainParts = (color: string): Part[] => [[-0.035, -0.035, 0, 0.07, 0.07, 0.06, color, color]];
