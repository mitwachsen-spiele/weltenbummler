// Wolkenwelt hinter dem Wolkentor (Gegend 'wolken') – rein und deterministisch: Derselbe Seed ergibt dieselbe Welt.
// Grundriss (Lieferung 1 des Plans docs/games/wolkenwelt.md): Hinter dem Gang durch den Felsring führt ein Wolkensteg
// zur Ankunftswolke; seit dem Umbau U5 (#49) wächst sie mit der Kuschelwolke zur Bettwolke zusammen (bis dahin
// Regenbogenbrücke A), eine Stufe höher liegt das Zuhause:
// Wolkenbett, Wiese mit Wolkenklee, Wolkentrog und Wolkenschale, dahinter das Regenbogendach, daneben das
// Gieß-Wölkchen über seiner Pfütze und links vorn am Bett der Klangstein `wolkenbett`. Erster Teil (Lieferung 2): über
// Brücke B (mit Buckel) auf die Hüpfwolke, über Brücke C (Bogen 2→3→2) auf die Blütenwolke mit erhöhtem Rand und den
// Regenbogenbüschen; Wohnorte der vier ersten Arten je Insel; die Schleife der Glitzerblase um die Himmelsmitte bleibt
// Himmel (`Cell.lane`). Seit Lieferung 4 der Klangstein des Tors (`wolken-offen`) auf der Ankunftswolke und das Portal
// `wolkenhimmel` (Ankunftswolke und Ausbuchtung der Kuschelwolke im Kreis um das Bett). Zweiter Teil (Lieferung 5): über
// Brücke D (1→2→1) von der Hüpfwolke auf den Regenbogenberg (bis U5 auch Brücke E von der Blütenwolke) (Ringe um den Gipfel, 1 bis 5); die Sternwolke (Höhe 6) erreicht man nur mit den Trage-Wölkchen
// (mitwachsen-ferry.ts) vom Gipfel und vom Nordrand der Blütenwolke, auf ihr wohnt niemand. Seit #35 drei Wolkenhaufen
// auf der Hüpfwolke und der Sternchen-Pfad 1–9 auf der Sternwolke (mitwachsen-schafe.ts), seit #26 die Spielorte:
// Trampolin, Regenbogenrutsche (ihre Bahn macht den Berg bunt), Glitzerbrunnen, Sternenteich, Pusteblumen
// (mitwachsen-spielorte.ts), seit U5 die flache Füllung: Wolkenblumen, Sternstaub, Sternlaternen
// (mitwachsen-wolken-fill.ts). Zwischen den Inseln liegt Himmel
// (`sky`): Darauf steht niemand, also fällt niemand hinunter. Jeder Inselrand und jedes Brückengeländer ist ein fester
// Wolkenwulst (`cloudpuff`), der beim Dagegenlaufen zurückfedert (mitwachsen-edge.ts). Die Lage gerade hinter dem Gang
// wie das Gletschertal (`straightCentre`), sie hängt nicht vom Seed ab; läge sie dort hinter der Eis-Welt weit draußen,
// rückt sie neben den Gang und der Steg biegt einmal (Umbau U4 #48, `Gang.aside` aus dem Kern, `stegOf`). Teil des
// Welt-Pakets der Wolkenwelt (index.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“)

import { flightPath } from '../../../../lib/games/flight';
import { rand01 } from '../../../../lib/games/rng';
import { REGIONS, type Point, type Region } from '../../../../data/games/mitwachsen';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { CLOUD_STONE } from '../../../../data/games/mitwachsen-stories';
import {
  WOLKEN,
  WOLKEN_ROOM,
  type Bridge,
  type Isle,
  type IsleId,
} from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import { placeHome, type Homestead } from '../../mitwachsen-home';
import { HOMES } from '../../../../data/games/mitwachsen-homes';
import { stegOf, straightCentre } from '../../mitwachsen-behind';
import type { Beyond, Gang, Kessel, KesselPlace } from '../../mitwachsen-pack-types';
import { findSpawns } from '../../mitwachsen-spawns';
import { platformCells, type Portal } from '../../mitwachsen-portal';
import { CLOUD_PORTAL } from '../../../../data/games/mitwachsen-portals';
import { placeFlock } from './mitwachsen-schafe';
import { placePlay } from './mitwachsen-spielorte';
import { noteOf } from './mitwachsen-wolken-save';
import { adornWolken, placeLanterns, type Heads } from './mitwachsen-wolken-fill';

