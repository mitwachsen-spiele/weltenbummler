// Die Hutrutsche im Bild und im Ton (#298 PZ8, mitwachsen-hutrutsche.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Je Feld ihrer Bahn ein Ding (`hutrutscheDeco`, am Haken `decos`): auf dem Startplatz (einem Feld des Huts des
// Weltenpilzes, das sonst der Weltenpilz zeichnet) ein kleines Moospolster, auf dem das Blatt liegt (`startBoxes`); auf
// den Feldern danach die Rinne als feines Modell genau längs ihres Bogens (glatte Bänder wie die Rinne der Muschelrutsche,
// `bandSheets`, jede Ecke auf der Höhe, die auch die Fahrt liest): ein breiter Boden aus orangen Platten, im Wechsel
// heller, mit schmalen Fugen (keine Mittellinie, keine Sprossen), zwei dunklere Ränder. Über der Rampe ist sie eine Brücke
// (darunter Luft, die Figur geht durch; vor ihr scheint die Rinne durch, `see`), danach liegt sie auf einem Rücken aus dunklem Moos bis auf das Feld. Das
// Moospolster unten (`moospolster`) ist weich und hell, ein flaches Kissen mit runden Bäuschen, zum Moos ringsum ein
// niedriger Rand. Jedes Feld zeichnet nur sein Stück. Das Blatt (Modell in
// src/data/games/worlds/pilze/mitwachsen-hutrutsche-model.ts) liegt oben (bis zur ersten Fahrt mit goldenem Rand) oder
// gleitet mit dem Kind und Glitzi vorn die Rinne hinab (`blattBodies`): Fortschritt nach der glatten Uhr (`ridePos`),
// Höhe aus derselben Kurve wie die Rinne, bei reduzierter Bewegung in festen Bildern (alle `JUMP` Felder). Ton: ein
// einziger, das weiche „pluff“ ins Moos am Ende jeder Fahrt (Konzept: „unten ein weiches pluff ins Moos“: ein kurzes,
// dumpfes Rauschen und ein tiefes G3, das sinkt, danach leise D4 und G4); dabei stieben einmal Moosflocken auf. Alles
// andere ist stumm (Einsteigen, Losrutschen, Aussteigen, Anstoßen mit Hüpfer und Herz, Gehen über das Moospolster).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Hutrutsche)

