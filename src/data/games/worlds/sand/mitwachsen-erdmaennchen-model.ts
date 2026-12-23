// Modelle der Öffnung der Wüste (#217 Aufgabe 10, Entwurf „Wie kommen wir hin? Das Öffnen“ und „Der Bote: die
// Erdmännchen-Familie“), nur im Paket der Wüste (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe,
// oben; eigene Voxel-Grafik, fein): die drei Erdmännchen (groß, mittel, klein; sandfarben mit dunklen Augenflecken) in
// drei Haltungen, aufrecht im „Männchen“ (`ERD_UP`, auch ihr Umriss in „Noch nicht“), beim Buddeln auf allen vieren
// (`ERD_DIG`) und eingerollt im Schlaf (`ERD_CURL`); die Sandrose, das stumme Zeichen der Nacht auf der Bettdecke; der
// runde Sandhügel, aus dem sie morgens ploppen, und die Sandwölkchen beim Buddeln; am Sandsteinbogen die drei Sandlöcher,
// die Kanne (aus Ton mit goldenem Henkel und Rand: Hier tut das Kind etwas) mit dem Wasserbogen und der goldene Rand der
// trockenen Mulde, solange das Kind gießen kann. Kein Rot, Gold nur an Kanne und Mulde; alles rund, nichts Spitzes.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Öffnung)

