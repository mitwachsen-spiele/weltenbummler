// Kleines, das sich bewegt, in der Wüstenwelt (#336 R2, Rückmeldung vom 28.12.2026, Vorschlag C; vom Vater am 29.12.2026
// „gleich mitbauen“) – rein, ohne DOM und Three.js: wann und wo.
// - Steppenläufer: Nur im sanften Sandwind rollt ab und zu ein runder Busch langsam mit dem Wind über den Sand (im Bild
//   von links nach rechts, wie die Körner), auf einer freien Bahn nah an der Figur, und wird am Ende kleiner, wie davon
//   geweht. Wann, steht je Runde fest (Seed und Zeit, `rollRound`): Länge und Anfang jeder Runde streuen, manche Runden
//   bleiben leer, nie im Takt. Läuft die Figur hinein (oder rollt er in sie), hüpft er sanft ein Stück weiter (`HOP`).
// - Sandrose: An manchen Spieltagen liegt eine kleine rosa Sandrose offen im freien Sand, jeden Tag woanders (`roseOf`),
//   nie auf Weg, Gleis, Ding oder Wiese, nie nah am Bett. Steht die Figur auf ihr, ist sie gefunden: Sie funkelt einmal.
// Beides stumm, nur Bild: nichts wird gespeichert, keine Regel ändert sich, Glitzi führt nicht hin (keine
// Sehenswürdigkeit). Bild: mitwachsen-sand-kleines-look.ts. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Boden und Gruppen)

import type { Point } from '../../../../data/games/mitwachsen';
import { hash } from '../../../../lib/games/rng';
import type { World } from '../../mitwachsen-world';
import { echsenOf } from './mitwachsen-sand-echse';
import { soft } from './mitwachsen-sand-spuren';
import { openSand } from './mitwachsen-sand-wetter';

/**
 * Steppenläufer: Runden von `round` ms; jede beginnt um bis zu `jitter` ms versetzt und dauert `min` bis `min + spread` ms,
 * höchstens bis zum Ende ihrer Runde (so schrumpft er immer aus, statt mitten auf der Bahn zu verschwinden); je drei
 * Runden bleibt im Mittel eine leer. Erst ab so viel Wind (`wind`, 0 … 1). Die Bahn beginnt `reach` Felder links
 * der Figur in einer Reihe neben ihr (`tries`, nach Seed gedreht), höchstens `lane` Felder lang, mindestens `minLane`;
 * `radius` des Buschs (Felder), so lange (ms) wächst er am Anfang und schrumpft am Ende (`fade`)
 */
export const ROLL = {
  round: 9000,
  jitter: 3000,
  min: 7000,
  spread: 2500,
  wind: 0.3,
  reach: 7,
  tries: [2, -2, 3, -3, 1, -1, 4, -4],
  lane: 14,
  minLane: 9,
  radius: 0.28,
  fade: 700,
} as const;
/** Hüpfen beim Hineinlaufen: so nah (Felder), so lange (ms), so weit mit dem Wind und so hoch (Felder) */
export const HOP = { near: 0.8, ms: 650, by: 0.9, up: 0.4 } as const;

/** Eine Runde des Steppenläufers: Nummer, Zeit seit ihrem Anfang und ihre Dauer (ms) */
export type Round = { readonly r: number; readonly t: number; readonly dur: number };

/** Rollt gerade ein Steppenläufer (Zeit `now`, ms)? Die Runde, sonst null (Pause, leere Runde) */
export function rollRound(seed: number, now: number): Round | null {
  const r = Math.floor(now / ROLL.round);
  if (hash(seed, r, 911) % 3 === 0) return null; // leere Runde
  const late = hash(seed, r, 912) % ROLL.jitter;
  const start = r * ROLL.round + late;
  // nie über das Ende der Runde: sonst bräche die nächste Runde ihn mitten auf der Bahn in voller Größe ab
  const dur = Math.min(ROLL.min + (hash(seed, r, 913) % ROLL.spread), ROLL.round - late - 1);
  const t = now - start;
  return t >= 0 && t <= dur ? { r, t, dur } : null;
}

/** Eine Bahn des Steppenläufers: erstes Feld, Reihe, Länge (Felder), Boden */
export type Lane = { readonly x0: number; readonly y: number; readonly len: number; readonly z: number };

