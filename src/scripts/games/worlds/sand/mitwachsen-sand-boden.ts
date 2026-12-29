// Boden lebendiger in der Wüstenwelt (#336 R2, Rückmeldung vom 28.12.2026, Vorschlag A; Hub-Seite „Rückmeldung 28.12.“)
// – rein, ohne DOM und Three.js. Gut drei Viertel der Wüste waren gleicher, flacher Sand. Jetzt tragen Felder freien
// Sands im Grundriss eine von drei Arten Boden (`Cell.floor`, Lage in `SAND.boden`): Windrippeln in großen weichen Flecken
// (`ripple`), eine helle Tonpfanne mit Rissen wie Puzzleteile zwischen Oase und Dünenkamm (`clay`) und Kiesflecken am Fuß
// der Sandberge (`gravel`). Der Boden bleibt Sand im Block (Kachel, Höhe, begehbar, Fußspuren), nur flache Zeichen liegen
// obenauf, wie der Kamel-Huf auf dem Pfad: in 2D flache Quader (`floorBoxes`, Haken `View2D.floor`), in 3D Zeichen ohne
// Dicke (`bodenGround`, `Ground.marks`) knapp über dem Boden und unter den Fußspuren. Die Tonpfanne ist in 3D glatt
// (Kachel `fur` in ihrer Farbe), in 2D deckt ein flacher Quader in ihrer Farbe den Sand. Fest je Feld (aus der Lage in
// der Welt), still, keine Körper; der helle Pfad bleibt der hellste Boden. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Boden und Gruppen)

import { hash } from '../../../../lib/games/rng';
import { SAND, SAND_COLORS as C, type Spot } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';
import type { Ground } from '../../mitwachsen-view-3d';

/** Art des Bodens eines Felds (`Cell.floor`) */
export type Boden = NonNullable<Cell['floor']>;

/** Was der Grundriss über ein Feld weiß, um seinen Boden zu wählen */
type PlanLike = { u: number; v: number; kind: string; place?: string; keep?: true };

/** So weit (Schachbrett, Felder) bleibt der Boden um eine Buddelstelle Sand: Ihr weicher Sand bleibt für sich */
export const BUDDEL_FREE = 2;
/**
 * So weit (Felder) um das Zeltbett bleibt der Sand glatt: Dort ist die Bildrate in 3D am kleinsten (gemessen: Kies am
 * Fuß der Sandberge neben der Oase kostete am Bett gut 0,1 ms je Bild)
 */
export const BED_FREE = 16;
/** So stark franst der Rand eines Flecks Windrippeln aus (Anteil des Halbmessers) */
const FRAY = 0.35;

const noise01 = (n: number) => (n >>> 8) / 16777216;
/** Weiches Rauschen 0 … 1 über dem Grundriss (Wert je Gitterpunkt im Abstand `scale`, dazwischen glatt) */
export function softNoise(u: number, v: number, scale: number, salt: number): number {
  const [gu, gv] = [u / scale, v / scale];
  const [iu, iv] = [Math.floor(gu), Math.floor(gv)];
  const [fu, fv] = [gu - iu, gv - iv];
  const s = (t: number) => t * t * (3 - 2 * t);
  const at = (a: number, b: number) => noise01(hash(336, a, b, salt));
  const top = at(iu, iv) + (at(iu + 1, iv) - at(iu, iv)) * s(fu);
  const bottom = at(iu, iv + 1) + (at(iu + 1, iv + 1) - at(iu, iv + 1)) * s(fu);
  return top + (bottom - top) * s(fv);
}

const inEllipse = (at: Spot, rx: number, ry: number, u: number, v: number, grow = 0) =>
  ((u - at[0]) / rx) ** 2 + ((v - at[1]) / ry) ** 2 < 1 + grow;

/**
 * Boden eines Felds des Grundrisses [quer, nach Norden]: nur freier Sand (`floor`, nicht in einem Ort, nicht frei zu
 * halten, nicht nah an einer Buddelstelle); zuerst die Tonpfanne, dann Kies am Fuß der Sandberge (`rim`: Liegt das Nachbarfeld
 * auf dem Rand?), dann Windrippeln in ihren Flecken. Sonst undefined: Sand wie bisher
 */
