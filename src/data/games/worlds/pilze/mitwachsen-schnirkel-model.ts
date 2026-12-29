// Modell von Schnecke Schnirkel mit dem Blattwägelchen, dem Pendel des Pilzwalds (#298 PZ10, Konzept „Das Fahrzeug:
// Schnecke Schnirkel mit dem Blattwägelchen“), nur im Paket des Pilzwalds (Teile wie in `front.ts`: vorn, rechts, unten,
// Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik, fein). Vorn die große, freundliche Kristallschnecke: ein langer,
// heller Fuß, der beim Gleiten wellt (`WAVE_STEPS` Stellungen, `wave`), vorn der Kopf mit großen Augen, Bäckchen und
// zwei Fühlern mit runden Knöpfchen, auf dem Rücken das Haus aus rosa Kristall (Konzept Teil G: „Schnirkels Haus
// #f4a6cc, glimmt“) mit einer hellen Windung; oben auf dem Haus sitzt Glitzi (`SCHNIRKEL_SPARE`, hoch über dem Kopf des
// Kinds: so sieht man sie aus der Spielhöhe). Hinten an zwei Ranken das Blattwägelchen: ein grünes Blatt mit Rand auf
// vier kleinen Rädern aus Pilzstiel-Scheiben, darin ein Moospolster, auf dem das Kind sitzt; hinten am Blatt ein kleiner
// Wimpel mit blauem Pilzhut (Wimpel `pilz`). Bis zur ersten Fahrt hat der Rand des Blatts einen goldenen Saum (nur dort
// kann das Kind etwas tun: einsteigen); sonst kein Gold, nichts Rotes. Abends glimmt das Haus (`lit`, `halo`). Dazu der
// Halteplatz an beiden Halten: ein großes, flaches Blatt mit Adern. Die Glitzerspur hinter ihr (Silber und Rosa, kein
// Gold) zeichnet mitwachsen-schnirkel-look.ts aus `spurParts`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schnirkel)

