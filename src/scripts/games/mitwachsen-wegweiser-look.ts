// Wegweiser zu den Geheimorten im Bild (#255 K3, Regeln in mitwachsen-wegweiser.ts) – rein, ohne DOM und Three.js, ein
// Körper (`RideBody`), den 2D und 3D gleich zeichnen. Ein Pfosten aus Holz, daran je Schild ein kurzer Arm, der wirklich
// in seine Richtung zeigt (eine der acht, in Stufen aus kleinen Klötzchen), und am Ende des Arms eine Tafel mit dem Bild
// des Orts. Die Tafel schaut zur Kamera (auf der Lichtung nach Süden, von oben wie über der Schulter zu sehen), so ist
// jedes Bild lesbar, wohin der Arm auch zeigt. Eine wache Tür: Die Tafel leuchtet weiß wie der Wach-Stern
// (`STERN_COLORS`, weicher Schein), sonst ist sie matt wie helles Holz. Kein Gold (Gold nur für Knöpfe), keine Schrift,
// eigene einfache Bilder. Drinnen am Geheimweg derselbe Pfosten mit einem Schild, dem Bett (`wayBackBody`), dazu
// dasselbe Bild als Platte im Boden (von oben sieht man nur Flächen nach Süden, wie die Wegweiser der Pyramide, P8).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wegweiser (#255 K3)“)

import type { Dir, Fine, Part } from '../../lib/games/front';
import type { Point } from '../../data/games/mitwachsen';
import { LICHTUNG_HOME } from './mitwachsen-home';
import type { RideBody } from './mitwachsen-ride-view';
import type { State } from './mitwachsen-state';
import { DIR8, WEGWEISER_AT, lichtungSigns, type Sign } from './mitwachsen-wegweiser';
import type { World } from './mitwachsen-world';

/**
 * Holz des Pfostens und der Rahmen, die matte Tafel, die leuchtende Tafel: weiß wie der Wach-Stern (`STERN_COLORS` in
 * mitwachsen-inside-stern.ts, das der Kern nicht importiert, Regel `inside-is-for-packs`; ein Test hält beide gleich)
 */
export const WEGWEISER_COLORS = {
  post: '#8a6440',
  postTop: '#a07850',
  frame: '#6e4a2c',
  matt: '#dccaa4',
  lit: '#ffffff',
  litFrame: '#eef4ff',
} as const;

/**
 * Maße in Feldern: Pfosten (Breite), Arm (so weit je Achse, Dicke; drinnen kürzer, `INSIDE_REACH`), Tafel (Breite, Höhe,
 * Dicke), Abstand der Schilder und Mitte der obersten Tafel bei allen sieben Orten (`topOf`)
 */
export const WEGWEISER_SIZE = {
  post: 0.16,
  arm: 0.8,
  armThick: 0.08,
  plateW: 0.7,
  plateH: 0.48,
  plateD: 0.05,
  gap: 0.4,
  top: 2.85,
} as const;

/** Ein Bild: Rechtecke [s0, s1, t0, t1, Farbe], `s` quer von links nach rechts (0 … 1), `t` von unten nach oben */
export type Stroke = readonly [number, number, number, number, string];

const WOOD = '#9a6a40';
const WOOD_DARK = '#6e4a2c';
/**
 * Die Bilder der Schilder (Hub-Seite, Skizze 2b): Pyramide, Blume (Garten oben), Muschel (Riff), Eiskristall (Eisgrotte),
 * Kochtopf (Glutküche), Turm (Wolkenschloss), Biber (Biberbau); dazu das Bett für den Weg zurück drinnen, dasselbe wie
 * auf dem Wegweiser der Bettkammer in der Pyramide (P8). Einfach, freundlich, keine Schrift, kein Gold, kein Rot
 */