import { PILZE, PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { BLATT_SPARE, blattParts } from '../../../../data/games/worlds/pilze/mitwachsen-hutrutsche-model';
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
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { BED } from './mitwachsen-hutrutsche-place';
import { HUTRUTSCHE, HUT_RUN, HUT_SPEC, hutRoute } from './mitwachsen-hutrutsche';

const C = PILZE_COLORS.rutsche;
/** Kennung des Körpers mit dem Blatt (`ride:` trifft das Antippen) */
export const BLATT_ID = `ride:${HUTRUTSCHE}`;
/** Bei reduzierter Bewegung springt das Blatt alle so viele Felder weiter */
export const JUMP = 2;
/** Maße der Rinne quer zu ihrem Bogen: halbe Breite des Bodens (breit, Konzept), Breite und Höhe der Ränder */
export const TROUGH = { half: 0.36, lip: 0.08, lipH: 0.1 } as const;
/** Außenkante der Ränder (Felder neben der Mitte des Bogens) */
const EDGE = TROUGH.half + TROUGH.lip;
/** Platten längs des Bogens: so lang, dazwischen eine so breite Fuge */
export const PLATE = { length: 0.9, gap: 0.04 } as const;

/** Der Boden der Rinne (eine Platte) und die Ränder */
const FLOOR: readonly Strip[] = [{ from: -TROUGH.half, to: TROUGH.half, kind: 0 }];
const LIPS: readonly Strip[] = [
  { from: -EDGE, to: -TROUGH.half, kind: 1 },
  { from: TROUGH.half, to: EDGE, kind: 1 },
];
/** Glatte Flächen ohne Muster */
const PLAIN: Fine = {};
/** Moos des Rückens und des Polsters */
const MOSS: Fine = { plain: true };
/**
 * Rücken aus Moos unter der Rinne: so weit tritt er je Seite hinter den Boden der Rinne in seinem Feld zurück, bis zu so
 * viel mehr, wo sie schräg läuft (45°), und so schmal (halbe Breite) wird er höchstens
 */
export const RIDGE = { inset: 0.04, slant: 0.24, min: 0.16 } as const;

const troughs = new WeakMap<World, Map<string, Box[]>>();
/**
 * Die Rinne je Feld der Bahn zwischen Startplatz und Moospolster (als "x,y"): glatte Bänder genau längs des Bogens vom
 * Rand des Startplatzes bis an den Rand des Landeplatzes, jede Ecke auf der Höhe der Kurve an ihrer Stelle
 * (`HUT_RUN.zAt`): orange Platten im Wechsel heller, `BED` dick, mit Fugen; die Ränder etwas höher; auf den festen
 * Feldern darunter der Rücken aus Moos vom Feld bis knapp unter den tiefsten Punkt des Bodens über dem Feld, über der
 * Rampe nichts (eine Brücke). Nur über den Feldern der Bahn (an ihren Kanten genau geschnitten). Je Welt einmal; leer
 * ohne Rutsche
 */
export function troughOf(world: World): Map<string, Box[]> {
  let out = troughs.get(world);
  if (out) return out;
  out = new Map();
  troughs.set(world, out);
  const path = HUT_RUN.cells(world);
  const laid = HUT_RUN.bend(world);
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
  const zAt = (s: number) => HUT_RUN.zAt(world, s);
  // über der Rampe (Brücke, das Feld ist nicht fest) scheint die Rinne vor Figur und Tieren durch wie die Hüte der Pilze
  const see = inner.map(([x, y]) => (world.cell(x, y).solid ? undefined : ('see' as const)));
  const low = inner.map(() => Infinity);
  // Grundriss des Bodens je Feld [x0, y0, x1, y1]: Darunter liegt der Rücken
  const foot = inner.map((): [number, number, number, number] => [Infinity, Infinity, -Infinity, -Infinity]);
  let n = 0;
  for (let s = a; s < b - 0.02; s += PLATE.length + PLATE.gap, n++) {
    const len = Math.min(PLATE.length, b - s);
    const [side, top] = n % 2 ? C.rinneHell : C.rinne;
    bandSheets(part(s, len), FLOOR, inner, clip, undefined, (t) => zAt(s + t)).forEach((list, i) =>
      list.forEach(({ pts, caps }) => {
        const [x, y] = inner[i]!;
        const box = sheetBox(x, y, -BED, { pts, caps }, BED, side, top, see[i], PLAIN);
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
      const box = sheetBox(x, y, -BED, { pts, caps }, BED + TROUGH.lipH, C.rand[0], C.rand[1], see[i], PLAIN);
      low[i] = Math.min(low[i]!, box[2]);
      push(i, box);
    }),
  );
  // der Rücken aus Moos unter der Rinne, nur auf den festen Feldern (über der Rampe ist sie eine Brücke): je Feld ein
  // schlichter Block vom Feld bis knapp unter den tiefsten Punkt der Rinne über dem Feld (wie der Sims der
  // Muschelrutsche), so groß wie der Boden der Rinne in diesem Feld (`foot`); läuft sie dort schräg, schrumpft er zur Mitte
  inner.forEach(([x, y], i) => {
    const c = world.cell(x, y);
    if (!c.solid) return;
    const up = low[i]! + 0.04 - c.h;
    const [x0, y0, x1, y1] = foot[i]!;
    if (!(up > 0.01 && up < 20 && x1 > x0 && y1 > y0)) return;
    const slant = Math.abs(Math.sin(2 * laid.curve.at(laid.arcs[i + 1] ?? a).yaw)) * RIDGE.slant;
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const hw = Math.max(RIDGE.min, (x1 - x0) / 2 - RIDGE.inset - slant);
    const hd = Math.max(RIDGE.min, (y1 - y0) / 2 - RIDGE.inset - slant);
    push(i, [cx - hw, cy - hd, c.h, 2 * hw, 2 * hd, up, C.ruecken[0], C.ruecken[1], undefined, MOSS]);
  });
  return out;
}

/**
 * Das kleine Moospolster des Startplatzes oben auf dem Hut (`PILZE.rutsche.seat` hoch, darauf liegt das Blatt): ein
 * weiches Kissen über fast das ganze Feld, oben ein hellerer Bausch. Nur auf dem Startplatz (dem ersten Feld der Bahn)
 */
export function startBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const start = HUT_RUN.cells(world)[0];
  if (!start || start[0] !== x || start[1] !== y || HUT_RUN.cells(world).length < 3) return [];
  const { seat } = PILZE.rutsche;
  return [
    [x + 0.06, y + 0.06, c.h, 0.88, 0.88, seat - 0.06, C.polster[0], C.polster[1], undefined, MOSS],
    [x + 0.16, y + 0.16, c.h + seat - 0.06, 0.68, 0.68, 0.06, C.bausch[0], C.bausch[1], undefined, MOSS],
  ];
}

/** Seiten eines Felds: Norden (y − 1), Osten, Süden, Westen */
const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

/**
 * Das Moospolster unten: ein flaches, helles Kissen (`PILZE.rutsche.cushion` hoch), das zu jedem Nachbarn, der kein
 * Moospolster ist, einen niedrigeren Saum hat (es endet weich, ohne Kante), darauf zwei runde Bäusche je Feld (je Feld
 * etwas versetzt)
 */
export function polsterBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const { cushion } = PILZE.rutsche;
  const rim = 0.14;
  const open = SIDES.map(([dx, dy]) => world.cell(x + dx, y + dy).deco !== 'moospolster');
  const [n, e, s, w] = open.map((o) => (o ? rim : 0)) as [number, number, number, number];
  const [ps, pt] = C.polster;
  const out: Box[] = [[x + w, y + n, c.h, 1 - w - e, 1 - n - s, cushion, ps, pt, undefined, MOSS]];
  const low = cushion * 0.5;
  if (open[0]) out.push([x + w, y, c.h, 1 - w - e, rim, low, ps, pt, undefined, MOSS]);
  if (open[2]) out.push([x + w, y + 1 - rim, c.h, 1 - w - e, rim, low, ps, pt, undefined, MOSS]);
  if (open[3]) out.push([x, y + n, c.h, rim, 1 - n - s, low, ps, pt, undefined, MOSS]);
  if (open[1]) out.push([x + 1 - rim, y + n, c.h, rim, 1 - n - s, low, ps, pt, undefined, MOSS]);
  const [bs, bt] = C.bausch;
  const shift = ((x * 7 + y * 13) & 3) * 0.06;
  out.push([x + 0.18 + shift, y + 0.2, c.h + cushion, 0.26, 0.24, 0.05, bs, bt, undefined, MOSS]);
  out.push([x + 0.52, y + 0.5 + shift / 2, c.h + cushion, 0.24, 0.26, 0.05, bs, bt, undefined, MOSS]);
  return out;
}

