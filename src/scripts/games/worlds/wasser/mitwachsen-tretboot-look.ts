// Das Tretboot „Plitsch“ im Bild (#336 R3a, Regeln in mitwachsen-tretboot.ts), gleich für 2D und 3D (Haken
// `View2D.bodies`) – rein, ohne DOM und Three.js. Körper: das Boot (Platzhalter, Modell in
// src/data/games/worlds/wasser/mitwachsen-tretboot-model.ts), solange die Figur in der Wasserwelt ist, und die Bojen.
// - Geschmeidig: Zwischen den Takten liegt das Boot nach der glatten Uhr auf dem quadratischen B-Spline durch die
//   letzten drei Stände der Regeln (`was`, `before`, jetzt; dieselbe Formel wie `shownPos` der Fahrzeuge), Lage und
//   Kurs. So ändert sich das Tempo im Bild gleichmäßig, der Bug dreht stufenlos (3D `yaw`, 2D die Richtung).
// - Sitzt das Kind darin, trägt der Körper die Figur (`seat`, `carry`, `sits`: das Modell zeigt sie sitzend und mit dem
//   Bug gedreht; die Kamera folgt). Glitzi fliegt wie zu Fuß.
// - Anstoßen: sacht schaukeln (`ROCK_TICKS` Takte, quer geneigt und ein wenig auf und ab), sonst ruhiges Auf und Ab
//   nach der Zeit; still bei reduzierter Bewegung und „Kamera bewegen: aus“. Kein Ton.
// - Goldene Leiste bis zur ersten Fahrt (wie die anderen Fahrzeuge).
// - Bojen: helle Bojen mit Band, sacht auf und ab, je eine etwas anders (nach ihrer Lage), sonst still.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt (#336 R3a: Tretboot)“)

import { dirTo } from '../../mitwachsen-free';
import type { Part } from '../../../../lib/games/front';
import {
  BUOY_DRAFT,
  TRET_DRAFT,
  buoyParts,
  tretParts,
} from '../../../../data/games/worlds/wasser/mitwachsen-tretboot-model';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { WATER_TOP, type World } from '../../mitwachsen-world';
import { ROCK_TICKS, TRETBOOT, boatOf, tretGebiet, tretRidden, wrap, type Pose } from './mitwachsen-tretboot';

/** Kennung des Körpers (`ride:` trifft das Antippen) */
export const TRET_ID = `ride:${TRETBOOT}`;
/** Halbe Spanne des Glättens um die Mitte eines Takts (wie `SMOOTH` der glatten Uhr) */
const SMOOTH = 0.5;

const memo = new Map<string, readonly Part[]>();
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/**
 * Ein Wert im Bild nach der glatten Uhr (`f`, −1 … 1) aus den drei Ständen: um die Mitte eines Takts auf dem
 * quadratischen B-Spline, sonst geradlinig (wie `shownPos` in src/lib/games/glide-clock.ts)
 */
export function shownAt(before: number, was: number, now: number, f: number, smooth: boolean): number {
  if (smooth && Math.abs(f) <= SMOOTH) {
    const u = f + SMOOTH;
    return ((1 - u) ** 2 / 2) * before + ((1 + 2 * u - 2 * u * u) / 2) * was + ((u * u) / 2) * now;
  }
  if (f >= 0) return was + (now - was) * f;
  return was + (was - before) * f;
}

/** Lage und Kurs des Boots im Bild (Kurs stetig: über ±π ohne Sprung) */
export function shownPose(before: Pose, was: Pose, now: Pose, at: Pick<RideAt, 'frac' | 'glide'>): Pose {
  const f = at.glide ?? at.frac;
  const smooth = at.glide !== undefined;
  const w = was[2];
  const b = w + wrap(before[2] - w);
  const n = w + wrap(now[2] - w);
  return [
    shownAt(before[0], was[0], now[0], f, smooth),
    shownAt(before[1], was[1], now[1], f, smooth),
    wrap(shownAt(b, w, n, f, smooth)),
  ];
}

/**
 * Körper des Tretboots je Bild: das Boot (mit dem Kind oder leer) und die Bojen, solange die Figur in der Wasserwelt ist.
 * Leer ohne Gebiet
 */
export function tretBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (world.realm(state.player.x, state.player.y) !== 'wasser') return [];
  const g = tretGebiet(world);
  const p = g && boatOf(state, world);
  if (!g || !p) return [];
  const still = at.reduced || !!at.calm;
  const now: Pose = [p.x, p.y, p.yaw];
  const [x, y, yaw] = still ? now : shownPose(p.before, p.was, now, at);
  const rider = !!p.rider && !state.sleeping;
  const gold = !rider && !tretRidden(state.packs);
  const k = `${TRET_ID}:${+rider}${+gold}`;
  // sacht auf und ab nach der Zeit; nach dem Anstoßen schaukelt es kurz quer (nur Bild)
  const bob = still ? 0 : 0.012 * Math.sin(at.now / 850) + 0.006 * Math.sin(at.now / 1490 + 2);
  const t = p.rock === undefined ? Infinity : state.tick - p.rock + at.frac;
  const rock = still || t > ROCK_TICKS ? 0 : Math.sin(t * 1.6) * (1 - t / ROCK_TICKS);
  const boat: RideBody = {
    id: TRET_ID,
    key: k,
    x, // Feldmitte bei ganzen Zahlen, wie die Regeln
    y,
    z: WATER_TOP - TRET_DRAFT + bob + 0.025 * Math.abs(rock),
    dir: dirTo(Math.cos(yaw), Math.sin(yaw)),
    yaw,
    ...(rock !== 0 && { bank: 0.09 * rock }),
    parts: model(k, () => tretParts({ rider, gold })),
    foot: 0,
    ...(rider && { seat: true as const, carry: true as const, sits: true as const }),
  };
  return [boat, ...buoyBodies(g.buoys, at, still)];
}

/** Die Bojen: sacht auf und ab, je eine etwas versetzt; still bei reduzierter Bewegung */
function buoyBodies(buoys: readonly (readonly [number, number])[], at: RideAt, still: boolean): RideBody[] {
  const parts = model('tretboot:boje', buoyParts);
  return buoys.map(([bx, by], i) => ({
    id: `tretboot:boje:${i}`,
    key: 'tretboot:boje',
    x: bx,
    y: by,
    z: WATER_TOP - BUOY_DRAFT + (still ? 0 : 0.02 * Math.sin(at.now / 1100 + i * 1.7)),
    dir: 's',
    parts,
    foot: 0,
  }));
}
