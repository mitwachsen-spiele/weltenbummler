// Die Eisgrotte von innen – Bild und Ton der Wesen (#255 X3b), gleich für 2D und 3D – rein, ohne DOM und Three.js. Jedes
// Wesen ist ein Körper (`RideBody`, wie die Wesen der Pyramide und des Gartens): 2D zeichnet ihn drinnen von oben, 3D in
// der Szene drinnen über der Schulter und von oben (eine Engine). Eigene, runde, freundliche Formen, kein Rot, kein Gold.
// - Eiskrümel (Hub-Seite: „Kleine Schneeball-Wesen in den Ecken rollen einen Kreis und schlafen weiter“): ein runder
//   Schneeball aus drei Lagen, weiß mit einem Hauch Blau, hier und da ein glitzernder Eiskristall im Schnee, zwei
//   Strich-Augen (schlafend) und zwei kleine hellblaue Bäckchen. Er atmet langsam (zwei Stufen, je Krümel versetzt).
//   Antwort: Er öffnet die Augen (Punkte), rollt einmal einen kleinen Kreis um sein Feld (dreht sich dabei, so sieht man
//   das Rollen), kommt an seinem Platz an, schließt die Augen und schläft weiter. Das Krümelkind rollt auf seiner Bahn
//   langsam ein Feld weiter (es dreht sich dabei).
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Zustand; die Antwort mit
// offenen Augen an seinem Platz), der Ton bleibt. Ton: nur als Antwort ein leises, helles „flöck“ (zwei Sinus, fallend,
// leise), nichts im Takt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Tür und Zone 1 (#255 X3b)“)

