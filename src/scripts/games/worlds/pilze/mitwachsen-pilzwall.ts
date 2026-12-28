// Höhe und Hutfarbe des Pilzwalls am Rand des Pilzwalds (#298 PZ2 „Rand Pilzwall“, Plan docs/games/pilzwelt.md, Konzept
// Teil B „Rand“: „Ein dichter Pilzwall: Riesenpilze, Stiel an Stiel, die Hüte überlappen wie ein Dach. Davor eine
// niedrige Moosbank. Man sieht sofort: Hier geht es nicht weiter.“). Die Felder bleiben, wie der Grundriss sie legt (fest,
// Gegend `border`, Höhe des Bodens); nur ihre Höhe im Bild steht beim Bau in `Cell.note` (Zehntel eines Blocks über dem
// Boden, bis zur Oberkante des Huts) und die Farbe ihres Huts in `Cell.color` (die Seite des Huts aus `PILZE_COLORS.hut`),
// so zeichnen 2D und 3D dieselben Pilze (mitwachsen-pilzwall-look.ts). Wie Sandberge und Riff liegt die innerste Reihe
// mindestens zwei über jedem Feld, auf dem man steht (Regel am Rand, mitwachsen-wall.ts), dahinter steigt es zum Kamm, und
// vor einem Feld, auf dem man steht, steigt es zur Kamera nur so steil wie die Sichtlinie in 2D. Die Hüte sind nach
// Gegenden gruppiert (Konzept, Teil I „Risiken“: „Farben je Zone gruppieren, rot an der Hüpfwiese, blau am Teich, orange
// am Tanzkreis“): Rund um die Mitte blau im Osten (am Tauteich), orange im Norden (am Tanzkreis), rot im Westen (an der
// Hüpfhutwiese, bis links vom Tor; seit PZ4 beginnt Rot schon bei 120°, so steht die ganze Hüpfhutwiese im Roten); die
// Grenzen je Feld etwas versetzt. Rein und deterministisch (hängt nur von der Lage in der Welt und im Grundriss ab), Teil
// des Welt-Pakets des Pilzwalds.
// Muster: das Riff der Wasserwelt (worlds/wasser/mitwachsen-wasser-riff.ts, #235 W2).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald (PZ2: Rand Pilzwall)“)

import { PILZE, PILZE_COLORS, type HutFarbe } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { hash } from '../../../../lib/games/rng';
import type { Cell } from '../../mitwachsen-cell';
import { standable } from '../../mitwachsen-reach';
import * as wall from '../../mitwachsen-wall';

const key = (x: number, y: number) => `${x},${y}`;
/** So weit (Reihen, auch schräg) sucht der Pilzwall nach einem Feld, auf dem man steht; weiter ist es Kamm */
const DEEP = 3;
/** Salz der festen Zufallswerte je Feld (Höhe, Stiel, Grenzen der Farben) */
const SALT = 298;

/** Was der Pilzwall von der Welt braucht: Felder und die Welt, zu der ein Feld gehört */
export type WallWorld = { cell(x: number, y: number): Cell; realm(x: number, y: number): string };

/** Ist das Feld ein Riesenpilz des Pilzwalls? */
export const isPilzwall = (c: Pick<Cell, 'deco'> | undefined) => c?.deco === 'pilzwall';

/** Höhe eines Riesenpilzes des Pilzwalls über seinem Boden in Blöcken (aus `Cell.note`, bis zur Oberkante des Huts) */
export const wallHeight = (c: Pick<Cell, 'deco' | 'note'>) => (isPilzwall(c) ? (c.note ?? 0) / 10 : 0);

/** Hutfarbe eines Riesenpilzes des Pilzwalls (aus `Cell.color`, der Seite seines Huts); ohne: blau wie am Tor */
export function hutOf(c: Pick<Cell, 'color'>): HutFarbe {
  const found = (Object.keys(PILZE_COLORS.hut) as HutFarbe[]).find((f) => PILZE_COLORS.hut[f].cap[0] === c.color);
  return found ?? 'blau';
}

/** Steht man auf dem Feld (x, y) des Pilzwalds? */
export const standsIn = (world: WallWorld, x: number, y: number) =>
  standable(world.cell(x, y)) && world.realm(x, y) === 'pilze';

/**
 * So hoch muss der Pilzwall bei (x, y) mindestens sein (über seinem Boden): zwei über jedem Nachbarn des Pilzwalds, auf
 * dem man steht (auch schräg), sonst 0 (tiefer im Pilzwall)
 */
export const needAt = (world: WallWorld, c: Cell, x: number, y: number) =>
  wall.needAt((px, py) => (world.realm(px, py) === 'pilze' ? world.cell(px, py) : undefined), c, x, y, PILZE.wall.foot);

/**
 * Kamm des Pilzwalls an der Lage `v` nach Norden im Grundriss: im Süden und bis zur Mitte der Fläche `south`, dann weich
 * bis `north` (dort ist er am tiefsten, die Hüte überlappen am meisten)
 */
