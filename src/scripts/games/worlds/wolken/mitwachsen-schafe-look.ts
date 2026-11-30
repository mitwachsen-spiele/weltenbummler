// Bild und Ton der Wolkenschafe und Sternchen (#35, mitwachsen-schafe.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Wolkenhaufen: drei Wolkenbäusche mit Schattenrand und einem Kringel obenauf (so unterscheidet man ihn vom
// Wolkenwulst am Rand); er wächst Stufe um Stufe zum Wolkenschaf: ein runder Wollbauch (1), mit Beinchen und
// Stummelschwanz (2), mit Kopf, Ohren, Augen und rosa Bäckchen (3, das Wolkenschaf schaut zur Kamera). Es blökt „mäh“
// beim Fertigwerden, bei jedem Hineinlaufen und ab und zu, wenn die Figur in der Nähe ist (`ambient`). Sternchen: ein
// flacher Stern aus Vanille mit hellem Kern und seiner Ziffer obenauf (Pixel-Ziffern aus `DIGITS`, die einzige Schrift);
// steht die Figur auf ihm, schwebt seine Ziffer groß über ihr (`starBodies`). Es klingt mit zwei hellen Tönen, höher mit
// der Zahl (C-Pentatonik wie die Fähnchen im Eis). Kein Aktionsgold, kein Rot; nichts bewegt sich von selbst, so gilt
// auch reduzierte Bewegung.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Wolkenschafe und Sternchen)

