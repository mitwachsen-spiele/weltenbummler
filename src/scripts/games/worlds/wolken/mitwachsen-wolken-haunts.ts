// Wohnorte und Lieblingsorte der Tiere der Wolkenwelt (Umbau U7 #51, nach dem Muster der Lieblingsorte im Gletschertal,
// worlds/eis/mitwachsen-haunts.ts) – rein und deterministisch: Derselbe Seed ergibt dieselben Orte. Je Art sucht die Welt
// auf ihrer Insel das Feld mit ihrem Thema (`WOLKEN.animals`: Wolkentrog, Pfütze, Trampolin, Regenbogenbüsche, Hang des
// Bergs), das ihrem Platz am nächsten liegt, und dort den nächsten Wohnplatz außerhalb der Streifen an den Wegen; dort
// wohnt das erste Tier der Art (`findSpawns`). Teil des Welt-Pakets der Wolkenwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Höhe und Himmel)

import { REGIONS, type Point, type Region } from '../../../../data/games/mitwachsen';
import { WOLKEN, type IsleId, type WolkenHaunt } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import { findSpawns } from '../../mitwachsen-spawns';

const key = (x: number, y: number) => `${x},${y}`;
const WOLKEN_REGION = REGIONS.find((r) => r.id === 'wolken')!; // die Gegend gibt es immer (mitwachsen.ts)

/** Gehört ein Feld zum Thema eines Lieblingsorts (U7 #51, wie `HAUNTS` im Gletschertal)? */
const HAUNTS: Record<WolkenHaunt, (c: Cell) => boolean> = {
  trough: (c) => c.deco === 'cloudtrough',
  rain: (c) => c.deco === 'raincloud',
  trampoline: (c) => c.deco === 'trampoline',
  bushes: (c) => c.deco === 'rainbowbush',
  slope: (c) => c.ground === 'cloud' && c.h >= WOLKEN.slope,
};

/**
 * Wohnorte der Tiere je Insel (`WOLKEN.animals`): Das erste Tier jeder Art wohnt an seinem Lieblingsort (U7 #51): auf
 * seiner Insel das Feld mit seinem Thema (`near`) nächst seinem Platz, dort der nächste Wohnplatz, der nicht im Streifen
 * an den Wegen liegt (`ways`); die anderen drei verteilt der Seed über dieselbe Insel (`findSpawns` je Insel mit den
 * Wohnplätzen `spots` auf ihrem Boden)
 */
export function spawnsOf(
  seed: number,
  at: (u: number, o: number) => Point,
  bed: Point,
  map: ReadonlyMap<string, Cell>,
  spots: ReadonlySet<string>,
  ways: ReadonlySet<string>,
) {
  const spawns = new Map<string, Point>();
  const d2 = (p: Point, q: Point) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
  /** das Feld unter `cells`, das `p` am nächsten liegt (bei Gleichstand das erste) */
  const nearest = (cells: readonly Point[], p: Point) =>
    cells.reduce<Point | undefined>((a, c) => (!a || d2(c, p) < d2(a, p) ? c : a), undefined);
  for (const id of Object.keys(WOLKEN.isles) as IsleId[]) {
    const kinds = WOLKEN.animals.filter((a) => a.isle === id);
    if (!kinds.length) continue;
    const isle = WOLKEN.isles[id];
    const [land, disc]: [Point[], Point[]] = [[], []];
    for (let o = isle.at[1] - isle.r; o <= isle.at[1] + isle.r; o++)
      for (let u = isle.at[0] - isle.r; u <= isle.at[0] + isle.r; u++) {
        if (Math.hypot(u - isle.at[0], o - isle.at[1]) < isle.r) disc.push(at(u, o));
        if (Math.hypot(u - isle.at[0], o - isle.at[1]) < isle.r - 1 && spots.has(key(...at(u, o)))) land.push(at(u, o));
      }
    const calm = land.filter((p) => !ways.has(key(...p)));
    const animals = kinds.map(({ species, near, at: spot }) => {
      const want = at(isle.at[0] + spot[0], isle.at[1] + spot[1]);
      const theme = nearest(
        disc.filter((p) => map.get(key(...p)) && HAUNTS[near](map.get(key(...p))!)),
        want,
      );
      const p = nearest(calm.length ? calm : land, theme ?? want) ?? want;
      return { species, at: [p[0] - bed[0], p[1] - bed[1]] as Point };
    });
    const region: Region = { ...WOLKEN_REGION, animals };
    for (const [k, p] of findSpawns(seed, region, land, bed)) spawns.set(k, p);
  }
  return spawns;
}