export const WEGWEISER_BILDER: Readonly<Record<Sign['id'], readonly Stroke[]>> = {
  pyramide: [
    [0.14, 0.86, 0.12, 0.3, '#c4945a'],
    [0.26, 0.74, 0.3, 0.48, '#c4945a'],
    [0.38, 0.62, 0.48, 0.66, '#c4945a'],
    [0.46, 0.54, 0.66, 0.82, '#d8b27a'],
    [0.45, 0.55, 0.12, 0.26, WOOD_DARK],
  ],
  garten: [
    [0.47, 0.53, 0.1, 0.55, '#4f9a3c'],
    [0.53, 0.7, 0.26, 0.34, '#58a73a'],
    [0.38, 0.62, 0.52, 0.88, '#e889c0'],
    [0.28, 0.72, 0.6, 0.8, '#e889c0'],
    [0.44, 0.56, 0.64, 0.76, '#f6e7b0'],
  ],
  riff: [
    [0.43, 0.57, 0.12, 0.28, '#e3948f'],
    [0.24, 0.76, 0.28, 0.54, '#f2aaa4'],
    [0.32, 0.68, 0.54, 0.7, '#f2aaa4'],
    [0.4, 0.6, 0.7, 0.8, '#f2aaa4'],
    [0.36, 0.39, 0.3, 0.66, '#c9716e'],
    [0.485, 0.515, 0.3, 0.78, '#c9716e'],
    [0.61, 0.64, 0.3, 0.66, '#c9716e'],
  ],
  eisgrotte: [
    [0.47, 0.53, 0.1, 0.9, '#6ab7e0'],
    [0.16, 0.84, 0.47, 0.53, '#6ab7e0'],
    [0.28, 0.36, 0.24, 0.32, '#6ab7e0'],
    [0.64, 0.72, 0.24, 0.32, '#6ab7e0'],
    [0.28, 0.36, 0.68, 0.76, '#6ab7e0'],
    [0.64, 0.72, 0.68, 0.76, '#6ab7e0'],
    [0.43, 0.57, 0.43, 0.57, '#bfe4f6'],
  ],
  glutkueche: [
    [0.22, 0.78, 0.14, 0.54, '#c0703f'],
    [0.16, 0.84, 0.54, 0.62, '#8e4f2c'],
    [0.08, 0.16, 0.4, 0.5, '#8e4f2c'],
    [0.84, 0.92, 0.4, 0.5, '#8e4f2c'],
    [0.34, 0.39, 0.68, 0.84, '#b9b2a6'],
    [0.48, 0.53, 0.72, 0.9, '#b9b2a6'],
    [0.62, 0.67, 0.68, 0.84, '#b9b2a6'],
  ],
  wolkenschloss: [
    [0.14, 0.86, 0.08, 0.2, '#c6d4e4'],
    [0.36, 0.64, 0.2, 0.7, '#b4a0dc'],
    [0.32, 0.41, 0.7, 0.82, '#b4a0dc'],
    [0.455, 0.545, 0.7, 0.82, '#b4a0dc'],
    [0.59, 0.68, 0.7, 0.82, '#b4a0dc'],
    [0.45, 0.55, 0.2, 0.38, '#6e5a96'],
    [0.46, 0.54, 0.5, 0.6, '#6e5a96'],
  ],
  biberbau: [
    [0.08, 0.3, 0.18, 0.28, '#5a3a22'],
    [0.26, 0.7, 0.18, 0.52, '#8e5c37'],
    [0.58, 0.84, 0.38, 0.62, '#8e5c37'],
    [0.62, 0.69, 0.62, 0.7, '#8e5c37'],
    [0.72, 0.77, 0.52, 0.57, '#3a2a1d'],
    [0.77, 0.82, 0.38, 0.44, '#f6efdc'],
  ],
  bett: [
    [0.16, 0.22, 0.16, 0.6, WOOD],
    [0.16, 0.84, 0.26, 0.38, WOOD],
    [0.78, 0.84, 0.16, 0.3, WOOD],
    [0.22, 0.38, 0.38, 0.5, '#f6efdc'],
    [0.38, 0.84, 0.38, 0.48, '#7fa6c9'],
  ],
};

