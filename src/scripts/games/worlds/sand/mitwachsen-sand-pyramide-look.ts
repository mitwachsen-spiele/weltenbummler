// Pyramide außen im Bild (#217 Aufgabe 11, Regeln in mitwachsen-sand-fackeln.ts), gleich für 2D und 3D – rein, ohne DOM
// und Three.js. Entwurf Teil D „Die Pyramide, Stufe 1“:
// - Die große Stufenpyramide: je Fußfeld eine Säule bis zu ihrer Stufe (sechs Stufen zu 1,8 Blöcken), oben der
//   Deckstein in Vanille, glatt, ohne Kanten je Feld, ohne Türme, Streifen oder Muster (`pyramidBoxes`). Laub-Art
//   (`see`): Wo sie im Bild vor der Figur, einem Tier oder einem Fahrzeug steht (je nach Lage des Sandtors steht sie
//   auch vorn zur Kamera), wird sie durchscheinend, in 2D wie die Dünen (`View2D.crowns`, je Reihe als großes Ding
//   `View2D.wide`, so ragt sie auch von unter dem Bild hinein) und in 3D durch den Durchblick des Shaders. Sie kommt als
//   Ganzes aus dem Nebel (`View2D.landmarks`).
// - Die schlafende Tür in der Rückwand der Türnische: ein Steinflügel aus zwei Hälften (seit Aufgabe 11c hoch, mit goldenem
//   Rahmen, im Eingang: mitwachsen-sand-eingang-look.ts), darauf die Sonne mit geschlossenen Augen und darunter der Skarabäus, der langsam atmet, heller und wieder dunkler
//   (`doorBodies`); wach (#234 P2) mit offenen Augen und in Aktionsgold, seit #255 K1 dazu der weiße Wach-Stern über der
//   Sonne (mitwachsen-inside-stern.ts, an jeder wachen Tür gleich). Bei reduzierter Bewegung leuchtet er gleichmäßig.
// Feuerschalen: mitwachsen-sand-feuer-look.ts; Sturmglocke: mitwachsen-sand-sturm-look.ts. Hier dazu die Helfer für
// Körper in Feldern der Karte (`mp`, `body`, `twinkle`), die beide nutzen. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramide außen)

