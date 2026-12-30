// Modell des Tretboots „Plitsch“ der Wasserwelt (#336 R3a, Aussehen seit R3b), nur im Welt-Paket der Wasserwelt (Teile
// wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik). Ein rundes Tretboot in
// Meertürkis mit Bord in Creme (gestuft rund), vorn ein freundlicher Pelikankopf (der Pelikan wohnt schon an der Brücke):
// weißer Hals und Kopf, Augen an beiden Seiten, Bäckchen in Pfirsich, langer heller Schnabel mit Tasche in Pfirsich;
// an den Seiten graue Flügel mit dunkleren Spitzen, hinten ein kleines Schaufelrad (zwei Stellungen, im Bild dreht es
// sich, solange das Boot fährt). So sieht es anders aus als das Muschelboot (rosa Schale) und das Glasbodenboot (lang, mit
// Sonnendach). Glitzi sitzt auf dem Kopf des Pelikans (`TRET_SPARE`, je Haltung). Unter dem Bogen der Plankenbrücke duckt
// sich der Pelikan (`TretPose`: `up`, `half`, `duck`): Geduckt bleibt alles, was höher liegt als die Stufen an den Enden
// des Bogens, nah genug an der Mitte, dass nichts sie streift, wie das Boot auch gedreht ist (Test). Das Kind sitzt in der
// Mitte; bis zur ersten Fahrt eine goldene Leiste auf dem Bord (Aktion: hier steigt man ein).
// Dazu die Bojen, die das Gebiet des Tretboots von der Runde des Glasbodenboots trennen: hell, rund, mit einem
// türkisfarbenen Band, kein Rot, kein Gold; und die Seerosen im Westteil des Sees (#336 R3b): runde grüne Blätter mit
// Kerbe, darauf eine Knospe, halb offen oder eine offene Blüte in Weiß und hellem Rosa mit Mitte in Pfirsich (kein Gold:
// Gold heißt Aktion, die Seerosen sind keine).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt (#336 R3a: Tretboot)“)

import type { Fine, Part } from '../../../../lib/games/front';
import { LOOK, figureParts } from '../../mitwachsen';
import { FIGURE_LEGS, dress, type Dress } from '../../mitwachsen-fine';
import { GOLD } from '../../mitwachsen-portals';
import { WASSER_ANIMAL_COLORS as A } from './mitwachsen-wasser-models';

/** Farben des Tretboots und der Bojen, je Seite und Oberseite */
export const TRET_COLORS = {
  hull: ['#3f9fb6', '#56b5c9'], // Meertürkis (wie die Decke des Betts und der Streifen des Glasbodenboots)
  rim: ['#efe3c6', '#f8f0dc'], // Creme auf dem Bord
  keel: '#2f7487', // Unterkante, nass
  seat: ['#efe3c6', '#f8f0dc'], // der Sitz in Creme
  floor: ['#8fcfdb', '#b4e2ea'], // Boden innen, hell
  wheel: ['#efe3c6', '#f8f0dc'], // Schaufelrad hinten
  paddle: ['#56b5c9', '#6cc3d4'], // eine Schaufel in Türkis: So sieht man das Rad drehen
  hub: '#2f7487',
  // der Pelikan (Farben wie der Pelikan an der Brücke, src/data/games/worlds/wasser/mitwachsen-wasser-models.ts)
  white: [A.white, A.whiteTop],
  beak: [A.pelBeak, A.pelBeak],
  pouch: [A.pouch, A.pouch],
  eye: A.eye,
  cheek: A.cheek,
  wing: [A.wing, A.wingTop],
  wingTip: [A.wingTip, A.wingTip],
  buoy: ['#f1ece0', '#fbf8f0'], // Boje: hell
  band: ['#3f9fb6', '#56b5c9'], // ihr Band in Meertürkis
} as const;

const LACK: Fine = { skin: 'lack' };
const FELL: Fine = { skin: 'fell' };

/** So tief liegt der Rumpf im Wasser (unter der Wasserlinie) */
export const TRET_DRAFT = 0.1;
/** Halber Durchmesser des runden Rumpfs (Felder) */
export const TRET_R = 0.46;
const WALL = 0.3; // Höhe der Bordwand
/** Oberkante des Sitzes über dem Kiel */
export const TRET_SEAT = 0.22;
/** So weit sitzt die Figur tiefer als sie steht: Ihr Rumpf (über den Beinen bei 0,34) beginnt auf dem Sitz */
const SIT_DROP = 0.34 - TRET_SEAT;

