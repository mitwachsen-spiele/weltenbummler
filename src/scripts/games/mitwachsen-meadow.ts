// Wiese und Unterstand je Gegend – rein, ohne DOM: wo ein Tier zu Hause ist, welche Plätze die Wiese hat und wohin die
// Tiere der Wiese bei Regen (Riesenpilz der Lichtung) bzw. Pustewind (Iglu der Eis-Welt) gehen; im Pilzwald bei
// Nieselregen dazu die frei umherlaufenden Tiere unter die großen Hüte (#298 PZ12). Teil der Regeln
// (mitwachsen-state.ts); jede Gegend rechnet mit ihrem eigenen Zuhause.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wetter und Unterstand“)

import { chunkOf } from '../../lib/games/chunks';
import { DIRS, type Dir } from '../../lib/games/front';
import { cycle, hash } from '../../lib/games/rng';
import { REGIONS, animalId, type GateId, type RegionId, type SpeciesId } from '../../data/games/mitwachsen';
import { perRealm } from './mitwachsen-home';
import { platformArea, withNeighbours } from './mitwachsen-portal';
import { canStep, standHeight, type World } from './mitwachsen-world';

/** Zuhause eines Tiers: seine Gegend, ein Stück der Landschaft (Tiere der Landschaft) oder die Wiese am Bett */
export type Home = { kind: 'region'; region: RegionId } | { kind: 'wild'; cx: number; cy: number } | { kind: 'garden' };

export const PENGUIN = animalId('eis', 'pinguin');
/**
 * Pustewind gibt es erst, wenn der Pinguin auf der Schneewiese wohnt, und nicht mehr an dem Tag, an dem er einzieht
 * (`calm`): So stört nichts seine Ankunft, und der Wind kommt nie mitten im Abschnitt, erst nach dem nächsten Schlafen.
 */
export const windOk = (s: { garden: readonly { id: string }[]; day: number; calm: number }) =>
  s.calm !== s.day && s.garden.some((p) => p.id === PENGUIN);

/** Felder an Durchgängen (Tore, Rosenbogen): Dort bleibt kein Tier stehen, sonst versperrt es den Weg */
const passageCache = new WeakMap<World, Set<string>>();
export function passages(world: World): Set<string> {
  let set = passageCache.get(world);
  if (!set) {
    set = new Set([
      ...platformArea(world.portals),
      ...withNeighbours([...world.gates.values()].flatMap((g) => g.cells)),
    ]);
    passageCache.set(world, set);
  }
  return set;
}

/** Gehört ein Feld zum Zuhause eines Tiers? (Durchgänge nie) */
export function atHome(world: World, home: Home, x: number, y: number): boolean {
  const c = world.cell(x, y);
  if (home.kind === 'garden') return c.garden === true && !passages(world).has(`${x},${y}`);
  if (c.garden || passages(world).has(`${x},${y}`)) return false;
  if (home.kind === 'region') return c.region === home.region;
  const [cx, cy] = chunkOf(x, y);
  return c.region === 'wild' && cx === home.cx && cy === home.cy;
}

/** Freie Plätze auf der Wiese ums Bett einer Gegend, gut verteilt (benachbarte Plätze stehen in der Liste weit auseinander) */
export const meadowSpots = perRealm((world: World, realm): [number, number][] => {
  const { bed, meadow } = world.homes[realm];
  const out: [number, number][] = [];
  const r = meadow + 1;
  for (let y = bed[1] - r; y <= bed[1] + r; y++)
    for (let x = bed[0] - r; x <= bed[0] + r; x++)
      if (
        world.realm(x, y) === realm &&
        atHome(world, { kind: 'garden' }, x, y) &&
        standHeight(world, [], x, y) !== null
      )
        out.push([x, y]);
  return out.sort((a, b) => hash(7, a[0], a[1]) - hash(7, b[0], b[1]));
});

/**
 * Plätze bei Regen bzw. Pustewind: erst die Felder unter dem Unterstand der Gegend, vorn zuerst (dort sieht man die
 * Tiere unter dem Dach), dann die nächsten Felder ihrer Wiese; in der Eis-Welt dicht an der windgeschützten Seite des
 * Iglus (`lee`).
 */
