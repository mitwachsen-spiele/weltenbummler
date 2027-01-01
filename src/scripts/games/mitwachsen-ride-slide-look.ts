// Das Bild einer Rutsche auf dem gemeinsamen Weg (mitwachsen-ride-slide.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js, für Pakete (#298 PZ8, aus der Muschelrutsche der Wasserwelt gezogen, #235 W7, damit die Hutrutsche des
// Pilzwalds sie ohne Kopie nutzt). Zwei Stücke, die jede Rutsche nur mit ihren Maßen, Farben und Modellen füllt:
// - `slideTrough`: die Rinne als feines Modell genau längs ihres Bogens (glatte Bänder, `bandSheets`, jede Ecke auf der
//   Höhe, die auch die Fahrt liest): ein Boden aus Platten im Wechsel zweier Farben mit schmalen Fugen, zwei Ränder,
//   darunter über jedem festen Feld ein glatter Keil bis auf das Feld (Sims aus Fels, Rücken aus Moos; `keilBoxes`, seit
//   #352 F4, bis dahin ein Block je Feld mit einer Stufe oben). Wo das Feld unter ihr nicht fest ist, ist sie eine Brücke
//   (kein Keil darunter). Auf Wunsch scheint sie vor der Figur durch (`see`). In 2D zeichnet `slideOrder` den Keil zuerst.
// - `slideBoat`: das Fahrzeug der Rutsche (Schale, Blatt) im Bild: oben am Startplatz (bis zur ersten Fahrt mit goldenem
//   Rand) oder mit dem Kind unterwegs und dem Platz für Glitzi (`spare`); Fortschritt nach der glatten Uhr (`ridePos`),
//   Höhe aus derselben Kurve wie die Rinne, bei reduzierter Bewegung in festen Bildern (alle `jump` Felder).
// - `stairTrack` (#352 F4): die Bahn einer Rutsche über Stufen des Geländes (Rodelreifen, Regenbogen- und
//   Obsidianrutsche) auf ihrer glatten Höhe (`stairSlopeOf`), darunter ein Keil bis auf die Stufen: Die Bahn gleitet als
//   Rampe über die Stufen, statt an jeder Kante abzubrechen.
// Die Dünenrutsche der Wüste hat eine eigene Rinne (in die Düne gegraben), fährt ihre Schale aber hiermit.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wasserwelt“, Muschelrutsche, und „Der Pilzwald“, Hutrutsche)

import { BAND_PROBE, bandSheets, type Sheet, type Strip } from '../../lib/games/band-fine';
import { cellStrips, PAIR } from '../../lib/games/cell-strip';
import { REACH, simplify } from '../../lib/games/ribbon';
import { bendFor } from '../../lib/games/bend';
import type { Curve } from '../../lib/games/curve';
import type { Dir, Fine, Part } from '../../lib/games/front';
import { ridePos } from '../../lib/games/glide-clock';
import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { RideId, RideSpec } from '../../data/games/mitwachsen-rides';
import type { Cell } from './mitwachsen-cell';
import { parked } from './mitwachsen-ride-kit';
import { ridden } from './mitwachsen-ride-save';
import { stairSlopeOf, type SlideRun } from './mitwachsen-ride-slide';
import type { RideRoute } from './mitwachsen-rider';
import type { RideAt, RideBody, Spare } from './mitwachsen-ride-view';
import type { State } from './mitwachsen-state';
import { sortBoxes } from './mitwachsen-row';
import { sheetBox } from './mitwachsen-sheet';
import type { Box } from './mitwachsen-view';
import type { World } from './mitwachsen-world';

/** Seiten- und Oberfarbe */
type Pair = readonly [string, string];

/** So weit reicht der Keil unter einer Rinne in ihren Boden hinein (keine Fuge dazwischen) */
export const KEIL_IN = 0.04;
/** So dünn darf ein Stück des Keils unter der Bahn an seiner höchsten Stelle höchstens sein, sonst fehlt es (dort liegt sie auf der Stufe) */
const THIN = 0.01;

