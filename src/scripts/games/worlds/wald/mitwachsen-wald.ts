// Wald-Welt „Der Baumwald“ hinter dem Tor im Spechtbaum (Gegend 'wald') – rein und deterministisch: Derselbe Seed
// ergibt dieselbe Welt. Grundriss (Aufgabe 1 des Plans docs/games/waldwelt.md, #147): Vom Ende des Gangs führt ein
// Waldweg zwischen Tannendickicht in den runden Waldkessel. Gleich links das Waldbett im hohlen Fuß eines dicken Baums
// (ebenerdig: Wiese, Futter, Wasser und Kreis der Portale auf einem Boden), in der Mitte der Riesenbaum auf einem flachen
// Hügel (eine Stufe) mit Wurzeln und dem Wurzelbogen, darum der Ringweg aus Laub und Sand. An ihm die Orte: links die
// Blätterlichtung, links hinten der Eichenhain, hinten der Kauzbaum, rechts hinten die Tannenecke mit der Quelle am
// Moosfelsen. Ganz rechts außerhalb des Rings der kurze Bach mit Trittsteinen und Biberdamm bis in den Biberteich; er
// berührt weder den Rand noch die Mitte, um Quelle und Teich herum ist Boden. Bäume stehen in Gruppen an den Orten
// (`WALD.groves`), fest gesetzt, mit Abstand zum Weg und zueinander. Ringsum das Tannendickicht (`dickicht`, fest;
// seit Aufgabe 2 mit Dachplatte, Moospolstern und Nebel, mitwachsen-wald-rand-look.ts). Die Lage gerade hinter dem Gang wie das Gletschertal (`straightCentre`); wäre der Weg dort
// lang, rückt der Wald neben seinen Gang (`Gang.aside`, wie Wolken- und Lava-Welt). Der Grundriss hängt nicht vom Seed
// ab (`waldPlan`). Teil des Welt-Pakets der Wald-Welt (index.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import { hash } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import {
  WALD,
  WALD_ROOM,
  type Spot,
  type WaldTree,
  type ZoneId,
} from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell } from '../../mitwachsen-cell';
import { placeHome, type Homestead } from '../../mitwachsen-home';
import { gangCoords, stegOf, straightCentre } from '../../mitwachsen-behind';
import type { Beyond, Gang, Kessel, KesselPlace } from '../../mitwachsen-pack-types';
import { placeHoles, spawnsOf } from './mitwachsen-wald-tiere';
import { placeGondel } from './mitwachsen-gondel-place';
import { placeRutsche } from './mitwachsen-rutsche-place';