export const shelterSpots = perRealm((world: World, realm): [number, number][] => {
  const { shelter, lee } = world.homes[realm];
  const { x0, y0, x1, y1 } = shelter;
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const [lx, ly] = lee ?? [cx, cy];
  // Im Windschatten zählt die Seite: Bei gleichem Abstand zum `lee` geht ein Platz rechts neben dem Iglu vor einem
  // Platz vor seiner Front (sonst entschiede der Zufall der Wiese, und ein Tier stünde vorn im Wind)
  const exposed = (p: [number, number]) => (lee && p[0] < x1 ? 0.5 : 0);
  const near = (p: [number, number]) =>
    world.cell(p[0], p[1]).roof
      ? (y1 - p[1]) * 10 + Math.abs(p[0] - cx)
      : 1000 + Math.hypot(p[0] - lx, p[1] - ly) + exposed(p);
  return [...meadowSpots(world, realm)].sort((a, b) => near(a) - near(b));
});

type Sheltering = {
  id: string;
  species: SpeciesId;
  mode: string;
  realm: RegionId;
  x?: number;
  y?: number;
  spawn?: readonly [number, number];
};

/** So weit läuft ein frei umherlaufendes Tier höchstens zu einem großen Hut (Felder, `coverSpots`) */
export const COVER_REACH = 10;

/**
 * Felder unter den großen Hüten einer Gegend, wo ein Tier stehen kann (Pilzwald, #298 PZ12: gleich neben dem Stiel eines
 * Riesenpilzes, auch schräg), fest je Welt; in jeder anderen Gegend keine. Dorthin laufen bei Nieselregen die Tiere, die
 * frei umherlaufen (die Tiere der Wiese gehen unter den Unterstand am Bett)
 */
export const coverSpots = perRealm((world: World, realm): [number, number][] =>
  world
    .spotsOf(realm)
    .filter(([x, y]) =>
      [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => world.cell(x + dx, y + dy).deco === 'riesenpilz')),
    )
    .map(([x, y]): [number, number] => [x, y]),
);

/**
 * Wohin die frei umherlaufenden Tiere einer Gegend bei Nieselregen gehen: jedes Tier ihrer Arten zum nächsten freien Feld
 * unter einem großen Hut (`coverSpots`) bei seinem Wohnort (so bleibt das Ziel fest, während es läuft), wenn es
 * höchstens `COVER_REACH` Felder entfernt steht; die Plätze in der Reihenfolge der Tiere, keiner doppelt
 */
function coverPlaces(world: World, realm: RegionId, list: readonly Sheltering[], out: Map<string, [number, number]>) {
  const spots = coverSpots(world, realm);
  if (!spots.length) return;
  const kinds = REGIONS.find((r) => r.id === realm)?.animals.map((a) => a.species) ?? [];
  const taken = new Set<string>();
  for (const a of list) {
    if (!a.spawn || a.x === undefined || a.y === undefined || !kinds.includes(a.species)) continue;
    const [sx, sy] = a.spawn;
    const best = spots
      .filter(([x, y]) => !taken.has(`${x},${y}`))
      .reduce<[number, number] | undefined>(
        (b, p) => (!b || Math.abs(p[0] - sx) + Math.abs(p[1] - sy) < Math.abs(b[0] - sx) + Math.abs(b[1] - sy) ? p : b),
        undefined,
      );
    if (!best || Math.abs(best[0] - a.x) + Math.abs(best[1] - a.y) > COVER_REACH) continue;
    taken.add(`${best[0]},${best[1]}`);
    out.set(a.id, best);
  }
}

/**
 * Gerade heimgekommen oder Regen bzw. Wind: Das Tier läuft zu seinem Platz `goal` auf der Wiese bzw. unter dem Dach (im
 * Pilzwald bei Nieselregen auch frei umher unter einen großen Hut, #298 PZ12). `wet`: Der Platz liegt im Trockenen
 */
export function arrivingAt(
  a: { mode: string; x: number; y: number },
  wet: boolean,
  goal: readonly [number, number],
): boolean {
  const gap = Math.abs(a.x - goal[0]) + Math.abs(a.y - goal[1]);
  return (a.mode === 'home' || wet) && gap > (wet ? 0 : 2);
}

/**
 * Wohin die Tiere der Wiesen gerade Schutz suchen (Kennung → Platz), je Gegend nach ihrem eigenen Wetter (`storm`):
 * jedes an einen eigenen Platz unter dem Unterstand oder dicht daneben, in der Reihenfolge der Tiere; wo es große Hüte
 * gibt (Pilzwald), die frei umherlaufenden Tiere dazu unter den nächsten Hut (`coverPlaces`). Im Iglu
 * (`huddle`) stehen die Tiere einer Art beieinander: Die Pinguine kuscheln, die Moschusochsen stehen dicht.
 */