import type { Fine, Part } from '../../../../lib/games/front';
import { ACTION_GOLD } from '../../../../data/games/mitwachsen';
import { PYRAMIDE as P, PYRAMIDE_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand-pyramide';
import type { Cell } from '../../mitwachsen-cell';
import { stillFire } from '../../mitwachsen-fire';
import { starStep, sternParts } from '../../mitwachsen-inside-stern';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { sortBoxes } from '../../mitwachsen-row';
import { CHUNK } from '../../../../lib/games/chunks';
import type { State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { doorStage, pyramidOf, type Pyramid } from './mitwachsen-sand-fackeln';
import { LANDING, entranceOf } from './mitwachsen-sand-eingang-look';
import { headCells } from './mitwachsen-sand-katzen-look';

const key = (x: number, y: number) => `${x},${y}`;
/**
 * Glatter Sandstein: keine helle Kante je Feld (sonst sähe man das Raster), kein echter Schatten (die Schattenkarte
 * kostete in 3D ein Drittel der Bildrate; die Sonne steht vorn, ihr Schatten fiele nur auf die Sandberge dahinter)
 */
const GLATT: Fine = { plain: true, noShadow: true };
/** Was nur Luft und Bild ist (Bänder, Haube, Funken): ohne Schatten */
export const LUFT: Fine = { noShadow: true };
/** Was weich leuchtet (Deckstein, Funkeln, der wache Skarabäus) */
export const GLANZ: Fine = { halo: true, noShadow: true };
/** Wert zwischen 0 und 1 */
export const clamp = (v: number) => Math.max(0, Math.min(1, v));

/* ---------- Pyramide und Tür (feste Quader) ---------- */

/** Stufe eines Fußfelds mit Abstand `d` zum Rand (0 außen) */
export const stepOf = (d: number) => Math.min(P.steps - 1, Math.floor(d / P.wide));
/** Oberkante der Stufe über dem Sand */
export const stepTop = (d: number) => (stepOf(d) + 1) * P.tall;
/** Höhe der Pyramide samt Deckstein über dem Sand */
export const PEAK = P.steps * P.tall + P.cap;

/**
 * Quader eines Fußfelds der Pyramide (x, y) in dieser Welt: die Säule bis zu seiner Stufe; die vier Felder in der Mitte
 * mit dem Deckstein. Leer ohne Pyramide und auf den Feldern, die seit Aufgabe 11c der Eingang baut (Vorhalle, Fassade,
 * Tür mit dem Steinflügel: mitwachsen-sand-eingang-look.ts)
 */
export function pyramidBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const pyr = pyramidOf(world);
  const d = pyr?.cells.get(key(x, y));
  if (!pyr || d === undefined) return [];
  // seit Aufgabe 11c bauen Vorhalle, Fassade und Tür den Eingang (mitwachsen-sand-eingang-look.ts), je Reihe bzw. Feld
  if (entranceOf(world)?.replaced.has(key(x, y))) return [];
  const top = stepTop(d);
  const [side, up] = C.steps[stepOf(d)]!;
  const out: Box[] = [[x, y, c.h, 1, 1, top, side, up, 'see', GLATT]];
  if (d >= P.wide * P.steps - 1) out.push(...capBoxes(pyr, x, y, c.h + top));
  return out;
}

/** Der Deckstein auf einem der vier Felder in der Mitte: ein Würfel, zur Mitte hin die Spitze */
function capBoxes(pyr: Pyramid, x: number, y: number, z: number): Box[] {
  const [cx, cy] = pyr.centre; // Mitte der Pyramide (zwischen den vier Feldern)
  const ix = x + 0.5 < cx + 0.5 ? x + 0.5 : x; // die halbe Spitze liegt an der Ecke zur Mitte
  const iy = y + 0.5 < cy + 0.5 ? y + 0.5 : y;
  return [
    [x, y, z, 1, 1, P.cap * 0.6, C.cap[0], C.cap[1], 'see', GLATT],
    [ix, iy, z + P.cap * 0.6, 0.5, 0.5, P.cap * 0.4, C.cap[0], C.cap[1], 'see', GLANZ],
  ];
}

/** Felder gierig zu Rechtecken [x, y, Breite, Tiefe]: je Reihe der längste Lauf, dann so viele Reihen, wie er ganz frei ist */
export function rectsOf(cells: readonly (readonly [number, number])[]): [number, number, number, number][] {
  const free = new Set(cells.map((p) => key(...p)));
  const out: [number, number, number, number][] = [];
  const row = (x: number, y: number, w: number) =>
    Array.from({ length: w }, (_, i) => free.has(key(x + i, y))).every(Boolean);
  for (const [x, y] of [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0])) {
    if (!free.has(key(x, y))) continue;
    let w = 1;
    while (free.has(key(x + w, y))) w++;
    let d = 1;
    while (row(x, y + d, w)) d++;
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) free.delete(key(x + i, y + j));
    out.push([x, y, w, d]);
  }
  return out;
}

const slabs = new WeakMap<World, ReadonlyMap<string, readonly Box[]>>();
/**
 * Die Pyramide für 3D in wenigen großen Platten statt einer Säule je Feld (Bildrate: keine inneren Flächen): je Stück
 * der 3D-Ansicht (`CHUNK` × `CHUNK` Felder) und Stufe die Felder, die mindestens so hoch sind, gierig zu Rechtecken
 * zusammengefasst; jede Stufe eine Platte von 1,8 Blöcken auf der darunter. Die Felder der Tür (Steinflügel) und des
 * Decksteins wie in 2D. Je Platte das Feld ihrer Ecke (`x`, `y` am kleinsten); je Welt einmal gerechnet
 */