/** So viele Lagen quer hat alles Runde (gestuft rund) */
const SLICES = 7;
/** Halbe Breite eines Kreises mit Halbmesser `r` in der Lage `i` (Mitte der Lage) */
const halfAt = (r: number, i: number, n = SLICES) => {
  const mid = -r + (2 * r * (i + 0.5)) / n;
  return Math.sqrt(Math.max(0, r * r - mid * mid)) * 1.03;
};

/** Eine runde Scheibe aus Quadern (gestuft rund): Lagen quer, zum Rand hin schmaler; `n` Lagen */
function round(r: number, z: number, h: number, side: string, top: string, n = SLICES): Part[] {
  return Array.from({ length: n }, (_, i): Part => {
    const half = halfAt(r, i, n);
    return [-r + (2 * r * i) / n, -half, z, (2 * r) / n, 2 * half, h, side, top];
  });
}

/**
 * Ein runder Ring aus Quadern (Bord): außen Halbmesser `r`, `w` breit; je Lage zwei Stücke links und rechts, vorn und
 * hinten, wo innen nichts mehr ist, die ganze Lage
 */
function ring(r: number, w: number, z: number, h: number, side: string, top: string): Part[] {
  const inner = r - w;
  return Array.from({ length: SLICES }, (_, i): Part[] => {
    const f0 = -r + (2 * r * i) / SLICES;
    const len = (2 * r) / SLICES;
    const ho = halfAt(r, i);
    const mid = f0 + len / 2;
    const hi = Math.abs(mid) < inner ? Math.sqrt(inner * inner - mid * mid) : 0;
    if (hi < 0.04) return [[f0, -ho, z, len, 2 * ho, h, side, top]];
    return [
      [f0, -ho, z, len, ho - hi, h, side, top],
      [f0, hi, z, len, ho - hi, h, side, top],
    ];
  }).flat();
}

/** Ein Teil und sein Spiegelbild (rechts und links) */
const both = ([f, r, z, l, w, h, ...rest]: Part): Part[] => [
  [f, r, z, l, w, h, ...rest],
  [f, -r - w, z, l, w, h, ...rest],
];

/** Rumpf, Bordwand, innen der helle Boden und der Sitz; an den Seiten die Flügel */
const HULL: readonly Part[] = [
  ...round(TRET_R - 0.05, 0, 0.06, TRET_COLORS.keel, TRET_COLORS.keel),
  ...round(TRET_R, 0.04, 0.12, ...TRET_COLORS.hull), // der Boden des Rumpfs
  ...round(TRET_R - 0.09, 0.16, 0.006, ...TRET_COLORS.floor), // innen hell
  ...ring(TRET_R, 0.09, 0.16, WALL - 0.18, ...TRET_COLORS.hull), // Bordwand
  ...ring(TRET_R + 0.01, 0.11, WALL - 0.02, 0.05, ...TRET_COLORS.rim), // Creme oben auf dem Bord
  [-0.11, -0.2, 0.16, 0.22, 0.4, TRET_SEAT - 0.16, ...TRET_COLORS.seat],
  // die Flügel des Pelikans an den Seiten, grau, nach hinten mit dunkleren Spitzen
  ...both([-0.3, 0.44, 0.12, 0.34, 0.05, 0.13, ...TRET_COLORS.wing]),
  ...both([-0.38, 0.4, 0.13, 0.09, 0.05, 0.1, ...TRET_COLORS.wingTip]),
];

/** Mitte des Schaufelrads hinten (vorn, unten) und seine zwei Stellungen (im Bild dreht es sich beim Fahren) */
const WHEEL_F = -TRET_R - 0.15;
const WHEEL_Z = 0.17;
/** Das Schaufelrad: Nabe und vier Schaufeln, gerade (`0`) oder schräg (`1`); eine Schaufel in Türkis */
function wheelParts(turn: 0 | 1): Part[] {
  const hub: Part = [WHEEL_F + 0.04, -0.05, WHEEL_Z - 0.05, 0.08, 0.1, 0.1, TRET_COLORS.hub, TRET_COLORS.hub];
  const blade = (df: number, dz: number, i: number): Part => {
    const [side, top] = i === 0 ? TRET_COLORS.paddle : TRET_COLORS.wheel;
    return [WHEEL_F + df - 0.05, -0.14, WHEEL_Z + dz - 0.05, 0.1, 0.28, 0.1, side, top];
  };
  const k = turn ? 0.1 : 0.14;
  const at: readonly (readonly [number, number])[] = turn
    ? [
        [k, k],
        [-k, k],
        [-k, -k],
        [k, -k],
      ]
    : [
        [0, k],
        [-k, 0],
        [0, -k],
        [k, 0],
      ];
  return [hub, ...at.map(([f, z], i) => blade(f, z, i))];
}

