// Lava-Welt hinter dem Lavator (Gegend 'lava') – rein und deterministisch: Derselbe Seed ergibt dieselbe Welt. Grundriss
// (Aufgabe 1 des Plans docs/games/lavawelt.md, #96; seit #125 Aufgabe 2 ein runder Krater): Vom Ende des Gangs durch den
// Felsring führt ein kurzer Lava-Damm (links und rechts Lava, dahinter Dampf) in die Bucht; gleich dahinter im Dampftal
// das Zuhause (Aufgabe 2: Kachelofen-Bett, stumme Glutpfütze mit kleiner Fontäne, Futterkrippe mit zwei Kürbissen,
// Warmquelle, Steinschale, Säulendach, Klangstein, Pünktchens warmer Stein). Gleich dahinter der Glutsee mit der Insel des
// Kochtopfbergs (zu Fuß nicht erreichbar), darum der Rundweg aus hellen Basaltplatten (zugleich der Ring des Stapftopfs,
// `Cell.lane`, Aufgabe 7) und an ihm die Gegenden mit je einem hohen Wegzeichen: links der Terrassenberg (vier Terrassen,
// je eine Stufe), rechts das Säulenfeld, hinten der Farnhain; am Ostufer der Platz des Drehkrans (Aufgabe 8), in der
// Bucht der Halt des Glutballons (Aufgabe 6); feste Orte statt Streu bis nach hinten (#125 Aufgabe 4, mitwachsen-lava-orte.ts). Lava ist Gelände auf Höhe 0 (nie begehbar), um jede Lava läuft ein Feld
// breit der begehbare Krustensaum auf Höhe 1: Das Kind steht nie direkt an der Glut. Ringsum endet die Welt mit Lava
// (Rand A und Wand A als ein Rand): hinter dem Saum `LAVA.margin` − 1 Felder Lava, ganz außen eine feste Dampfbank
// (`dampfbank`); beides antwortet beim Dagegenlaufen als Rand der Art `lava` (mitwachsen-edge.ts), hinter der Dampfbank
// wird nichts aufgedeckt (`hideOf` in mitwachsen-fog.ts). Die Lage gerade hinter dem Gang wie das Gletschertal
// (`straightCentre`), wäre der Damm dort lang, rückt sie neben den Gang wie die Wolkenwelt (Aufgabe 15, `Gang.aside`);
// dann macht der Damm weite Bögen statt Ecken (`damOf`). Der Grundriss selbst hängt nicht vom Seed ab (`lavaPlan`). Teil
// des Welt-Pakets der Lava-Welt (index.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { flightPath } from '../../../../lib/games/flight';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_ROOM, type Spot, type Zone, type ZoneId } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell, Ground } from '../../mitwachsen-cell';
import { LAVA_STONE } from '../../../../data/games/mitwachsen-stories';
import { placeHome, type Homestead } from '../../mitwachsen-home';
import { straightCentre } from '../../mitwachsen-behind';
import { BEND, GLUT, RIM, STEAM, dam } from './mitwachsen-lava-damm';
import type { Beyond, Gang, Kessel, KesselPlace } from '../../mitwachsen-pack-types';
import { placeTopf } from './mitwachsen-topf-place';
import { placeKran } from './mitwachsen-kran-place';
import { placePlay } from './mitwachsen-lava-spielorte-place';
import { spawnsOf } from './mitwachsen-lava-tiere';
import { placeFarn, placeOrte } from './mitwachsen-lava-orte';
import { boulderSpot, mixGround } from './mitwachsen-lava-ufer';