import type { Fine, Part } from '../../../../lib/games/front';
import { DIGITS } from '../../../../data/games/mitwachsen-digits';
import { WOLKEN_COLORS as C } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import type { RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { heapsIn } from './mitwachsen-schafe';
import { SHEEP, heapAt, heapsOf } from './mitwachsen-wolken-save';

const WOLKE: Fine = { skin: 'schnee' },
  WOLLE: Fine = { skin: 'fell' },
  STERN: Fine = { skin: 'eisblock' },
  GLANZ: Fine = { halo: true };

type Pair = readonly [string, string];
const q = (x: number, y: number, z: number, w: number, d: number, h: number, [s, t]: Pair, fine?: Fine): Box =>
  fine ? [x, y, z, w, d, h, s, t, undefined, fine] : [x, y, z, w, d, h, s, t];
const EYE: Pair = [C.eye, C.eye];
const CHEEK: Pair = [C.cheek, C.cheek];

/** Der Haufen, bevor er wächst: Schattenrand, drei Bäusche, ein Kringel obenauf */
const heap = (x: number, y: number, h: number): Box[] => [
  q(x + 0.08, y + 0.14, h, 0.84, 0.76, 0.03, [C.shade, C.shade]),
  q(x + 0.12, y + 0.22, h + 0.03, 0.42, 0.5, 0.26, C.cloud, WOLKE),
  q(x + 0.46, y + 0.3, h + 0.03, 0.4, 0.46, 0.2, C.cloud, WOLKE),
  q(x + 0.3, y + 0.32, h + 0.29, 0.34, 0.34, 0.16, C.cloud, WOLKE),
  q(x + 0.42, y + 0.42, h + 0.45, 0.1, 0.1, 0.08, C.cloud, WOLKE), // Kringel
];
/** Der Wollbauch (ab Stufe 1), mit einer schmaleren Kappe obenauf, damit er rund wirkt */
const belly = (x: number, y: number, z: number): Box[] => [
  q(x + 0.16, y + 0.2, z, 0.68, 0.56, 0.34, C.wool, WOLLE),
  q(x + 0.22, y + 0.26, z + 0.34, 0.56, 0.44, 0.08, C.wool, WOLLE),
];
/** Beinchen und Stummelschwanz (ab Stufe 2): der Bauch steht nun auf ihnen */
const legs = (x: number, y: number, h: number): Box[] => [
  ...[
    [0.24, 0.26],
    [0.64, 0.26],
    [0.24, 0.62],
    [0.64, 0.62],
  ].map(([lx, ly]) => q(x + lx!, y + ly!, h, 0.1, 0.1, 0.18, C.face, WOLLE)),
  q(x + 0.44, y + 0.12, h + 0.36, 0.12, 0.08, 0.12, C.wool, WOLLE), // Schwanz hinten
];
/** Kopf mit Wollschopf, Ohren, Augen, Bäckchen und Näschen (Stufe 3): schaut zur Kamera */
const head = (x: number, y: number, h: number): Box[] => {
  const face = y + 0.9; // Vorderseite des Kopfs
  return [
    q(x + 0.34, y + 0.66, h + 0.38, 0.32, 0.24, 0.28, C.face, WOLLE),
    q(x + 0.32, y + 0.68, h + 0.62, 0.36, 0.2, 0.1, C.wool, WOLLE), // Wollschopf
    q(x + 0.2, y + 0.72, h + 0.56, 0.14, 0.08, 0.06, C.face, WOLLE), // Ohren
    q(x + 0.66, y + 0.72, h + 0.56, 0.14, 0.08, 0.06, C.face, WOLLE),
    q(x + 0.4, face, h + 0.54, 0.05, 0.02, 0.05, EYE),
    q(x + 0.55, face, h + 0.54, 0.05, 0.02, 0.05, EYE),
    q(x + 0.35, face, h + 0.46, 0.06, 0.02, 0.04, CHEEK), // Bäckchen
    q(x + 0.59, face, h + 0.46, 0.06, 0.02, 0.04, CHEEK),
    q(x + 0.47, face, h + 0.42, 0.06, 0.02, 0.03, EYE), // Näschen
  ];
};

/** Wolkenhaufen auf Stufe `stage` (0 Haufen … `SHEEP` Wolkenschaf) als Quader im Feld (x, y) */
export function sheepBoxes(c: Cell, x: number, y: number, stage: number): Box[] {
  const h = c.h;
  if (stage <= 0) return heap(x, y, h);
  if (stage === 1) return [q(x + 0.1, y + 0.16, h, 0.8, 0.68, 0.03, [C.shade, C.shade]), ...belly(x, y, h + 0.03)];
  const out = [...legs(x, y, h), ...belly(x, y, h + 0.18)];
  return stage >= SHEEP ? [...out, ...head(x, y, h)] : out;
}

/** Wolkenhaufen für die Ansichten: Stufe nach dem Spielstand (`at.packs`) */
export const heapDeco: DrawDeco = (_world, c, x, y, at) => sheepBoxes(c, x, y, heapAt(at.packs, c.note ?? -1));

const PX = 0.07;
/** Sternchen (`numstar`): flacher Stern aus vier Zacken um einen hellen Kern, seine Ziffer `note` obenauf */
export function starBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [side, top] = C.star;
  const out: Box[] = [
    q(x + 0.39, y + 0.12, h, 0.22, 0.76, 0.06, [side, side], STERN),
    q(x + 0.12, y + 0.39, h, 0.76, 0.22, 0.06, [side, side], STERN),
    q(x + 0.26, y + 0.26, h, 0.48, 0.48, 0.08, [side, top], STERN),
    q(x + 0.46, y + 0.2, h + 0.08, 0.08, 0.06, 0.03, [top, top], GLANZ), // Glanz an der hinteren Zacke
  ];
  return [...out, ...digitBoxes(x, y, h + 0.08, c.note ?? 0)];
}

/** Die Ziffer `n` flach obenauf in dunklem Lila, mitten im Feld (Sternchen, Zahlensteine der Glitzerblase) */
export const digitBoxes = (x: number, y: number, z: number, n: number): Box[] =>
  (DIGITS[n] ?? []).flatMap((line, row) =>
    [...line].flatMap((ch, col) =>
      ch === '#' ? [q(x + 0.395 + col * PX, y + 0.325 + row * PX, z, PX, PX, 0.012, [C.ink, C.ink])] : [],
    ),
  );

/** Sternchen für die Ansichten */
export const starDeco: DrawDeco = (_world, c, x, y) => starBoxes(c, x, y);

/** Was am Spielstand die Stücke der 3D-Ansicht ändert: wie weit die Wolkenhaufen gewachsen sind */
export const heapStamp = (packs: Readonly<Record<string, unknown>>): string => `schafe:${heapsOf(packs).join('')}`;

/** Größe eines Pixels der Ziffer über der Figur (Felder) */
const BIG = 0.12;
/**
 * Die Ziffer `n` groß über der Figur: kleine Würfel in dunklem Lila, zur Kamera (von vorn gesehen liegt „rechts“ links
 * im Bild), ohne Schild: Auf Wolke und Himmel liest man sie so am besten
 */
