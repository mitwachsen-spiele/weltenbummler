// Hang der Sandberge am Rand der Wüstenwelt (#217 Aufgabe 2b), gleich für 2D und 3D: die Höhe des Hangs an jedem Punkt
// eines Rasters von halben Feldern (`duneSurface`), das Mittel der Sandberge ringsum, nie unter der Regel am Rand
// (`needOf`); am Fuß zur Kamera läuft er wie eine Düne bis auf den begehbaren Sand aus (zweite Nachbesserung „Sockel
// abschwächen“, vom Vater am 22.12.2026 beauftragt: „schwäche die sockel“; nach dem Review über mehrere Felder und an
// den Ecken auch zur Seite). Die Quader, Farben und Fahnen baut mitwachsen-sand-berg-look.ts. Rein (ohne DOM und
// Three.js), Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Aufgabe 2b)

import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { RegionId } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import { bergHeight, isBerg, needAt, standOn } from './mitwachsen-sand-berg';

export const key = (x: number, y: number) => `${x},${y}`;

/** Was die Sandberge von der Welt brauchen: ihre Felder und die Welt, zu der ein Feld gehört */
export type BergWorld = { cell(x: number, y: number): Cell; realm(x: number, y: number): RegionId };

/** Oberkante eines Sandbergs (Boden plus Höhe; ohne Höhe wie die innerste Reihe), sonst undefined */
export function topOf(c: Cell): number | undefined {
  return isBerg(c) ? c.h + (bergHeight(c) || SAND.berg.foot) : undefined;
}

/** So hoch muss der Sandberg bei (x, y) mindestens sein (`needAt`, nur nach Feldern der Wüste) */
export const needOf = (world: BergWorld, c: Cell, x: number, y: number) =>
  needAt(c, x, y, (px, py) => (world.realm(px, py) === 'sand' ? world.cell(px, py) : undefined));

/**
 * Maße des Hangs: so tief liegt die Säule unter dem tiefsten Punkt des Hangs (die Viertel reichen mit ihren Seiten bis
 * auf sie, nichts flimmert); so viel steigt der Hang am Fuß je halbes Feld mindestens (Blöcke; `vertexAt`, eine flache
 * Düne statt einer steilen Wand: steil läge der Fuß in 3D im Schatten und läse sich wieder als Sockel), so viele halbe
 * Felder vom Fuß hat er spätestens seine volle Höhe (bei hohen Bergen steigt er dann steiler), so weit (halbe Felder)
 * läuft er an der Ecke neben einem Fuß zur Kamera mit aus (`groundOf`); so breit ist der Saum am Fuß (eine dünne
 * dunkle Linie, wo der Hang auf den Boden trifft) und die Kammlinie (Felder), so hoch liegt der Saum über dem Hang und so dick ist er; die Kammlinie liegt flach
 * auf dem Hang (`crestLift` über ihm, `crestThin` dick); ab welcher Höhe über dem Boden und welchem Abfall zu den Seiten
 * ein Kamm eine Kammlinie trägt
 */
export const HANG_MASS = {
  sink: 0.05,
  toeRise: 0.5,
  toeReach: 10,
  corner: 4,
  lip: 0.08,
  ridge: 0.1,
  lift: 0.05,
  thin: 0.04,
  crestLift: 0.01,
  crestThin: 0.025,
  ridgeFrom: 2.5,
  ridgeDrop: 0.2,
} as const;

/** Steht man auf dem Feld (x, y) neben dem Wall: in der Wüste oder auf einem Weg (die Sandspur liegt in der Lichtung)? */
export const walkable = (world: BergWorld, x: number, y: number) => {
  const n = world.cell(x, y);
  return standOn(n) && (world.realm(x, y) === 'sand' || n.ground === 'path');
};

const vertexCache = new WeakMap<BergWorld, Map<string, number>>();

/**
 * Felder, die der Punkt (X / 2, Y / 2) berührt (halbe Felder: die Mitte eines Felds, eine Kante, eine Ecke); auch für
 * die weichen Dünen im Inneren (mitwachsen-sand-duene.ts)
 */
export const touching = (X: number, Y: number) => {
  const xs = X % 2 ? [(X - 1) / 2] : [X / 2 - 1, X / 2];
  const ys = Y % 2 ? [(Y - 1) / 2] : [Y / 2 - 1, Y / 2];
  return ys.flatMap((fy) => xs.map((fx) => [fx, fy] as const));
};

