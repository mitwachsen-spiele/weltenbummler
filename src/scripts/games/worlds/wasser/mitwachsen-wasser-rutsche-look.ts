// Die Muschelrutsche im Bild und im Ton (#235 W7, mitwachsen-wasser-rutsche.ts), gleich für 2D und 3D – rein, ohne DOM
// und Three.js. Je Feld ihrer Bahn ein Ding (`muschelDeco`, am Haken `decos`): auf dem ersten Feld der Startplatz, eine
// helle Felsplatte; auf den Feldern danach die Rinne als feines Modell genau längs ihres Bogens (glatte Bänder wie die
// Rinne der Dünenrutsche, `bandSheets`, jede Ecke auf der Höhe, die auch die Fahrt liest): ein Boden aus Muschelplatten,
// rosa und hell wie Perlmutt im Wechsel, mit schmalen Fugen (keine Mittellinie, keine Sprossen), zwei rosa Ränder, darunter
// ein Sims aus Fels bis auf das Feld (die Spirale windet sich um den Felsen, sie steht nicht auf Pfosten). Der
// Rutschfelsen (`rutschfels`): Säulen aus Stein bis `Cell.h` (der Boden), darauf runde Felsen wie im Riff (dessen
// Lagen, `rockTiers`), durchscheinend, die Treppe (`felsstufe`) aus dunklen Felsplatten (mindestens 3 : 1 gegen den Sand), das
// Planschbecken (`planschbecken`) als knöcheltiefes, hell türkises Wasser mit einem Saum aus nassem Sand zum Strand.
// Jedes Feld zeichnet nur sein Stück. Die Muschelschale (Modell in
// src/data/games/worlds/wasser/mitwachsen-muschelrutsche-model.ts) liegt oben auf der Platte (bis zur ersten Fahrt mit
// goldenem Rand) oder gleitet mit dem Kind und Glitzi auf seinem Schoß die Spirale hinab (`muschelBodies`): Fortschritt
// nach der glatten Uhr (`ridePos`), Höhe aus derselben Kurve wie die Rinne, bei reduzierter Bewegung in festen Bildern
// (alle `JUMP` Felder). Steht die Figur im Planschbecken, spritzen Ringe um ihre Füße (bei reduzierter Bewegung still).
// Ton: ein einziger, der Platsch am Ende jeder Fahrt (Konzept „Hören: der Platsch“: weiches Rauschen, ein tiefes C4,
// das sinkt, dann zwei leise Tropfen E5 und G5); dabei steigen einmal Blasen auf. Alles andere ist stumm (Einsteigen,
// Losrutschen, Aussteigen, Anstoßen mit Hüpfer und Herz, Hineinlaufen ins Becken).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Muschelrutsche)

import {
  MUSCHEL_COLORS as C,
  SCHALE_SPARE,
  dropParts,
  schaleParts,
} from '../../../../data/games/worlds/wasser/mitwachsen-muschelrutsche-model';
import { bandSheets, type Strip } from '../../../../lib/games/band-fine';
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
import { sheetBox } from '../../mitwachsen-sheet';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { WASSER } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { RIFF_MASS, rockTiers } from './mitwachsen-wasser-riff-look';
import { BED, SLAB, WATER } from './mitwachsen-wasser-rutsche-place';
import { MUSCHELRUTSCHE, MUSCHEL_RUN, MUSCHEL_SPEC, muschelRoute } from './mitwachsen-wasser-rutsche';

/** Kennung des Körpers mit der Schale (`ride:` trifft das Antippen) */
export const SCHALE_ID = `ride:${MUSCHELRUTSCHE}`;
/** Bei reduzierter Bewegung springt die Schale alle so viele Felder weiter */
export const JUMP = 2;
/** Maße der Rinne quer zu ihrem Bogen: halbe Breite des Bodens, Breite und Höhe der Ränder */
export const TROUGH = { half: 0.32, lip: 0.08, lipH: 0.09 } as const;
/** Außenkante der Ränder (Felder neben der Mitte des Bogens) */
const EDGE = TROUGH.half + TROUGH.lip;
/** Muschelplatten längs des Bogens: so lang, dazwischen eine so breite Fuge */
export const PLATE = { length: 0.86, gap: 0.04 } as const;

