// Modell des Sandseglers, des Pendels der Wüstenwelt (#217 Aufgabe 9, Entwurf „Das Fahrzeug: der Sandsegler“), nur im
// Paket der Wüste (Teile wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik,
// fein): ein flacher Holzwagen aus Palmholz-Bohlen auf drei dicken, runden Ballonrädern (zwei hinten, eins vorn, rund
// gestuft aus Quadern), niedrige Bordleisten, vorn der Mast, hoch oben darauf der runde Ausguck-Korb aus Weide (dort sitzt
// Glitzi, `SEGLER_SPARE`), am Mast das Glöckchen, über dem Korb der Wimpel mit Pyramide; hinter dem Mast das große Segel,
// ein geschlossenes Tuch aus waagerechten Streifen in Orange und Cremeweiß (glatte Bänder, `Ribbon`), unten am Baum
// breit, oben am Kopf schmal, über dem Baum so hoch, dass die Figur darunter sitzt. Baum und Segel stehen schräg zur
// Seite aus (`SHEET`, der Wind schiebt von hinten), das Tuch wölbt sich nach vorn außen: So sieht man es von jeder
// Seite, auch von vorn und hinten, wo ein Segel längs nur ein Strich wäre. In Kurven schwingt es weiter nach außen (`billow`), hängt
// abends schlaff (`slack`) und flattert bei der Ankunft einmal (`flutter`). Abends hängt eine
// kleine Laterne am Mast (`lit`). Bis zur ersten Fahrt hat der Tritt hinten einen goldenen Rand (nur dort kann das Kind
// etwas tun: einsteigen); sonst kein Gold, nichts Rotes. Dazu der Halteplatz aus hellen Sandsteinplatten an beiden Halten.
// Spec: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import type { Fine, Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, darker, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { ERD_MODELS } from './mitwachsen-erdmaennchen-model';

/**
 * Farben des Sandseglers, je Seite und Oberseite, wo es zwei gibt. Das Segel seit dem Review der Wüste (#217, Vorschlag
 * 9) kräftig Orange und helles Creme (vorher die Farbe aus `RIDES` #e07b39 und #f4ead2: in 3D im Schatten braun und grau;
 * `RIDES` behält sein ruhiges Orange für Ruf und Hinführen); Orange bleibt Orange (Rot nie deutlich über Grün) und
 * klar weg vom Gold der Aktionen: röter als Gold, mindestens ΔE 15 von jedem Gold des Spiels (das hellere #ff9f33 lag
 * nur ΔE 9,5 neben `GOLD.top` und sah aus wie die goldenen Buchstaben)
 */