const { rx, ry } = WOLKEN.shape;
const OUTER = { rx: rx + WOLKEN.margin, ry: ry + WOLKEN.margin };
const key = (x: number, y: number) => `${x},${y}`;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const AROUND = [...NEIGHBOURS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/**
 * Lage der Wolkenwelt: Mitte ihrer Fläche (t im Raster des Gangs), quer versetzt um `side` (Umbau U4 #48, sonst 0), Reihe
 * der Ecke ihres Stegs (`turn`) und die Abbildung [quer, vom Tor weg] → Feld
 */
type Place = KesselPlace & { centre: number; side: number; turn: number; at: (across: number, out: number) => Point };

/** Liegt [quer, vom Tor weg] in der Fläche samt Rand (fester Außenrand der Welt)? */
const inside = (u: number, o: number) => (u / OUTER.rx) ** 2 + ((o - ry) / OUTER.ry) ** 2 < 1;

/**
 * Wo die Wolkenwelt liegt: Bett und alle Felder samt Rand (ohne sie zu bauen); hängt nicht vom Seed ab. Gerade hinter
 * dem Gang oder, wenn der Kern sie gerückt hat (`Gang.aside`, Umbau U4 #48), neben ihm
 */
export function placeWolken(_seed: number, gang: Gang, beyond: Beyond): Place {
  const { centre, side, turn } = gang.aside ?? { centre: straightCentre(gang, beyond, WOLKEN_ROOM), side: 0, turn: 0 };
  const at = (u: number, o: number) => gang.at(side + u, centre - ry + o);
  const cells: Point[] = [];
  for (let o = ry - OUTER.ry; o <= ry + OUTER.ry; o++)
    for (let u = -OUTER.rx; u <= OUTER.rx; u++) if (inside(u, o)) cells.push(at(u, o));
  return { bed: at(...WOLKEN.isles.kuschel.at), cells, centre, side, turn, at };
}

const sky = (): Cell => ({ h: 0, ground: 'sky', deco: null, region: 'wolken', solid: false, biome: 'wolken' });
const cloud = (h: number): Cell => ({
  h,
  ground: 'cloud',
  deco: null,
  region: 'wolken',
  solid: false,
  biome: 'wolken',
});
/** Wolkenwulst am Rand: fest, federt zurück (mitwachsen-edge.ts) */
const puff = (h: number): Cell => ({ ...cloud(h), deco: 'cloudpuff', solid: true, region: 'border' });

/** Was eine Insel an [quer, vom Tor weg] ist: Boden innen, Wulst am Rand (ein Feld breit, 4er-dicht), sonst nichts */
function isleAt(isle: Isle, u: number, o: number): 'floor' | 'rim' | null {
  const d = Math.hypot(u - isle.at[0], o - isle.at[1]);
  return d < isle.r - 1 ? 'floor' : d < isle.r ? 'rim' : null;
}

/**
 * Höhe des Bodens einer Insel an [quer, vom Tor weg]: ihr innerster Ring am Wulst trägt `rim`, sonst `h`; ein Berg
 * (`peak`) steigt in Ringen um seinen Gipfel, je `run` Felder eine Stufe, nie unter `h`
 */
export function floorH(isle: Isle, u: number, o: number): number {
  const { peak } = isle;
  if (peak) return Math.max(isle.h, peak.h - Math.floor(Math.hypot(u - peak.at[0], o - peak.at[1]) / peak.run));
  return isle.rim !== undefined && Math.hypot(u - isle.at[0], o - isle.at[1]) >= isle.r - 2 ? isle.rim : isle.h;
}

/**
 * Boden an [quer, vom Tor weg] über alle Inseln `isles` (Naht, Umbau U1): Wo eine Insel Boden hat, ist Boden, so hoch
 * wie der höchste Boden dort (`floorH`, nie die zuletzt gebaute Insel); Wulst nur, wo keine Insel Boden hat, so hoch wie
 * der höchste Boden innen an ihm (Blütenwolke: ihr Rand, Berg: sein Hang); sonst null (Himmel)
 */
export function groundAt(isles: readonly Isle[], u: number, o: number): { kind: 'floor' | 'rim'; h: number } | null {
  let floor = -Infinity;
  let rim = -Infinity;
  for (const isle of isles) {
    const z = isleAt(isle, u, o);
    if (z === 'floor') floor = Math.max(floor, floorH(isle, u, o));
    else if (z === 'rim') rim = Math.max(rim, floorH(isle, u, o));
  }
  if (floor > -Infinity) return { kind: 'floor', h: floor };
  return rim > -Infinity ? { kind: 'rim', h: rim } : null;
}

/**
 * Regenbogenbrücke zwischen zwei Inseln: Felder [quer, vom Tor weg] auf dem Band der Breite `WOLKEN.wide` zwischen
 * ihren Mitten, außerhalb der Böden beider Inseln, mit Höhe je Fortschritt über die Brücke (von Boden zu Boden: vorn die
 * der ersten, ab der Mitte die der zweiten Insel, mit `ends` diese beiden Höhen; mit `top` liegt das mittlere Stück `WOLKEN.peak` auf dieser Höhe, so
 * werden Buckel und Bogen) und Band des Regenbogens quer zur Brücke (0 … 5, `RAINBOW_SOFT`)
 */
export function bridgeCells(
  a: Isle,
  b: Isle,
  { top, shift = 0, ends = [a.h, b.h] }: Pick<Bridge, 'top' | 'shift' | 'ends'> = {},
): Map<string, { u: number; o: number; h: number; band: number }> {
  const [dx, dy] = [b.at[0] - a.at[0], b.at[1] - a.at[1]];
  const len = Math.hypot(dx, dy);
  const half = WOLKEN.wide / 2;
  // Fortschritt von Boden zu Boden: 0 am Wulst der ersten, 1 am Wulst der zweiten Insel (quer verschoben: kürzer im Boden)
  const chord = (r: number) => Math.sqrt(Math.max(0, (r - 1) ** 2 - shift ** 2));
  const [t0, t1] = [chord(a.r) / len, 1 - chord(b.r) / len];
  const heightAt = (t: number) => {
    const p = (t - t0) / (t1 - t0);
    if (top !== undefined && Math.abs(p - 0.5) <= WOLKEN.peak / 2) return top;
    return p < 0.5 ? ends[0] : ends[1];
  };
  const out = new Map<string, { u: number; o: number; h: number; band: number }>();
  const pad = 3 + Math.abs(shift);
  const [u0, u1] = [Math.min(a.at[0], b.at[0]) - pad, Math.max(a.at[0], b.at[0]) + pad];
  const [o0, o1] = [Math.min(a.at[1], b.at[1]) - pad, Math.max(a.at[1], b.at[1]) + pad];
  for (let o = o0; o <= o1; o++)
    for (let u = u0; u <= u1; u++) {
      const t = ((u - a.at[0]) * dx + (o - a.at[1]) * dy) / len ** 2;
      const s = ((u - a.at[0]) * dy - (o - a.at[1]) * dx) / len - shift; // quer zur Brücke
      if (t < 0 || t > 1 || Math.abs(s) > half) continue;
      if (isleAt(a, u, o) === 'floor' || isleAt(b, u, o) === 'floor') continue;
      const band = Math.min(RAINBOW_SOFT.length - 1, Math.floor(((s + half) / (2 * half)) * RAINBOW_SOFT.length));
      out.set(key(u, o), { u, o, h: heightAt(t), band });
    }
  return out;
}

/**
 * Brückenkopf einer Brücke (`from`, die Seite zum Bett hin): ihr Feld, das an den Boden der Insel `from` grenzt, möglichst
 * in der mittleren Spur [quer, vom Tor weg]. Auch für die Brückenschalter (#34)
 */
export function bridgeHead(b: Bridge): readonly [number, number] {
  const [from, to] = [WOLKEN.isles[b.from], WOLKEN.isles[b.to]];
  const near = (u: number, o: number) => Math.hypot(u - from.at[0], o - from.at[1]);
  const touches = (c: { u: number; o: number }) =>
    [c.u - 1, c.u + 1].some((u) => near(u, c.o) < from.r - 1) ||
    [c.o - 1, c.o + 1].some((o) => near(c.u, o) < from.r - 1);
  const all = [...bridgeCells(from, to, b).values()];
  const cells = all.some(touches) ? all.filter(touches) : all;
  // möglichst mittig in der Spur, dann der Mitte der Insel am nächsten
  const rank = (c: (typeof all)[number]) => Math.abs(c.band - 2.5) * 100 + near(c.u, c.o);
  const head = cells.reduce((a, c) => (rank(c) < rank(a) ? c : a), cells[0]!); // jede Brücke hat Felder (Test)
  return [head.u, head.o];
}

/**
 * Plätze für den Schalter einer Brücke [quer, vom Tor weg], der beste zuerst: neben der Mündung am Brückenkopf auf der
 * Insel `from` (ein Feld zurück auf die Insel, sonst auf Höhe des Kopfs oder zwei zurück; zwei bis drei Felder quer
 * neben der mittleren Spur; nicht im Garten am Bett), so steht
 * er wie ein Pfeiler neben dem Weg auf die Brücke und versperrt keine Spur
 */
export function switchSpots(b: Bridge): (readonly [number, number])[] {
  const [from, to] = [WOLKEN.isles[b.from], WOLKEN.isles[b.to]];
  const [hu, ho] = bridgeHead(b);
  const len = Math.hypot(to.at[0] - from.at[0], to.at[1] - from.at[1]);
  const [du, dv] = [(to.at[0] - from.at[0]) / len, (to.at[1] - from.at[1]) / len];
  const out: (readonly [number, number])[] = [];
  for (const back of [1, 0, 2])
    for (const side of [2, -2, 3, -3]) {
      const p = [Math.round(hu - du * back + dv * side), Math.round(ho - dv * back - du * side)] as const;
      if (isleAt(from, ...p) === 'floor' && !out.some((q) => q[0] === p[0] && q[1] === p[1])) out.push(p);
    }
  return out;
}

/**
 * Die Brückenschalter (#34): je Brücke ein Regenbogen-Kristall auf Wolkensockel am Brückenkopf (`switchSpots`, der erste
 * freie Platz: Wolkenboden ohne Ding, nicht im Garten, auf keiner Plattform), fest; `note` sagt, welche Brücke (`noteOf` ihrer festen Kennung)
 */
function switches(at: Place['at'], map: Map<string, Cell>, put: (p: Point, c: Cell) => void) {
  for (const b of WOLKEN.bridges as readonly Bridge[]) {
    const free = (p: Point) => {
      const c = map.get(key(...p));
      return !!c && c.ground === 'cloud' && !c.deco && !c.solid && !c.garden && !c.portal && c.region === 'wolken';
    };
    const spot = switchSpots(b)
      .map(([u, o]) => at(u, o))
      .find(free);
    if (spot) put(spot, { ...map.get(key(...spot))!, deco: 'rainbowswitch', solid: true, note: noteOf(b.id) });
  }
}

/**
 * Platz des Gieß-Wölkchens am Bett `bed`: seitlich neben dem Regenbogendach, auf der Seite weiter weg von Mitte der
 * Ankunftswolke und (seit U6 #50) Kopf von Brücke C: in Lage Nord stand es sonst 1,4 Felder neben ihm
 */
export function rainAt(at: Place['at'], bed: Point): Point {
  const [dx, dy] = WOLKEN.rain;
  const away = [WOLKEN.isles.ankunft.at, ...WOLKEN.bridges.filter((b) => b.id === 'c').map(bridgeHead)];
  const far = (p: Point) => Math.min(...away.map((a) => Math.hypot(p[0] - at(...a)[0], p[1] - at(...a)[1])));
  const [left, right] = [-dx, dx].map((d): Point => [bed[0] + d, bed[1] + dy]) as [Point, Point];
  return far(left) > far(right) ? left : right;
}

/**
 * Die Wolkenwelt in die Karte bauen (`map`, dort liegt schon der Gang durch den Felsring): Himmel, Wolkensteg vom Gang
 * zur Ankunftswolke, Inseln mit Wulst, Brücke mit Geländer, Zuhause. Liefert Bett, Felder (`realm`), Wohnplätze (noch
 * ohne Tiere), den Platz des Klangsteins des Tors und den Klangstein am Wolkenbett (`more`); ein Portal hat sie noch nicht
 */
export function buildWolken(
  seed: number,
  gang: Gang,
  beyond: Beyond,
  passage: (x: number, y: number) => Cell,
  map: Map<string, Cell>,
): Kessel {
  const place = placeWolken(seed, gang, beyond);
  const { at, bed } = place;
  const realm = new Set<string>();
  const put = (p: Point, c: Cell) => {
    map.set(key(...p), c);
    realm.add(key(...p));
  };
  for (const p of place.cells) put(p, sky());
  const onSteg = steg(gang, place, passage, map, put);
  // Gang ab seiner Mitte gehört zur Wolkenwelt (dort wechselt die Tieranzeige), wie bei Gletschertal und Grotte
  for (let t = gang.depth + 1 + Math.floor((gang.end - gang.depth) / 2); t <= gang.end; t++)
    for (let u = -gang.half - gang.wall; u <= gang.half + gang.wall; u++) realm.add(key(...gang.at(u, t)));
  const nook: Isle = { at: nookAt(at, bed), ...WOLKEN.nook };
  const isles: readonly Isle[] = [...Object.values(WOLKEN.isles), nook];
  for (let o = ry - OUTER.ry; o <= ry + OUTER.ry; o++)
    for (let u = -OUTER.rx; u <= OUTER.rx; u++) {
      const g = groundAt(isles, u, o);
      if (g?.kind === 'floor')
        put(at(u, o), cloud(g.h)); // Boden geht vor Wulst und Steg
      else if (g && map.get(key(...at(u, o)))?.ground === 'sky') put(at(u, o), puff(g.h));
    }
  for (const b of WOLKEN.bridges as readonly Bridge[])
    bridge(WOLKEN.isles[b.from], WOLKEN.isles[b.to], b, noteOf(b.id), at, map, put);
  const home = placeHome('wolken', bed);
  homeGround(seed, home, at, put);
  const { at: mid } = WOLKEN.isles.blueten;
  for (const [du, dv] of WOLKEN.bushes)
    put(at(mid[0] + du, mid[1] + dv), { ...cloud(WOLKEN.isles.blueten.h), deco: 'rainbowbush', solid: true });
  keepLane(at, map);
  const portal = platforms(at, nook.at, bed, map, put);
  put(at(...WOLKEN.gateStone), {
    ...cloud(WOLKEN.isles.ankunft.h),
    deco: 'klangstein',
    solid: true,
    story: 'wolken-offen',
  });
  switches(at, map, put); // Brückenschalter (#34): vor der Suche, was man erreicht, damit niemand dort wohnt
  placeFlock(at, map, put); // Wolkenhaufen auf der Hüpfwolke und Sternchen auf der Sternwolke (#35), ebenso
  placePlay(at, map, put); // Spielorte (#26): Trampolin, Rutsche, Glitzerbrunnen, Sternenteich, Pusteblumen, ebenso
  const heads: Heads = { head: bridgeHead, spots: switchSpots };
  placeLanterns(at, heads, map, put); // Sternlaternen der Füllung (U5 #49), ebenso
  // zu Fuß vom Bett, dazu die Sternwolke von den Halten der Trage-Wölkchen aus (dorthin führt kein Weg zu Fuß)
  const halts = WOLKEN.ferries.flatMap((f) => [at(...f.home), at(...f.out)]);
  const reach = reachOf([...home.wake, ...WOLKEN.ferries.map((f) => at(...f.out))], map);
  // was man nicht erreichen kann (etwa der Streifen hinter der Rückwand des Regenbogendachs), wird Wolkenwulst: keine
  // Ecke, die man sieht, aber nie betritt
  for (const k of realm) {
    const c = map.get(k);
    if (c && c.region === 'wolken' && stand(c) && !reach.has(k)) map.set(k, puff(c.h));
  }
  const star = starOf(at); // Boden der Sternwolke: Dort wohnt niemand
  const spots = spotsOf(
    reach,
    map,
    (x, y) =>
      star.has(key(x, y)) || halts.some(([hx, hy]) => hx === x && hy === y) || gangCell(gang, place, onSteg, x, y),
  );
  const rain = rainAt(at, bed);
  const spawns = spawnsOf(seed, at, bed, rain, new Set(spots.map((p) => key(...p))));
  adornWolken(seed, at, heads, bed, rain, map); // flache Füllung (U5 #49) ganz zuletzt: Sie würfelt nichts neu
  return {
    bed,
    realm,
    spots,
    spawns,
    stone: at(...WOLKEN.gateStone), // Klangstein des Tors, zweite Fassung (`wolken-offen`)
    more: [['wolkenbett', [bed[0] + CLOUD_STONE[0], bed[1] + CLOUD_STONE[1]]]],
    portal: [CLOUD_PORTAL, portal],
  };
}

/**
 * Mitte der Ausbuchtung der Kuschelwolke [quer, vom Tor weg], `portalRing` vom Bett: außen quer (zwei zum Tor hin), sonst
 * zum Tor hin, wo sie nicht hinter dem Regenbogendach liegt (Karte: nördlich des Betts). Seit U6 #50 (Regel aus U1; bis
 * dahin innen quer, seit U5 vier Felder vor dem Portal am Tor); ≥ 4 vom Weg, ≥ 6 vom Portal am Tor, ≥ 2 von der Schleife
 */
function nookAt(at: Place['at'], bed: Point): Isle['at'] {
  const [[u, o], ring] = [WOLKEN.isles.kuschel.at, HOMES.wolken.portalRing];
  const sides = [[u - ring, o - 2] as const, [u, o - ring] as const];
  return sides.find((p) => at(...p)[1] - bed[1] >= -2) ?? sides[0]!;
}

/**
 * Die beiden Plattformen des Portals der Wolkenwelt (3 × 3 auf Wolkenboden): auf der Ankunftswolke (`WOLKEN.portal`)
 * und im Kreis um das Wolkenbett auf der Ausbuchtung der Kuschelwolke (`WOLKEN.nook`). Es erwacht, sobald die Figur am
 * Wolkenbett ankommt (`bed`)
 */
function platforms(
  at: Place['at'],
  nook: Isle['at'],
  bed: Point,
  map: Map<string, Cell>,
  put: (p: Point, c: Cell) => void,
): Portal {
  const portal: Portal = { gate: at(...WOLKEN.portal), home: at(...nook), bed };
  for (const side of ['gate', 'home'] as const)
    for (const { x, y, at: part } of platformCells(portal[side]))
      put([x, y], {
        ...cloud(map.get(key(x, y))?.h ?? 1),
        deco: part === 'centre' ? 'portal' : 'portalrim',
        portal: { id: CLOUD_PORTAL, side, at: part },
      });
  return portal;
}

const WOLKEN_REGION = REGIONS.find((r) => r.id === 'wolken')!; // die Gegend gibt es immer (mitwachsen.ts)

/**
 * Wohnorte der Tiere je Insel (`WOLKEN.animals`): Das erste Tier jeder Art wohnt nah an seinem Platz auf seiner Insel
 * (der Flamingo an der Pfütze des Gieß-Wölkchens `rain`), die anderen drei verteilt der Seed über dieselbe Insel
 * (`findSpawns` je Insel mit den Wohnplätzen `spots` auf ihrem Boden)
 */
function spawnsOf(seed: number, at: Place['at'], bed: Point, rain: Point, spots: ReadonlySet<string>) {
  const spawns = new Map<string, Point>();
  for (const id of Object.keys(WOLKEN.isles) as IsleId[]) {
    const kinds = WOLKEN.animals.filter((a) => a.isle === id);
    if (!kinds.length) continue;
    const isle = WOLKEN.isles[id];
    const land: Point[] = [];
    for (let o = isle.at[1] - isle.r; o <= isle.at[1] + isle.r; o++)
      for (let u = isle.at[0] - isle.r; u <= isle.at[0] + isle.r; u++)
        if (isleAt(isle, u, o) === 'floor' && spots.has(key(...at(u, o)))) land.push(at(u, o));
    const animals = kinds.map(({ species, at: spot }) => {
      const p = spot === 'rain' ? rain : at(isle.at[0] + spot[0], isle.at[1] + spot[1]);
      return { species, at: [p[0] - bed[0], p[1] - bed[1]] as Point };
    });
    const region: Region = { ...WOLKEN_REGION, animals };
    for (const [k, p] of findSpawns(seed, region, land, bed)) spawns.set(k, p);
  }
  return spawns;
}

/**
 * Schleife der Glitzerblase (`WOLKEN.lane`): Felder einer Ellipse um die Himmelsmitte, je eines neben dem vorigen,
 * geschlossen, ab dem Feld am nächsten bei `start` (dem künftigen Blasensteg) als [quer, vom Tor weg]
 */
export function lanePath(): Point[] {
  const { at, rx, ry: ly, start } = WOLKEN.lane;
  const steps = 48;
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    points.push([Math.round(at[0] + rx * Math.cos(a)), Math.round(at[1] + ly * Math.sin(a))]);
  }
  const loop = flightPath(points).slice(0, -1); // das letzte Feld ist wieder das erste
  const near = (p: Point) => Math.hypot(p[0] - start[0], p[1] - start[1]);
  const first = loop.reduce((best, p, i) => (near(p) < near(loop[best]!) ? i : best), 0);
  return [...loop.slice(first), ...loop.slice(0, first)];
}