const digitParts = (n: number): Part[] =>
  (DIGITS[n] ?? []).flatMap((line, row) =>
    [...line].flatMap((ch, col): Part[] =>
      ch === '#' ? [[0, (1 - col) * BIG - BIG / 2, 2.55 - (row + 1) * BIG, BIG, BIG, BIG, C.ink, C.ink]] : [],
    ),
  );
const BADGES = new Map<number, Part[]>();
const badge = (n: number): Part[] => {
  let parts = BADGES.get(n);
  if (!parts) BADGES.set(n, (parts = digitParts(n)));
  return parts;
};

/** Steht die Figur auf einem Sternchen oder einem Zahlenstein der Glitzerblase (#27), schwebt seine Ziffer groß über ihr */
export function starBodies(state: State, world: World): readonly RideBody[] {
  const { x, y } = state.player;
  const c = world.cell(x, y);
  if ((c.deco !== 'numstar' && c.deco !== 'cloudstone') || !c.note || state.ride || state.sleeping) return [];
  return [
    { id: 'wolken:ziffer', key: `wolken:ziffer:${c.note}`, x, y, z: c.h, dir: 's', parts: badge(c.note), foot: 0 },
  ];
}

/** Tonleiter der Sternchen 1 bis 9: C5 D5 E5 G5 A5 C6 D6 E6 G6 */
const LADDER = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
/** Ein Sternchen klingt: zwei helle Töne, höher mit seiner Zahl, mit leisem Glitzern obenauf */
export const starScore = (n: number): Scored[] => {
  const f = LADDER[Math.max(1, Math.min(9, n)) - 1]!;
  return [
    [f, 0.12, 'sine', 0.05, 1, 0],
    [f * 1.5, 0.2, 'triangle', 0.025, 1, 0.08],
  ];
};
/** Das Wolkenschaf blökt: „mä-äh“, weich und ein wenig zittrig, zum Ende hin fallend */
export const BLEAT: readonly Scored[] = [
  [392, 0.16, 'triangle', 0.05, 1.04, 0],
  [415.3, 0.12, 'triangle', 0.045, 0.98, 0.15],
  [392, 0.22, 'triangle', 0.04, 0.86, 0.26],
];
/** Ein Wolkenhaufen wächst: ein weiches Ploppen, höher mit der Stufe; beim Wolkenschaf blökt es dazu */
export function sheepScore(stage: number): Scored[] {
  const f = [523.25, 659.25, 783.99][Math.max(1, Math.min(3, stage)) - 1]!;
  const pop: Scored[] = [
    [f, 0.1, 'sine', 0.05, 1.3, 0],
    [f * 1.5, 0.14, 'sine', 0.03, 1, 0.08],
  ];
  return stage >= SHEEP ? [...pop, ...BLEAT.map((t): Scored => [t[0], t[1], t[2], t[3], t[4], t[5] + 0.3])] : pop;
}

/** So nah (Felder, Schachbrett) blökt ein Wolkenschaf ab und zu von selbst, höchstens alle `BLEAT_EVERY` ms */
export const BLEAT_NEAR = 5;
export const BLEAT_EVERY = 11_000;
const lastBleat = new WeakMap<World, number>();
/**
 * Töne der Umgebung: Ist die Figur nah an einem fertigen Wolkenschaf (auf Erkundetem), blökt es ab und zu leise. Das
 * erste Mal erst nach `BLEAT_EVERY`, so blökt es nicht schon beim Ankommen
 */
export function bleatAmbient(
  world: World,
  state: State,
  now: number,
  explored: (x: number, y: number) => boolean,
): readonly Scored[] {
  const { x, y } = state.player;
  if (world.realm(x, y) !== 'wolken') return [];
  const near = heapsIn(world).some(
    (h) =>
      heapAt(state.packs, h.n) >= SHEEP &&
      Math.max(Math.abs(h.at[0] - x), Math.abs(h.at[1] - y)) <= BLEAT_NEAR &&
      explored(...h.at),
  );
  const last = lastBleat.get(world);
  if (!near) {
    lastBleat.delete(world);
    return [];
  }
  if (last === undefined || now < last) {
    lastBleat.set(world, now);
    return [];
  }
  if (now - last < BLEAT_EVERY) return [];
  lastBleat.set(world, now);
  return BLEAT.map((t): Scored => [t[0], t[1], t[2], t[3] * 0.6, t[4], t[5]]);
}
