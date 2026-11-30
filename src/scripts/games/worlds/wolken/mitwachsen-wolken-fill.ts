// Flache Füllung der Wolkenwelt (Umbau U5 #49, docs/games/wolkenwelt.md, Nachtrag „Umbau U1–U8“) – rein und
// deterministisch, nach dem Muster der Fülle im Schnee des Gletschertals (`SNOW_FILL`): Wolkenblumen in Pastell je Insel,
// Sternstaub auf der Sternwolke und oben am Regenbogenberg, beides flach und begehbar, dazu acht feste Sternlaternen an den
// Brückenköpfen, am Portal und am künftigen Blasensteg. Die Laternen kommen vor der Suche, was man erreicht (dort wohnt
// niemand, der Test „alles erreichbar“ sieht sie), das Flache ganz zuletzt, nach Wohnplätzen und Wohnorten der Tiere: So
// würfelt es nichts neu, und nichts weicht ihm. Frei bleiben die Plätze der Sperrliste (`WOLKEN.fill.keep`); alles liegt in
// der Fläche `WOLKEN.shape`, nichts auf Steg, Brücke, Rutsche, Garten, Plattform oder Schleife. Seit U7 (#51) dazu die
// Wolkentürmchen auf Hüpfwolke, Blütenwolke und Berg (fest, wie die Laternen vor der Suche, nie im Streifen an den Wegen
// `waysOf`); jedes nimmt der flachen Füllung ein Feld.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Füllung)

import { hash, rand01 } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import {
  WOLKEN,
  WOLKEN_COLORS,
  type Bridge,
  type Isle,
  type IsleId,
} from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell, Deco } from '../../mitwachsen-cell';
import { slidePath, trampolineSpots } from './mitwachsen-spielorte';
import { key } from '../../mitwachsen-ride-kit';
import { bare } from './mitwachsen-ferry';

type At = (across: number, out: number) => Point;
type UO = readonly [number, number];
/** Die Brückenköpfe und Schalterplätze aus dem Bau (mitwachsen-wolken.ts), hereingereicht: so ohne Kreis der Importe */
export type Heads = { head(b: Bridge): UO; spots(b: Bridge): readonly UO[] };

const RING = [-1, 0, 1].flatMap((dv) => [-1, 0, 1].map((du) => [du, dv] as const)).filter(([du, dv]) => du || dv);
/** Versätze bis zwei Felder weit, die nächsten zuerst (Plätze einer Laterne an [quer, vom Tor weg]) */
const NEAR = [-2, -1, 0, 1, 2]
  .flatMap((dv) => [-2, -1, 0, 1, 2].map((du) => [du, dv] as const))
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
const STEPS = RING.filter(([du, dv]) => !du || !dv);
const ISLES = WOLKEN.isles as Readonly<Record<IsleId, Isle>>;
const BRIDGES = WOLKEN.bridges as readonly Bridge[];
const { rx, ry } = WOLKEN.shape;

/** Dieselbe Brücke vom anderen Ende aus (ihr Kopf dort) */
export const flip = (b: Bridge): Bridge => ({ ...b, from: b.to, to: b.from, shift: -(b.shift ?? 0) });

/**
 * Sternlaternen setzen (aus `buildWolken`, vor der Suche, was man erreicht): je Eintrag in `WOLKEN.fill.lanterns` das
 * erste freie Feld seiner Plätze, ringsum kein festes Ding und keine Plattform (so stellt keine einen Durchgang zu)
 */
export function placeLanterns(at: At, heads: Heads, map: Map<string, Cell>, put: (p: Point, c: Cell) => void) {
  const roomy = ([x, y]: Point) =>
    bare(map.get(key(x, y))) &&
    RING.every(([dx, dy]) => {
      const n = map.get(key(x + dx, y + dy));
      return !n?.portal && (!n?.solid || n.deco === 'cloudpuff');
    });
  for (const l of WOLKEN.fill.lanterns) {
    const b = 'bridge' in l ? BRIDGES.find((x) => x.id === l.bridge) : undefined;
    const spots: readonly UO[] = b
      ? heads.spots('far' in l && l.far ? flip(b) : b)
      : 'at' in l
        ? NEAR.map(([du, dv]): UO => [l.at[0] + du, l.at[1] + dv])
        : [];
    const p = spots.map(([u, o]) => at(u, o)).find(roomy);
    if (p) put(p, { ...map.get(key(...p))!, deco: 'starlantern', solid: true });
  }
}

/** Kann man auf dem Feld stehen (Wolkenboden, Regenbogen, Steg; nichts Festes, kein Himmel)? */
const stand = (c: Cell | undefined): c is Cell =>
  !!c && !c.solid && !c.gate && c.ground !== 'sky' && c.ground !== 'water';

