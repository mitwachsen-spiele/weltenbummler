// Modell der Dattelbahn, nur im Paket der Wüste (#217 Aufgabe 8; Teile wie in `front.ts`: vorn, rechts, unten, Länge,
// Breite, Höhe, Farbe, oben; eigene Voxel-Grafik nach Skizze 7 des Entwurfs „Wüstenwelt öffnen“): eine kleine Lok in
// Türkis mit rundem Kessel vorn (gestuft rund aus Quadern), kurzem Schornstein mit Cremerand, runder Lampe in Vanille
// und Führerhaus, darüber ein gestreiftes Sonnendach in Creme und Apricot wie das Zelt der Oase; dahinter zwei Bankwagen:
// ringsum geschlossene Wände in Türkis mit Cremeleiste (keine offene Lore), darin eine Bank mit Lehne aus Palmholz, an den
// Ecken Pfosten, oben dasselbe gestreifte Sonnendach. Die Figur sitzt im ersten Bankwagen auf der Bank (dort ist das
// Sonnendach in der Mitte offen, so sieht man Kopf und Schultern); Glitzi sitzt oben auf dem Sonnendach der Lok
// (`BAHN_SPARE`). Seit dem Review der Wüste (#217, Vorschlag 9) kommen die Sonnendächer während der Fahrt des Kinds
// einzeln (`bahnRoof`, `roofless`): Das Bild zeichnet sie dann durchscheinend wie das Zeltdach, so sieht man das Kind
// auch in 3D von schräg oben ganz. Bis zur ersten Fahrt hat der Tritt des ersten Bankwagens einen goldenen Rand (nur dort kann das Kind
// etwas tun: einsteigen). Sonst kein Gold, nichts Rotes. Dazu die Farben des niedrigen Bohlengleises.
// Fein: Lack auf Wänden und Kessel, Holz auf Bank, Pfosten und Bohlen, Metall auf Rädern und Rahmen; die Lampe leuchtet
// (`halo`) während der Fahrt und am Abend.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Dattelbahn)

