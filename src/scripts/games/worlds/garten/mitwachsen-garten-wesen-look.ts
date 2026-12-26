// Garten oben von innen – Bild und Ton der Wesen (#255 X1b), gleich für 2D und 3D – rein, ohne DOM und Three.js. Jedes
// Wesen ist ein Körper (`RideBody`, wie die Wesen der Pyramide): 2D zeichnet ihn drinnen von oben, 3D in der Szene
// drinnen über der Schulter und von oben (eine Engine). Eigene, runde, freundliche Formen, kein Rot, kein Gold.
// - Tropfi (Hub-Seite: „kleine Wassertropfen-Wesen am Teich. Sie hüpfen einmal in die Höhe“): ein Wassertropfen in
//   Türkis, unten rund und breit, oben spitz, mit hellem Glanz, zwei dunklen Punkt-Augen und einem kleinen Lächeln; er
//   wippt leise (atmet), glimmt im Dunkel. Hüpft er auf seiner Bahn ein Feld weiter, macht er dabei einen kleinen Satz.
//   Antwort: Er duckt sich kurz, springt einmal hoch (etwa eine halbe Figur), landet und wackelt nach.
// - Knospi (seit Schritt c; Hub-Seite: „runde Blütenknospen mit Gesicht“): sitzt auf ihrem Erdhügel, ein kurzer
//   Stiel mit zwei Blättchen, darauf eine runde, grüne Knospe aus Kelchblättern, oben lugt die Farbe ihrer Blüte heraus
//   (je Knospi eine andere). Vorn ein Gesicht mit geschlossenen Strich-Augen und rosa Bäckchen; sie schläft und atmet
//   langsam. Antwort: Sie reckt sich auf ihrem Stiel nach oben (so sieht man sie auch über der Schulter, wenn Jonas
//   direkt vor ihr steht), blinzelt mit Punkt-Augen, reckt sich nach links und rechts, gähnt mit rundem Mund, sinkt
//   zurück und schläft wieder ein.
// - Seit Schritt d (#255 X1d) gießt Jonas die Knospis (mitwachsen-garten-geschichte.ts): Der Spross wächst in drei
//   sichtbaren Stufen (der Stiel wird länger), dann geht die Knospi auf: Blätter in ihrer Farbe um ein helles Gesicht mit
//   offenen Augen, sie lächelt; am nächsten Tag schläft sie wieder als Knospe.
// - Die Sonnenblume (Schritt d; Hub-Seite: „die große Sonnenblume, die am Ende aufwacht und gähnt“): ein hoher Stiel mit
//   großen Blättern, oben ein runder Kopf mit Gesicht zur Treppe. Schlafend eine grüne Knospe mit hellgelben Spitzen,
//   Augen zu, der Kopf etwas gesenkt; antwortet mit einem Nicken und einem tiefen, leisen „mmh“. Offen: ein Kranz aus
//   hellgelben Blütenblättern um eine braune Mitte mit Gesicht, sie lächelt; antwortet mit einem Gähnen.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand; die Antwort
// als Tropfi oben in der Luft, als Knospi gähnend mit offenen Augen), der Ton bleibt. Ton: nur als Antwort ein leises
// „plip“ (Tropfi, Sinus, steigend) und ein leises, tiefes „mmh“ (Knospi, Sinus, fallend), nichts im Takt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Garten oben: Tür und Zone 1 (#255 X1b)“ und „Garten oben: Zonen
// 2 und 3 (#255 X1c)“)