const { rx, ry } = LAVA.shape;
const OUTER = { rx: rx + LAVA.margin, ry: ry + LAVA.margin };
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const AROUND = [...NEIGHBOURS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const key = (x: number, y: number) => `${x},${y}`;

/**
 * Art eines Felds im Grundriss: Boden, Krustensaum an der Lava, Lava, Dampfbank ganz außen am Rand, Klippe (die Insel
 * des Kochtopfbergs, zu Fuß nicht erreichbar), Tierinsel im See (#125 Aufgabe 3: ein flacher Basaltfels, an dem seit
 * #137 Aufgabe 5 der Lavawal neben dem Topfboot auftaucht; fest, nur vom Topfboot aus zu sehen)
 */
export type PlanKind = 'floor' | 'crust' | 'lava' | 'steam' | 'cliff' | 'isle';
/**
 * Dinge im Grundriss: von Wetter und Licht (Aufgabe 9) Geysirstein, Glutbaum, Blubberschlamm; Basaltbrocken am Ufer
 * (#125); hohe Wegzeichen (#125 Aufgabe 2); alle fest
 */
export type PlanDeco = 'geysir' | 'glutbaum' | 'lavamud' | 'brocken' | 'wegzeichen';

/**
 * Ein Feld des Grundrisses [quer, vom Tor weg]: Art, Höhe, Boden; `zone` die Gegend, in der es liegt; `note` am
 * Geysirstein seine Ziffer (1 … 3), am Glutbaum seine Stelle von der Bucht zum Bett (0 …), am Wegzeichen seine Art (die
 * Stelle in `LAVA.marks`); `lane` Platz im Ring des Stapftopfs; `trail` Platte des Rundwegs (Ring und `LAVA.lane.trail` Felder daneben);
 * `keep`: bleibt eben und frei (Ring samt Nachbarn, Plätze von Drehkran und Ballon, Zuhause); `deco`: ein Ding steht darauf
 */
export type PlanCell = {
  u: number;
  o: number;
  kind: PlanKind;
  h: number;
  ground: Ground;
  zone?: ZoneId;
  note?: number;
  lane?: number;
  trail?: true;
  keep?: true;
  deco?: PlanDeco;
};

/**
 * Wie weit die Fläche in Richtung [quer, vom Tor weg] reicht (Anteil der Ellipse, 1 − `coast.bay` … 1): Buchten und
 * Landzungen, `coast.waves`-mal im Kreis herum; vorn an der Mündung glatt (bis `coast.calm` Reihen, danach sanft)
 */
export function coastAt(u: number, o: number): number {
  const { bay, waves, calm } = LAVA.coast;
  const a = Math.atan2(o - ry, u);
  const fade = Math.max(0, Math.min(1, (o - calm) / calm));
  return 1 - fade * bay * (0.5 + 0.5 * Math.sin(waves * a + 1));
}
/** Liegt [quer, vom Tor weg] in der Fläche (ohne den Rand aus Lava und Dampf)? */
export const inShape = (u: number, o: number) => (u / rx) ** 2 + ((o - ry) / ry) ** 2 < coastAt(u, o) ** 2;
/**
 * Abstand jedes Felds des Rands von der Fläche, gezählt wie Schritte, auch schräg (1 … `LAVA.margin`), als "u,o"; die
 * Fläche selbst 0. Weiter weg gehört nichts mehr zur Welt
 */
function rimOf(): Map<string, number> {
  const out = new Map<string, number>();
  let ring: [number, number][] = [];
  for (let o = ry - OUTER.ry - 1; o <= ry + OUTER.ry + 1; o++)
    for (let u = -OUTER.rx - 1; u <= OUTER.rx + 1; u++)
      if (inShape(u, o)) {
        out.set(key(u, o), 0);
        ring.push([u, o]);
      }
  for (let d = 1; d <= LAVA.margin; d++) {
    const next: [number, number][] = [];
    for (const [u, o] of ring)
      for (const [du, dv] of AROUND)
        if (!out.has(key(u + du, o + dv))) {
          out.set(key(u + du, o + dv), d);
          next.push([u + du, o + dv]);
        }
    ring = next;
  }
  return out;
}

/** Ist [quer, vom Tor weg] Lava des Glutsees (ohne die Insel)? Der Rand ringsum zählt hier nicht */
export function lavaAt(u: number, o: number): boolean {
  const { lake } = LAVA;
  const inLake = ((u - lake.at[0]) / lake.rx) ** 2 + ((o - lake.at[1]) / lake.ry) ** 2 < 1;
  return inLake && !onIsland(u, o) && !onIslet(u, o);
}

/** Liegt [quer, vom Tor weg] auf der kleinen Tierinsel im Glutsee (#125 Aufgabe 3, `LAVA.topf.islet`)? */
export const onIslet = (u: number, o: number) => u === LAVA.topf.islet[0] && o === LAVA.topf.islet[1];

/** Liegt [quer, vom Tor weg] auf der Insel des Kochtopfbergs im Glutsee? */
export const onIsland = (u: number, o: number) =>
  Math.hypot(u - LAVA.lake.at[0], o - LAVA.lake.at[1]) < LAVA.lake.island;

/** Gegend an [quer, vom Tor weg] (die erste der Liste, in deren Kreis es liegt) */
export function zoneAt(u: number, o: number): ZoneId | undefined {
  return (Object.entries(LAVA.zones) as [ZoneId, Zone][]).find(
    ([, z]) => Math.hypot(u - z.at[0], o - z.at[1]) < z.r,
  )?.[0];
}

/** Höhe, die der Boden einer Gegend an [quer, vom Tor weg] haben will (Terrassenberg: Ringe um den Gipfel) */
function wantH(z: Zone, u: number, o: number): number {
  if (!z.peak) return z.h;
  return Math.max(z.h, z.peak.h - Math.floor(Math.hypot(u - z.at[0], o - z.at[1]) / z.peak.run));
}

/**
 * Ring des Stapftopfs (`LAVA.lane`): Felder einer Ellipse um den See, je eines neben dem vorigen, geschlossen, ab dem
 * Feld am nächsten bei `start` (zum Bett hin), als [quer, vom Tor weg]
 */
export function lanePath(): Point[] {
  const { at, rx: ax, ry: ay, start } = LAVA.lane;
  const steps = 64;
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    points.push([Math.round(at[0] + ax * Math.cos(a)), Math.round(at[1] + ay * Math.sin(a))]);
  }
  const loop = flightPath(points).slice(0, -1); // das letzte Feld ist wieder das erste
  const near = (p: Point) => Math.hypot(p[0] - start[0], p[1] - start[1]);
  const first = loop.reduce((best, p, i) => (near(p) < near(loop[best]!) ? i : best), 0);
  return [...loop.slice(first), ...loop.slice(0, first)];
}