function slabsOf(world: World): ReadonlyMap<string, readonly Box[]> {
  let out = slabs.get(world);
  if (out) return out;
  const pyr = pyramidOf(world);
  const map = new Map<string, Box[]>();
  const add = (x: number, y: number, b: Box) => map.set(key(x, y), [...(map.get(key(x, y)) ?? []), b]);
  // der Eingang (Aufgabe 11c): seine Quader je Feld ihrer Mitte, die Felder, die er ersetzt, ohne eigene Platten
  const entrance = entranceOf(world);
  for (const [k, boxes] of entrance?.cells ?? []) for (const b of boxes) map.set(k, [...(map.get(k) ?? []), b]);
  const chunks = new Map<string, [number, number][]>();
  for (const k of pyr?.cells.keys() ?? []) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    if (entrance?.replaced.has(k)) continue;
    const c = `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`;
    chunks.set(c, [...(chunks.get(c) ?? []), [x, y]]);
    if ((pyr?.cells.get(k) ?? 0) >= P.wide * P.steps - 1)
      for (const b of capBoxes(pyr!, x, y, world.cell(x, y).h + P.steps * P.tall)) add(x, y, b);
  }
  for (const cells of chunks.values())
    for (let k = 0; k < P.steps; k++) {
      const [side, up] = C.steps[k]!;
      const high = cells.filter((p) => stepOf(pyr!.cells.get(key(...p))!) >= k);
      for (const [x, y, w, d] of rectsOf(high))
        add(x, y, [x, y, world.cell(x, y).h + k * P.tall, w, d, P.tall, side, up, 'see', GLATT]);
    }
  slabs.set(world, (out = map));
  return out;
}

/** Quader der Pyramide in 3D auf dem Feld (x, y): die Platten, deren Ecke hier liegt (`slabsOf`), sonst keine */
export const pyramidBoxes3d = (world: World, x: number, y: number): readonly Box[] =>
  slabsOf(world).get(key(x, y)) ?? [];

const rows = new WeakMap<World, { anchors: (readonly [number, number])[]; boxes: Map<string, Box[]> }>();
/** Die Pyramide je Reihe der Karte (2D zeichnet jede Reihe als ein großes Ding, `View2D.wide`), je Welt einmal */
function rowsOf(world: World) {
  let out = rows.get(world);
  if (out) return out;
  const pyr = pyramidOf(world);
  const byRow = new Map<number, [number, number][]>();
  for (const k of pyr?.cells.keys() ?? []) {
    const [x, y] = k.split(',').map(Number) as [number, number];
    byRow.set(y, [...(byRow.get(y) ?? []), [x, y]]);
  }
  out = { anchors: [], boxes: new Map() };
  const entrance = entranceOf(world)?.rows; // der Eingang (Aufgabe 11c) je Reihe, auch vor der Pyramide
  for (const y of new Set([...byRow.keys(), ...(entrance?.keys() ?? [])])) {
    const cells = (byRow.get(y) ?? []).sort((a, b) => a[0] - b[0]);
    const more = entrance?.get(y) ?? [];
    const x = cells[0]?.[0] ?? Math.floor(Math.min(...more.map((b) => b[0])));
    out.anchors.push([x, y]);
    const own = cells.flatMap(([cx]) => pyramidBoxes(world, world.cell(cx, y), cx, y));
    out.boxes.set(key(x, y), sortBoxes([...own, ...more]));
  }
  rows.set(world, out);
  return out;
}

/** Die Pyramide als große Dinge je Reihe (`View2D.wide`): Anker je Reihe und ihre Quader, sortiert */
export const PYRAMID_WIDE = {
  at: (world: World): readonly (readonly [number, number])[] => rowsOf(world).anchors,
  draw: (world: World, x: number, y: number): readonly Box[] | null => rowsOf(world).boxes.get(key(x, y)) ?? null,
};