import type { Dir, Part } from '../../../../lib/games/front';
import { ROLL_SLIDE, beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { HILL } from './mitwachsen-garten-look';
import { GROW, GROW_STEPS, OPEN, geschichteOf, progressOf } from './mitwachsen-garten-geschichte';
import { GARTEN_ARTEN, GARTEN_WESEN, knospiBluete, type GartenArt } from './mitwachsen-garten-wesen';

/** Farben der Tropfis: Wasser der Grotte (Türkis), heller Glanz, dunkle Augen; kein Rot, kein Gold */
export const TROPFI_COLORS = {
  water: '#5fc8d8',
  waterTop: '#8fe0ea',
  deep: '#3fa6ba',
  glint: '#ffffff',
  eye: '#24384a',
  mouth: '#2f5868',
} as const;
const C = TROPFI_COLORS;

/** Größe eines Tropfis (Felder): so hoch wie gut ein Drittel der Figur, so breit wie ein halbes Feld */
export const TROPFI_SIZE = { w: 0.46, h: 0.5 } as const;
/** So hoch springt ein Tropfi bei seiner Antwort (Felder) und so hoch beim Hüpfen auf seiner Bahn */
export const TROPFI_HOP = { answer: 0.55, lane: 0.18 } as const;

/** Ein Quader im Modell um die Mitte: vorn, rechts, unten, Länge, Breite, Höhe */
const bx = (f: number, r: number, z: number, lf: number, wr: number, h: number, color: string, top?: string): Part => [
  f - lf / 2,
  r - wr / 2,
  z,
  lf,
  wr,
  h,
  color,
  top ?? color,
];

/**
 * Die Teile eines Tropfis: unten breit und rund (drei Lagen), oben spitz, vorn Glanz, Augen und Lächeln. `squash`
 * (0 … 1): gedrückt (vor dem Sprung, beim Landen) breiter und niedriger
 */
export function tropfiParts(squash = 0): Part[] {
  const { w, h } = TROPFI_SIZE;
  const k = 1 - squash * 0.25; // Höhe
  const s = 1 + squash * 0.15; // Breite
  const lay = (z: number, ww: number, hh: number, color: string, top?: string) =>
    bx(0, 0, z * h * k, ww * w * s, ww * w * s, hh * h * k, color, top);
  return [
    lay(0, 0.8, 0.12, C.deep),
    lay(0.12, 1, 0.3, C.water),
    lay(0.42, 0.82, 0.18, C.water),
    lay(0.6, 0.58, 0.16, C.water, C.waterTop),
    lay(0.76, 0.34, 0.14, C.waterTop),
    lay(0.9, 0.14, 0.1, C.waterTop),
    // Glanz oben rechts vorn
    bx(0.12 * w * s, 0.18 * w * s, 0.62 * h * k, 0.05, 0.08, 0.1, C.glint),
    // Augen und Lächeln vorn
    bx(0.5 * w * s, -0.15 * w * s, 0.42 * h * k, 0.03, 0.07, 0.08, C.eye),
    bx(0.5 * w * s, 0.15 * w * s, 0.42 * h * k, 0.03, 0.07, 0.08, C.eye),
    bx(0.5 * w * s, 0, 0.3 * h * k, 0.03, 0.14, 0.03, C.mouth),
  ];
}

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
const clamp01 = (p: number) => Math.max(0, Math.min(1, p));

/** Wie weit die Antwort ist (0 … 1), sonst undefined */
const answerOf = (b: BeingShown, kind: GartenArt, state: State, at: RideAt) => {
  if (b.said === undefined) return undefined;
  const p = (state.tick - b.said + at.frac) / GARTEN_ARTEN[kind].answer;
  return p >= 0 && p < 1 ? p : undefined;
};

/**
 * Der Sprung der Antwort (`p` 0 … 1): erst kurz ducken (bis 0,15), dann hoch und wieder herab (bis 0,75), landen und
 * nachwackeln (gedrückt bis 0,9). Höhe und Druck; bei stillem Bild die ganze Antwort lang oben
 */
export function jumpOf(p: number | undefined, quiet: boolean): { up: number; squash: number } {
  if (p === undefined) return { up: 0, squash: 0 };
  if (quiet) return { up: TROPFI_HOP.answer, squash: 0 };
  if (p < 0.15) return { up: 0, squash: p / 0.15 };
  if (p < 0.75) return { up: Math.sin((Math.PI * (p - 0.15)) / 0.6) * TROPFI_HOP.answer, squash: 0 };
  if (p < 0.9) return { up: 0, squash: Math.sin((Math.PI * (p - 0.75)) / 0.15) * 0.7 };
  return { up: 0, squash: 0 };
}

/** Ein Tropfi im Bild: gleitet hüpfend von Feld zu Feld (`ROLL_SLIDE`), wippt leise, antwortet mit einem Sprung */
function tropfi(b: BeingShown, world: World, state: State, at: RideAt): RideBody[] {
  const quiet = still(at);
  const q = quiet ? 1 : clamp01((state.tick - b.at + at.frac) / ROLL_SLIDE);
  const e = q * q * (3 - 2 * q);
  const x = b.from[0] + (b.x - b.from[0]) * e;
  const y = b.from[1] + (b.y - b.from[1]) * e;
  const moved = (b.from[0] !== b.x || b.from[1] !== b.y) && q < 1;
  const hopLane = moved ? Math.sin(Math.PI * q) * TROPFI_HOP.lane : 0;
  const p = answerOf(b, 'tropfi', state, at);
  const jump = jumpOf(p, quiet);
  // leises Wippen (atmen) nur in Ruhe: zwei Stufen, langsam, je Tropfi versetzt
  const breath = quiet || p !== undefined || moved ? 0 : Math.sin(at.now / 1100 + b.x * 1.7) > 0.6 ? 0.25 : 0;
  const squash = Math.max(jump.squash, breath);
  const dir: Dir = moved ? (b.x > b.from[0] ? 'e' : b.x < b.from[0] ? 'w' : b.y > b.from[1] ? 's' : 'n') : b.plan.dir;
  const z = world.cell(Math.round(x), Math.round(y)).h + jump.up + hopLane;
  const sq = Math.round(squash * 4) / 4; // wenige feste Bilder
  return [
    {
      id: `innen:${b.plan.id}`,
      key: `innen:tropfi:${sq}`,
      x,
      y,
      z,
      dir,
      parts: tropfiParts(sq),
      landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
      beacon: true, // er glimmt leise im Dunkel, so ist er von weitem zu sehen
      foot: 0.2,
    },
  ];
}

/** Farben der Knospis: grüne Kelchblätter, Stiel und Blättchen, dunkle Augen, rosa Bäckchen; die Blüte je Knospi */
export const KNOSPI_COLORS = {
  // seit #255 X1e heller, oben ein heller Rand: auf den Moosstufen sah man sie sonst nur als dunkle Flecken
  sepal: '#7cbc64',
  sepalTop: '#a8de88',
  sepalDark: '#64a04e',
  rim: '#d2f2b8',
  stem: '#5f9a4c',
  leaf: '#7cc062',
  eye: '#2f3a2a',
  cheek: '#f4b8d0',
  mouth: '#4a3a3a',
} as const;
const K = KNOSPI_COLORS;

/** Größe einer Knospi (Felder): etwa so hoch wie die Hälfte der Figur, mit Hügel gut zwei Drittel */
export const KNOSPI_SIZE = { w: 0.5, h: 0.62 } as const;
/**
 * So weit reckt sich eine Knospi bei ihrer Antwort auf ihrem Stiel nach oben (Felder): Dann ragt sie über den Kopf der
 * Figur und ist auch über der Schulter zu sehen, wenn Jonas direkt vor ihrem Hügel steht (wie der Skarabäus der
 * Pyramide zur Seite hüpft, Review P9)
 */
export const KNOSPI_RISE = 0.55;

/**
 * Die Teile einer Knospi um ihre Mitte (vorn ist ihr Gesicht): Stiel mit zwei Blättchen, die runde Knospe in Lagen,
 * oben die Farbe der Blüte (`bloom`). `eyes`: 'zu' (schläft, Striche) oder 'auf' (Punkte); `yawn`: runder Mund;
 * `sway`: wie weit sie sich zur Seite reckt (−1 … 1, quer); `rise`: wie weit sie sich nach oben reckt (0 … 1 von
 * `KNOSPI_RISE`, der Stiel wird so viel länger); `breath`: atmen (etwas niedriger)
 */
export function knospiParts(bloom: string, eyes: 'zu' | 'auf', yawn: boolean, sway = 0, breath = 0, rise = 0): Part[] {
  const { w, h } = KNOSPI_SIZE;
  const k = 1 - breath * 0.06; // atmen: ein wenig niedriger
  const r0 = sway * 0.1; // quer verschoben, oben mehr als unten
  const up = rise * KNOSPI_RISE;
  const lay = (z: number, ww: number, hh: number, color: string, top: string, lean: number) =>
    bx(0, r0 * lean, up + z * h * k, ww * w, ww * w, hh * h * k, color, top);
  const face = (z: number) => up + z * h * k;
  return [
    // Stiel und zwei Blättchen (der Stiel wächst mit, wenn sie sich reckt)
    bx(0, 0, 0, 0.08, 0.08, 0.16 * h + up, K.stem),
    bx(0, -0.14, 0.06 * h, 0.1, 0.18, 0.04, K.leaf),
    bx(0, 0.14, 0.08 * h, 0.1, 0.18, 0.04, K.leaf),
    // die Knospe: unten schmal, in der Mitte rund, oben zu
    lay(0.2, 0.56, 0.1, K.sepalDark, K.sepal, 0.3),
    lay(0.3, 0.86, 0.14, K.sepal, K.sepalTop, 0.5),
    lay(0.44, 1, 0.18, K.sepal, K.sepalTop, 0.7),
    lay(0.62, 0.86, 0.12, K.sepal, K.rim, 0.9),
    lay(0.74, 0.6, 0.1, K.sepalTop, K.rim, 1),
    // oben lugt die Blüte heraus, zwischen den Spitzen der Kelchblätter
    lay(0.84, 0.36, 0.1, bloom, bloom, 1.1),
    lay(0.94, 0.16, 0.06, bloom, bloom, 1.2),
    // Gesicht vorn: Augen, Bäckchen, Mund
    bx(
      0.5 * w + 0.01,
      r0 * 0.7 - 0.1,
      face(eyes === 'zu' ? 0.56 : 0.54),
      0.03,
      0.09,
      eyes === 'zu' ? 0.025 : 0.08,
      K.eye,
    ),
    bx(
      0.5 * w + 0.01,
      r0 * 0.7 + 0.1,
      face(eyes === 'zu' ? 0.56 : 0.54),
      0.03,
      0.09,
      eyes === 'zu' ? 0.025 : 0.08,
      K.eye,
    ),
    bx(0.5 * w, r0 * 0.7 - 0.17, face(0.47), 0.03, 0.07, 0.04, K.cheek),
    bx(0.5 * w, r0 * 0.7 + 0.17, face(0.47), 0.03, 0.07, 0.04, K.cheek),
    yawn
      ? bx(0.5 * w + 0.01, r0 * 0.7, face(0.4), 0.03, 0.1, 0.09, K.mouth)
      : bx(0.5 * w + 0.01, r0 * 0.7, face(0.44), 0.03, 0.08, 0.02, K.mouth),
  ];
}

/** Haltung einer Knospi: Augen, Gähnen, zur Seite (−1 … 1) und nach oben gereckt (0 … 1) */
export type KnospiPose = { eyes: 'zu' | 'auf'; yawn: boolean; sway: number; rise: number };

/**
 * Die Antwort einer Knospi (`p` 0 … 1): Sie reckt sich auf ihrem Stiel nach oben (in zwei Stufen, so ist sie auch über
 * der Schulter zu sehen) und blinzelt (Augen auf bis 0,15), reckt sich nach links und rechts (bis 0,55), gähnt (bis
 * 0,85), sinkt zurück und schläft wieder ein. Bei stillem Bild die ganze Antwort lang: oben, Augen auf und gähnen
 */
export function knospiPose(p: number | undefined, quiet: boolean): KnospiPose {
  if (p === undefined) return { eyes: 'zu', yawn: false, sway: 0, rise: 0 };
  if (quiet) return { eyes: 'auf', yawn: true, sway: 0, rise: 1 };
  const rise = p < 0.08 || p >= 0.88 ? 0.5 : 1;
  if (p < 0.15) return { eyes: 'auf', yawn: false, sway: 0, rise };
  if (p < 0.55)
    return { eyes: 'auf', yawn: false, sway: Math.round(Math.sin(((p - 0.15) / 0.4) * Math.PI * 2) * 2) / 2, rise };
  if (p < 0.85) return { eyes: 'auf', yawn: true, sway: 0, rise };
  return { eyes: 'zu', yawn: false, sway: 0, rise };
}

/** So weit reckt sich der Stiel einer gegossenen Knospi am Ende (Anteil von `KNOSPI_RISE`): offen steht sie über dem Kopf der Figur, so sieht man die Blüte auch über der Schulter */
export const GROWN = 1;
/** Farbe des Gesichts einer offenen Knospi (die helle Mitte der Blüte) */
export const KNOSPI_HEART = '#fff6dc';

/**
 * Eine aufgegangene Knospi: der Stiel so hoch wie fertig gewachsen (`GROWN`), unten ein kleiner Kelch, ringsum Blätter in
 * ihrer Farbe (links, rechts, oben, schräg, unten), vorn ein helles, rundes Gesicht mit offenen Augen, Bäckchen und
 * Lächeln; `yawn` gähnt, `sway` reckt sich zur Seite
 */
export function knospiBloomParts(bloom: string, yawn: boolean, sway = 0): Part[] {
  const { w, h } = KNOSPI_SIZE;
  const up = KNOSPI_RISE * GROWN;
  const r0 = sway * 0.1;
  const z0 = up + 0.42 * h; // Mitte des Gesichts
  return [
    bx(0, 0, 0, 0.08, 0.08, 0.22 * h + up, K.stem),
    bx(0, -0.14, 0.06 * h, 0.1, 0.18, 0.04, K.leaf),
    bx(0, 0.14, 0.08 * h, 0.1, 0.18, 0.04, K.leaf),
    bx(0, r0 * 0.5, up + 0.18 * h, 0.3 * w, 0.3 * w, 0.1 * h, K.sepalDark, K.sepal),
    // die Blätter der Blüte, etwas hinter dem Gesicht
    bx(-0.04, r0 - 0.3, z0 - 0.12, 0.1, 0.22, 0.26, bloom),
    bx(-0.04, r0 + 0.3, z0 - 0.12, 0.1, 0.22, 0.26, bloom),
    bx(-0.04, r0, z0 + 0.14, 0.1, 0.28, 0.2, bloom),
    bx(-0.04, r0 - 0.22, z0 + 0.08, 0.1, 0.18, 0.18, bloom),
    bx(-0.04, r0 + 0.22, z0 + 0.08, 0.1, 0.18, 0.18, bloom),
    bx(-0.04, r0, z0 - 0.3, 0.1, 0.24, 0.14, bloom),
    // das Gesicht: hell und rund (zwei Lagen), Augen auf, Bäckchen, Lächeln oder Gähnen
    bx(0.02, r0, z0 - 0.17, 0.12, 0.34, 0.34, KNOSPI_HEART),
    bx(0.02, r0, z0 - 0.12, 0.12, 0.42, 0.24, KNOSPI_HEART),
    bx(0.09, r0 - 0.08, z0 + 0.03, 0.03, 0.06, 0.07, K.eye),
    bx(0.09, r0 + 0.08, z0 + 0.03, 0.03, 0.06, 0.07, K.eye),
    bx(0.09, r0 - 0.15, z0 - 0.06, 0.03, 0.06, 0.04, K.cheek),
    bx(0.09, r0 + 0.15, z0 - 0.06, 0.03, 0.06, 0.04, K.cheek),
    yawn ? bx(0.09, r0, z0 - 0.12, 0.03, 0.08, 0.08, K.mouth) : bx(0.09, r0, z0 - 0.09, 0.03, 0.12, 0.025, K.mouth),
  ];
}

/**
 * Wie weit eine Knospi heute gegossen ist: undefined (schläft), 1 bis `GROW_STEPS` (der Spross wächst, in sichtbaren
 * Stufen) oder 'offen'
 */
export function knospiGrowth(gegossen: number | undefined, tick: number): number | 'offen' | undefined {
  if (gegossen === undefined) return undefined;
  const g = progressOf(gegossen, tick, GROW);
  return g >= 1 ? 'offen' : Math.min(GROW_STEPS, Math.floor(g * GROW_STEPS) + 1);
}

/**
 * Eine Knospi im Bild: auf ihrem Hügel, schläft und atmet langsam (zwei Stufen), antwortet mit Blinzeln und Gähnen;
 * gegossen wächst ihr Stiel in drei Stufen, dann ist sie offen (seit Schritt d, bis zum nächsten Tag)
 */
function knospi(b: BeingShown, world: World, state: State, at: RideAt): RideBody[] {
  const quiet = still(at);
  const p = answerOf(b, 'knospi', state, at);
  const pose = knospiPose(p, quiet);
  const grow = knospiGrowth(geschichteOf(state.packs, state.day).gegossen[b.plan.id], state.tick);
  // langsam atmen nur im Schlaf, je Knospi versetzt, nie im Takt der Regeln
  const breath =
    quiet || p !== undefined || grow !== undefined ? 0 : Math.sin(at.now / 1900 + b.x * 2.3 + b.y * 1.1) > 0.5 ? 1 : 0;
  const bloom = knospiBluete(b.plan.id);
  const rise = typeof grow === 'number' ? Math.max(pose.rise, (grow / GROW_STEPS) * GROWN) : pose.rise;
  const parts =
    grow === 'offen'
      ? knospiBloomParts(bloom, pose.yawn, pose.sway)
      : knospiParts(bloom, pose.eyes, pose.yawn, pose.sway, breath, rise);
  return [
    {
      id: `innen:${b.plan.id}`,
      key: `innen:knospi:${bloom}:${grow ?? 0}:${pose.eyes}:${pose.yawn ? 1 : 0}:${pose.sway}:${rise}:${breath}`,
      x: b.x,
      y: b.y,
      z: world.cell(b.x, b.y).h + HILL,
      dir: b.plan.dir,
      parts,
      landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
      foot: 0, // sie sitzt auf dem Hügel, der Hügel hat seinen eigenen Fuß
    },
  ];
}

/** Farben der Sonnenblume: Stiel und Blätter, Knospe, hellgelbe Blütenblätter (nie wie Aktionsgold), braune Mitte */
export const SONNE_COLORS = {
  stem: '#5f9a4c',
  stemDark: '#4e8440',
  leaf: '#7cc062',
  leafTop: '#9ad486',
  bud: '#6fae5a',
  budTop: '#8cc870',
  petal: '#f8e27a',
  petalTop: '#fbeea6',
  heart: '#8a6a3e',
  heartTop: '#a07d4c',
  eye: '#2f2a22',
  cheek: '#f4b8d0',
  mouth: '#3a2a20',
} as const;
const S = SONNE_COLORS;

/** Größe der Sonnenblume: Höhe der Mitte des Kopfs über dem Boden, Halbmesser des Kopfs (Felder); sie steht auf 2 × 2 */
export const SONNE_SIZE = { head: 2.5, r: 0.55 } as const;

/**
 * Die Teile der Sonnenblume um ihre Mitte (vorn ist ihr Gesicht). `open` 0 … 1: wie weit sie offen ist (0 schläft als
 * Knospe, 1 ein voller Kranz aus zwölf Blütenblättern); `eyes` 'zu' oder 'auf'; `yawn`: runder Mund; `nod`: wie weit
 * der Kopf nickt (Felder nach unten)
 */
export function sonnenblumeParts(open: number, eyes: 'zu' | 'auf', yawn: boolean, nod = 0): Part[] {
  const { head, r } = SONNE_SIZE;
  const droop = open > 0 ? 0 : 0.18; // schlafend hängt der Kopf etwas
  const z = head - droop - nod;
  const out: Part[] = [
    // Stiel und vier große Blätter
    bx(0, 0, 0, 0.18, 0.18, z, S.stem, S.stemDark),
    bx(0, -0.36, 0.7, 0.14, 0.56, 0.12, S.leaf, S.leafTop),
    bx(0, 0.36, 1.1, 0.14, 0.56, 0.12, S.leaf, S.leafTop),
    bx(0, -0.3, 1.5, 0.12, 0.44, 0.1, S.leaf, S.leafTop),
    bx(0, 0.3, 0.4, 0.12, 0.44, 0.1, S.leaf, S.leafTop),
  ];
  const n = Math.round(open * 12);
  for (let i = 0; i < n; i++) {
    const a = (i / 12) * Math.PI * 2;
    const [pr, pz] = [Math.cos(a) * (r + 0.18), Math.sin(a) * (r + 0.18)];
    out.push(bx(-0.06, pr, z + pz - 0.15, 0.08, 0.3, 0.3, S.petal, S.petalTop));
  }
  if (open > 0) {
    // die braune Mitte, rund aus zwei Lagen
    out.push(
      bx(0, 0, z - r * 0.6, 0.16, r * 2, r * 1.2, S.heart, S.heartTop),
      bx(0, 0, z - r, 0.16, r * 1.2, r * 2, S.heart, S.heartTop),
      bx(0, 0, z - r * 0.85, 0.16, r * 1.7, r * 1.7, S.heart, S.heartTop),
    );
  } else {
    // die Knospe: grün, rund, oben lugen hellgelbe Spitzen heraus
    out.push(
      bx(0, 0, z - r * 0.55, 0.5, r * 1.8, r * 1.1, S.bud, S.budTop),
      bx(0, 0, z - r * 0.95, 0.4, r * 1.1, r * 1.9, S.bud, S.budTop),
      bx(0, 0, z - r * 0.8, 0.46, r * 1.5, r * 1.6, S.bud, S.budTop),
      bx(-0.04, -0.2, z + r - 0.06, 0.12, 0.14, 0.16, S.petal, S.petalTop),
      bx(-0.04, 0.2, z + r - 0.06, 0.12, 0.14, 0.16, S.petal, S.petalTop),
      bx(-0.04, 0, z + r, 0.12, 0.14, 0.18, S.petal, S.petalTop),
    );
  }
  // das Gesicht vorn
  const f = open > 0 ? 0.09 : 0.26;
  const shut = eyes === 'zu';
  out.push(
    bx(f, -0.17, z + 0.06, 0.03, 0.12, shut ? 0.03 : 0.11, S.eye),
    bx(f, 0.17, z + 0.06, 0.03, 0.12, shut ? 0.03 : 0.11, S.eye),
    bx(f, -0.3, z - 0.1, 0.03, 0.1, 0.06, S.cheek),
    bx(f, 0.3, z - 0.1, 0.03, 0.1, 0.06, S.cheek),
    yawn ? bx(f, 0, z - 0.28, 0.03, 0.16, 0.16, S.mouth) : bx(f, 0, z - 0.2, 0.03, 0.22, 0.04, S.mouth),
  );
  return out;
}

/**
 * Die Antwort der Sonnenblume (`p` 0 … 1): schlafend nickt sie einmal (der Kopf sinkt und hebt sich), offen gähnt sie
 * (bis 0,6) und lächelt dann. Bei stillem Bild die ganze Antwort lang: offen gähnend, schlafend genickt
 */
export function sonnenblumePose(
  p: number | undefined,
  awake: boolean,
  quiet: boolean,
): { eyes: 'zu' | 'auf'; yawn: boolean; nod: number } {
  if (!awake) return { eyes: 'zu', yawn: false, nod: p === undefined ? 0 : quiet ? 0.1 : p < 0.5 ? 0.1 : 0 };
  if (p === undefined) return { eyes: 'auf', yawn: false, nod: 0 };
  if (quiet) return { eyes: 'auf', yawn: true, nod: 0 };
  return p < 0.6 ? { eyes: p < 0.2 ? 'zu' : 'auf', yawn: p >= 0.2, nod: 0 } : { eyes: 'auf', yawn: false, nod: 0 };
}

/** Die Sonnenblume im Bild: schläft, bis die Geschichte erzählt ist, dann geht sie in `OPEN` Takten auf */
function sonnenblume(b: BeingShown, world: World, state: State, at: RideAt): RideBody[] {
  const quiet = still(at);
  const st = geschichteOf(state.packs, state.day);
  const open = st.offen === undefined ? 0 : quiet ? 1 : progressOf(st.offen, state.tick + at.frac, OPEN);
  const shown = Math.round(open * 12) / 12;
  const p = answerOf(b, 'sonnenblume', state, at);
  const pose = sonnenblumePose(p, shown > 0, quiet);
  const [x, y] = [Math.round(b.x * 2) / 2, Math.round(b.y * 2) / 2];
  return [
    {
      id: `innen:${b.plan.id}`,
      key: `innen:sonnenblume:${shown}:${pose.eyes}:${pose.yawn ? 1 : 0}:${pose.nod}`,
      x,
      y,
      z: world.cell(...b.plan.cells[0]!).h,
      dir: b.plan.dir,
      parts: sonnenblumeParts(shown, pose.eyes, pose.yawn, pose.nod),
      landmark: true,
      fixed: true,
      foot: 0.6,
    },
  ];
}

/** Alle Wesen des Gartens im Bild, nur wenn die Figur im Garten ist */
export function gartenWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('garten') || world.realm(state.player.x, state.player.y) !== 'garten') return [];
  return beingsShown(GARTEN_WESEN, world, state.packs, state.tick).flatMap((b) =>
    b.plan.kind === 'knospi'
      ? knospi(b, world, state, at)
      : b.plan.kind === 'sonnenblume'
        ? sonnenblume(b, world, state, at)
        : tropfi(b, world, state, at),
  );
}