export const SEGLER_COLORS = {
  orange: ['#f78a2a', '#fa9038'], // Bahnen des Segels
  cream: ['#ffe9b8', '#fff4d8'], // Bahnen des Segels, Wimpel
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
export const MAST_F = 0.2;
const MAST = 0.06;
export const BOOM_Z = 1.15;
/** Oberkante des Segels am Mast (Kopf des Segels): knapp unter dem Ausguck-Korb */
export const HEAD_Z = 2.3;
/**
 * Ausguck-Korb hoch oben auf dem Mast (#217 Aufgabe 9b: vorher links am Mast gleich über dem Kopf der Figur, im Bild auf
 * Höhe des Decks): Boden auf der Spitze des Masts über dem Kopf des Segels, so sieht man ihn und Glitzi darin von jeder
 * Seite über dem Tuch; rund (acht Ecken), Höhe, Größe, Mitte auf dem Mast
 */
export const BASKET_Z = 2.36;
const BASKET_H = 0.17;
export const BASKET = 0.46;
/** Der Mast reicht bis unter den Boden des Korbs; der Wimpel steht an einem dünnen Stab hinten am Korb */
export const MAST_TOP = BASKET_Z;
/** Hinteres Ende des Baums: weit hinter den Wagen hinaus, das Segel ist groß */
const BOOM_END = -1.08;
/** Stab des Wimpels hinten am Rand des Korbs, der Wimpel darüber (über Glitzi) */
const PENNANT_F = MAST_F + MAST / 2 - BASKET / 2 + 0.01;
const PENNANT_Z = BASKET_Z + 0.48;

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

/**
 * Der Ausguck-Korb oben auf dem Mast: ein runder Korb aus Weide (acht Ecken: vier Wände, an den Ecken schräg gestutzt),
 * unten Weide, oben ein hellerer Flechtring und ein dunkler Rand; darunter ein schmalerer Boden wie eine Schale, so
 * steht er auf der Spitze des Masts. Glitzi sitzt darin (`SEGLER_SPARE`), der Schwanz hängt hinten über den Rand
 */
function basket(): Part[] {
  const [cf, cr] = [MAST_F + MAST / 2, 0]; // Mitte über dem Mast
  const B = BASKET;
  const cut = 0.09; // so viel ist an jeder Ecke abgeschnitten (rund)
  const T = 0.035; // Wand
  const low = BASKET_H * 0.55;
  const out: Part[] = [
    // Schale unter dem Boden und der Boden selbst
    [cf - B / 2 + 0.07, cr - B / 2 + 0.07, BASKET_Z - 0.07, B - 0.14, B - 0.14, 0.07, ...C.basket],
    [cf - B / 2 + 0.02, cr - B / 2 + 0.02, BASKET_Z, B - 0.04, B - 0.04, 0.03, ...C.basket],
  ];
  // Wände: unten Weide, darüber ein hellerer Flechtring; vorn, hinten, links, rechts, je zwischen den gestutzten Ecken
  for (const [z, h, col] of [
    [BASKET_Z, low, C.basket],
    [BASKET_Z + low, BASKET_H - low, C.woodLight],
  ] as const) {
    out.push(
      [cf + B / 2 - T, cr - B / 2 + cut, z, T, B - 2 * cut, h, ...col],
      [cf - B / 2, cr - B / 2 + cut, z, T, B - 2 * cut, h, ...col],
      [cf - B / 2 + cut, cr - B / 2, z, B - 2 * cut, T, h, ...col],
      [cf - B / 2 + cut, cr + B / 2 - T, z, B - 2 * cut, T, h, ...col],
    );
    // gestutzte Ecken: je ein kleiner Quader, um ein halbes Stück nach innen gerückt (acht Ecken, ohne Lücke)
    for (const sf of [-1, 1])
      for (const sr of [-1, 1])
        out.push([cf + sf * (B / 2 - cut) - cut / 2, cr + sr * (B / 2 - cut) - cut / 2, z, cut, cut, h, ...col]);
  }
  // dunkler Rand oben ringsum
  const R = 0.025;
  const z = BASKET_Z + BASKET_H;
  out.push(
    [cf + B / 2 - T, cr - B / 2 + cut, z, T, B - 2 * cut, R, ...C.woodDark],
    [cf - B / 2, cr - B / 2 + cut, z, T, B - 2 * cut, R, ...C.woodDark],
    [cf - B / 2 + cut, cr - B / 2, z, B - 2 * cut, T, R, ...C.woodDark],
    [cf - B / 2 + cut, cr + B / 2 - T, z, B - 2 * cut, T, R, ...C.woodDark],
  );
  return out;
}

/** Wagen ohne Segel: drei Ballonräder, Rahmen, Bohlen, Bordleisten, Mast mit Korb, Glöckchen und Wimpel */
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
    [MAST_F, -MAST / 2, DECK, MAST, MAST, MAST_TOP - DECK - 0.07, ...C.woodDark], // Mast bis unter den Korb
    ...basket(),
    // Glöckchen hinten am Mast unter dem Baum, mit Klöppel
    [MAST_F - 0.08, -0.04, 0.86, 0.08, 0.08, 0.09, ...C.bell],
    [MAST_F - 0.06, -0.02, 0.83, 0.04, 0.04, 0.03, ...C.bell],
    [MAST_F - 0.03, -0.005, 0.95, 0.03, 0.01, 0.05, ...C.woodDark],
    // Wimpel an einem dünnen Stab hinten am Korb, über Glitzi, weht nach hinten: Creme, abgestuft spitz, darauf die Pyramide
    [PENNANT_F, -0.015, BASKET_Z, 0.03, 0.03, PENNANT_Z + 0.3 - BASKET_Z, ...C.woodDark],
    [PENNANT_F - 0.36, -0.01, PENNANT_Z + 0.06, 0.36, 0.02, 0.22, ...C.cream],
    [PENNANT_F - 0.5, -0.01, PENNANT_Z + 0.11, 0.14, 0.02, 0.12, ...C.cream],
    [PENNANT_F - 0.6, -0.01, PENNANT_Z + 0.15, 0.1, 0.02, 0.05, ...C.cream],
    [PENNANT_F - 0.3, -0.016, PENNANT_Z + 0.09, 0.2, 0.032, 0.05, ...C.pyramid],
    [PENNANT_F - 0.26, -0.016, PENNANT_Z + 0.14, 0.12, 0.032, 0.05, ...C.pyramid],
    [PENNANT_F - 0.22, -0.016, PENNANT_Z + 0.19, 0.05, 0.032, 0.04, ...C.pyramid],
  ],
  SEGLER_DRESS,
);

