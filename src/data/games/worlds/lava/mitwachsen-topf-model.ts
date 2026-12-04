// Modell des Stapftopfs, der Rundfahrt der Lava-Welt (#96, Aufgabe 7), nur im Welt-Paket der Lava-Welt (Teile wie in
// `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein): ein großer, runder
// Kupfertopf auf vier kurzen, dicken Stummelbeinen mit runden Tellerfüßen, wie ein Teekessel, der laufen gelernt hat.
// Zwei Henkel sind seine Ohren, vorn zwei runde Bullaugen als freundliche Augen und darunter die Tülle als Nase, aus der
// weiße Dampfringe kommen. Der Deckel steht hinten schräg offen wie ein Sonnendach (nie über der Figur: Von oben sieht
// man das Kind), oben auf ihm der Knauf mit Kesselpfeife; dort sitzt Glitzi (`TOPF_SPARE`). Die Figur sitzt drin auf
// einem weichen Kissen, der Rand reicht ihr bis zur Brust: geschlossen, nie offen wie eine Lore. Gold nur am Rand und nur bis zur ersten Fahrt. Kein Rot, keine Zähne,
// keine Spitzen; der Dampf ist weiß. Dazu die Dampfringe, die große Blase im See und die leuchtende Ziffer der Höhepunkte.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Stapftopf)