import type { Fine, Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, fine, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';

/** Farben der Dattelbahn, je Seite und Oberseite, wo es zwei gibt */
export const BAHN_COLORS = {
  body: ['#2f9bb0', '#45b3c6'], // Türkis wie das Wasser der Oase: hebt sich vom Sand ab
  dark: '#23707f', // Kesselfront, Fenster des Führerhauses
  cream: ['#f6ead0', '#fbf5e4'], // Leisten und Bahnen des Sonnendachs (wie das Zelt)
  apricot: ['#d88b5c', '#e39a64'], // Bahnen des Sonnendachs (wie das Zelt), kein Gold
  wood: ['#b08a5a', '#c9a36e'], // Bank, Lehne, Pfosten: helles Palmholz
  wheel: '#3c3f47',
  frame: '#2b2f38',
  hub: '#c9ced8',
  lamp: '#fbe9a6', // Lampe aus: Vanille
  lit: '#fffbe6', // Lampe an
  glow: '#fff3b0',
} as const;

/**
 * Farben des Bohlengleises: Bohlen aus Palmholz quer, zwei niedrige dunklere Holzleisten als Schienen darauf. Die
 * Leisten heben sich stärker von den Bohlen ab (oben 2,64 : 1) als die Fugen, durch die der Sand scheint (höchstens
 * 2,09 : 1 gegen den hellsten Ton des Sandblocks): So liest man Bohlen mit schmalen Fugen, nicht Schwellen mit Lücken
 */
export const BAHN_TRACK = {
  plank: ['#a07a4c', '#bb9462'],
  rail: ['#5c4129', '#704f33'],
} as const;

const HALO: Fine = { halo: true };
const LACK: Fine = { skin: 'lack' };
const HOLZ: Fine = { skin: 'holz' };

/** Länge eines Wagens (die Lok gleich lang): je Wagen ein Feld, mit Lücke */
export const BAHN_CAR = 0.86;
const L = BAHN_CAR;
const HW = 0.34; // halbe Breite
/** Höhe des Sonnendachs (Unterkante) und seine Dicke */
const ROOF_Z = 0.8;
const ROOF_H = 0.05;
/** Oberkante des Sonnendachs der Lok: Dort sitzt Glitzi */
export const ROOF_TOP = ROOF_Z + ROOF_H;
/** Länge des Führerhauses hinten auf der Lok: Darüber liegt ihr Sonnendach, davor der runde Kessel frei */
const CAB = 0.42;
/** Glitzi sitzt oben auf dem Sonnendach der Lok (`RideSpec.perch`, `RideBody.spare`): verkleinert, mitten auf dem Dach */
export const BAHN_SPARE = { f: -L / 2 + CAB / 2, r: 0, z: ROOF_TOP, scale: 0.38 } as const;

/** Teil auf beiden Seiten: wie angegeben und quer gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Räder jedes Wagens, außen je eine helle Nabe, dazu der Rahmen */
const UNDER: readonly Part[] = [
  ...[-0.3, 0.1].flatMap((f) => [
    ...both([f, -HW + 0.02, 0.02, 0.2, 0.08, 0.16, BAHN_COLORS.wheel]),
    ...both([f + 0.06, -HW + 0.014, 0.06, 0.08, 0.006, 0.08, BAHN_COLORS.hub]),
  ]),
  [-L / 2, -HW + 0.04, 0.12, L, 2 * HW - 0.08, 0.06, BAHN_COLORS.frame],
];

/**
 * Gestreiftes Sonnendach: `n` Bahnen quer zur Fahrtrichtung ab `f0` über die Länge `len`, abwechselnd Creme und Apricot,
 * seitlich mit Überstand (längs nicht: Zwischen den Wagen bleibt eine Lücke). `open`: in der Mitte offen (dort schaut die
 * Figur heraus), nur die erste und die letzte Bahn
 */
function sunRoof(open: boolean, f0 = -L / 2, len = L, n = 5): Part[] {
  const w = len / n;
  return Array.from({ length: n }, (_, i): Part | null => {
    if (open && i > 0 && i < n - 1) return null;
    const [side, top] = i % 2 ? BAHN_COLORS.apricot : BAHN_COLORS.cream;
    return [f0 + i * w, -HW - 0.06, ROOF_Z, w, 2 * HW + 0.12, ROOF_H, side, top];
  }).filter((p): p is Part => !!p);
}

/** Vier Pfosten an den Ecken tragen das Sonnendach */
const POSTS: readonly Part[] = [-L / 2 + 0.02, L / 2 - 0.08].flatMap((f) =>
  both([f, -HW, 0.44, 0.06, 0.06, ROOF_Z - 0.44, ...BAHN_COLORS.wood]),
);

/**
 * Lok: Rahmen und Räder, vorn frei der runde Kessel (gestuft rund aus drei Quadern) mit dunkler Front, zwei Cremeringen,
 * Lampe und Schornstein mit Cremekappe, hinten das Führerhaus mit Fenstern und darüber das gestreifte Sonnendach auf vier
 * Pfosten (dort sitzt Glitzi)
 */
const LOCO: readonly Part[] = [
  ...UNDER,
  // Kessel: rund im Querschnitt (eine breite flache, eine schmale hohe Lage), vorn
  [-L / 2 + CAB, -0.2, 0.22, L - CAB, 0.4, 0.26, ...BAHN_COLORS.body],
  [-L / 2 + CAB, -0.14, 0.18, L - CAB, 0.28, 0.36, ...BAHN_COLORS.body],
  [-L / 2 + CAB, -0.24, 0.26, L - CAB, 0.48, 0.16, ...BAHN_COLORS.body],
  [L / 2, -0.14, 0.24, 0.02, 0.28, 0.26, BAHN_COLORS.dark], // Front des Kessels
  [L / 2, -0.2, 0.28, 0.02, 0.4, 0.16, BAHN_COLORS.dark],
  // zwei Cremeringe um den Kessel
  ...[0.06, 0.28].map((f): Part => [f, -0.245, 0.25, 0.04, 0.49, 0.22, ...BAHN_COLORS.cream]),
  // Schornstein vorn: schlank und hoch, mit Cremekappe
  [0.22, -0.07, 0.52, 0.14, 0.14, 0.24, BAHN_COLORS.frame],
  [0.2, -0.1, 0.76, 0.2, 0.2, 0.05, ...BAHN_COLORS.cream],
  // Führerhaus hinten
  [-L / 2, -HW, 0.18, CAB, 2 * HW, 0.48, ...BAHN_COLORS.body],
  ...both([-L / 2 + 0.08, -HW - 0.006, 0.44, CAB - 0.16, 0.012, 0.16, BAHN_COLORS.dark]),
  [-L / 2 - 0.006, -0.18, 0.44, 0.012, 0.36, 0.16, BAHN_COLORS.dark],
  [-L / 2 - 0.01, -HW - 0.01, 0.66, CAB + 0.02, 2 * HW + 0.02, 0.04, ...BAHN_COLORS.cream], // Leiste oben
  ...[-L / 2 + 0.01, -L / 2 + CAB - 0.07].flatMap((f) =>
    both([f, -HW, 0.7, 0.06, 0.06, ROOF_Z - 0.7, ...BAHN_COLORS.wood]),
  ), // Pfosten auf dem Führerhaus
  ...sunRoof(false, -L / 2 - 0.03, CAB + 0.06, 3),
];

/** Die runde Lampe vorn am Kessel (gestuft rund); `lit`: an, mit kleinem Schein davor */
const lamp = (lit: boolean): Part[] => {
  const face = lit ? BAHN_COLORS.lit : BAHN_COLORS.lamp;
  return [
    [0.46, -0.06, 0.4, 0.025, 0.12, 0.08, face],
    [0.46, -0.04, 0.38, 0.025, 0.08, 0.12, face],
    ...(lit ? [fine([0.485, -0.04, 0.4, 0.03, 0.08, 0.08, BAHN_COLORS.glow], HALO)] : []),
  ];
};

/**
 * Bankwagen: ringsum geschlossene Wand in Türkis mit Cremeleiste oben (keine offene Lore), darin eine Bank mit Lehne aus
 * Palmholz (die Lehne hinten, die Sitzfläche davor), Pfosten an den Ecken
 */
const BENCH: readonly Part[] = [
  ...UNDER,
  [-L / 2, -HW, 0.18, L, 2 * HW, 0.26, ...BAHN_COLORS.body],
  [-L / 2 - 0.01, -HW - 0.01, 0.44, L + 0.02, 2 * HW + 0.02, 0.04, ...BAHN_COLORS.cream],
  [-0.08, -HW + 0.06, 0.48, 0.3, 2 * HW - 0.12, 0.05, ...BAHN_COLORS.wood], // Sitzfläche
  [-0.34, -HW + 0.06, 0.48, 0.07, 2 * HW - 0.12, 0.26, ...BAHN_COLORS.wood], // Lehne
  ...POSTS,
];

/** Die Figur sitzt im ersten Bankwagen auf der Bank: ohne Beine, Kopf und Schultern schauen heraus */
const FIGURE: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f - 0.04, r, z + 0.12, ...rest]);