const { rx, ry } = WALD.shape;
const OUTER = { rx: rx + WALD.margin, ry: ry + WALD.margin };
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const AROUND = [...NEIGHBOURS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const key = (x: number, y: number) => `${x},${y}`;

/**
 * Art eines Felds im Grundriss: Waldboden, Weg (Ringweg und Waldweg der Ankunft), Wasser (Bach und Teich), Trittstein
 * und Biberdamm (begehbar über dem Wasser), Stamm des Riesenbaums (fest), Wurzel (seit Aufgabe 5 ein flacher Buckel,
 * begehbar), Fuß des Wurzelbogens (`knee`, fest), Wurzelbogen (begehbar), Baum, Moosfelsen an der Quelle (fest),
 * Tannendickicht am Rand (fest); seit Aufgabe 4 die Biberburg im Teich und der hohle Weidenstumpf an den Trittsteinen
 * (beide fest); seit Aufgabe 5 die Orte, die antworten: Stapel Rindenschiffchen (fest), Landeplatz, Laubhaufen,
 * Pfosten (fest) und Hölzer der Klanghölzer, Baumscheiben des Zahlenpfads (auf dem Ringweg), Beerenbüsche (fest);
 * seit Aufgabe 10 der Klangstein des Tors an der Ankunft (fest, erzählt `wald-offen`)
 */
export type PlanKind =
  | 'floor'
  | 'path'
  | 'water'
  | 'stone'
  | 'dam'
  | 'trunk'
  | 'root'
  | 'knee'
  | 'arch'
  | 'tree'
  | 'rock'
  | 'thicket'
  | 'burg'
  | 'stump'
  | 'stapel'
  | 'anleger'
  | 'laub'
  | 'post'
  | 'klang'
  | 'zahl'
  | 'bush'
  | 'klangstein';
/**
 * Ein Feld des Grundrisses [quer, vom Riesenbaum weg]: Art, Höhe; `zone` die Gegend, in der es liegt; `tree` die Art
 * eines Baums; `keep`: bleibt eben und frei (Zuhause, Station der Eichelgondel, Wurzelbogen, Klangstein); `note`: Ton
 * eines Klangholzes (0 … 4) bzw. Zahl einer Baumscheibe des Zahlenpfads (1 … 5)
 */
export type PlanCell = {
  u: number;
  v: number;
  kind: PlanKind;
  h: number;
  zone?: ZoneId;
  tree?: WaldTree;
  keep?: true;
  note?: number;
};

/** Liegt [quer, vom Riesenbaum weg] in der Fläche (ohne das Tannendickicht)? Ellipse, hinten die Ecken abgeschnitten */
export const inShape = (u: number, v: number) => (u / rx) ** 2 + (v / ry) ** 2 < 1 && Math.abs(u) + v <= WALD.corner;

/** Abstand eines Punkts von der Strecke a–b */
function segDist(u: number, v: number, a: Spot, b: Spot): number {
  const [du, dv] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv || 1)));
  return Math.hypot(u - a[0] - t * du, v - a[1] - t * dv);
}

/** Ist [quer, vom Riesenbaum weg] Wasser: Bach (samt der Stelle an der Quelle) oder Biberteich? */
export function waterAt(u: number, v: number): boolean {
  const { brook, pond } = WALD;
  if (((u - pond.at[0]) / pond.rx) ** 2 + ((v - pond.at[1]) / pond.ry) ** 2 < 1) return true;
  return brook.path.slice(1).some((b, i) => segDist(u, v, brook.path[i]!, b) < brook.half + 1e-9);
}

/** Liegt [quer, vom Riesenbaum weg] auf dem Stamm des Riesenbaums (`trunk` × `trunk` um die Mitte)? */
export const onTrunk = (u: number, v: number) => {
  const half = WALD.tree.trunk / 2;
  return u >= -half && u < half && v >= -half && v < half;
};

/** Liegt [quer, vom Riesenbaum weg] auf dem Hügel des Riesenbaums (eine Stufe hoch)? */
export const onHill = (u: number, v: number) => Math.hypot(u + 0.5, v + 0.5) <= WALD.tree.hill;

/** Liegt [quer, vom Riesenbaum weg] auf dem Ringweg (Laub und Sand, eigene helle Farbe; Aufgabe 2)? */
export const ringAt = (u: number, v: number) => Math.abs(Math.hypot(u, v) - WALD.ring.r) <= WALD.ring.wide / 2;

/** Ist [quer, vom Riesenbaum weg] Weg: Ringweg oder Waldweg der Ankunft? */
export function pathAt(u: number, v: number): boolean {
  const { arrival } = WALD;
  return ringAt(u, v) || segDist(u, v, arrival.from, arrival.to) <= arrival.wide / 2;
}

/** Gegend an [quer, vom Riesenbaum weg] (die erste, in deren Kreis es liegt) */
export function zoneAt(u: number, v: number): ZoneId | undefined {
  return (Object.entries(WALD.zones) as [ZoneId, { at: Spot; r: number }][]).find(
    ([, z]) => Math.hypot(u - z.at[0], v - z.at[1]) < z.r,
  )?.[0];
}

/** Die drei Felder des Wurzelbogens [quer, vom Riesenbaum weg] */
export const archSpots = (): Spot[] => [0, 1, 2].map((i): Spot => [WALD.tree.arch.from - i, WALD.tree.arch.v]);