import type { Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { DIGITS } from '../../mitwachsen-digits';
import { FIGURE_LEGS, dress, fine, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { RIDES } from '../../mitwachsen-rides';

const COPPER = [RIDES.find((r) => r.id === 'topf')!.color, '#e0985a'] as const;
export const TOPF_COLORS = {
  copper: COPPER,
  band: ['#8f5226', '#a8642f'], // dunkleres Band um den Bauch
  rim: ['#a85f2c', '#d48c50'], // Rand, Kupfer (bis zur ersten Fahrt Gold)
  leg: ['#7a4a2a', '#94603a'],
  foot: ['#4a3a32', '#5e4a3e'], // Tellerfüße aus Basalt
  brass: ['#c9973e', '#e3b45a'], // Fassung der Bullaugen, Kesselpfeife, Henkel
  glass: '#2e3a46',
  glint: '#ffe9a8',
  lid: ['#b06a34', '#d9904f'],
  knob: ['#7a4a2a', '#94603a'],
  cushion: ['#f2c98a', '#ffe0a8'], // weiches Kissen in Vanille
  steam: ['#f4f7fa', '#ffffff'], // Dampfringe: weiß, nie grau
  bubble: ['#ffb347', '#ffe9a8'], // die große Blase im See: Honig mit Glanz in Vanille, nie Rot
  digit: '#ffe9a8', // Ziffer der Höhepunkte: Vanille, leuchtet weich
} as const;

/** Feinheit: Topf, Deckel und Rand aus Metall, Beine in Lack, Kissen aus Stoff, Füße schlicht */
const TOPF_DRESS: Dress = {
  [COPPER[0]]: { skin: 'metall' },
  [TOPF_COLORS.band[0]]: { skin: 'metall' },
  [TOPF_COLORS.rim[0]]: { skin: 'metall' },
  [TOPF_COLORS.lid[0]]: { skin: 'metall' },
  [TOPF_COLORS.brass[0]]: { skin: 'metall' },
  [TOPF_COLORS.leg[0]]: { skin: 'lack' },
  [TOPF_COLORS.cushion[0]]: { skin: 'stoff' },
};

/** Halbe Breite des Topfs, Unterkante seines Bauchs, Oberkante der Wand */
const HW = 0.4;
const LOW = 0.2;
const TOP = 0.64;
/** Dicke der Wand */
const WALL = 0.08;

/** Stummelbein mit Tellerfuß an (f, r), um `lift` angehoben (stapfen) */
const leg = (f: number, r: number, lift: number): Part[] =>
  dress(
    [
      [f - 0.1, r - 0.1, lift, 0.2, 0.2, 0.04, ...TOPF_COLORS.foot],
      [f - 0.06, r - 0.06, lift + 0.04, 0.12, 0.12, LOW - 0.04 - lift + 0.02, ...TOPF_COLORS.leg],
    ],
    TOPF_DRESS,
  );
/** Die Beine paarweise über Kreuz (vorn rechts mit hinten links): Schritt 0 alle unten, 1 und 2 je ein Paar oben */
const LEGS = [0, 1, 2].map((step) =>
  [
    [0.22, 0.22],
    [-0.22, -0.22],
    [0.22, -0.22],
    [-0.22, 0.22],
  ].flatMap(([f, r], i) => leg(f!, r!, step && i < 2 === (step === 1) ? 0.06 : 0)),
);

/** Bauch und Wände: unten schmaler (rund), die Wand rings um die Figur, ein dunkles Band um den Bauch */
const POT: readonly Part[] = dress(
  [
    [-HW + 0.08, -HW + 0.08, LOW - 0.02, 2 * HW - 0.16, 2 * HW - 0.16, 0.06, ...COPPER],
    [-HW, -HW, LOW + 0.04, 2 * HW, 2 * HW, 0.1, ...COPPER], // Boden des Innenraums
    [HW - WALL, -HW, LOW + 0.14, WALL, 2 * HW, TOP - LOW - 0.14, ...COPPER], // vorn
    [-HW, -HW, LOW + 0.14, WALL, 2 * HW, TOP - LOW - 0.14, ...COPPER], // hinten
    [-HW + WALL, -HW, LOW + 0.14, 2 * HW - 2 * WALL, WALL, TOP - LOW - 0.14, ...COPPER], // links
    [-HW + WALL, HW - WALL, LOW + 0.14, 2 * HW - 2 * WALL, WALL, TOP - LOW - 0.14, ...COPPER], // rechts
    [HW - 0.004, -HW + 0.02, 0.3, 0.012, 2 * HW - 0.04, 0.06, TOPF_COLORS.band[0]], // Band vorn
    [-HW - 0.008, -HW + 0.02, 0.3, 0.012, 2 * HW - 0.04, 0.06, TOPF_COLORS.band[0]],
    [-HW + 0.02, -HW - 0.008, 0.3, 2 * HW - 0.04, 0.012, 0.06, TOPF_COLORS.band[0]],
    [-HW + 0.02, HW - 0.004, 0.3, 2 * HW - 0.04, 0.012, 0.06, TOPF_COLORS.band[0]],
    [-0.28, -0.28, LOW + 0.14, 0.56, 0.56, 0.1, ...TOPF_COLORS.cushion], // Kissen drin
  ],
  TOPF_DRESS,
);

/** Der Rand obenauf, vier Leisten; Gold bis zur ersten Fahrt */
const rim = (gold: boolean): Part[] => {
  const [s, t] = gold ? [GOLD.side, GOLD.top] : TOPF_COLORS.rim;
  const parts: Part[] = [
    [HW - WALL - 0.02, -HW - 0.02, TOP, WALL + 0.04, 2 * HW + 0.04, 0.05, s, t],
    [-HW - 0.02, -HW - 0.02, TOP, WALL + 0.04, 2 * HW + 0.04, 0.05, s, t],
    [-HW + WALL + 0.02, -HW - 0.02, TOP, 2 * HW - 2 * WALL - 0.04, WALL + 0.04, 0.05, s, t],
    [-HW + WALL + 0.02, HW - WALL - 0.02, TOP, 2 * HW - 2 * WALL - 0.04, WALL + 0.04, 0.05, s, t],
  ];
  return gold ? parts : dress(parts, TOPF_DRESS);
};

/** Zwei Henkel als Ohren an den Seiten (runde Bügel aus Messing) */
const EARS: readonly Part[] = dress(
  [-1, 1].flatMap((side): Part[] => {
    const r = side < 0 ? -HW - 0.1 : HW;
    return [
      [-0.12, r, 0.48, 0.04, 0.1, 0.12, ...TOPF_COLORS.brass],
      [0.08, r, 0.48, 0.04, 0.1, 0.12, ...TOPF_COLORS.brass],
      [-0.12, r, 0.58, 0.24, 0.1, 0.04, ...TOPF_COLORS.brass],
    ];
  }),
  TOPF_DRESS,
);

/** Gesicht vorn: zwei Bullaugen (Fassung, Glas, Glanzpunkt; nur von vorn) und die Tülle als Nase */
const FACE: readonly Part[] = [
  ...[-0.17, 0.17].flatMap((r): Part[] => [
    fine([HW, r - 0.08, 0.4, 0.014, 0.16, 0.16, ...TOPF_COLORS.brass], { skin: 'metall' }),
    [HW + 0.014, r - 0.055, 0.425, 0.01, 0.11, 0.11, TOPF_COLORS.glass, null, 'f'],
    [HW + 0.024, r - 0.04, 0.48, 0.008, 0.035, 0.035, TOPF_COLORS.glint, null, 'f'],
  ]),
  ...dress(
    [
      [HW, -0.05, 0.28, 0.12, 0.1, 0.08, ...COPPER], // Tülle
      [HW + 0.1, -0.05, 0.32, 0.06, 0.1, 0.1, ...COPPER], // ihr Ende schaut nach oben
    ],
    TOPF_DRESS,
  ),
];

/** Hinterkante des Topfs (dort hängt der Deckel) und Oberkante des offenen Deckels, auf ihr der Knauf */
const BACK = -HW - 0.02;
const LID = TOP + 0.56;
/**
 * Der Deckel steht offen, nach hinten geklappt wie ein Sonnendach: zwei Hälften, die obere eine Stufe weiter hinten (so
 * liest er sich in 2D und 3D als schräg), auf seiner Oberkante der Knauf mit der Kesselpfeife. Hinter der Figur, nie
 * über ihr: Von oben sieht man das Kind im Topf
 */
const LID_PARTS: readonly Part[] = dress(
  [
    [BACK - 0.04, -HW + 0.06, TOP + 0.02, 0.06, 2 * HW - 0.12, 0.28, ...TOPF_COLORS.lid],
    [BACK - 0.1, -HW + 0.06, TOP + 0.3, 0.06, 2 * HW - 0.12, LID - TOP - 0.3, ...TOPF_COLORS.lid],
    [BACK - 0.13, -0.07, LID, 0.12, 0.14, 0.06, ...TOPF_COLORS.knob], // Knauf
    [BACK - 0.11, -0.04, LID + 0.06, 0.08, 0.08, 0.06, ...TOPF_COLORS.brass], // Kesselpfeife
  ],
  TOPF_DRESS,
);
/**
 * Der Deckel zu (Gute Nacht, Aufgabe 10): flach oben auf dem Topf, in der Mitte der Knauf mit der Kesselpfeife. Nur ohne
 * Figur, dann liegt er niemandem auf dem Kopf
 */
const LID_SHUT: readonly Part[] = dress(
  [
    [-HW + 0.02, -HW + 0.02, TOP, 2 * HW - 0.04, 2 * HW - 0.04, 0.06, ...TOPF_COLORS.lid],
    [-0.07, -0.07, TOP + 0.06, 0.14, 0.14, 0.06, ...TOPF_COLORS.knob], // Knauf
    [-0.04, -0.04, TOP + 0.12, 0.08, 0.08, 0.06, ...TOPF_COLORS.brass], // Kesselpfeife
  ],
  TOPF_DRESS,
);
/** Glitzi sitzt auf dem Knauf (#96: `RideSpec.perch`, `RideBody.spare`): verkleinert, über der Kesselpfeife */
export const TOPF_SPARE = { f: BACK - 0.07, r: 0, z: LID + 0.12, scale: 0.36 } as const;

/** Die Figur sitzt im Topf: ohne Beine, der Rand reicht ihr bis zur Brust */
const FIGURE: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f, r, z + 0.06, ...rest]);

