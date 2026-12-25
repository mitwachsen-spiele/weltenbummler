// Pyramidenplatte und Eingang der Pyramide im Bild (#217 Aufgabe 11c, Wunsch des Vaters vom 24.12.2026), gleich für 2D
// und 3D – rein, ohne DOM und Three.js. Ein prächtiger Eingang statt der schlichten Nische: eine breite Treppe aus drei
// flachen Stufen hinauf auf den Absatz, eine Vorhalle mit zwei Säulen (Bänder in tiefem Bernstein, Kapitelle im Stein
// der Säule) und einem Sturz, vorn daran die große geflügelte Sonnenscheibe in Bernstein und blasser Vanille, darauf
// Bastet; dahinter die Fassade mit Gesims und Bildstreifen aus eigenen, einfachen Hieroglyphen (Sonne, Auge, Wasser,
// Skarabäus, Katze und Tiere der Wüste); im Grund der Nische die hohe Tür mit goldenem Rahmen (Gold nur an der Tür), auf
// der die Sonne und der atmende Skarabäus bleiben (`doorBodies`). Links und rechts der Treppe Sekhmet und Mafdet auf
// ihren Sockeln (mitwachsen-sand-katzen-look.ts). Mitten auf dem Vorplatz die goldene Platte mit eingelegter Sonne.
// Gebaut einmal in den Maßen des Eingangs (mitwachsen-sand-eingang-rahmen.ts) und je Welt in Stücke je Reihe gelegt: 2D
// zeichnet sie mit der Pyramide als große Dinge je Reihe (`rowsOf` in mitwachsen-sand-pyramide-look.ts), 3D je Feld
// (`slabsOf`). Laub-Art (`see`, vor der Figur durchscheinend) nur, wo ein Teil in dieser Lage zwischen Kamera und Figur
// stehen kann (`seeing`): Der Durchblick kostet in 3D Füllrate. Die Front der Platte meldet das Paket der Drehung zur
// Torfront und der Postkarte (`sandFronts`, mitwachsen-front.ts). Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramidenplatte und Eingang)

