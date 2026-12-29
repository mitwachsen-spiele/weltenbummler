// Das Bild einer Rutsche auf dem gemeinsamen Weg (mitwachsen-ride-slide.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js, für Pakete (#298 PZ8, aus der Muschelrutsche der Wasserwelt gezogen, #235 W7, damit die Hutrutsche des
// Pilzwalds sie ohne Kopie nutzt). Zwei Stücke, die jede Rutsche nur mit ihren Maßen, Farben und Modellen füllt:
// - `slideTrough`: die Rinne als feines Modell genau längs ihres Bogens (glatte Bänder, `bandSheets`, jede Ecke auf der
//   Höhe, die auch die Fahrt liest): ein Boden aus Platten im Wechsel zweier Farben mit schmalen Fugen, zwei Ränder,
//   darunter auf jedem festen Feld ein schlichter Block bis auf das Feld (Sims aus Fels, Rücken aus Moos). Wo das Feld
//   unter ihr nicht fest ist, ist sie eine Brücke (kein Block darunter). Auf Wunsch scheint sie vor der Figur durch (`see`).
// - `slideBoat`: das Fahrzeug der Rutsche (Schale, Blatt) im Bild: oben am Startplatz (bis zur ersten Fahrt mit goldenem
//   Rand) oder mit dem Kind unterwegs und dem Platz für Glitzi (`spare`); Fortschritt nach der glatten Uhr (`ridePos`),
//   Höhe aus derselben Kurve wie die Rinne, bei reduzierter Bewegung in festen Bildern (alle `jump` Felder).
// Die Dünenrutsche der Wüste hat eine eigene Rinne (in die Düne gegraben), fährt ihre Schale aber hiermit.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wasserwelt“, Muschelrutsche, und „Der Pilzwald“, Hutrutsche)

import { bandSheets, type Strip } from '../../lib/games/band-fine';
import type { Dir, Fine, Part } from '../../lib/games/front';
import { ridePos } from '../../lib/games/glide-clock';
import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { RideId, RideSpec } from '../../data/games/mitwachsen-rides';
import type { Cell } from './mitwachsen-cell';
import { parked } from './mitwachsen-ride-kit';
import { ridden } from './mitwachsen-ride-save';
import type { SlideRun } from './mitwachsen-ride-slide';
import type { RideAt, RideBody, Spare } from './mitwachsen-ride-view';
import type { State } from './mitwachsen-state';
import { sheetBox } from './mitwachsen-sheet';
import type { Box } from './mitwachsen-view';
import type { World } from './mitwachsen-world';

/** Seiten- und Oberfarbe */
type Pair = readonly [string, string];

/** Wie eine Rinne aussieht: Maße quer und längs zu ihrem Bogen, Farben, Flächen */
export type TroughLook = {
  /** halbe Breite des Bodens, Breite und Höhe der Ränder */
  trough: { readonly half: number; readonly lip: number; readonly lipH: number };
  /** Platten längs des Bogens: so lang, dazwischen eine so breite Fuge */
  plate: { readonly length: number; readonly gap: number };
  /** so dick ist der Boden der Rinne */
  bed: number;
  /**
   * Block unter der Rinne: so weit tritt er je Seite hinter den Boden der Rinne in seinem Feld zurück, bis zu so viel
   * mehr, wo sie schräg läuft (45°), und so schmal (halbe Breite) wird er höchstens
   */
  ledge: { readonly inset: number; readonly slant: number; readonly min: number };
  /** Platten im Wechsel, Ränder, Block darunter */
  colors: { plate: Pair; plateLight: Pair; lip: Pair; ledge: Pair };
  /** Flächen der Rinne (Platten und Ränder) und des Blocks darunter */
  fine: { trough: Fine; ledge: Fine };
  /** Scheint die Rinne über diesem Feld samt Block darunter vor Figur und Tieren durch (`see`)? Ohne: nirgends */
  see?: (c: Cell) => boolean;
};

/**
 * Die Rinne je Feld der Bahn zwischen Startplatz und Landeplatz (als "x,y"), je Welt einmal gemerkt; leer ohne Rutsche:
 * glatte Bänder genau längs des Bogens vom Rand des Startplatzes bis an den Rand des Landeplatzes, jede Ecke auf der Höhe
 * der Kurve an ihrer Stelle (`run.zAt`): Platten im Wechsel zweier Farben, `bed` dick, mit Fugen; die Ränder etwas höher;
 * auf jedem festen Feld darunter ein Block vom Feld bis knapp unter den tiefsten Punkt des Bodens über dem Feld (ein
 * Quader je Feld statt eines Bands längs des Bogens: in 3D weit billiger), so groß wie der Boden der Rinne in diesem
 * Feld, damit er auch in Kurven unter ihr bleibt; läuft sie dort schräg, schrumpft er zur Mitte (sein Grundriss ist
 * gerade, der Bogen nicht). Auf einem Feld, das nicht fest ist, ist sie eine Brücke (kein Block). Nur über den Feldern
 * der Bahn (an ihren Kanten genau geschnitten)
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
    const low = inner.map(() => Infinity);
    // Grundriss des Bodens je Feld [x0, y0, x1, y1]: Darunter liegt der Block
    const foot = inner.map((): [number, number, number, number] => [Infinity, Infinity, -Infinity, -Infinity]);
    // die Platten, im Wechsel
    let n = 0;
    for (let s = a; s < b - 0.02; s += plate.length + plate.gap, n++) {
      const len = Math.min(plate.length, b - s);
      const [side, top] = n % 2 ? colors.plateLight : colors.plate;
      bandSheets(part(s, len), floor, inner, clip, undefined, (t) => zAt(s + t)).forEach((list, i) =>
        list.forEach(({ pts, caps }) => {
          const [x, y] = inner[i]!;
          const box = sheetBox(x, y, -bed, { pts, caps }, bed, side, top, see[i], fine.trough);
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
    bandSheets(part(a, b - a), lips, inner, clip, undefined, (s) => zAt(a + s)).forEach((list, i) =>
      list.forEach(({ pts, caps }) => {
        const [x, y] = inner[i]!;
        const box = sheetBox(x, y, -bed, { pts, caps }, bed + trough.lipH, ...colors.lip, see[i], fine.trough);
        low[i] = Math.min(low[i]!, box[2]);
        push(i, box);
      }),
    );
    // der Block unter der Rinne, nur auf festen Feldern (sonst ist sie dort eine Brücke)
    inner.forEach(([x, y], i) => {
      const c = world.cell(x, y);
      if (!c.solid) return;
      const up = low[i]! + 0.04 - c.h;
      const [x0, y0, x1, y1] = foot[i]!;
      if (!(up > 0.01 && up < 20 && x1 > x0 && y1 > y0)) return;
      const slant = Math.abs(Math.sin(2 * laid.curve.at(laid.arcs[i + 1] ?? a).yaw)) * ledge.slant;
      const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
      const hw = Math.max(ledge.min, (x1 - x0) / 2 - ledge.inset - slant);
      const hd = Math.max(ledge.min, (y1 - y0) / 2 - ledge.inset - slant);
      push(i, [cx - hw, cy - hd, c.h, 2 * hw, 2 * hd, up, ...colors.ledge, see[i], fine.ledge]);
    });
    return made;
  };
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