/** Der Boden der Rinne (eine Platte) und die Ränder */
const FLOOR: readonly Strip[] = [{ from: -TROUGH.half, to: TROUGH.half, kind: 0 }];
const LIPS: readonly Strip[] = [
  { from: -EDGE, to: -TROUGH.half, kind: 1 },
  { from: TROUGH.half, to: EDGE, kind: 1 },
];
const STONE: Fine = {};
/**
 * Sims unter der Rinne: so weit tritt er je Seite hinter den Boden der Rinne in seinem Feld zurück, bis zu so viel mehr,
 * wo sie schräg läuft (45°), und so schmal (halbe Breite) wird er höchstens
 */
export const LEDGE = { inset: 0.04, slant: 0.24, min: 0.14 } as const;

const troughs = new WeakMap<World, Map<string, Box[]>>();
/**
 * Die Rinne je Feld der Bahn zwischen Startplatz und Planschbecken (als "x,y"): glatte Bänder genau längs des Bogens
 * vom Rand des Startplatzes bis an den Rand des Landeplatzes, jede Ecke auf der Höhe der Kurve an ihrer Stelle
 * (`MUSCHEL_RUN.zAt`): Muschelplatten im Wechsel rosa und hell, `BED` dick, mit Fugen; die Ränder etwas höher;
 * darunter der Sims aus Fels vom Feld bis knapp unter den tiefsten Punkt des Bodens über dem Feld. Nur über den Feldern
 * der Bahn (an ihren Kanten genau geschnitten). Je Welt einmal; leer ohne Rutsche
 */
export function troughOf(world: World): Map<string, Box[]> {
  let out = troughs.get(world);
  if (out) return out;
  out = new Map();
  troughs.set(world, out);
  const path = MUSCHEL_RUN.cells(world);
  const laid = MUSCHEL_RUN.bend(world);
  if (!laid || path.length < 3) return out;
  const last = path.length - 1;
  const [a, b] = [laid.arcs[0]! + 0.5, laid.arcs[last]! - 0.5];
  const part = (from: number, length: number) => ({
    length,
    at: (s: number) => laid.curve.at(from + Math.max(0, Math.min(length, s))),
  });
  const inner = path.slice(1, last);
  const own = new Set(inner.map((p) => `${p[0]},${p[1]}`));
  const clip = (x: number, y: number) => own.has(`${x},${y}`);
  const push = (i: number, box: Box) => {
    const [x, y] = inner[i]!;
    const k = `${x},${y}`;
    out.set(k, [...(out.get(k) ?? []), box]);
  };
  const zAt = (s: number) => MUSCHEL_RUN.zAt(world, s);
  // die Muschelplatten, im Wechsel rosa und hell
  const low = inner.map(() => Infinity);
  // Grundriss des Bodens je Feld [x0, y0, x1, y1]: Darunter liegt der Sims
  const foot = inner.map((): [number, number, number, number] => [Infinity, Infinity, -Infinity, -Infinity]);
  let n = 0;
  for (let s = a; s < b - 0.02; s += PLATE.length + PLATE.gap, n++) {
    const len = Math.min(PLATE.length, b - s);
    const [side, top] = n % 2 ? C.plateLight : C.plate;
    bandSheets(part(s, len), FLOOR, inner, clip, undefined, (t) => zAt(s + t)).forEach((list, i) =>
      list.forEach(({ pts, caps }) => {
        const [x, y] = inner[i]!;
        const box = sheetBox(x, y, -BED, { pts, caps }, BED, side, top, undefined, STONE);
        low[i] = Math.min(low[i]!, box[2]);
        const f = foot[i]!;
        foot[i] = [
          Math.min(f[0], box[0]),
          Math.min(f[1], box[1]),
          Math.max(f[2], box[0] + box[3]),
          Math.max(f[3], box[1] + box[4]),
        ];
        push(i, box);
      }),
    );
  }
  // die beiden Ränder über die ganze Länge
  const lane = part(a, b - a);
  bandSheets(lane, LIPS, inner, clip, undefined, (s) => zAt(a + s)).forEach((list, i) =>
    list.forEach(({ pts, caps }) => {
      const [x, y] = inner[i]!;
      const box = sheetBox(x, y, -BED, { pts, caps }, BED + TROUGH.lipH, C.lip[0], C.lip[1], undefined, STONE);
      low[i] = Math.min(low[i]!, box[2]);
      push(i, box);
    }),
  );
  // der Sims aus Fels unter der Rinne: je Feld ein schlichter Block vom Feld bis knapp unter den tiefsten Punkt der
  // Rinne über dem Feld (ein Quader je Feld statt eines Bands längs des Bogens: in 3D weit billiger, gemessen im Plan),
  // so groß wie der Boden der Rinne in diesem Feld (`foot`), damit er auch in Kurven unter ihr bleibt; läuft sie dort
  // schräg, schrumpft er zur Mitte (sein Grundriss ist gerade, der Bogen nicht), bis zu `LEDGE.slant` je Seite
  inner.forEach(([x, y], i) => {
    const h = world.cell(x, y).h;
    const up = low[i]! + 0.04 - h;
    const [x0, y0, x1, y1] = foot[i]!;
    if (!(up > 0.01 && up < 20 && x1 > x0 && y1 > y0)) return;
    const slant = Math.abs(Math.sin(2 * laid.curve.at(laid.arcs[i + 1] ?? a).yaw)) * LEDGE.slant;
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const hw = Math.max(LEDGE.min, (x1 - x0) / 2 - LEDGE.inset - slant);
    const hd = Math.max(LEDGE.min, (y1 - y0) / 2 - LEDGE.inset - slant);
    push(i, [cx - hw, cy - hd, h, 2 * hw, 2 * hd, up, C.ledge[0], C.ledge[1], undefined, STONE]);
  });
  return out;
}