/**
 * Haltung des Pelikans: aufrecht (`up`), halb geduckt (`half`) und geduckt unter dem Bogen der Brücke (`duck`, der Kopf
 * liegt vorn im Boot, der Schnabel auf dem Bord)
 */
export type TretPose = 'up' | 'half' | 'duck';

/**
 * Kopf des Pelikans je Haltung: Hals (vorn, unten, Höhe), Kopf (vorn, unten), Schnabel (vorn, unten). Aufrecht ragt er
 * mit langem Hals über den Kopf des Kinds (so sieht man ihn auch von hinten); halb nur dort, wo nichts über dem Boot ist
 * (nah am Bogen, `poseAt`), geduckt passt er samt Glitzi unter den Bogen (Test)
 */
const HEADS: Readonly<
  Record<
    TretPose,
    { neck: readonly [number, number, number]; head: readonly [number, number]; beak: readonly [number, number] }
  >
> = {
  up: { neck: [0.32, 0.24, 0.76], head: [0.3, 0.96], beak: [0.5, 1.04] },
  half: { neck: [0.32, 0.24, 0.42], head: [0.3, 0.62], beak: [0.5, 0.7] },
  duck: { neck: [0.16, 0.2, 0.08], head: [0.16, 0.22], beak: [0.36, 0.28] },
};
/** Länge des Kopfs (vorn), Breite (halb) und Höhe */
const HEAD_L = 0.2;
const HEAD_W = 0.1;
const HEAD_H = 0.16;
/** Länge des Schnabels je Haltung (geduckt liegt er auf dem Bord) */
const BEAK_L: Readonly<Record<TretPose, number>> = { up: 0.28, half: 0.26, duck: 0.28 };

/** Der Pelikankopf in einer Haltung: Hals, Kopf mit Augen und Bäckchen, Schnabel mit Tasche und Haken */
function pelicanParts(pose: TretPose): Part[] {
  const { neck, head, beak } = HEADS[pose];
  const [nf, nz, nh] = neck;
  const [hf, hz] = head;
  const [bf, bz] = beak;
  const bl = BEAK_L[pose];
  const W = TRET_COLORS.white;
  // langer Hals (aufrecht, halb): unten eine breite Brust, darüber schmaler und ein wenig nach vorn, so schwingt er
  const lo = nh * 0.4;
  const necks: Part[] =
    nh > 0.3
      ? [
          [nf - 0.03, -0.1, nz, 0.17, 0.2, 0.14, ...W],
          [nf - 0.02, -0.075, nz + 0.14, 0.14, 0.15, lo - 0.14, ...W],
          [nf + 0.01, -0.065, nz + lo, 0.12, 0.13, nh - lo, ...W],
        ]
      : [[nf, -0.07, nz, 0.12, 0.14, nh, ...W]];
  return dress(
    [
      ...necks,
      [hf, -HEAD_W, hz, HEAD_L, 2 * HEAD_W, HEAD_H, ...W],
      // Augen an beiden Seiten (nur, wenn die Seite zur Kamera zeigt), Bäckchen darunter
      [hf + 0.11, -HEAD_W - 0.006, hz + 0.08, 0.045, 0.006, 0.045, TRET_COLORS.eye, null, 'l'],
      [hf + 0.11, HEAD_W, hz + 0.08, 0.045, 0.006, 0.045, TRET_COLORS.eye, null, 'r'],
      ...both([hf + 0.13, HEAD_W, hz + 0.035, 0.05, 0.005, 0.03, TRET_COLORS.cheek]),
      // der lange Schnabel, darunter die Tasche, vorn ein kleiner Haken nach unten
      [bf, -0.05, bz, bl, 0.1, 0.045, ...TRET_COLORS.beak],
      [bf + 0.02, -0.045, bz - 0.06, bl - 0.07, 0.09, 0.06, ...TRET_COLORS.pouch],
      [bf + bl - 0.035, -0.035, bz - 0.03, 0.035, 0.07, 0.03, ...TRET_COLORS.beak],
    ],
    { [W[0]]: FELL, [W[1]]: FELL },
  );
}

/**
 * Glitzi sitzt auf dem Kopf des Pelikans (`RideBody.spare`), quer, mit dem Gesicht nach rechts (so steckt er nie im
 * Gesicht des Kinds), klein; je Haltung so, dass er unter dem Bogen nichts streift (Test)
 */
