// Aussehen des Riffs am Rand der Wasserwelt (#235 W2 „Riff als Rand“, Konzept „Der Rand“: „ein Riff aus hellen, runden
// Felsen mit Schaum am Fuß, im Norden als hohe Klippe“), gleich für 2D und 3D. Je Feld ein Fels aus Lagen, die nach
// oben schmaler werden (rund wie die Felsen der Skizze, ohne Schräge; Höhe `riffHeight`, mitwachsen-wasser-riff.ts): am
// Rand vier, je Feld etwas versetzt, oben die helle Kuppe; tief im Riff drei (die Kamera sieht dort nur die Oberseiten;
// weniger Flächen für 3D). Hell und
// warmgrau, je Feld abwechselnd zwei Töne. Den Kontrast 3 : 1 zum Boden, auf dem man steht (Sand, Gras, Weg), trägt der
// nasse, dunkle Fuß an jeder Seite zu einem solchen Feld und zum See (`riffNass`), darauf weiße Schaumflocken
// (`schaum`). Was vor einem Feld liegt, auf dem man steht (bis `WASSER.riff.front` Reihen in seiner Spalte nach Norden),
// ist über der untersten Lage Laub-artig durchscheinend (`see`): Steht die Figur hinter einem Felsen, scheint sie durch
// (2D `View2D.crowns`, 3D der Durchblick des Shaders), wie die Sandberge der Wüste. Die unterste Lage (bis `foot` hoch),
// der nasse Fuß und der Schaum bleiben fest, so bleibt die Linie des Riffs vorn geschlossen, in 3D wie in 2D (#235 W2
// Review: sonst las sich die Lücke unter der Figur wie ein Weg hinaus). Alles bleibt im eigenen Feld; nichts ist golden. Rein (ohne
// DOM und Three.js), Teil des Welt-Pakets der Wasserwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { Fine } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { WASSER, WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Cell } from '../../mitwachsen-cell';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import { frontOf, riffHeight, standsIn, type RiffWorld } from './mitwachsen-wasser-riff';

const STEIN: Fine = {};
/**
 * Die Lagen des Felsens: Gelände wie die Sandberge der Wüste (`plain`), ohne helle Oberkante (sonst zeichnete jede Lage
 * ein Gitter auf den runden Fels) und in 3D ohne echten Schattenwurf (Füllrate der Schattenkarte, gemessen im Plan)
 */
const FELS: Fine = { plain: true };
/** Vor der Figur durchscheinend (`see`): auch dort ohne Schattenwurf (Laub-artig gezeichnet, `noShadow`) */
const FELS_VORN: Fine = { plain: true, noShadow: true };
const STEIN_VORN: Fine = { noShadow: true };

/** Maße des Felsens je Feld (Anteile eines Felds und Blöcke) */
export const RIFF_MASS = {
  /** so weit tritt der Fels hinter seinen nassen Fuß zurück (an jeder offenen Seite) */
  inset: 0.05,
  /** der nasse Fuß: so tief ins Feld und so hoch */
  wet: 0.16,
  wetH: 0.26,
  /**
   * Lagen des Felsens von unten nach oben: so weit treten sie von der Kante zurück und welchen Anteil seiner Höhe sie
   * tragen; am Rand vier (rund wie ein Findling), tief im Riff drei (dort sieht die Kamera nur die Oberseiten)
   */
  edge: [
    [0, 0.46],
    [0.08, 0.24],
    [0.17, 0.18],
    [0.28, 0.12],
  ],
  deep: [
    [0, 0.6],
    [0.1, 0.25],
    [0.26, 0.15],
  ],
} as const;

/** Seiten eines Felds: Norden (y − 1), Osten, Süden, Westen */
const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

/**
 * Ist die Seite des Felsens bei (x, y) zum Nachbarn (x + dx, y + dy) offen: dort ein Feld der Wasserwelt, auf dem man
 * steht (`stand`), oder Wasser ihres Sees (`water`)? Zur Landschaft draußen hin ist nichts offen
 */
