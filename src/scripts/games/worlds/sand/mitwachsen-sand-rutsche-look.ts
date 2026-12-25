// Die Dünenrutsche im Bild und im Ton (#217 Aufgabe 6, mitwachsen-sand-rutsche.ts), gleich für 2D und 3D – rein, ohne
// DOM und Three.js. Die feste Rutsche ist ein Ding je Feld ihrer Bahn (`duenenDeco`, am Haken `decos`): auf dem ersten
// Feld der Startplatz, eine Sandsteinplatte auf dem Gipfel der großen Düne; auf den Feldern danach die Sandrinne als feines
// Modell genau längs ihres Bogens (glatte Bänder wie die Rinne der Baumrutsche, `bandSheets`, jede Ecke auf der Höhe,
// die auch die Fahrt liest, `slideZAt`): ein Boden aus hellem, glattem Sand mit kurzen, flachen Riffeln quer darüber
// (keine Mittellinie: Die Obsidianrutsche sah aus wie eine Straße, Entwurf Teil C; keine Sprossen), zwei weiche
// Sandwälle an den Seiten, darunter Sand und außen schräge Flanken bis auf das Feld (die Rinne ist in die Düne gegraben
// und läuft unten auf einem Sandrücken aus, nicht wie ein Brett auf Blöcken); am Fuß
// das Sandkissen (`duenenkissen`, begehbar). Jedes Feld zeichnet nur sein Stück: So malt 2D die Rutsche Reihe für Reihe
// richtig, und 3D baut jedes Stück im Stück seines Felds. Die Palmblatt-Schale (Modell in
// src/data/games/worlds/sand/mitwachsen-sand-rutsche-model.ts) liegt oben auf der Platte (bis zur ersten Fahrt mit
// goldenem Rand) oder gleitet mit dem Kind und Glitzi vorn neben der Spitze die Rinne hinab (`duenenBodies`): Fortschritt nach der
// glatten Uhr (`ridePos`), Höhe aus derselben Kurve wie die Rinne, bei reduzierter Bewegung in festen Bildern (alle
// `JUMP` Felder). Hinter der Schale rieselt leise Sand (ein paar Körner in ihrer Spur, nicht bei reduzierter Bewegung).
// Ton: ein einziger, weicher gleitender Ton beim Losrutschen (G5 hinab zu C5, in der C-Pentatonik, wie Sand, der
// abwärts rauscht); alles andere ist stumm (Einsteigen, Aussteigen und Anstoßen mit Hüpfer und Herz; Sand stiebt aus dem
// Kissen, wenn die Schale oder ein Fuß es trifft).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Dünenrutsche)