const marks = new WeakMap<World, readonly (readonly (readonly [number, number])[])[]>();
/**
 * Wahrzeichen (`View2D.landmarks`): Die Pyramide kommt mit ihrem ersten bekannten Feld ganz aus dem Nebel, seit Aufgabe
 * 11c samt Eingang (Treppe, Sockel, Platte) und den Feldern, auf denen die Köpfe der Katzen stehen
 */
export function pyramidLandmarks(world: World): readonly (readonly (readonly [number, number])[])[] {
  let out = marks.get(world);
  if (!out) {
    const keys = new Set(pyramidOf(world)?.cells.keys());
    // jedes Feld, über dem ein Stück des Eingangs liegt (Mitte je Reihe)
    for (const b of entranceOf(world)?.pieces ?? [])
      keys.add(key(Math.floor(b[0] + b[3] / 2), Math.floor(b[1] + b[4] / 2)));
    for (const p of headCells(world)) keys.add(key(...p));
    const cells = [...keys].map((k) => k.split(',').map(Number) as [number, number]);
    marks.set(world, (out = cells.length ? [cells] : []));
  }
  return out;
}

/* ---------- Körper ---------- */

/** Teil in Feldern der Karte relativ zum Anker eines Körpers mit Blick `n` (rechts = +x, vorn = −y) */
export const mp = (
  x0: number,
  y0: number,
  z: number,
  w: number,
  d: number,
  h: number,
  side: string,
  top: string | null = side,
  fine?: Fine,
): Part => [-(y0 + d), x0, z, d, w, h, side, top, undefined, fine];

/** Ein Körper, dessen Teile in Feldern der Karte relativ zu (x, y) liegen (Blick `n`, Mitte bei x + 0,5) */
export const body = (
  id: string,
  bodyKey: string,
  x: number,
  y: number,
  z: number,
  parts: readonly Part[],
  more: Partial<RideBody> = {},
): RideBody => ({ id, key: bodyKey, x: x - 0.5, y: y - 0.5, z, dir: 'n', parts, foot: 0, ...more });

/** Ein Funkeln (Glitzi, Glanz): ein Würfelchen, das weich leuchtet */
export const twinkle = (color: string, s = 0.09): Part[] => [mp(-s / 2, -s / 2, 0, s, s, s, color, color, GLANZ)];

/* ---------- Die schlafende Tür ---------- */

/** So viel höher als bis Aufgabe 11c sitzen Sonne und Skarabäus auf dem hohen Flügel (über dem Absatz) */
const DOOR_LIFT = 0.42;

/** Stufe des Atmens (0 … 3: dunkel, mittel, hell, mittel), still immer die mittlere */
const breathAt = (now: number, still: boolean) =>
  still ? 1 : [0, 1, 2, 1][Math.floor(now / (P.door.breath / 4)) % 4]!;

/**
 * Sonne und Skarabäus auf dem Steinflügel (Teile in Feldern der Karte relativ zur Mitte der Tür am Flügel): die Sonne
 * als runde Scheibe mit geschlossenen Augen, darunter der Skarabäus; wach mit offenen Augen und in Aktionsgold
 */