/** Felder eines freien Platzes: Mitte `at`, `r` Felder ringsum (Chebyshev) */
const pad = (at: Spot, r: number): Spot[] =>
  Array.from({ length: (2 * r + 1) ** 2 }, (_, i) => [
    at[0] - r + (i % (2 * r + 1)),
    at[1] - r + Math.floor(i / (2 * r + 1)),
  ]);

/**
 * Feld des Grundrisses vor Saum und Rundweg (`rim`: sein Abstand von der Fläche): außerhalb der Fläche der Rand (Lava,
 * ganz außen in `LAVA.margin` Schritten die Dampfbank), auf der Fläche Lava des Sees, die Insel oder der Boden seiner
 * Gegend
 */
function baseCell(u: number, o: number, rim: number): PlanCell {
  if (rim > 0)
    return rim === LAVA.margin
      ? { u, o, kind: 'steam', h: 0, ground: 'basalt' }
      : { u, o, kind: 'lava', h: 0, ground: 'lava' };
  if (onIsland(u, o)) return { u, o, kind: 'cliff', h: LAVA.floor, ground: 'basalt' };
  if (onIslet(u, o)) return { u, o, kind: 'isle', h: LAVA.floor, ground: 'basalt' };
  if (lavaAt(u, o)) return { u, o, kind: 'lava', h: 0, ground: 'lava' };
  const zone = zoneAt(u, o);
  if (!zone) return { u, o, kind: 'floor', h: LAVA.floor, ground: mixGround(u, o, 'basalt') };
  const z: Zone = LAVA.zones[zone];
  const ground = z.peak || z.h !== LAVA.floor ? z.ground : mixGround(u, o, z.ground);
  return { u, o, kind: 'floor', h: wantH(z, u, o), ground, zone };
}