import {
  DUENEN_COLORS as C,
  DUENEN_DRESS,
  SCHALE_SPARE,
  grainParts,
  schaleParts,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-rutsche-model';
import { bandProbes, bandSheets, type BandProbe, type Strip } from '../../../../lib/games/band-fine';
import { bendFor } from '../../../../lib/games/bend';
import { poseOnBend } from '../../../../lib/games/bend-pose';
import { arcAt } from '../../../../lib/games/curve';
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
import type { Scored } from '../../sfx';
import { BED, CUSHION, SLAB } from './mitwachsen-sand-rutsche-place';
import {
  DUENENRUTSCHE,
  DUENEN_SPEC,
  duenenRoute,
  slideBend,
  slideCells,
  slideZ,
  slideZAt,
} from './mitwachsen-sand-rutsche';
import { swellSurface } from './mitwachsen-sand-duene-hang';

/** Kennung des Körpers mit der Schale (`ride:` trifft das Antippen) */
export const SCHALE_ID = `ride:${DUENENRUTSCHE}`;
/** Bei reduzierter Bewegung springt die Schale alle so viele Felder weiter */
export const JUMP = 2;
/**
 * Maße der Rinne quer zu ihrem Bogen: halbe Breite des Bodens, Breite und Höhe der Sandwälle über dem Boden, Breite der
 * Flanken (Sand, der von den Wällen schräg bis auf das Feld abfällt) und Dicke ihrer Haut
 */
export const TROUGH = { half: 0.32, wall: 0.12, wallH: 0.1, flank: 0.24, skin: 0.02 } as const;
/** Außenkante der Wälle (Felder neben der Mitte des Bogens) */
const EDGE = TROUGH.half + TROUGH.wall;
/**
 * Riffeln wie Wellen im Sand: Abstände längs des Bogens (Felder, reihum, weit und ungleich, nicht wie Sprossen), so
 * breit, so halb breit quer (reihum kurz und verschieden), so weit zur Seite versetzt, so weit knickt die zweite Hälfte
 * längs des Bogens (reihum vor und zurück: eine Welle, kein gerader Strich) und so hoch über dem Boden
 */
export const RIPPLE = {
  gaps: [0.62, 0.48, 0.74, 0.55, 0.68],
  width: 0.04,
  half: [0.12, 0.08, 0.1, 0.06],
  shift: [0, 0.09, -0.1, 0.05, -0.06],
  wave: [0.05, -0.04, 0.03, -0.05],
  h: 0.006,
} as const;

type Pair = readonly [string, string];
const fineOf = (c: Pair): Fine | undefined => DUENEN_DRESS[c[0]];

/**
 * Die Rinne quer zur Mitte ihres Bogens: der Boden (Streifen 0) und beiderseits ein weicher Sandwall (Streifen 1). Keine
 * Mittellinie
 */
export const TROUGH_STRIPS: readonly Strip[] = [
  { from: -TROUGH.half, to: TROUGH.half, kind: 0 },
  { from: -EDGE, to: -TROUGH.half, kind: 1 },
  { from: TROUGH.half, to: EDGE, kind: 1 },
];
/** Beiderseits außen an den Wällen eine Flanke aus Sand (Streifen 3), darunter über die ganze Breite Sand (Streifen 4) */
const FLANK_STRIPS: readonly Strip[] = [
  { from: -EDGE - TROUGH.flank, to: -EDGE, kind: 3 },
  { from: EDGE, to: EDGE + TROUGH.flank, kind: 3 },
];
const FILL_STRIPS: readonly Strip[] = [{ from: -EDGE, to: EDGE, kind: 4 }];
/**
 * Die Riffel Nr. `n` quer über den Boden: kurz, reihum verschieden lang und zur Seite versetzt, in zwei Hälften; die
 * zweite liegt um `RIPPLE.wave` weiter (eine kleine Welle statt eines geraden Strichs)
 */
const rippleHalves = (n: number): readonly [Strip, Strip] => {
  const half = RIPPLE.half[n % RIPPLE.half.length]!;
  const shift = RIPPLE.shift[n % RIPPLE.shift.length]!;
  return [
    { from: shift - half, to: shift, kind: 2 },
    { from: shift, to: shift + half, kind: 2 },
  ];
};

/** Abstand eines Punkts (Feld-Koordinaten, Mitte eines Felds bei ganzen Zahlen) von der Mitte des Bogens */
const offCentre = (line: readonly BandProbe[], x: number, y: number) =>
  Math.min(...line.map((p) => Math.hypot(p.x - x, p.y - y)));

const troughs = new WeakMap<World, Map<string, Box[]>>();
/**
 * Die Rinne je Feld der Bahn zwischen Startplatz und Sandkissen (als "x,y"): glatte Bänder genau längs des Bogens
 * (`bandSheets`) vom Rand des Startplatzes bis an den Rand des Kissens, jede Ecke auf der Höhe der Kurve an ihrer Stelle
 * (`slideZAt`), der Boden `BED` dick, die Wälle etwas höher; quer darüber in weiten, ungleichen Abständen kurze, flache
 * Riffeln (`RIPPLE`); nur über den Feldern der Bahn (an ihren Kanten genau geschnitten). Darunter ist die Rinne ein
 * Sandrücken, kein Brett auf Blöcken: über die Breite von Boden und Wällen Sand bis knapp unter den tiefsten Punkt des
 * Bodens über dem Feld, und außen an den Wällen fällt beiderseits eine Flanke aus Sand schräg bis auf das Feld ab (sie
 * deckt die Seiten). Je Welt einmal; leer ohne Rutsche
 */
export function troughOf(world: World): Map<string, Box[]> {
  let out = troughs.get(world);
  if (out) return out;
  out = new Map();
  troughs.set(world, out);
  const path = slideCells(world);
  const laid = slideBend(world);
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
  const lane = part(a, b - a);
  const top = (s: number) => slideZAt(world, a + s);
  // Boden und Wälle (zuerst gebaut: Der Sand darunter reicht bis knapp unter den tiefsten Punkt des Bodens je Feld)
  const bed = bandSheets(lane, TROUGH_STRIPS, inner, clip, undefined, top).map((list, i) =>
    list.map(({ kind, pts, caps }): Box => {
      const [x, y] = inner[i]!;
      const [h, color] = kind ? [BED + TROUGH.wallH, C.wall] : [BED, C.bed];
      return sheetBox(x, y, -BED, { pts, caps }, h, color[0], color[1], undefined, fineOf(color));
    }),
  );
  // der Sand unter Boden und Wällen: je Feld bis knapp unter den tiefsten Punkt des Bodens über dem Feld
  bandSheets(lane, FILL_STRIPS, inner, clip).forEach((list, i) =>
    list.forEach(({ pts, caps }) => {
      const [x, y] = inner[i]!;
      const h = world.cell(x, y).h;
      const low = Math.min(...bed[i]!.map((bx) => bx[2])) + 0.04 - h;
      if (low > 0.01) push(i, sheetBox(x, y, h, { pts, caps }, low, C.fill[0], C.fill[1]));
    }),
  );
  // die Flanken: innen auf der Höhe der Wälle, außen auf dem Feld, dazwischen gerade schräg (eine dünne Haut aus Sand)
  const line = bandProbes(laid.curve);
  bandSheets(lane, FLANK_STRIPS, inner, clip, undefined, (s) => top(s) + TROUGH.wallH - TROUGH.skin).forEach(
    (list, i) =>
      list.forEach(({ pts, caps }) => {
        const [x, y] = inner[i]!;
        const ground = world.cell(x, y).h - TROUGH.skin + 0.005;
        const sloped = pts.map((v, k) => {
          if (k % 3 !== 2) return v;
          const t = (offCentre(line, x - 0.5 + pts[k - 2]!, y - 0.5 + pts[k - 1]!) - EDGE) / TROUGH.flank;
          const q = Math.max(0, Math.min(1, t));
          return Math.max(ground, v + (ground - v) * q);
        });
        push(i, sheetBox(x, y, 0, { pts: sloped, caps }, TROUGH.skin, C.wall[0], C.wall[1]));
      }),
  );
  bed.forEach((list, i) => list.forEach((bx) => push(i, bx)));
  // Riffeln quer über den Boden wie Wellen im Sand, kurz und flach, in weiten, ungleichen Abständen (keine Mittellinie)
  let n = 0;
  for (let s = a + 0.2; s + RIPPLE.width + 0.05 < b; s += RIPPLE.gaps[n++ % RIPPLE.gaps.length]!) {
    const wave = RIPPLE.wave[n % RIPPLE.wave.length]!;
    rippleHalves(n).forEach((strip, j) => {
      const at = s + (j ? Math.max(0, wave) : Math.max(0, -wave));
      bandSheets(part(at, RIPPLE.width), [strip], inner, clip, undefined, (t) => slideZAt(world, at + t)).forEach(
        (list, i) =>
          list.forEach(({ pts, caps }) => {
            const [x, y] = inner[i]!;
            push(i, sheetBox(x, y, 0, { pts, caps }, RIPPLE.h, C.ripple[0], C.ripple[1]));
          }),
      );
    });
  }
  return out;
}

/** Startplatz auf dem Gipfel: eine Sandsteinplatte über fast das ganze Feld, ringsum ein schmaler Rand aus Sand */
function startBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const stone: Fine = {};
  return [
    [x + 0.06, y + 0.06, h, 0.88, 0.88, SLAB, C.slab[0], C.slab[1], undefined, stone],
    [x + 0.16, y + 0.16, h + SLAB, 0.68, 0.68, 0.01, C.slab[1], C.slab[1]],
  ];
}

