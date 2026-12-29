// Wüstenwelt „Sandwelt“ hinter dem Sandtor (Gegend 'sand') – rein und deterministisch: Derselbe Seed ergibt dieselbe
// Welt. Grundriss (Aufgabe 2 des Plans docs/games/wuestenwelt.md, #217): Vom Ende des Gangs führt eine Sandspur zwischen
// Sandbergen in die Wüste. Gleich links die kleine Oase mit dem Zeltbett und dem Wasserloch, um die Mitte der Ringweg,
// an ihm die Orte (Spurenfeld, Klangkrüge und Sandburg-Platz innen; Kakteengarten, singende Düne, Sandsteinfelsen und
// die große Düne mit der Rutsche außen), Dünen eine Stufe höher. Im Norden gegenüber dem Tor der Pyramiden-Vorplatz mit
// den Plätzen der sechs Feuerschalen und dahinter die Pyramide, 24 × 24 Felder, halb in den Sandbergen: Ihre Felder
// sind nie begehbar, nur die Türnische in der Mitte ihrer Südseite. Ringsum die Sandberge (`sandberg`, fest; seit
// Aufgabe 2b runde Dünen, mitwachsen-sand-berg.ts). Die drei Halte der Dattelbahn, der Platz der Dünenrutsche und der des Klangsteins
// bleiben eben und frei (`keep`); seit Aufgabe 8 läuft das Bohlengleis der Dattelbahn einmal rund durch die Wüste,
// begehbar wie ein Weg (mitwachsen-dattelbahn-place.ts). Hinter Pyramide und Sandbergen liegt die freie Stelle für das spätere Innere: Der
// Grundriss legt dort nichts hin (Test). Lage wie der Wald: gerade hinter dem Gang oder daneben (`Gang.aside`). Der
// Grundriss hängt nicht vom Seed ab (`sandPlan`). Alle Lagen [quer, nach Norden] relativ zur Mitte des Raums
// (`SAND_ROOM`), wie in src/data/games/worlds/sand/mitwachsen-sand.ts. Teil des Welt-Pakets der Wüste (index.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { Point } from '../../../../data/games/mitwachsen';
import {
  SAND,
  SAND_ROOM,
  inBlock,
  inDesert,
  pyramidBlock,
  type SandPlace,
  type Spot,
} from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { Cell } from '../../mitwachsen-cell';
import { placeHome, type Homestead } from '../../mitwachsen-home';
import { straightCentre } from '../../mitwachsen-behind';
import { arrivalOf } from '../../mitwachsen-arrival';
import { reachOf, standable } from '../../mitwachsen-reach';
import { bergHeights } from './mitwachsen-sand-berg';
import { swellUp } from './mitwachsen-sand-duene';
import { duneAt, duneNote, hillAt, segDist, stairAt } from './mitwachsen-sand-duenen-plan';

export { DUNE_NOTE, crestAt, duneAt, hillAt, stairAt } from './mitwachsen-sand-duenen-plan';
import type { Beyond, Gang, Kessel, KesselPlace } from '../../mitwachsen-pack-types';
import { guestSpawns, spawnsOf } from './mitwachsen-sand-tiere';
import { bodenAt, type Boden } from './mitwachsen-sand-boden';
import { placeRutsche, slideSpots } from './mitwachsen-sand-rutsche-place';
import { placeBahn } from './mitwachsen-dattelbahn-place';