/** Dicke des Segeltuchs und des Baums (Felder) */
const SAIL = 0.035;
const BOOM = 0.05;
/** So viele Streifen hat das Segel, quer übereinander vom Baum bis zum Kopf, abwechselnd Orange und Creme */
export const STRIPES = 7;
/**
 * So viele Stücke hat der Baum vom Mast bis an sein Ende: Jeder Streifen hat seine Punkte an denselben Stellen längs des
 * Baums (dazu sein hinteres Ende), so liegen die Streifen übereinander Punkt auf Punkt
 */
const GRID = 8;
/** So lang ist der oberste Streifen, als Teil des Baums: oben schmal, unten breit (ein großes, spitzes Trapez) */
const HEAD_SHARE = 0.22;
/** So viel (Bogenmaß) ist eine Stufe, um die Baum und Segel zur Seite schwingen (Ausstellen und Blähen) */
export const SHEET_STEP = (7 * Math.PI) / 180;
/**
 * So viele Stufen steht der Baum ohne Angabe zur Seite aus (nach rechts, der Wind schiebt von hinten): Von vorn und
 * hinten sieht man so das Tuch, von der Seite fast so breit wie längs. Unterwegs und am Halt stellt die Ansicht ihn so
 * aus, dass die Kamera das Tuch sieht (`SeglerLook.sheet`, mitwachsen-segler-look.ts)
 */
export const SHEET_STEPS = 6;
export const SHEET = SHEET_STEPS * SHEET_STEP;
/** Höchstens so viele Stufen steht der Baum zu einer Seite aus */
export const SHEET_MAX = 8;
/** So viele Stufen hat das Blähen je Seite (Modelle je Stufe, wenige, feste) */
export const BILLOW_STEPS = 3;
/**
 * So weit (Felder) wölbt sich die Mitte des Segels nach vorn außen (ein voller Bauch); in einer Kurve je Stufe um
 * `BELLY_STEP` mehr
 */
export const BELLY = 0.24;
const BELLY_STEP = 0.03;
/** Ab so viel Ausstellen (Bogenmaß) wölbt sich das Tuch ganz; steht es gerade nach hinten, ist es flach */
const FULL_SIDE = (21 * Math.PI) / 180;

/**
 * Ein glattes Band (`Ribbon`) längs der Punkte `pts` (vorn, rechts) als Teil: quer zur Linie `thick` dick, `h` hoch, ab
 * Höhe `z`; der Quader des Teils umschließt es nur. Seine Seiten sind senkrecht: So ist ein Streifen des Segels ein
 * gebogenes Stück Tuch, der Baum ein glatter Balken, auch schräg zur Seite ausgestellt (Quader stünden dort in Stufen)
 */
function band(
  pts: readonly (readonly [number, number])[],
  thick: number,
  z: number,
  h: number,
  color: readonly [string, string],
  fine: Fine,
  top: string = color[1],
): Part {
  const corners = pts.flatMap(([f, r], i) => {
    const [a, b] = [pts[Math.max(0, i - 1)]!, pts[Math.min(pts.length - 1, i + 1)]!];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nf, nr] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len]; // quer zur Linie
    const t = thick / 2;
    return [f - nf * t, r - nr * t, 0, f + nf * t, r + nr * t, 0];
  });
  const fs = corners.filter((_, i) => i % 3 === 0);
  const rs = corners.filter((_, i) => i % 3 === 1);
  const [f0, r0] = [Math.min(...fs), Math.min(...rs)];
  const rel = corners.map((v, i) => (i % 3 === 0 ? v - f0 : i % 3 === 1 ? v - r0 : v));
  return [f0, r0, z, Math.max(...fs) - f0, Math.max(...rs) - r0, h, color[0], top, undefined, fine, { pts: rel, h }];
}

/** So dunkel zeichnet 2D die Seiten eines Bands (18 % Schwarz, `ribbon` in front.ts) */
const SIDE_SHADE = 0.82;
/** Muster der Teile aus Bändern (sie gehen nicht durch `dress`, das das Band wegließe) */
const CLOTH: Fine = { skin: 'lack' };