/** Sandkissen am Fuß: ein flacher, weicher Haufen hellen Sands (nichts Festes), zwei gekreuzte Lagen und ein Hügelchen */
function cushionBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [side, top] = C.cushion;
  return [
    [x + 0.06, y + 0.14, h, 0.88, 0.72, CUSHION * 0.6, side, top],
    [x + 0.14, y + 0.06, h, 0.72, 0.88, CUSHION * 0.6, side, top],
    [x + 0.22, y + 0.22, h + CUSHION * 0.6, 0.56, 0.56, CUSHION * 0.4, side, top],
  ];
}

/**
 * Platte der Treppe auf der Rückseite der großen Düne: zwei flache Platten nebeneinander, dazwischen eine Fuge aus Sand
 * (begehbar, man steigt darüber zum Startplatz). Auf dem weichen Hang (`swell`, #217 Review B) liegt jede Platte waagrecht
 * knapp über dem höchsten Punkt des Hangs unter ihr (`stairPlate`) und reicht hinab bis unter seinen tiefsten: Stufen aus
 * dunklem Sandstein (`DUENEN_COLORS.stair`, mindestens 3 : 1 gegen den Sand der Düne), die man den Hügel hinauf sieht
 */
function stairBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  if (c.swell === undefined)
    return STAIR_PLATES.map(([u, v, w, d]): Box => [x + u, y + v, c.h, w, d, STAIR_THIN, ...C.stair, undefined, STONE]);
  const s = swellSurface(world, x, y);
  return STAIR_PLATES.map(([u, v, w, d]): Box => {
    const [low, top] = stairPlate(s, u, v, w, d);
    return [x + u, y + v, low, w, d, top - low, ...C.stair, undefined, STONE];
  });
}
/** Lage der beiden Platten einer Stufe im Feld: u, v, Breite, Tiefe */
export const STAIR_PLATES = [
  [0.08, 0.1, 0.4, 0.8],
  [0.52, 0.1, 0.4, 0.8],
] as const;
const STONE: Fine = {};
/**
 * Unterkante und Oberseite einer Platte (u, v, w, d) auf dem Hang `s` (3 × 3 Punkte, `swellSurface`): oben knapp über
 * dem höchsten Punkt der Viertel, die sie berührt, unten am tiefsten. Jede Fläche eines Viertels (2D wie 3D, wie auch
 * immer geteilt) liegt zwischen ihren Ecken, so sinkt keine Platte ein und keine schwebt
 */
