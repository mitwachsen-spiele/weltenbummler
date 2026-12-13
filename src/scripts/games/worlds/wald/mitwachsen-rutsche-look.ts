// Die Baumrutsche im Bild und im Ton (#168 Aufgabe C4, mitwachsen-rutsche.ts), gleich für 2D und 3D – rein, ohne DOM
// und Three.js. Die feste Rutsche ist ein Ding je Feld ihrer Bahn (`rutscheDeco`, am Haken `decos`): auf dem ersten Feld
// das Startbrett auf der Höhe der Krone mit zwei Pfosten aus Rinde, auf den Feldern danach die Holzrinne (Boden und zwei
// Wangen) in acht Stufen je Feld, genau auf der Höhe, die auch die Fahrt liest (`slideZ`), auf einem Pfosten, solange sie
// hoch genug ist; am Fuß das Laubkissen (`rutschkissen`, begehbar). Jedes Feld zeichnet nur sein Stück: So malt 2D die
// Rutsche Reihe für Reihe richtig, und 3D baut jedes Stück im Stück seines Felds. Was tiefer als die Krone liegt, ist
// `see` (scheint durch, wo es Figur oder Tiere verdeckt); oben an der Krone nicht, dort steht das Kind daneben auf der
// Krone. Die Moosmatte (Modell in src/data/games/worlds/wald/mitwachsen-rutsche-model.ts) liegt oben auf dem Startbrett
// (bis zur ersten Fahrt mit goldenem Rand) oder gleitet mit dem Kind und Glitzi neben ihm die Rinne hinab
// (`rutscheBodies`): Fortschritt nach der glatten Uhr (`ridePos`), Höhe aus derselben Kurve wie die Rinne, bei
// reduzierter Bewegung in festen Bildern (alle `JUMP` Felder). Ton: ein einziger, weicher gleitender Ton beim
// Losrutschen (A5 hinab zu A4, in der C-Pentatonik); alles andere ist stumm (Einsteigen, Aussteigen und Anstoßen, auch
// unten an der Rinne, mit Hüpfer und Herz; ein paar Blätter fliegen aus dem Kissen, wenn die Matte oder ein Fuß es trifft).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Baumrutsche)

import {
  MATT_SPARE,
  RUTSCHE_COLORS as C,
  RUTSCHE_DRESS,
  mattParts,
} from '../../../../data/games/worlds/wald/mitwachsen-rutsche-model';
import type { Dir, Fine, Part } from '../../../../lib/games/front';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { Point } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { sortBoxes } from '../../mitwachsen-row';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { crownWalk } from './mitwachsen-seilzug';
import { BAUMRUTSCHE, BAUMRUTSCHE_SPEC, CUSHION, rutscheRoute, slideCells, slideZ } from './mitwachsen-rutsche';

/** Kennung des Körpers mit der Matte (`ride:` trifft das Antippen) */
export const RUTSCHE_ID = `ride:${BAUMRUTSCHE}`;
/** Bei reduzierter Bewegung springt die Matte alle so viele Felder weiter */
export const JUMP = 2;
/** Raster der Höhen (Blöcke): ein Sechzehntel, halb so fein wie ein Texel der Blöcke 8 × 8 */
export const GRID = 1 / 16;
/** So viele Stufen hat die Rinne je Feld (so weicht die Matte im Bild höchstens um ein Raster von der Rinne ab) */
export const SUB = 8;
/** Maße der Rinne: halbe Breite des Bodens, Dicke des Bodens, Wangen (Dicke, Höhe über dem Boden) */
export const CHUTE = { half: 0.36, floor: 0.1, rail: 0.08, railH: 0.2 } as const;
/** Dicke eines Pfostens; unter so viel Luft trägt die Rinne kein Pfosten mehr (sie liegt fast auf) */
export const POST = { w: 0.16, min: 0.35 } as const;
/** Startbrett: Dicke */
export const BOARD = 0.12;

const snap = (z: number) => Math.round(z / GRID) * GRID;
type Pair = readonly [string, string];
const fineOf = (c: Pair): Fine | undefined => RUTSCHE_DRESS[c[0]];

