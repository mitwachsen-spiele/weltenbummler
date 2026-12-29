// Begleiter und Morgen drinnen (#234 P10) – rein, neutral für Welt-Pakete (Pyramide, später der Unterwasser-Teil der
// Wasserwelt #235; Architektur-Regel `inside-is-for-packs`): Was die Ansichten drinnen (über der Schulter, von oben in
// 2D und 3D) vom Begleiter und vom Morgen brauchen. Kein bestimmter Ort und kein bestimmtes Wesen in den Typen.
// - Der Begleiter (Glitzi nach dem Glitzerfeuer, `Animal.buddy`) ist drinnen Licht und Wegweiser (Spieltest vom
//   24.12.2026, Punkt 5: „Flügelschlag wie draußen, etwas größer, ein eigener warmer Lichtschein, Glitzi fliegt vor der
//   Figur im Bild“). Über der Schulter fliegt er ein Stück vor ihr (`companionSpot`), vor einer Wand dicht vor ihr,
//   etwas über Kopfhöhe, mit dem Flügelschlag seines Pakets (`Species.flaps`); führt er (`aloft`: Hinführen, er fliegt
//   eine Abzweigung voraus und wartet, mitwachsen-sight.ts), fliegt er dort, in derselben Größe und Höhe (`palTarget`),
//   und Schein und Licht folgen ihm. Von oben (2D und 3D gleich) steht er an seinem Feld der Regeln. Schläft die Figur,
//   liegt er neben dem Bett.
// - Der Morgen (Konzeptseite: „Aufwachen: am Morgen in der Bettkammer, ein Sonnenstrahl fällt durch die Tür, Glitzi ist
//   da“): Nach dem Aufwachen fällt `MORNING` Takte lang ein warmer Strahl durch die Tür drinnen (`morningOf`), der
//   langsam vergeht; wo er liegt, sagt `beamCells`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Bettkammer, Mond-Knopf und Glitzi drinnen (#234 P10)“)

import type { RegionId, SpeciesId } from '../../data/games/mitwachsen';
import type { Dir } from '../../lib/games/front';
import { forward, type InsidePose, type V3 } from './mitwachsen-inside-camera';
import { STEP, type LookGrid } from './mitwachsen-inside-look';
import { CLOCK } from './mitwachsen-inside-turn';
import type { InsideWay } from './mitwachsen-pack-types';

/** So viele Takte (30 s) nach dem Aufwachen fällt der Sonnenstrahl durch die Tür, zuletzt immer schwächer */
export const MORNING = 300;
/** So weit (Felder) reicht der Strahl von der Tür drinnen hinein */
export const BEAM_REACH = 4;

/**
 * Wie stark der Morgen gerade ist (1 gleich nach dem Aufwachen, 0 nach `MORNING` Takten, im Schlaf und vor dem ersten
 * Aufwachen 0): Der Strahl vergeht weich (quadratisch), nie mit einem Sprung
 */
export function morningOf(s: { sleeping: boolean; tick: number; wokeAt: number }): number {
  if (s.sleeping) return 0;
  const t = (s.tick - s.wokeAt) / MORNING;
  return t < 0 || t >= 1 ? 0 : (1 - t) * (1 - t);
}

/**
 * Felder des Sonnenstrahls: von jedem Feld der Tür drinnen bis `BEAM_REACH` Felder hinein (Richtung `inward`), bis zur
 * ersten Wand; mit der Stärke dort (an der Tür 1, nach innen weniger)
 */
export function beamCells(
  grid: Pick<LookGrid, 'cell'>,
  way: Pick<InsideWay, 'inner' | 'inward'>,
): { x: number; y: number; k: number }[] {
  const [dx, dy] = STEP[way.inward];
  const out: { x: number; y: number; k: number }[] = [];
  for (const [x0, y0] of way.inner)
    for (let i = 0; i <= BEAM_REACH; i++) {
      const [x, y] = [x0 + dx * i, y0 + dy * i];
      if (grid.cell(x, y).wall) break;
      out.push({ x, y, k: 1 - i / (BEAM_REACH + 1) });
    }
  return out;
}

/** Ein Wesen, wie die Ansichten es sehen (Teil von `State.animals`) */
type Walker = {
  id: string;
  species: SpeciesId;
  x: number;
  y: number;
  dir: Dir;
  buddy?: true;
  nap?: true;
  aloft?: true;
  bench?: true;
};

/**
 * Der Begleiter drinnen: wer (`id`, Art), wo er in den Regeln ist, ob er gerade führt (`lead`: in der Luft voraus) oder
 * schläft (`nap`)
 */
export type Companion = {
  id: string;
  species: SpeciesId;
  x: number;
  y: number;
  dir: Dir;
  lead: boolean;
  nap: boolean;
};

/**
 * Der Begleiter in der Gegend `realm` (Glitzi nach dem Glitzerfeuer: ein Tier mit `buddy`, nicht am Halt wartend);
 * sonst null. Wo er in den Regeln steht, entscheidet die Gegend (er folgt der Figur auch durch die Tür, die Tiere warten
 * draußen)
 */
export function companionIn(
  s: { animals: readonly Walker[] },
  world: { realm(x: number, y: number): RegionId },
  realm: RegionId,
): Companion | null {
  const a = s.animals.find((t) => t.buddy && !t.bench && world.realm(t.x, t.y) === realm);
  return a
    ? { id: a.id, species: a.species, x: a.x, y: a.y, dir: a.dir, lead: !!a.aloft && !a.nap, nap: !!a.nap }
    : null;
}