/** Goldener Rand um den Tritt an beiden Seiten des ersten Bankwagens bis zur ersten Fahrt: Hier steigt man ein */
const STEP: readonly Part[] = both([-0.16, -HW - 0.05, 0.1, 0.32, 0.05, 0.05, GOLD.side, GOLD.top]);

/** Lack auf Wänden und Kessel, Holz auf Bank, Pfosten und Sonnendach, Metall auf Rädern und Rahmen */
const BAHN_DRESS: Dress = {
  ...Object.fromEntries(BAHN_COLORS.body.map((c) => [c, LACK])),
  ...Object.fromEntries([...BAHN_COLORS.wood, ...BAHN_COLORS.cream, ...BAHN_COLORS.apricot].map((c) => [c, HOLZ])),
  [BAHN_COLORS.wheel]: { skin: 'metall' },
  [BAHN_COLORS.frame]: { skin: 'metall' },
};

/**
 * Wagen der Dattelbahn: die Lok (`loco`, `lit`: die Lampe leuchtet), der erste Bankwagen (`seat`: hier sitzt die Figur,
 * `rider` während der Fahrt, `gold`: goldener Tritt bis zur ersten Fahrt), der zweite Bankwagen (`rear`)
 */
export type BahnLook = {
  kind: 'loco' | 'seat' | 'rear';
  lit?: boolean;
  rider?: boolean;
  gold?: boolean;
  /** ohne Sonnendach: Das Bild zeichnet es als eigenen, durchscheinenden Körper (`bahnRoof`, während der Fahrt des Kinds) */
  roofless?: boolean;
};

/** Die Lok ohne ihr Sonnendach (`roofless`): Ohne die letzten drei Teile, die Bahnen von `sunRoof` mit `n` = 3 */
const LOCO_ROOF = 3;
const FINE_LOCO = dress(LOCO, BAHN_DRESS);
const FINE_BENCH = dress(BENCH, BAHN_DRESS);
const ROOF = [dress(sunRoof(false), BAHN_DRESS), dress(sunRoof(true), BAHN_DRESS)] as const;

const FINE_LOCO_BARE = FINE_LOCO.slice(0, -LOCO_ROOF);
const LOCO_SUN = FINE_LOCO.slice(-LOCO_ROOF);

export const bahnParts = (k: BahnLook): Part[] => {
  if (k.kind === 'loco') return [...(k.roofless ? FINE_LOCO_BARE : FINE_LOCO), ...lamp(!!k.lit)];
  const roof = k.roofless ? [] : k.kind === 'rear' ? ROOF[0] : ROOF[+!!k.rider]!;
  return k.kind === 'rear'
    ? [...FINE_BENCH, ...roof]
    : [...FINE_BENCH, ...roof, ...(k.rider ? FIGURE : []), ...(k.gold ? STEP : [])];
};

/**
 * Das ganze Sonnendach eines Wagens allein (zum Modell ohne Dach, `roofless`): Während der Fahrt des Kinds zeichnet das
 * Bild es durchscheinend über ihm (#217 Review, Vorschlag 9), auch über dem Bankwagen der Figur ganz geschlossen; so
 * sieht man sie von schräg oben, wie unter dem Zeltdach
 */
export const bahnRoof = (kind: BahnLook['kind']): readonly Part[] => (kind === 'loco' ? LOCO_SUN : ROOF[0]);
