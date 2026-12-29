// Bild von Steppenläufer und Sandrose der Wüstenwelt (#336 R2, Vorschlag C; wann und wo: mitwachsen-sand-kleines.ts) –
// rein, ohne DOM und Three.js, als Körper (`View2D.bodies`, gleich in 2D und 3D):
// - Steppenläufer: ein runder Busch aus feinen Zweigen in Braun bis hellem Stroh; er rollt (Bilder des gedrehten Buschs
//   im Wechsel, mit leichtem Hüpfen), wächst am Anfang und wird am Ende kleiner; läuft die Figur hinein, hüpft er sanft
//   weiter. Nur im Sandwind, nie bei reduzierter Bewegung oder „Kamera bewegen: aus“.
// - Sandrose: eine kleine rosa Sandrose halb im Sand (das Modell der großen Sandrose der Nacht, kleiner); steht die Figur
//   auf ihr, funkelt sie einmal in Himmelblau und Rosa vor der Figur (kein Gold: keine Aktion), bei reduzierter Bewegung
//   ohne Funkeln.
// Beides stumm. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Boden und Gruppen)

import type { Part } from '../../../../lib/games/front';
import { SANDROSE_NACHT, scaled } from '../../../../data/games/worlds/sand/mitwachsen-erdmaennchen-model';
import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { inSand, sandSky } from './mitwachsen-sand-wetter';
import { HOP, ROLL, ROSE, hopAt, laneOf, rollAt, rollRound, rollScale, roseOf } from './mitwachsen-sand-kleines';

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/* ---------- Steppenläufer ---------- */

/** So viele Bilder hat ein Umlauf des rollenden Buschs, so viele Felder rollt er je Umlauf (Umfang) */
export const FRAMES = 8;
const TURN = 2 * Math.PI * ROLL.radius;

/** Zweige des Buschs: Punkte auf der Kugel (gleichmäßig verteilt), je ein kleiner Würfel in einem von drei Tönen */
const TWIGS: readonly (readonly [number, number, number, number])[] = Array.from({ length: 30 }, (_, i) => {
  const z = 1 - (2 * (i + 0.5)) / 30;
  const r = Math.sqrt(1 - z * z);
  const a = i * 2.399963;
  return [r * Math.cos(a), r * Math.sin(a), z, i % 3] as const;
});

/** Der Busch, um `k / FRAMES` eines Umlaufs gedreht (rollt nach vorn, +x), in der Größe `s` (0 … 1) */
function bushModel(k: number, s: number): readonly Part[] {
  const a = (2 * Math.PI * k) / FRAMES;
  const R = ROLL.radius * s;
  const twig = 0.075 * s;
  const parts: Part[] = TWIGS.map(([f, r, z, tone]) => {
    const [rf, rz] = [f * Math.cos(a) + z * Math.sin(a), -f * Math.sin(a) + z * Math.cos(a)];
    const color = C.steppenlaeufer[tone]!;
    return [rf * R - twig / 2, r * R - twig / 2, R + rz * R - twig / 2, twig, twig, twig, color, color];
  });
  // ein lockerer Kern, damit der Busch nicht hohl wirkt
  const core = R * 0.9;
  parts.push([-core / 2, -core / 2, R - core / 2, core, core, core, C.steppenlaeufer[0], C.steppenlaeufer[1]]);
  return parts;
}
const bushMemo = new Map<string, readonly Part[]>();
const bush = (k: number, s: number) => {
  const key = `${k}:${s}`;
  let parts = bushMemo.get(key);
  if (!parts) bushMemo.set(key, (parts = bushModel(k, s)));
  return parts;
};

/**
 * Was der Busch dieser Runde weiß: seine Bahn, wie weit er schon gehüpft ist (Felder), ein Hüpfer gerade und seit wann er
 * nach einem Hüpfer am Ende der freien Bahn liegt (dort schrumpft er aus, statt wegzuspringen)
 */
type Roll = { r: number; lane: ReturnType<typeof laneOf>; by: number; hop?: number; end?: number };
const rolls = new WeakMap<World, Roll>();

/** Wie weit der Busch zur Zeit `now` gehüpft ist (Felder) und wie hoch er gerade ist; ein fertiger Hüpfer zählt dazu */
function hopped(roll: Roll, now: number): { by: number; up: number } {
  if (roll.hop === undefined) return { by: roll.by, up: 0 };
  const h = hopAt(now - roll.hop);
  if (!h.done) return { by: roll.by + h.by, up: h.up };
  roll.by += HOP.by;
  roll.hop = undefined;
  return { by: roll.by, up: 0 };
}

/**
 * Der Steppenläufer je Bild: Nur in der Wüste, im Sandwind über `ROLL.wind`, in einer Runde (`rollRound`); die Bahn steht
 * je Runde fest (am Anfang neben der Figur gesucht). Kommt die Figur nah (`HOP.near`), hüpft er ein Stück weiter
 */