/**
 * Die beiden Füße des Wurzelbogens gleich neben dem Durchgang [quer, vom Riesenbaum weg]: Hier steigt die große Wurzel
 * zum Bogen auf (fest, Aufgabe 5). Alle anderen Felder der Wurzeln sind flach und begehbar
 */
export const kneeSpots = (): Spot[] => {
  const { from, v } = WALD.tree.arch;
  return [
    [from + 1, v],
    [from - 3, v],
  ];
};

/** Felder der Wurzeln des Riesenbaums (fest), samt der großen Wurzel nach Westen ohne ihren Bogen */
export function rootSpots(): Spot[] {
  const { arch, roots, trunk } = WALD.tree;
  const big: Spot[] = [];
  for (let u = -trunk / 2 - 1; u >= arch.to; u--) if (u > arch.from || u < arch.from - 2) big.push([u, arch.v]);
  return [...roots.flat(), ...big];
}

/** Felder der Biberburg im Biberteich [quer, vom Riesenbaum weg] (Aufgabe 4) */
export function burgSpots(): Spot[] {
  const { at, size } = WALD.burg;
  return Array.from({ length: size * size }, (_, i): Spot => [at[0] + (i % size), at[1] + Math.floor(i / size)]);
}

/** Felder eines freien Platzes: Mitte `at`, `r` Felder ringsum (Schachbrett) */
const pad = (at: Spot, r: number): Spot[] =>
  Array.from({ length: (2 * r + 1) ** 2 }, (_, i) => [
    at[0] - r + (i % (2 * r + 1)),
    at[1] - r + Math.floor(i / (2 * r + 1)),
  ]);

/**
 * Abstand jedes Felds des Rands von der Fläche, gezählt wie Schritte, auch schräg (1 … `WALD.margin`), als "u,v"; die
 * Fläche selbst 0. Weiter weg gehört nichts mehr zur Welt
 */
function rimOf(): Map<string, number> {
  const out = new Map<string, number>();
  let ring: [number, number][] = [];
  for (let v = -OUTER.ry; v <= OUTER.ry; v++)
    for (let u = -OUTER.rx; u <= OUTER.rx; u++)
      if (inShape(u, v)) {
        out.set(key(u, v), 0);
        ring.push([u, v]);
      }
  for (let d = 1; d <= WALD.margin; d++) {
    const next: [number, number][] = [];
    for (const [u, v] of ring)
      for (const [du, dv] of AROUND)
        if (!out.has(key(u + du, v + dv))) {
          out.set(key(u + du, v + dv), d);
          next.push([u + du, v + dv]);
        }
    ring = next;
  }
  return out;
}

/** Feld des Grundrisses vor den Bäumen: Rand, Wasser, Stamm, Hügel, Weg oder Waldboden */
function baseCell(u: number, v: number, rim: number): PlanCell {
  if (rim > 0) return { u, v, kind: 'thicket', h: WALD.floor };
  const hill = onHill(u, v) ? WALD.floor + 1 : WALD.floor;
  const zone = zoneAt(u, v);
  const at = { u, v, ...(zone && { zone }) };
  if (onTrunk(u, v)) return { ...at, kind: 'trunk', h: hill };
  if (waterAt(u, v)) {
    if (v === WALD.stones.v) return { ...at, kind: 'stone', h: WALD.floor };
    if (v === WALD.dam.v) return { ...at, kind: 'dam', h: WALD.floor };
    return { ...at, kind: 'water', h: 0 };
  }
  if (pathAt(u, v)) return { ...at, kind: 'path', h: hill };
  return { ...at, kind: 'floor', h: hill };
}

