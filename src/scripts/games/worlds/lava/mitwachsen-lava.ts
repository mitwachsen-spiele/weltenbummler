// Lava-Welt hinter dem Lavator (Gegend 'lava') – rein und deterministisch: Derselbe Seed ergibt dieselbe Welt. Grundriss
// (Aufgabe 1 des Plans docs/games/lavawelt.md, #96): Hinter dem Gang durch den Felsring führt ein Basaltsteg in die
// Bucht; links liegt das Dampftal mit dem Zuhause (Aufgabe 2: Kachelofen-Bett, Kürbisbeet, Futterkrippe, Warmquelle,
// Steinschale, Säulendach, Klangstein, Pünktchens warmer Stein), in der Mitte der Glutsee mit der Muschelinsel (Brücke A), oben links
// der Terrassenberg (vier Terrassen, je eine Stufe; Brücke B über den Glutfluss, Landweg hinten herum am Dampftal
// vorbei), oben rechts das Säulenfeld (Brücke C über den Fluss ist eine Abkürzung). Der Glutfluss kommt im Bogen vom
// Kochtopfberg hinter der oberen Klippe und endet in einer Glutpfütze, er berührt den See nie. Lava ist Gelände auf
// Höhe 0 (nie begehbar), um jede Lava läuft ein Feld breit der begehbare Krustensaum auf Höhe 1: Das Kind steht nie direkt
// an der Glut. Um den See bleibt der Ring des Stapftopfs frei (`Cell.lane`, Aufgabe 7), am Ostufer der Platz des
// Drehkrans (Aufgabe 8), in der Bucht der Halt des Glutballons (Aufgabe 6). Ringsum Basaltklippen; Lava und Klippen
// antworten beim Dagegenlaufen als Rand der Art `lava` (mitwachsen-edge.ts). Die Lage gerade hinter dem Gang wie das
// Gletschertal (`straightCentre`), wäre der Steg dort lang, rückt sie neben den Gang wie die Wolkenwelt (Aufgabe 15,
// `Gang.aside`, Steg mit Ecke); der Grundriss selbst hängt nicht vom Seed ab (`lavaPlan`). Seit Aufgabe 15 ist sie dreimal so
// groß, schmal und tief, das Bett liegt gleich hinter der Mündung. Teil des Welt-Pakets der Lava-Welt (index.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { flightPath } from '../../../../lib/games/flight';
import { rand01 } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import {
  LAVA,
  LAVA_BRIDGE_IDS,
  LAVA_ROOM,
  type LavaBridge,
  type Spot,
  type Zone,
  type ZoneId,
} from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell, Ground } from '../../mitwachsen-cell';
import { OCHRE } from '../../mitwachsen-ground-2d';
import { LAVA_STONE } from '../../../../data/games/mitwachsen-stories';
import { placeHome, type Homestead } from '../../mitwachsen-home';
import { stegOf, straightCentre } from '../../mitwachsen-behind';
import type { Beyond, Gang, Kessel, KesselPlace } from '../../mitwachsen-pack-types';
import { placeTopf } from './mitwachsen-topf-place';
import { placeKran } from './mitwachsen-kran-place';
import { placePlay } from './mitwachsen-lava-spielorte-place';
import { spawnsOf } from './mitwachsen-lava-tiere';
import { adornLava, placeGlow } from './mitwachsen-lava-fill';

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
 * Art eines Felds im Grundriss: Boden, Krustensaum an der Lava, Lava, Brückenboden, Geländerknubbel, Glutstein am
 * Brückenkopf (Aufgabe 4), Klippe
 */
export type PlanKind = 'floor' | 'crust' | 'lava' | 'deck' | 'knob' | 'switch' | 'cliff';
/** Dinge von Wetter und Licht (Aufgabe 9) im Grundriss: Geysirstein, Glutbaum, Blubberschlamm (alle fest) */
export type PlanDeco = 'geysir' | 'glutbaum' | 'lavamud';

/**
 * Ein Feld des Grundrisses [quer, vom Tor weg]: Art, Höhe, Boden; `zone` die Gegend, in der es liegt; `note` welche
 * Brücke (Stelle in `LAVA_BRIDGE_IDS`) an Brückenboden und Geländer, am Geysirstein seine Ziffer (1 … 3), am Glutbaum
 * seine Stelle von der Bucht zum Bett (0 …); `tone` Ton der Brückenplatte im Steinxylophon (`plateTone`); `lane` Platz
 * im Ring des Stapftopfs; `keep`: bleibt eben und frei (Ring samt Nachbarn, Plätze von Drehkran und Ballon, Zuhause);
 * `deco`: ein Ding von Wetter und Licht steht darauf
 */