/**
 * Ein kürzester Weg zu Fuß von `from` nach `to` über Felder aus `realm` (eine Stufe hinauf, hinab immer): von den
 * kürzesten der, der der geraden Linie am nächsten bleibt – so läuft das Kind (wie der Test „Gedränge am Tor“, U6 #50)
 */
function wayOf(from: Point, to: Point, map: ReadonlyMap<string, Cell>, realm: ReadonlySet<string>): Point[] {
  const at = (p: Point) => (realm.has(key(...p)) ? map.get(key(...p)) : undefined);
  const dist = new Map([[key(...to), 0]]);
  const queue: Point[] = [to];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    const h = at(p)!.h; // nur Felder, auf denen man steht, kommen in die Liste
    for (const [dx, dy] of STEPS) {
      const n: Point = [p[0] + dx, p[1] + dy];
      const c = at(n);
      if (dist.has(key(...n)) || !stand(c) || h - c.h > 1) continue;
      dist.set(key(...n), dist.get(key(...p))! + 1);
      queue.push(n);
    }
  }
  const [vx, vy] = [to[0] - from[0], to[1] - from[1]];
  const off = ([x, y]: Point) => {
    const t = Math.max(0, Math.min(1, ((x - from[0]) * vx + (y - from[1]) * vy) / (vx * vx + vy * vy || 1)));
    return Math.hypot(x - from[0] - t * vx, y - from[1] - t * vy);
  };
  const way: Point[] = [from];
  for (let p = from, d = dist.get(key(...from)); d; d--) {
    const next = STEPS.map(([dx, dy]): Point => [p[0] + dx, p[1] + dy])
      .filter((n) => dist.get(key(...n)) === d - 1)
      .sort((a, b) => off(a) - off(b))[0];
    if (!next) break;
    way.push((p = next));
  }
  return way;
}

/**
 * Die Wege des Kinds [quer, vom Tor weg] → Felder: Mündung → Bett (`bed`, wo die Figur aufwacht), Bett → Köpfe von B,
 * C, D; über die Inseln von Brückenkopf zu Brückenkopf und zu den Halten der Trage-Wölkchen (am anderen Ende von B nach D,
 * von D zum Gipfel, von C zum Halt auf der Blütenwolke); seit #27 Bett → Blasenring der Glitzerblase
 */
export function legsOf(at: At, heads: Heads, bed: Point): [Point, Point][] {
  const head = (id: string, far = false) => {
    const b = BRIDGES.find((x) => x.id === id)!; // B, C, D gibt es seit U5 immer (Test)
    return at(...heads.head(far ? flip(b) : b));
  };
  const [t1, t2] = WOLKEN.ferries.map((f) => at(...f.home)) as [Point, Point];
  return [
    [at(0, 1), bed],
    ...BRIDGES.map((x): [Point, Point] => [bed, at(...heads.head(x))]),
    [head('b', true), head('d')],
    [head('d', true), t1],
    [head('c', true), t2],
    [bed, at(...WOLKEN.blase.halt)], // zum Blasenring der Glitzerblase (#27)
  ];
}

/**
 * Streifen an den Wegen des Kinds (`legsOf`) als "x,y": jedes Feld bis zwei Felder (auch schräg) neben einem kürzesten
 * Weg. Dort steht kein Türmchen und wohnt kein erstes Tier (Gedränge am Tor, U6 #50; U7 #51)
 */
export function waysOf(at: At, heads: Heads, bed: Point, map: ReadonlyMap<string, Cell>, realm: ReadonlySet<string>) {
  const out = new Set<string>();
  for (const [from, to] of legsOf(at, heads, bed))
    for (const [x, y] of wayOf(from, to, map, realm))
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) out.add(key(x + dx, y + dy));
  return out;
}

/**
 * Wolkentürmchen setzen (aus `buildWolken`, nach den Laternen, vor der Suche, was man erreicht): auf den Inseln
 * `WOLKEN.towers.isles` in gewürfelter Reihenfolge, je Insel höchstens `per`, je `apart` voneinander, bis `count`; nur auf
 * freiem Wolkenboden fern der Sperrliste und der Wege (`ways`), ringsum nichts Festes, keine Plattform, kein
 * Regenbogenboden (Brücke, Rutsche). Liefert, wie viele es wurden
 */
