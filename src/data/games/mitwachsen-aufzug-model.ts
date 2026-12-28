// Das Aufzug-Wölkchen mit Gesicht (#255 X5b; Hub-Seite „Das Wolkenschloss“, Hinein: „ein dickes Aufzug-Wölkchen mit
// Gesicht. Schlafend schnarcht es ganz leise. Wach lächelt es, goldener Rand dort, wo man draufsteigt“; Wesen: „die
// Aufzug-Wölkchen mit Gesicht“) – ein Modell aus Teilen (wie `front.ts`: vorn, rechts, unten, Länge, Breite, Höhe,
// Farbe, oben), gleich für 2D und 3D. Eine Quelle für beide Pakete, die es zeigen: die Wolkenwelt (das große Wölkchen am
// Rand der Kuschelwolke, die Tür) und das Wolkenschloss (dasselbe Wölkchen drinnen, wo es Jonas absetzt, und die
// kleinen Pendel-Wölkchen an den Lücken). Kein Paket importiert ein anderes (`world-packs-stay-apart`), darum liegt es
// hier. Eigene Form: ein runder, dicker Bauch aus Wolkenweiß mit drei Bauschen obenauf, vorn ein Gesicht mit Augen,
// rosa Bäckchen und einem Lächeln; kein Rot. Gold nur am Rand obenauf, wenn man draufsteigen kann (Aktion).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Tür und Zone 1 (#255 X5b)“)

import type { Fine, Part } from '../../lib/games/front';
import { GOLD } from './mitwachsen-portals';

/** Farben des Wölkchens: Weiß, ein Hauch Blau im Schatten, Rosa an den Bäckchen, dunkles Blau der Augen */
export const AUFZUG_COLORS = {
  cloud: '#fbfcff',
  cloudTop: '#ffffff',
  shade: '#e3ecfb',
  cheek: '#f7c6d9',
  eye: '#3d4a6b',
  mouth: '#e38aa8',
} as const;
const C = AUFZUG_COLORS;
const SOFT: Fine = { noShadow: true };

/** Was das Gesicht zeigt: schläft (Augen zu), wach (Augen auf, lächelt), lacht (Antwort: Augen froh, Mund weit) */
export type AufzugFace = 'schlaf' | 'wach' | 'lacht';

/** Maße des großen Wölkchens (Felder), bei `size` 1: so lang (vorn–hinten), so breit, so hoch der Bauch */
export const AUFZUG_FORM = { long: 1.5, wide: 1.9, belly: 0.55, puff: 0.32 } as const;

/** Ein Quader um die Mitte (vorn `f`, rechts `r`), unten `z` */
const bx = (f: number, r: number, z: number, lf: number, wr: number, h: number, color: string, top?: string): Part => [
  f - lf / 2,
  r - wr / 2,
  z,
  lf,
  wr,
  h,
  color,
  top ?? color,
  undefined,
  SOFT,
];

/**
 * Die Teile eines Aufzug-Wölkchens der Größe `size` (Anteil des großen) mit Gesicht `face`, um seine Mitte, Gesicht
 * vorn (+x). `breath` (0 oder 1): Im Schlaf hebt sich der Bauch langsam ein wenig. `gold`: ein schmaler goldener Rand
 * obenauf vorn, dort steigt man drauf (nur, wenn es wach ist und trägt)
 */
export function aufzugParts(size: number, face: AufzugFace, breath = 0, gold = false): Part[] {
  const L = AUFZUG_FORM.long * size;
  const W = AUFZUG_FORM.wide * size;
  const H = AUFZUG_FORM.belly * size * (1 + breath * 0.06);
  const P = AUFZUG_FORM.puff * size;
  const out: Part[] = [
    // der Bauch: unten etwas schmaler (rund), darüber breit
    bx(0, 0, 0, L * 0.8, W * 0.84, H * 0.3, C.shade, C.cloud),
    bx(0, 0, H * 0.3, L, W, H * 0.7, C.cloud, C.cloudTop),
    // drei Bausche obenauf, die mittlere höher und ein wenig hinten
    bx(-L * 0.08, 0, H, L * 0.62, W * 0.46, P, C.cloud, C.cloudTop),
    bx(L * 0.02, -W * 0.3, H, L * 0.5, W * 0.3, P * 0.7, C.cloud, C.cloudTop),
    bx(L * 0.02, W * 0.3, H, L * 0.5, W * 0.3, P * 0.7, C.cloud, C.cloudTop),
  ];
  const front = L / 2;
  const eyeZ = H * 0.62;
  const eyeR = W * 0.17;
  const e = 0.075 * Math.max(0.7, size);
  if (face === 'schlaf') {
    // Augen zu: zwei kurze Striche
    out.push([front - 0.01, -eyeR - e, eyeZ, 0.03, 2 * e, 0.025, C.eye, C.eye, 'f']);
    out.push([front - 0.01, eyeR - e, eyeZ, 0.03, 2 * e, 0.025, C.eye, C.eye, 'f']);
  } else {
    // Augen auf: runde Punkte; beim Lachen froh zugekniffen (oben ein Strich, flacher)
    const h = face === 'lacht' ? e * 0.55 : e * 1.1;
    out.push([front - 0.01, -eyeR - e / 2, eyeZ, 0.03, e, h, C.eye, C.eye, 'f']);
    out.push([front - 0.01, eyeR - e / 2, eyeZ, 0.03, e, h, C.eye, C.eye, 'f']);
    // das Lächeln: ein rosa Strich, beim Lachen breiter und höher
    const m = face === 'lacht' ? W * 0.2 : W * 0.13;
    out.push([front - 0.01, -m / 2, H * 0.36, 0.03, m, face === 'lacht' ? 0.06 : 0.035, C.mouth, C.mouth, 'f']);
  }
  // rosa Bäckchen neben dem Mund
  out.push([front - 0.012, -W * 0.33, H * 0.42, 0.03, W * 0.11, 0.06, C.cheek, C.cheek, 'f']);
  out.push([front - 0.012, W * 0.33 - W * 0.11, H * 0.42, 0.03, W * 0.11, 0.06, C.cheek, C.cheek, 'f']);
  // wach und zum Draufsteigen: ein schmaler goldener Rand obenauf, vorn am Bauch, wo man draufsteigt
  if (gold) out.push([front - 0.16, -W * 0.36, H - 0.005, 0.14, W * 0.72, 0.03, GOLD.side, GOLD.top]);
  return out;
}

/**
 * Ein langsames, leises Schnarchen ohne Ton (nur Bild, nie im Takt eines Tons): der Bauch hebt sich alle `period` ms für
 * eine Hälfte; still (reduzierte Bewegung, „Kamera bewegen: aus“) nie
 */
export const AUFZUG_BREATH = { period: 4200 } as const;
export const aufzugBreath = (now: number, still: boolean, shift = 0): 0 | 1 =>
  still ? 0 : Math.floor((now + shift) / (AUFZUG_BREATH.period / 2)) % 2 === 0 ? 0 : 1;