const [CX, CY] = SAND.centre;
const { rx, ry } = SAND.shape;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const AROUND = [...NEIGHBOURS, [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const key = (x: number, y: number) => `${x},${y}`;

/**
 * Art eines Felds im Grundriss: Sand, Weg (Ringweg und Sandspur), Düne (eine Stufe höher, begehbar), Wasser (das
 * Wasserloch), Pflaster (Pyramiden-Vorplatz und Türnische, begehbar), Pyramide (fest), Feuerschale (fest, Platzhalter
 * bis Aufgabe 11), Sandsteinfelsen (fest), Sandberg am Rand (fest); seit Aufgabe 3 in der Oase Dattelpalme, Kaktus mit
 * Kaktusfeigen und Schöpfrad-Brunnen (je fest); seit Aufgabe 5 die Orte, die antworten: Klangkrug, Sandburg, Kaktus des
 * Kakteengartens, Erdmännchenbau (je fest); seit Aufgabe 11b die Buddelstellen (weicher Sand, begehbar, `note` ihre
 * Nummer); seit Aufgabe 11c die Sockel der Pharaonenkatzen links und rechts der Treppe (fest); seit #336 R2 die festen
 * Gruppen: Schirmakazie, Stück der umgefallenen Säule, Säulenkaktus und runder Stein (je fest), Wüstengras (begehbar)
 */
export type PlanKind =
  | 'floor'
  | 'path'
  | 'dune'
  | 'water'
  | 'plaza'
  | 'pyramid'
  | 'bowl'
  | 'rock'
  | 'rim'
  | 'palm'
  | 'cactus'
  | 'well'
  | 'jug'
  | 'castle'
  | 'garden'
  | 'burrow'
  | 'soft'
  | 'socle'
  | 'acacia'
  | 'column'
  | 'pillar'
  | 'grass'
  | 'stone';
/**
 * Ein Feld des Grundrisses [quer, nach Norden]: Art, Höhe; `place` der Ort, in dem es liegt; `keep`: bleibt eben und
 * frei (Zuhause, Halte der Dattelbahn, Rutsche, Weg zur Tür, Klangstein); `door`: Feld der Türnische; `note` (Aufgabe 5):
 * Ton eines Klangkrugs, welcher Halt, auf Dünen der Kamm der singenden Düne (1) und der Gipfel der großen Düne (2), auf
 * der Pyramide die Tür hinter der Türnische (1), auf einer Feuerschale ihre Nummer (Aufgabe 11); `halt`: hier liegt ein Halt der Dattelbahn (begehbar, Platzhalter bis
 * Aufgabe 8; 0 Oase, 1 Rutsche, 2 Vorplatz); `stair` (Aufgabe 6): eine Platte der Treppe aus Sandstein auf der Rückseite
 * der großen Düne (begehbar, `duenenstufe`); `step` (Aufgabe 11c): Stufe der Treppe vor der Türnische (1 … 3, 4 der
 * Absatz in der Nische, begehbar, `pyramidentreppe`); `plate` (Aufgabe 11c): ein Feld der goldenen Pyramidenplatte;
 * `floor` (#336 R2): Boden des freien Sands, Windrippeln, Tonpfanne oder Kies (mitwachsen-sand-boden.ts)
 */
export type PlanCell = {
  u: number;
  v: number;
  kind: PlanKind;
  h: number;
  place?: SandPlace;
  keep?: true;
  door?: true;
  note?: number;
  halt?: number;
  stair?: true;
  step?: number;
  plate?: true;
  floor?: Boden;
};

/** `note` auf der Pyramide: die Tür hinter der Türnische (auf Dünen: `DUNE_NOTE`) */
export const DOOR_NOTE = 1;

/**
 * Liegt [quer, nach Norden] in der Fläche der Wüste (ohne Sandberge und Pyramide)? Ellipse, hinten die Ecken
 * abgeschnitten (`SAND.corner`)
 */
export const inShape = (u: number, v: number) =>
  ((u - CX) / rx) ** 2 + ((v - CY) / ry) ** 2 < 1 &&
  Math.abs(u - CX) + v - CY <= SAND.corner &&
  !inBlock(pyramidBlock(), u, v);

/** Liegt [quer, nach Norden] auf dem Ringweg? */
export function ringAt(u: number, v: number): boolean {
  const { at, rx: a, ry: b, wide } = SAND.ring;
  const [du, dv] = [u - at[0], v - at[1]];
  const r = Math.hypot(du / a, dv / b);
  if (r === 0) return false;
  // Abstand zur Ellipse längs des Strahls von der Mitte, in Feldern
  return Math.abs(Math.hypot(du, dv) * (1 - 1 / r)) <= wide / 2;
}

/** Ist [quer, nach Norden] Weg: Ringweg oder Sandspur von der Mündung? */
export const pathAt = (u: number, v: number) =>
  ringAt(u, v) || segDist(u, v, SAND.arrival.from, SAND.arrival.to) <= SAND.arrival.wide / 2;

/** Ist [quer, nach Norden] das Wasserloch der Oase? */
export const waterAt = (u: number, v: number) => Math.hypot(u - SAND.water.at[0], v - SAND.water.at[1]) < SAND.water.r;

/** Ort an [quer, nach Norden] (der erste, in dessen Kreis es liegt) */
export function placeAt(u: number, v: number): SandPlace | undefined {
  return (Object.entries(SAND.places) as [SandPlace, { at: Spot; r: number }][]).find(
    ([, p]) => Math.hypot(u - p.at[0], v - p.at[1]) < p.r,
  )?.[0];
}

/** Die Felder der Türnische der Pyramide (in der Mitte ihrer Südseite, `SAND.door`) */
export function doorSpots(): Spot[] {
  const { x0, x1, depth } = SAND.door;
  const y0 = pyramidBlock().y0;
  const out: Spot[] = [];
  for (let v = y0; v < y0 + depth; v++) for (let u = x0; u <= x1; u++) out.push([u, v]);
  return out;
}

/** Die Plätze der sechs Feuerschalen: zwei an der Tür, vier am Weg */
export const bowlSpots = (): Spot[] => [...SAND.bowls.door, ...SAND.bowls.way];

/** Felder eines freien Platzes: Mitte `at`, `r` Felder ringsum (Schachbrett) */
const pad = (at: Spot, r: number): Spot[] =>
  Array.from({ length: (2 * r + 1) ** 2 }, (_, i) => [
    at[0] - r + (i % (2 * r + 1)),
    at[1] - r + Math.floor(i / (2 * r + 1)),
  ]);

/** Feld des Grundrisses vor den Dingen: Rand, Pyramide, Wasser, Vorplatz, Weg, Düne oder Sand */
function baseCell(u: number, v: number): PlanCell {
  const { floor } = SAND;
  if (inBlock(pyramidBlock(), u, v)) return { u, v, kind: 'pyramid', h: floor };
  if (!inShape(u, v)) return { u, v, kind: 'rim', h: floor };
  const place = placeAt(u, v);
  const at = { u, v, ...(place && { place }) };
  if (waterAt(u, v)) return { ...at, kind: 'water', h: 0 };
  if (inBlock(SAND.forecourt, u, v)) return { ...at, kind: 'plaza', h: floor };
  if (pathAt(u, v)) return { ...at, kind: 'path', h: floor };
  if (duneAt(u, v)) {
    // die Treppe auf der Rückseite der großen Düne (Aufgabe 6) ist eine Treppe, kein Gipfel
    const note = stairAt(u, v) ? undefined : duneNote(u, v);
    return {
      ...at,
      kind: 'dune',
      h: floor + 1 + hillAt(u, v),
      ...(note !== undefined && { note }),
      ...(stairAt(u, v) && { stair: true as const }),
    };
  }
  return { ...at, kind: 'floor', h: floor };
}

let plan: Map<string, PlanCell> | undefined;
/**
 * Der Grundriss der Wüste [quer, nach Norden] als "u,v" (einmal gerechnet, hängt nicht vom Seed ab): Sand, Dünen,
 * Ringweg und Sandspur, Wasserloch, Pyramiden-Vorplatz mit den Plätzen der Feuerschalen, Pyramide mit Türnische,
 * Sandsteinfelsen, Sandberge ringsum. Das Zuhause und der Weg vom Gang kommen erst beim Bau dazu (ihr Platz bleibt
 * hier frei: `keep`)
 */
export function sandPlan(): ReadonlyMap<string, PlanCell> {
  if (plan) return plan;
  const out = new Map<string, PlanCell>();
  const { rim, centre, shape, north } = SAND;
  // alles, was zur Wüste samt Sandbergen gehört (`inDesert`), im Rechteck um Fläche und Pyramide samt Sandbergen
  const [u0, u1] = [centre[0] - shape.rx - rim.side, centre[0] + shape.rx + rim.side];
  const [v0, v1] = [centre[1] - shape.ry - rim.south, centre[1] + shape.ry + rim.north + north];
  for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) if (inDesert(u, v)) out.set(key(u, v), baseCell(u, v));
  const set = (p: Spot, kind: PlanKind, more: Partial<PlanCell> = {}) => {
    const c = out.get(key(...p));
    if (c) Object.assign(c, { kind, h: SAND.floor }, more);
  };
  for (const p of doorSpots()) set(p, 'plaza', { door: true, step: STEPS + 1 }); // der Absatz hinter der Treppe (11c)
  placeEntrance(set);
  bowlSpots().forEach((p, n) => set(p, 'bowl', { note: n })); // Nummer der Schale (Aufgabe 11: brennt sie?)
  for (const p of SAND.rocks) set(p, 'rock');
  // die Oase (Aufgabe 3): Brunnen am Wasserloch, Dattelpalmen und Kakteen mit Kaktusfeigen
  set(SAND.oasis.well, 'well');
  for (const p of SAND.oasis.palms) set(p, 'palm');
  for (const p of SAND.oasis.cacti) set(p, 'cactus');
  placeOrte(out, set); // Orte, die antworten (Aufgabe 5)
  SAND.buddel.forEach((p, note) => set(p, 'soft', { note })); // Buddelstellen (Aufgabe 11b), `note`: ihre Nummer
  // was eben und frei bleibt: Zuhause, die Halte der Dattelbahn, die Linie der Rutsche, der Weg zur Tür, der Klangstein
  const keep = (p: Spot) => {
    const c = out.get(key(...p));
    if (c && (c.kind === 'floor' || c.kind === 'path' || c.kind === 'plaza' || c.kind === 'dune')) c.keep = true;
  };
  for (const c of out.values()) if (Math.hypot(c.u - SAND.bed[0], c.v - SAND.bed[1]) <= SAND.home) keep([c.u, c.v]);
  for (const s of Object.values(SAND.stops)) pad(s, SAND.stopPad).forEach(keep);
  keepSlide(keep);
  const { forecourt, bowls } = SAND;
  for (let v = forecourt.y0; v <= forecourt.y1; v++) for (let u = bowls.walk.x0; u <= bowls.walk.x1; u++) keep([u, v]);
  keep(SAND.gateStone);
  // schmale Spitzen zwischen Pyramide und abgeschnittener Ecke werden Sandberg: keine Sackgasse, in der man umkehren muss
  for (let more = true; more;) {
    more = false;
    for (const c of out.values())
      if (
        c.kind === 'floor' &&
        !c.keep &&
        NEIGHBOURS.filter(([du, dv]) => walkable(out.get(key(c.u + du, c.v + dv)))).length < 2
      ) {
        Object.assign(c, { kind: 'rim' });
        more = true;
      }
  }
  placeGruppen(out); // die festen Gruppen (#336 R2): Akazien, Säule, Gras und Steine, Säulenkakteen
  layFloor(out); // Boden lebendiger (#336 R2): Windrippeln, Tonpfanne und Kies auf dem freien Sand
  plan = out;
  return out;
}

/** Windrippeln, Tonpfanne und Kies (#336 R2, `bodenAt`) auf die Felder freien Sands des Grundrisses legen */
function layFloor(out: Map<string, PlanCell>) {
  const onRim = (u: number, v: number) => out.get(key(u, v))?.kind === 'rim';
  for (const c of out.values()) {
    const floor = bodenAt(c, onRim);
    if (floor) c.floor = floor;
  }
}

/**
 * Die festen Gruppen (#336 R2, `SAND.gruppen`) auf freien Sand setzen: drei Schirmakazien (`note` ihre Nummer), die
 * umgefallene Säule aus drei Stücken (`note` 0 Fuß, 1 Mitte, 2 Kapitell), zweimal drei Büschel Wüstengras und zwei runde
 * Steine, drei Säulenkakteen (`note` welcher). Nur auf Sand, der nicht frei bleiben muss (der Test prüft, dass jedes
 * Stück liegt)
 */
function placeGruppen(out: Map<string, PlanCell>) {
  const { akazien, saeule, gras, grasAt, steinAt, kakteen, kaktusAt } = SAND.gruppen;
  const put = ([u, v]: Spot, kind: PlanKind, note?: number) => {
    const c = out.get(key(u, v));
    if (c?.kind === 'floor' && !c.keep) Object.assign(c, { kind, h: SAND.floor, ...(note !== undefined && { note }) });
  };
  akazien.forEach((a, n) => put(a.at, 'acacia', n));
  for (let n = 0; n < 3; n++) put([saeule.at[0] - 1 + n, saeule.at[1]], 'column', n);
  for (const [gu, gv] of gras) {
    for (const [du, dv] of grasAt) put([gu + du, gv + dv], 'grass');
    for (const [du, dv] of steinAt) put([gu + du, gv + dv], 'stone');
  }
  kaktusAt.forEach(([du, dv], n) => put([kakteen[0] + du, kakteen[1] + dv], 'pillar', n));
}

/** So viele Stufen hat die Treppe vor der Türnische (Aufgabe 11c) */
export const STEPS = SAND.entrance.stairs.y1 - SAND.entrance.stairs.y0 + 1;

/**
 * Pyramidenplatte und Eingang (Aufgabe 11c): die Stufen der Treppe (Pflaster mit `step`, unten 1), die goldene Platte
 * (Pflaster mit `plate`) und die Sockel der beiden Katzen (fest)
 */
function placeEntrance(set: (p: Spot, kind: PlanKind, more?: Partial<PlanCell>) => void) {
  const { plate, stairs, socles } = SAND.entrance;
  for (let v = stairs.y0; v <= stairs.y1; v++)
    for (let u = stairs.x0; u <= stairs.x1; u++) set([u, v], 'plaza', { step: v - stairs.y0 + 1 });
  for (let u = plate.x0; u <= plate.x1; u++) set([u, plate.v], 'plaza', { plate: true });
  for (const p of socles) set(p, 'socle');
}

/** Die Dünenrutsche (Aufgabe 6) bleibt frei: die Felder ihrer Linie und ihre Nachbarn (der Bogen schwingt neben die Linie) */
function keepSlide(keep: (p: Spot) => void) {
  for (const [u, v] of slideSpots()) for (const [du, dv] of [[0, 0], ...AROUND] as const) keep([u + du, v + dv]);
}

/** Orte, die antworten (Aufgabe 5): Klangkrüge, Sandburg, Kakteengarten, Erdmännchenbau, Halte der Dattelbahn, Tür */
function placeOrte(out: Map<string, PlanCell>, set: (p: Spot, kind: PlanKind, more?: Partial<PlanCell>) => void) {
  SAND.orte.kruege.forEach((p, note) => set(p, 'jug', { note }));
  set(SAND.orte.burg, 'castle');
  for (const p of SAND.orte.garten) set(p, 'garden');
  set(SAND.orte.bau, 'burrow');
  Object.values(SAND.stops).forEach((p, halt) => {
    const c = out.get(key(...p));
    if (c) c.halt = halt;
  });
  const pyr = pyramidBlock();
  for (let u = SAND.door.x0; u <= SAND.door.x1; u++) {
    const c = out.get(key(u, pyr.y0 + SAND.door.depth));
    if (c?.kind === 'pyramid') c.note = DOOR_NOTE;
  }
}

const WALK = new Set<PlanKind>(['floor', 'path', 'dune', 'plaza', 'soft', 'grass']);
/** Ist ein Feld des Grundrisses begehbar (Sand, Weg, Düne, Pflaster samt Türnische, Buddelstelle, Wüstengras)? */
export const walkable = (c: PlanCell | undefined): c is PlanCell => !!c && WALK.has(c.kind);

/**
 * Lage der Wüste: Mitte des Raums (t im Raster des Gangs), quer versetzt um `side` (sonst 0), Reihe der Ecke ihres
 * Wegs vom Gang (`turn`) und die Abbildung [quer, nach Norden] → Feld
 */
type Place = KesselPlace & { centre: number; side: number; turn: number; at: (across: number, out: number) => Point };

/**
 * Wo die Wüste liegt: Zeltbett und alle Felder samt Sandbergen (ohne sie zu bauen); hängt nicht vom Seed ab. Gerade
 * hinter dem Gang oder, wenn der Kern sie gerückt hat (`Gang.aside`, wie der Wald), neben ihm
 */
export function placeSand(_seed: number, gang: Gang, beyond: Beyond): Place {
  const { centre, side, turn } = gang.aside ?? { centre: straightCentre(gang, beyond, SAND_ROOM), side: 0, turn: 0 };
  const at = (u: number, v: number) => gang.at(side + u, centre + v);
  const cells = [...sandPlan().values()].map((c) => at(c.u, c.v));
  return { bed: at(...SAND.bed), cells, centre, side, turn, at };
}

const base = (h: number): Cell => ({ h, ground: 'sand', deco: null, region: 'sand', solid: false, biome: 'sand' });

/** Die festen Gruppen (#336 R2, mitwachsen-sand-gruppen-look.ts): Ding je Art im Grundriss; Feste tragen ihre Nummer */
const GRUPPE_CELL: Partial<Record<PlanKind, Pick<Cell, 'deco' | 'solid'>>> = {
  acacia: { deco: 'akazie', solid: true },
  column: { deco: 'sandsaeule', solid: true },
  pillar: { deco: 'saeulenkaktus', solid: true },
  stone: { deco: 'rundstein', solid: true },
  grass: { deco: 'wuestengras', solid: false },
};
/**
 * Ein Feld der Sandberge am Rand: fest, hier endet die Welt. Seit Aufgabe 2b hohe, runde Dünen (Höhe im Bild beim Bau in
 * `Cell.note`, mitwachsen-sand-berg.ts; Bild mitwachsen-sand-berg-look.ts) mit eigener Antwort beim Dagegenlaufen: Sand
 * rieselt (Rand-Art `duene`, mitwachsen-edge.ts)
 */
export const SANDBERG: Cell = { ...base(SAND.floor), deco: 'sandberg', solid: true, region: 'border' };

/**
 * Ein Feld der Wüste aus dem Grundriss; auf einem Halt der Dattelbahn liegt die Bohle des Halts (`dattelhalt`, begehbar,
 * Aufgabe 5, Platzhalter bis Aufgabe 8); eine Buddelstelle ist weicher Sand (`buddelstelle`, Aufgabe 11b)
 */
export function cellOf(c: PlanCell): Cell {
  // Buddelstelle (Aufgabe 11b, mitwachsen-sand-buddel.ts): weicher Sand, begehbar; `note`: ihre Nummer
  if (c.kind === 'soft') return { ...base(c.h), deco: 'buddelstelle', note: c.note ?? 0 };
  // Sockel einer Pharaonenkatze links oder rechts der Treppe (Aufgabe 11c), fest
  if (c.kind === 'socle') return { ...base(c.h), ground: 'stone', deco: 'katzensockel', solid: true };
  const cell = c.kind === 'plaza' ? plazaCell(c) : kindCell(c);
  return c.halt === undefined ? cell : { ...cell, deco: 'dattelhalt', note: c.halt };
}

/**
 * Pflaster des Pyramiden-Vorplatzes und der Türnische; seit Aufgabe 11c darauf die goldene Pyramidenplatte und die
 * Stufen der Treppe vor der Türnische samt ihrem Absatz (begehbar)
 */
function plazaCell(c: PlanCell): Cell {
  const plaza: Cell = { ...base(c.h), ground: 'stone' };
  if (c.plate) return { ...plaza, deco: 'pyramidenplatte' };
  return c.step === undefined ? plaza : { ...plaza, deco: 'pyramidentreppe', note: c.step };
}

/** Ein Feld der Wüste aus der Art im Grundriss (ohne Pflaster, Sockel und Buddelstellen) */
/** Feld der festen Gruppen oder freier Sand mit Boden (#336 R2), sonst null */
function gruppeCell(c: PlanCell): Cell | null {
  const gruppe = GRUPPE_CELL[c.kind];
  if (gruppe) return { ...base(c.h), ...gruppe, ...(gruppe.solid && { note: c.note ?? 0 }) };
  return c.kind === 'floor' && c.floor ? { ...base(c.h), floor: c.floor } : null;
}

function kindCell(c: PlanCell): Cell {
  return gruppeCell(c) ?? planCell(c);
}

function planCell(c: PlanCell): Cell {
  switch (c.kind) {
    case 'rim':
      return SANDBERG;
    case 'water':
      return { ...base(0), ground: 'water' };
    case 'path': // Ringweg und Sandspur: ein heller Pfad (#217 Review B, `trail`, `SAND_TRAIL` im Kern)
      return { ...base(c.h), ground: 'path', trail: true };
    case 'pyramid': // Fußfelder der Pyramide (Stufe 1): nie begehbar, das große Modell im Bild (Aufgabe 11); `note`: Tür
      return {
        ...base(c.h),
        ground: 'stone',
        deco: 'pyramide',
        solid: true,
        ...(c.note !== undefined && { note: c.note }),
      };
    case 'bowl': // Feuerschale (Aufgabe 11), nie begehbar; `note`: ihre Nummer (0, 1 an der Tür, 2 … 5 am Weg)
      return { ...base(c.h), ground: 'stone', deco: 'feuerschale', solid: true, note: c.note ?? 0 };
    case 'rock':
      return { ...base(c.h), deco: 'sandfels', solid: true };
    case 'palm': // Dattelpalme der Oase (Aufgabe 3): Hineinlaufen pflückt Datteln (mitwachsen-chores.ts)
      return { ...base(c.h), deco: 'dattelpalme', solid: true };
    case 'cactus': // runder Kaktus mit Kaktusfeigen
      return { ...base(c.h), deco: 'kaktusfeige', solid: true };
    case 'well': // Schöpfrad-Brunnen am Wasserloch: Hineinlaufen füllt die Kanne
      return { ...base(c.h), deco: 'brunnen', solid: true };
    // Orte, die antworten (Aufgabe 5, mitwachsen-sand-orte.ts)
    case 'jug':
      return { ...base(c.h), deco: 'klangkrug', solid: true, note: c.note ?? 0 };
    case 'castle':
      return { ...base(c.h), deco: 'sandburg', solid: true };
    case 'garden':
      return { ...base(c.h), deco: 'gartenkaktus', solid: true };
    case 'burrow':
      return { ...base(c.h), deco: 'erdbau', solid: true };
    default: {
      // Sand und Dünen (Kamm, Gipfel); die Treppe aus Sandsteinplatten auf der großen Düne (Aufgabe 6)
      const cell: Cell = c.stair ? { ...base(c.h), deco: 'duenenstufe' } : base(c.h);
      return c.note === undefined ? cell : { ...cell, note: c.note };
    }
  }
}

/**
 * Die Wüste in die Karte bauen (`map`, dort liegt schon der Gang durch den Felsring): Grundriss, Sandspur vom Gang bis
 * in die Wüste, Zuhause in der Oase (bis Aufgabe 3 nur Bett, Wiese, Futter- und Wassertrog). Liefert Bett, Felder
 * (`realm`), Wohnplätze, Wohnorte der acht Arten (Aufgabe 4, `spawnsOf`) und den Platz des Klangsteins des Tors; ohne
 * Portal
 */
export function buildSand(
  seed: number,
  gang: Gang,
  beyond: Beyond,
  passage: (x: number, y: number) => Cell,
  map: Map<string, Cell>,
): Kessel {
  const place = placeSand(seed, gang, beyond);
  const { at, bed } = place;
  const realm = new Set<string>();
  const put = (p: Point, c: Cell) => {
    map.set(key(...p), c);
    realm.add(key(...p));
  };
  const planAt = new Map<string, readonly [number, number]>();
  for (const c of sandPlan().values()) {
    put(at(c.u, c.v), cellOf(c));
    planAt.set(key(...at(c.u, c.v)), [c.u, c.v]);
  }
  placeRutsche(at, map, put); // die Dünenrutsche (Aufgabe 6): Startplatz, Rinne und Sandkissen unter ihrem Bogen
  placeBahn(at, map, put); // das Bohlengleis der Dattelbahn (Aufgabe 8), begehbar wie ein Weg
  // Sandspur vom Ende des Gangs bis in die Wüste: Weg, daneben Sandberge (`arrivalOf`, wie Wald und Wasserwelt)
  const mouth = place.centre + CY - ry; // Reihe vor der ersten Reihe der Fläche: Bis hierher reicht der Weg
  const way = { ground: 'path', trail: true } as const;
  const onSteg = arrivalOf(gang, place, mouth, passage, map, put, { region: 'sand', way, wall: SANDBERG });
  // Gang ab seiner Mitte gehört zur Wüste (dort wechselt die Tieranzeige), wie beim Wald
  for (let t = gang.depth + 1 + Math.floor((gang.end - gang.depth) / 2); t <= gang.end; t++)
    for (let u = -gang.half - gang.wall; u <= gang.half + gang.wall; u++) realm.add(key(...gang.at(u, t)));
  const home = placeHome('sand', bed);
  homeGround(home, map, onSteg, put);
  const reach = reachOf(home.wake, map);
  // was man nicht erreicht, wird Sandberg: keine Ecke, die man sieht, aber nie betritt
  for (const k of realm) {
    const c = map.get(k)!;
    if (c.region === 'sand' && standable(c) && !reach.has(k)) map.set(k, SANDBERG);
  }
  // die Sandberge bekommen ihre Höhe im Bild (Aufgabe 2b): runde Dünen, die innerste Reihe zwei über dem Boden davor
  bergHeights(map, realm, (x, y) => planAt.get(key(x, y)));
  // die Dünen bekommen ihren weichen Hang (#217 Review B): keine Terrassen, der Hang läuft auf dem Sand aus
  swellUp(map, realm);
  plainFloor(map, realm); // Windrippeln, Tonpfanne und Kies nur auf freiem, ebenem Sand (#336 R2)
  const away = new Set(Object.values(SAND.stops).flatMap((s) => pad(s, SAND.stopPad).map((p) => key(...at(...p)))));
  const spots = [...reach].flatMap((k) => {
    const c = map.get(k)!; // nur Felder der Karte sind erreichbar
    const [x, y] = k.split(',').map(Number) as [number, number];
    const ok = c.region === 'sand' && !c.garden && !c.deco && !c.ride && !onSteg.has(k) && !away.has(k);
    return ok ? [[x, y] as Point] : [];
  });
  const spawns = spawnsOf(seed, at, bed, map, realm, spots); // die acht Arten (Aufgabe 4): Lieblingsorte, die anderen verteilt
  const rests = guestSpawns(spawns, at, spots); // unter den Akazien und an der Säule wohnt je ein weiteres Tier (#336 R2)
  // die freie Stelle für das Innere der Pyramide (#234 P3): bauen darf dort nur deren Paket, mit ihrem Schalter. Seit P5
  // die Felder der Tür hinter der Nische (`gate`) und davor ihre vordere Reihe (`porch`, die Nische hat immer Felder,
  // `SAND.door`); wann die Tür wach ist, setzt index.ts ein (`doorStage` kennt diese Datei, nicht umgekehrt)
  const { x0, x1, depth } = SAND.door;
  const y0 = pyramidBlock().y0;
  const across = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i);
  const inside = {
    at,
    area: SAND.inner,
    door: at(...doorSpots()[0]!),
    gate: across.map((u) => at(u, y0 + depth)),
    porch: across.map((u) => at(u, y0)),
    open: () => false,
  };
  return { bed, realm, spots, spawns, rests, stone: at(...SAND.gateStone), inside };
}