/**
 * Ein Quader, gegeben längs der Bahn (`a0` … `a1` um die Mitte des Felds, in Richtung `d`) und quer dazu (`q0` … `q1`):
 * in Lage der Welt; `see`, wenn er ganz unter `seeBelow` liegt
 */
function boxAlong(
  x: number,
  y: number,
  d: Point,
  [a0, a1]: readonly [number, number],
  [q0, q1]: readonly [number, number],
  z: number,
  h: number,
  color: Pair,
  seeBelow: number,
): Box {
  const [cx, cy] = [x + 0.5, y + 0.5];
  const [lo, hi] = [Math.min(a0, a1), Math.max(a0, a1)];
  // längs in x (d = ±1, 0) oder in y (0, ±1); quer die andere Achse
  const [x0, x1, y0, y1] = d[0]
    ? [cx + (d[0] > 0 ? lo : -hi), cx + (d[0] > 0 ? hi : -lo), cy + q0, cy + q1]
    : [cx + q0, cx + q1, cy + (d[1] > 0 ? lo : -hi), cy + (d[1] > 0 ? hi : -lo)];
  const fine = fineOf(color);
  const see = z + h <= seeBelow + 1e-9 ? ('see' as const) : undefined;
  return [x0, y0, z, x1 - x0, y1 - y0, h, color[0], color[1], see, fine];
}

/** Richtung der Bahn (vom Startbrett zum Kissen), ein Feld */
function dirOf(path: readonly Point[]): Point {
  const [a, b] = [path[0]!, path[1]!];
  return [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
}

/**
 * Das Startbrett (Feld `i` = 0 der Bahn, Oberseite auf der Höhe der Krone): ein Brett über das ganze Feld, an beiden
 * Seiten eine niedrige Wange wie an der Rinne, außen zwei Pfosten aus Rinde bis auf den Boden
 */
function boardBoxes(c: Cell, x: number, y: number, d: Point, top: number, seeBelow: number): Box[] {
  const W = CHUTE.half + CHUTE.rail;
  const out: Box[] = [
    boxAlong(x, y, d, [-0.5, 0.5], [-W, W], top - BOARD, BOARD, C.board, seeBelow),
    boxAlong(x, y, d, [-0.5, 0.5], [-W, -CHUTE.half], top, CHUTE.railH, C.rail, seeBelow),
    boxAlong(x, y, d, [-0.5, 0.5], [CHUTE.half, W], top, CHUTE.railH, C.rail, seeBelow),
  ];
  const foot = c.h;
  const h = top - BOARD - foot;
  for (const q of [-W + POST.w / 2, W - POST.w / 2])
    out.push(boxAlong(x, y, d, [0.3 - POST.w, 0.3], [q - POST.w / 2, q + POST.w / 2], foot, h, C.post, seeBelow));
  return out;
}

/**
 * Ein Feld der Rinne (`i` ≥ 1): je Stufe (`SUB` je Feld) Boden und zwei Wangen auf der Höhe der Kurve in der Mitte der
 * Stufe (`slideZ`, im Raster `GRID`); darunter ein Pfosten aus Rinde bis auf den Boden, solange genug Luft ist
 */
function chuteBoxes(world: World, c: Cell, x: number, y: number, d: Point, i: number, seeBelow: number): Box[] {
  const out: Box[] = [];
  let low = Infinity;
  for (let k = 0; k < SUB; k++) {
    const [a0, a1] = [-0.5 + k / SUB, -0.5 + (k + 1) / SUB];
    const z = snap(slideZ(world, i + (a0 + a1) / 2));
    low = Math.min(low, z - CHUTE.floor);
    out.push(
      boxAlong(x, y, d, [a0, a1], [-CHUTE.half, CHUTE.half], z - CHUTE.floor, CHUTE.floor, C.chute, seeBelow),
      boxAlong(
        x,
        y,
        d,
        [a0, a1],
        [-CHUTE.half - CHUTE.rail, -CHUTE.half],
        z - CHUTE.floor,
        CHUTE.floor + CHUTE.railH,
        C.rail,
        seeBelow,
      ),
      boxAlong(
        x,
        y,
        d,
        [a0, a1],
        [CHUTE.half, CHUTE.half + CHUTE.rail],
        z - CHUTE.floor,
        CHUTE.floor + CHUTE.railH,
        C.rail,
        seeBelow,
      ),
    );
  }
  const air = low - c.h;
  if (air >= POST.min) {
    // der Pfosten steht unter der tiefsten Stufe des Felds (am Ende zum Kissen hin) und reicht bis unter sie
    const z = snap(slideZ(world, i + 0.5 - 0.5 / SUB)) - CHUTE.floor;
    out.push(
      boxAlong(
        x,
        y,
        d,
        [0.25 - POST.w / 2, 0.25 + POST.w / 2],
        [-POST.w / 2, POST.w / 2],
        c.h,
        z - c.h,
        C.post,
        seeBelow,
      ),
    );
  }
  return out;
}

/** Laubkissen am Fuß: ein flacher, weicher Haufen grünes Laub, obenauf ein paar goldene Blätter (nichts Festes) */
function cushionBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const leaf = fineOf(C.cushion);
  return [
    [x + 0.08, y + 0.14, h, 0.84, 0.72, CUSHION, C.cushion[0], C.cushion[1], undefined, leaf],
    [x + 0.14, y + 0.08, h, 0.72, 0.84, CUSHION, C.cushion[0], C.cushion[1], undefined, leaf],
    [x + 0.24, y + 0.3, h + CUSHION, 0.16, 0.12, 0.02, C.fallen[0], C.fallen[1]],
    [x + 0.58, y + 0.56, h + CUSHION, 0.14, 0.12, 0.02, C.fallen[0], C.fallen[1]],
    [x + 0.5, y + 0.22, h + CUSHION, 0.12, 0.14, 0.02, C.fallen[0], C.fallen[1]],
  ];
}

