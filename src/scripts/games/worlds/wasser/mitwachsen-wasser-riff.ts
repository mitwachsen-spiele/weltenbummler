// Höhe des Riffs am Rand der Wasserwelt (#235 W2 „Riff als Rand“, Plan docs/games/wasserwelt.md, Konzept „Der Rand“):
// ein Riff aus hellen, runden Felsen, im Norden hinter dem See als hohe Klippe. Die Felder bleiben, wie der Grundriss sie
// legt (fest, Gegend `border`, Höhe des Bodens); nur ihre Höhe im Bild steht beim Bau in `Cell.note` (Zehntel eines Blocks
// über dem Boden), so zeichnen 2D und 3D dieselben Felsen (mitwachsen-wasser-riff-look.ts). Wie bei den Sandbergen der
// Wüste liegt die innerste Reihe mindestens zwei über jedem begehbaren Nachbarn (Regel „Kante statt Treppe“), dahinter
// steigt es bis zum Kamm, und vor einem Feld, auf dem man steht, steigt es zur Kamera nur so steil wie die Sichtlinie in
// 2D. Anders als die Dünen sind es Felsen: je Feld etwas anders hoch, keine glatte Fläche, darum ohne Glätten über die
// Nachbarn. Rein und deterministisch (hängt nur von der Lage in der Welt ab), Teil des Welt-Pakets der Wasserwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import { WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { hash } from '../../../../lib/games/rng';
import type { Cell } from '../../mitwachsen-cell';

const key = (x: number, y: number) => `${x},${y}`;
/** So weit (Reihen, auch schräg) sucht das Riff nach einem Feld, auf dem man steht; weiter ist es Kamm */
const DEEP = 3;

/** Was das Riff von der Welt braucht: Felder und die Welt, zu der ein Feld gehört */
export type RiffWorld = { cell(x: number, y: number): Cell; realm(x: number, y: number): string };

/** Steht man auf dem Feld (nicht fest, kein Wasser, kein Tor)? */
export const standOn = (c: Cell | undefined): c is Cell => !!c && !c.solid && !c.gate && c.ground !== 'water';

/** Ist das Feld ein Fels des Riffs? */
export const isRiff = (c: Pick<Cell, 'deco'> | undefined) => c?.deco === 'riff';

/** Höhe eines Felsens des Riffs über seinem Boden in Blöcken (aus `Cell.note`), sonst 0 */
export const riffHeight = (c: Pick<Cell, 'deco' | 'note'>) => (isRiff(c) ? (c.note ?? 0) / 10 : 0);

/**
 * So hoch muss das Riff bei (x, y) mindestens sein (über seinem Boden): zwei über jedem Nachbarn der Wasserwelt, auf
 * dem man steht (auch schräg), sonst 0 (tiefer im Riff oder nur am Wasser)
 */
export function needAt(world: RiffWorld, c: Cell, x: number, y: number): number {
  let need = 0;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const n = world.cell(x + dx, y + dy);
      if ((dx || dy) && standOn(n) && world.realm(x + dx, y + dy) === 'wasser')
        need = Math.max(need, n.h - c.h + WASSER.riff.foot);
    }
  return need;
}

/**
 * Kamm des Riffs an der Lage [quer, nach Norden] im Grundriss: im Süden und bis zur Mitte der Fläche `south`, dann weich
 * bis zur hohen Klippe im Norden (`north`)
 */
export function crestAt(v: number): number {
  const { south, north } = WASSER.riff;
  const [, cy] = WASSER.centre;
  const t = Math.max(0, Math.min(1, (v - cy) / WASSER.shape.ry));
  return south + (north - south) * t * t * (3 - 2 * t);
}

/** Reihen (auch schräg) bis zum nächsten Feld der Wasserwelt, auf dem man steht, höchstens `DEEP` + 1 */
function depthOf(world: RiffWorld, x: number, y: number): number {
  for (let d = 1; d <= DEEP; d++)
    for (let dy = -d; dy <= d; dy++)
      for (let dx = -d; dx <= d; dx++)
        if (Math.max(Math.abs(dx), Math.abs(dy)) === d && standsIn(world, x + dx, y + dy)) return d;
  return DEEP + 1;
}

/** Steht man auf dem Feld (x, y) der Wasserwelt? */
export const standsIn = (world: RiffWorld, x: number, y: number) =>
  standOn(world.cell(x, y)) && world.realm(x, y) === 'wasser';

/**
 * Reihen bis zum nächsten Feld der Wasserwelt nach Norden in derselben Spalte, auf dem man steht (höchstens
 * `WASSER.riff.front`): Nur dort kann ein Fels die Figur verdecken (die Kamera schaut aus Süden)
 */
export function frontOf(world: RiffWorld, x: number, y: number): number | undefined {
  for (let s = 1; s <= WASSER.riff.front; s++) if (standsIn(world, x, y - s)) return s;
  return undefined;
}

/**
 * Höhe eines Felsens bei (x, y), Lage im Grundriss `v` nach Norden: die innerste Reihe `foot`, die zweite auf halbem Weg
 * zum Kamm, dahinter der Kamm; je Feld bis `bump` höher (runde Felsen); vor einem Feld, auf dem man steht, höchstens
 * `foot` + `slope` je Reihe; nie unter der Regel am Rand (`needAt`)
 */
export function riffHeightAt(world: RiffWorld, c: Cell, x: number, y: number, v: number): number {
  const { foot, bump, slope } = WASSER.riff;
  const crest = crestAt(v);
  const d = depthOf(world, x, y);
  const base = d <= 1 ? foot : d === 2 ? (foot + crest) / 2 : crest;
  let h = base + bump * ((hash(235, x, y, 2) % 8) / 7);
  const s = frontOf(world, x, y);
  if (s !== undefined) h = Math.min(h, foot + slope * (s - 1));
  return Math.max(h, needAt(world, c, x, y), foot);
}

/**
 * Die Höhen des Riffs der gebauten Wasserwelt setzen (`map`, Felder `realm`): je Fels seine Höhe in `Cell.note`. `planOf`
 * liefert die Lage im Grundriss [quer, nach Norden] (die Felsen am Sandweg vom Gang haben keine: dort wie im Süden).
 * Liefert die Zahl der Felsen
 */
export function riffHeights(
  map: Map<string, Cell>,
  realm: ReadonlySet<string>,
  planOf: (x: number, y: number) => readonly [number, number] | undefined,
): number {
  const world: RiffWorld = {
    cell: (x, y) => map.get(key(x, y)) ?? NONE,
    realm: (x, y) => (realm.has(key(x, y)) ? 'wasser' : 'draussen'),
  };
  const south = WASSER.centre[1] - WASSER.shape.ry;
  const out: [string, Cell][] = [];
  for (const k of realm) {
    const c = map.get(k);
    if (!c || !isRiff(c)) continue;
    const [x, y] = k.split(',').map(Number) as [number, number];
    const v = planOf(x, y)?.[1] ?? south;
    out.push([k, { ...c, note: Math.round(riffHeightAt(world, c, x, y, v) * 10) }]);
  }
  for (const [k, c] of out) map.set(k, c);
  return out.length;
}

/** Ein Feld außerhalb der Karte: fest, nichts darauf */
const NONE: Cell = { h: 0, ground: 'grass', deco: null, region: 'wild', solid: true };
