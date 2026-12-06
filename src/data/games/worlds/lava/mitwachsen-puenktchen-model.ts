// Modell von Pünktchen, dem Salamander der Lava-Welt, nur im Welt-Paket der Lava-Welt (Teile wie in `front.ts`: vorn,
// rechts, unten, Länge, Breite, Höhe, Farbe, oben). Nach dem Plan docs/games/lavawelt.md (Teil E, Aufgabe 5): rundlich
// wie eine Bohne, aber auf den ersten Blick ein Salamander, dunkel schokobraun, fünf runde orange leuchtende Punkte
// entlang des Rückens, kurzer dicker Schwanz, vier Stummelbeine, große Augen mit Glanzpunkt, ein kleines Lächeln, keine
// Zähne. Leuchten (`halo`) nur an den kompakten Punkten. Seit #125 (Boden damals schokobraun wie er, seit #137
// dunkler Basalt) mit hellem Bauch in Creme, der seitlich unter dem Körper und als Kinnfleck vorn zu sehen ist: so hebt
// er sich vom Boden ab. Die Grundform `PUNKT_MODEL` ist der Umriss von „Noch nicht“ (`WorldPack.outlines`), fein ist
// `PUNKT_FINE`. Dazu der warme Stein, auf dem er am Bett sitzt, und die Teile der Plattenreihe am Vorfeld (dunkle Basaltplatten, Glut nur gedämpft in den Fugen).
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Pünktchen)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';

const BROWN = '#6b4632';
const BROWN_TOP = '#7a5440';
/** Heller Bauch und Kinn in Creme (#125): auf schokobraunem Boden gut zu sehen, leuchtet nicht */
export const BELLY = '#f0d6a4';
const SMILE = '#3a2418';
const EYE = '#2a1c14';
/** Seine fünf Punkte: warmes Orange (Glut der Lava-Welt) */
export const DOT = '#ffa53a';
/** Glanz der Punkte, wenn sie aufleuchten (Vanille) */
export const DOT_LIT = '#ffd98a';

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Lage der fünf Punkte auf dem Rücken (vorn, von hinten nach vorn), oben auf dem Körper (`DOT_Z`) */
export const DOTS_F = [-0.27, -0.16, -0.05, 0.06, 0.17] as const;
export const DOT_Z = 0.3;
export const DOT_SIZE = 0.08;

/** Grundform: Pünktchen steht (vorn ist +x) */
export const PUNKT_MODEL: readonly Part[] = [
  ...both([0.12, -0.2, 0, 0.1, 0.08, 0.08, BROWN]), // vier Stummelbeine
  ...both([-0.22, -0.2, 0, 0.1, 0.08, 0.08, BROWN]),
  [-0.3, -0.16, 0.06, 0.56, 0.32, 0.24, BROWN, BROWN_TOP], // runder Körper wie eine Bohne
  [-0.27, -0.17, 0.05, 0.5, 0.34, 0.07, BELLY], // heller Bauch, seitlich unter dem Körper zu sehen
  [0.22, -0.15, 0.08, 0.24, 0.3, 0.22, BROWN, BROWN_TOP], // runder Kopf
  ...eyes(0.46, 0.15, 0.17, 0.06, 0.07, 0.03, EYE), // große Augen mit Glanzpunkt
  [0.45, -0.04, 0.12, 0.015, 0.08, 0.015, SMILE], // kleines Lächeln, ohne Zähne
  [0.455, -0.08, 0.085, 0.012, 0.16, 0.025, BELLY], // heller Kinnfleck
  [-0.44, -0.09, 0.08, 0.14, 0.18, 0.13, BROWN, BROWN_TOP], // kurzer dicker Schwanz
  [-0.54, -0.06, 0.09, 0.1, 0.12, 0.09, BROWN, BROWN_TOP],
  ...DOTS_F.map((f): Part => [f, -DOT_SIZE / 2, DOT_Z, DOT_SIZE, DOT_SIZE, 0.03, DOT]), // fünf Punkte
];

/**
 * Als Hüter am Bett (#125 Aufgabe 5, Begegnung D) sitzt er so viel größer auf seinem warmen Stein, tags und zur guten
 * Nacht, damit man ihn auf dem dunklen Boden neben der großen Glitzi sieht
 */
export const KEEPER = 1.35;
/** Ein Modell `k`-mal so groß (um seinen Fußpunkt) */
export const grow = (parts: readonly Part[], k: number): Part[] =>
  parts.map(([f, r, z, w, d, h, ...rest]): Part => [f * k, r * k, z * k, w * k, d * k, h * k, ...rest]);