export function openSide(world: RiffWorld, x: number, y: number, dx: number, dy: number): 'stand' | 'water' | null {
  if (standsIn(world, x + dx, y + dy)) return 'stand';
  const n = world.cell(x + dx, y + dy);
  return n.ground === 'water' && world.realm(x + dx, y + dy) === 'wasser' ? 'water' : null;
}

/** Offene Seiten (Norden, Osten, Süden, Westen; `openSide`) */
export const openSides = (world: RiffWorld, x: number, y: number) =>
  SIDES.map(([dx, dy]) => openSide(world, x, y, dx, dy));

/**
 * Ein Streifen an der Seite `i` (`SIDES`) des Felds (x, y): `depth` tief ins Feld, von `from` bis `to` längs der Kante,
 * auf der Höhe `z`, `h` hoch
 */
function strip(x: number, y: number, i: number, depth: number, from: number, to: number, z: number, h: number) {
  const len = to - from;
  if (i === 0) return [x + from, y, z, len, depth, h] as const;
  if (i === 2) return [x + from, y + 1 - depth, z, len, depth, h] as const;
  if (i === 1) return [x + 1 - depth, y + from, z, depth, len, h] as const;
  return [x, y + from, z, depth, len, h] as const;
}

/**
 * Schaumflocken auf dem nassen Fuß an der Seite `i`: zwei bis drei kurze, weiße Flocken an der Kante, je Feld anders
 * lang, tief und hoch verteilt, auf jeder zweiten ein kleines Bläschen (Schaum, keine Linie)
 */
function foamBoxes(c: Cell, x: number, y: number, i: number, see: Box[8], stein: Fine): Box[] {
  const n = hash(235, x, y, 20 + i);
  const count = 2 + (n % 2);
  const out: Box[] = [];
  const z = c.h + RIFF_MASS.wetH;
  for (let k = 0; k < count; k++) {
    const m = hash(235, x, y, 30 + 4 * i + k);
    const len = 0.14 + (m % 5) * 0.04;
    const from = Math.min(1 - len - 0.03, 0.04 + k * (0.94 / count) + ((m >>> 3) % 4) * 0.03);
    const depth = 0.05 + ((m >>> 6) % 4) * 0.02;
    const h = 0.05 + ((m >>> 9) % 3) * 0.02;
    const [bx, by, bz, w, d, fh] = strip(x, y, i, depth, from, from + len, z, h);
    out.push([bx, by, bz, w, d, fh, C.schaum, C.schaum, see, stein]);
    if ((m >>> 12) % 2) {
      const at = from + len * (0.3 + ((m >>> 13) % 3) * 0.15);
      const [qx, qy, qz, qw, qd, qh] = strip(x, y, i, 0.05, at, at + 0.06, z + h, 0.05);
      out.push([qx, qy, qz, qw, qd, qh, C.schaum, C.schaum, see, stein]);
    }
  }
  return out;
}

/** Lagen eines Felsens: so weit tritt jede von der Kante zurück, welchen Anteil seiner Höhe trägt sie (`RIFF_MASS`) */
export type Tiers = readonly (readonly [step: number, share: number])[];

/**
 * Ein runder Fels aus Lagen im Feld (x, y) ab der Höhe `z` (Riff und Rutschfelsen der Muschelrutsche): je Lage die Höhe
 * `heights`, die unterste füllt das Feld bis auf `sock` (links, rechts, vorn, hinten), die oberen treten nach `tiers`
 * zurück und liegen je Feld etwas versetzt (höchstens 0,04, sie bleiben im Feld), die letzte ist die helle Kuppe; je
 * Feld abwechselnd zwei Töne. `see`: unterste und obere Lagen durchscheinend?
 */