/** Weicher Schein der leuchtenden Tafel (wie die Mitte des Wach-Sterns); alles andere ohne Schatten, scharf */
const GLOW: Fine = { halo: true, noShadow: true };
const SHARP: Fine = { noShadow: true };

/** Ein Quader in Feldern der Karte relativ zur Mitte des Körpers (x nach Osten, y nach Süden), als Teil mit Blick nach Norden */
const mp = (
  x0: number,
  y0: number,
  z: number,
  w: number,
  d: number,
  h: number,
  color: string,
  fine: Fine = SHARP,
): Part => [-(y0 + d), x0, z, d, w, h, color, color, undefined, fine];

/** Normale einer Fläche (wohin sie schaut) und die Richtung nach rechts, wie man davor steht */
const FACING: Readonly<Record<Dir, readonly [Point, Point]>> = {
  s: [
    [0, 1],
    [1, 0],
  ],
  n: [
    [0, -1],
    [-1, 0],
  ],
  e: [
    [1, 0],
    [0, -1],
  ],
  w: [
    [-1, 0],
    [0, 1],
  ],
};

/**
 * Teile einer Tafel mit Bild um die Mitte (cx, cy) auf Höhe `z` (Unterkante), mit der Fläche nach `facing`: Rahmen, Feld
 * (matt oder leuchtend), Bild. Hinten nur Holz
 */
export function plateParts(
  cx: number,
  cy: number,
  z: number,
  facing: Dir,
  pic: readonly Stroke[],
  lit: boolean,
): Part[] {
  const { plateW: W, plateH: H, plateD: D } = WEGWEISER_SIZE;
  const [[nx, ny], [rx, ry]] = FACING[facing];
  /** Rechteck s0 … s1 quer (0 … 1), t0 … t1 hoch, von d0 bis d1 vor der Mitte der Tafel */
  const rect = (s0: number, s1: number, t0: number, t1: number, d0: number, d1: number, color: string, fine?: Fine) => {
    const xs = [cx + rx * (s0 - 0.5) * W + nx * d0, cx + rx * (s1 - 0.5) * W + nx * d1];
    const ys = [cy + ry * (s0 - 0.5) * W + ny * d0, cy + ry * (s1 - 0.5) * W + ny * d1];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return mp(x0, y0, z + t0 * H, x1 - x0, y1 - y0, (t1 - t0) * H, color, fine);
  };
  const C = WEGWEISER_COLORS;
  // Rand ringsum gleich breit; das Bild quadratisch in der Mitte (die Tafel ist breiter als hoch)
  const [pad, a] = [0.08, H / W];
  const across = (v: number) => 0.5 + (v - 0.5) * (1 - 2 * pad) * a;
  const up = (v: number) => pad + v * (1 - 2 * pad);
  return [
    rect(0, 1, 0, 1, -D / 2, D / 2, lit ? C.litFrame : C.frame),
    rect(pad * a, 1 - pad * a, pad, 1 - pad, D / 2, D / 2 + 0.01, lit ? C.lit : C.matt, lit ? GLOW : SHARP),
    ...pic.map(([s0, s1, t0, t1, color]) =>
      rect(across(s0), across(s1), up(t0), up(t1), D / 2 + 0.01, D / 2 + 0.018, color),
    ),
  ];
}

/**
 * Der Arm von der Mitte des Pfostens in Richtung `to` (Index in `DIR8`) auf Höhe `z`, `reach` weit je Achse: gerade ein
 * Brett, schräg in Stufen aus Klötzchen
 */