/** Die Schleife der Glitzerblase freihalten: ihre Felder bleiben Himmel und tragen `Cell.lane` (ihr Platz in der Runde) */
function keepLane(at: Place['at'], map: Map<string, Cell>) {
  lanePath().forEach(([u, o], i) => {
    const k = key(...at(u, o));
    const c = map.get(k);
    if (c?.ground === 'sky') map.set(k, { ...c, lane: { ride: 'blase', part: 'open', at: i } });
  });
}

/**
 * Wolkensteg vom Ende des Gangs bis auf die Ankunftswolke: Boden wie im Gang, daneben Wulst; gehört zur Wolkenwelt.
 * Gerade oder, wenn die Welt neben dem Gang liegt (Umbau U4 #48), mit einer Ecke (`stegOf`): Wulst dann ringsum, auch
 * schräg, wo kein Fels steht (`map`: Felsring und Gang). Liefert seine Felder als "x,y" (dort wohnt kein Tier)
 */
function steg(
  gang: Gang,
  place: Place,
  passage: (x: number, y: number) => Cell,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const mouth = place.centre - ry + 1; // erste Reihe auf dem Boden der Ankunftswolke
  const out = new Set<string>();
  // ohne die lockeren Puffs der Landschaft: auf dem Steg sieht nur der feste Wulst wie Wolkenbausch aus
  const floor = (p: Point) => put(p, { ...passage(...p), deco: null, region: 'wolken', biome: 'wolken' });
  if (!place.side) {
    for (let t = gang.end + 1; t <= mouth; t++)
      for (let u = -gang.half - 1; u <= gang.half + 1; u++) {
        const p = gang.at(u, t);
        if (Math.abs(u) <= gang.half) floor(p);
        else put(p, puff(1));
      }
    return out; // der gerade Steg gehört zum Streifen des Gangs (`gangCell`)
  }
  const cells = stegOf(gang, place, mouth);
  for (const [u, t] of cells) {
    floor(gang.at(u, t));
    out.add(key(u, t));
  }
  // Wulst ringsum, auch schräg; neben dem Ende des Gangs nur, wo der Felsring schon endet (dort ist sonst der Fels die Wand)
  const wall = (u: number, t: number) =>
    t > gang.end || (Math.abs(u) > gang.half + gang.wall && !map.has(key(...gang.at(u, t))));
  for (const [u, t] of cells)
    for (const [du, dt] of AROUND)
      if (!out.has(key(u + du, t + dt)) && t + dt <= mouth && wall(u + du, t + dt))
        put(gang.at(u + du, t + dt), puff(1));
  for (const [u, t] of cells) for (const [du, dt] of AROUND) out.add(key(u + du, t + dt));
  return new Set([...out].map((k) => key(...gang.at(...(k.split(',').map(Number) as [number, number])))));
}