let plan: Map<string, PlanCell> | undefined;
/**
 * Der Grundriss der Lava-Welt [quer, vom Tor weg] als "u,o" (einmal gerechnet, hängt nicht vom Seed ab): Boden der
 * Gegenden, Glutsee mit Insel, Krustensaum, Rundweg, Rand aus Lava und Dampfbank; Höhen so geglättet, dass zwei
 * benachbarte begehbare Felder nie mehr als eine Stufe trennt (die Terrassen werden zum Saum und zu allem, was eben
 * bleibt, sanft niedriger). Das Zuhause und der Damm kommen erst beim Bau dazu
 */
export function lavaPlan(): ReadonlyMap<string, PlanCell> {
  if (plan) return plan;
  const out = new Map<string, PlanCell>();
  for (const [k, rim] of rimOf()) {
    const [u, o] = k.split(',').map(Number) as [number, number];
    out.set(k, baseCell(u, o, rim));
  }
  // Krustensaum: jeder Boden, der (auch schräg) an Lava grenzt, ein Feld breit, Basalt auf Höhe des Saums
  for (const c of out.values())
    if (c.kind === 'floor' && AROUND.some(([du, dv]) => out.get(key(c.u + du, c.o + dv))?.kind === 'lava'))
      Object.assign(c, { kind: 'crust', h: LAVA.floor, ground: 'basalt' });
  // was eben und frei bleibt: Ring samt Nachbarn, Plätze am Mast des Hebekrans und am Ballon, Zuhause
  const ring = lanePath();
  ring.forEach(([u, o], i) => {
    out.get(key(u, o))!.lane = i;
    for (const [du, dv] of [[0, 0] as const, ...AROUND]) keep(out.get(key(u + du, o + dv)));
  });
  for (const [u, o] of [...pad(LAVA.crane.at, LAVA.crane.r), ...pad(LAVA.balloon.at, LAVA.balloon.r)])
    keep(out.get(key(u, o)));
  for (const c of out.values()) if (Math.hypot(c.u - LAVA.bed[0], c.o - LAVA.bed[1]) <= LAVA.home) keep(c);
  smoothen(out);
  // Rundweg aus hellen Platten (#125 Aufgabe 2, Wege C, Leitidee B „breiter Ring“): der Ring und ebener Boden bis
  // `lane.trail` Felder neben ihm (Chebyshev), Basalt auch am Rand des Dampftals; innen grenzt der Saum, dort bleibt er
  // schmal
  const t = LAVA.lane.trail;
  for (const [u, o] of ring)
    for (let dv = -t; dv <= t; dv++)
      for (let du = -t; du <= t; du++) {
        const c = out.get(key(u + du, o + dv));
        if (c?.kind === 'floor' && c.h === LAVA.floor) Object.assign(c, { trail: true, ground: 'basalt' });
      }
  // Wetter und Licht (Aufgabe 9) und die Wegzeichen: nur auf ebenem Boden, der nicht frei bleiben muss
  const stand = (p: Spot, deco: PlanDeco, note: number) => {
    const c = out.get(key(...p));
    if (c?.kind === 'floor' && !c.keep) Object.assign(c, { deco, note });
  };
  LAVA.geysers.forEach((p, i) => stand(p, 'geysir', i + 1));
  LAVA.trees.forEach((p, i) => stand(p, 'glutbaum', i));
  stand(LAVA.nest, 'glutbaum', LAVA.trees.length); // der große Glutbaum auf dem Terrassenberg (Aufgabe 3)
  stand(LAVA.mud, 'lavamud', 0);
  LAVA.marks.forEach((p, i) => stand(p, 'wegzeichen', i)); // hohe Wegzeichen je Gegend (#125 Aufgabe 2)
  // Basaltbrocken am Ufer der Orte (#125, Ufer C)
  for (const p of LAVA.boulders) {
    const c = boulderSpot(out, p);
    if (c) c.deco = 'brocken';
  }
  plan = out;
  return out;
}