/**
 * Die Töne der Wesen (`View2D.score`; Liste „Alle Töne im Garten“ in docs/games/garten-oben.md): nur als Antwort. Der
 * Tropfi macht „plip“: ein kurzer Sinus, der von A5 nach oben gleitet, leise. Die Knospi gähnt „mmh“: tief, weich,
 * fallend. Ein anderes Ereignis: undefined
 */
export const GARTEN_WESEN_TOENE: Readonly<Record<GartenArt, readonly Scored[]>> = {
  tropfi: [
    [880, 0.09, 'sine', 0.03, 1.5, 0],
    [1318.51, 0.06, 'sine', 0.018, 1.2, 0.1],
  ],
  // die Knospi gähnt: ein tiefer, weicher Sinus von G4 hinab, dann leiser E4 (wie ein müdes „mmh“)
  knospi: [
    [392, 0.32, 'sine', 0.024, 0.84, 0],
    [329.63, 0.26, 'sine', 0.016, 0.94, 0.3],
  ],
  // die Sonnenblume brummt oder gähnt tief und weich: G3 hinab, dann E3 (Sinus, leise)
  sonnenblume: [
    [196, 0.4, 'sine', 0.024, 0.86, 0],
    [164.81, 0.34, 'sine', 0.016, 0.94, 0.36],
  ],
};

export function gartenWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in GARTEN_ARTEN)) return undefined;
  if (e.act === 'nah') return [];
  return [...GARTEN_WESEN_TOENE[e.who as GartenArt]];
}