import type { Fine } from '../../../../lib/games/front';
import { ACTION_GOLD, type Point } from '../../../../data/games/mitwachsen';
import { SAND, pyramidBlock } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import {
  EINGANG as E,
  EINGANG_COLORS as C,
  GLYPHS,
  PLATTE,
  STREIFEN,
  type Glyph,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-eingang';
import { PYRAMIDE, PYRAMIDE_COLORS } from '../../../../data/games/worlds/sand/mitwachsen-sand-pyramide';
import type { Front } from '../../mitwachsen-front';
import type { Box } from '../../mitwachsen-view';
import { standHeight, type World } from '../../mitwachsen-world';
import { boxOf, byRows, cellAt, frameOf, toMap, type Frame, type Local } from './mitwachsen-sand-eingang-rahmen';
import { STATUES } from './mitwachsen-sand-katzen-look';
import { roundQuads } from './mitwachsen-sand-rund';

const key = (x: number, y: number) => `${x},${y}`;
const STEIN: Fine = { noShadow: true };
const GLATT: Fine = { plain: true, noShadow: true };
const GLANZ: Fine = { halo: true, noShadow: true };

/** Höhe des Absatzes in der Nische: so hoch wie die oberste der drei Stufen */
export const LANDING = 3 * E.step;
/** Reihe der Karte (nach Norden) der Felder der Tür: Von dort zählt `f` des Eingangs */
const DOOR_ROW = pyramidBlock().y0 + SAND.door.depth;
/** `f` der vorderen Kante einer Reihe `v` des Grundrisses */
const fOf = (v: number) => v - DOOR_ROW;
/** Oberkante der Stufe, in der die Tür sitzt */
const DOOR_STEP = (Math.floor(SAND.door.depth / PYRAMIDE.wide) + 1) * PYRAMIDE.tall;

/* ---------- Treppe, Absatz, Platte ---------- */

/** Die drei Stufen und der Absatz in der Nische (je mit hellerer Kante vorn) */
function stairs(): Local[] {
  const { x0, x1, y0, y1 } = SAND.entrance.stairs;
  const out: Local[] = [];
  for (let v = y0; v <= y1; v++) {
    const k = v - y0 + 1;
    const f = fOf(v);
    out.push([x0, f, 0, x1 + 1 - x0, 1, k * E.step, C.stair[0], C.stair[1], STEIN]);
    out.push([x0, f, k * E.step, x1 + 1 - x0, 0.12, 0.012, C.nose, C.nose, GLATT]);
  }
  const { x0: n0, x1: n1, depth } = SAND.door;
  out.push([n0, -depth, 0, n1 + 1 - n0, depth, LANDING, C.stair[0], C.stair[1], STEIN]);
  out.push([n0, -depth, LANDING, n1 + 1 - n0, 0.12, 0.012, C.nose, C.nose, GLATT]);
  return out;
}

/** Die goldene Platte mitten auf dem Vorplatz (zwei Felder breit, oval), eingelegt eine Sonne in Bernstein */
function plate(): Local[] {
  const { x0, x1, v } = SAND.entrance.plate;
  const [f, w] = [fOf(v), x1 + 1 - x0];
  const t = PLATTE.thick;
  const [rim, gold] = C.plate;
  const sun: Local[] = [
    [-0.15, f + 0.35, t + 0.012, 0.3, 0.3, 0.008, C.inlay, C.inlay, GLATT],
    ...[
      [-0.03, f + 0.18, 0.06, 0.12],
      [-0.03, f + 0.7, 0.06, 0.12],
      [-0.33, f + 0.47, 0.13, 0.06],
      [0.2, f + 0.47, 0.13, 0.06],
    ].map(([r, ff, ww, dd]): Local => [r!, ff!, t + 0.012, ww!, dd!, 0.008, C.inlay, C.inlay, GLATT]),
  ];
  return [
    [x0 + 0.05, f + 0.1, 0, w - 0.1, 0.8, t, rim, rim, STEIN],
    [x0 + 0.15, f + 0.03, 0, w - 0.3, 0.94, t, rim, rim, STEIN],
    [
      x0 + PLATTE.rim + 0.05,
      f + PLATTE.rim + 0.03,
      t,
      w - 2 * PLATTE.rim - 0.1,
      0.94 - 2 * PLATTE.rim,
      0.012,
      gold,
      gold,
      GLANZ,
    ],
    ...sun,
  ];
}

/* ---------- Vorhalle, Fassade, Tür ---------- */

/** Absatz vor der Fassade (Höhe der Treppe) links und rechts der Nische, ohne die Felder unter den Sockeln */
function terrace(): Local[] {
  const { half } = E.facade;
  const s0 = E.socle.at - E.socle.half;
  const s1 = E.socle.at + E.socle.half;
  const parts: [number, number][] = [
    [-half, -s1],
    [-s0, -1],
    [1, s0],
    [s1, half],
  ];
  return parts.map(([a, b]): Local => [a, -2, 0, b - a, 1, LANDING, C.stair[0], C.stair[1], STEIN, 'see']);
}

/** Fassade: zu jeder Seite der Nische bis `half`, über der Nische ab dem Sturz, oben das Gesims */
function facade(): Local[] {
  const { half, tall, cornice, lip } = E.facade;
  const [s, t] = C.facade;
  return [
    [-half, -1, 0, half - 1, 1, tall, s, t, GLATT, 'see'],
    [1, -1, 0, half - 1, 1, tall, s, t, GLATT, 'see'],
    [-1, -1, E.lintel.z, 2, 1, tall - E.lintel.z, s, t, GLATT, 'see'],
    [-half - lip, -1 - lip, tall, 2 * (half + lip), 1 + 2 * lip, cornice, C.cornice[0], C.cornice[1], STEIN, 'see'],
  ];
}

/** Eine Säule auf dem Absatz: Fuß, Schaft aus zwei gekreuzten Quadern (fast rund), Bänder in Bernstein, Kapitell */
function column(c: number): Local[] {
  const fc = -1.5;
  const [s, t] = C.column;
  const z0 = LANDING + 0.1;
  const top = E.lintel.z - E.column.capital;
  const cross = (w: number, d: number, z: number, h: number, a: string, b: string, fine = STEIN): Local[] => [
    [c - w / 2, fc - d / 2, z, w, d, h, a, b, fine, 'see'],
    [c - d / 2, fc - w / 2, z, d, w, h, a, b, fine, 'see'],
  ];
  const square = (w: number, z: number, h: number, a: string, b: string): Local => [
    c - w / 2,
    fc - w / 2,
    z,
    w,
    w,
    h,
    a,
    b,
    STEIN,
    'see',
  ];
  // wenige Quader (Bildrate in 3D): Fuß, Schaft über Kreuz, zwei Bänder und das Kapitell je als ein Quader
  return [
    square(0.76, LANDING, 0.1, C.cornice[0], C.cornice[1]),
    ...cross(0.6, 0.44, z0, top - z0, s, t),
    ...[0.2, 0.8].map((k) => square(0.56, z0 + (top - z0) * k - 0.03, 0.07, C.ring, C.ring)),
    square(0.6, top, 0.14, C.capital[0], C.capital[1]),
    square(0.78, top + 0.14, E.column.capital - 0.14, C.capital[0], C.capital[1]),
  ];
}

/**
 * Eine runde Scheibe senkrecht vorn am Sturz (in r und z, Mitte `zc`, Halbmesser `r`, Vorderseite bei `fd`): `n` Quader
 * über Kreuz (`roundQuads`; fünf: der Umriss ist rund, drei: ein Zwölfeck für Kleines)
 */
function disc(rc: number, zc: number, r: number, fd: number, d: number, color: string, fine: Fine, n = 5): Local[] {
  return roundQuads(r, n).map(([a, b]): Local => [rc - a, fd, zc - b, 2 * a, d, 2 * b, color, color, fine, 'see']);
}

/**
 * Die geflügelte Sonnenscheibe (#217 Aufgabe 11d: vorher las man ein goldenes Viereck mit Streifen, dann einen Zaun;
 * Wunsch des Vaters vom 24.12.2026 „Sonnenscheibe nachziehen“: die Flügel kaum zu sehen): eine runde Scheibe in
 * Bernstein in einem dunkleren Ring, oben links ein heller Glanz; zu jeder Seite ein langer, breiter Flügel quer über
 * den Sturz, der kurz vor dessen Ende aufhört (`wing`), so rahmt der dunkle Fries seinen Umriss. Jede Feder ist eine
 * Spalte aus drei Reihen ohne Fuge: oben die Deckfedern in blasser Creme, darunter eine Reihe in Vanille, darunter
 * die langen Schwungfedern in hellem Bernstein mit schmalen Fugen. Alle drei sind deutlich heller als der
 * Fries dahinter. Nach außen steigt jede Spalte eine Stufe höher (zur Spitze immer steiler), die Reihen werden
 * schmaler und die Schwungfedern kürzer: Der Flügel schwingt nach oben aus und läuft spitz aus. Kein Gold
 */
function wingedSun(zc: number, fd: number): Local[] {
  const { r, wing, feathers } = E.sun;
  const out: Local[] = [
    ...disc(0, zc, r + 0.04, fd - 0.04, 0.09, C.sunRim, STEIN),
    ...disc(0, zc, r, fd - 0.07, 0.03, C.sun[0], STEIN),
    ...disc(-r * 0.3, zc + r * 0.3, r * 0.28, fd - 0.078, 0.008, C.sunGlint, GLATT, 3),
  ];
  const [cover, primary, vanilla] = C.wing;
  const top = zc + 0.17;
  const span = wing - r + 0.02;
  const step = span / feathers;
  for (const side of [-1, 1]) {
    const at = (a: number, w: number) => (side < 0 ? -a - w : a);
    for (let j = 0; j < feathers; j++) {
      const k = j / (feathers - 1); // 0 an der Scheibe … 1 an der Spitze
      const a = r - 0.02 + j * step;
      const up = top + 0.028 * j + 0.03 * k * k; // jede Feder eine Stufe höher, zur Spitze steiler
      const band = 0.16 * (1 - 0.35 * k); // Deckfedern
      const mid = 0.14 * (1 - 0.35 * k); // die Reihe darunter
      const tall = 0.34 * (1 - 0.55 * k); // Schwungfedern
      out.push([at(a, step), fd - 0.03, up - band, step, 0.07, band, cover, cover, STEIN, 'see']);
      out.push([at(a, step), fd - 0.02, up - band - mid, step, 0.06, mid, vanilla, vanilla, STEIN, 'see']);
      const w = step - 0.035;
      out.push([at(a + 0.0175, w), fd - 0.01, up - band - mid - tall, w, 0.05, tall, primary, primary, STEIN, 'see']);
    }
  }
  return out;
}

/** Sturz über den Säulen samt Gesims; vorn daran die geflügelte Sonnenscheibe */
function lintel(): Local[] {
  const { half, z, tall, cornice } = E.lintel;
  const f0 = -1.95;
  // die Seiten des Sturzes im dunkleren Ton: Vor ihm leuchten Scheibe und Flügel (ohne eigene Lage dahinter, Füllrate)
  const out: Local[] = [
    [-half, f0, z, 2 * half, -1 - f0, tall, C.frieze, C.facade[1], GLATT, 'see'],
    [
      -half - 0.1,
      f0 - 0.08,
      z + tall,
      2 * half + 0.2,
      -1 - f0 + 0.08,
      cornice,
      C.cornice[0],
      C.cornice[1],
      STEIN,
      'see',
    ],
  ];
  out.push(...wingedSun(z + tall / 2, f0 - 0.05));
  return out;
}

/** Die Tür im Grund der Nische: Steinflügel aus zwei Hälften über dem Absatz, goldener Rahmen, Stein darüber */
function door(): Local[] {
  const { tall, gold, side } = E.door;
  const [s, t] = PYRAMIDE_COLORS.steps[1];
  const gd = '#d9a93a';
  const half = 1 - side;
  return [
    [-1, 0.16, 0, 2, 0.84, DOOR_STEP, s, t, GLATT, 'see'],
    [-1, 0, 0, 2, 0.16, LANDING, s, t, GLATT, 'see'],
    [-1, 0, LANDING, side, 0.16, tall + gold, gd, ACTION_GOLD, GLANZ, 'see'],
    [half, 0, LANDING, side, 0.16, tall + gold, gd, ACTION_GOLD, GLANZ, 'see'],
    [-half, 0, LANDING + tall, 2 * half, 0.16, gold, gd, ACTION_GOLD, GLANZ, 'see'],
    [-half, 0.02, LANDING, half - 0.015, 0.14, tall, C.leaf[0], C.leaf[1], STEIN, 'see'],
    [0.015, 0.02, LANDING, half - 0.015, 0.14, tall, C.leaf[0], C.leaf[1], STEIN, 'see'],
    [-1, 0, LANDING + tall + gold, 2, 0.16, DOOR_STEP - LANDING - tall - gold, s, t, GLATT, 'see'],
  ];
}

/* ---------- Bildstreifen ---------- */

/**
 * Ein Zeichen (5 × 5 Steinchen) mit linker unterer Ecke bei (r, z), vorn an der Fassade: gleiche Läufe in Zeilen
 * untereinander zu einem Rechteck zusammengefasst (weniger Quader, Bildrate in 3D)
 */
function glyph(g: Glyph, r: number, z: number): Local[] {
  const px = E.bands.px;
  const rows = GLYPHS[g];
  const runs: { j: number; n: number; ch: string; i: number; tall: number }[] = [];
  rows.forEach((row, i) => {
    for (let j = 0; j < row.length;) {
      const ch = row[j]!;
      let n = 1;
      while (row[j + n] === ch) n++;
      const above = runs.find((q) => q.j === j && q.n === n && q.ch === ch && q.i + q.tall === i);
      if (ch !== '.' && above) above.tall++;
      else if (ch !== '.') runs.push({ j, n, ch, i, tall: 1 });
      j += n;
    }
  });
  return runs.map(({ j, n, ch, i, tall }): Local => {
    const color = C.ink[ch as keyof typeof C.ink];
    return [
      r + j * px,
      -1.045,
      z + (rows.length - i - tall) * px,
      n * px,
      0.015,
      tall * px,
      color,
      color,
      GLATT,
      'see',
    ];
  });
}

/** Ein Streifen mit Grund und dunklem Rand von `r0` bis `r1`, `z0` bis `z1`, darin die Zeichen gleichmäßig verteilt */
function band(r0: number, r1: number, z0: number, z1: number, signs: readonly Glyph[], upright: boolean): Local[] {
  const px = E.bands.px;
  const g = 5 * px;
  const out: Local[] = [
    [r0, -1.03, z0, r1 - r0, 0.03, z1 - z0, C.band[0], C.band[1], GLATT, 'see'],
    [r0 - 0.03, -1.035, z0, 0.03, 0.035, z1 - z0, C.ink.d, C.ink.d, GLATT, 'see'],
    [r1, -1.035, z0, 0.03, 0.035, z1 - z0, C.ink.d, C.ink.d, GLATT, 'see'],
  ];
  const n = signs.length;
  if (upright) {
    const gap = (z1 - z0 - n * g) / (n + 1);
    signs.forEach((s, i) => out.push(...glyph(s, (r0 + r1 - g) / 2, z1 - (i + 1) * (gap + g))));
  } else {
    const gap = (r1 - r0 - n * g) / (n + 1);
    signs.forEach((s, i) => out.push(...glyph(s, r0 + gap + i * (gap + g), (z0 + z1 - g) / 2)));
  }
  return out;
}

/** Die Bildstreifen: außen senkrecht links und rechts, darüber die Friese über den Statuen (von innen nach außen) */
function bands(): Local[] {
  const { outer, wide, z0, z1, frieze } = E.bands;
  const s1 = E.socle.at + E.socle.half + 0.03;
  const s0 = E.socle.at - E.socle.half + 0.13;
  return [
    ...band(-outer - wide / 2, -outer + wide / 2, z0, z1, STREIFEN.left, true),
    ...band(outer - wide / 2, outer + wide / 2, z0, z1, STREIFEN.right, true),
    ...band(-s1 + 0.4, -s0, frieze[0], frieze[1], [...STREIFEN.friezeLeft].reverse(), false),
    ...band(s0, s1 - 0.4, frieze[0], frieze[1], STREIFEN.friezeRight, false),
  ];
}

/** Der ganze Eingang in seinen eigenen Maßen (fest; die Köpfe der Katzen und die Sonne auf der Tür kommen als Körper) */
export const ENTRANCE: readonly Local[] = [
  ...stairs(),
  ...terrace(),
  ...facade(),
  ...column(-E.column.at),
  ...column(E.column.at),
  ...lintel(),
  ...door(),
  ...bands(),
  ...plate(),
  ...STATUES,
];

/* ---------- je Welt ---------- */

/**
 * Der Eingang in dieser Welt: seine Quader in Feldern der Karte (`boxes`, 3D, je Feld ihrer Mitte in `cells`: so wenige
 * wie möglich, Bildrate), dieselben in Stücken je Reihe (`pieces`, 2D je Reihe in `rows`), die Felder der Pyramide,
 * deren Säule der Eingang ersetzt (`replaced`: Vorhalle, Fassade, Tür), und die Felder der Platte (`plate`)
 */
export type Entrance = {
  boxes: readonly Box[];
  pieces: readonly Box[];
  cells: ReadonlyMap<string, readonly Box[]>;
  rows: ReadonlyMap<number, readonly Box[]>;
  replaced: ReadonlySet<string>;
  plate: ReadonlySet<string>;
  frame: Frame;
};

const entrances = new WeakMap<World, Entrance | null>();
/** Der Eingang dieser Welt (je Welt einmal), null ohne Pyramide */
export function entranceOf(world: World): Entrance | null {
  const known = entrances.get(world);
  if (known !== undefined) return known;
  const fr = frameOf(world);
  const out = fr ? lay(fr, (x, y) => standHeight(world, [], x, y) !== null) : null;
  entrances.set(world, out);
  return out;
}

/** So weit um den Vorplatz sucht `walkNear` begehbare Felder (Felder); der Eingang reicht neun Reihen vor die Tür */
const SEE_AROUND = 12;

/** Begehbare Felder um den Eingang (die Figur kann dort stehen) */
export function walkNear(fr: Frame, walk: (x: number, y: number) => boolean): Point[] {
  const [cx, cy] = toMap(fr, 0, -4);
  const out: Point[] = [];
  for (let y = Math.floor(cy) - SEE_AROUND; y <= cy + SEE_AROUND; y++)
    for (let x = Math.floor(cx) - SEE_AROUND; x <= cx + SEE_AROUND; x++) if (walk(x, y)) out.push([x, y]);
  return out;
}

/**
 * Kann der Quader `b` (Felder der Karte) zwischen der Kamera und der Figur auf einem der begehbaren Felder `cells`
 * stehen? Nur dann braucht er den Durchblick (`see`); der kostet in 3D Füllrate (der Shader verwirft Bildpunkte,
 * Verdecktes fällt nicht früh weg). Die Kamera steht südlich der Figur (2D immer, 3D ohne Drehung), auf der Platte
 * gedreht vor dem Eingang und dazwischen, während sie dreht. Geprüft wird je Feld und Richtung der Strahl auf dem Boden
 * von der Figur (mit ihrer halben Breite) zur Kamera; flache Teile bis zum Absatz verdecken höchstens die Sohlen
 */
export function seeing(fr: Frame, b: Box, cells: readonly Point[]): boolean {
  const [x0, y0, z, w, d, h] = b;
  if (z + h <= fr.h + LANDING + 0.02) return false;
  const front: Point = [-fr.F[0], -fr.F[1]];
  const mid = [front[0], front[1] + 1] as const;
  const n = Math.hypot(...mid);
  const dirs = [[0, 1] as const, front, ...(n > 0.5 ? [[mid[0] / n, mid[1] / n] as const] : [])];
  const m = 0.3;
  return cells.some(([x, y]) =>
    dirs.some(([dx, dy]) => hits(x + 0.5, y + 0.5, dx, dy, x0 - m, y0 - m, x0 + w + m, y0 + d + m)),
  );
}

/** Trifft der Strahl ab (px, py) in Richtung (dx, dy) das Rechteck [ax, bx] × [ay, by]? (Platten-Test) */
function hits(px: number, py: number, dx: number, dy: number, ax: number, ay: number, bx: number, by: number) {
  let t0 = 0;
  let t1 = Infinity;
  for (const [p, dd, lo, hi] of [
    [px, dx, ax, bx],
    [py, dy, ay, by],
  ] as const) {
    if (Math.abs(dd) < 1e-9) {
      if (p < lo || p > hi) return false;
      continue;
    }
    const [a, c] = [(lo - p) / dd, (hi - p) / dd];
    t0 = Math.max(t0, Math.min(a, c));
    t1 = Math.min(t1, Math.max(a, c));
  }
  return t0 <= t1;
}

/**
 * Den Eingang in die Karte legen; mit den begehbaren Feldern der Welt (`walk`) behält nur, was zwischen Kamera und
 * Figur stehen kann, den Durchblick (`seeing`); ohne (die Postkarte, ohne Figur) keiner
 */
export function lay(fr: Frame, walk?: (x: number, y: number) => boolean): Entrance {
  const near = walk ? walkNear(fr, walk) : [];
  const boxes = ENTRANCE.map((q) => boxOf(fr, q)).map((b): Box => {
    if (b[8] !== 'see' || seeing(fr, b, near)) return b;
    const [x, y, z, w, d, h, side, top, , fine] = b;
    return [x, y, z, w, d, h, side, top, undefined, fine];
  });
  const pieces = boxes.flatMap(byRows);
  const cells = new Map<string, Box[]>();
  const rows = new Map<number, Box[]>();
  for (const b of boxes) {
    const k = key(Math.floor(b[0] + b[3] / 2), Math.floor(b[1] + b[4] / 2));
    cells.set(k, [...(cells.get(k) ?? []), b]);
  }
  for (const b of pieces) {
    const row = Math.floor(b[1] + 1e-6);
    rows.set(row, [...(rows.get(row) ?? []), b]);
  }
  const replaced = new Set<string>();
  const { half } = E.facade;
  for (let i = -half; i < half; i++)
    for (const f of [-1.5, -0.5]) if (i < -1 || i > 0) replaced.add(key(...cellAt(fr, i + 0.5, f)));
  // die Nische selbst ist keine Pyramide (die beiden Felder davor liegen frei), die Tür dahinter ersetzt der Eingang
  for (const i of [-1, 0]) replaced.add(key(...cellAt(fr, i + 0.5, 0.5)));
  const { x0, x1, v } = SAND.entrance.plate;
  const plate = new Set<string>();
  for (let u = x0; u <= x1; u++) plate.add(key(...cellAt(fr, u + 0.5, fOf(v) + 0.5)));
  return { boxes, pieces, cells, rows, replaced, plate, frame: fr };
}

/** Die Front der Pyramidenplatte für die Drehung zur Torfront und die Postkarte (mitwachsen-front.ts) */
export const PYRAMID_FRONT = 'sand:pyramide';
/**
 * Am Ziel der Drehung rückt der Blick weiter zur Tür und höher und neigt sich flacher als an den Toren: Der Eingang ist
 * höher (Bastet bis etwa 5,6 Blöcke) und die Platte steht weiter von der Tür weg (Figur im unteren Drittel, gemessen in
 * mitwachsen-sand-eingang.test.ts)
 */
export const PYRAMID_REACH = { shift: 3.2, lookY: 3.0, tilt: 40, dist: 20.5 } as const;
/** Kamera der Postkarte in 3D: weiter weg und höher als vor einem Tor, sie schaut auf die Mitte des Eingangs */
export const PYRAMID_CARD = { dist: 19, eye: 7.5, look: 3.2 } as const;

const fronts = new WeakMap<World, readonly Front[]>();
/** Blickplatten der Wüste (`View2D.fronts`): die goldene Pyramidenplatte, ohne Pyramide keine */
export function sandFronts(world: World): readonly Front[] {
  let out = fronts.get(world);
  if (out) return out;
  const e = entranceOf(world);
  out = [];
  if (e) {
    const fr = e.frame;
    const mid: Point = cellAt(fr, -0.5, 0.5);
    const plate = [...e.plate].map((k) => k.split(',').map(Number) as unknown as Point);
    out = [{ id: PYRAMID_FRONT, mid, at: toMap(fr, 0, 0), out: fr.F, plate, reach: PYRAMID_REACH, card: PYRAMID_CARD }];
  }
  fronts.set(world, out);
  return out;
}

/** Quader des Eingangs auf dem Feld (x, y) für 3D (je Feld ihrer Mitte), sonst keine */
export const entranceBoxes3d = (world: World, x: number, y: number): readonly Box[] =>
  entranceOf(world)?.cells.get(key(x, y)) ?? [];