export const TRET_SPARE: Readonly<Record<TretPose, { f: number; r: number; z: number; scale: number; turn: number }>> =
  {
    up: { f: HEADS.up.head[0] + 0.1, r: 0, z: HEADS.up.head[1] + HEAD_H, scale: 0.3, turn: 1 },
    half: { f: HEADS.half.head[0] + 0.1, r: 0, z: HEADS.half.head[1] + HEAD_H, scale: 0.28, turn: 1 },
    duck: { f: 0.22, r: 0, z: HEADS.duck.head[1] + HEAD_H, scale: 0.26, turn: 1 },
  };

/**
 * Die Figur sitzt genau in der Mitte auf dem Sitz: ohne Beine, ihr Rumpf beginnt auf dem Sitz (`SIT_DROP` tiefer als im
 * Stehen), Kopf und Schultern schauen über das Bord. So passt der Kopf unter den Bogen der Brücke und streift dort nie
 * die Stufen an seinen Enden, wie das Boot auch gedreht ist (Test)
 */
const FIGURE: readonly Part[] = figureParts(LOOK)
  .slice(FIGURE_LEGS)
  .map(([f, r, z, ...rest]): Part => [f, r, z - SIT_DROP, ...rest]);

/** Goldene Leiste oben auf dem Bord bis zur ersten Fahrt */
const GOLD_RIM: readonly Part[] = ring(TRET_R + 0.02, 0.08, WALL + 0.03, 0.03, GOLD.side, GOLD.top);

const TRET_DRESS: Dress = Object.fromEntries([...TRET_COLORS.hull, ...TRET_COLORS.rim].map((c) => [c, LACK]));
const FINE_HULL = dress(HULL, TRET_DRESS);
const FINE_WHEEL = [dress(wheelParts(0), TRET_DRESS), dress(wheelParts(1), TRET_DRESS)] as const;
const HEAD_PARTS: Readonly<Record<TretPose, readonly Part[]>> = {
  up: pelicanParts('up'),
  half: pelicanParts('half'),
  duck: pelicanParts('duck'),
};

/**
 * Das Tretboot: `rider` das Kind sitzt darin, `gold` goldene Leiste bis zur ersten Fahrt, `pose` Haltung des Pelikans
 * (ohne: aufrecht), `wheel` Stellung des Schaufelrads (0 oder 1). Reihenfolge: Rumpf, Kind, Pelikan, Rad, Gold
 */
export type TretLook = { rider?: boolean; gold?: boolean; pose?: TretPose; wheel?: 0 | 1 };
export const tretParts = (k: TretLook): Part[] => [
  ...FINE_HULL,
  ...(k.rider ? FIGURE : []),
  ...HEAD_PARTS[k.pose ?? 'up'],
  ...FINE_WHEEL[k.wheel ?? 0],
  ...(k.gold ? GOLD_RIM : []),
];
/** Nur die Figur im Boot (für Tests: Kopf unter dem Bogen) */
export const tretFigure = (): readonly Part[] => FIGURE;
/** Nur der Pelikankopf in einer Haltung (für Tests) */
export const tretHead = (pose: TretPose): readonly Part[] => HEAD_PARTS[pose];

/** So tief liegt eine Boje im Wasser */
export const BUOY_DRAFT = 0.08;
/** Eine Boje: rund und hell mit einem Band in Meertürkis, oben eine kleine Kappe */
export const buoyParts = (): Part[] => [
  ...round(0.14, 0, 0.1, ...TRET_COLORS.buoy),
  ...round(0.15, 0.1, 0.06, ...TRET_COLORS.band),
  ...round(0.12, 0.16, 0.08, ...TRET_COLORS.buoy),
  [-0.04, -0.04, 0.24, 0.08, 0.08, 0.06, ...TRET_COLORS.band],
];

// ——— Seerosen (#336 R3b) ———

/** Farben der Seerosen: Blatt grün, Knospe hellrosa, Blüte weiß mit hellem Rosa, Mitte in Pfirsich (kein Gold) */
export const SEEROSE_COLORS = {
  leaf: ['#4f8a4c', '#6aa463'],
  leafVein: '#5b9656',
  bud: ['#e7b9c6', '#f0cdd6'],
  petal: ['#f4eef0', '#fdf9fa'],
  petalTip: ['#efc6d2', '#f5d6de'],
  heart: ['#f2c79a', '#f7d8b4'],
} as const;

