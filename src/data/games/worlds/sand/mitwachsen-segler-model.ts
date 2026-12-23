// Modell des Sandseglers, des Pendels der Wüstenwelt (#217 Aufgabe 9, Entwurf „Das Fahrzeug: der Sandsegler“), nur im
// Paket der Wüste (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik,
// fein): ein flacher Holzwagen aus Palmholz-Bohlen auf drei dicken, runden Ballonrädern (zwei hinten, eins vorn, rund
// gestuft aus Quadern), niedrige Bordleisten, vorn der Mast mit dem Ausguck-Korb aus Weide (dort sitzt Glitzi,
// `SEGLER_SPARE`), darunter das Glöckchen, oben der Wimpel mit Pyramide; hinter dem Mast das große dreieckige Segel,
// orange und cremeweiß gestreift, über dem Baum so hoch, dass die Figur darunter sitzt. Das Segel bläht sich in Kurven
// zur Seite (`billow`), hängt abends schlaff (`slack`) und flattert bei der Ankunft einmal (`flutter`). Abends hängt eine
// kleine Laterne am Mast (`lit`). Bis zur ersten Fahrt hat der Tritt hinten einen goldenen Rand (nur dort kann das Kind
// etwas tun: einsteigen); sonst kein Gold, nichts Rotes. Dazu der Halteplatz aus hellen Sandsteinplatten an beiden Halten.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import type { Fine, Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { RIDES } from '../../mitwachsen-rides';

const ORANGE = RIDES.find((r) => r.id === 'segler')!.color;
/** Farben des Sandseglers, je Seite und Oberseite, wo es zwei gibt */
export const SEGLER_COLORS = {
  orange: [ORANGE, '#ec8c4a'], // Bahnen des Segels
  cream: ['#f4ead2', '#fbf4e4'], // Bahnen des Segels, Wimpel
  wood: ['#b48a58', '#c9a26c'], // Bohlen aus Palmholz
  woodLight: ['#c49a64', '#d6b07a'],
  woodDark: ['#8a6844', '#9a774f'], // Bordleisten, Mast, Baum
  tire: ['#6b5a49', '#7d6a57'], // dicke Ballonräder: warmes Graubraun wie Leder
  hub: ['#e8d9b4', '#f2e6c6'], // Naben in Vanille
  basket: ['#a77d4f', '#bb9160'], // Ausguck-Korb aus Weide
  bell: ['#b98552', '#cc9a63'], // Glöckchen aus Bronze (kein Gold)
  pyramid: ['#d08a4a', '#dc9a5a'], // die Pyramide auf dem Wimpel: Sandstein
  lamp: '#fbe9a6', // Laterne aus: Vanille
  lit: '#fff3c4', // Laterne an
  pad: ['#dcc08c', '#e8d1a2'], // Halteplatz aus hellen Sandsteinplatten
  padSeam: '#c9a873',
} as const;
const C = SEGLER_COLORS;

const HOLZ: Fine = { skin: 'holz' };
/** Feinheit: Holz auf Bohlen, Leisten, Mast und Korb, Stoff (Lack) auf dem Segel; Räder glatt wie Leder */
const SEGLER_DRESS: Dress = {
  ...Object.fromEntries([...C.wood, ...C.woodLight, ...C.woodDark, ...C.basket].map((c) => [c, HOLZ])),
  [C.orange[0]]: { skin: 'lack' },
  [C.cream[0]]: { skin: 'lack' },
  [C.bell[0]]: { skin: 'metall' },
  [C.lit]: { halo: true },
  // ausdrücklich glatt: Ballonräder, Naben, die kleine Pyramide auf dem Wimpel, der Halteplatz, das Aktionsgold
  [C.tire[0]]: {},
  [C.hub[0]]: {},
  [C.pyramid[0]]: {},
  [C.pad[0]]: {},
  [C.padSeam]: {},
  [GOLD.side]: {},
};

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Oberkante der Bohlen; halbe Länge und halbe Breite des Wagens */
export const DECK = 0.36;
const HL = 0.5;
const HW = 0.34;
/** Lage des Masts (vorn) und Unterkante des Baums: so hoch, dass die Figur darunter sitzt */
const MAST_F = 0.2;
const MAST = 0.06;
export const BOOM_Z = 1.15;
/** Oberkante des Masts; darüber der Wimpel an einem dünnen Stab */
export const MAST_TOP = 2.5;
/** Hinteres Ende des Baums */
const BOOM_END = -0.8;
/** Ausguck-Korb vorn am Mast: Unterkante und Höhe */
const BASKET_Z = 1.0;
const BASKET_H = 0.13;