import { eyes, type Part } from '../../../../lib/games/front';
import { dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';

/** Farben der Öffnung der Wüste (eine Quelle für Modelle und Tests) */
export const ERD_COLORS = {
  fur: '#d8b98a', // sandfarben
  furTop: '#e2c79c',
  deep: '#b8966a', // Pfoten, Ohren, Schwanzspitze
  light: '#f2e2c2', // heller Bauch und Schnauze
  patch: '#5a4636', // dunkle Augenflecken
  eye: '#2b2420',
  nose: '#3a2e28',
  rose: '#e4c49a', // Sandrose: sandfarben …
  roseTop: '#f4e2c2', // … mit hellem Glanz
  roseDeep: '#cfa877',
  roseShine: '#fff4dc', // der helle Glanz in der Mitte schimmert sanft (`halo`), so sieht man sie auch nachts
  mound: '#e8d3a0', // Sandhügel und Wölkchen: heller Sand
  moundTop: '#f2e2b8',
  moundDeep: '#d8bf88',
  hole: '#a8865a', // Sandloch: dunkler Sand
  holeDeep: '#7e6040',
  clay: '#c98a5a', // Kanne aus Ton
  clayTop: '#d89c6c',
  water: '#7fc8ff', // Wasser wie in der Mulde des Sandtors
  waterTop: '#b8e2ff',
} as const;
const C = ERD_COLORS;
const FELL = { skin: 'fell' } as const;
/** Feinheit: Fell auf den Erdmännchen; Sand, Ton und Wasser glatt; das Aktionsgold glatt */
const ERD_DRESS: Dress = { [C.fur]: FELL, [C.furTop]: FELL, [C.deep]: FELL };

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Kopf eines Erdmännchens, Unterkante `z`, Vorderkante bei `front`: Augenflecken, Augen, Schnauze, Nase, Ohren */
function head(back: number, z: number): Part[] {
  const L = 0.11;
  const front = back + L;
  return [
    [back, -0.055, z, L, 0.11, 0.11, C.fur, C.furTop],
    [front, -0.03, z + 0.015, 0.05, 0.06, 0.045, C.light, C.light], // Schnauze
    [front + 0.05, -0.015, z + 0.04, 0.006, 0.03, 0.02, C.nose], // Nase
    ...both([front, 0.008, z + 0.05, 0.004, 0.04, 0.045, C.patch]), // dunkle Augenflecken vorn …
    ...both([front - 0.05, 0.055, z + 0.05, 0.04, 0.004, 0.045, C.patch]), // … und an den Seiten
    ...eyes(front + 0.005, 0.06, z + 0.062, 0.022, 0.026, 0.016, C.eye),
    ...both([back + 0.02, 0.05, z + 0.09, 0.03, 0.02, 0.03, C.deep]), // kleine runde Ohren
  ];
}

/** Aufrecht im „Männchen“: auf den Hinterbeinen, die Vorderpfoten vor der Brust, der Schwanz stützt hinten */
const UP: readonly Part[] = [
  ...both([-0.01, 0.0, 0, 0.09, 0.05, 0.03, C.deep]), // Füße
  [-0.09, -0.08, 0.02, 0.16, 0.16, 0.12, C.fur, C.furTop], // Hinterteil
  [-0.065, -0.065, 0.14, 0.12, 0.13, 0.22, C.fur, C.furTop], // Körper
  [0.055, -0.045, 0.1, 0.006, 0.09, 0.24, C.light], // heller Bauch
  ...both([0.055, 0.0, 0.26, 0.04, 0.03, 0.06, C.deep]), // Vorderpfoten vor der Brust
  ...head(-0.06, 0.36),
  [-0.2, -0.015, 0, 0.12, 0.03, 0.03, C.fur, C.furTop], // Schwanz, flach nach hinten …
  [-0.22, -0.015, 0, 0.03, 0.03, 0.03, C.deep], // … mit dunkler Spitze
];

/** Auf allen vieren beim Buddeln: Kopf tief, Hinterteil hoch, die Vorderpfoten im Sand */
const DIG: readonly Part[] = [
  ...both([0.1, 0.02, 0, 0.05, 0.04, 0.06, C.deep]), // Vorderpfoten
  ...both([-0.12, 0.02, 0, 0.06, 0.05, 0.08, C.deep]), // Hinterbeine
  [-0.16, -0.07, 0.07, 0.28, 0.14, 0.13, C.fur, C.furTop], // Körper
  [-0.12, -0.05, 0.068, 0.2, 0.1, 0.004, C.light], // heller Bauch
  ...head(0.1, 0.04),
  [-0.24, -0.015, 0.16, 0.08, 0.03, 0.03, C.fur, C.furTop], // Schwanz hoch
  [-0.25, -0.015, 0.19, 0.03, 0.03, 0.04, C.deep],
];

/** Eingerollt im Schlaf: ein runder Ball, der Kopf auf den Pfoten, der Schwanz drumherum */
const CURL: readonly Part[] = [
  [-0.12, -0.11, 0, 0.24, 0.22, 0.12, C.fur, C.furTop], // runder Rücken
  [-0.08, -0.08, 0.12, 0.16, 0.16, 0.03, C.fur, C.furTop],
  [0.1, -0.055, 0.0, 0.08, 0.11, 0.08, C.fur, C.furTop], // Kopf vorn auf den Pfoten
  ...both([0.18, 0.012, 0.03, 0.004, 0.035, 0.02, C.patch]), // geschlossene Augen
  [0.18, -0.015, 0.02, 0.03, 0.03, 0.025, C.nose],
  [-0.15, -0.13, 0, 0.26, 0.03, 0.03, C.fur, C.furTop], // Schwanz um den Körper
  [0.09, -0.13, 0, 0.03, 0.03, 0.03, C.deep],
];

/** Ein Modell um `k` verkleinert, von der Mitte und vom Boden aus (die kleineren Erdmännchen) */
export const scaled = (parts: readonly Part[], k: number): Part[] =>
  parts.map(([f, r, z, l, w, h, ...rest]): Part => [f * k, r * k, z * k, l * k, w * k, h * k, ...rest]);

/** Die drei Größen der Familie: groß, mittel, klein (das Modell ist für ein kleines Erdmännchen gebaut) */
export const ERD_SIZES = [1.45, 1.22, 1] as const;
/** Haltungen eines Erdmännchens */
export type ErdPose = 'up' | 'dig' | 'curl';
const fine = (p: readonly Part[]) => dress(p, ERD_DRESS);

/** Aufrecht (Grundform): ihr Umriss in „Noch nicht“ und ihr Modell unter den Wesen (`SPECIES.erdmaennchen`) */
export const ERD_UP: readonly Part[] = UP;
export const ERD_DIG: readonly Part[] = DIG;
export const ERD_CURL: readonly Part[] = CURL;
/** Fein, für die Arten des Kerns (`WorldPack.models`) */
export const ERD_FINE: readonly Part[] = fine(UP);
/** Je Haltung und Größe das feine Modell (Index wie `ERD_SIZES`) */
export const ERD_MODELS: Readonly<Record<ErdPose, readonly (readonly Part[])[]>> = {
  up: ERD_SIZES.map((k) => fine(scaled(UP, k))),
  dig: ERD_SIZES.map((k) => fine(scaled(DIG, k))),
  curl: ERD_SIZES.map((k) => fine(scaled(CURL, k))),
};

/** Die Sandrose auf der Bettdecke: drei Lagen runder Blättchen aus Sand (stumm, liegt flach); den Glanz trägt `SANDROSE_FINE` */
export const SANDROSE: readonly Part[] = [
  [-0.12, -0.12, 0, 0.24, 0.24, 0.03, C.roseDeep, C.rose],
  ...(
    [
      [0.06, 0],
      [0, 0.06],
      [-0.06, 0],
      [0, -0.06],
    ] as const
  ).map(([df, dr]): Part => [df - 0.07, dr - 0.07, 0.03, 0.14, 0.14, 0.04, C.rose, C.roseTop]),
  [-0.06, -0.06, 0.07, 0.12, 0.12, 0.04, C.rose, C.roseTop],
];
/** Die Sandrose, fein: in der Mitte ein heller Glanz, der sanft schimmert (`halo`, kompakt), sonst glatt */
export const SANDROSE_FINE: readonly Part[] = [
  ...SANDROSE,
  ...dress([[-0.03, -0.03, 0.11, 0.06, 0.06, 0.03, C.roseShine, C.roseShine]], { [C.roseShine]: { halo: true } }),
];

/**
 * Der runde Sandhügel neben dem Bett, `q` 1 ganz, kleiner beim Buddeln: drei Lagen, jede aus zwei gekreuzten Quadern
 * (acht Ecken, rund wie die Ballonräder des Seglers)
 */
export function moundParts(q: number): Part[] {
  const k = Math.max(0.15, q);
  const layer = (r: number, z: number, h: number, top: string): Part[] => [
    [-r * k, -0.72 * r * k, z * k, 2 * r * k, 1.44 * r * k, h * k, C.moundDeep, top],
    [-0.72 * r * k, -r * k, z * k, 1.44 * r * k, 2 * r * k, h * k, C.moundDeep, top],
  ];
  return [...layer(0.62, 0, 0.12, C.mound), ...layer(0.48, 0.12, 0.12, C.mound), ...layer(0.3, 0.24, 0.1, C.moundTop)];
}

/** Ein Sandwölkchen beim Buddeln, Größe `k` */
export const puffParts = (k: number): Part[] => [
  [-0.1 * k, -0.1 * k, 0, 0.2 * k, 0.2 * k, 0.16 * k, C.mound, C.moundTop],
  [-0.06 * k, -0.06 * k, 0.16 * k, 0.12 * k, 0.12 * k, 0.07 * k, C.moundTop, C.moundTop],
];

/** Ein Sandloch am Sandsteinbogen: ein flacher Ring aus dunklem Sand um ein Loch */
export const HOLE: readonly Part[] = [
  [-0.2, -0.2, 0, 0.4, 0.4, 0.03, C.hole, C.mound],
  [-0.12, -0.12, 0.03, 0.24, 0.24, 0.004, C.holeDeep, C.holeDeep],
];

/** Die Kanne aus Ton mit goldenem Henkel und Rand (Aktion: das Kind gießt), Tülle nach vorn */
export const KANNE: readonly Part[] = [
  [-0.09, -0.08, 0, 0.18, 0.16, 0.16, C.clay, C.clayTop],
  [-0.1, -0.09, 0.15, 0.2, 0.18, 0.03, GOLD.side, GOLD.top], // goldener Rand
  [-0.15, -0.02, 0.05, 0.06, 0.04, 0.12, GOLD.side, GOLD.top], // goldener Henkel hinten
  [0.09, -0.025, 0.08, 0.12, 0.05, 0.04, C.clay, C.clayTop], // Tülle schräg nach vorn …
  [0.2, -0.03, 0.11, 0.04, 0.06, 0.03, C.clay, C.clayTop],
];

/** Ein Tropfen Wasser im Bogen von der Tülle in die Mulde */
export const DROP: readonly Part[] = [[-0.035, -0.035, 0, 0.07, 0.07, 0.07, C.water, C.waterTop]];

/** Goldener Rand vor der trockenen Mulde, solange das Kind gießen kann (Aktion), flach auf dem Boden */
export const MULDE_GOLD: readonly Part[] = [
  [-0.32, -0.32, 0, 0.64, 0.06, 0.02, GOLD.side, GOLD.top],
  [-0.32, 0.26, 0, 0.64, 0.06, 0.02, GOLD.side, GOLD.top],
  [-0.32, -0.26, 0, 0.06, 0.52, 0.02, GOLD.side, GOLD.top],
  [0.26, -0.26, 0, 0.06, 0.52, 0.02, GOLD.side, GOLD.top],
];