/** Felder des Bodens der Sternwolke als "x,y" */
function starOf(at: Place['at']): Set<string> {
  const { stern } = WOLKEN.isles;
  const out = new Set<string>();
  for (let o = stern.at[1] - stern.r; o <= stern.at[1] + stern.r; o++)
    for (let u = stern.at[0] - stern.r; u <= stern.at[0] + stern.r; u++)
      if (isleAt(stern, u, o) === 'floor') out.add(key(...at(u, o)));
  return out;
}

/**
 * Wohnplätze der Tiere: erreichbare Felder auf Wolkenboden der Gegend ohne Ding (Trampolin, Pusteblume), nicht im
 * Garten, auf einer Plattform oder wo
 * `away` es sagt (Sternwolke, Halte der Trage-Wölkchen, Steg und Gang)
 */
function spotsOf(reach: ReadonlySet<string>, map: ReadonlyMap<string, Cell>, away: (x: number, y: number) => boolean) {
  return [...reach].flatMap((k) => {
    const c = map.get(k)!; // nur Felder der Karte sind erreichbar
    const [x, y] = k.split(',').map(Number) as [number, number];
    const ok = c.region === 'wolken' && !c.garden && !c.portal && !c.deco && c.ground === 'cloud';
    return ok && !away(x, y) ? [[x, y] as Point] : [];
  });
}

