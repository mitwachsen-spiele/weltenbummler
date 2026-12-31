// Modell des Tretboots „Plitsch“ der Wasserwelt (#336 R3a, Aussehen seit R3b), nur im Welt-Paket der Wasserwelt (Teile
// wie in `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe, Farbe, oben; eigene Voxel-Grafik). Ein rundes Tretboot in
// Meertürkis mit Bord in Creme (gestuft rund), vorn ein freundlicher Pelikankopf (der Pelikan wohnt schon an der Brücke):
// weißer Hals und breiter, flacher Kopf, Augen und Bäckchen an den Seiten und oben (so liest man ihn auch von oben), langer
// breiter Schnabel, darunter die breitere Tasche in Pfirsich; an den Seiten graue Flügel mit dunkleren Spitzen, hinten ein
// kleines Schaufelrad (acht Stellungen, im Bild dreht es sich vorwärts, solange das Boot fährt). So sieht es anders aus als das
// Muschelboot (rosa Schale) und das Glasbodenboot (lang, mit Sonnendach). Glitzi sitzt klein und längs hinten auf dem
// Kopf des Pelikans (`TRET_SPARE`, je Stufe), Augen, Bäckchen und Schnabel bleiben frei. Unter dem Bogen der Plankenbrücke duckt sich der
// Pelikan, Stufe um Stufe (`TretPose`: 0 aufrecht … `TRET_DUCK_STEPS` geduckt): Geduckt bleibt alles, was höher liegt
// als die Stufen an den Enden des Bogens, nah genug an der Mitte, dass nichts sie streift, wie das Boot auch gedreht ist
// (Test). Das Kind sitzt in der Mitte; bis zur ersten Fahrt eine goldene Leiste auf dem Bord (Aktion: hier steigt man ein).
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

/** Mitte des Schaufelrads hinten (vorn, unten) und seine Stellungen (im Bild dreht es sich beim Fahren) */
const WHEEL_F = -TRET_R - 0.15;
const WHEEL_Z = 0.17;
/** So viele Stellungen hat das Schaufelrad, je 45°: Erst nach allen ist die türkise Schaufel wieder oben */
export const TRET_WHEEL_STEPS = 8;
/** Die Stellungen einer Schaufel (vorn, oben), im Uhrzeigersinn von oben: oben, oben vorn, vorn, unten vorn, … */
const WHEEL_AT: readonly (readonly [number, number])[] = [
  [0, 0.14],
  [0.1, 0.1],
  [0.14, 0],
  [0.1, -0.1],
  [0, -0.14],
  [-0.1, -0.1],
  [-0.14, 0],
  [-0.1, 0.1],
];
/**
 * Das Schaufelrad: Nabe und vier Schaufeln, eine in Türkis, in Stellung `turn` (0 … `TRET_WHEEL_STEPS` − 1). Mit `turn`
 * dreht es wie beim Vorwärtspaddeln (#353): oben nach vorn, unten nach hinten; die türkise Schaufel läuft einmal herum,
 * statt zwischen zwei Stellungen hin und her zu kippen
 */
function wheelParts(turn: number): Part[] {
  const hub: Part = [WHEEL_F + 0.04, -0.05, WHEEL_Z - 0.05, 0.08, 0.1, 0.1, TRET_COLORS.hub, TRET_COLORS.hub];
  const blade = (i: number): Part => {
    const [side, top] = i === 0 ? TRET_COLORS.paddle : TRET_COLORS.wheel;
    const [df, dz] = WHEEL_AT[(turn + 2 * i) % TRET_WHEEL_STEPS]!;
    return [WHEEL_F + df - 0.05, -0.14, WHEEL_Z + dz - 0.05, 0.1, 0.28, 0.1, side, top];
  };
  return [hub, ...[0, 1, 2, 3].map(blade)];
}

/** So viele Stufen hat das Ducken des Pelikans: 0 aufrecht … `TRET_DUCK_STEPS` geduckt unter dem Bogen der Brücke */
export const TRET_DUCK_STEPS = 11;
/** In so vielen Stufen senkt er den Kopf (vorn bleibt er, vor dem Gesicht des Kinds), in den übrigen zieht er ihn zurück */
const LOWER_STEPS = 8;
/**
 * Haltung des Pelikans: Stufe 0 (aufrecht) bis `TRET_DUCK_STEPS` (geduckt, der Kopf liegt vorn im Boot, der Schnabel
 * auf dem Bord); dazwischen gleitet er Stufe um Stufe: erst senkt er den Kopf vorn (so bleiben Kopf und Glitzi vor dem
 * Gesicht des Kinds), dann zieht er ihn tief zurück
 */