let plan: Map<string, PlanCell> | undefined;
/**
 * Der Grundriss der Wald-Welt [quer, vom Riesenbaum weg] als "u,v" (einmal gerechnet, hängt nicht vom Seed ab):
 * Waldboden, Hügel mit Stamm, Wurzeln und Wurzelbogen, Ringweg und Waldweg, Bach mit Trittsteinen und Biberdamm,
 * Biberteich, Moosfelsen an der Quelle, Baumgruppen, Tannendickicht ringsum. Das Zuhause und der Weg vom Gang kommen
 * erst beim Bau dazu (ihr Platz bleibt hier frei: `keep`)
 */
export function waldPlan(): ReadonlyMap<string, PlanCell> {
  if (plan) return plan;
  const out = new Map<string, PlanCell>();
  for (const [k, rim] of rimOf()) {
    const [u, v] = k.split(',').map(Number) as [number, number];
    out.set(k, baseCell(u, v, rim));
  }
  const set = (p: Spot, kind: PlanKind) => {
    const c = out.get(key(...p));
    if (c) Object.assign(c, { kind });
  };
  for (const p of rootSpots()) set(p, 'root');
  for (const p of archSpots()) set(p, 'arch');
  for (const p of kneeSpots()) set(p, 'knee');
  set(WALD.brook.spring, 'rock'); // Moosfelsen an der Quelle
  set(WALD.stump, 'stump'); // hohler Weidenstumpf an den Trittsteinen (Aufgabe 4)
  for (const p of burgSpots()) set(p, 'burg'); // Biberburg im Teich (Aufgabe 4)
  placeOrte(out); // Orte, die antworten (Aufgabe 5)
  // was eben und frei bleibt: Zuhause (an beiden Plätzen des Betts), Station der Eichelgondel, Wurzelbogen samt Zugang,
  // Klangstein des Tors
  const keep = (p: Spot) => {
    const c = out.get(key(...p));
    if (c && (c.kind === 'floor' || c.kind === 'path' || c.kind === 'arch')) c.keep = true;
  };
  for (const c of out.values())
    if ([WALD.bed, WALD.bedTurned].some((b) => Math.hypot(c.u - b[0], c.v - b[1]) <= WALD.home)) keep([c.u, c.v]);
  pad(WALD.station.at, WALD.station.r).forEach(keep);
  for (const [u, v] of archSpots()) pad([u, v], 1).forEach(keep);
  keep(WALD.gateStone);
  plantGroves(out);
  Object.assign(out.get(key(...WALD.gateStone)) ?? {}, { kind: 'klangstein' }); // auf dem freien Platz (Aufgabe 10)
  plan = out;
  return out;
}

/**
 * Die Orte, die antworten, in den Grundriss setzen (Aufgabe 5, `WALD.orte`): Stapel Rindenschiffchen und Landeplatz,
 * Laubhaufen, Klanghölzer (Pfosten an den Enden, dazwischen die Hölzer mit ihren Tönen), Baumscheiben des Zahlenpfads
 * mit ihren Zahlen (bleiben Ringweg), Beerenbüsche. Bäume halten Abstand (`treeFits`: alle Nachbarn Waldboden)
 */
function placeOrte(out: Map<string, PlanCell>) {
  const { stapel, anleger, laub, klang, zahlen, beeren } = WALD.orte;
  const set = (p: Spot, kind: PlanKind, note?: number) => {
    const c = out.get(key(...p));
    if (c) Object.assign(c, { kind }, note === undefined ? {} : { note });
  };
  set(stapel, 'stapel');
  set(anleger, 'anleger');
  for (const p of laub) set(p, 'laub');
  for (let u = klang.from; u <= klang.to; u++)
    if (u === klang.from || u === klang.to) set([u, klang.v], 'post');
    else set([u, klang.v], 'klang', u - klang.from - 1);
  zahlen.forEach((p, i) => set(p, 'zahl', i + 1));
  for (const p of beeren) set(p, 'bush');
}