/** Startplatz oben auf dem Felsen: eine helle Felsplatte über fast das ganze Feld */
function startBoxes(c: Cell, x: number, y: number): Box[] {
  return [
    [x + 0.04, y + 0.04, c.h, 0.92, 0.92, SLAB, C.slab[0], C.slab[1], undefined, STONE],
    [x + 0.14, y + 0.14, c.h + SLAB, 0.72, 0.72, 0.01, C.slab[1], C.slab[1]],
  ];
}

/** Eine Felsstufe der Treppe: zwei flache, dunkle Platten nebeneinander auf dem Feld (begehbar) */
function stairBoxes(c: Cell, x: number, y: number): Box[] {
  return [
    [x + 0.06, y + 0.08, c.h, 0.42, 0.84, 0.05, C.stair[0], C.stair[1], undefined, STONE],
    [x + 0.52, y + 0.08, c.h, 0.42, 0.84, 0.05, C.stair[0], C.stair[1], undefined, STONE],
  ];
}

/**
 * Ein Feld des Rutschfelsens: Den Felsen trägt der Boden selbst (Säulen aus Stein bis `Cell.h`, wie Klippe und Stufen:
 * nur die Seiten, die man sieht, das ist in 3D weit billiger als Quader je Feld; gemessen im Plan), darauf je Feld der
 * Rest bis zu seiner Höhe im Bild (`note`, Zehntel eines Blocks über dem Strand, je Feld etwas anders) als runder Fels
 * des Riffs (`rockTiers` wie tief im Riff: drei Lagen, nach oben schmaler, je Feld versetzt, oben die helle Kuppe). Alles
 * durchscheinend (`see`): Gleitet die Schale hinter dem Felsen, sieht man sie
 */
export function rockBoxes(c: Cell, x: number, y: number): Box[] {
  const rest = Math.max(0.3, WASSER.floor + (c.note ?? 0) / 10 - c.h);
  const tiers = RIFF_MASS.deep;
  return rockTiers(
    x,
    y,
    c.h,
    tiers,
    tiers.map(([, share]) => rest * share),
    [0, 0, 0, 0],
    ['see', 'see'],
    ROCK,
  );
}
/** Der Fels ohne helle Oberkante je Lage (wie das Riff) */
const ROCK: Fine = { plain: true };

/** Seiten eines Felds: Norden (y − 1), Osten, Süden, Westen */
const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

/**
 * Planschbecken: knöcheltiefes, hell türkises Wasser über dem Sand (`WATER` hoch), zu jedem Nachbarn, der kein Becken
 * derselben Art ist, ein Saum aus nassem Sand (seit W6 auch Gezeitenbecken und Lagune, `flachwasser`)
 */