import type { Fine, Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { PILZE_COLORS } from './mitwachsen-pilze';

/** Farben von Schnirkel und dem Blattwägelchen, je Seite und Oberseite */
export const SCHNIRKEL_COLORS = {
  foot: ['#d4c2ab', '#e2d3bf'], // Fuß und Kopf: helles Beige, heller als die kleine Kristallschnecke
  footDeep: ['#b8a58c', '#c7b49b'], // Wellen am Fuß, Unterkante
  feeler: ['#a8937a', '#d4c2ab'], // Fühler mit Knöpfchen
  house: ['#e48fbb', '#f4a6cc'], // das Haus aus rosa Kristall (Konzept: #f4a6cc)
  houseDeep: ['#c9709f', '#d985b2'], // Facetten
  coil: ['#f6c2db', '#fbd9ea'], // die helle Windung; glimmt abends
  eye: '#2b2420',
  cheek: '#f0c0a4', // Bäckchen in Pfirsich
  smile: '#5a3a28',
  leaf: ['#4f8a4a', '#64a35c'], // das Blatt des Wägelchens: Waldgrün wie das Blatt der Hutrutsche
  vein: ['#86bd6c', '#9fd083'],
  moss: PILZE_COLORS.rutsche.polster, // das Moospolster im Blatt: hell wie das der Hutrutsche
  vine: ['#5e7a3e', '#74924c'], // die Ranken, an denen sie zieht
  wheel: PILZE_COLORS.stalk, // Räder aus Pilzstiel-Scheiben
  hub: ['#c7b294', '#d4c0a4'],
  pole: ['#8a6c50', '#9c7c5e'], // Stab des Wimpels
  cap: PILZE_COLORS.hut.blau.cap, // der Wimpel: ein kleiner blauer Pilzhut
  dot: PILZE_COLORS.riese.tupfen,
  pad: ['#5d8f52', '#6fa463'], // Halteplatz: ein großes, flaches Blatt
  padVein: '#8cc070',
} as const;
const C = SCHNIRKEL_COLORS;

const LACK: Fine = { skin: 'lack' };
/** Feinheit: glänzendes Kristallhaus, Blatt mit Blattmuster, Rad und Stab Holz-matt; die Windung glimmt nur abends */
const SCHNIRKEL_DRESS: Dress = {
  [C.house[0]]: LACK,
  [C.houseDeep[0]]: LACK,
  [C.leaf[0]]: { skin: 'blatt' },
  [C.pad[0]]: { skin: 'blatt' },
  [C.pole[0]]: { skin: 'holz' },
  [C.foot[0]]: {},
  [C.footDeep[0]]: {},
  [C.moss[0]]: {},
  [C.wheel[0]]: {},
  [C.cap[0]]: {},
  [GOLD.side]: {},
};
/** Die helle Windung abends: leuchtet aus sich (`halo`) */
const GLOW: Dress = { [C.coil[0]]: { halo: true } };

/** Ein Teil auf beiden Seiten: wie angegeben und an der Mitte (rechts = 0) gespiegelt */
const both = ([f, r, ...rest]: Part): Part[] => [
  [f, r, ...rest],
  [f, -r - rest[2], ...rest],
];

/** Ein runder Körper (acht Ecken) um die Mitte (vorn `cf`, quer 0), Halbmesser `r`, Höhe `z` bis `z + h` */
const round = (cf: number, r: number, z: number, h: number, col: readonly [string, string]): Part[] => [
  [cf - r, -r * 0.62, z, 2 * r, r * 1.24, h, ...col],
  [cf - r * 0.62, -r, z, r * 1.24, 2 * r, h, ...col],
];

// ——— Schnirkel vorn ———
/** Ihr Fuß reicht von `FOOT_B` bis `FOOT_F` nach vorn, so hoch und halb so breit */
const FOOT_B = 0.02;
const FOOT_F = 0.92;
const FOOT_H = 0.12;
export const FOOT_HW = 0.2;
/** Mitte ihres Hauses (vorn) und seine Oberkante: Dort sitzt Glitzi */
const HOUSE_F = 0.34;
export const HOUSE_TOP = 1.02;
/** So viele Stellungen hat die Welle ihres Fußes (je eine Wellenlänge) */
export const WAVE_STEPS = 3;

/** Der Fuß, die Welle in Stellung `wave`: drei flache Buckel je Seite, die mit dem Weg nach hinten laufen */
function foot(wave: number): Part[] {
  const out: Part[] = [
    [FOOT_B, -FOOT_HW, 0, FOOT_F - FOOT_B, 2 * FOOT_HW, FOOT_H, ...C.foot],
    [FOOT_B - 0.06, -FOOT_HW + 0.06, 0, 0.06, 2 * FOOT_HW - 0.12, FOOT_H * 0.6, ...C.foot], // hinten rund auslaufend
    [FOOT_B, -FOOT_HW - 0.01, 0, FOOT_F - FOOT_B, 2 * FOOT_HW + 0.02, 0.025, ...C.footDeep], // Saum unten
  ];
  const span = (FOOT_F - FOOT_B) / 3;
  const shift = (wave / WAVE_STEPS) * span;
  for (let i = 0; i < 3; i++) {
    const f = FOOT_B + ((i * span + span - shift) % (3 * span)) + 0.02;
    if (f + 0.12 > FOOT_F) continue;
    out.push(...both([f, -FOOT_HW - 0.012, 0.03, 0.12, 0.014, FOOT_H - 0.03, ...C.footDeep]));
  }
  return out;
}

/** Hals und Kopf vorn, mit Augen (nur von vorn zu sehen), Bäckchen, Lächeln und zwei Fühlern mit Knöpfchen */
const HEAD: readonly Part[] = [
  [0.68, -0.15, FOOT_H, 0.22, 0.3, 0.2, ...C.foot], // Hals
  [0.72, -0.17, FOOT_H + 0.16, 0.26, 0.34, 0.24, ...C.foot], // Kopf
  [0.76, -0.13, FOOT_H + 0.4, 0.18, 0.26, 0.05, ...C.foot], // runde Stirn
  ...both([0.82, -0.1, FOOT_H + 0.44, 0.04, 0.04, 0.24, ...C.feeler]), // zwei Fühler …
  ...both([0.805, -0.115, FOOT_H + 0.66, 0.07, 0.07, 0.07, ...C.feeler]), // … mit runden Knöpfchen
  ...both([0.98, -0.1, FOOT_H + 0.26, 0.01, 0.07, 0.08, C.eye, C.eye, 'f']), // große Augen
  ...both([1.0, -0.072, FOOT_H + 0.31, 0.005, 0.025, 0.025, '#ffffff', '#ffffff', 'f']), // Lichtpunkte in den Augen
  [0.98, -0.05, FOOT_H + 0.2, 0.01, 0.1, 0.015, C.smile, C.smile, 'f'], // Lächeln
  ...both([0.9, -0.172, FOOT_H + 0.22, 0.06, 0.005, 0.05, C.cheek, C.cheek]), // Bäckchen
];

/** Das Haus aus rosa Kristall auf dem Rücken: rund gestuft, mit Facetten und einer hellen Windung (`coil`) an jeder Seite */
function house(lit: boolean): Part[] {
  const body: Part[] = [
    ...round(HOUSE_F, 0.3, FOOT_H, 0.22, C.houseDeep),
    ...round(HOUSE_F, 0.36, FOOT_H + 0.2, 0.36, C.house),
    ...round(HOUSE_F, 0.3, FOOT_H + 0.56, 0.2, C.house),
    ...round(HOUSE_F, 0.2, FOOT_H + 0.76, HOUSE_TOP - FOOT_H - 0.76, C.house),
    ...both([HOUSE_F - 0.22, -0.37, FOOT_H + 0.28, 0.44, 0.006, 0.22, ...C.houseDeep]), // Facetten an den Seiten
  ];
  // die Windung: ein heller Ring außen an jeder Seite, nach innen kleiner (Schneckenhaus)
  const coil: Part[] = [
    ...both([HOUSE_F - 0.18, -0.372, FOOT_H + 0.22, 0.36, 0.008, 0.05, ...C.coil]),
    ...both([HOUSE_F - 0.18, -0.372, FOOT_H + 0.52, 0.36, 0.008, 0.05, ...C.coil]),
    ...both([HOUSE_F + 0.14, -0.372, FOOT_H + 0.22, 0.05, 0.008, 0.35, ...C.coil]),
    ...both([HOUSE_F - 0.18, -0.372, FOOT_H + 0.22, 0.05, 0.008, 0.25, ...C.coil]),
    ...both([HOUSE_F - 0.06, -0.374, FOOT_H + 0.32, 0.14, 0.008, 0.12, ...C.coil]),
  ];
  return [...dress(body, SCHNIRKEL_DRESS), ...(lit ? dress(coil, GLOW) : coil)];
}

// ——— das Blattwägelchen hinten ———
/** Das Blatt reicht von `LEAF_B` bis `LEAF_F` nach vorn; sein Boden liegt so hoch (über den Rädern) */
const LEAF_B = -0.86;
const LEAF_F = -0.08;
export const LEAF_Z = 0.14;
const LEAF_HW = 0.38;
/** So hoch liegt das Moospolster im Blatt: Darauf sitzt das Kind */
export const SEAT_Z = LEAF_Z + 0.1;
const LEAF_MID = (LEAF_B + LEAF_F) / 2;

/** Vier kleine Räder aus Pilzstiel-Scheiben, je vorn und hinten außen am Blatt */
const WHEELS: readonly Part[] = [LEAF_B + 0.16, LEAF_F - 0.16].flatMap((f) => [
  ...both([f - 0.08, -LEAF_HW - 0.04, 0, 0.16, 0.05, 0.16, ...C.wheel]),
  ...both([f - 0.03, -LEAF_HW - 0.06, 0.05, 0.06, 0.02, 0.06, ...C.hub]),
]);

/** Das Blatt mit Rand, Adern, Moospolster und Ranken nach vorn zu Schnirkel; der Rand bis zur ersten Fahrt mit Goldsaum */
function leaf(gold: boolean): Part[] {
  const [rs, rt]: readonly [string, string] = gold ? [GOLD.side, GOLD.top] : C.leaf;
  const floor: Part[] = [
    [LEAF_B + 0.06, -LEAF_HW + 0.04, LEAF_Z, LEAF_F - LEAF_B - 0.12, 2 * LEAF_HW - 0.08, 0.05, ...C.leaf],
    [LEAF_B + 0.14, -LEAF_HW, LEAF_Z, LEAF_F - LEAF_B - 0.28, 2 * LEAF_HW, 0.05, ...C.leaf],
    [LEAF_B, -LEAF_HW + 0.12, LEAF_Z, LEAF_F - LEAF_B, 2 * LEAF_HW - 0.24, 0.05, ...C.leaf],
    [LEAF_B + 0.1, -LEAF_HW + 0.06, LEAF_Z - 0.04, LEAF_F - LEAF_B - 0.2, 2 * LEAF_HW - 0.12, 0.04, ...C.vine], // Unterseite
  ];
  const rim: Part[] = [
    ...both([LEAF_B + 0.14, -LEAF_HW, LEAF_Z + 0.05, LEAF_F - LEAF_B - 0.28, 0.06, 0.1, rs, rt]), // die Seiten
    [LEAF_B, -LEAF_HW + 0.12, LEAF_Z + 0.05, 0.06, 2 * LEAF_HW - 0.24, 0.18, rs, rt], // hinten höher (Lehne)
    [LEAF_F - 0.06, -LEAF_HW + 0.12, LEAF_Z + 0.05, 0.06, 2 * LEAF_HW - 0.24, 0.06, rs, rt], // vorn niedrig
  ];
  const veins: Part[] = [
    [LEAF_B + 0.06, -0.012, LEAF_Z + 0.05, LEAF_F - LEAF_B - 0.12, 0.024, 0.008, ...C.vein],
    ...both([LEAF_MID - 0.2, -LEAF_HW + 0.08, LEAF_Z + 0.05, 0.024, 0.28, 0.008, ...C.vein]),
  ];
  const moss: Part[] = [
    [LEAF_MID - 0.24, -0.22, LEAF_Z + 0.05, 0.44, 0.44, 0.05, ...C.moss], // das Moospolster, darauf sitzt das Kind
    [LEAF_MID - 0.18, -0.26, LEAF_Z + 0.05, 0.32, 0.52, 0.04, ...C.moss],
  ];
  const vines: Part[] = both([LEAF_F - 0.02, -0.2, LEAF_Z + 0.02, FOOT_B - LEAF_F + 0.12, 0.03, 0.03, ...C.vine]);
  return [
    ...dress(floor, SCHNIRKEL_DRESS),
    ...(gold ? rim : dress(rim, SCHNIRKEL_DRESS)),
    ...veins,
    ...dress(moss, SCHNIRKEL_DRESS),
    ...vines,
  ];
}

/** Der Wimpel hinten links am Blatt: ein dünner Stab, oben ein kleiner blauer Pilzhut mit hellen Tupfen */
const PENNANT: readonly Part[] = dress(
  [
    [LEAF_B + 0.04, -LEAF_HW + 0.02, LEAF_Z + 0.05, 0.03, 0.03, 0.58, ...C.pole],
    [LEAF_B - 0.05, -LEAF_HW - 0.07, LEAF_Z + 0.6, 0.21, 0.21, 0.07, ...C.cap],
    [LEAF_B - 0.01, -LEAF_HW - 0.03, LEAF_Z + 0.67, 0.13, 0.13, 0.05, ...C.cap],
    [LEAF_B - 0.03, -LEAF_HW - 0.05, LEAF_Z + 0.67, 0.035, 0.035, 0.008, ...C.dot],
    [LEAF_B + 0.08, -LEAF_HW + 0.03, LEAF_Z + 0.67, 0.035, 0.035, 0.008, ...C.dot],
  ],
  SCHNIRKEL_DRESS,
);

/** Das Kind sitzt auf dem Moospolster im Blatt, ohne Beine; der Rand reicht ihm bis zur Hüfte */
const FIGURE: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f + LEAF_MID + 0.02, r, z - 0.12 + SEAT_Z, ...rest]);

