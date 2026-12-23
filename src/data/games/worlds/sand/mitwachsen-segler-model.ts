// Modell des Sandseglers, des Pendels der Wüstenwelt (#217 Aufgabe 9, Entwurf „Das Fahrzeug: der Sandsegler“), nur im
// Paket der Wüste (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik,
// fein): ein flacher Holzwagen aus Palmholz-Bohlen auf drei dicken, runden Ballonrädern (zwei hinten, eins vorn, rund
// gestuft aus Quadern), niedrige Bordleisten, vorn der Mast mit dem Ausguck-Korb aus Weide über dem Kopf der Figur (dort
// sitzt Glitzi, `SEGLER_SPARE`), darunter das Glöckchen, oben der Wimpel mit Pyramide; hinter dem Mast das große
// dreieckige Segel, orange und cremeweiß gestreift, über dem Baum so hoch, dass die Figur darunter sitzt. Baum und Segel
// stehen schräg zur Seite aus (`SHEET`, der Wind schiebt von hinten): So sieht man die Bahnen von jeder Seite, auch von
// vorn und hinten, wo ein Segel längs nur ein Strich wäre. In Kurven schwingt es weiter nach außen (`billow`), hängt
// abends schlaff (`slack`) und flattert bei der Ankunft einmal (`flutter`). Abends hängt eine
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
/**
 * Ausguck-Korb vorn am Mast: Unterkante (über dem Kopf der Figur), Höhe, Größe und Mitte quer (links neben dem Mast, auf
 * der anderen Seite als das ausgestellte Segel: So verdeckt es Glitzi auch von hinten nicht)
 */
const BASKET_Z = 1.3;
const BASKET_H = 0.13;
const BASKET = 0.36;
const BASKET_R = -0.21;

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
    // Ausguck-Korb vorn am Mast: Boden und vier niedrige Wände aus Weide, mit Rand, darunter eine Strebe zum Mast
    [MAST_F - MAST, BASKET_R - BASKET / 2, BASKET_Z, BASKET, BASKET, 0.03, ...C.basket],
    [MAST_F - MAST + BASKET - 0.03, BASKET_R - BASKET / 2, BASKET_Z, 0.03, BASKET, BASKET_H, ...C.basket],
    [MAST_F - MAST, BASKET_R - BASKET / 2, BASKET_Z, 0.03, BASKET, BASKET_H, ...C.basket],
    [MAST_F - MAST, BASKET_R - BASKET / 2, BASKET_Z, BASKET, 0.03, BASKET_H, ...C.basket],
    [MAST_F - MAST, BASKET_R + BASKET / 2 - 0.03, BASKET_Z, BASKET, 0.03, BASKET_H, ...C.basket],
    [
      MAST_F - MAST - 0.01,
      BASKET_R - BASKET / 2 - 0.01,
      BASKET_Z + BASKET_H,
      BASKET + 0.02,
      BASKET + 0.02,
      0.02,
      ...C.woodDark,
    ],
    // Strebe vom Mast schräg unter den Korb
    [MAST_F - MAST + 0.1, -0.16, BASKET_Z - 0.04, 0.05, 0.14, 0.04, ...C.woodDark],
    [MAST_F - MAST + 0.1, -0.06, BASKET_Z - 0.12, 0.05, 0.04, 0.08, ...C.woodDark],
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

/** Dicke des Segeltuchs und des Baums (Felder) */
const SAIL = 0.04;
const BOOM = 0.05;
/** So viele Bahnen hat das Segel, vom Mast bis ans Ende des Baums */
const STRIPES = 8;
/**
 * So weit (Bogenmaß) steht der Baum im Geraden zur Seite aus (nach rechts, der Wind schiebt von hinten): Von vorn und
 * hinten sieht man so die Bahnen nebeneinander, von der Seite fast so breit wie längs
 */
export const SHEET = (25 * Math.PI) / 180;
/** So viel weiter (Bogenmaß) schwingt er je Stufe des Blähens nach außen (rechts positiv) */
export const SHEET_STEP = (7 * Math.PI) / 180;
/** So viele Stufen hat das Blähen je Seite (Modelle je Stufe, wenige, feste) */
export const BILLOW_STEPS = 3;
/** So weit (Felder) wölbt sich die Mitte des Segels nach vorn außen (ein voller Bauch, in jeder Stufe gleich) */
export const BELLY = 0.08;