const cache = new WeakMap<World, Map<string, readonly Box[] | null>>();
/**
 * Die feste Rutsche an einem Feld, schon in Zeichenreihenfolge (`sortBoxes`), je Welt und Feld gemerkt: Rinne (mit Rücken
 * oder als Brücke) oder Moospolster; sonst null. Den Startplatz zeichnet der Haken des Weltenpilzes mit (`startBoxes`)
 */
export function hutrutscheBoxes(world: World, c: Cell, x: number, y: number): readonly Box[] | null {
  if (c.deco !== 'hutrutsche' && c.deco !== 'moospolster') return null;
  let seen = cache.get(world);
  if (!seen) cache.set(world, (seen = new Map<string, readonly Box[] | null>()));
  const k = `${x},${y}`;
  if (seen.has(k)) return seen.get(k)!;
  let out: readonly Box[] | null = null;
  if (c.deco === 'moospolster') out = polsterBoxes(world, c, x, y);
  else if (HUT_RUN.cells(world).length > 2) out = sortBoxes(troughOf(world).get(k) ?? []);
  seen.set(k, out);
  return out;
}

/** Dinge der Rutsche: Rinne und Moospolster */
export const HUTRUTSCHE_DECOS = ['hutrutsche', 'moospolster'] as const;

// ---------- Blatt ----------

const memo = new Map<string, readonly Part[]>();
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/** Blickrichtung die Rinne hinab (oben am Startplatz, der gerade liegt) */
function downDir(path: readonly Point[]): Dir {
  const [a, b] = [path[0]!, path[1]!];
  const [dx, dy] = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
  return dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n';
}