export function bodenAt(c: PlanLike, rim: (u: number, v: number) => boolean): Boden | undefined {
  if (c.kind !== 'floor' || c.place || c.keep) return undefined;
  const { u, v } = c;
  if (SAND.buddel.some(([bu, bv]) => Math.max(Math.abs(u - bu), Math.abs(v - bv)) <= BUDDEL_FREE)) return undefined;
  if (Math.hypot(u - SAND.bed[0], v - SAND.bed[1]) < BED_FREE) return undefined;
  const { ton, kies, riffel } = SAND.boden;
  if (inEllipse(ton.at, ton.rx, ton.ry, u, v)) return 'clay';
  const foot = [-1, 0, 1].some((du) => [-1, 0, 1].some((dv) => (du || dv) && rim(u + du, v + dv)));
  if (foot && softNoise(u, v, kies.scale, 1) > kies.cut) return 'gravel';
  const fray = FRAY * (noise01(hash(336, u, v, 2)) - 0.5) * 2;
  if (riffel.some((p) => inEllipse(p.at, p.rx, p.ry, u, v, fray))) return 'ripple';
  return undefined;
}

/** Ein flaches Zeichen [quer, nach vorn, breit, tief] als Anteil eines Felds und seine Farbe */
export type Mark = readonly [number, number, number, number, string];

/** Lage der Kämme der Windrippeln im Feld (nach vorn) und wie viele Stücke je Kamm (die Welle folgt der Lage quer) */
export const RIPPLE = { rows: [0.28, 0.72], parts: 2, crest: 0.06, shade: 0.04, wave: 0.07 } as const;

/**
 * Windrippeln eines Felds (x, y) der Welt: zwei Kämme quer zum Wind (im Bild von links nach rechts), jeder in Stücken
 * leicht gewellt, mit schmalem Schatten dahinter; die Welle hängt an der Lage quer, so laufen die Kämme ohne Bruch ins
 * Nachbarfeld. 2D zeichnet den Kamm als flachen Quader, dessen Vorderseite der Schatten ist; 3D beide als Zeichen
 */
export function rippleMarks(x: number, y: number): { crest: Mark; shade: Mark }[] {
  const out: { crest: Mark; shade: Mark }[] = [];
  const w = 1 / RIPPLE.parts;
  for (const [r, row] of RIPPLE.rows.entries())
    for (let k = 0; k < RIPPLE.parts; k++) {
      const mid = x + (k + 0.5) * w;
      const dy = RIPPLE.wave * Math.sin(mid * 1.9 + y * 0.7 + r * 2.1);
      const at = row + dy;
      out.push({
        crest: [k * w, at, w, RIPPLE.crest, C.riffel[0]],
        shade: [k * w, at + RIPPLE.crest, w, RIPPLE.shade, C.riffel[1]],
      });
    }
  return out;
}

/**
 * Risse der Tonpfanne: Die Pfanne ist in unregelmäßige Schollen zerfallen wie Puzzleteile. Je `CRACK.cell` Felder liegt
 * die Mitte einer Scholle (versetzt, `hash`); ein Riss läuft, wo zwei Mitten gleich nah sind (Voronoi). Gerechnet in
 * `CRACK.steps` × `CRACK.steps` Stückchen je Feld, über die Felder hinweg durchgehend, sodass die Risse quer über die
 * Felder laufen und keine Kacheln zeigen; Stückchen einer Reihe werden zu einem Strich zusammengefasst
 */
export const CRACK = { cell: 1.7, steps: 10, width: 0.1 } as const;

/** Mitte der Scholle im Gitterfeld (i, j), in Feldern der Welt */
const scholle = (i: number, j: number): readonly [number, number] => {
  const n = hash(336, i, j, 6);
  return [(i + 0.15 + ((n >>> 4) % 70) / 100) * CRACK.cell, (j + 0.15 + ((n >>> 12) % 70) / 100) * CRACK.cell];
};

