// Garten oben von innen – Bild und Ton der Wesen (#255 X1b), gleich für 2D und 3D – rein, ohne DOM und Three.js. Jedes
// Wesen ist ein Körper (`RideBody`, wie die Wesen der Pyramide): 2D zeichnet ihn drinnen von oben, 3D in der Szene
// drinnen über der Schulter und von oben (eine Engine). Eigene, runde, freundliche Formen, kein Rot, kein Gold.
// - Tropfi (Hub-Seite: „kleine Wassertropfen-Wesen am Teich. Sie hüpfen einmal in die Höhe“): ein Wassertropfen in
//   Türkis, unten rund und breit, oben spitz, mit hellem Glanz, zwei dunklen Punkt-Augen und einem kleinen Lächeln; er
//   wippt leise (atmet), glimmt im Dunkel. Hüpft er auf seiner Bahn ein Feld weiter, macht er dabei einen kleinen Satz.
//   Antwort: Er duckt sich kurz, springt einmal hoch (etwa eine halbe Figur), landet und wackelt nach.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand; die Antwort
// als Tropfi oben in der Luft), der Ton bleibt. Ton: nur als Antwort ein leises „plip“ (Sinus, steigend), nichts im Takt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Garten oben: Tür und Zone 1 (#255 X1b)“)

import type { Dir, Part } from '../../../../lib/games/front';
import { ROLL_SLIDE, beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { GARTEN_ARTEN, GARTEN_WESEN, type GartenArt } from './mitwachsen-garten-wesen';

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

/** Alle Wesen des Gartens im Bild, nur wenn die Figur im Garten ist */
export function gartenWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('garten') || world.realm(state.player.x, state.player.y) !== 'garten') return [];
  return beingsShown(GARTEN_WESEN, world, state.packs, state.tick).flatMap((b) => tropfi(b, world, state, at));
}

/**
 * Die Töne der Wesen (`View2D.score`; Liste „Alle Töne im Garten“ in docs/games/garten-oben.md): nur als Antwort. Der
 * Tropfi macht „plip“: ein kurzer Sinus, der von A5 nach oben gleitet, leise. Ein anderes Ereignis: undefined
 */
export const GARTEN_WESEN_TOENE: Readonly<Record<GartenArt, readonly Scored[]>> = {
  tropfi: [
    [880, 0.09, 'sine', 0.03, 1.5, 0],
    [1318.51, 0.06, 'sine', 0.018, 1.2, 0.1],
  ],
};

export function gartenWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in GARTEN_ARTEN)) return undefined;
  if (e.act === 'nah') return [];
  return [...GARTEN_WESEN_TOENE[e.who as GartenArt]];
}