function armParts(to: number, z: number, reach: number): Part[] {
  const [dx, dy] = DIR8[to]!;
  const t = WEGWEISER_SIZE.armThick;
  const C = WEGWEISER_COLORS;
  if (!dx || !dy) {
    const [x0, x1] = dx ? [Math.min(0, dx * reach), Math.max(0, dx * reach)] : [-t / 2, t / 2];
    const [y0, y1] = dy ? [Math.min(0, dy * reach), Math.max(0, dy * reach)] : [-t / 2, t / 2];
    return [mp(x0, y0, z, x1 - x0, y1 - y0, t, C.post)];
  }
  const n = 5;
  const step = reach / n;
  return Array.from({ length: n }, (_, i) => {
    const [cx, cy] = [dx * step * (i + 0.5), dy * step * (i + 0.5)];
    return mp(cx - t / 2 - step / 4, cy - t / 2 - step / 4, z, t + step / 2, t + step / 2, t, C.post);
  });
}

/**
 * Wo die Tafel eines Arms in Richtung `to` sitzt (Mitte, relativ zum Pfosten): am Ende des Arms, `reach` weit je Achse
 * (schräg also so weit quer wie gerade, so stehen die Tafeln schräger Arme neben denen gerader)
 */
export function plateAt(to: number, reach: number = WEGWEISER_SIZE.arm): Point {
  const [dx, dy] = DIR8[to]!;
  return [dx * reach, dy * reach];
}

/** Höhe der Mitte der obersten Tafel bei `n` Schildern: mit einem Schild auf Augenhöhe, mit mehr darüber gestapelt */
export const topOf = (n: number) => Math.max(1.45, WEGWEISER_SIZE.top - (7 - n) * WEGWEISER_SIZE.gap);

/**
 * Teile eines Wegweisers um die Mitte seines Pfostens: der Pfosten mit Kappe, je Schild ein Arm und eine Tafel mit der
 * Fläche nach `facing`, von oben nach unten erst die nach Norden, dann quer, dann nach Süden; `reach`: so weit reicht ein Arm je Achse
 */
export function signpostParts(signs: readonly Sign[], facing: Dir = 's', reach: number = WEGWEISER_SIZE.arm): Part[] {
  const { post: p, plateH, armThick: t } = WEGWEISER_SIZE;
  const C = WEGWEISER_COLORS;
  // Der Arm liegt nie vor dem Bild, von Süden gesehen (2D, und 3D schaut auch von Süden): Eine Tafel nördlich des Pfostens
  // steht auf ihrem Arm, jede andere hängt darunter. Drinnen (Tafel nicht nach Süden) hängt sie immer
  const rows = signRows(signs, reach).map((r) => ({
    ...r,
    arm: facing === 's' && DIR8[r.sign.to]![1] < 0 ? r.z - 0.02 - t : r.z + plateH + 0.02,
  }));
  const tall = Math.max(0, ...rows.map((r) => r.arm + t));
  const out: Part[] = [
    mp(-p / 2, -p / 2, 0, p, p, tall, C.post),
    mp(-p / 2 - 0.02, -p / 2 - 0.02, tall, p + 0.04, p + 0.04, 0.05, C.postTop),
  ];
  for (const { sign: s, at, z, arm } of rows) {
    out.push(...armParts(s.to, arm, reach));
    out.push(...plateParts(at[0], at[1], z, facing, WEGWEISER_BILDER[s.id], s.lit));
  }
  return out;
}

/**
 * Wo die Tafeln hängen: je Schild die Mitte (relativ zum Pfosten) und die Unterkante. Nach Norden oben (genau nach
 * Norden zuoberst), nach Süden unten, sonst in der Reihe der Kette: Eine Tafel weiter nördlich steht im Bild höher, so liegt keine vor einer anderen, von
 * oben wie über der Schulter
 */
export function signRows(signs: readonly Sign[], reach: number = WEGWEISER_SIZE.arm) {
  const { gap, plateH } = WEGWEISER_SIZE;
  const top = topOf(signs.length);
  // genau nach Norden ganz oben: Der Pfosten endet an ihrem Arm, so steht er nie vor ihrem Bild
  const order = (s: Sign) => DIR8[s.to]![1] * 2 + (DIR8[s.to]![1] < 0 && DIR8[s.to]![0] ? 1 : 0);
  const rows = [...signs].sort((a, b) => order(a) - order(b));
  return rows.map((sign, i) => ({ sign, at: plateAt(sign.to, reach), z: top - i * gap - plateH / 2 }));
}