/** Ein Feld eben auf Höhe des Bodens halten und als frei markieren (nur Boden und Saum) */
function keep(c: PlanCell | undefined) {
  if (c && (c.kind === 'floor' || c.kind === 'crust')) Object.assign(c, { h: LAVA.floor, keep: true });
}

const walkable = (c: PlanCell | undefined): c is PlanCell => !!c && (c.kind === 'floor' || c.kind === 'crust');

/**
 * Höhen glätten: Jedes begehbare Feld liegt höchstens eine Stufe über jedem Nachbarn (der niedrigere gewinnt, wie
 * Wasser, das abfließt: kürzeste Wege von den niedrigen Feldern aus, je Schritt eine Stufe)
 */
function smoothen(out: Map<string, PlanCell>) {
  const cells = [...out.values()].filter(walkable).sort((a, b) => a.h - b.h);
  const buckets = new Map<number, PlanCell[]>();
  for (const c of cells) buckets.set(c.h, [...(buckets.get(c.h) ?? []), c]);
  const done = new Set<PlanCell>();
  for (let h = 0; h <= 16; h++)
    for (const c of buckets.get(h) ?? []) {
      if (done.has(c) || c.h !== h) continue;
      done.add(c);
      for (const [du, dv] of NEIGHBOURS) {
        const n = out.get(key(c.u + du, c.o + dv));
        if (!walkable(n) || done.has(n) || n.h <= h + 1) continue;
        n.h = h + 1;
        buckets.set(h + 1, [...(buckets.get(h + 1) ?? []), n]);
      }
    }
}

/**
 * Lage der Lava-Welt: Mitte ihrer Fläche (t im Raster des Gangs), quer versetzt um `side` (sonst 0), Reihe der Ecke ihres
 * Stegs (`turn`) und die Abbildung [quer, vom Tor weg] → Feld
 */
type Place = KesselPlace & { centre: number; side: number; turn: number; at: (across: number, out: number) => Point };

/**
 * Wo die Lava-Welt liegt: Bett und alle Felder samt Klippen (ohne sie zu bauen); hängt nicht vom Seed ab. Gerade hinter
 * dem Gang oder, wenn der Kern sie gerückt hat (`Gang.aside`, seit Aufgabe 15 wie die Wolkenwelt: sonst wäre ihr Steg
 * in jedem vierten Seed über 20 Felder lang), neben ihm
 */
export function placeLava(_seed: number, gang: Gang, beyond: Beyond): Place {
  const { centre, side, turn } = gang.aside ?? { centre: straightCentre(gang, beyond, LAVA_ROOM), side: 0, turn: 0 };
  const at = (u: number, o: number) => gang.at(side + u, centre - ry + o);
  const cells = [...lavaPlan().values()].map((c) => at(c.u, c.o));
  return { bed: at(...LAVA.bed), cells, centre, side, turn, at };
}

/**
 * Liegt [quer, vom Tor weg] auf dem Damm samt der Lava und dem Dampf daneben vor der Mündung (dort weicht die Welt vom
 * Grundriss ab)? Gerade hinter dem Gang ein Streifen so breit wie der Damm und `RIM` Felder zu jeder Seite, neben dem
 * Gang dazu das Querstück um die Ecke (`turn`) samt seinen Bögen (`damOf`)
 */
export const onStegOf =
  ({ centre, side, turn }: Pick<Place, 'centre' | 'side' | 'turn'>, half = 2) =>
  (u: number, o: number): boolean => {
    if (o > (side ? RIM : 0)) return false; // neben dem Gang reicht die Lava am Querstück bis in den Rand der Welt
    const w = half + RIM + (side ? BEND : 0);
    if (Math.abs(u) <= w) return true;
    const t = centre - ry + o; // Reihe im Raster des Gangs
    const g = u + side; // quer im Raster des Gangs
    return !!side && Math.abs(t - turn) <= w && g >= Math.min(0, side) - w && g <= Math.max(0, side) + w;
  };