/** Wie eine Rinne aussieht: Maße quer und längs zu ihrem Bogen, Farben, Flächen */
export type TroughLook = {
  /** halbe Breite des Bodens, Breite und Höhe der Ränder */
  trough: { readonly half: number; readonly lip: number; readonly lipH: number };
  /** Platten längs des Bogens: so lang, dazwischen eine so breite Fuge */
  plate: { readonly length: number; readonly gap: number };
  /** so dick ist der Boden der Rinne */
  bed: number;
  /** Keil unter der Rinne (`keilBoxes`): so weit tritt er je Seite hinter den Boden der Rinne zurück */
  ledge: { readonly inset: number };
  /** Platten im Wechsel, Ränder, Keil darunter */
  colors: { plate: Pair; plateLight: Pair; lip: Pair; ledge: Pair };
  /** Flächen der Rinne (Platten und Ränder) und des Keils darunter */
  fine: { trough: Fine; ledge: Fine };
  /** Scheint die Rinne über diesem Feld samt Keil darunter vor Figur und Tieren durch (`see`)? Ohne: nirgends */
  see?: (c: Cell) => boolean;
};

/**
 * Die Rinne je Feld der Bahn zwischen Startplatz und Landeplatz (als "x,y"), je Welt einmal gemerkt; leer ohne Rutsche:
 * glatte Bänder genau längs des Bogens vom Rand des Startplatzes bis an den Rand des Landeplatzes, jede Ecke auf der Höhe
 * der Kurve an ihrer Stelle (`run.zAt`): Platten im Wechsel zweier Farben, `bed` dick, mit Fugen; die Ränder etwas höher;
 * über jedem festen Feld darunter ein glatter Keil längs des Bogens vom Feld bis knapp in den Boden der Rinne (`keilBoxes`,
 * #352 F4: oben ohne Stufe; bis dahin ein Quader je Feld bis unter den tiefsten Punkt des Bodens, oben treppig). Auf
 * einem Feld, das nicht fest ist, ist sie eine Brücke (kein Keil). Nur über den Feldern der Bahn (an ihren Kanten genau
 * geschnitten)
 */
export function slideTrough(run: SlideRun, look: TroughLook): (world: World) => Map<string, Box[]> {
  const { trough, plate, bed, ledge, colors, fine } = look;
  const edge = trough.half + trough.lip;
  const floor: readonly Strip[] = [{ from: -trough.half, to: trough.half, kind: 0 }];
  const lips: readonly Strip[] = [
    { from: -edge, to: -trough.half, kind: 1 },
    { from: trough.half, to: edge, kind: 1 },
  ];
  const troughs = new WeakMap<World, Map<string, Box[]>>();
  return (world) => {
    const had = troughs.get(world);
    if (had) return had;
    const made = new Map<string, Box[]>();
    troughs.set(world, made);
    const path = run.cells(world);
    const laid = run.bend(world);
    if (!laid || path.length < 3) return made;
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
      made.set(k, [...(made.get(k) ?? []), box]);
    };
    const zAt = (s: number) => run.zAt(world, s);
    const see = inner.map(([x, y]) => (look.see?.(world.cell(x, y)) ? ('see' as const) : undefined));
    // der Keil unter der Rinne, nur über festen Feldern (sonst ist sie dort eine Brücke), zuerst gezeichnet
    keilBoxes(
      world,
      part(a, b - a),
      inner,
      clip,
      (s) => zAt(a + s) - bed + KEIL_IN,
      (c) => (c.solid ? c.h : undefined),
      {
        half: trough.half - ledge.inset,
        colors: colors.ledge,
        fine: fine.ledge,
        ...(look.see && { see: look.see }),
      },
    ).forEach((list, i) => list.forEach((box) => push(i, box)));
    // die Platten, im Wechsel
    let n = 0;
    for (let s = a; s < b - 0.02; s += plate.length + plate.gap, n++) {
      const len = Math.min(plate.length, b - s);
      const [side, top] = n % 2 ? colors.plateLight : colors.plate;
      bandSheets(part(s, len), floor, inner, clip, undefined, (t) => zAt(s + t)).forEach((list, i) =>
        list.forEach(({ pts, caps }) => {
          const [x, y] = inner[i]!;
          push(i, sheetBox(x, y, -bed, { pts, caps }, bed, side, top, see[i], fine.trough));
        }),
      );
    }
    // die beiden Ränder über die ganze Länge
    bandSheets(part(a, b - a), lips, inner, clip, undefined, (s) => zAt(a + s)).forEach((list, i) =>
      list.forEach(({ pts, caps }) => {
        const [x, y] = inner[i]!;
        push(i, sheetBox(x, y, -bed, { pts, caps }, bed + trough.lipH, ...colors.lip, see[i], fine.trough));
      }),
    );
    return made;
  };
}