export type PlanCell = {
  u: number;
  o: number;
  kind: PlanKind;
  h: number;
  ground: Ground;
  zone?: ZoneId;
  note?: number;
  tone?: number;
  lane?: number;
  keep?: true;
  deco?: PlanDeco;
};

/** So viele Töne hat das Steinxylophon der Brücken (Pentatonik, `XYLO` in mitwachsen-lava-bruecken-look.ts) */
export const XYLO_NOTES = 5;
/** Ton der `k`-ten Platte vom Brückenkopf aus: hinauf und wieder hinab (0 1 2 3 4 3 2 1 0 …), nie ein Sprung */
export function plateTone(k: number): number {
  const period = 2 * (XYLO_NOTES - 1);
  const i = ((k % period) + period) % period;
  return i < XYLO_NOTES ? i : period - i;
}

/**
 * Schritte vom Brückenkopf (`from`) entlang der Brücke bis zum Feld [u, o]: Jeder Schritt in Richtung `to` zählt eins,
 * auch die Treppe über eine schräge Brücke (B); ein Schritt quer zu einer geraden Brücke zählt nicht. Eine Richtung zählt
 * nur, wenn die Brücke in ihr deutlich vorankommt
 */
export function stepsAlong(b: LavaBridge, u: number, o: number): number {
  const [du, dv] = [b.to[0] - b.from[0], b.to[1] - b.from[1]];
  const sign = (a: number, other: number) => (Math.abs(a) * 2 >= Math.abs(other) ? Math.sign(a) : 0);
  return (u - b.from[0]) * sign(du, dv) + (o - b.from[1]) * sign(dv, du);
}

/** Liegt [quer, vom Tor weg] in der Fläche (ohne Klippen)? */
export const inShape = (u: number, o: number) => (u / rx) ** 2 + ((o - ry) / ry) ** 2 < 1;
/** Liegt [quer, vom Tor weg] in der Fläche samt Klippen (fester Außenrand der Welt)? */
const inOuter = (u: number, o: number) => (u / OUTER.rx) ** 2 + ((o - ry) / OUTER.ry) ** 2 < 1;