/**
 * Baum und Segel hinter dem Mast (#217 Aufgabe 9b: vorher acht senkrechte Bahnen nebeneinander, im Bild ein Zaun aus
 * Latten mit Lücken): ein geschlossenes Tuch aus `STRIPES` waagerechten Streifen übereinander, abwechselnd Orange und
 * Creme, jeder ein glattes, gebogenes Band vom Mast nach hinten, ohne Fuge und ohne Kante auf dem nächsten; unten am Baum so
 * lang wie er, oben am Kopf schmal (das hintere Ende in kleinen Stufen schräg). Zur Seite ausgestellt (`sheet`), in der
 * Mitte nach vorn außen gewölbt (`BELLY`). `billow` (−1 … 1): wie weit es in
 * einer Kurve weiter nach außen schwingt (`SHEET_STEP` je Stufe) und sich weiter wölbt; `flutter` (−1, 0, 1): ein kurzes
 * Wellen beim Ankommen; `slack`: abends schlaff, niedriger, mit wenig Bauch und leicht zerknittert
 */
function sail(sheet: number, billow: number, flutter: number, slack: boolean): Part[] {
  const limit = (SHEET_MAX + BILLOW_STEPS) * SHEET_STEP;
  const foot = Math.max(-limit, Math.min(limit, (sheet + billow * BILLOW_STEPS) * SHEET_STEP));
  const side = Math.max(-1, Math.min(1, foot / FULL_SIDE)); // −1 ganz links, 1 ganz rechts, 0 gerade nach hinten
  const sgn = foot < 0 ? -1 : 1;
  const reach = MAST_F - BOOM_END;
  const [cf, cr] = [-Math.cos(foot), Math.sin(foot)]; // nach hinten, zur Seite
  // quer dazu, nach vorn außen (dorthin wölbt sich der Bauch): rechts ausgestellt nach vorn rechts, links nach vorn links
  const [nf, nr] = [Math.sin(foot) * sgn, Math.cos(foot) * sgn];
  /** Punkt `t` (Teil des Baums) vom Mast nach hinten, um `bulge` quer nach vorn außen gewölbt */
  const at = (t: number, bulge: number): [number, number] => [
    MAST_F + cf * reach * t + nf * bulge,
    cr * reach * t + nr * bulge,
  ];
  const tall = (HEAD_Z - BOOM_Z) * (slack ? 0.55 : 1);
  const h = tall / STRIPES;
  const deep = slack ? BELLY / 3 : BELLY + BELLY_STEP * Math.abs(billow) * BILLOW_STEPS;
  const lines = Array.from({ length: STRIPES }, (_, i) => {
    const len = 1 - (1 - HEAD_SHARE) * (i / (STRIPES - 1)); // so lang wie der Baum, oben `HEAD_SHARE`
    const ts = [...Array.from({ length: GRID + 1 }, (_, k) => k / GRID).filter((t) => t < len - 0.02), len];
    return ts.map((t) => {
      // t: 0 am Mast, `len` am hinteren Ende des Streifens
      // Bauch und Wellen hängen nur an der Stelle längs des Baums: So liegen die Streifen übereinander genau
      // aufeinander, das Tuch hat keine Kante zwischen ihnen (oben bleibt das freie Ende etwas nach außen gewölbt)
      const belly = deep * Math.abs(side) * Math.sin(Math.PI * t);
      const wave = flutter ? 0.06 * flutter * Math.sin(2 * Math.PI * t) : 0;
      const crease = slack ? 0.035 * Math.sin(4 * Math.PI * t) : 0; // schlaff: Falten, senkrecht durchs ganze Tuch
      return at(t, belly + wave + crease);
    });
  });
  const stripes = lines.map((pts, i): Part => {
    const col = i % 2 ? C.cream : C.orange;
    // die schmale Oberkante so dunkel wie die Seite in 2D: sonst zöge sie eine helle Fuge zwischen die Streifen
    return band(pts, SAIL, BOOM_Z + i * h, h, col, CLOTH, darker(col[0], SIDE_SHADE));
  });
  // Der Baum folgt dem Fuß des Tuchs Punkt für Punkt (Bauch, Flattern, Falten): So sitzt der unterste Streifen auf ihm,
  // ohne Spalt zwischen Baum und Segel (Review zu 9b; ein gerader Baum ließ dort eine Sichel frei)
  return [band(lines[0]!, BOOM, BOOM_Z - BOOM, BOOM, C.woodDark, HOLZ), ...stripes];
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
 * Glitzi sitzt hoch oben im Ausguck-Korb auf dem Mast, über dem Kopf des Segels (`RideSpec.perch`, `RideBody.spare`):
 * verkleinert, mitten im Korb, der Schwanz hängt hinten über den Rand; von jeder Seite zu sehen
 */
export const SEGLER_SPARE = { f: MAST_F + MAST / 2, r: 0, z: BASKET_Z + 0.03, scale: 0.5 } as const;

/**
 * Wie der Sandsegler gerade aussieht: wie weit Baum und Segel zur Seite ausgestellt sind (`sheet`, Stufen zu
 * `SHEET_STEP`, rechts positiv, −`SHEET_MAX` … `SHEET_MAX`; ohne: `SHEET_STEPS` nach rechts), Blähen des Segels
 * (−`BILLOW_STEPS` … `BILLOW_STEPS`, ganz), Flattern (−1, 0, 1), abends schlaff (`slack`), Laterne (`lit`), Figur darin
 * (`rider`), goldener Tritt bis zur ersten Fahrt (`gold`)
 */
export type SeglerLook = {
  sheet?: number;
  billow?: number;
  flutter?: number;
  slack?: boolean;
  lit?: boolean;
  rider?: boolean;
  gold?: boolean;
  /**
   * Die drei Erdmännchen im Segler (#217 Aufgabe 10, nur am Morgen der Öffnung und auf ihrer Fahrt): auf der Bordwand
   * (`wach`), zur Seite gerückt, wenn das Kind sitzt (`seite`), eingerollt auf den Bohlen (`schlaeft`); ohne: keine
   */
  erd?: ErdSeat;
};

/** Wo die Erdmännchen im Segler sitzen (`SeglerLook.erd`) */
export type ErdSeat = 'wach' | 'seite' | 'schlaeft';
/** Mitte der Bordwand quer (links negativ) und ihre Oberkante */
const WALL_R = HW - 0.025;
const WALL_Z = DECK + 0.08;
/** Je Platz die drei Erdmännchen (groß, mittel, klein): vorn, quer, Höhe */
const ERD_SEATS: Readonly<Record<ErdSeat, readonly (readonly [number, number, number])[]>> = {
  wach: [
    [0.3, -WALL_R, WALL_Z],
    [0.0, -WALL_R, WALL_Z],
    [-0.3, -WALL_R, WALL_Z],
  ],
  seite: [
    [-0.4, -WALL_R, WALL_Z],
    [-0.4, WALL_R, WALL_Z],
    [0.4, WALL_R, WALL_Z],
  ],
  schlaeft: [
    [0.0, -0.14, DECK],
    [-0.28, 0.12, DECK],
    [0.06, 0.16, DECK],
  ],
};

/** Die drei Erdmännchen an ihrem Platz im Segler */
export function erdParts(seat: ErdSeat): Part[] {
  const pose = seat === 'schlaeft' ? 'curl' : 'up';
  return ERD_SEATS[seat].flatMap(([df, dr, dz], i) =>
    ERD_MODELS[pose][i]!.map(([f, r, z, ...rest]): Part => [f + df, r + dr, z + dz, ...rest]),
  );
}

/**
 * Schlüssel des Modells zu einem Aussehen (je Aussehen ein Modell): Blähen, Flattern, Ausstellen, mit Erdmännchen ihr
 * Platz, dann die Schalter (schlaff, Laterne, Figur, goldener Tritt; der letzte ist das Gold)
 */
export const seglerKey = (k: SeglerLook): string =>
  `${k.billow ?? 0}:${k.flutter ?? 0}:${k.sheet ?? SHEET_STEPS}${k.erd ? `:${k.erd}` : ''}:` +
  `${+!!k.slack}${+!!k.lit}${+!!k.rider}${+!!k.gold}`;

/** Der Sandsegler in diesem Aussehen */
export const seglerParts = (k: SeglerLook): Part[] => [
  ...CART,
  ...sail(k.sheet ?? SHEET_STEPS, (k.billow ?? 0) / BILLOW_STEPS, k.flutter ?? 0, !!k.slack),
  ...(k.gold ? STEP : PLAIN_STEP),
  ...(k.lit ? LANTERN : []),
  ...(k.rider ? FIGURE : []),
  ...(k.erd ? erdParts(k.erd) : []),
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