/**
 * Glitzi sitzt oben auf Schnirkels Haus (`RideSpec.perch`, `RideBody.spare`; Konzept: „Glitzis Platz: oben auf
 * Schnirkels Haus, gut zu sehen aus der Spielhöhe“): verkleinert, hoch über dem Kopf des Kinds, von jeder Seite zu sehen
 */
export const SCHNIRKEL_SPARE = { f: HOUSE_F, r: 0, z: HOUSE_TOP, scale: 0.5 } as const;

/** Wie Schnirkel gerade aussieht: Stellung der Welle (`wave`, 0 … `WAVE_STEPS` − 1), glimmendes Haus, Kind, Goldsaum */
export type SchnirkelLook = { wave?: number; lit?: boolean; rider?: boolean; gold?: boolean };

/** Schlüssel des Modells zu einem Aussehen (je Aussehen ein Modell): Stellung, dann die Schalter */
export const schnirkelKey = (k: SchnirkelLook): string => `${k.wave ?? 0}:${+!!k.lit}${+!!k.rider}${+!!k.gold}`;

/** Schnirkel mit dem Blattwägelchen in diesem Aussehen */
export const schnirkelParts = (k: SchnirkelLook): Part[] => {
  const w = (((k.wave ?? 0) % WAVE_STEPS) + WAVE_STEPS) % WAVE_STEPS;
  return [
    ...dress([...foot(w), ...HEAD], SCHNIRKEL_DRESS),
    ...house(!!k.lit),
    ...dress(WHEELS, SCHNIRKEL_DRESS),
    ...leaf(!!k.gold),
    ...PENNANT,
    ...(k.rider ? FIGURE : []),
  ];
};