const cache = new WeakMap<World, Map<string, readonly Box[] | null>>();
/**
 * Die feste Rutsche an einem Feld ihrer Bahn, schon in Zeichenreihenfolge (`sortBoxes`), je Welt und Feld gemerkt:
 * Startbrett, Rinne oder Laubkissen; sonst null
 */
export function rutscheBoxes(world: World, c: Cell, x: number, y: number): readonly Box[] | null {
  if (c.deco !== 'baumrutsche' && c.deco !== 'rutschkissen') return null;
  let seen = cache.get(world);
  if (!seen) cache.set(world, (seen = new Map<string, readonly Box[] | null>()));
  const k = `${x},${y}`;
  if (seen.has(k)) return seen.get(k)!;
  const path = slideCells(world);
  const deck = crownWalk(world);
  let out: readonly Box[] | null = null;
  if (path.length > 2 && deck) {
    const d = dirOf(path);
    const seeBelow = deck.z - 0.5; // oben an der Krone scheint nichts durch
    if (c.deco === 'rutschkissen') out = cushionBoxes(c, x, y);
    else if (c.note === 0) out = sortBoxes(boardBoxes(c, x, y, d, deck.z, seeBelow));
    else out = sortBoxes(chuteBoxes(world, c, x, y, d, c.note ?? 1, seeBelow));
  }
  seen.set(k, out);
  return out;
}

/** Die feste Rutsche als Ding der Wald-Welt (`View2D.decos`, `View3D.decos`): in 2D und 3D dieselben Quader */
export const rutscheDeco: DrawDeco = (world, c, x, y) => rutscheBoxes(world, c, x, y);
/** Dinge der Rutsche */
export const RUTSCHE_DECOS = ['baumrutsche', 'rutschkissen'] as const;

// ---------- Matte ----------