export function poolBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const rim = 0.12;
  const open = SIDES.map(([dx, dy]) => world.cell(x + dx, y + dy).deco !== c.deco);
  const [n, e, s, w] = open.map((o) => (o ? rim : 0)) as [number, number, number, number];
  const out: Box[] = [[x + w, y + n, c.h, 1 - w - e, 1 - n - s, WATER, C.pool[0], C.pool[1]]];
  const [rs, rt] = C.poolRim;
  if (open[0]) out.push([x, y, c.h, 1, rim, 0.03, rs, rt]);
  if (open[2]) out.push([x, y + 1 - rim, c.h, 1, rim, 0.03, rs, rt]);
  if (open[3]) out.push([x, y + n, c.h, rim, 1 - n - s, 0.03, rs, rt]);
  if (open[1]) out.push([x + 1 - rim, y + n, c.h, rim, 1 - n - s, 0.03, rs, rt]);
  return out;
}

const cache = new WeakMap<World, Map<string, readonly Box[] | null>>();
/**
 * Die feste Rutsche an einem Feld, schon in Zeichenreihenfolge (`sortBoxes`), je Welt und Feld gemerkt: Startplatz,
 * Rinne, Rutschfelsen, Felsstufe oder Planschbecken; sonst null
 */
export function muschelBoxes(world: World, c: Cell, x: number, y: number): readonly Box[] | null {
  if (!c.deco || !(MUSCHEL_DECOS as readonly string[]).includes(c.deco)) return null;
  let seen = cache.get(world);
  if (!seen) cache.set(world, (seen = new Map<string, readonly Box[] | null>()));
  const k = `${x},${y}`;
  if (seen.has(k)) return seen.get(k)!;
  let out: readonly Box[] | null = null;
  if (c.deco === 'rutschfels') out = rockBoxes(c, x, y);
  else if (c.deco === 'felsstufe') out = stairBoxes(c, x, y);
  else if (c.deco === 'planschbecken') out = poolBoxes(world, c, x, y);
  else if (MUSCHEL_RUN.cells(world).length > 2)
    out = c.note === 0 ? startBoxes(c, x, y) : sortBoxes(troughOf(world).get(k) ?? []);
  seen.set(k, out);
  return out;
}

/** Die feste Rutsche als Ding der Wasserwelt (`View2D.decos`, `View3D.decos`): in 2D und 3D dieselben Quader */
export const muschelDeco: DrawDeco = (world, c, x, y) => muschelBoxes(world, c, x, y);
/** Dinge der Rutsche: Startplatz und Rinne, Rutschfelsen, Treppe, Planschbecken */
export const MUSCHEL_DECOS = ['muschelrutsche', 'rutschfels', 'felsstufe', 'planschbecken'] as const;

// ---------- Schale ----------

const memo = new Map<string, readonly Part[]>();
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/** Blickrichtung die Rinne hinab (oben am Startplatz, der gerade liegt) */
function downDir(path: readonly Point[]): Dir {
  const [a, b] = [path[0]!, path[1]!];
  const [dx, dy] = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
  return dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n';
}

/**
 * Die Schale im Bild, solange die Figur in der Wasserwelt ist oder rutscht: oben auf der Platte (bis zur ersten Fahrt
 * mit goldenem Rand) oder unterwegs mit dem Kind darin und Glitzi auf seinem Schoß. Leer ohne Rutsche
 */
export function schaleBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = muschelRoute(world);
  if (!r) return [];
  const ride = state.ride?.id === MUSCHELRUTSCHE ? state.ride : undefined;
  if (!ride && (world.realm(state.player.x, state.player.y) !== 'wasser' || !parked(MUSCHEL_SPEC, r, state, world)))
    return [];
  if (!ride) return [schaleBody(state, world, r.path, 0)];
  let p = ridePos(ride, at);
  if (at.reduced && p < r.path.length - 1) p = Math.floor(ride.pos / JUMP) * JUMP;
  return [schaleBody(state, world, r.path, p, ride, at.reduced)];
}

/** Die Schale bei Fortschritt `p`: leer oben (bis zur ersten Fahrt mit goldenem Rand) oder mit dem Kind unterwegs */
function schaleBody(
  state: State,
  world: World,
  path: readonly Point[],
  p: number,
  ride?: NonNullable<State['ride']>,
  reduced = false,
): RideBody {
  const { yaw, dir, ...spot } = MUSCHEL_RUN.poseAt(world, p);
  const look = { gold: !ride && !state.ride && !ridden(state.packs, MUSCHELRUTSCHE), rider: !!ride };
  const k = `${SCHALE_ID}:${+look.gold}${+look.rider}`;
  const pillion = !!ride && state.animals.some((a) => a.aboard); // Glitzi auf dem Schoß des Kinds
  return {
    id: SCHALE_ID,
    key: k,
    ...spot,
    dir: ride ? dir : downDir(path),
    ...(ride && !reduced && { yaw }),
    parts: model(k, () => schaleParts(look)),
    foot: 0,
    // mit dem Kind: 2D führt die Kamera mit ihm vom Felsen bis ins Becken (`rise`), ohne Sprung an den Stufen
    ...(ride && { seat: true as const, rise: true as const, ...(pillion && { spare: SCHALE_SPARE }) }),
  };
}