export function rockTiers(
  x: number,
  y: number,
  z: number,
  tiers: Tiers,
  heights: readonly number[],
  sock: readonly [l: number, r: number, f: number, b: number],
  see: readonly [base: Box[8], upper: Box[8]],
  fels: Fine,
): Box[] {
  const n = hash(235, x, y, 1);
  const [side, top] = (x + y) % 2 ? C.riff : C.riffZwei;
  const [l, r, f, b] = sock;
  const ox = (((n >>> 3) % 3) - 1) * 0.04;
  const oy = (((n >>> 5) % 3) - 1) * 0.04;
  const out: Box[] = [];
  let at = z;
  tiers.forEach(([step], k) => {
    const h = heights[k] ?? 0;
    const last = k === tiers.length - 1;
    const [sc, tc] = last ? C.riffKuppe : [side, top];
    if (k === 0) out.push([x + l, y + b, at, 1 - l - r, 1 - b - f, h, sc, tc, see[0], fels]);
    else out.push([x + step + ox, y + step + oy, at, 1 - 2 * step, 1 - 2 * step, h, sc, tc, see[1], fels]);
    at += h;
  });
  return out;
}

/**
 * Quader eines Felsens des Riffs bei (x, y) mit den offenen Seiten `open` (`openSides`), ist er vor einem Feld, auf dem
 * man steht (`front`), sind die Lagen über der untersten durchscheinend (`see`; die unterste bis `foot`, der nasse Fuß
 * und der Schaum bleiben fest): ein Fels aus Lagen, die nach oben schmaler werden (am Rand vier,
 * tief im Riff drei; `RIFF_MASS`), die oberen je Feld etwas versetzt, oben die helle Kuppe; an jeder offenen Seite der
 * nasse Fuß mit Schaum. Alles im eigenen Feld
 */
export function riffBoxes(c: Cell, x: number, y: number, open: readonly ('stand' | 'water' | null)[], front: boolean) {
  const see: Box[8] = front ? 'see' : undefined;
  const [fels, stein] = front ? [FELS_VORN, STEIN_VORN] : [FELS, STEIN];
  const H = Math.max(riffHeight(c), 1);
  const { inset, wet, wetH } = RIFF_MASS;
  const edge = open.some(Boolean);
  const tiers = edge ? RIFF_MASS.edge : RIFF_MASS.deep;
  // der Sockel tritt an offenen Seiten hinter den nassen Fuß zurück, sonst füllt er das Feld (kein Spalt zum Nachbarn)
  const [l, r, f, b] = [open[3], open[1], open[2], open[0]].map((o) => (o ? inset : 0)) as [
    number,
    number,
    number,
    number,
  ];
  // vor der Figur bleibt die unterste Lage fest und höchstens `foot` hoch (so deckt sie die Figur nie): Die Linie des
  // Riffs bleibt geschlossen wie in 2D; was sie darüber tragen müsste, trägt die zweite Lage, die durchscheint
  const heights = tiers.map(([, share]) => H * share);
  const over = front ? Math.max(0, heights[0]! - WASSER.riff.foot) : 0; // jeder Fels hat mindestens drei Lagen
  heights[0] = heights[0]! - over;
  heights[1] = heights[1]! + over;
  const out = rockTiers(x, y, c.h, tiers, heights, [l, r, f, b], [undefined, see], fels);
  // an jeder offenen Seite der nasse, dunkle Fuß mit Schaum darauf
  open.forEach((o, i) => {
    if (!o) return;
    const [bx, by, bz, w, d, h] = strip(x, y, i, wet, 0, 1, c.h, wetH);
    out.push([bx, by, bz, w, d, h, C.riffNass[0], C.riffNass[1], undefined, stein]);
    out.push(...foamBoxes(c, x, y, i, undefined, stein));
  });
  return out;
}

/** Das Riff für die Ansichten (Haken `drawDeco`): fragt die Welt nach den offenen Seiten und ob es vor der Figur liegt */
export const riffDeco: DrawDeco = (world, c, x, y) =>
  c.deco === 'riff' ? riffBoxes(c, x, y, openSides(world, x, y), frontOf(world, x, y) !== undefined) : null;