/**
 * Ein Stück vom Mast schräg nach hinten (Winkel `a` zur Seite, rechts positiv) als Quader je Abschnitt zwischen den Punkten
 * `pts` (vorn, rechts): jeder Quader genau über seinem Abschnitt, quer zur Linie `thick` dick, so liegen sie lückenlos
 */
function along(
  pts: readonly (readonly [number, number])[],
  thick: number,
  z: number,
  hs: readonly number[],
  colors: (i: number) => readonly [string, string],
): Part[] {
  const out: Part[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[f0, r0], [f1, r1]] = [pts[i]!, pts[i + 1]!];
    const [df, dr] = [Math.abs(f1 - f0), Math.abs(r1 - r0)];
    // dick quer zur Hauptrichtung des Abschnitts, längs knapp überlappend (keine Fuge)
    const [pf, pr] = df >= dr ? [0.005, thick / 2] : [thick / 2, 0.005];
    const f = Math.min(f0, f1) - pf;
    const r = Math.min(r0, r1) - pr;
    out.push([f, r, z, df + 2 * pf, dr + 2 * pr, hs[i]!, ...colors(i)]);
  }
  return out;
}

/**
 * Baum und dreieckiges Segel hinter dem Mast: `STRIPES` Bahnen, abwechselnd Orange und Creme, am Mast hoch, am Ende des
 * Baums niedrig, schräg zur Seite ausgestellt (`SHEET`). `billow` (−1 … 1): wie weit sie in einer Kurve weiter nach außen
 * schwingen (`SHEET_STEP` je Stufe), `flutter` (−1, 0, 1): ein kurzes Wellen beim Ankommen, `slack`: abends schlaff,
 * niedriger und leicht zerknittert
 */
function sail(billow: number, flutter: number, slack: boolean): Part[] {
  const a = SHEET + billow * BILLOW_STEPS * SHEET_STEP;
  const reach = MAST_F - BOOM_END;
  const [cf, cr] = [-Math.cos(a), Math.sin(a)]; // nach hinten, zur Seite
  const [nf, nr] = [Math.sin(a), Math.cos(a)]; // quer dazu, nach vorn außen (dorthin wölbt sich der Bauch)
  const top = MAST_TOP - 0.06 - BOOM_Z;
  const at = (t: number, bulge: number): [number, number] => [
    MAST_F + cf * reach * t + nf * bulge,
    cr * reach * t + nr * bulge,
  ];
  const edges = Array.from({ length: STRIPES + 1 }, (_, j) => {
    const t = j / STRIPES; // 0 am Mast, 1 am Ende des Baums
    const belly = BELLY * Math.sin(Math.PI * t);
    const wave = flutter ? 0.05 * flutter * Math.sin(2 * Math.PI * t) : 0;
    const crease = slack && j % STRIPES ? (j % 2 ? 0.03 : -0.03) : 0;
    return at(t, (slack ? belly / 3 : belly) + wave + crease);
  });
  const heights = Array.from({ length: STRIPES }, (_, i) => {
    const full = top * (1 - 0.6 * ((i + 0.5) / STRIPES));
    return slack ? full * 0.55 : full;
  });
  const boom = Array.from({ length: STRIPES + 1 }, (_, j) => at(j / STRIPES, 0));
  return dress(
    [
      ...along(boom, BOOM, BOOM_Z - BOOM, new Array<number>(STRIPES).fill(BOOM), () => C.woodDark),
      ...along(edges, SAIL, BOOM_Z, heights, (i) => (i % 2 ? C.cream : C.orange)),
    ],
    SEGLER_DRESS,
  );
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

/**
 * Glitzi sitzt vorn am Mast im Ausguck-Korb über dem Kopf der Figur (`RideSpec.perch`, `RideBody.spare`): verkleinert,
 * der Schwanz hängt über den Rand; von jeder Seite zu sehen
 */
export const SEGLER_SPARE = { f: MAST_F - MAST + BASKET / 2, r: BASKET_R, z: BASKET_Z + 0.03, scale: 0.5 } as const;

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