export type TretPose = number;

/** Kopf des Pelikans: Hals (vorn, unten, Höhe), Kopf (vorn, unten), Schnabel (vorn, unten) */
type Head = {
  neck: readonly [number, number, number];
  head: readonly [number, number];
  beak: readonly [number, number];
};
/**
 * Aufrecht ragt er mit langem Hals über den Kopf des Kinds (so sieht man ihn auch von hinten), geduckt passt er samt
 * Glitzi unter den Bogen (Test)
 */
const UP: Head = { neck: [0.33, 0.24, 0.74], head: [0.31, 0.96], beak: [0.53, 0.99] };
const DOWN: Head = { neck: [0.16, 0.2, 0.06], head: [0.16, 0.2], beak: [0.38, 0.25] };
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const mix = (a: number, b: number, k: number) => r3(a + (b - a) * k);
/** Kopf in der Stufe `pose`: Höhen gleiten in den ersten `LOWER_STEPS` Stufen, die Lage nach vorn in den übrigen */
function headAt(pose: TretPose): Head {
  const down = Math.min(1, Math.max(0, pose / LOWER_STEPS));
  const back = Math.min(1, Math.max(0, (pose - LOWER_STEPS) / (TRET_DUCK_STEPS - LOWER_STEPS)));
  return {
    neck: [
      mix(UP.neck[0], DOWN.neck[0], back),
      mix(UP.neck[1], DOWN.neck[1], down),
      mix(UP.neck[2], DOWN.neck[2], down),
    ],
    head: [mix(UP.head[0], DOWN.head[0], back), mix(UP.head[1], DOWN.head[1], down)],
    beak: [mix(UP.beak[0], DOWN.beak[0], back), mix(UP.beak[1], DOWN.beak[1], down)],
  };
}
/** Länge des Kopfs (vorn), Breite (halb) und Höhe: breit und flach, so liest man ihn auch von oben */
const HEAD_L = 0.28;
const HEAD_W = 0.16;
const HEAD_H = 0.14;
/** Länge und halbe Breite des Schnabels; die Tasche darunter ist breiter (von oben sieht man sie neben dem Schnabel) */
const BEAK_L = 0.36;
const BEAK_W = 0.075;
const POUCH_W = 0.1;
/** So dick sind die Bäckchen oben auf dem Kopf; so hoch die Augen (sie stehen oben ein wenig vor) */
const PLATE = 0.01;
const EYE_H = 0.07;

/**
 * Der Pelikankopf in einer Stufe: Hals, Kopf mit Augen und Bäckchen (an den Seiten und oben, so schauen sie auch von
 * oben und schräg von vorn), langer breiter Schnabel, darunter die breitere Tasche, vorn ein kleiner Haken
 */
function pelicanParts(pose: TretPose): Part[] {
  const { neck, head, beak } = headAt(pose);
  const [nf, nz, nh] = neck;
  const [hf, hz] = head;
  const [bf, bz] = beak;
  const W = TRET_COLORS.white;
  const top = hz + HEAD_H;
  // langer Hals (aufrecht, fast): unten eine breite Brust, darüber schmaler und ein wenig nach vorn, so schwingt er
  const lo = nh * 0.4;
  const necks: Part[] =
    nh > 0.3
      ? [
          [nf - 0.03, -0.1, nz, 0.17, 0.2, 0.14, ...W],
          [nf - 0.02, -0.075, nz + 0.14, 0.14, 0.15, lo - 0.14, ...W],
          [nf + 0.01, -0.065, nz + lo, 0.12, 0.13, nh - lo, ...W],
        ]
      : [[nf, -0.07, nz, 0.12, 0.14, Math.max(0.04, nh), ...W]];
  return dress(
    [
      ...necks,
      [hf, -HEAD_W, hz, HEAD_L, 2 * HEAD_W, HEAD_H, ...W],
      // Augen: oben an beiden Seiten, ein wenig vorstehend (so sieht man sie von oben, von der Seite und auch von hinten
      // am Rand des Kopfs), oben je ein heller Punkt; Bäckchen an den Seiten und oben vorn
      ...both([hf + 0.15, HEAD_W - 0.055, top - 0.05, 0.07, 0.08, EYE_H, TRET_COLORS.eye, TRET_COLORS.eye]),
      ...both([hf + 0.19, HEAD_W - 0.01, top - 0.05 + EYE_H, 0.025, 0.025, 0.004, W[1], W[1]]),
      ...both([hf + 0.18, HEAD_W, hz + 0.03, 0.06, 0.005, 0.03, TRET_COLORS.cheek]),
      ...both([hf + 0.235, HEAD_W - 0.05, top, 0.04, 0.05, PLATE, W[0], TRET_COLORS.cheek]),
      // der lange Schnabel, darunter die breitere Tasche, vorn ein kleiner Haken nach unten
      [bf, -BEAK_W, bz, BEAK_L, 2 * BEAK_W, 0.045, ...TRET_COLORS.beak],
      [bf + 0.03, -POUCH_W, bz - 0.055, BEAK_L - 0.1, 2 * POUCH_W, 0.06, ...TRET_COLORS.pouch],
      [bf + BEAK_L - 0.04, -0.05, bz - 0.03, 0.04, 0.1, 0.03, ...TRET_COLORS.beak],
    ],
    { [W[0]]: FELL, [W[1]]: FELL },
  );
}