/** Ein Feld der Lava-Welt aus dem Grundriss */
export function cellOf(c: PlanCell): Cell {
  if (c.kind === 'steam') return STEAM;
  if (c.kind === 'lava') return GLUT;
  const base: Cell = { h: c.h, ground: c.ground, deco: null, region: 'lava', solid: false, biome: 'lava' };
  if (c.kind === 'cliff') return { ...base, deco: 'rock', solid: true, region: 'border' };
  if (c.kind === 'isle') return { ...base, deco: 'potisle', solid: true, region: 'border' };
  if (c.deco) return { ...base, deco: c.deco, solid: true, note: c.note };
  const rim: Cell = c.kind === 'crust' ? { ...base, crust: true } : c.trail ? { ...base, trail: true } : base;
  return c.lane === undefined ? rim : { ...rim, lane: { ride: 'topf', part: 'open', at: c.lane } };
}

/**
 * Die Lava-Welt in die Karte bauen (`map`, dort liegt schon der Gang durch den Felsring): Grundriss, Lava-Damm in die
 * Bucht (`dam`), Zuhause im Dampftal (Aufgabe 2). Liefert Bett, Felder (`realm`), Wohnplätze und Wohnorte der acht Arten (Aufgabe
 * 3, `spawnsOf`), Klangstein des Tors und am Kachelofen-Bett (`more`); kein Portal. Die festen Orte (#125 Aufgabe 4)
 * kommen vor der Suche, was man erreicht, die Farne im Farnhain erst ganz zuletzt
 */
export function buildLava(
  seed: number,
  gang: Gang,
  beyond: Beyond,
  passage: (x: number, y: number) => Cell,
  map: Map<string, Cell>,
): Kessel {
  const place = placeLava(seed, gang, beyond);
  const { at, bed } = place;
  const realm = new Set<string>();
  const put = (p: Point, c: Cell) => {
    map.set(key(...p), c);
    realm.add(key(...p));
  };
  for (const c of lavaPlan().values()) put(at(c.u, c.o), cellOf(c));
  const mouth = place.centre - ry + 1; // erste Reihe in der Fläche
  dam(gang, place, mouth, passage, map, realm, put);
  // Gang ab seiner Mitte gehört zur Lava-Welt (dort wechselt die Tieranzeige), wie bei Gletschertal und Wolkenwelt
  for (let t = gang.depth + 1 + Math.floor((gang.end - gang.depth) / 2); t <= gang.end; t++)
    for (let u = -gang.half - gang.wall; u <= gang.half + gang.wall; u++) realm.add(key(...gang.at(u, t)));
  const home = placeHome('lava', bed);
  homeGround(home, put);
  placeTopf(at, map, put); // Steg und Zahlensteine des Topfboots (#125 Aufgabe 3): dort wohnt niemand
  placeKran(at, map, put); // Mast und beide Basaltkreise des Hebekrans (#125 Aufgabe 3)
  placePlay(at, map, put); // Spielorte (Aufgabe 10): Zahlenpfad, Säulenorgel, Obsidianrutsche, Kullerglut, Steinmännchen
  placeOrte([...lavaPlan().values()], at, map); // Orte statt Streu (#125 Aufgabe 4): Glutstern, Dampfgarten, Säulen, Obsidian, Glutblumen
  placePool(at, map); // das warme Becken am See (#125 Aufgabe 5), seit #137 Aufgabe 5 ohne Bewohner
  placeGateStone(at, map, put); // Klangstein des Tors rechts der Mündung (#125 Aufgabe 6), zweite Fassung `lava-offen`
  const reach = reachOf(home.wake, map);
  // was man nicht erreicht, wird Klippe: keine Ecke, die man sieht, aber nie betritt
  for (const k of realm) {
    const c = map.get(k)!;
    if (c.region === 'lava' && stand(c) && !reach.has(k)) {
      const rock: Cell = { ...c, deco: 'rock', solid: true, region: 'border' };
      delete rock.crust; // Klippe, kein Saum und kein Rundweg mehr
      delete rock.trail;
      map.set(k, rock);
    }
  }
  const away = new Set(
    [...pad(LAVA.crane.at, LAVA.crane.r), ...pad(LAVA.balloon.at, LAVA.balloon.r)].map((p) => key(...at(...p))),
  );
  const spots = [...reach].flatMap((k) => {
    const c = map.get(k)!; // nur Felder der Karte sind erreichbar
    const [x, y] = k.split(',').map(Number) as [number, number];
    const t =
      (x - gang.at(0, 0)[0]) * (gang.at(0, 1)[0] - gang.at(0, 0)[0]) +
      (y - gang.at(0, 0)[1]) * (gang.at(0, 1)[1] - gang.at(0, 0)[1]);
    const ok = c.region === 'lava' && !c.garden && !c.deco && !c.lane && c.note === undefined && t >= mouth;
    return ok && !away.has(k) ? [[x, y] as Point] : [];
  });
  const spawns = spawnsOf(seed, at, bed, map, realm, spots); // die acht Arten (Aufgabe 3): Lieblingsorte, die anderen verteilt
  placeFarn(at, map); // Farne im Farnhain (#125 Aufgabe 4) ganz zuletzt: flach, sie würfeln nichts neu
  return {
    bed,
    realm,
    spots,
    spawns,
    stone: at(...LAVA.gateStone),
    more: [['lavabett', [bed[0] + LAVA_STONE[0], bed[1] + LAVA_STONE[1]]]], // Klangstein am Kachelofen-Bett
  };
}