/**
 * Die Quader einer Rinne über einem Feld in Zeichenreihenfolge für 2D: zuerst der Keil darunter (`keilBoxes`, er liegt
 * unter allem), dann die übrigen nach `sortBoxes`. Nach seinem Quader allein (vom Boden bis unter die Rinne, so breit wie
 * das Feld) hielte `sortBoxes` den Keil oft für vorn und malte seine Oberseite über die Platten (Löcher in der Rinne)
 */
export function slideOrder(boxes: readonly Box[]): Box[] {
  const keil = (b: Box) => b[10]?.base !== undefined;
  return [...boxes.filter(keil), ...sortBoxes(boxes.filter((b) => !keil(b)))];
}

/** Blickrichtung die Rinne hinab (oben am Startplatz, der gerade liegt) */
export function downDir(path: readonly Point[]): Dir {
  const [a, b] = [path[0]!, path[1]!];
  const [dx, dy] = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])];
  return dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n';
}

/** Was das Fahrzeug einer Rutsche über sich sagt */
export type SlideBoatSpec = {
  /** Kennung der Rutsche in `RIDES` und ihr Eintrag dort */
  id: RideId;
  spec: Pick<RideSpec, 'id' | 'out' | 'slide' | 'ferry' | 'always'>;
  /** ihre Welt: Außerhalb liegt das Fahrzeug nicht im Bild (außer während der Fahrt) */
  realm: RegionId;
  /** der gemeinsame Weg der Rutsche */
  run: SlideRun;
  /** das Modell: leer oder mit dem Kind, mit goldenem Rand bis zur ersten Fahrt */
  parts: (look: { gold: boolean; rider: boolean }) => readonly Part[];
  /** Glitzis Platz darin, wenn sie mitfährt */
  spare: Spare;
  /** bei reduzierter Bewegung springt es alle so viele Felder weiter */
  jump: number;
};

/** Das Fahrzeug einer Rutsche im Bild mit seinem Fortschritt `p` und der Fahrt, wenn das Kind darin sitzt */
export type SlideBoatShown = { body: RideBody; p: number; ride?: NonNullable<State['ride']> };

/**
 * Das Fahrzeug der Rutsche `b` im Bild (`shown`, mit Fortschritt für Beiwerk wie rieselnden Sand, und `bodies`), solange
 * die Figur in seiner Welt ist und es oben bereitliegt, oder während der Fahrt; undefined und leer sonst und ohne Rutsche
 */
export function slideBoat(b: SlideBoatSpec): {
  shown: (state: State, world: World, at: RideAt) => SlideBoatShown | undefined;
  bodies: (state: State, world: World, at: RideAt) => readonly RideBody[];
} {
  const id = `ride:${b.id}`;
  const memo = new Map<string, readonly Part[]>();
  const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);
  /** Bei Fortschritt `p`: leer oben (bis zur ersten Fahrt mit goldenem Rand) oder mit dem Kind unterwegs */
  const body = (
    state: State,
    world: World,
    path: readonly Point[],
    p: number,
    ride?: NonNullable<State['ride']>,
    reduced = false,
  ): RideBody => {
    const { yaw, dir, ...spot } = b.run.poseAt(world, p);
    const look = { gold: !ride && !state.ride && !ridden(state.packs, b.id), rider: !!ride };
    const k = `${id}:${+look.gold}${+look.rider}`;
    const pillion = !!ride && state.animals.some((a) => a.aboard); // Glitzi fährt mit
    return {
      id,
      key: k,
      ...spot,
      dir: ride ? dir : downDir(path),
      ...(ride && !reduced && { yaw }),
      parts: model(k, () => b.parts(look)),
      foot: 0,
      // mit dem Kind: 2D führt die Kamera mit ihm von oben bis unten (`rise`), ohne Sprung an den Stufen
      ...(ride && { seat: true as const, rise: true as const, ...(pillion && { spare: b.spare }) }),
    };
  };
  const shown = (state: State, world: World, at: RideAt): SlideBoatShown | undefined => {
    const r = b.run.route(world);
    if (!r) return undefined;
    const ride = state.ride?.id === b.id ? state.ride : undefined;
    if (!ride && (world.realm(state.player.x, state.player.y) !== b.realm || !parked(b.spec, r, state, world)))
      return undefined;
    if (!ride) return { body: body(state, world, r.path, 0), p: 0 };
    let p = ridePos(ride, at);
    if (at.reduced && p < r.path.length - 1) p = Math.floor(ride.pos / b.jump) * b.jump;
    return { body: body(state, world, r.path, p, ride, at.reduced), p, ride };
  };
  return {
    shown,
    bodies: (state, world, at) => {
      const s = shown(state, world, at);
      return s ? [s.body] : [];
    },
  };
}