export function crestAt(v: number): number {
  const { south, north } = PILZE.wall;
  const [, cy] = PILZE.centre;
  const t = Math.max(0, Math.min(1, (v - cy) / PILZE.shape.ry));
  return south + (north - south) * t * t * (3 - 2 * t);
}

/**
 * Reihen bis zum nächsten Feld des Pilzwalds nach Norden in derselben Spalte, auf dem man steht (höchstens
 * `PILZE.wall.front`): Nur dort kann ein Pilz die Figur verdecken (die Kamera schaut aus Süden)
 */
export const frontOf = (world: WallWorld, x: number, y: number) =>
  wall.frontOf((px, py) => standsIn(world, px, py), x, y, PILZE.wall.front);

/**
 * Höhe eines Riesenpilzes bei (x, y), Lage im Grundriss `v` nach Norden: in der innersten Reihe `inner`, in der zweiten
 * auf halbem Weg zum Kamm, dahinter der Kamm; je Feld bis `bump` höher (kein Pilz wie der andere, die Hüte liegen wie
 * Dachziegel übereinander); vor einem Feld, auf dem man steht, höchstens `foot` + `slope` je Reihe; nie unter der Regel
 * am Rand (`needAt`)
 */
export function wallHeightAt(world: WallWorld, c: Cell, x: number, y: number, v: number): number {
  const { foot, inner, bump, slope } = PILZE.wall;
  const crest = crestAt(v);
  const d = wall.depthOf((px, py) => standsIn(world, px, py), x, y, DEEP);
  const base = d <= 1 ? inner : d === 2 ? (inner + crest) / 2 : crest;
  let h = base + bump * ((hash(SALT, x, y, 2) % 8) / 7);
  const s = frontOf(world, x, y);
  if (s !== undefined) h = Math.min(h, foot + slope * (s - 1));
  return Math.max(h, needAt(world, c, x, y), foot);
}

/** Die drei Hutfarben ab Osten, je ein Bogen um die Mitte ab `from` (Grad, gegen den Uhrzeigersinn ab Osten) */
const SECTORS: readonly (readonly [from: number, farbe: HutFarbe])[] = [
  [-75, 'blau'], // Osten am Tauteich, bis rechts vom Tor
  [45, 'orange'], // Norden am Tanzkreis
  [120, 'rot'], // Westen an der Hüpfhutwiese (151°, Grenze mitten zum Tanzkreis bei 81°), bis links vom Tor
];
/** So weit (Grad) liegen die Grenzen der Farben je Feld versetzt: keine gerade Kante im Bild */
const BLUR = 10;

/**
 * Hutfarbe an der Lage [quer, nach Norden] im Grundriss (`at`; ohne Lage, am Erdpfad vom Gang: blau wie der Pilzhut am
 * Tor), versetzt je Feld (x, y) der Welt
 */
export function hutAt(at: readonly [number, number] | undefined, x: number, y: number): HutFarbe {
  if (!at) return 'blau';
  const [cx, cy] = PILZE.ring.at;
  const blur = ((hash(SALT, x, y, 5) % 21) / 10 - 1) * BLUR;
  const deg = (Math.atan2(at[1] - cy, at[0] - cx) * 180) / Math.PI + blur;
  const a = ((deg + 75 + 720) % 360) - 75; // −75 … 285
  return [...SECTORS].reverse().find(([from]) => a >= from)![1]; // die erste Grenze liegt bei −75: immer gefunden
}

/**
 * Höhen und Hutfarben des Pilzwalls der gebauten Welt setzen (`map`, Felder `realm`): je Riesenpilz seine Höhe in
 * `Cell.note` und die Seite seines Huts in `Cell.color`. `planOf` liefert die Lage im Grundriss [quer, nach Norden] (die
 * Pilze am Erdpfad vom Gang haben keine: dort wie im Süden). Liefert die Zahl der Pilze
 */
export function pilzwallHeights(
  map: Map<string, Cell>,
  realm: ReadonlySet<string>,
  planOf: (x: number, y: number) => readonly [number, number] | undefined,
): number {
  const world: WallWorld = {
    cell: (x, y) => map.get(key(x, y)) ?? NONE,
    realm: (x, y) => (realm.has(key(x, y)) ? 'pilze' : 'draussen'),
  };
  const south = PILZE.centre[1] - PILZE.shape.ry;
  const n = wall.wallNotes(map, realm, 'pilzwall', (c, x, y) =>
    wallHeightAt(world, c, x, y, planOf(x, y)?.[1] ?? south),
  );
  for (const k of realm) {
    const c = map.get(k);
    if (!c || !isPilzwall(c)) continue;
    const [x, y] = k.split(',').map(Number) as [number, number];
    map.set(k, { ...c, color: PILZE_COLORS.hut[hutAt(planOf(x, y), x, y)].cap[0] });
  }
  return n;
}

/** Ein Feld außerhalb der Karte: fest, nichts darauf */
const NONE: Cell = { h: 0, ground: 'grass', deco: null, region: 'wild', solid: true };