/**
 * Darf an [quer, vom Riesenbaum weg] ein Baum stehen? Auf freiem Waldboden ohne Hügel, Gegend der Blätterlichtung und
 * Platz, der frei bleibt; alle acht Nachbarn begehbarer Boden (so stellt er keinen Durchgang zu und macht keine
 * Sackgasse), mindestens `WALD.pathGap` Felder (Schachbrett) vom Weg und `WALD.apart` vom nächsten Baum
 */
function treeFits(out: ReadonlyMap<string, PlanCell>, u: number, v: number): boolean {
  const c = out.get(key(u, v));
  if (c?.kind !== 'floor' || c.keep || c.h !== WALD.floor || c.zone === 'lichtung') return false;
  if (AROUND.some(([du, dv]) => out.get(key(u + du, v + dv))?.kind !== 'floor')) return false;
  const g = WALD.pathGap;
  for (let dv = -g + 1; dv <= g - 1; dv++)
    for (let du = -g + 1; du <= g - 1; du++) if (out.get(key(u + du, v + dv))?.kind === 'path') return false;
  const a = WALD.apart;
  for (let dv = -a + 1; dv <= a - 1; dv++)
    for (let du = -a + 1; du <= a - 1; du++) if (out.get(key(u + du, v + dv))?.kind === 'tree') return false;
  return true;
}

/**
 * Baumgruppen setzen (`WALD.groves`, Entwurf D: Gruppen an den Orten statt Streu): je Gruppe die Felder im Umkreis in
 * einer festen, gemischten Reihe (Hash der Lage, nicht des Seeds), so viele, wie passen, bis `count`; die Arten
 * abwechselnd aus `kinds`. Ein Baum mit `first` steht genau in der Mitte seiner Gruppe
 */
function plantGroves(out: Map<string, PlanCell>) {
  WALD.groves.forEach((g, gi) => {
    const spots: Spot[] = [];
    for (let v = Math.floor(g.at[1] - g.r); v <= Math.ceil(g.at[1] + g.r); v++)
      for (let u = Math.floor(g.at[0] - g.r); u <= Math.ceil(g.at[0] + g.r); u++)
        if (Math.hypot(u - g.at[0], v - g.at[1]) <= g.r) spots.push([u, v]);
    spots.sort((a, b) => hash(gi + 1, ...a) - hash(gi + 1, ...b));
    let n = 0;
    for (const [u, v] of spots) {
      if (n >= g.count) break;
      if (!treeFits(out, u, v)) continue;
      Object.assign(out.get(key(u, v))!, { kind: 'tree', tree: g.kinds[n % g.kinds.length] }); // `treeFits` sah das Feld
      n++;
    }
  });
}

const WALK = new Set<PlanKind>(['floor', 'path', 'stone', 'dam', 'root', 'arch', 'anleger', 'laub', 'klang', 'zahl']);
/** Ist ein Feld des Grundrisses begehbar (Boden, Weg, Trittstein, Damm, Wurzel, Wurzelbogen)? */
export const walkable = (c: PlanCell | undefined): c is PlanCell => !!c && WALK.has(c.kind);

/**
 * Lage der Wald-Welt: Mitte (der Riesenbaum; t im Raster des Gangs), quer versetzt um `side` (sonst 0), Reihe der Ecke
 * ihres Wegs vom Gang (`turn`) und die Abbildung [quer, vom Riesenbaum weg] → Feld
 */
type Place = KesselPlace & { centre: number; side: number; turn: number; at: (across: number, out: number) => Point };

/**
 * Platz des Betts im Grundriss: `WALD.bed`, außer die Höhlung (im Norden des Betts, `HOMES.wald.shelter`) läge zur
 * Mündung hin, also Norden im Grundriss nach vorn (zum Gang, `v` kleiner): dann `WALD.bedTurned`
 */
export function bedSpot(gang: Pick<Gang, 'at'>): Spot {
  const [x, y] = gang.at(0, 0);
  return gangCoords(gang, [x, y - 1])[1] < 0 ? WALD.bedTurned : WALD.bed;
}