/**
 * Windrippeln, Tonpfanne und Kies (#336 R2) bleiben nur auf freiem, ebenem Sand: Wo der Bau später Gleis, Rutsche, Wiese,
 * Weg, ein Ding oder den Hang einer Düne hingelegt hat, ist das Feld wieder Sand wie bisher
 */
function plainFloor(map: Map<string, Cell>, realm: ReadonlySet<string>) {
  for (const k of realm) {
    const c = map.get(k);
    if (!c?.floor) continue;
    const plain =
      c.ground === 'sand' && !c.ride && !c.deco && !c.garden && !c.trail && !c.solid && c.swell === undefined;
    if (plain) continue;
    const rest = { ...c };
    delete rest.floor;
    map.set(k, rest);
  }
}

/**
 * Zuhause in der Oase (Aufgabe 3, wie das Waldbett im hohlen Baumfuß): eine Wiese aus Sand um das Zeltbett, links der
 * Futtertrog aus Palmholz (`oasentrog`: Datteln und Kaktusfeigen), rechts das Wasserbecken aus Ton (`oasenbecken`),
 * dahinter das Zelt: sein Unterstand (`roof`, die Tiere stehen dort bei Regen) und hinten in der Mitte die Zeltstange
 * mit Kissen (`zelt`, fest, `shelterStem`; sie trägt im Bild das gestreifte Dach, mitwachsen-sand-oase-look.ts). Alle
 * Bahnen sind hochgebunden, das Zelt ist ringsum offen. Alles im Raster der Karte ans Bett gelegt (`HOMES.sand`); Brunnen, Palmen und Kakteen liegen im
 * Grundriss außerhalb dieses Kreises (`SAND.oasis`). Die Wiese liegt nur auf der Fläche: Sandberge und die Sandspur vom
 * Gang bleiben, wie sie sind
 */