import type { Dir, Part } from '../../../../lib/games/front';
import { ROLL_SLIDE, beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { EISGROTTE_ARTEN, EISGROTTE_WESEN, kruemelSize, type EisgrotteArt } from './mitwachsen-eisgrotte-wesen';

/** Farben der Eiskrümel: Schnee mit einem Hauch Blau, Glitzer, dunkle Augen, hellblaue Bäckchen; kein Rot, kein Gold */
export const KRUEMEL_COLORS = {
  snow: '#f4f8fc',
  shade: '#d2e2f0',
  deep: '#a8c2da',
  glint: '#bff4ff',
  eye: '#2c3a4c',
  cheek: '#b8dcf4',
} as const;
const C = KRUEMEL_COLORS;

/** Größe eines großen Krümels (Felder): fast die Hälfte der Figur hoch, gut ein halbes Feld breit */
export const KRUEMEL_SIZE = { w: 0.62, h: 0.56 } as const;
/**
 * So weit rollt ein Krümel bei seiner Antwort höchstens von seinem Platz weg (Felder): ein Kreis durch seinen Platz mit
 * dem halben Maß als Halbmesser, so bleibt er auf seinem Feld
 */
export const KRUEMEL_CIRCLE = 0.36;

/** Offene Augen der Krümel: runde Punkte so breit und hoch (Felder), groß genug, dass man sie in 2D von oben sieht */
export const KRUEMEL_EYE = 0.1;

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
 * Die Teile eines Krümels in der Größe `size` (Anteil): ein runder Schneeball aus drei Lagen (unten schmaler, in der
 * Mitte am breitesten, oben schmaler), zwei Glitzer, vorn die Augen (`eyes` 'zu': Striche, 'auf': Punkte) und zwei
 * Bäckchen. `breath` (0 … 1): beim Einatmen ein wenig höher und schmaler
 */
export function kruemelParts(size: number, eyes: 'zu' | 'auf', breath = 0): Part[] {
  const w = KRUEMEL_SIZE.w * size;
  const h = KRUEMEL_SIZE.h * size * (1 + breath * 0.06);
  const lay = (z: number, ww: number, hh: number, color: string, top?: string) =>
    bx(0, 0, z * h, ww * w, ww * w, hh * h, color, top);
  // offen große, runde Punkte (#255 X3b Review: in 2D von oben waren sie zu klein, die Antwort war nicht zu sehen)
  const eyeH = eyes === 'zu' ? 0.02 : KRUEMEL_EYE;
  const eyeW = eyes === 'zu' ? 0.06 : KRUEMEL_EYE;
  return [
    lay(0, 0.7, 0.18, C.deep, C.shade),
    lay(0.18, 1, 0.5, C.shade, C.snow),
    lay(0.68, 0.74, 0.2, C.snow),
    lay(0.88, 0.42, 0.12, C.snow),
    // Glitzer im Schnee
    bx(0.18 * w, 0.3 * w, 0.72 * h, 0.05, 0.05, 0.05, C.glint),
    bx(-0.2 * w, -0.34 * w, 0.48 * h, 0.05, 0.05, 0.05, C.glint),
    // Augen und Bäckchen vorn
    [0.5 * w - 0.01, -0.18 * w - eyeW / 2, 0.58 * h - eyeH / 4, 0.02, eyeW, eyeH, C.eye, C.eye, 'f'],
    [0.5 * w - 0.01, 0.18 * w - eyeW / 2, 0.58 * h - eyeH / 4, 0.02, eyeW, eyeH, C.eye, C.eye, 'f'],
    [0.5 * w - 0.01, -0.3 * w - 0.04, 0.44 * h, 0.02, 0.08, 0.04, C.cheek, C.cheek, 'f'],
    [0.5 * w - 0.01, 0.3 * w - 0.04, 0.44 * h, 0.02, 0.08, 0.04, C.cheek, C.cheek, 'f'],
  ];
}

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
const clamp01 = (p: number) => Math.max(0, Math.min(1, p));
const CLOCKWISE: readonly Dir[] = ['n', 'e', 's', 'w'];

/** Wie weit die Antwort ist (0 … 1), sonst undefined */
const answerOf = (b: BeingShown, kind: EisgrotteArt, state: State, at: RideAt) => {
  if (b.said === undefined) return undefined;
  const p = (state.tick - b.said + at.frac) / EISGROTTE_ARTEN[kind].answer;
  return p >= 0 && p < 1 ? p : undefined;
};

/**
 * Der Kreis der Antwort (`p` 0 … 1): erst Augen auf (bis 0,1), dann einmal im Kreis herum (bis 0,85, mit sanftem
 * Anfahren und Abbremsen), dann still am Platz; Versatz vom Feld (Felder) und wohin er dabei schaut. Bei stillem Bild am
 * Platz
 */
export function circleOf(p: number | undefined, quiet: boolean, dir: Dir): { dx: number; dy: number; dir: Dir } {
  if (p === undefined || quiet || p < 0.1 || p >= 0.85) return { dx: 0, dy: 0, dir };
  const u = (p - 0.1) / 0.75;
  const e = u * u * (3 - 2 * u);
  const a = e * Math.PI * 2;
  const start = CLOCKWISE.indexOf(dir);
  const turn = CLOCKWISE[(start + Math.floor(e * 4 + 0.5)) % 4]!;
  const r = KRUEMEL_CIRCLE / 2;
  return { dx: Math.sin(a) * r, dy: -(1 - Math.cos(a)) * r, dir: turn };
}

/** Ein Krümel im Bild: rollt von Feld zu Feld (`ROLL_SLIDE`), atmet langsam, antwortet mit einem kleinen Kreis */
function kruemel(b: BeingShown, world: World, state: State, at: RideAt): RideBody[] {
  const quiet = still(at);
  const q = quiet ? 1 : clamp01((state.tick - b.at + at.frac) / ROLL_SLIDE);
  const e = q * q * (3 - 2 * q);
  const x0 = b.from[0] + (b.x - b.from[0]) * e;
  const y0 = b.from[1] + (b.y - b.from[1]) * e;
  const moved = (b.from[0] !== b.x || b.from[1] !== b.y) && q < 1;
  const p = answerOf(b, 'kruemel', state, at);
  const ring = circleOf(p, quiet, b.plan.dir);
  const rollDir: Dir = b.x > b.from[0] ? 'e' : b.x < b.from[0] ? 'w' : b.y > b.from[1] ? 's' : 'n';
  // beim Rollen auf der Bahn dreht er sich zweimal ein Viertel weiter (so sieht man das Rollen)
  const dir: Dir = moved ? CLOCKWISE[(CLOCKWISE.indexOf(rollDir) + Math.floor(q * 2)) % 4]! : ring.dir;
  const eyes = p !== undefined && (quiet || p < 0.95) ? 'auf' : 'zu';
  const breath = quiet || p !== undefined || moved ? 0 : Math.sin(at.now / 1700 + b.x * 1.3) > 0.5 ? 1 : 0;
  const [x, y] = [x0 + ring.dx, y0 + ring.dy];
  const z = world.cell(Math.round(x0), Math.round(y0)).h;
  return [
    {
      id: `innen:${b.plan.id}`,
      key: `innen:kruemel:${kruemelSize(b.plan.id)}:${eyes}:${breath}`,
      x,
      y,
      z,
      dir,
      parts: kruemelParts(kruemelSize(b.plan.id), eyes, breath),
      landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
      foot: 0.22,
    },
  ];
}

/** Alle Wesen der Eisgrotte im Bild, nur wenn die Figur in der Eisgrotte ist */
export function eisgrotteWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('eisgrotte') || world.realm(state.player.x, state.player.y) !== 'eisgrotte') return [];
  return beingsShown(EISGROTTE_WESEN, world, state.packs, state.tick).flatMap((b) => kruemel(b, world, state, at));
}

/**
 * Die Töne der Wesen (`View2D.score`; Liste „Alle Töne in der Eisgrotte“ in docs/games/eisgrotte.md): nur als Antwort.
 * Der Krümel macht „flöck“: ein heller, kurzer Sinus von E6 abwärts, dann ein leiseres H5, zusammen unter 0,3 s. Ein
 * anderes Ereignis: undefined
 */
export const EISGROTTE_WESEN_TOENE: Readonly<Record<EisgrotteArt, readonly Scored[]>> = {
  kruemel: [
    [1318.51, 0.1, 'sine', 0.022, 0.8, 0],
    [987.77, 0.12, 'sine', 0.014, 0.94, 0.12],
  ],
};

export function eisgrotteWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in EISGROTTE_ARTEN)) return undefined;
  if (e.act === 'nah') return [];
  return [...EISGROTTE_WESEN_TOENE[e.who as EisgrotteArt]];
}