/**
 * Boden des tiefsten Felds, auf dem man steht, das der Punkt (X / 2, Y / 2) berührt, direkt vor (südlich) einem
 * Sandberg der Wüste, den er auch berührt (das tiefste: an einer Stufe im Sand liegt der Hang unter dem höheren Boden,
 * statt dort eine Seite zu zeigen); sonst −∞. Dort zeigt der Fuß zur Kamera (in der Wüste immer aus Süden), dort
 * las sich die zwei Blöcke hohe Kante als Sockel: Der Hang läuft bis auf diesen Boden aus. Ein Fuß nach Osten allein
 * läge als Schräge im Schatten der Sonne von links und wäre ein großes dunkles Feld; nur an der Ecke neben einem Fuß zur
 * Kamera läuft er mit aus (`groundOf`)
 */
export function frontGround(world: BergWorld, X: number, Y: number): number {
  const fields = touching(X, Y);
  const bergs = fields.filter(([fx, fy]) => isBerg(world.cell(fx, fy)) && world.realm(fx, fy) === 'sand');
  let ground = Infinity;
  for (const [fx, fy] of fields)
    if (
      walkable(world, fx, fy) &&
      bergs.some(([bx, by]) => bx === fx && fy === by + 1) &&
      !bergs.some(([bx, by]) => fx === bx + 1 && fy === by)
    )
      ground = Math.min(ground, world.cell(fx, fy).h);
  return ground === Infinity ? -Infinity : ground;
}

/** Boden des tiefsten Felds, auf dem man steht, das der Punkt (X / 2, Y / 2) berührt; sonst −∞ */
function besideGround(world: BergWorld, X: number, Y: number): number {
  let ground = Infinity;
  for (const [fx, fy] of touching(X, Y)) if (walkable(world, fx, fy)) ground = Math.min(ground, world.cell(fx, fy).h);
  return ground === Infinity ? -Infinity : ground;
}

/** Liegt höchstens `HANG_MASS.corner` halbe Felder um (X / 2, Y / 2) ein Punkt vor einem Fuß zur Kamera (`frontGround`)? */
function frontNear(world: BergWorld, X: number, Y: number): boolean {
  const r = HANG_MASS.corner;
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) if (frontGround(world, X + dx, Y + dy) > -Infinity) return true;
  return false;
}

const groundCache = new WeakMap<BergWorld, Map<string, number>>();

/**
 * Boden, auf dem der Hang am Punkt (X / 2, Y / 2) aufliegt, sonst −∞: vor einem Sandberg zur Kamera (`frontGround`) und
 * an der Ecke daneben (der Punkt berührt ein Feld, auf dem man steht, höchstens `HANG_MASS.corner` halbe Felder von
 * einem Fuß zur Kamera): Wo der Wall vor- oder zurückspringt, läuft der Hang dort schräg mit aus, statt eine dunkle Seite
 * neben dem ausgelaufenen Fuß stehen zu lassen. Je Welt einmal gerechnet
 */
export function groundOf(world: BergWorld, X: number, Y: number): number {
  let byPoint = groundCache.get(world);
  if (!byPoint) groundCache.set(world, (byPoint = new Map<string, number>()));
  const k = key(X, Y);
  let got = byPoint.get(k);
  if (got !== undefined) return got;
  got = frontGround(world, X, Y);
  if (got === -Infinity) {
    const beside = besideGround(world, X, Y);
    if (beside > -Infinity && frontNear(world, X, Y)) got = beside;
  }
  byPoint.set(k, got);
  return got;
}

/**
 * Höhe des Hangs am Punkt (X / 2, Y / 2) (halbe Felder), ohne den Fuß: Mittel der Oberkanten der Sandberge, die ihn
 * berühren (die Mitte eines Felds nur das Feld, eine Kante die zwei Felder an ihr, eine Ecke die vier), nie unter der
 * Regel am Rand eines von ihnen (`needOf`); undefined, wo ihn kein Sandberg berührt
 */
function rawAt(world: BergWorld, X: number, Y: number): number | undefined {
  let [sum, n, floor] = [0, 0, -Infinity];
  for (const [fx, fy] of touching(X, Y)) {
    const c = world.cell(fx, fy);
    const top = topOf(c);
    if (top === undefined || world.realm(fx, fy) !== 'sand') continue;
    sum += top;
    n++;
    floor = Math.max(floor, c.h + needOf(world, c, fx, fy));
  }
  return n ? Math.max(sum / n, floor) : undefined;
}

const rowCache = new WeakMap<BergWorld, Map<string, boolean>>();
const nearCache = new WeakMap<BergWorld, Map<string, boolean>>();

/** Liegt in der Reihe y höchstens `dx` Felder von x ein Feld, auf dem man steht? Je Welt einmal gerechnet */
function rowWalk(world: BergWorld, x: number, y: number, dx: number): boolean {
  let byRow = rowCache.get(world);
  if (!byRow) rowCache.set(world, (byRow = new Map<string, boolean>()));
  const k = key(x, y);
  let got = byRow.get(k);
  if (got === undefined) {
    got = false;
    for (let i = -dx; i <= dx && !got; i++) got = walkable(world, x + i, y);
    byRow.set(k, got);
  }
  return got;
}