/**
 * Der Klangstein des Lavators in der Lava-Welt (#125 Aufgabe 6, `LAVA.gateStone`): rechts der Mündung in der Bucht, fern
 * vom Zuhause, auf ebenem Basalt in Höhe des Bodens; er erzählt die zweite Fassung der Lava-Geschichte (`lava-offen`, wie
 * `behind` sie einträgt). Ein Brocken, der dort lag, weicht
 */
export function placeGateStone(
  at: (u: number, o: number) => Point,
  map: Map<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const p = at(...LAVA.gateStone);
  const c = map.get(key(...p));
  const h = c && c.region === 'lava' && c.ground !== 'lava' ? c.h : LAVA.floor;
  put(p, { h, ground: 'basalt', deco: 'klangstein', region: 'lava', solid: true, biome: 'lava', story: 'lava-offen' });
}

/**
 * Das warme Becken am Ostufer des Glutsees (#125 Aufgabe 5, `LAVA.pool`): jedes seiner Felder, das freier ebener Boden
 * ist, wird ein Feld des Beckens (`Cell.bath`; bis #137 Aufgabe 5 ein Sitzplatz auf Höhe 0 für badende Tiere, seitdem
 * badet keins, und ein Sitzplatz hielte den Feuersalamander fest); begehbar bleibt es, das Wasser zeichnet das Paket als
 * Körper (mitwachsen-lava-tiere-look.ts)
 */
export function placePool(at: (u: number, o: number) => Point, map: Map<string, Cell>) {
  for (const spot of LAVA.pool) {
    const k = key(...at(...spot));
    const c = map.get(k);
    if (c && c.region === 'lava' && stand(c) && !c.deco && !c.lane && !c.crust) map.set(k, { ...c, bath: true });
  }
}

/** So weit neben der Mitte der Rückwand des Säulendachs liegt je ein Durchgang */
export const PASS = 1;

/**
 * Felder des Zuhauses außerhalb der Wiese am Bett `bed` (im Raster der Karte): Glutpfütze, Kürbisse, Warmquelle,
 * Pünktchens warmer Stein; `rim` der Krustensaum um die Pfütze
 */