// ---------- Spritzringe im Planschbecken ----------

/** So viele Tropfen hat ein Spritzring; so weit (Felder) liegen sie um die Füße, so groß ist einer */
export const SPLASH = { drops: 8, r: 0.3, swell: 0.1, size: 0.06 } as const;

/**
 * Spritzringe um die Füße der Figur, solange sie im flachen Wasser steht (Planschbecken; seit W6 auch Gezeitenbecken
 * und Lagune, jedes Feld mit `Cell.bath` der Wasserwelt; nicht während einer Fahrt): ein Ring aus
 * kleinen Tropfen knapp über dem Wasser, der sich langsam weitet und wieder enger wird (nach der Zeit, nie im Takt der
 * Regeln); bei reduzierter Bewegung und „Kamera bewegen: aus“ still in seiner Mitte
 */
export function splashBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const { x, y } = state.player;
  const c = world.cell(x, y);
  if (state.ride || !c.bath || world.realm(x, y) !== 'wasser') return [];
  const still = at.reduced || at.calm;
  const r = SPLASH.r + (still ? SPLASH.swell / 2 : SPLASH.swell * (0.5 + 0.5 * Math.sin(at.now / 420)));
  return Array.from({ length: SPLASH.drops }, (_, k): RideBody => {
    const a = (k / SPLASH.drops) * Math.PI * 2;
    const color = C.splash[k % 2]!;
    return {
      id: `${MUSCHELRUTSCHE}:spritzer:${k}`,
      key: `${MUSCHELRUTSCHE}:spritzer:${color}`,
      x: x + Math.cos(a) * r,
      y: y + Math.sin(a) * r * 0.8,
      z: c.h + WATER,
      dir: 's',
      parts: model(`spritzer:${color}`, () => dropParts(color, SPLASH.size)),
      foot: 0,
    };
  });
}

/** Die Muschelrutsche im Bild (`View2D.bodies`): Schale und Spritzringe */
export const muschelBodies = (state: State, world: World, at: RideAt): readonly RideBody[] => [
  ...schaleBodies(state, world, at),
  ...splashBodies(state, world, at),
];

// ---------- Ton ----------

const [C4, E5, G5] = MUSCHEL_SPEC.signal as readonly [number, number, number];
/**
 * Der einzige Ton der Rutsche, einmal am Ende jeder Fahrt: der Platsch ins Becken (weiches Rauschen, ein tiefes C4, das
 * sinkt, danach zwei leise Tropfen E5 und G5; Konzept „Hören: der Platsch“)
 */
export const PLATSCH: readonly Scored[] = [
  [800, 0.45, RAUSCHEN, 0.06, 1, 0],
  [C4, 0.25, 'sine', 0.04, 0.55, 0.02],
  [E5, 0.08, 'sine', 0.02, 1, 0.35],
  [G5, 0.08, 'sine', 0.018, 1, 0.48],
];
/** Blasen, die nach dem Platsch einmal aufsteigen */
const BUBBLES = [C.splash[0], C.splash[1], C.pool[1]] as const;

/** Bild und Ton zu einem Ereignis der Muschelrutsche (ein anderes Fahrzeug: undefined); nur der Platsch klingt */
export function muschelFx(e: RideEvent): RideFx | undefined {
  if (e.id !== MUSCHELRUTSCHE) return undefined;
  switch (e.what) {
    case 'board': // in die Schale gesetzt: ein Hüpfer und ein Herz, still
      return { score: [], who: 'player', heart: true };
    case 'arrive': // im Planschbecken: der Platsch, einmal steigen Blasen auf
      return { score: PLATSCH, burst: BUBBLES };
    case 'alight':
    case 'nudge': // angestoßen (oben ein gehaltener Pfeil, unten gegen die Rinne): ein Hüpfer, ein Herz, still
      return { score: [], who: 'player', heart: true };
    case 'wave':
      return { score: [], who: 'player' };
    default:
      return { score: [] };
  }
}