/** Rollt der Busch über dieses Feld? Sand, Weg oder Pflaster der Wüste, nichts Festes, kein Wasser, kein Hang, nicht am Zelt */
const rollable = (world: World, x: number, y: number) => {
  const c = world.cell(x, y);
  return (
    world.realm(x, y) === 'sand' &&
    !c.solid &&
    c.ground !== 'water' &&
    c.swell === undefined &&
    !c.garden &&
    !c.roof &&
    !c.gate &&
    !c.portal
  );
};

/**
 * Die Bahn der Runde `r`, wenn die Figur auf (px, py) steht: in einer der Reihen neben ihr (`ROLL.tries`, nach Seed und
 * Runde gedreht) vom Feld `reach` links von ihr nach rechts, so weit der Boden frei und gleich hoch ist (höchstens
 * `lane`); die erste, die mindestens `minLane` lang ist, sonst null
 */
export function laneOf(world: World, px: number, py: number, r: number): Lane | null {
  const tries = ROLL.tries;
  const turn = hash(world.seed, r, 914) % tries.length;
  for (let i = 0; i < tries.length; i++) {
    const y = Math.round(py) + tries[(i + turn) % tries.length]!;
    const x0 = Math.round(px) - ROLL.reach;
    if (!rollable(world, x0, y)) continue;
    const z = world.cell(x0, y).h;
    let len = 1;
    while (len < ROLL.lane && rollable(world, x0 + len, y) && world.cell(x0 + len, y).h === z) len++;
    if (len >= ROLL.minLane) return { x0, y, len, z };
  }
  return null;
}

/** Wo der Busch zur Zeit `t` der Runde liegt (Feld quer, ohne Hüpfer): gleichmäßig über die Bahn, nie über ihr Ende */
export const rollAt = (lane: Lane, t: number, dur: number) => lane.x0 + ((lane.len - 1) * Math.min(t, dur)) / dur;

/** Größe des Buschs (0 … 1): wächst am Anfang der Runde, schrumpft am Ende, wie herangeweht und davongeweht */
export const rollScale = (t: number, dur: number) => Math.max(0, Math.min(1, t / ROLL.fade, (dur - t) / ROLL.fade));

/** Wie weit ein Hüpfer `t` ms nach seinem Anfang ist: weiter (Felder) und hoch (Felder); fertig ab `HOP.ms` */
export function hopAt(t: number): { by: number; up: number; done: boolean } {
  const q = Math.max(0, Math.min(1, t / HOP.ms));
  return { by: HOP.by * q * q * (3 - 2 * q), up: HOP.up * Math.sin(Math.PI * q), done: q >= 1 };
}

/**
 * Sandrose: An zwei von drei Spieltagen liegt eine (`hash` aus Seed und Tag), mindestens `fromBed` Felder vom Zeltbett,
 * auf freiem, weichem Sand, nicht auf oder neben einer Echse. Gefunden, wenn die Figur auf ihrem Feld steht; dann funkelt
 * sie `sparkle` ms
 */
export const ROSE = { fromBed: 8, sparkle: 1400 } as const;

const roseSpots = new WeakMap<World, readonly Point[]>();
/** Plätze, auf denen eine Sandrose liegen kann (je Welt einmal) */
export function rosePlaces(world: World): readonly Point[] {
  let out = roseSpots.get(world);
  if (out) return out;
  const bed = world.homes.sand?.bed;
  const echsen = echsenOf(world).map((e) => e.at);
  out = bed
    ? world.spotsOf('sand').filter(([x, y]) => {
        const c = world.cell(x, y);
        return (
          openSand(world, x, y) &&
          soft(c) &&
          !c.trail &&
          !c.ride &&
          !c.garden &&
          Math.hypot(x - bed[0], y - bed[1]) >= ROSE.fromBed &&
          !echsen.some(([ex, ey]) => Math.max(Math.abs(ex - x), Math.abs(ey - y)) <= 1)
        );
      })
    : [];
  roseSpots.set(world, out);
  return out;
}

/** Wo am Spieltag `day` die Sandrose liegt, sonst null (an manchen Tagen keine) */
export function roseOf(world: World, day: number): Point | null {
  if (hash(world.seed, day, 921) % 3 === 0) return null;
  const places = rosePlaces(world);
  return places.length ? places[hash(world.seed, day, 922) % places.length]! : null;
}