export const yardOf = (bed: Point) => {
  const at = ([dx, dy]: Spot): Point => [bed[0] + dx, bed[1] + dy];
  const puddle = LAVA.yard.puddle.map(at);
  const inside = new Set(puddle.map((p) => key(...p)));
  const rim = new Map<string, Point>();
  for (const [x, y] of puddle)
    for (const [dx, dy] of AROUND) if (!inside.has(key(x + dx, y + dy))) rim.set(key(x + dx, y + dy), [x + dx, y + dy]);
  return {
    puddle,
    rim: [...rim.values()],
    patch: LAVA.yard.patch.map(at),
    spring: at(LAVA.yard.spring),
    warm: at(LAVA.yard.warm),
  };
};

/**
 * Zuhause im Dampftal (Aufgabe 2): Wiese aus Ockergras, Kachelofen-Bett (warme Steinbank, gezeichnet über `bedFrame`),
 * Futterkrippe aus Basalt, Steinschale, Säulendach (Rückwand aus Basaltsäulen mit zwei Durchgängen, darunter Steinboden),
 * Klangstein links vorn, Pünktchens warmer Stein links neben dem Bett, links hinten am Rand der Wiese die stumme
 * Glutpfütze (2 × 2 Lava eine Stufe tief, ringsum Krustensaum; #125 Aufgabe 2 statt des Kürbisbeets), zwei Kürbisse
 * links vorn und die Warmquelle rechts neben dem Säulendach (auf Ockergras, nicht Wiese: dort wohnt niemand)
 */
function homeGround(h: Homestead, put: (p: Point, c: Cell) => void) {
  const [bx, by] = h.bed;
  const grass = (): Cell => ({
    h: LAVA.floor,
    ground: 'ochre',
    deco: null,
    region: 'lava',
    solid: false,
    biome: 'lava',
  });
  const meadow = (): Cell => ({ ...grass(), garden: true });
  const fixed = (deco: Cell['deco']): Cell => ({ ...meadow(), deco, solid: true });
  for (let dy = -h.meadow; dy <= h.meadow; dy++)
    for (let dx = -h.meadow; dx <= h.meadow; dx++)
      if (Math.hypot(dx, dy) <= h.meadow + 0.5) put([bx + dx, by + dy], meadow());
  put(h.bed, { ...grass(), deco: 'bed', solid: true });
  put(h.food, fixed('basaltcrib'));
  put(h.water, fixed('stonebowl'));
  put([bx + LAVA_STONE[0], by + LAVA_STONE[1]], { ...fixed('klangstein'), story: 'lavabett' });
  const { x0, y0, x1, y1 } = h.shelter;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) put([x, y], { ...meadow(), ground: 'basalt', roof: true }); // Steinboden, kein Sand
  // Rückwand aus Säulen, ihre Mitte ist `shelterStem`; neben der Mitte je ein Durchgang (#125 Aufgabe 2: Liegt das
  // Säulendach zum Damm hin, geht man hindurch statt außen herum, so bleibt das Bett höchstens 10 Schritte hinter ihm)
  for (let x = x0; x <= x1; x++)
    if (Math.abs(x - h.shelterStem[0]) !== PASS) put([x, y0 - 1], { ...fixed('pillarroof'), ground: 'basalt' });
    else put([x, y0 - 1], meadow());
  const yard = yardOf(h.bed);
  for (const p of yard.rim) put(p, { ...grass(), ground: 'basalt', crust: true });
  for (const p of yard.puddle) put(p, GLUT);
  put(yard.warm, fixed('warmstone'));
  for (const p of yard.patch) put(p, { ...grass(), deco: 'pumpkin', solid: true });
  put(yard.spring, { ...grass(), deco: 'warmspring', solid: true });
}

const stand = (c: Cell | undefined) => !!c && !c.solid && !c.gate && c.ground !== 'water' && c.ground !== 'lava';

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