/** Halteplatz: ein großes, flaches Blatt mit Mittelader und Seitenadern, flach unter Schnirkel (an beiden Halten) */
export const SCHNIRKEL_PAD: readonly Part[] = dress(
  [
    [-0.7, -0.42, 0, 1.4, 0.84, 0.02, ...C.pad],
    [-0.56, -0.5, 0, 1.12, 1.0, 0.02, ...C.pad],
    [-0.66, -0.012, 0.02, 1.32, 0.024, 0.002, C.padVein, C.padVein],
    ...[-0.4, -0.05, 0.3].flatMap((f) => both([f, -0.44, 0.02, 0.024, 0.42, 0.002, C.padVein, C.padVein])),
  ],
  SCHNIRKEL_DRESS,
);

/** Ein Glanzpunkt der Glitzerspur hinter ihr (Größe 0 … 1, `pink`: Rosa statt Silber), flach auf dem Boden */
export const spurParts = (size: number, pink: boolean): Part[] => {
  const [s, t] = pink ? PILZE_COLORS.orte.rosa : PILZE_COLORS.orte.silber;
  const a = 0.05 + 0.07 * size;
  return [
    [-a / 2, -a / 2, 0.005, a, a, 0.01, s, t],
    [-a / 4, -a, 0.005, a / 2, 2 * a, 0.008, s, t],
  ];
};