export function stairPlate(s: readonly number[], u: number, v: number, w: number, d: number): [number, number] {
  const span = (a: number, n: number) => [Math.floor(a * 2), Math.floor((a + n) * 2 - 1e-9) + 1] as const;
  const [[i0, i1], [j0, j1]] = [span(u, w), span(v, d)];
  const z: number[] = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) z.push(s[j * 3 + i]!);
  return [Math.min(...z) - STAIR_THIN, Math.max(...z) + STAIR_THIN];
}
/** So dick ist eine Platte der Treppe */
const STAIR_THIN = 0.05;

const cache = new WeakMap<World, Map<string, readonly Box[] | null>>();
/**
 * Die feste Rutsche an einem Feld ihrer Bahn, schon in Zeichenreihenfolge (`sortBoxes`), je Welt und Feld gemerkt:
 * Startplatz, Rinne oder Sandkissen; sonst null
 */
export function duenenBoxes(world: World, c: Cell, x: number, y: number): readonly Box[] | null {
  if (c.deco === 'duenenstufe') return stairBoxes(world, c, x, y);
  if (c.deco !== 'duenenrutsche' && c.deco !== 'duenenkissen') return null;
  let seen = cache.get(world);
  if (!seen) cache.set(world, (seen = new Map<string, readonly Box[] | null>()));
  const k = `${x},${y}`;
  if (seen.has(k)) return seen.get(k)!;
  let out: readonly Box[] | null = null;
  if (slideCells(world).length > 2) {
    if (c.deco === 'duenenkissen') out = cushionBoxes(c, x, y);
    else if (c.note === 0) out = startBoxes(c, x, y);
    else out = sortBoxes(troughOf(world).get(k) ?? []);
  }
  seen.set(k, out);
  return out;
}