/** So groß sitzt Glitzi auf dem Kopf: klein, der Kopf des Pelikans samt Schnabel ist viel größer */
const SPARE_SCALE = 0.16;
/**
 * Glitzi sitzt hinten auf dem Kopf des Pelikans (`RideBody.spare`), längs, mit dem Gesicht nach vorn wie der Pelikan,
 * klein und schmal: Augen und Bäckchen an den Rändern oben und der Schnabel vorn bleiben frei, auch von hinten gesehen.
 * Je Stufe so, dass er nie im Kind steckt und unter dem Bogen nichts streift (Test)
 */
export const TRET_SPARE: readonly { f: number; r: number; z: number; scale: number; turn: number }[] = Array.from(
  { length: TRET_DUCK_STEPS + 1 },
  (_, i) => {
    const { head } = headAt(i);
    return { f: r3(head[0] + 0.08), r: 0, z: r3(head[1] + HEAD_H), scale: SPARE_SCALE, turn: 0 };
  },
);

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
const FINE_WHEEL = Array.from({ length: TRET_WHEEL_STEPS }, (_, i) => dress(wheelParts(i), TRET_DRESS));
const HEAD_PARTS: readonly (readonly Part[])[] = Array.from({ length: TRET_DUCK_STEPS + 1 }, (_, i) => pelicanParts(i));
/** Stufe ganz, in 0 … `TRET_DUCK_STEPS` */
const stepOf = (pose: TretPose | undefined) => Math.min(TRET_DUCK_STEPS, Math.max(0, Math.round(pose ?? 0)));
/** Glitzis Platz auf dem Kopf in einer Stufe */
export const tretSpare = (pose: TretPose) => TRET_SPARE[stepOf(pose)]!;

/**
 * Das Tretboot: `rider` das Kind sitzt darin, `gold` goldene Leiste bis zur ersten Fahrt, `pose` Stufe des Duckens
 * (ohne: aufrecht), `wheel` Stellung des Schaufelrads (0 … `TRET_WHEEL_STEPS` − 1). Reihenfolge: Rumpf, Kind, Pelikan,
 * Rad, Gold
 */
export type TretLook = { rider?: boolean; gold?: boolean; pose?: TretPose; wheel?: number };
export const tretParts = (k: TretLook): Part[] => [
  ...FINE_HULL,
  ...(k.rider ? FIGURE : []),
  ...HEAD_PARTS[stepOf(k.pose)]!,
  ...FINE_WHEEL[(((k.wheel ?? 0) % TRET_WHEEL_STEPS) + TRET_WHEEL_STEPS) % TRET_WHEEL_STEPS]!,
  ...(k.gold ? GOLD_RIM : []),
];
/** Nur die Figur im Boot (für Tests: Kopf unter dem Bogen) */
export const tretFigure = (): readonly Part[] => FIGURE;
/** Nur der Pelikankopf in einer Haltung (für Tests) */
export const tretHead = (pose: TretPose): readonly Part[] => HEAD_PARTS[stepOf(pose)]!;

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