/**
 * Ein dickes, rundes Ballonrad bei (vorn `f`, rechts `r`), Breite `w`: rund gestuft aus zwei gekreuzten Quadern und einer
 * Nabe außen (`side`: −1 links, 1 rechts, 0 beide Seiten)
 */
function wheel(f: number, r: number, w: number, side: -1 | 0 | 1): Part[] {
  const D = 0.34;
  const out: Part[] = [
    [f - D / 2, r, 0.05, D, w, D - 0.1, ...C.tire],
    [f - D / 2 + 0.05, r, 0, D - 0.1, w, D, ...C.tire],
  ];
  const hub = (rr: number): Part => [f - 0.05, rr, D / 2 - 0.05, 0.1, 0.012, 0.1, ...C.hub];
  if (side >= 0) out.push(hub(r + w));
  if (side <= 0) out.push(hub(r - 0.012));
  return out;
}

/** Wagen ohne Segel: drei Ballonräder, Rahmen, Bohlen, Bordleisten, Mast mit Korb, Glöckchen und Wimpel, Baum */
const CART: readonly Part[] = dress(
  [
    ...wheel(-0.3, HW - 0.02, 0.14, 1), // hinten rechts
    ...wheel(-0.3, -HW - 0.12, 0.14, -1), // hinten links
    ...wheel(0.34, -0.08, 0.16, 0), // vorn in der Mitte
    [-HL + 0.06, -HW + 0.06, 0.2, 2 * HL - 0.12, 2 * HW - 0.12, 0.08, ...C.woodDark], // Rahmen
    // Bohlen quer, abwechselnd hell und dunkler
    ...Array.from({ length: 5 }, (_, i): Part => {
      const l = (2 * HL) / 5;
      return [-HL + i * l, -HW, 0.28, l - 0.01, 2 * HW, DECK - 0.28, ...(i % 2 ? C.woodLight : C.wood)];
    }),
    ...both([-HL, -HW, DECK, 2 * HL, 0.05, 0.08, ...C.woodDark]), // Bordleisten an den Seiten
    [HL - 0.05, -HW + 0.05, DECK, 0.05, 2 * HW - 0.1, 0.08, ...C.woodDark], // vorn
    [MAST_F, -MAST / 2, DECK, MAST, MAST, MAST_TOP - DECK, ...C.woodDark], // Mast
    [BOOM_END, -0.025, BOOM_Z - 0.05, MAST_F - BOOM_END, 0.05, 0.05, ...C.woodDark], // Baum
    // Ausguck-Korb vorn am Mast: Boden und vier niedrige Wände aus Weide, mit Rand
    [MAST_F + MAST, -0.15, BASKET_Z, 0.28, 0.3, 0.03, ...C.basket],
    [MAST_F + MAST + 0.25, -0.15, BASKET_Z, 0.03, 0.3, BASKET_H, ...C.basket],
    [MAST_F + MAST, -0.15, BASKET_Z, 0.03, 0.3, BASKET_H, ...C.basket],
    ...both([MAST_F + MAST, -0.15, BASKET_Z, 0.28, 0.03, BASKET_H, ...C.basket]),
    [MAST_F + MAST - 0.01, -0.16, BASKET_Z + BASKET_H, 0.3, 0.32, 0.02, ...C.woodDark],
    // Glöckchen hinten am Mast unter dem Baum, mit Klöppel
    [MAST_F - 0.08, -0.04, 0.86, 0.08, 0.08, 0.09, ...C.bell],
    [MAST_F - 0.06, -0.02, 0.83, 0.04, 0.04, 0.03, ...C.bell],
    [MAST_F - 0.03, -0.005, 0.95, 0.03, 0.01, 0.05, ...C.woodDark],
    // Wimpel über der Spitze des Masts an einem dünnen Stab, weht nach hinten: Creme, abgestuft spitz, darauf die Pyramide
    [MAST_F + 0.015, -0.015, MAST_TOP, 0.03, 0.03, 0.3, ...C.woodDark],
    [MAST_F - 0.34, -0.01, MAST_TOP + 0.06, 0.36, 0.02, 0.22, ...C.cream],
    [MAST_F - 0.48, -0.01, MAST_TOP + 0.11, 0.14, 0.02, 0.12, ...C.cream],
    [MAST_F - 0.58, -0.01, MAST_TOP + 0.15, 0.1, 0.02, 0.05, ...C.cream],
    [MAST_F - 0.28, -0.016, MAST_TOP + 0.09, 0.2, 0.032, 0.05, ...C.pyramid],
    [MAST_F - 0.24, -0.016, MAST_TOP + 0.14, 0.12, 0.032, 0.05, ...C.pyramid],
    [MAST_F - 0.2, -0.016, MAST_TOP + 0.19, 0.05, 0.032, 0.04, ...C.pyramid],
  ],
  SEGLER_DRESS,
);