/**
 * Der Stapftopf: Beine im Schritt `step` (0 still, 1 und 2 stapfend), goldener Rand bis zur ersten Fahrt (`gold`), die
 * Figur darin (`rider`), der Deckel zu zur guten Nacht (`shut`, nur ohne Figur)
 */
export const topfParts = (k: { step?: number; gold?: boolean; rider?: boolean; shut?: boolean }): Part[] => [
  ...(LEGS[k.step ?? 0] ?? LEGS[0]!),
  ...potParts(k),
  ...(k.shut && !k.rider ? LID_SHUT : LID_PARTS),
];

/**
 * Der Topf allein, ohne Beine und Deckel: Bauch mit Kissen, Rand (Gold bis zur ersten Fahrt), Henkel, Gesicht und die
 * Figur darin (`rider`). Der Drehkran (#96, Aufgabe 8) hängt genau diesen Topf an seinen Arm
 */
export const potParts = (k: { gold?: boolean; rider?: boolean }): Part[] => [
  ...POT,
  ...rim(!!k.gold),
  ...EARS,
  ...FACE,
  ...(k.rider ? FIGURE : []),
];
/** Maße des Topfs: halbe Breite, Unterkante des Bauchs, Oberkante der Wand (in seinen Maßen) */
export const POT_SIZE = { hw: HW, low: LOW, top: TOP } as const;