export function placeTowers(
  seed: number,
  at: At,
  heads: Heads,
  ways: ReadonlySet<string>,
  map: Map<string, Cell>,
  put: (p: Point, c: Cell) => void,
): number {
  const { count, per, apart, isles } = WOLKEN.towers;
  const shut = keepOf(heads);
  const spots = isles.flatMap((id) => spotsOn(id, shut).map(([u, o]): [IsleId, number, number] => [id, u, o]));
  spots.sort((a, b) => hash(seed, a[1], a[2], 170) - hash(seed, b[1], b[2], 170));
  const done: [IsleId, number, number][] = [];
  for (const [id, u, o] of spots) {
    if (done.length >= count) break;
    if (done.filter((d) => d[0] === id).length >= per || done.some((d) => Math.hypot(u - d[1], o - d[2]) < apart))
      continue;
    const [x, y] = at(u, o);
    const c = map.get(key(x, y));
    if (!bare(c) || ways.has(key(x, y)) || !roomy(map, x, y)) continue;
    const tones = WOLKEN.fill.blooms[id as Exclude<IsleId, 'stern'>];
    const color = WOLKEN_COLORS.blooms[tones[hash(seed, u, o, 171) % tones.length]!]!;
    put([x, y], { ...c, deco: 'cloudtower', solid: true, color });
    done.push([id, u, o]);
  }
  return done.length;
}

/**
 * Den Papierdrachen am Pfahl setzen (#71, aus `buildWolken`, nach den Laternen, vor den Türmchen und der Suche, was man
 * erreicht): auf der Blütenwolke das Feld, das `WOLKEN.kite` am nächsten liegt und frei ist wie für ein Türmchen (freier
 * Wolkenboden fern der Sperrliste und der Wege `ways`, ringsum nichts Festes, keine Plattform, kein Regenbogenboden).
 * Fest, nur Kulisse: Den Drachen selbst zeichnet das Bild darüber (mitwachsen-himmel.ts). Liefert 1, wenn er steht
 */
export function placeKite(
  at: At,
  heads: Heads,
  ways: ReadonlySet<string>,
  map: Map<string, Cell>,
  put: (p: Point, c: Cell) => void,
): number {
  const [mu, mo] = ISLES.blueten.at;
  const off = ([u, o]: UO) => Math.hypot(u - mu - WOLKEN.kite[0], o - mo - WOLKEN.kite[1]);
  for (const [u, o] of spotsOn('blueten', keepOf(heads)).sort((a, b) => off(a) - off(b))) {
    const [x, y] = at(u, o);
    const c = map.get(key(x, y));
    if (!bare(c) || ways.has(key(x, y)) || !roomy(map, x, y)) continue;
    put([x, y], { ...c, deco: 'kitepole', solid: true });
    return 1;
  }
  return 0;
}

/** Felder [quer, vom Tor weg] auf der Insel `id` (nicht an ihrem Rand), fern der Sperrliste `shut` */
function spotsOn(id: IsleId, shut: readonly [number, number, number][]): UO[] {
  const {
    at: [mu, mo],
    r,
  } = ISLES[id];
  const out: UO[] = [];
  for (let o = mo - r; o <= mo + r; o++)
    for (let u = mu - r; u <= mu + r; u++)
      if (Math.hypot(u - mu, o - mo) < r - 1 && !shut.some(([a, b, k]) => Math.hypot(u - a, o - b) <= k))
        out.push([u, o]);
  return out;
}

/** Ringsum nichts Festes (Wolkenwulst ausgenommen), keine Plattform, kein Regenbogenboden (Brücke, Rutsche) */
const roomy = (map: ReadonlyMap<string, Cell>, x: number, y: number) =>
  RING.every(([dx, dy]) => {
    const n = map.get(key(x + dx, y + dy));
    return !n?.portal && n?.ground !== 'rainbow' && (!n?.solid || n.deco === 'cloudpuff');
  });

/** Mitten der Sperrliste [quer, vom Tor weg] mit Radius (Garten ums Bett zählt im Raster der Karte, `bed`) */
function keepOf(heads: Heads): [number, number, number][] {
  const k = WOLKEN.fill.keep;
  const out: [number, number, number][] = [
    [0, 1, k.mouth],
    [...WOLKEN.gateStone, k.stone],
    [...WOLKEN.portal, k.portal],
  ];
  for (const b of BRIDGES) for (const h of [heads.head(b), heads.head(flip(b))]) out.push([...h, k.head]);
  const mid = trampolineSpots()[4]!; // die Mitte des Trampolins
  out.push([...mid, k.play]);
  const slide = slidePath();
  for (const p of [slide[0]!, slide.at(-1)!]) out.push([...p, k.halt]);
  for (const f of WOLKEN.ferries) out.push([...f.home, k.halt], [...f.out, k.halt]);
  out.push([...WOLKEN.blase.halt, k.halt]); // Blasenring (#27)
  const { huepf } = ISLES;
  for (const [du, dv] of WOLKEN.heaps) out.push([huepf.at[0] + du, huepf.at[1] + dv, k.heap]);
  return out;
}