/** Liegt der Punkt (px, py) der Welt auf einem Riss (die zwei nächsten Mitten fast gleich weit)? */
export function onCrack(px: number, py: number): boolean {
  const [gi, gj] = [Math.floor(px / CRACK.cell), Math.floor(py / CRACK.cell)];
  let [d1, d2] = [Infinity, Infinity];
  for (let j = gj - 1; j <= gj + 1; j++)
    for (let i = gi - 1; i <= gi + 1; i++) {
      const [sx, sy] = scholle(i, j);
      const d = Math.hypot(px - sx, py - sy);
      if (d < d1) [d1, d2] = [d, d1];
      else if (d < d2) d2 = d;
    }
  return d2 - d1 < CRACK.width;
}

/** Risse der Tonpfanne auf dem Feld (x, y) der Welt: Striche je Reihe der Stückchen (`onCrack`) */
export function crackMarks(x: number, y: number): Mark[] {
  const out: Mark[] = [];
  const step = 1 / CRACK.steps;
  for (let r = 0; r < CRACK.steps; r++) {
    let from = -1;
    for (let k = 0; k <= CRACK.steps; k++) {
      const on = k < CRACK.steps && onCrack(x + (k + 0.5) * step, y + (r + 0.5) * step);
      if (on && from < 0) from = k;
      if (!on && from >= 0) {
        out.push([from * step, r * step, (k - from) * step, step, C.tonRiss]);
        from = -1;
      }
    }
  }
  return out;
}

/** Kiesel eines Felds (x, y) der Welt: vier bis sechs kleine Steine an festen Stellen, in drei Tönen */
export function pebbleMarks(x: number, y: number): Mark[] {
  const n = hash(336, x, y, 4);
  const count = 4 + (n % 3);
  return Array.from({ length: count }, (_, i): Mark => {
    const h = hash(336, x, y, 5 + i);
    const s = 0.08 + (h % 7) / 100;
    return [0.08 + ((h >>> 4) % 76) / 100, 0.08 + ((h >>> 12) % 76) / 100, s, s * 0.8, C.kies[(h >>> 20) % 3]!];
  });
}

/** Höhe der flachen Quader in 2D: Kamm der Rippel und Kiesel (ihre Vorderseite ist der Schatten), Fläche und Riss der Tonpfanne */
export const FLOOR_2D = { ripple: 0.02, gravel: 0.035, clay: 0.004, crack: 0.006 } as const;

const flat = (c: Cell, x: number, y: number, [mx, my, w, d, color]: Mark, h: number, side = color): Box => [
  x + mx,
  y + my,
  c.h,
  w,
  d,
  h,
  side,
  color,
];

/** Flache Zeichen eines Felds mit `Cell.floor` in 2D (Haken `View2D.floor`), sonst null */
export function floorBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  switch (c.floor) {
    case 'ripple':
      return rippleMarks(x, y).map(({ crest, shade }) => flat(c, x, y, crest, FLOOR_2D.ripple, shade[4]));
    case 'gravel':
      return pebbleMarks(x, y).map((m) => flat(c, x, y, m, FLOOR_2D.gravel, C.kies[1]));
    case 'clay':
      return [
        [x, y, c.h, 1, 1, FLOOR_2D.clay, C.tonpfanne[0], C.tonpfanne[1]],
        ...crackMarks(x, y).map((m) => flat(c, x, y, m, FLOOR_2D.crack)),
      ];
    default:
      return null;
  }
}

/** Boden eines Felds mit `Cell.floor` in 3D: Sand mit Zeichen obenauf, die Tonpfanne glatt in ihrer Farbe; sonst null */
export function bodenGround(c: Pick<Cell, 'floor'>, x: number, y: number): Ground | null {
  switch (c.floor) {
    case 'ripple':
      return {
        tiles: ['sand', 'sand', 'sand'],
        marks: rippleMarks(x, y).flatMap(({ crest, shade }) => [crest, shade]),
      };
    case 'gravel':
      return { tiles: ['sand', 'sand', 'sand'], marks: pebbleMarks(x, y) };
    case 'clay':
      return { tiles: ['fur', 'fur', 'sand'], top: C.tonpfanne[1], side: C.tonpfanne[0], marks: crackMarks(x, y) };
    default:
      return null;
  }
}