/** Die feste Rutsche als Ding der Wüste (`View2D.decos`, `View3D.decos`): in 2D und 3D dieselben Quader */
export const duenenDeco: DrawDeco = (world, c, x, y) => duenenBoxes(world, c, x, y);
/** Dinge der Rutsche (mit der Treppe auf der Rückseite der Düne) */
export const DUENEN_DECOS = ['duenenrutsche', 'duenenkissen', 'duenenstufe'] as const;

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
 * Punkt bei Fortschritt `p` auf der Bahn: genau auf ihrem Bogen (`poseOnBend`), die Höhe aus der Kurve der Rinne, mit
 * stufenlosem Kurs und Blickrichtung die Rinne hinab
 */
export function schaleAt(world: World, p: number): { x: number; y: number; z: number; yaw: number; dir: Dir } {
  const r = duenenRoute(world);
  const b = r && bendFor(r);
  const path = slideCells(world);
  const q = Math.max(0, Math.min(path.length - 1, p));
  if (!b) return { x: path[0]?.[0] ?? 0, y: path[0]?.[1] ?? 0, z: slideZ(world, q), yaw: 0, dir: 's' };
  const pose = poseOnBend(b, q);
  return { x: pose.x, y: pose.y, z: slideZ(world, q), yaw: pose.yaw, dir: pose.dir };
}

/** So viele Körner rieseln hinter der Schale; so weit (Felder längs des Bogens) liegen sie auseinander */
export const GRAINS = { count: 5, gap: 0.22 } as const;

/**
 * Körner, die hinter der Schale in ihrer Spur rieseln (unterwegs, nicht bei reduzierter Bewegung): je eins weiter hinten,
 * leicht zur Seite versetzt, sie hüpfen sacht auf dem Boden der Rinne (nach der Zeit, nie im Takt der Regeln); hinten
 * werden es weniger, wo die Schale gerade losgerutscht ist
 */
function grainBodies(world: World, p: number, at: RideAt): RideBody[] {
  const laid = slideBend(world);
  const r = duenenRoute(world);
  const b = r && bendFor(r);
  if (!laid || !b) return [];
  const s0 = arcAt(laid.arcs, Math.max(0, Math.min(laid.arcs.length - 1, p)));
  const out: RideBody[] = [];
  for (let k = 1; k <= GRAINS.count; k++) {
    const s = s0 - 0.3 - k * GRAINS.gap;
    if (s < 0.6) break;
    const c = laid.curve.at(s);
    const side = (k % 2 ? 1 : -1) * (0.1 + 0.04 * k);
    const hop = 0.05 * Math.abs(Math.sin(at.now / 170 + k * 1.7));
    const color = C.grain[k % C.grain.length]!;
    out.push({
      id: `${DUENENRUTSCHE}:korn:${k}`,
      key: `${DUENENRUTSCHE}:korn:${color}`,
      x: c.x - Math.sin(c.yaw) * side,
      y: c.y + Math.cos(c.yaw) * side,
      z: slideZAt(world, s) + 0.01 + hop,
      dir: 's',
      parts: model(`korn:${color}`, () => grainParts(color)),
      foot: 0,
    });
  }
  return out;
}

/**
 * Die Schale im Bild, solange die Figur in der Wüste ist oder rutscht: oben auf der Platte (bis zur ersten Fahrt mit
 * goldenem Rand) oder unterwegs mit dem Kind darin und Glitzis Platz neben ihm, dahinter rieselnder Sand. Leer ohne
 * Rutsche
 */