/** Schlüssel der Form (die 3D-Ansicht hält jede Form, einmal gebaut): Bild, Richtung und Licht je Schild */
const keyOf = (signs: readonly Sign[], facing: Dir) =>
  `wegweiser:${facing}:${signs.map((s) => `${s.id}${s.to}${s.lit ? '+' : '-'}`).join(',')}`;

/**
 * Der Wegweiser auf der Lichtung als Körper (2D und 3D gleich), wenn er dort steht (Deko `wegweiser` auf dem Feld neben
 * dem Bett der Lichtung): je freigeschaltetem Ort ein Schild, das bei wacher Tür leuchtet
 */
export function wegweiserBodies(state: Pick<State, 'packs' | 'age'>, world: Pick<World, 'cell' | 'gates'>): RideBody[] {
  const [x, y] = [LICHTUNG_HOME.bed[0] + WEGWEISER_AT[0], LICHTUNG_HOME.bed[1] + WEGWEISER_AT[1]];
  if (world.cell(x, y).deco !== 'wegweiser') return [];
  const signs = lichtungSigns([x, y], world.gates, state.packs, state.age);
  if (!signs.length) return [];
  return [
    {
      id: 'wegweiser',
      key: keyOf(signs, 's'),
      x,
      y,
      z: world.cell(x, y).h,
      dir: 'n',
      parts: signpostParts(signs),
      fixed: true,
      foot: 0.2,
    },
  ];
}

/**
 * Derselbe Wegweiser drinnen am Geheimweg (#255 K3): ein Schild mit dem Bett, der Arm zeigt nach `to` (an der Wand
 * entlang zur Geheimwand, dem Weg zurück Richtung Eingang), die Tafel schaut nach `facing` (zu Jonas, wenn er vor der Wand steht); dazu das Bild
 * als Platte im Boden. `at`: Mitte des Pfostens auf der Karte, `h` Höhe des Bodens
 */
export function wayBackBody(id: string, at: Point, h: number, to: number, facing: Dir): RideBody {
  const sign: Sign = { id: 'bett', to, lit: false };
  const floor = floorPlate(WEGWEISER_BILDER.bett);
  return {
    id: `innen:wegweiser:${id}`,
    key: `innen:${keyOf([sign], facing)}`,
    x: at[0] - 0.5,
    y: at[1] - 0.5,
    z: h,
    dir: 'n',
    parts: [...signpostParts([sign], facing, INSIDE_REACH), ...floor],
    landmark: true,
    foot: 0,
  };
}

/** Drinnen reicht der Arm nur so weit: Die Tafel bleibt vor der Wand und verdeckt die Geheimwand kaum */
export const INSIDE_REACH = 0.45;

/** Das Bild als Platte flach im Boden vor dem Pfosten (Norden oben wie die Karte), von oben in jeder Lage zu sehen */
function floorPlate(pic: readonly Stroke[]): Part[] {
  const s = 0.5;
  const [x0, y0] = [-s / 2, 0.12];
  const rect = (s0: number, s1: number, t0: number, t1: number, z: number, color: string): Part =>
    mp(x0 + s0 * s, y0 + (1 - t1) * s, 0, (s1 - s0) * s, (t1 - t0) * s, z, color);
  return [
    rect(0, 1, 0, 1, 0.014, WEGWEISER_COLORS.frame),
    rect(0.08, 0.92, 0.08, 0.92, 0.02, WEGWEISER_COLORS.matt),
    ...pic.map(([a, b, c, d, color]) =>
      rect(0.08 + a * 0.84, 0.08 + b * 0.84, 0.08 + c * 0.84, 0.08 + d * 0.84, 0.026, color),
    ),
  ];
}