/** Dicke des Segeltuchs (Felder) */
const SAIL = 0.04;
/** So viele Bahnen hat das Segel, vom Mast bis ans Ende des Baums */
const STRIPES = 8;
/** So weit (Felder) bläht sich die Mitte des Segels in einer Kurve höchstens zur Seite */
export const BILLOW = 0.2;
/** So viele Stufen hat das Blähen je Seite (Modelle je Stufe, wenige, feste) */
export const BILLOW_STEPS = 3;

/**
 * Das dreieckige Segel hinter dem Mast über dem Baum: `STRIPES` Bahnen, abwechselnd Orange und Creme, am Mast hoch, am
 * Ende des Baums niedrig. `billow` (−1 … 1): wie weit sich die Mitte zur Seite bläht (in einer Kurve nach außen),
 * `flutter` (−1, 0, 1): ein kurzes Wellen beim Ankommen, `slack`: abends schlaff, niedriger und leicht zerknittert
 */
function sail(billow: number, flutter: number, slack: boolean): Part[] {
  const out: Part[] = [];
  const len = (MAST_F - BOOM_END) / STRIPES;
  const top = MAST_TOP - 0.06 - BOOM_Z;
  // Mitte jeder Bahn quer (rechts positiv): bauchig in der Mitte, am Mast und am Ende des Baums gerade
  const mid = Array.from({ length: STRIPES }, (_, i) => {
    const t = (i + 0.5) / STRIPES; // 0 am Mast, 1 am Ende des Baums
    const belly = Math.sin(Math.PI * t) * BILLOW * billow;
    const wave = flutter ? 0.05 * flutter * Math.sin(2 * Math.PI * t) : 0;
    const crease = slack ? (i % 2 ? 0.02 : -0.02) : 0;
    return belly + wave + crease;
  });
  for (let i = 0; i < STRIPES; i++) {
    const t = (i + 0.5) / STRIPES;
    const f = MAST_F - (i + 1) * len;
    const full = top * (1 - 0.6 * t);
    const h = slack ? full * 0.55 : full;
    // jede Bahn reicht quer bis halb zu ihren Nachbarn: So bleibt das Segel auch gebläht ein Tuch ohne Lücken
    const c = mid[i]!;
    const near = [c, (c + (mid[i - 1] ?? c)) / 2, (c + (mid[i + 1] ?? c)) / 2];
    const [r0, r1] = [Math.min(...near) - SAIL / 2, Math.max(...near) + SAIL / 2];
    out.push([f, r0, BOOM_Z, len + 0.01, r1 - r0, h, ...(i % 2 ? C.cream : C.orange)]);
  }
  return dress(out, SEGLER_DRESS);
}