/** Gehört das Feld zum Steg (`onSteg`, mit Ecke) oder zum Gang samt geradem Steg (dort wohnt kein Tier)? */
function gangCell(gang: Gang, place: Place, onSteg: ReadonlySet<string>, x: number, y: number) {
  if (onSteg.has(key(x, y))) return true;
  const [ox, oy] = gang.at(0, 0);
  const [ax, ay] = gang.at(1, 0);
  const [tx, ty] = gang.at(0, 1);
  const u = (x - ox) * (ax - ox) + (y - oy) * (ay - oy);
  const t = (x - ox) * (tx - ox) + (y - oy) * (ty - oy);
  return Math.abs(u) <= gang.half + 1 && t <= (place.side ? gang.end : place.centre - ry + 1);
}

/**
 * Brücke mit Geländer: Regenbogenboden auf dem Band (`note`: welche Brücke, `noteOf` ihrer festen Kennung, 0 = A …
 * 4 = E, für ihren Schalter), ringsum (auch schräg) fester Wulst, wo sonst Himmel wäre
 */
function bridge(
  a: Isle,
  b: Isle,
  how: Bridge,
  note: number,
  at: Place['at'],
  map: Map<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const cells = bridgeCells(a, b, how);
  for (const { u, o, h, band } of cells.values())
    put(at(u, o), { ...cloud(h), ground: 'rainbow', color: RAINBOW_SOFT[band], note });
  for (const { u, o, h } of cells.values())
    for (const [du, dv] of AROUND) {
      if (cells.has(key(u + du, o + dv))) continue;
      const p = at(u + du, o + dv);
      if (map.get(key(...p))?.ground === 'sky') put(p, puff(h));
    }
}