/** Seiten eines Felds: Norden (y − 1), Osten, Süden, Westen */
const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

/** Wie der flache Landeplatz einer Rutsche aussieht (Planschbecken, Moospolster) */
export type PadLook = {
  /** so hoch über dem Feld */
  h: number;
  /** so breit und hoch ist der Saum zu jedem Nachbarn, der nicht dasselbe Ding ist */
  rim: number;
  rimH: number;
  /** Farben der Fläche und des Saums */
  top: Pair;
  edge: Pair;
  /** Flächen; ohne: schlicht */
  fine?: Fine;
};

/**
 * Ein Feld des flachen Landeplatzes am Fuß einer Rutsche (seit #298 PZ8 gemeinsam für Planschbecken und Moospolster):
 * die Fläche `look.h` hoch über dem Feld, zu jedem Nachbarn, der nicht dasselbe Ding ist, ein niedrigerer Saum (so endet
 * sie weich, ohne Kante)
 */
export function padBoxes(world: World, c: Cell, x: number, y: number, look: PadLook): Box[] {
  const { rim, rimH, fine } = look;
  const box = (x0: number, y0: number, w: number, d: number, h: number, [s, t]: Pair): Box =>
    fine ? [x0, y0, c.h, w, d, h, s, t, undefined, fine] : [x0, y0, c.h, w, d, h, s, t];
  const open = SIDES.map(([dx, dy]) => world.cell(x + dx, y + dy).deco !== c.deco);
  const [n, e, s, w] = open.map((o) => (o ? rim : 0)) as [number, number, number, number];
  const out: Box[] = [box(x + w, y + n, 1 - w - e, 1 - n - s, look.h, look.top)];
  if (open[0]) out.push(box(x, y, 1, rim, rimH, look.edge));
  if (open[2]) out.push(box(x, y + 1 - rim, 1, rim, rimH, look.edge));
  if (open[3]) out.push(box(x, y + n, rim, 1 - n - s, rimH, look.edge));
  if (open[1]) out.push(box(x + 1 - rim, y + n, rim, 1 - n - s, rimH, look.edge));
  return out;
}

/** Wie die Bahn einer Rutsche über Stufen aussieht (`stairTrack`) */
export type StairLook = {
  /** die Streifen quer zur Mitte des Bogens */
  strips: readonly Strip[];
  /** je Art eines Streifens (`Strip.kind`): so dick über der Bahn, Seiten- und Oberfarbe, Fläche */
  kind: (kind: number) => { h: number; colors: Pair; fine?: Fine };
  /** der Keil unter der Bahn bis auf die Stufen (`keilBoxes`) */
  fill: KeilLook;
  /** darf die Bahn über dieses Feld (nichts darauf, kein Fels …)? Dass es nicht höher liegt als ihr Feld, prüft `stairTrack` */
  free: (c: Cell, x: number, y: number) => boolean;
};

/** Wie ein Keil unter einer Rinne aussieht: halbe Breite, Seiten- und Oberfarbe, Fläche, scheint durch (`see`) */
export type KeilLook = { half: number; colors: Pair; fine?: Fine; see?: (c: Cell) => boolean };

/**
 * Ein Keil unter einer Rinne (#352 F4, gemeinsam für alle Rutschen): je Feld, über das er läuft, ein glattes Band genau
 * längs des Bogens `curve` (`cellStrips`, halbe Breite `look.half`, an den Kanten des Felds geschnitten), oben genau
 * unter der Rinne (`zAt`, Höhe an der Stelle längs des Bogens), unten eben auf dem Boden dieses Felds (`floor`;
 * undefined: dort keiner, etwa unter einer Brücke; `Ribbon.base`). So hat er oben keine Stufe von Feld zu Feld wie ein
 * Block je Feld, und seine Seite ist je Feld eine Fläche, die unten genau auf dem Boden endet (ohne Kamm aus Streifen
 * gleicher Dicke, Rückschau zu #352 F4). Wo die Rinne auf dem Boden liegt, ist er flach (ein Stück ganz darauf fehlt).
 * Ein Stück über einem Feld außerhalb von `cells` zeichnet ein Feld aus `cells`, von dem aus es dort liegen darf (`clip`
 * wie `bandSheets`), und zwar das, das 2D zuerst zeichnet; sonst fehlt es. Je Feld von `cells` seine Stücke
 */
