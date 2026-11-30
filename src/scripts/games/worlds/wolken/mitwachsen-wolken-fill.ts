// Flache Füllung der Wolkenwelt (Umbau U5 #49, docs/games/wolkenwelt.md, Nachtrag „Umbau U1–U8“) – rein und
// deterministisch, nach dem Muster der Fülle im Schnee des Gletschertals (`SNOW_FILL`): Wolkenblumen in Pastell je Insel,
// Sternstaub auf der Sternwolke und oben am Regenbogenberg, beides flach und begehbar, dazu sieben feste Sternlaternen an den
// Brückenköpfen, am Portal und am künftigen Blasensteg. Die Laternen kommen vor der Suche, was man erreicht (dort wohnt
// niemand, der Test „alles erreichbar“ sieht sie), das Flache ganz zuletzt, nach Wohnplätzen und Wohnorten der Tiere: So
// würfelt es nichts neu, und nichts weicht ihm. Frei bleiben die Plätze der Sperrliste (`WOLKEN.fill.keep`); alles liegt in
// der Fläche `WOLKEN.shape`, nichts auf Steg, Brücke, Rutsche, Garten, Plattform oder Schleife.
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

type At = (across: number, out: number) => Point;
type UO = readonly [number, number];
/** Die Brückenköpfe und Schalterplätze aus dem Bau (mitwachsen-wolken.ts), hereingereicht: so ohne Kreis der Importe */
export type Heads = { head(b: Bridge): UO; spots(b: Bridge): readonly UO[] };

const key = (x: number, y: number) => `${x},${y}`;
const RING = [-1, 0, 1].flatMap((dv) => [-1, 0, 1].map((du) => [du, dv] as const)).filter(([du, dv]) => du || dv);
/** Versätze bis zwei Felder weit, die nächsten zuerst (Plätze einer Laterne an [quer, vom Tor weg]) */
const NEAR = [-2, -1, 0, 1, 2]
  .flatMap((dv) => [-2, -1, 0, 1, 2].map((du) => [du, dv] as const))
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
const ISLES = WOLKEN.isles as Readonly<Record<IsleId, Isle>>;
const BRIDGES = WOLKEN.bridges as readonly Bridge[];
const { rx, ry } = WOLKEN.shape;

/** Dieselbe Brücke vom anderen Ende aus (ihr Kopf dort) */
export const flip = (b: Bridge): Bridge => ({ ...b, from: b.to, to: b.from, shift: -(b.shift ?? 0) });

/** Freier Wolkenboden der Wolkenwelt: nichts darauf, nicht fest, kein Garten, keine Plattform, keine Schleife */
const bare = (c: Cell | undefined): c is Cell =>
  !!c && c.ground === 'cloud' && c.region === 'wolken' && !c.deco && !c.solid && !c.garden && !c.portal && !c.lane;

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
 * Sperrliste und des Gartens (`bed`, `rain`: das Gieß-Wölkchen, im Raster der Karte)
 */
export function adornWolken(seed: number, at: At, heads: Heads, bed: Point, rain: Point, map: Map<string, Cell>) {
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
  let left = count;
  for (const [gu, go] of boxes) {
    if (left <= 0) break;
    left -= spot(gu + (hash(seed, gu, go, 160) % every), go + (hash(seed, gu, go, 161) % every));
  }
}