/** Halbmesser eines Blatts (Felder) */
export const LEAF_R = 0.27;
/** Stufen einer Seerose: Knospe zu (0), halb offen (1), offen (2) */
export type Bloom = 0 | 1 | 2;

/** Das Blatt: flach und rund (fünf Lagen), mit einer Kerbe nach hinten und einer Ader */
const LEAF: readonly Part[] = [
  ...round(LEAF_R, 0, 0.015, ...SEEROSE_COLORS.leaf, 5).filter((_, i) => i !== 0),
  [-LEAF_R + 0.01, -0.15, 0, 0.1, 0.12, 0.015, ...SEEROSE_COLORS.leaf], // hinten links und rechts der Kerbe
  [-LEAF_R + 0.01, 0.03, 0, 0.1, 0.12, 0.015, ...SEEROSE_COLORS.leaf],
  [-0.12, -0.01, 0.015, 0.24, 0.02, 0.002, SEEROSE_COLORS.leafVein],
];

/** Die Blüte je Stufe: Knospe, halb offen (vier Blätter steil), offen (acht Blätter flach, Spitzen rosa, Mitte) */
function bloomParts(b: Bloom): Part[] {
  const [ps, pt] = SEEROSE_COLORS.petal;
  if (b === 0)
    return [
      [-0.04, -0.04, 0.015, 0.08, 0.08, 0.07, ...SEEROSE_COLORS.bud],
      [-0.025, -0.025, 0.085, 0.05, 0.05, 0.03, ...SEEROSE_COLORS.bud],
    ];
  if (b === 1)
    return [
      [-0.03, -0.03, 0.015, 0.06, 0.06, 0.05, ...SEEROSE_COLORS.heart],
      [0.03, -0.04, 0.015, 0.04, 0.08, 0.1, ps, pt],
      [-0.07, -0.04, 0.015, 0.04, 0.08, 0.1, ps, pt],
      [-0.04, 0.03, 0.015, 0.08, 0.04, 0.1, ps, pt],
      [-0.04, -0.07, 0.015, 0.08, 0.04, 0.1, ps, pt],
      [-0.025, -0.025, 0.115, 0.05, 0.05, 0.02, ...SEEROSE_COLORS.bud],
    ];
  return [
    // außen acht flache Blätter mit rosa Spitzen, innen vier aufrechte, in der Mitte das Herz
    [0.05, -0.04, 0.015, 0.1, 0.08, 0.03, ps, pt],
    [-0.15, -0.04, 0.015, 0.1, 0.08, 0.03, ps, pt],
    [-0.04, 0.05, 0.015, 0.08, 0.1, 0.03, ps, pt],
    [-0.04, -0.15, 0.015, 0.08, 0.1, 0.03, ps, pt],
    [0.04, 0.04, 0.015, 0.07, 0.07, 0.03, ps, pt],
    [-0.11, 0.04, 0.015, 0.07, 0.07, 0.03, ps, pt],
    [0.04, -0.11, 0.015, 0.07, 0.07, 0.03, ps, pt],
    [-0.11, -0.11, 0.015, 0.07, 0.07, 0.03, ps, pt],
    [0.13, -0.03, 0.02, 0.03, 0.06, 0.03, ...SEEROSE_COLORS.petalTip],
    [-0.16, -0.03, 0.02, 0.03, 0.06, 0.03, ...SEEROSE_COLORS.petalTip],
    [-0.03, 0.13, 0.02, 0.06, 0.03, 0.03, ...SEEROSE_COLORS.petalTip],
    [-0.03, -0.16, 0.02, 0.06, 0.03, 0.03, ...SEEROSE_COLORS.petalTip],
    [0.02, -0.06, 0.045, 0.03, 0.12, 0.06, ps, pt],
    [-0.05, -0.06, 0.045, 0.03, 0.12, 0.06, ps, pt],
    [-0.06, 0.02, 0.045, 0.12, 0.03, 0.06, ps, pt],
    [-0.06, -0.05, 0.045, 0.12, 0.03, 0.06, ps, pt],
    [-0.03, -0.03, 0.045, 0.06, 0.06, 0.05, ...SEEROSE_COLORS.heart],
  ];
}

/** Eine Seerose: Blatt und Blüte in der Stufe `b` (die Blüte sitzt etwas vor der Mitte des Blatts) */
export const seeroseParts = (b: Bloom): Part[] => [
  ...LEAF,
  ...bloomParts(b).map(([f, ...rest]): Part => [f + 0.03, ...rest]),
];
/** Ein Blatt ohne Blüte (zwischen den Seerosen, macht das Feld voller) */
export const leafParts = (): Part[] => [...LEAF];