export function shelterPlaces(
  world: World,
  animals: readonly Sheltering[],
  storm: (realm: RegionId) => boolean,
): Map<string, [number, number]> {
  const byRealm = new Map<RegionId, Sheltering[]>();
  const wild = new Map<RegionId, Sheltering[]>();
  const stormy = new Map<RegionId, boolean>();
  for (const a of animals) {
    if (a.mode !== 'home' && a.mode !== 'wander') continue;
    if (!stormy.has(a.realm)) stormy.set(a.realm, storm(a.realm));
    if (!stormy.get(a.realm)) continue;
    const to = a.mode === 'home' ? byRealm : wild;
    to.set(a.realm, [...(to.get(a.realm) ?? []), a]);
  }
  const out = new Map<string, [number, number]>();
  for (const [realm, list] of wild) coverPlaces(world, realm, list, out);
  for (const [realm, list] of byRealm) {
    const kinds = REGIONS.find((r) => r.id === realm)?.animals.map((a) => a.species) ?? [];
    const order = world.homes[realm].huddle
      ? [...list].sort((a, b) => kinds.indexOf(a.species) - kinds.indexOf(b.species))
      : list;
    order.forEach((a, i) => out.set(a.id, cycle(shelterSpots(world, realm), i)));
  }
  return out;
}

type Walker = { id: string; x: number; y: number; dir: Dir; realm: RegionId };

/**
 * Pustewind (Unterstand mit `huddle`, das Iglu): Sitzt auf dem nächsten Feld zum eigenen Platz schon ein Tier auf
 * seinem Platz, tauschen beide; das andere rückt gleich wieder an seinen Platz. Liefert true, wenn getauscht wurde
 * (ohne Richtung `d` nie).
 */
export function slipPast(
  s: { openGates: readonly GateId[]; animals: Walker[] },
  world: World,
  a: Walker,
  d: Dir | undefined,
  places: Map<string, [number, number]>,
): boolean {
  if (!d || !world.homes[a.realm].huddle) return false;
  const [tx, ty] = [a.x + DIRS[d][0], a.y + DIRS[d][1]];
  const other = s.animals.find((o) => o.x === tx && o.y === ty);
  const its = other && places.get(other.id);
  if (!other || its?.[0] !== tx || its[1] !== ty) return false;
  if (!canStep(world, s.openGates, a.x, a.y, tx, ty) || !canStep(world, s.openGates, tx, ty, a.x, a.y)) return false;
  [other.x, other.y, a.x, a.y] = [a.x, a.y, tx, ty];
  a.dir = d;
  return true;
}

/**
 * Auf dem Weg an seinen Platz (`arriving`, nach Regen oder Pustewind): Steht auf dem nächsten Feld in Richtung `d` ein
 * Tier derselben Gegend, das schon nah an seinem eigenen Platz ist (höchstens `NEAR_SPOT` Felder), tauschen beide die
 * Felder, wie im Iglu (`slipPast`). Sonst blieb ein Tier in einer vollen Wiese hinter anderen hängen, die dort nur
 * umherstehen (#197 H1: ein Ara 7 Felder vor seinem Platz unter dem Regenbogendach). Liefert true, wenn getauscht wurde
 */
export function passBy(
  s: { openGates: readonly GateId[]; animals: (Walker & { mode: string; spawn: readonly [number, number] })[] },
  world: World,
  a: Walker,
  d: Dir | undefined,
): boolean {
  if (!d) return false;
  const [tx, ty] = [a.x + DIRS[d][0], a.y + DIRS[d][1]];
  const other = s.animals.find((o) => o.x === tx && o.y === ty);
  if (!other || other.mode !== 'home' || other.realm !== a.realm) return false;
  if (Math.abs(tx - other.spawn[0]) + Math.abs(ty - other.spawn[1]) > NEAR_SPOT) return false;
  if (!canStep(world, s.openGates, a.x, a.y, tx, ty) || !canStep(world, s.openGates, tx, ty, a.x, a.y)) return false;
  [other.x, other.y, a.x, a.y] = [a.x, a.y, tx, ty];
  a.dir = d;
  return true;
}

/** So nah an seinem Platz steht ein Tier, mit dem ein anderes auf dem Weg an seinen Platz tauscht (`passBy`) */
export const NEAR_SPOT = 2;

/**
 * Macht ein Tier auf dem nächsten Schritt in Richtung `d` Platz (Tausch der Felder)? Im Iglu bei Pustewind (`slipPast`,
 * wer einen Platz in `places` hat), auf dem Weg an den eigenen Platz (`arriving`) an Wartenden vorbei (`passBy`)
 */
export const makeWay = (
  s: Parameters<typeof passBy>[0],
  world: World,
  a: Walker,
  d: Dir | undefined,
  places: Map<string, [number, number]>,
  arriving: boolean,
): boolean => (places.has(a.id) && slipPast(s, world, a, d, places)) || (arriving && passBy(s, world, a, d));