function homeGround(
  h: Homestead,
  map: ReadonlyMap<string, Cell>,
  steg: ReadonlySet<string>,
  put: (p: Point, c: Cell) => void,
) {
  const [bx, by] = h.bed;
  const meadow = (): Cell => ({ ...base(SAND.floor), garden: true });
  for (let dy = -h.meadow; dy <= h.meadow; dy++)
    for (let dx = -h.meadow; dx <= h.meadow; dx++) {
      const k = key(bx + dx, by + dy);
      if (Math.hypot(dx, dy) <= h.meadow + 0.5 && map.get(k)?.deco !== 'sandberg' && !steg.has(k))
        put([bx + dx, by + dy], meadow());
    }
  const fixed = (deco: Cell['deco']): Cell => ({ ...meadow(), deco, solid: true });
  put(h.bed, { ...base(SAND.floor), deco: 'bed', solid: true });
  put(h.food, fixed('oasentrog'));
  put(h.water, fixed('oasenbecken'));
  const { x0, y0, x1, y1 } = h.shelter;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put([x, y], { ...meadow(), roof: true });
  // hinten in der Mitte die Zeltstange mit den Kissen (`shelterStem`, fest); sonst ist das Zelt ringsum offen
  // (hochgebundene Bahnen): So muss niemand um eine Rückwand herum, wenn die Mündung hinter dem Bett liegt
  put(h.shelterStem, fixed('zelt'));
}