/**
 * Wo die Wald-Welt liegt: Bett und alle Felder samt Tannendickicht (ohne sie zu bauen); hängt nicht vom Seed ab. Gerade
 * hinter dem Gang oder, wenn der Kern sie gerückt hat (`Gang.aside`, wie Wolken- und Lava-Welt), neben ihm
 */
export function placeWald(_seed: number, gang: Gang, beyond: Beyond): Place {
  const { centre, side, turn } = gang.aside ?? { centre: straightCentre(gang, beyond, WALD_ROOM), side: 0, turn: 0 };
  const at = (u: number, v: number) => gang.at(side + u, centre + v);
  const cells = [...waldPlan().values()].map((c) => at(c.u, c.v));
  return { bed: at(...bedSpot(gang)), cells, centre, side, turn, at };
}

const base = (h: number): Cell => ({ h, ground: 'grass', deco: null, region: 'wald', solid: false, biome: 'wald' });
/**
 * Ein Feld des Tannendickichts am Rand: fest, hier endet die Welt (Aussehen in mitwachsen-wald-rand-look.ts, Antwort
 * beim Dagegenlaufen in mitwachsen-edge.ts)
 */
export const THICKET: Cell = { ...base(WALD.floor), deco: 'dickicht', solid: true, region: 'border' };

/** Ein Feld der Wald-Welt aus dem Grundriss */
export function cellOf(c: PlanCell): Cell {
  switch (c.kind) {
    case 'thicket':
      return THICKET;
    case 'water':
      return { ...base(0), ground: 'water' };
    case 'stone':
      return { ...base(c.h), ground: 'stone', deco: 'trittstein' };
    case 'dam':
      return { ...base(c.h), ground: 'path', deco: 'biberdamm' };
    case 'trunk':
      return { ...base(c.h), deco: 'riesenstamm', solid: true };
    case 'root':
      return { ...base(c.h), deco: 'wurzel' }; // ein flacher Buckel aus Rinde, man läuft darüber (Aufgabe 5)
    case 'knee':
      return { ...base(c.h), deco: 'wurzel', solid: true }; // Fuß des Wurzelbogens
    case 'arch':
      return { ...base(c.h), deco: 'wurzelbogen' };
    case 'rock':
      return { ...base(c.h), deco: 'rock', solid: true };
    case 'burg':
      return { ...base(0), ground: 'water', deco: 'biberburg', solid: true };
    case 'stump':
      return { ...base(c.h), deco: 'weidenstumpf', solid: true };
    case 'tree':
      return { ...base(c.h), deco: 'tree', tree: c.tree, solid: true };
    case 'path':
      // der Ringweg in seiner eigenen hellen Farbe aus Laub und Sand (`trail`, `WALD_RING`), der Waldweg braun wie jeder Weg
      return ringAt(c.u, c.v) ? { ...base(c.h), ground: 'path', trail: true } : { ...base(c.h), ground: 'path' };
    default:
      return orteCell(c) ?? base(c.h);
  }
}

/** Ein Feld eines Orts, der antwortet (Aufgabe 5, worlds/wald/mitwachsen-wald-orte.ts), sonst null */
function orteCell(c: PlanCell): Cell | null {
  switch (c.kind) {
    case 'stapel':
      return { ...base(c.h), deco: 'rindenstapel', solid: true };
    case 'anleger':
      return { ...base(c.h), deco: 'anleger' };
    case 'laub':
      return { ...base(c.h), deco: 'laubhaufen' };
    case 'post':
      return { ...base(c.h), deco: 'klangpfosten', solid: true };
    case 'klang':
      return { ...base(c.h), deco: 'klangholz', note: c.note ?? 0 };
    case 'zahl':
      return { ...base(c.h), ground: 'path', trail: true, deco: 'waldzahl', note: c.note ?? 1 };
    case 'bush':
      return { ...base(c.h), deco: 'bush', solid: true };
    case 'klangstein': // erzählt die zweite Fassung der Wald-Geschichte (Aufgabe 10; Bild und Ton im Kern)
      return { ...base(c.h), deco: 'klangstein', solid: true, story: 'wald-offen' };
    default:
      return null;
  }
}