/**
 * Kann der Fuß den Hang des Felds (x, y) erreichen: liegt nah genug (`toeReach` und `corner`, quer doppelt) ein Feld, auf
 * dem man steht? Spart die Suche nach dem Boden tief im Wall. Je Welt einmal gerechnet
 */
function nearWalk(world: BergWorld, x: number, y: number): boolean {
  let byField = nearCache.get(world);
  if (!byField) nearCache.set(world, (byField = new Map<string, boolean>()));
  const k = key(x, y);
  let got = byField.get(k);
  if (got === undefined) {
    const { toeReach: R, corner } = HANG_MASS;
    const [ry, rx] = [Math.ceil((R + corner) / 2) + 1, R + Math.ceil(corner / 2) + 1];
    got = false;
    for (let dy = -ry; dy <= ry && !got; dy++) got = rowWalk(world, x, y + dy, rx);
    byField.set(k, got);
  }
  return got;
}

/**
 * Höhe des Hangs am Punkt (X / 2, Y / 2) (halbe Felder): `rawAt`; am Fuß läuft der Hang wie eine Düne bis auf den
 * begehbaren Sand aus („Sockel abschwächen“, 22.12.2026): `d` halbe Felder von einem Punkt auf dem Boden (`groundOf`)
 * liegt er höchstens `d` × `HANG_MASS.toeRise` über ihm, spätestens `HANG_MASS.toeReach` halbe Felder von ihm wieder auf
 * `rawAt` (bei hohen Bergen dann steiler). Quer (Osten, Westen) zählt ein halbes Feld nur halb: Zur Seite läuft der Hang
 * doppelt so flach aus (eine Schräge nach Osten liegt im Schatten der Sonne von links und wäre steil ein dunkles Feld).
 * Je Welt einmal gerechnet
 */
function vertexAt(world: BergWorld, X: number, Y: number): number | undefined {
  let byPoint = vertexCache.get(world);
  if (!byPoint) vertexCache.set(world, (byPoint = new Map<string, number>()));
  const k = key(X, Y);
  if (byPoint.has(k)) return byPoint.get(k);
  const v = rawAt(world, X, Y);
  let out = v;
  const { toeRise, toeReach: R } = HANG_MASS;
  if (v !== undefined && touching(X, Y).some(([fx, fy]) => nearWalk(world, fx, fy)))
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -2 * R; dx <= 2 * R; dx++) {
        const g = groundOf(world, X + dx, Y + dy);
        if (g === -Infinity || g >= v) continue;
        const d = Math.max(Math.abs(dy), Math.abs(dx) / 2);
        out = Math.min(out!, g + d * Math.max(toeRise, (v - g) / R));
      }
  if (out !== undefined) byPoint.set(k, out);
  return out;
}

/** Hang eines Felds Sandberg bei (x, y) ohne den Fuß (`rawAt`), wie `duneSurface` */
export function rawSurface(world: BergWorld, x: number, y: number): number[] {
  const top = topOf(world.cell(x, y)) ?? 0;
  return [0, 1, 2].flatMap((j) => [0, 1, 2].map((i) => rawAt(world, 2 * x + i, 2 * y + j) ?? top));
}

/**
 * Der Hang eines Felds Sandberg bei (x, y): Höhen der 3 × 3 Punkte (je halbes Feld, Reihe für Reihe von hinten nach
 * vorn, in jeder Reihe von links nach rechts), stetig zu den Nachbarn (`vertexAt`)
 */
export function duneSurface(world: BergWorld, x: number, y: number): number[] {
  const top = topOf(world.cell(x, y)) ?? 0;
  return [0, 1, 2].flatMap((j) => [0, 1, 2].map((i) => vertexAt(world, 2 * x + i, 2 * y + j) ?? top));
}

/** Höhe des Hangs an der Stelle (u, v) des Felds (0 … 1, bilinear zwischen den Punkten von `duneSurface`) */
export function heightIn(s: readonly number[], u: number, v: number): number {
  const [i, j] = [Math.min(1, Math.floor(u * 2)), Math.min(1, Math.floor(v * 2))];
  const [fu, fv] = [u * 2 - i, v * 2 - j];
  const at = (a: number, b: number) => s[(j + b) * 3 + i + a]!;
  return (at(0, 0) * (1 - fu) + at(1, 0) * fu) * (1 - fv) + (at(0, 1) * (1 - fu) + at(1, 1) * fu) * fv;
}