/** Die Figur sitzt auf den Bohlen hinter dem Mast, unter dem Baum: ohne Beine, die Bordleiste reicht ihr bis zur Hüfte */
const FIGURE: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f - 0.12, r, z - 0.1, ...rest]);

/** Goldener Rand um den Tritt hinten bis zur ersten Fahrt: Hier steigt man ein */
const STEP: readonly Part[] = dress(
  [
    [-HL - 0.16, -0.24, 0.14, 0.16, 0.48, 0.04, ...C.woodDark],
    [-HL - 0.17, -0.25, 0.18, 0.18, 0.5, 0.035, GOLD.side, GOLD.top],
  ],
  SEGLER_DRESS,
);
/** Der Tritt hinten ohne Gold (nach der ersten Fahrt) */
const PLAIN_STEP: readonly Part[] = dress([[-HL - 0.16, -0.24, 0.14, 0.16, 0.48, 0.07, ...C.woodDark]], SEGLER_DRESS);

/** Laterne hinten am Mast über dem Glöckchen: abends an (`halo`), sonst nicht da */
const LANTERN: readonly Part[] = dress(
  [
    [MAST_F - 0.11, -0.05, 0.7, 0.1, 0.1, 0.12, C.lit, C.lit],
    [MAST_F - 0.12, -0.06, 0.82, 0.12, 0.12, 0.02, ...C.woodDark],
  ],
  SEGLER_DRESS,
);

/** Glitzi sitzt vorn am Mast im Ausguck-Korb (`RideSpec.perch`, `RideBody.spare`): verkleinert, der Schwanz hängt über den Rand */
export const SEGLER_SPARE = { f: MAST_F + MAST + 0.13, r: 0, z: BASKET_Z + 0.02, scale: 0.38 } as const;

/**
 * Wie der Sandsegler gerade aussieht: Blähen des Segels (−`BILLOW_STEPS` … `BILLOW_STEPS`, ganz), Flattern (−1, 0, 1),
 * abends schlaff (`slack`), Laterne (`lit`), Figur darin (`rider`), goldener Tritt bis zur ersten Fahrt (`gold`)
 */
export type SeglerLook = {
  billow?: number;
  flutter?: number;
  slack?: boolean;
  lit?: boolean;
  rider?: boolean;
  gold?: boolean;
};

/** Schlüssel des Modells zu einem Aussehen (je Aussehen ein Modell) */
export const seglerKey = (k: SeglerLook): string =>
  `${k.billow ?? 0}:${k.flutter ?? 0}:${+!!k.slack}${+!!k.lit}${+!!k.rider}${+!!k.gold}`;

/** Der Sandsegler in diesem Aussehen */
export const seglerParts = (k: SeglerLook): Part[] => [
  ...CART,
  ...sail((k.billow ?? 0) / BILLOW_STEPS, k.flutter ?? 0, !!k.slack),
  ...(k.gold ? STEP : PLAIN_STEP),
  ...(k.lit ? LANTERN : []),
  ...(k.rider ? FIGURE : []),
];

/** Halteplatz aus hellen Sandsteinplatten, flach unter dem Wagen (an beiden Halten) */
export const SEGLER_PAD: readonly Part[] = dress(
  [
    [-0.55, -0.45, 0, 1.1, 0.9, 0.02, ...C.pad],
    [-0.55, -0.01, 0.02, 1.1, 0.02, 0.002, C.padSeam, C.padSeam],
    [-0.01, -0.45, 0.02, 0.02, 0.9, 0.002, C.padSeam, C.padSeam],
  ],
  SEGLER_DRESS,
);