export function steppenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (still(at) || state.sleeping || !inSand(world, state)) return [];
  const wind = sandSky(world, state, at.night ?? 0)?.wind ?? 0;
  const round = rollRound(world.seed, at.now);
  if (!round || wind < ROLL.wind) {
    rolls.delete(world);
    return [];
  }
  let roll = rolls.get(world);
  if (roll?.r !== round.r) {
    roll = { r: round.r, lane: laneOf(world, state.player.x, state.player.y, round.r), by: 0 };
    rolls.set(world, roll);
  }
  const lane = roll.lane;
  if (!lane) return [];
  const along = rollAt(lane, round.t, round.dur);
  const { by, up } = hopped(roll, at.now);
  const last = lane.x0 + lane.len - 1;
  const y = lane.y;
  // über das Ende der freien Bahn gehüpft: er bleibt dort liegen und schrumpft aus, wie davongeweht
  if (along + by > last && roll.end === undefined) roll.end = at.now;
  const x = Math.min(along + by, last);
  const gone = roll.end === undefined ? 1 : 1 - (at.now - roll.end) / ROLL.fade;
  if (roll.end === undefined && roll.hop === undefined && Math.hypot(x - state.player.x, y - state.player.y) < HOP.near)
    roll.hop = at.now;
  const s = Math.round(Math.max(0, Math.min(rollScale(round.t, round.dur), gone)) * 4) / 4;
  if (s <= 0) return [];
  const k = ((Math.floor((x / TURN) * FRAMES) % FRAMES) + FRAMES) % FRAMES;
  const bounce = 0.04 * Math.abs(Math.sin((x / TURN) * Math.PI * 2));
  return [
    {
      id: 'sand:steppenlaeufer',
      key: `sand:steppenlaeufer:${k}:${s}`,
      x,
      y,
      z: lane.z + bounce + up,
      dir: 'e',
      parts: bush(k, s),
      foot: 0.22 * s,
    },
  ];
}

/* ---------- Sandrose ---------- */

/** Die kleine Sandrose im Sand: das Modell der großen Sandrose der Nacht, kleiner, ein wenig eingesunken */
export const ROSE_KLEIN: readonly Part[] = scaled(SANDROSE_NACHT, 0.7);
/** So weit (Felder) um die Figur zeigt das Bild die Sandrose */
export const ROSE_SEE = 24;

/** Ein Funke beim Finden: kleiner Würfel in Himmelblau oder Rosa */
const spark = (color: string): readonly Part[] => [[-0.07, -0.07, 0, 0.14, 0.14, 0.14, color, color]];
/**
 * Wo die Funken steigen: ein Stück vor der Figur, zur Kamera hin (`front` Felder; sonst stünde die Figur auf der Rose
 * und verdeckte sie in 2D), im Kreis mit `ring` Feldern, von `from` bis `from + rise` über dem Boden
 */
export const SPARK = { front: 0.45, ring: 0.45, from: 0.35, rise: 1.1, n: 6 } as const;
const SPARKS = [spark(C.funkeln[0]), spark(C.funkeln[1])] as const;

const found = new WeakMap<World, { day: number; since: number }>();

/** Die Sandrose des Tages, wenn sie nah bei der Figur liegt; beim Finden ein stilles Funkeln (sechs Funken steigen vor der Figur) */
export function roseBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!inSand(world, state)) return [];
  const p = roseOf(world, state.day);
  if (!p) return [];
  const [x, y] = p;
  if (Math.max(Math.abs(x - state.player.x), Math.abs(y - state.player.y)) > ROSE_SEE) return [];
  const z = world.cell(x, y).h - 0.02;
  const out: RideBody[] = [
    { id: 'sand:sandrose', key: 'sand:sandrose', x, y, z, dir: 'e', parts: ROSE_KLEIN, foot: 0 },
  ];
  const here = Math.round(state.player.x) === x && Math.round(state.player.y) === y;
  const was = found.get(world);
  if (here && was?.day !== state.day) found.set(world, { day: state.day, since: at.now });
  const mine = found.get(world);
  if (!mine || mine.day !== state.day || still(at)) return out;
  const t = (at.now - mine.since) / ROSE.sparkle;
  if (t < 0 || t >= 1) return out;
  for (let i = 0; i < SPARK.n; i++) {
    const a = (i / SPARK.n) * 2 * Math.PI + t * 2;
    out.push({
      id: `sand:sandrose:funke:${i}`,
      key: `sand:sandrose:funke:${i % 2}`,
      x: x + SPARK.ring * Math.cos(a),
      y: y + SPARK.front + SPARK.ring * 0.5 * Math.sin(a),
      z: z + SPARK.from + SPARK.rise * t,
      dir: 'e',
      parts: SPARKS[i % 2]!,
      foot: 0,
      shine: true,
    });
  }
  return out;
}

/** Steppenläufer und Sandrose je Bild */
export const kleinesBodies = (state: State, world: World, at: RideAt): RideBody[] => [
  ...steppenBodies(state, world, at),
  ...roseBodies(state, world, at),
];