/**
 * Die Wald-Welt in die Karte bauen (`map`, dort liegt schon der Gang durch den Felsring): Grundriss, Waldweg vom Gang
 * bis in den Kessel, Zuhause im hohlen Baumfuß, Sitzplätze vor den Spechtlöchern. Liefert Bett, Felder (`realm`),
 * Wohnplätze, Wohnorte der acht Arten (Aufgabe 4, `spawnsOf`) und den Platz des Klangsteins des Tors (der Stein selbst
 * steht seit Aufgabe 10 im Grundriss und erzählt `wald-offen`); kein Portal. Seit Aufgabe 6 Station und Baumscheiben
 * der Eichelgondel (`placeGondel`), seit #168 Aufgabe C4 die Baumrutsche (`placeRutsche`)
 */
export function buildWald(
  seed: number,
  gang: Gang,
  beyond: Beyond,
  passage: (x: number, y: number) => Cell,
  map: Map<string, Cell>,
): Kessel {
  const place = placeWald(seed, gang, beyond);
  const { at, bed } = place;
  const realm = new Set<string>();
  const put = (p: Point, c: Cell) => {
    map.set(key(...p), c);
    realm.add(key(...p));
  };
  for (const c of waldPlan().values()) put(at(c.u, c.v), cellOf(c));
  placeGondel(at, map, put); // Station und Baumscheiben der Eichelgondel (Aufgabe 6)
  placeRutsche(at, map, put); // Startbrett, Rinne und Laubkissen der Baumrutsche (#168 Aufgabe C4)
  const onSteg = steg(gang, place, passage, map, put);
  // Gang ab seiner Mitte gehört zur Wald-Welt (dort wechselt die Tieranzeige), wie bei Gletschertal und Wolkenwelt
  for (let t = gang.depth + 1 + Math.floor((gang.end - gang.depth) / 2); t <= gang.end; t++)
    for (let u = -gang.half - gang.wall; u <= gang.half + gang.wall; u++) realm.add(key(...gang.at(u, t)));
  const home = placeHome('wald', bed);
  homeGround(home, map, onSteg, put);
  const reach = reachOf(home.wake, map);
  // was man nicht erreicht, wird Dickicht: keine Ecke, die man sieht, aber nie betritt
  for (const k of realm) {
    const c = map.get(k)!;
    if (c.region === 'wald' && stand(c) && !reach.has(k)) map.set(k, THICKET);
  }
  const away = new Set(pad(WALD.station.at, WALD.station.r).map((p) => key(...at(...p))));
  const spots = [...reach].flatMap((k) => {
    const c = map.get(k)!; // nur Felder der Karte sind erreichbar
    const [x, y] = k.split(',').map(Number) as [number, number];
    const ok = c.region === 'wald' && !c.garden && !c.deco && !c.roof && !onSteg.has(k) && !away.has(k);
    return ok ? [[x, y] as Point] : [];
  });
  placeHoles(map, realm); // Sitzplätze der jungen Spechte vor ihren Löchern im Riesenbaum (Aufgabe 4)
  const spawns = spawnsOf(seed, at, bed, map, realm, spots); // die acht Arten (Aufgabe 4): Lieblingsorte, die anderen verteilt
  return { bed, realm, spots, spawns, stone: at(...WALD.gateStone) };
}

/**
 * Waldweg vom Ende des Gangs bis in den Kessel: Boden wie der Waldweg (Weg), daneben Tannendickicht; gehört zur
 * Wald-Welt. Gerade oder, wenn die Welt neben dem Gang liegt, mit einer Ecke (`stegOf`): Dickicht dann ringsum, auch
 * schräg, wo kein Fels steht. Liefert seine Felder und die des Gangs als "x,y" (dort wohnt kein Tier)
 */