const memo = new Map<string, readonly Part[]>();
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/** Punkt bei Fortschritt `p` auf der Bahn: geradeaus zwischen den Feldern, die Höhe aus der Kurve der Rinne */
export function mattAt(world: World, p: number): { x: number; y: number; z: number } {
  const path = slideCells(world);
  const len = path.length - 1;
  const q = Math.max(0, Math.min(len, p));
  const i = Math.min(len - 1, Math.floor(q));
  const [a, b] = [path[i]!, path[i + 1]!];
  const f = q - i;
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: slideZ(world, q) };
}

/** Blickrichtung die Rinne hinab */
const downDir = (d: Point): Dir => (d[0] > 0 ? 'e' : d[0] < 0 ? 'w' : d[1] > 0 ? 's' : 'n');

/**
 * Die Matte im Bild, solange die Figur in der Wald-Welt ist oder rutscht: oben auf dem Startbrett (bis zur ersten Fahrt
 * mit goldenem Rand) oder unterwegs mit dem Kind darauf und Glitzis Platz neben ihm. Leer ohne Rutsche
 */
export function rutscheBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = rutscheRoute(world);
  const deck = crownWalk(world);
  if (!r || !deck) return [];
  const ride = state.ride?.id === BAUMRUTSCHE ? state.ride : undefined;
  if (!ride && (world.realm(state.player.x, state.player.y) !== 'wald' || !parked(BAUMRUTSCHE_SPEC, r, state, world)))
    return [];
  const len = r.path.length - 1;
  let p = 0;
  if (ride) {
    p = ridePos(ride, at);
    if (at.reduced && p < len) p = Math.floor(ride.pos / JUMP) * JUMP;
  }
  const spot = mattAt(world, p);
  const look = { gold: !ride && !state.ride && !ridden(state.packs, BAUMRUTSCHE), rider: !!ride };
  const k = `${RUTSCHE_ID}:${+look.gold}${+look.rider}`;
  const pillion = !!ride && state.animals.some((a) => a.aboard); // Glitzi neben dem Kind auf der Matte
  return [
    {
      id: RUTSCHE_ID,
      key: k,
      ...spot,
      dir: downDir(dirOf(r.path)),
      parts: model(k, () => mattParts(look)),
      foot: 0,
      // oben an der Krone: 2D zeichnet sie nach allen Reihen, sonst läge die Krone vor ihr
      ...(spot.z + 0.6 > deck.z && { aloft: true as const }),
      // mit dem Kind: 2D senkt die Kamera mit ihm von der Krone bis auf den Boden (`rise`)
      ...(ride && { seat: true as const, rise: true as const, ...(pillion && { spare: MATT_SPARE }) }),
    },
  ];
}

// ---------- Ton ----------

const [A5, , A4] = BAUMRUTSCHE_SPEC.signal as readonly [number, number, number];
/** Der einzige Ton der Rutsche: beim Losrutschen ein weicher, gleitender Ton von A5 hinab zu A4 */
export const WHEE: readonly Scored[] = [[A5, 0.9, 'sine', 0.03, A4 / A5, 0]];
/** Ein paar Blätter fliegen aus dem Laubkissen, wenn die Matte darauf aufsetzt */
const LEAVES = [C.cushion[1], C.fallen[0], C.leaf[0]] as const;

/** Bild und Ton zu einem Ereignis der Baumrutsche (ein anderes Fahrzeug: undefined); nur beim Losrutschen ein Ton */
export function rutscheFx(e: RideEvent): RideFx | undefined {
  if (e.id !== BAUMRUTSCHE) return undefined;
  switch (e.what) {
    case 'board': // auf die Matte gesetzt: ein Hüpfer und ein Herz, still
      return { score: [], who: 'player', heart: true };
    case 'go': // los geht's: der einzige Ton
      return { score: WHEE };
    case 'arrive': // auf dem Laubkissen (die Matte setzt auf, oder unten tritt jemand darauf): Blätter fliegen, still
      return { score: [], burst: LEAVES };
    case 'alight':
    case 'nudge': // angestoßen (oben ein gehaltener Pfeil, unten Antippen oder gegen die Rinne): ein Hüpfer, ein Herz, still
      return { score: [], who: 'player', heart: true };
    case 'wave':
      return { score: [], who: 'player' };
    default:
      return { score: [] };
  }
}