export function duenenBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = duenenRoute(world);
  if (!r) return [];
  const ride = state.ride?.id === DUENENRUTSCHE ? state.ride : undefined;
  if (!ride && (world.realm(state.player.x, state.player.y) !== 'sand' || !parked(DUENEN_SPEC, r, state, world)))
    return [];
  if (!ride) return [schaleBody(state, world, r.path, 0)];
  let p = ridePos(ride, at);
  if (at.reduced && p < r.path.length - 1) p = Math.floor(ride.pos / JUMP) * JUMP;
  return [
    schaleBody(state, world, r.path, p, ride, at.reduced),
    // rieselnder Sand nur, solange sie gleitet (nicht beim Einsteigen und Aussteigen)
    ...(ride.phase === 'go' && !at.reduced && !at.calm ? grainBodies(world, p, at) : []),
  ];
}

/**
 * Die Schale bei Fortschritt `p`: leer oben auf der Platte (die Rinne hinab, bis zur ersten Fahrt mit goldenem Rand) oder
 * mit dem Kind (`ride`) unterwegs in Fahrtrichtung, stufenlos (nicht bei reduzierter Bewegung), mit Glitzis Platz
 */
function schaleBody(
  state: State,
  world: World,
  path: readonly Point[],
  p: number,
  ride?: NonNullable<State['ride']>,
  reduced = false,
): RideBody {
  const { yaw, dir, ...spot } = schaleAt(world, p);
  const look = { gold: !ride && !state.ride && !ridden(state.packs, DUENENRUTSCHE), rider: !!ride };
  const k = `${SCHALE_ID}:${+look.gold}${+look.rider}`;
  const pillion = !!ride && state.animals.some((a) => a.aboard); // Glitzi neben dem Kind in der Schale
  return {
    id: SCHALE_ID,
    key: k,
    ...spot,
    dir: ride ? dir : downDir(path),
    ...(ride && !reduced && { yaw }),
    parts: model(k, () => schaleParts(look)),
    foot: 0,
    // mit dem Kind: 2D führt die Kamera mit ihm vom Gipfel bis in den Sand (`rise`), ohne Sprung an den Stufen der Düne
    ...(ride && { seat: true as const, rise: true as const, ...(pillion && { spare: SCHALE_SPARE }) }),
  };
}

// ---------- Ton ----------

const [G5, , C5] = DUENEN_SPEC.signal as readonly [number, number, number];
/** Der einzige Ton der Rutsche: beim Losrutschen ein weicher, gleitender Ton von G5 hinab zu C5, wie rauschender Sand */
export const SWOOSH: readonly Scored[] = [[G5, 1.1, 'sine', 0.03, C5 / G5, 0]];
/** Sand stiebt aus dem Kissen, wenn die Schale darauf aufsetzt oder ein Fuß es trifft */
const PUFF = [C.grain[0], C.grain[1], C.cushion[1]] as const;

/** Bild und Ton zu einem Ereignis der Dünenrutsche (ein anderes Fahrzeug: undefined); nur beim Losrutschen ein Ton */
export function duenenFx(e: RideEvent): RideFx | undefined {
  if (e.id !== DUENENRUTSCHE) return undefined;
  switch (e.what) {
    case 'board': // in die Schale gesetzt: ein Hüpfer und ein Herz, still
      return { score: [], who: 'player', heart: true };
    case 'go': // los geht's: der einzige Ton
      return { score: SWOOSH };
    case 'arrive': // auf dem Sandkissen (die Schale setzt auf, oder unten tritt jemand darauf): Sand stiebt, still
      return { score: [], burst: PUFF };
    case 'alight':
    case 'nudge': // angestoßen (oben ein gehaltener Pfeil, unten gegen die Rinne): ein Hüpfer, ein Herz, still
      return { score: [], who: 'player', heart: true };
    case 'wave':
      return { score: [], who: 'player' };
    default:
      return { score: [] };
  }
}