/** Abstand eines Punkts von der Strecke a–b */
function segDist(u: number, o: number, a: Spot, b: Spot): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((u - a[0]) * dx + (o - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(u - a[0] - t * dx, o - a[1] - t * dy);
}

/** Ist [quer, vom Tor weg] Lava: Glutsee ohne die Insel, Glutfluss, Glutpfütze oder einer der Glutteiche? */
export function lavaAt(u: number, o: number): boolean {
  const { lake, river, ponds } = LAVA;
  if (ponds.some((p) => Math.hypot(u - p.at[0], o - p.at[1]) < p.r)) return true;
  const inLake = ((u - lake.at[0]) / lake.rx) ** 2 + ((o - lake.at[1]) / lake.ry) ** 2 < 1;
  if (inLake && Math.hypot(u - lake.at[0], o - lake.at[1]) >= lake.island) return true;
  if (Math.hypot(u - river.pool.at[0], o - river.pool.at[1]) < river.pool.r) return true;
  return river.path.slice(1).some((b, i) => segDist(u, o, river.path[i]!, b) < river.half);
}

/** Liegt [quer, vom Tor weg] auf der Muschelinsel im Glutsee? */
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
 * Felder einer Brücke [quer, vom Tor weg] auf dem Band zwischen `from` und `to`: `s` Abstand quer zur Achse (Boden bis
 * `LAVA.wide / 2`, Geländer bis ein Feld weiter außen)
 */
export function bridgeBand(b: LavaBridge): { u: number; o: number; s: number }[] {
  const [dx, dy] = [b.to[0] - b.from[0], b.to[1] - b.from[1]];
  const len = Math.hypot(dx, dy);
  const out: { u: number; o: number; s: number }[] = [];
  const pad = 3;
  for (let o = Math.min(b.from[1], b.to[1]) - pad; o <= Math.max(b.from[1], b.to[1]) + pad; o++)
    for (let u = Math.min(b.from[0], b.to[0]) - pad; u <= Math.max(b.from[0], b.to[0]) + pad; u++) {
      const t = ((u - b.from[0]) * dx + (o - b.from[1]) * dy) / len ** 2;
      const s = ((u - b.from[0]) * dy - (o - b.from[1]) * dx) / len;
      if (t >= 0 && t <= 1 && Math.abs(s) <= LAVA.wide / 2 + 1) out.push({ u, o, s });
    }
  return out;
}

/**
 * Ring des Stapftopfs (`LAVA.lane`): Felder einer Ellipse um den See, je eines neben dem vorigen, geschlossen, ab dem
 * Feld am nächsten bei `start` (beim Dampftal), als [quer, vom Tor weg]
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
 * Liegt [quer, vom Tor weg] im inneren Teil der Klippen (alles bis `FALL` Felder vor ihrem Außenrand)? Nur dort darf der
 * Glutfluss in die Klippe hinein (der Lavafall kommt aus einer Kerbe); dahinter bleibt die Klippe geschlossen, die Welt
 * hat kein Loch nach draußen
 */
const FALL = 2;
const inNotch = (u: number, o: number) => (u / (OUTER.rx - FALL)) ** 2 + ((o - ry) / (OUTER.ry - FALL)) ** 2 < 1;

/** Feld des Grundrisses vor Brücken und Saum: Lava (der Fluss auch in der Kerbe), Boden seiner Gegend oder Klippe */
function baseCell(u: number, o: number): PlanCell {
  if (lavaAt(u, o) && inNotch(u, o)) return { u, o, kind: 'lava', h: 0, ground: 'lava' };
  if (!inShape(u, o)) return { u, o, kind: 'cliff', h: 0, ground: 'basalt' };
  const zone = zoneAt(u, o);
  if (!zone) return { u, o, kind: 'floor', h: LAVA.floor, ground: 'basalt' };
  const z = LAVA.zones[zone];
  return { u, o, kind: 'floor', h: wantH(z, u, o), ground: z.ground, zone };
}

let plan: Map<string, PlanCell> | undefined;
/**
 * Der Grundriss der Lava-Welt [quer, vom Tor weg] als "u,o" (einmal gerechnet, hängt nicht vom Seed ab): Boden der
 * Gegenden, Lava, Brücken mit Geländer, Krustensaum, Klippen; Höhen so geglättet, dass zwei benachbarte begehbare Felder
 * nie mehr als eine Stufe trennt (die Terrassen werden zum Saum, zu den Brücken und zu allem, was eben bleibt, sanft
 * niedriger). Das Zuhause und der Steg kommen erst beim Bau dazu
 */
export function lavaPlan(): ReadonlyMap<string, PlanCell> {
  if (plan) return plan;
  const out = new Map<string, PlanCell>();
  for (let o = ry - OUTER.ry; o <= ry + OUTER.ry; o++)
    for (let u = -OUTER.rx; u <= OUTER.rx; u++) if (inOuter(u, o)) out.set(key(u, o), baseCell(u, o));
  // Brücken: auf der Lava Boden auf Höhe des Saums, ein Feld außen daneben Geländerknubbel
  LAVA.bridges.forEach((b) => {
    const note = LAVA_BRIDGE_IDS.indexOf(b.id);
    for (const { u, o, s } of bridgeBand(b)) {
      const c = out.get(key(u, o));
      if (c?.kind !== 'lava') continue;
      out.set(key(u, o), {
        u,
        o,
        kind: Math.abs(s) <= LAVA.wide / 2 ? 'deck' : 'knob',
        h: LAVA.floor,
        ground: 'basalt',
        note,
      });
    }
    // Steinxylophon: Ton je Platte nach ihren Schritten vom Kopf, die erste Platte am Kopf ist der tiefste Ton
    const deck = [...out.values()].filter((c) => c.kind === 'deck' && c.note === note);
    const first = Math.min(...deck.map((c) => stepsAlong(b, c.u, c.o)));
    for (const c of deck) c.tone = plateTone(stepsAlong(b, c.u, c.o) - first);
  });
  // Krustensaum: jeder Boden, der (auch schräg) an Lava grenzt, ein Feld breit, Basalt auf Höhe des Saums
  for (const c of out.values())
    if (c.kind === 'floor' && AROUND.some(([du, dv]) => out.get(key(c.u + du, c.o + dv))?.kind === 'lava'))
      Object.assign(c, { kind: 'crust', h: LAVA.floor, ground: 'basalt' });
  // was eben und frei bleibt: Ring samt Nachbarn, Plätze von Drehkran und Ballon, Zuhause
  lanePath().forEach(([u, o], i) => {
    out.get(key(u, o))!.lane = i;
    for (const [du, dv] of [[0, 0] as const, ...AROUND]) keep(out.get(key(u + du, o + dv)));
  });
  for (const [u, o] of [...pad(LAVA.crane.at, LAVA.crane.r), ...pad(LAVA.balloon.at, LAVA.balloon.r)])
    keep(out.get(key(u, o)));
  for (const c of out.values()) if (Math.hypot(c.u - LAVA.bed[0], c.o - LAVA.bed[1]) <= LAVA.home) keep(c);
  smoothen(out);
  // Glutstein je Brücke am Brückenkopf (Aufgabe 4): auf dem Boden neben dem Geländer, wo es aufs Land kommt
  LAVA.bridges.forEach((b) => {
    const c = switchSpot(out, b);
    if (c) Object.assign(c, { kind: 'switch', note: LAVA_BRIDGE_IDS.indexOf(b.id) });
  });
  for (const c of out.values()) if (c.kind === 'cliff') c.h = cliffH(out, c);
  // Wetter und Licht (Aufgabe 9): nur auf ebenem Boden, der nicht frei bleiben muss
  const stand = (p: Spot, deco: PlanDeco, note: number) => {
    const c = out.get(key(...p));
    if (c?.kind === 'floor' && !c.keep) Object.assign(c, { deco, note });
  };
  LAVA.geysers.forEach((p, i) => stand(p, 'geysir', i + 1));
  LAVA.trees.forEach((p, i) => stand(p, 'glutbaum', i));
  stand(LAVA.nest, 'glutbaum', LAVA.trees.length); // der große Glutbaum auf dem Terrassenberg (Aufgabe 3)
  stand(LAVA.mud, 'lavamud', 0);
  plan = out;
  return out;
}

/**
 * Platz des Glutsteins einer Brücke: ein Bodenfeld in der Linie ihres Geländers (ein Feld außen neben dem Boden der
 * Brücke), auf der Seite zum Bett hin vor ihrem ersten Brückenboden, so nah wie möglich daran; nie am Saum (neben
 * Lava), nie im Ring des Stapftopfs oder auf einem freigehaltenen Platz. Rechts der Brücke (in Richtung `to` gesehen)
 * zuerst, sonst links
 */
export function switchSpot(out: ReadonlyMap<string, PlanCell>, b: LavaBridge): PlanCell | undefined {
  const [dx, dy] = [b.to[0] - b.from[0], b.to[1] - b.from[1]];
  const len = Math.hypot(dx, dy);
  const along = (c: PlanCell) => ((c.u - b.from[0]) * dx + (c.o - b.from[1]) * dy) / len;
  const side = (c: PlanCell) => ((c.u - b.from[0]) * dy - (c.o - b.from[1]) * dx) / len;
  const note = LAVA_BRIDGE_IDS.indexOf(b.id);
  const deck = [...out.values()].filter((c) => c.kind === 'deck' && c.note === note);
  const head = Math.min(...deck.map(along));
  const rail = LAVA.wide / 2 + 1;
  const ok = (c: PlanCell) =>
    c.kind === 'floor' &&
    !c.keep &&
    c.lane === undefined &&
    along(c) < head &&
    head - along(c) <= 3 &&
    !AROUND.some(([du, dv]) => out.get(key(c.u + du, c.o + dv))?.kind === 'lava');
  for (const sign of [1, -1]) {
    const best = [...out.values()]
      .filter((c) => ok(c) && Math.abs(side(c) * sign - rail) < 0.75)
      .sort((p, q) => along(q) - along(p))[0];
    if (best) return best;
  }
  return undefined;
}

/** Ein Feld eben auf Höhe des Bodens halten und als frei markieren (nur Boden und Saum) */
function keep(c: PlanCell | undefined) {
  if (c && (c.kind === 'floor' || c.kind === 'crust')) Object.assign(c, { h: LAVA.floor, keep: true });
}

const walkable = (c: PlanCell | undefined): c is PlanCell =>
  !!c && (c.kind === 'floor' || c.kind === 'crust' || c.kind === 'deck');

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

/** Höhe einer Klippe: zwei Stufen über dem höchsten Boden in der Nähe, mindestens 4 */
function cliffH(out: ReadonlyMap<string, PlanCell>, c: PlanCell): number {
  let top: number = LAVA.floor;
  for (let dv = -2; dv <= 2; dv++)
    for (let du = -2; du <= 2; du++) {
      const n = out.get(key(c.u + du, c.o + dv));
      if (walkable(n)) top = Math.max(top, n.h);
    }
  return Math.max(4, top + 2);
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
 * Liegt [quer, vom Tor weg] auf dem Steg samt seiner Klippe vor der Mündung (dort weicht die Welt vom Grundriss ab)? Gerade
 * hinter dem Gang ein Streifen so breit wie der Gang, neben dem Gang dazu das Querstück um die Ecke (`turn`)
 */
export const onStegOf =
  ({ centre, side, turn }: Pick<Place, 'centre' | 'side' | 'turn'>, half = 2) =>
  (u: number, o: number): boolean => {
    if (o > 0) return false;
    if (Math.abs(u) <= half + 1) return true;
    const t = centre - ry + o; // Reihe im Raster des Gangs
    const g = u + side; // quer im Raster des Gangs
    return (
      !!side && Math.abs(t - turn) <= half + 1 && g >= Math.min(0, side) - half - 1 && g <= Math.max(0, side) + half + 1
    );
  };

/** Ein Feld der Lava-Welt aus dem Grundriss */
export function cellOf(c: PlanCell): Cell {
  const base: Cell = { h: c.h, ground: c.ground, deco: null, region: 'lava', solid: false, biome: 'lava' };
  if (c.kind === 'cliff') return { ...base, deco: 'rock', solid: true, region: 'border' };
  if (c.kind === 'knob') return { ...base, deco: 'lavaknob', solid: true, note: c.note };
  if (c.kind === 'switch') return { ...base, deco: 'lavaswitch', solid: true, note: c.note };
  if (c.kind === 'deck') return { ...base, note: c.note, ...(c.tone === undefined ? {} : { tone: c.tone }) };
  if (c.deco) return { ...base, deco: c.deco, solid: true, note: c.note };
  const rim: Cell = c.kind === 'crust' ? { ...base, crust: true } : base; // Krustensaum in eigener Farbe (Aufgabe 18)
  return c.lane === undefined ? rim : { ...rim, lane: { ride: 'topf', part: 'open', at: c.lane } };
}

/**
 * Die Lava-Welt in die Karte bauen (`map`, dort liegt schon der Gang durch den Felsring): Grundriss, Basaltsteg vom Gang
 * in die Bucht, Zuhause im Dampftal (Aufgabe 2). Liefert Bett, Felder (`realm`), Wohnplätze und Wohnorte der acht Arten
 * (Aufgabe 3, `spawnsOf` in mitwachsen-lava-tiere.ts), den Platz des Klangsteins des Tors und den Klangstein am Kachelofen-Bett (`more`); ein
 * Portal hat sie noch nicht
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
  steg(gang, place, mouth, passage, map, put);
  // Gang ab seiner Mitte gehört zur Lava-Welt (dort wechselt die Tieranzeige), wie bei Gletschertal und Wolkenwelt
  for (let t = gang.depth + 1 + Math.floor((gang.end - gang.depth) / 2); t <= gang.end; t++)
    for (let u = -gang.half - gang.wall; u <= gang.half + gang.wall; u++) realm.add(key(...gang.at(u, t)));
  const home = placeHome('lava', bed);
  homeGround(home, put);
  placeTopf(at, map, put); // Basaltkreis und Zahlensteine des Stapftopfs (Aufgabe 7): dort wohnt niemand
  placeKran(at, map, put); // Mast und Basaltkreis des Drehkrans (Aufgabe 8)
  placePlay(at, map, put); // Spielorte (Aufgabe 10): Zahlenpfad, Säulenorgel, Obsidianrutsche, Kullerglut, Steinmännchen
  const plan = [...lavaPlan().values()];
  const ways = placeGlow(seed, plan, at, home.wake, map); // Glutblumen, Bernsteinsteine, Dampflöcher (Aufgabe 18)
  const reach = reachOf(home.wake, map);
  // was man nicht erreicht, wird Klippe: keine Ecke, die man sieht, aber nie betritt; im Ockergras Moospolster
  for (const k of realm) {
    const c = map.get(k)!;
    if (c.region === 'lava' && stand(c) && !reach.has(k)) {
      const rock: Cell = { ...c, deco: 'rock', solid: true, region: 'border' };
      delete rock.crust; // Klippe, kein Saum mehr
      map.set(k, rock);
    } else if (c.ground === 'ochre' && !c.deco && mossPad(seed, k)) map.set(k, { ...c, color: OCHRE.moss });
  }
  adornLava(seed, plan, at, bed, ways, map); // flache Fülle (Aufgabe 18): Dort ist kein Wohnplatz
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
  return {
    bed,
    realm,
    spots,
    spawns: spawnsOf(seed, at, bed, map, realm, spots), // die acht Arten (Aufgabe 3): Lieblingsorte, die anderen verteilt
    stone: at(...LAVA.gateStone),
    more: [['lavabett', [bed[0] + LAVA_STONE[0], bed[1] + LAVA_STONE[1]]]], // Klangstein am Kachelofen-Bett
  };
}

/**
 * Basaltsteg vom Ende des Gangs bis in die Bucht (bis vor die Reihe `mouth`), daneben Klippe; gehört zur Lava-Welt. Gerade
 * oder, wenn die Welt neben dem Gang liegt (Aufgabe 15), mit einer Ecke (`stegOf`, wie der Wolkensteg): Klippe dann
 * ringsum, auch schräg, wo kein Fels des Felsrings steht
 */
function steg(
  gang: Gang,
  place: Place,
  mouth: number,
  passage: (x: number, y: number) => Cell,
  map: ReadonlyMap<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const floor = (p: Point) => put(p, { ...passage(...p), deco: null, region: 'lava', biome: 'lava' });
  const cliff = (u: number) => cellOf({ u, o: 0, kind: 'cliff', h: 4, ground: 'basalt' });
  if (!place.side) {
    for (let t = gang.end + 1; t < mouth; t++)
      for (let u = -gang.half - 1; u <= gang.half + 1; u++) {
        const p = gang.at(u, t);
        if (Math.abs(u) <= gang.half) floor(p);
        else put(p, cliff(u));
      }
    return;
  }
  const cells = stegOf(gang, place, mouth - 1);
  const on = new Set(cells.map(([u, t]) => key(u, t)));
  for (const [u, t] of cells) floor(gang.at(u, t));
  // Klippe ringsum, auch schräg; neben dem Ende des Gangs nur, wo der Felsring schon endet (sonst ist der Fels die Wand)
  const wall = (u: number, t: number) =>
    t > gang.end || (Math.abs(u) > gang.half + gang.wall && !map.has(key(...gang.at(u, t))));
  for (const [u, t] of cells)
    for (const [du, dt] of AROUND)
      if (!on.has(key(u + du, t + dt)) && t + dt < mouth && wall(u + du, t + dt))
        put(gang.at(u + du, t + dt), cliff(u + du));
}

/** Felder des Zuhauses außerhalb der Wiese am Bett `bed` (im Raster der Karte): Kürbisbeet und Warmquelle */
export const yardOf = (bed: Point) => {
  const at = ([dx, dy]: Spot): Point => [bed[0] + dx, bed[1] + dy];
  return { patch: LAVA.yard.patch.map(at), spring: at(LAVA.yard.spring), warm: at(LAVA.yard.warm) };
};

/**
 * Zuhause im Dampftal (Aufgabe 2): Wiese aus Ockergras, Kachelofen-Bett (warme Steinbank, gezeichnet über `bedFrame`),
 * Futterkrippe aus Basalt, Steinschale, Säulendach (feste Rückwand aus Basaltsäulen, darunter trockener Sand),
 * Klangstein links vorn, Pünktchens warmer Stein links neben dem Bett, Kürbisbeet links hinten am Rand der Wiese und die
 * Warmquelle rechts neben dem Säulendach (auf Ockergras, nicht Wiese: dort wohnt niemand)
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
    for (let x = x0; x <= x1; x++) put([x, y], { ...meadow(), ground: 'sand', roof: true });
  for (let x = x0; x <= x1; x++) put([x, y0 - 1], { ...fixed('pillarroof'), ground: 'basalt' }); // Rückwand, ihre Mitte ist `shelterStem`
  const yard = yardOf(h.bed);
  put(yard.warm, fixed('warmstone'));
  for (const p of yard.patch) put(p, { ...grass(), deco: 'pumpkin', solid: true });
  put(yard.spring, { ...grass(), deco: 'warmspring', solid: true });
}

/**
 * Liegt auf dem Feld `k` ("x,y") ein olivgrünes Moospolster im Ockergras (Nachtrag zu #96)? Kleine Polster aus zwei mal
 * zwei Feldern, je Polster mit Lücken, gut ein Fünftel der Fläche; fest je Seed
 */
export function mossPad(seed: number, k: string): boolean {
  const [x, y] = k.split(',').map(Number) as [number, number];
  return rand01(seed, 71, Math.floor(x / 2), Math.floor(y / 2)) < 0.3 && rand01(seed, 72, x, y) < 0.7;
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