function steg(
  gang: Gang,
  place: Place,
  passage: (x: number, y: number) => Cell,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
): Set<string> {
  const mouth = place.centre - ry; // Reihe vor der ersten Reihe der Fläche: Bis hierher reicht der Weg
  const cells = stegOf(gang, place, mouth);
  const on = new Set(cells.map(([u, t]) => key(u, t)));
  for (const [u, t] of cells) {
    const p = gang.at(u, t);
    put(p, { ...passage(...p), ground: 'path', deco: null, region: 'wald', biome: 'wald' });
  }
  // Dickicht ringsum, auch schräg; neben dem Ende des Gangs nur, wo der Felsring schon endet; der Boden des Kessels bleibt
  const wall = (u: number, t: number) =>
    t > gang.end || (Math.abs(u) > gang.half + gang.wall && !map.has(key(...gang.at(u, t))));
  for (const [u, t] of cells)
    for (const [du, dt] of AROUND) {
      const [nu, nt] = [u + du, t + dt];
      const here = map.get(key(...gang.at(nu, nt)));
      const floor = here?.region === 'wald' && here.deco !== 'dickicht';
      if (!on.has(key(nu, nt)) && !floor && wall(nu, nt)) put(gang.at(nu, nt), THICKET);
    }
  const out = new Set<string>();
  for (const [u, t] of cells) out.add(key(...gang.at(u, t)));
  for (let t = gang.depth; t <= gang.end; t++)
    for (let u = -gang.half; u <= gang.half; u++) out.add(key(...gang.at(u, t)));
  return out;
}

/**
 * Zuhause im hohlen Baumfuß (Entwurf D: Das Bett steht ebenerdig im hohlen Fuß eines dicken Baums): Wiese aus
 * Waldgras, Bett, Futtertrog und Wassertrog aus Holz wie auf der Lichtung, dahinter die Höhlung des Baums (Unterstand,
 * vorn offen; Rückwand und Seiten aus Rinde, `baumfuss`, fest). Baumhaus, Laterne und Blätterdecke zeichnet Aufgabe 3
 */
function homeGround(
  h: Homestead,
  map: ReadonlyMap<string, Cell>,
  steg: ReadonlySet<string>,
  put: (p: Point, c: Cell) => void,
) {
  const [bx, by] = h.bed;
  const meadow = (): Cell => ({ ...base(WALD.floor), garden: true });
  const fixed = (deco: Cell['deco']): Cell => ({ ...meadow(), deco, solid: true });
  // die Wiese nur auf dem Waldboden: Liegt das Bett an der Mündung (`WALD.bedTurned`), bleiben das Dickicht davor und
  // der Waldweg vom Gang, wie sie sind
  for (let dy = -h.meadow; dy <= h.meadow; dy++)
    for (let dx = -h.meadow; dx <= h.meadow; dx++) {
      const k = key(bx + dx, by + dy);
      if (Math.hypot(dx, dy) <= h.meadow + 0.5 && map.get(k)?.deco !== 'dickicht' && !steg.has(k))
        put([bx + dx, by + dy], meadow());
    }
  put(h.bed, { ...base(WALD.floor), deco: 'bed', solid: true });
  put(h.food, fixed('trough'));
  put(h.water, fixed('watertrough'));
  const { x0, y0, x1, y1 } = h.shelter;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put([x, y], { ...meadow(), roof: true });
  // Rinde der Höhlung: Rückwand (ihre Mitte ist `shelterStem`) und die Seiten bis an die Reihe des Betts heran
  for (let x = x0 - 1; x <= x1 + 1; x++) put([x, y0 - 1], fixed('baumfuss'));
  for (let y = y0; y <= y1; y++) for (const x of [x0 - 1, x1 + 1]) put([x, y], fixed('baumfuss'));
}

const stand = (c: Cell | undefined) => !!c && !c.solid && !c.gate && c.ground !== 'water';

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