/**
 * Wo der Begleiter über der Schulter fliegt: `ahead` Felder vor der Figur in ihrer Blickrichtung (während einer Drehung
 * mit ihr), `up` über dem Boden dort; ist nur ein Feld frei, über diesem (`one`), steht vor ihr eine Wand, dicht vor
 * ihr (`near`), damit er nie in der Wand steckt.
 * Er wippt ruhig auf und ab (`bob`, nicht bei reduzierter Bewegung, `still`). Größer als im Test-Gang (0,34), aber
 * kleiner als draußen am Boden (`scale`): Er soll den Gang vor der Figur nicht verdecken
 */
export const COMPANION = { ahead: 1.6, one: 0.9, near: 0.45, up: 1.45, bob: 0.06, scale: 0.55 } as const;

/** Lage des fliegenden Begleiters in Feldern: x, Höhe, y (die Mitte eines Felds liegt bei +0,5) */
export function companionSpot(
  cell: LookGrid['cell'],
  pose: InsidePose,
  now: number,
  still: boolean,
): [x: number, z: number, y: number] {
  const [fx, fz] = forward(pose.quarter);
  const d = CLOCK[((Math.round(pose.quarter) % 4) + 4) % 4]!;
  const free = (n: number) => !cell(Math.round(pose.x) + STEP[d][0] * n, Math.round(pose.y) + STEP[d][1] * n).wall;
  const reach = !free(1) ? COMPANION.near : free(2) ? COMPANION.ahead : COMPANION.one;
  const [x, y] = [pose.x + 0.5 + fx * reach, pose.y + 0.5 + fz * reach];
  const ground = cell(Math.floor(x), Math.floor(y));
  const floor = ground.wall ? pose.z : Math.max(pose.z, ground.h);
  const bob = still ? 0 : Math.sin(now / 420) * COMPANION.bob;
  return [x, floor + COMPANION.up + bob, y];
}

/**
 * Wohin der Begleiter in diesem Bild fliegt (Felder: x, Höhe, y; die Mitte eines Felds bei +0,5). Schläft er oder die
 * Figur (`asleep`): auf seinem Feld am Boden. Führt er (`lead`): über seinem Wartefeld der Regeln, so hoch wie sonst
 * (`COMPANION.up`), in jeder Ansicht. Von oben (`kind` 'oben'): über seinem Feld der Regeln, wie 2D ihn
 * dort zeichnet (eine Regel für 2D und 3D von oben). Über der Schulter: vor der Figur (`companionSpot`)
 */
export function palTarget(
  cell: LookGrid['cell'],
  c: Pick<Companion, 'x' | 'y' | 'lead' | 'nap'>,
  asleep: boolean,
  pose: InsidePose,
  kind: 'schulter' | 'oben',
  now: number,
  still: boolean,
): V3 {
  const floor = cell(c.x, c.y).h;
  if (asleep || c.nap) return [c.x + 0.5, floor, c.y + 0.5];
  if (c.lead || kind === 'oben') return [c.x + 0.5, floor + COMPANION.up, c.y + 0.5];
  return companionSpot(cell, pose, now, still);
}

/**
 * Licht um die Figur: so weit vor ihr, so hoch, so weit reicht es (dort fliegt mit P10 Glitzi). Seit #336 R1 etwas näher
 * an der Figur (vorher 0,9 voraus), damit ein Gang neben ihr so hell ist wie einer voraus; fliegt Glitzi, rückt ihr Licht
 * um `back` des Wegs von ihr zur Figur zurück (sie selbst fliegt, wo sie fliegt). Gemessen im Browser (Review R1): Mit
 * 0,55 und `back` 0,4 war der Boden neben der Figur deutlich heller als voraus, darum nur etwas näher
 */
export const NEAR_LIGHT = { ahead: 0.8, up: 1.5, reach: 6.5, back: 0.25 } as const;
/**
 * Weicher Lichtkreis unter der Figur (#336 R1): so groß (Radius in Feldern), dass er im Gang 2 Felder breit aus jeder
 * Spur quer bis an beide Wände reicht (die fernere steht 1,5 Felder von ihrer Mitte), so hell, knapp über dem Boden.
 * Nur ein Hauch (Review R1, im Browser gemessen, docs/specs/mitwachsen.md): Mit 0,55 stand die Figur auf einem deutlich
 * helleren Fleck; ab gut 0,08 ist der Boden neben ihr über 10 % heller als voraus
 */
export const FOOT_POOL = { r: 2.1, opacity: 0.04, up: 0.02 } as const;

/**
 * Wo das Licht um die Figur steht (#336 R1; Felder: x, Höhe, y): fliegt Glitzi (`pal`, ihr Licht), um `NEAR_LIGHT.back`
 * des Wegs von ihr zur Figur zurück, sonst `NEAR_LIGHT.ahead` vor der Figur in Blickrichtung
 */
export function nearLightAt(pose: InsidePose, pal: V3 | null): V3 {
  const [cx, cz] = [pose.x + 0.5, pose.y + 0.5];
  if (pal) return [pal[0] + (cx - pal[0]) * NEAR_LIGHT.back, pal[1], pal[2] + (cz - pal[2]) * NEAR_LIGHT.back];
  const [fx, fz] = forward(pose.quarter);
  return [cx + fx * NEAR_LIGHT.ahead, pose.z + NEAR_LIGHT.up, cz + fz * NEAR_LIGHT.ahead];
}