/**
 * Zuhause auf der Kuschelwolke: Wiese (mit Wolkenklee), Wolkenbett, Wolkentrog, Wolkenschale, Klangstein, Regenbogendach
 * mit fester Rückwand, Gieß-Wölkchen
 */
function homeGround(seed: number, h: Homestead, at: Place['at'], put: (p: Point, c: Cell) => void) {
  const [bx, by] = h.bed;
  const base = WOLKEN.isles.kuschel.h;
  const meadow = (): Cell => ({ ...cloud(base), garden: true });
  const fixed = (deco: Cell['deco']): Cell => ({ ...meadow(), deco, solid: true });
  const keep = new Set([h.food, h.water, ...h.wake].map((p) => key(...p)));
  for (let dy = -h.meadow; dy <= h.meadow; dy++)
    for (let dx = -h.meadow; dx <= h.meadow; dx++) {
      if (Math.hypot(dx, dy) > h.meadow + 0.5) continue;
      const free = !keep.has(key(bx + dx, by + dy)) && Math.hypot(dx, dy) > h.clear;
      const clover = free && rand01(seed, bx + dx, by + dy, 91) < WOLKEN.clover;
      put([bx + dx, by + dy], clover ? { ...meadow(), deco: 'cloudclover' } : meadow());
    }
  put(h.bed, { ...cloud(base), deco: 'bed', solid: true });
  put(h.food, fixed('cloudtrough'));
  put(h.water, fixed('cloudbowl'));
  put([bx + CLOUD_STONE[0], by + CLOUD_STONE[1]], { ...fixed('klangstein'), story: 'wolkenbett' });
  const { x0, y0, x1, y1 } = h.shelter;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put([x, y], { ...meadow(), roof: true });
  for (let x = x0; x <= x1; x++) put([x, y0 - 1], fixed('rainbowroof')); // Rückwand, ihre Mitte ist `shelterStem`
  put(rainAt(at, h.bed), { ...cloud(base), deco: 'raincloud', solid: true });
}

const stand = (c: Cell | undefined) => !!c && !c.solid && !c.gate && c.ground !== 'water' && c.ground !== 'sky';

/** Felder, die vom Bett aus zu Fuß erreichbar sind (eine Stufe hinauf, herunter immer), als "x,y" */
export function reachOf(wake: readonly Point[], map: ReadonlyMap<string, Cell>): Set<string> {
  const seen = new Set<string>();
  const queue = wake.filter(([x, y]) => stand(map.get(key(x, y))));
  for (const [x, y] of queue) seen.add(key(x, y));
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    const c = map.get(key(x, y))!; // nur Felder, auf denen man steht, kommen in die Liste
    for (const [dx, dy] of NEIGHBOURS) {
      const k = key(x + dx, y + dy);
      const n = map.get(k);
      if (seen.has(k) || !stand(n) || n!.h - c.h > 1) continue;
      seen.add(k);
      queue.push([x + dx, y + dy]);
    }
  }
  return seen;
}