/** Insel, auf deren Boden [quer, vom Tor weg] liegt (die erste der Liste) */
const isleOf = (u: number, o: number) =>
  (Object.keys(ISLES) as IsleId[]).find((id) => Math.hypot(u - ISLES[id].at[0], o - ISLES[id].at[1]) < ISLES[id].r - 1);

/**
 * Die flache Füllung setzen (ganz zuletzt in `buildWolken`): je Kästchen von `every` × `every` Feldern [quer, vom Tor
 * weg] höchstens eine Stelle an zufälligem Platz darin; auf den Inseln eine Wolkenblume samt Nachbarn in derselben Farbe
 * (die Mitte `note` 2+ mit mehr Blüten), auf der Sternwolke und oben am Berg Sternstaub. Nur auf freiem Wolkenboden (`bare`), fern der
 * Sperrliste und des Gartens (`bed`, `rain`: das Gieß-Wölkchen, im Raster der Karte); `towers`: so viele Felder haben die
 * Wolkentürmchen schon
 */
export function adornWolken(
  seed: number,
  at: At,
  heads: Heads,
  bed: Point,
  rain: Point,
  map: Map<string, Cell>,
  towers = 0,
) {
  const { every, count, flowers, twin, keep, blooms } = WOLKEN.fill;
  const shut = keepOf(heads);
  const open = (u: number, o: number) => {
    if ((u / rx) ** 2 + ((o - ry) / ry) ** 2 >= 1 || o <= 1) return null; // nur in der Fläche, nie an der Mündung
    if (shut.some(([a, b, r]) => Math.hypot(u - a, o - b) <= r)) return null;
    const p = at(u, o);
    if (Math.hypot(p[0] - bed[0], p[1] - bed[1]) <= keep.garden) return null;
    if (Math.hypot(p[0] - rain[0], p[1] - rain[1]) <= keep.rain) return null;
    const c = map.get(key(...p));
    return bare(c) ? { p, c } : null;
  };
  const put = (u: number, o: number, deco: Deco, note: number, color?: string) => {
    const f = open(u, o);
    if (f) map.set(key(...f.p), { ...f.c, deco, note, ...(color ? { color } : {}) });
    return f ? 1 : 0;
  };
  /** Eine Stelle an [quer, vom Tor weg] füllen; wie viele Felder es wurden */
  const spot = (u: number, o: number): number => {
    const f = open(u, o);
    const isle = isleOf(u, o);
    if (!f || !isle) return 0;
    const roll = hash(seed, u, o, 163);
    // Nachbarn in gewürfelter Reihenfolge, nur freie auf gleicher Höhe
    const beside = [...RING]
      .sort((a, b) => hash(seed, u + a[0], o + a[1], 164) - hash(seed, u + b[0], o + b[1], 164))
      .filter(([du, dv]) => open(u + du, o + dv)?.c.h === f.c.h);
    if (isle === 'stern' || (isle === 'berg' && f.c.h >= WOLKEN.fill.dust)) {
      const next = beside[0];
      const two = next && rand01(seed, u, o, 165) < twin ? put(u + next[0], o + next[1], 'stardust', 1) : 0;
      return put(u, o, 'stardust', 0) + two;
    }
    const tones = blooms[isle];
    const color = WOLKEN_COLORS.blooms[tones[roll % tones.length]!]!;
    const more = flowers[0] - 1 + (hash(seed, u, o, 166) % (flowers[1] - flowers[0] + 1));
    let n = put(u, o, 'cloudflower', 2 + (roll % 2), color);
    for (const [du, dv] of beside.slice(0, more)) n += put(u + du, o + dv, 'cloudflower', (roll >> 2) % 2, color);
    return n;
  };
  // die Kästchen in gewürfelter Reihenfolge, bis `count` Felder gefüllt sind: so überall gleich dicht, nie in Reihen
  const boxes: [number, number][] = [];
  for (let go = 0; go <= 2 * ry; go += every)
    for (let gu = -rx - (rx % every); gu <= rx; gu += every) boxes.push([gu, go]);
  boxes.sort((a, b) => hash(seed, ...a, 162) - hash(seed, ...b, 162));
  let left = count - towers; // jedes Türmchen (U7 #51) nimmt ein Feld: die Kulisse bleibt gleich dicht
  for (const [gu, go] of boxes) {
    if (left <= 0) break;
    left -= spot(gu + (hash(seed, gu, go, 160) % every), go + (hash(seed, gu, go, 161) % every));
  }
}