export function keilBoxes(
  world: World,
  curve: Curve,
  cells: readonly Point[],
  clip: (x: number, y: number, own: readonly [number, number]) => boolean,
  zAt: (s: number) => number,
  floor: (c: Cell) => number | undefined,
  look: KeilLook,
): Box[][] {
  const out: Box[][] = cells.map(() => []);
  const see = cells.map(([x, y]) => (look.see?.(world.cell(x, y)) ? ('see' as const) : undefined));
  const index = new Map(cells.map(([x, y], i) => [`${x},${y}`, i]));
  /**
   * Wer das Stück über dem Feld (x, y) zeichnet: das Feld selbst, sonst von den Feldern aus `cells`, die dort zeichnen
   * dürfen (`clip`, so weit wie `bandSheets` sucht, `REACH`), das, das 2D zuerst zeichnet (hinterste Reihe, dann von
   * links). 2D zeichnet Stücke in der Reihe ihrer Vorderkante in der Reihenfolge, in der die Felder sie bringen, und das
   * Feld bringt den Keil vor seinen Bändern: So liegt jedes Band über diesem Feld darüber, auch eins, das ein anderes
   * Feld zeichnet (sonst malte der Keil dort über die Rinne, eine weiße Zacke im Eis)
   */
  const ownerOf = (x: number, y: number): number | undefined => {
    const here = index.get(`${x},${y}`);
    if (here !== undefined) return here;
    for (let dy = -REACH; dy <= REACH; dy++)
      for (let dx = -REACH; dx <= REACH; dx++) {
        const i = index.get(`${x + dx},${y + dy}`);
        if (i !== undefined && clip(x, y, cells[i]!)) return i;
      }
    return undefined;
  };
  for (const { cell, pairs } of cellStrips(curve, -look.half, look.half, BAND_PROBE)) {
    const [x, y] = cell;
    const ground = floor(world.cell(x, y));
    if (ground === undefined) continue;
    const i = ownerOf(x, y);
    if (i === undefined) continue;
    const [ox, oy] = cells[i]!;
    const pts: number[] = [];
    let high = -Infinity;
    for (let k = 0; k + PAIR - 1 < pairs.length; k += PAIR) {
      const z = Math.max(ground, zAt(pairs[k + 4]!));
      high = Math.max(high, z);
      pts.push(
        pairs[k]! + 0.5 - ox,
        pairs[k + 1]! + 0.5 - oy,
        z,
        pairs[k + 2]! + 0.5 - ox,
        pairs[k + 3]! + 0.5 - oy,
        z,
      );
    }
    if (high - ground <= THIN) continue;
    const sheet = { pts: simplify(pts), caps: [true, true] as const, base: ground };
    out[i]!.push(sheetBox(ox, oy, 0, sheet, 0, ...look.colors, see[i], look.fine));
  }
  return out;
}

/**
 * Die Bahn einer Rutsche über Stufen je Feld von `cells` (als "x,y"; #352 F4): die Streifen genau längs des Bogens der
 * Strecke `r` (`bandSheets`), jede Ecke auf der glatten Höhe der Fahrt (`stairSlopeOf`, die Rampe über die Stufen), über
 * den Rand eines Felds nur über freien Boden (`look.free`), der nicht höher liegt als ihr Feld; darunter ein Keil (`fill`)
 * von der Bahn bis auf die Stufe unter ihm (wo sie auf der Stufe liegt, keiner). Ohne Bogen leer
 */
export function stairTrack(r: RideRoute, world: World, cells: readonly Point[], look: StairLook): Map<string, Box[]> {
  const out = new Map<string, Box[]>();
  const b = bendFor(r);
  const slope = stairSlopeOf(r, world);
  if (!b || !slope) return out;
  const h = (x: number, y: number) => world.cell(x, y).h;
  const clip = (x: number, y: number, own: readonly [number, number]) =>
    look.free(world.cell(x, y), x, y) && h(x, y) <= h(...own);
  const zAt = (s: number) => slope.at(s);
  const keil = keilBoxes(world, b.curve, cells, clip, zAt, (c) => c.h, look.fill);
  const bands = bandSheets(b.curve, look.strips, cells, clip, undefined, zAt);
  cells.forEach(([x, y], i) => {
    const boxes: Box[] = [...(keil[i] ?? [])];
    (bands[i] ?? []).forEach(({ kind, pts, caps }: Sheet) => {
      const k = look.kind(kind);
      boxes.push(sheetBox(x, y, 0, { pts, caps }, k.h, ...k.colors, undefined, k.fine));
    });
    if (boxes.length) out.set(`${x},${y}`, boxes);
  });
  return out;
}
