// Modell der Echse im Sand der Wüstenwelt (#217 Review der Wüste, Vorschlag 8 „Kleine Dinge zwischen den Orten“), nur im
// Paket der Wüste (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik,
// fein): ein Sandskink, flach und lang, warmes Orangebraun mit drei dunklen Querbändern auf dem Rücken, heller Bauch,
// vier gespreizte Beinchen, spitze Schnauze, Kugelaugen an den Seiten, ein langer, spitz zulaufender Schwanz, leicht
// geschwungen. Er liegt in der Sonne (`ECHSE`), hebt ab und zu den Kopf (`ECHSE_KOPF`) und gräbt sich ein, wenn die
// Figur nah kommt; dann bleibt ein kleiner Sandbuckel (`echseHuegel`). Kein Gold, nichts Rotes; keine Art der Leiste,
// kein Ton. Etwa ein Feld lang: Kleiner sähe man ihn in Spielhöhe nicht (Review: kleine Tiere sind kopfgroß).
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Echse)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';

/** Farben der Echse und ihres Sandbuckels, je Seite und Oberseite, wo es zwei gibt */
export const ECHSE_COLORS = {
  body: ['#b8702f', '#cf8640'], // warmes Orangebraun: hebt sich vom hellen Sand ab
  band: '#6f3f1c', // dunkle Querbänder auf dem Rücken
  belly: '#efd29c', // heller Bauch und Kehle
  eye: '#2a2630',
  mound: ['#c4ad74', '#d6c287'], // Sandbuckel über der eingegrabenen Echse: Ton des Sands, etwas tiefer (sonst sähe man ihn nicht)
} as const;
const C = ECHSE_COLORS;

/** Größe im Bild: so viel mal die Maße unten (dann gut ein Feld lang) */
export const ECHSE_SCALE = 1.2;
/** Höhe der Echse über dem Boden (Oberkante des Kopfs, gehoben): So tief sinkt sie beim Eingraben */
export const ECHSE_HIGH = 0.16 * ECHSE_SCALE;

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Haut: glatt glänzend wie das Chamäleon (Lack); Bänder, Bauch und Augen ohne Muster */
const SKIN: Dress = { [C.body[0]]: { skin: 'lack' } };

/** Rumpf, Beine und Schwanz; der Kopf kommt dazu, liegend oder gehoben */
const TRUNK: readonly Part[] = [
  // vier gespreizte Beinchen, vorn nach vorn, hinten nach hinten
  ...both([0.08, -0.15, 0, 0.08, 0.06, 0.045, ...C.body]),
  ...both([-0.15, -0.15, 0, 0.08, 0.06, 0.045, ...C.body]),
  [-0.16, -0.08, 0.03, 0.34, 0.16, 0.085, ...C.body], // flacher, langer Rumpf
  [-0.14, -0.07, 0.025, 0.3, 0.14, 0.008, C.belly, C.belly], // heller Bauch
  // drei dunkle Querbänder über den Rücken
  ...[-0.12, -0.02, 0.08].map((f): Part => [f, -0.081, 0.11, 0.045, 0.162, 0.006, C.band, C.band]),
  // langer Schwanz, spitz zulaufend und leicht geschwungen
  [-0.36, -0.055, 0.035, 0.21, 0.11, 0.06, ...C.body],
  [-0.5, -0.025, 0.03, 0.15, 0.075, 0.045, ...C.body],
  [-0.62, 0.0, 0.025, 0.13, 0.05, 0.035, ...C.body],
  [-0.7, 0.025, 0.02, 0.09, 0.03, 0.025, ...C.body],
  [-0.3, -0.056, 0.095, 0.04, 0.112, 0.004, C.band, C.band], // ein Band auch am Schwanzansatz
];

/** Kopf mit Schnauze, Kehle und Augen, `lift` Blöcke gehoben */
const head = (lift: number): Part[] => [
  [0.17, -0.065, 0.035 + lift, 0.13, 0.13, 0.075, ...C.body],
  [0.3, -0.045, 0.035 + lift, 0.07, 0.09, 0.055, ...C.body], // Schnauze
  [0.18, -0.06, 0.03 + lift, 0.18, 0.12, 0.006, C.belly, C.belly], // Kehle
  ...eyes(0.27, 0.065, 0.075 + lift, 0.035, 0.03, 0.025, C.eye),
];

const grow = (parts: readonly Part[]): Part[] =>
  parts.map(([f, r, z, l, w, h, ...rest]): Part => [
    f * ECHSE_SCALE,
    r * ECHSE_SCALE,
    z * ECHSE_SCALE,
    l * ECHSE_SCALE,
    w * ECHSE_SCALE,
    h * ECHSE_SCALE,
    ...rest,
  ]);

/** Die Echse in der Sonne, Kopf flach am Boden */
export const ECHSE: readonly Part[] = dress(grow([...TRUNK, ...head(0)]), SKIN);
/** Die Echse mit gehobenem Kopf (schaut sich um, nie im Takt) */
export const ECHSE_KOPF: readonly Part[] = dress(grow([...TRUNK, ...head(0.035)]), SKIN);

/**
 * Sandbuckel über der Echse, die sich eingräbt (`grown` 0 … 1: wie weit sie schon im Sand ist): rund gestuft aus drei
 * flachen Lagen, unten länglich längs ihres Körpers, nach oben kleiner (kein Brett); ganz eingegraben gut ein halbes
 * Feld lang und knapp 0,1 Blöcke hoch
 */
export function echseHuegel(grown: number): Part[] {
  const g = Math.max(0, Math.min(1, grown));
  if (g <= 0) return [];
  const lay = (l: number, w: number, z: number, h: number): Part[] => [
    [-0.08 - l / 2, -w / 2, z * g, l, w, h * g, ...C.mound],
    [-0.08 - (l * 0.8) / 2, -(w * 1.25) / 2, z * g, l * 0.8, w * 1.25, h * g, ...C.mound], // über Kreuz: rund
  ];
  const k = ECHSE_SCALE;
  return [
    ...lay(0.62 * k, 0.24 * k, 0, 0.035),
    ...lay(0.42 * k, 0.17 * k, 0.035, 0.03),
    ...lay(0.2 * k, 0.1 * k, 0.065, 0.02),
  ];
}