export function doorParts(face: readonly [number, number], awake: boolean, breath: number): Part[] {
  const [fx, fy] = face;
  // flach auf dem Flügel: quer `a` (in Feldern), hoch z, `t` vor dem Flügel
  const flat = (
    a: number,
    w: number,
    z: number,
    h: number,
    t: number,
    depth: number,
    color: string,
    fine?: Fine,
  ): Part =>
    fx
      ? mp(fx > 0 ? t : -t - depth, a, z, depth, w, h, color, color, fine)
      : mp(a, fy > 0 ? t : -t - depth, z, w, depth, h, color, color, fine);
  const r = P.door.sun;
  const sun = awake ? C.sun[1] : C.sun[0];
  const zs = 1.15;
  const out: Part[] = [
    flat(-r, 2 * r, zs - r * 0.7, r * 1.4, 0, 0.04, sun),
    flat(-r * 0.7, r * 1.4, zs - r, r * 2, 0, 0.04, sun),
  ];
  // Strahlen: vier kurze Striche in Vanille
  out.push(
    flat(-0.03, 0.06, zs + r + 0.04, 0.12, 0, 0.03, C.cap[1]),
    flat(-0.03, 0.06, zs - r - 0.16, 0.12, 0, 0.03, C.cap[1]),
    flat(r + 0.04, 0.12, zs - 0.03, 0.06, 0, 0.03, C.cap[1]),
    flat(-r - 0.16, 0.12, zs - 0.03, 0.06, 0, 0.03, C.cap[1]),
  );
  // Augen: geschlossen zwei flache Striche, wach zwei runde Punkte
  for (const side of [-1, 1]) {
    const ex = side * r * 0.42;
    out.push(
      awake
        ? flat(ex - 0.04, 0.08, zs + 0.02, 0.08, 0.04, 0.02, C.lid)
        : flat(ex - 0.07, 0.14, zs + 0.03, 0.03, 0.04, 0.02, C.lid),
    );
  }
  // der Skarabäus darunter: rund, ohne Zangen, atmet
  const tone = awake ? ACTION_GOLD : C.scarab[Math.min(2, breath)]!;
  const zb = 0.45;
  out.push(
    flat(-0.19, 0.38, zb - 0.13, 0.26, 0, 0.06, tone, awake ? GLANZ : undefined),
    flat(-0.13, 0.26, zb - 0.21, 0.42, 0, 0.06, tone, awake ? GLANZ : undefined),
    flat(-0.012, 0.024, zb - 0.18, 0.36, 0.06, 0.01, C.lid), // die Naht zwischen den Flügeldecken
    flat(-0.08, 0.16, zb + 0.21, 0.1, 0, 0.05, C.lid), // der Kopf
  );
  return out;
}

/** Die Tür je Bild: Sonne und Skarabäus auf dem Steinflügel (der Skarabäus atmet; still leuchtet er gleichmäßig) */
export function doorBodies(state: State, world: World, at: RideAt): RideBody[] {
  const pyr = pyramidOf(world);
  const [a, b] = pyr?.door ?? [];
  if (!pyr || !a || !b) return [];
  const awake = doorStage(state.packs, state.age) === 'wach';
  const breath = awake ? 1 : breathAt(at.now, stillFire(at));
  const [fx, fy] = pyr.face;
  // Mitte zwischen den beiden Feldern der Tür, an der Vorderseite des Flügels
  const x = (a[0] + b[0]) / 2 + 0.5 + fx * 0.5;
  const y = (a[1] + b[1]) / 2 + 0.5 + fy * 0.5;
  // seit Aufgabe 11c steht die Tür hoch auf dem Absatz der Treppe: Sonne und Skarabäus sitzen höher auf dem Flügel
  const h = world.cell(...pyr.niche[0]!).h + LANDING + DOOR_LIFT;
  // fest (`fixed`): Sonne und Skarabäus machen die Vorhalle davor nicht durchsichtig (Aufgabe 11c)
  const parts = doorParts(pyr.face, awake, breath);
  const door = body('sand:tuer', `sand:tuer:${awake}:${breath}:${fx},${fy}`, x, y, h, parts, { fixed: true });
  if (!awake) return [door];
  // wach (#255 K1): der weiße Wach-Stern, wie an jeder wachen Tür eines Geheimorts, schwebt im Eingang
  const step = starStep(at.now, stillFire(at));
  const star = body(
    'sand:stern',
    `sand:stern:${step}`,
    x + fx * STAR_OUT,
    y + fy * STAR_OUT,
    h + STAR_Z,
    sternParts(step),
    {
      fixed: true,
      foot: 0,
    },
  );
  return [door, star];
}

/**
 * Wo der Wach-Stern an der wachen Tür steht (#255 K1): vor der Vorhalle, so weit vor dem Flügel, dass ihn weder Sturz
 * noch Säulen verdecken (von oben wie über der Schulter), knapp unter der Unterkante des Sturzes: Er schwebt im Eingang
 */
const STAR_OUT = 2.4;
const STAR_Z = 1.9;