/**
 * Das Blatt im Bild, solange die Figur im Pilzwald ist oder rutscht: oben auf dem Moospolster des Startplatzes (bis zur
 * ersten Fahrt mit goldenem Rand) oder unterwegs mit dem Kind darin und Glitzi vorn. Leer ohne Rutsche
 */
export function blattBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = hutRoute(world);
  if (!r) return [];
  const ride = state.ride?.id === HUTRUTSCHE ? state.ride : undefined;
  if (!ride && (world.realm(state.player.x, state.player.y) !== 'pilze' || !parked(HUT_SPEC, r, state, world)))
    return [];
  if (!ride) return [blattBody(state, world, r.path, 0)];
  let p = ridePos(ride, at);
  if (at.reduced && p < r.path.length - 1) p = Math.floor(ride.pos / JUMP) * JUMP;
  return [blattBody(state, world, r.path, p, ride, at.reduced)];
}

/** Das Blatt bei Fortschritt `p`: leer oben (bis zur ersten Fahrt mit goldenem Rand) oder mit dem Kind unterwegs */
function blattBody(
  state: State,
  world: World,
  path: readonly Point[],
  p: number,
  ride?: NonNullable<State['ride']>,
  reduced = false,
): RideBody {
  const { yaw, dir, ...spot } = HUT_RUN.poseAt(world, p);
  const look = { gold: !ride && !state.ride && !ridden(state.packs, HUTRUTSCHE), rider: !!ride };
  const k = `${BLATT_ID}:${+look.gold}${+look.rider}`;
  const pillion = !!ride && state.animals.some((a) => a.aboard); // Glitzi vorn im Blatt
  return {
    id: BLATT_ID,
    key: k,
    ...spot,
    dir: ride ? dir : downDir(path),
    ...(ride && !reduced && { yaw }),
    parts: model(k, () => blattParts(look)),
    foot: 0,
    // mit dem Kind: 2D führt die Kamera mit ihm vom Hut bis ins Moospolster (`rise`), ohne Sprung an den Stufen
    ...(ride && { seat: true as const, rise: true as const, ...(pillion && { spare: BLATT_SPARE }) }),
  };
}

/** Die Hutrutsche im Bild (`View2D.bodies`): das Blatt */
export const hutrutscheBodies = (state: State, world: World, at: RideAt): readonly RideBody[] =>
  blattBodies(state, world, at);

// ---------- Ton ----------

const [G3, D4, G4] = HUT_SPEC.signal as readonly [number, number, number];
/**
 * Der einzige Ton der Rutsche, einmal am Ende jeder Fahrt: das weiche „pluff“ ins Moos (ein kurzes, dumpfes Rauschen,
 * ein tiefes G3, das sinkt, danach leise D4 und G4; Konzept „unten ein weiches pluff ins Moos“)
 */
export const PLUFF: readonly Scored[] = [
  [420, 0.3, RAUSCHEN, 0.05, 1, 0],
  [G3, 0.22, 'sine', 0.04, 0.6, 0.02],
  [D4, 0.08, 'sine', 0.018, 1, 0.3],
  [G4, 0.08, 'sine', 0.014, 1, 0.42],
];
/** Moosflocken, die beim „pluff“ einmal aufstieben */
const FLOCKEN = [C.flocke[0], C.flocke[1], C.bausch[1]] as const;

/** Bild und Ton zu einem Ereignis der Hutrutsche (ein anderes Fahrzeug: undefined); nur das „pluff“ klingt */
export function hutrutscheFx(e: RideEvent): RideFx | undefined {
  if (e.id !== HUTRUTSCHE) return undefined;
  switch (e.what) {
    case 'board': // ins Blatt gesetzt: ein Hüpfer und ein Herz, still
      return { score: [], who: 'player', heart: true };
    case 'arrive': // im Moospolster: das „pluff“, einmal stieben Moosflocken auf
      return { score: PLUFF, burst: FLOCKEN };
    case 'alight':
    case 'nudge': // angestoßen (oben ein gehaltener Pfeil, unten gegen den Moosrücken): ein Hüpfer, ein Herz, still
      return { score: [], who: 'player', heart: true };
    case 'wave':
      return { score: [], who: 'player' };
    default:
      return { score: [] };
  }
}