/** Feinheit: glatte, glänzende Haut (Lack), die Punkte leuchten weich */
const BY: Dress = { [BROWN]: { skin: 'lack' }, [BROWN_TOP]: { skin: 'lack' }, [DOT]: { halo: true } };
export const PUNKT_FINE: readonly Part[] = dress(PUNKT_MODEL, BY);

/** Ein Punkt, der aufleuchtet (nachts im Gras neben dem Bett, am warmen Stein über seinem Rücken): leuchtet weich */
export const DOT_PARTS: readonly Part[] = dress(
  [[-DOT_SIZE / 2, -DOT_SIZE / 2, 0, DOT_SIZE, DOT_SIZE, 0.04, DOT_LIT]],
  { [DOT_LIT]: { halo: true } },
);

/** Ein Punkt, der ausgegangen ist (Gute Nacht): dunkel wie der Rücken, nur ein Hauch heller */
export const DOT_OUT = '#8a5a3e';
/**
 * Pünktchen eingerollt zur guten Nacht (Aufgabe 10): rund wie eine Kugel, der Kopf am Bauch, die Augen zu (zwei
 * schmale Striche), der Schwanz vorn herumgelegt; von seinen fünf Punkten leuchten noch `lit` (die hinteren zuerst
 * aus, so zählt es fünf, vier, drei, zwei, eins), die anderen sind aus
 */
const CURLED = new Map<number, readonly Part[]>();
export function curledParts(lit: number): readonly Part[] {
  const n = Math.max(0, Math.min(DOTS_F.length, Math.round(lit)));
  let parts = CURLED.get(n);
  if (!parts) {
    const curl: Part[] = [
      [-0.24, -0.2, 0, 0.44, 0.4, 0.22, BROWN, BROWN_TOP], // runder Rücken
      [0.12, -0.16, 0.02, 0.2, 0.28, 0.16, BROWN, BROWN_TOP], // Kopf am Bauch
      ...both([0.31, -0.11, 0.11, 0.015, 0.06, 0.012, EYE]), // Augen zu
      [-0.2, 0.2, 0.02, 0.4, 0.1, 0.1, BROWN, BROWN_TOP], // Schwanz vorn herumgelegt
      [0.2, 0.12, 0.02, 0.1, 0.1, 0.08, BROWN, BROWN_TOP],
      ...[-0.18, -0.09, 0, 0.09, 0.18].map((f, i): Part => [
        f - DOT_SIZE / 2,
        -DOT_SIZE / 2,
        0.22,
        DOT_SIZE,
        DOT_SIZE,
        0.025,
        i < n ? DOT : DOT_OUT,
      ]),
    ];
    CURLED.set(n, (parts = dress(curl, BY)));
  }
  return parts;
}

const STONE = '#4d3f38';
const STONE_TOP = '#6a564a';
const WARM = '#c98a52'; // warmer Schimmer am Rand, gedämpft (der Stein ist Sitz, keine Glut)
/** Der warme Stein, auf dem Pünktchen am Bett sitzt: flach, rund, dunkel, mit warmem Rand */
export const STONE_PARTS: readonly Part[] = dress(
  [
    [-0.34, -0.3, 0, 0.68, 0.6, 0.08, STONE, STONE_TOP],
    [-0.28, -0.36, 0, 0.56, 0.72, 0.07, STONE, STONE_TOP],
    [-0.3, -0.26, 0.08, 0.6, 0.52, 0.015, WARM],
  ],
  { [STONE]: {}, [STONE_TOP]: {} }, // Stein ohne Muster wie der Klangstein,
);

const BASALT = '#3b3a40';
const BASALT_TOP = '#4c4a52';
/** Glut in den Fugen zwischen den Platten: nur gedämpft, nie hell (Begehbares glüht nie offen) */
export const SEAM = '#a8612e';
/** Eine Basaltplatte der Plattenreihe: flach, dunkel, etwas kleiner als das Feld (die Fuge sieht man ringsum) */
export const PLATE_PARTS: readonly Part[] = dress([[-0.42, -0.42, 0, 0.84, 0.84, 0.06, BASALT, BASALT_TOP]], {
  [BASALT]: {}, // Stein ohne Muster
  [BASALT_TOP]: {},
});
/** Fuge zwischen zwei Platten: ein schmaler, gedämpft glimmender Streifen quer zur Reihe */
export const SEAM_PARTS: readonly Part[] = [[-0.05, -0.38, 0, 0.1, 0.76, 0.02, SEAM]];