/** Vorn am Topf: dort kommen die Dampfringe aus der Tülle (in seinen Maßen) */
export const SPOUT = { f: HW + 0.13, z: 0.44 } as const;
/** Der Knauf: dort pfeift es (in seinen Maßen) */
export const KNOB_Z = LID + 0.12;

/** Ein Dampfring, flach liegend, `k` groß: vier weiße Leisten im Quadrat */
export const ringParts = (k: number): Part[] => {
  const w = 0.3 * k;
  const t = 0.06 * k;
  return [
    [-w, -w, 0, 2 * w, t, t, ...TOPF_COLORS.steam],
    [-w, w - t, 0, 2 * w, t, t, ...TOPF_COLORS.steam],
    [-w, -w + t, 0, t, 2 * w - 2 * t, t, ...TOPF_COLORS.steam],
    [w - t, -w + t, 0, t, 2 * w - 2 * t, t, ...TOPF_COLORS.steam],
  ];
};

/** Die große Blase im See, `k` (0 … 1) aufgewölbt: eine runde Kuppel aus Honig mit Glanzpunkt */
export const bubbleParts = (k: number): Part[] => {
  const h = 0.1 + 0.3 * k;
  return [
    [-0.36, -0.36, 0, 0.72, 0.72, h * 0.5, ...TOPF_COLORS.bubble],
    [-0.26, -0.26, h * 0.5, 0.52, 0.52, h * 0.35, ...TOPF_COLORS.bubble],
    [-0.14, -0.14, h * 0.85, 0.28, 0.28, h * 0.15, ...TOPF_COLORS.bubble],
    [0.06, -0.16, h * 0.7, 0.06, 0.06, 0.04, TOPF_COLORS.digit],
  ];
};

/** So groß ist ein Pixel der Ziffer über dem Topf (Felder) */
const PX = 0.1;
/** Die Ziffer `n` groß über dem Topf, zur Kamera, in Vanille, leuchtet weich (von vorn liegt „rechts“ links im Bild) */
export const digitParts = (n: number): Part[] =>
  (DIGITS[n] ?? []).flatMap((line, row) =>
    [...line].flatMap((ch, col): Part[] =>
      ch === '#'
        ? [fine([0, (1 - col) * PX - PX / 2, (4 - row) * PX, 0.04, PX, PX, TOPF_COLORS.digit], { halo: true })]
        : [],
    ),
  );
