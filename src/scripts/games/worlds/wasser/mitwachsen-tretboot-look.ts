// Das Tretboot „Plitsch“ im Bild (#336 R3a, Aussehen seit R3b; Regeln in mitwachsen-tretboot.ts), gleich für 2D und 3D
// (Haken `View2D.bodies`) – rein, ohne DOM und Three.js. Körper: das Boot mit Pelikankopf (Modell in
// src/data/games/worlds/wasser/mitwachsen-tretboot-model.ts), solange die Figur in der Wasserwelt ist, die Bojen und
// (R3b) die Seerosen und was an der Klippe geschieht (mitwachsen-tretboot-see-look.ts).
// - Unter dem Bogen der Brücke duckt sich der Pelikan (`poseAt`: zum Bogen hin Stufe um Stufe, darunter ganz, je Bild
//   höchstens eine Stufe), so streift sein Kopf samt Glitzi nie die Stufen an den Enden des Bogens. Das Schaufelrad hinten dreht sich, solange das Boot fährt (acht
//   Stellungen der Reihe nach, je `WHEEL_MS`, wie beim Vorwärtspaddeln: oben nach vorn, unten nach hinten, #353), still
//   bei reduzierter Bewegung.
// - Glitzi sitzt hinten auf dem Kopf des Pelikans (`spare`, `tretSpare` je Stufe), wenn er mitfährt (`aboard`).
// - Ton (R3b): nur ein weiches „Plitsch“ beim Einsteigen und Aussteigen (`tretScore`), sonst still.
// - Geschmeidig: Zwischen den Takten liegt das Boot nach der glatten Uhr auf dem quadratischen B-Spline durch die
//   letzten drei Stände der Regeln (`was`, `before`, jetzt), Lage und Kurs, mit derselben Formel `spline` wie
//   `shownPos` der Fahrzeuge (src/lib/games/glide-clock.ts). So ändert sich das Tempo im Bild gleichmäßig, der Bug
//   dreht stufenlos (3D `yaw`, 2D die Richtung).
// - Sitzt das Kind darin, trägt der Körper die Figur (`seat`, `carry`, `sits`: das Modell zeigt sie sitzend und mit dem
//   Bug gedreht; die Kamera folgt).
// - Anstoßen: sacht schaukeln (`ROCK_TICKS` Takte, quer geneigt und ein wenig auf und ab), sonst ruhiges Auf und Ab
//   nach der Zeit; still bei reduzierter Bewegung und „Kamera bewegen: aus“. Kein Ton.
// - Goldene Leiste bis zur ersten Fahrt (wie die anderen Fahrzeuge), danach nicht mehr.
// - Bojen: helle Bojen mit Band, sacht auf und ab, je eine etwas anders (nach ihrer Lage), sonst still.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt (#336 R3a: Tretboot)“)

import { dirTo } from '../../mitwachsen-free';
import { spline } from '../../../../lib/games/glide-clock';
import type { Part } from '../../../../lib/games/front';
import {
  BUOY_DRAFT,
  TRET_DRAFT,
  TRET_DUCK_STEPS,
  TRET_R,
  TRET_WHEEL_STEPS,
  buoyParts,
  tretParts,
  tretSpare,
  type TretPose,
} from '../../../../data/games/worlds/wasser/mitwachsen-tretboot-model';
import type { PackEvent } from '../../mitwachsen-pack-types';
import { RAUSCHEN, type Scored } from '../../sfx';
import { key } from './mitwachsen-tretboot-gebiet';
import { cliffBodies, roseBodies } from './mitwachsen-tretboot-see-look';
import type { CoverBox, RideAt, RideBody } from '../../mitwachsen-ride-view';
import { ARCH } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { archCover } from './mitwachsen-wasser-look';
import type { State } from '../../mitwachsen-state';
import { WATER_TOP, type World } from '../../mitwachsen-world';
import {
  ROCK_TICKS,
  TRETBOOT,
  boatOf,
  cellAt,
  tretGebiet,
  tretRidden,
  wrap,
  type Gebiet,
  type Pose,
} from './mitwachsen-tretboot';

/** So weit um seine Mitte reicht das Boot samt Kind (Felder): darüber zeichnet 2D den Bogen noch einmal */
const COVER_R = TRET_R + 0.04;

/** Kennung des Körpers (`ride:` trifft das Antippen) */
export const TRET_ID = `ride:${TRETBOOT}`;
const memo = new Map<string, readonly Part[]>();
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/** Lage und Kurs des Boots im Bild (Kurs stetig: über ±π ohne Sprung) */
export function shownPose(before: Pose, was: Pose, now: Pose, at: Pick<RideAt, 'frac' | 'glide'>): Pose {
  const f = at.glide ?? at.frac;
  const smooth = at.glide !== undefined;
  const w = was[2];
  const b = w + wrap(before[2] - w);
  const n = w + wrap(now[2] - w);
  return [
    spline(before[0], was[0], now[0], f, smooth),
    spline(before[1], was[1], now[1], f, smooth),
    wrap(spline(b, w, n, f, smooth)),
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
  const pose = poseAt(world, g, x, y);
  const wheel = !still && p.v > 0.02 ? tretWheelAt(at.now) : 0;
  const k = `${TRET_ID}:${+rider}${+gold}${pose}${wheel}`;
  const pillion = rider && state.animals.some((a) => a.aboard); // Glitzi sitzt auf dem Kopf des Pelikans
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
    parts: model(k, () => tretParts({ rider, gold, pose, wheel })),
    foot: 0,
    ...(rider && { seat: true as const, carry: true as const, sits: true as const }),
    ...(pillion && { spare: tretSpare(pose) }),
    ...coverOf(world, x, y),
  };
  return [
    ...roseBodies(state, world, at),
    boat,
    ...buoyBodies(g.buoys, at, still),
    ...cliffBodies(p.klippe, state.tick, at, (wx, wy) => g.cells.has(key(cellAt(wx), cellAt(wy)))),
  ];
}

/** So lange (ms) steht das Schaufelrad in einer Stellung, solange das Boot fährt */
export const WHEEL_MS = 140;
/** Stellung des Schaufelrads zur Zeit `now` (ms), solange das Boot fährt: der Reihe nach vorwärts (#353) */
export const tretWheelAt = (now: number): number =>
  ((Math.floor(now / WHEEL_MS) % TRET_WHEEL_STEPS) + TRET_WHEEL_STEPS) % TRET_WHEEL_STEPS;
/**
 * Unter dem Bogen duckt sich der Pelikan: ganz, wenn die Mitte des Boots näher als `DUCK` an einem Feld des Bogens ist
 * (dort reichte sein aufrechter Kopf samt Schnabel an die Stufen an seinen Enden), weiter weg Stufe um Stufe weniger,
 * ab `UPRIGHT` aufrecht. Die Stufen liegen weiter auseinander, als das Boot in einem Bild fährt (`V_MAX / 6`): So rückt
 * der Kopf je Bild höchstens eine Stufe (Test), nie ein Sprung
 */
export const DUCK = 1;
export const UPRIGHT = 2.6;
const ARCHES = new WeakMap<World, readonly (readonly [number, number])[]>();
/** Die Felder unter dem Bogen der Brücke in diesem Gebiet (je Welt einmal) */
function archesOf(world: World, g: Gebiet): readonly (readonly [number, number])[] {
  const had = ARCHES.get(world);
  if (had) return had;
  const out = [...g.cells]
    .map((c) => c.split(',').map(Number) as [number, number])
    .filter(([cx, cy]) => ((world.cell(cx, cy).note ?? 0) & ARCH) !== 0 && world.cell(cx, cy).deco === 'planke');
  ARCHES.set(world, out);
  return out;
}
/**
 * Haltung des Pelikans bei der Mitte (x, y) des Boots: nach dem Abstand zum nächsten Feld unter dem Bogen (Quadrat des
 * Felds), aufgerundet zur nächsten Stufe (lieber etwas tiefer)
 */
export function poseAt(world: World, g: Gebiet, x: number, y: number): TretPose {
  let d = Infinity;
  for (const [cx, cy] of archesOf(world, g))
    d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - cx) - 0.5), Math.max(0, Math.abs(y - cy) - 0.5)));
  const k = Math.min(1, Math.max(0, (UPRIGHT - d) / (UPRIGHT - DUCK)));
  return Math.max(0, Math.ceil(k * TRET_DUCK_STEPS - 1e-9));
}

/** Das weiche „Plitsch“: ein kurzer Tropfen nach oben und ein Hauch Wasser, leise */
export const PLITSCH: readonly Scored[] = [
  [560, 0.12, 'sine', 0.035, 1.6, 0],
  [1100, 0.16, RAUSCHEN, 0.02, 1, 0.01],
];
/** Ton zu einem Ereignis des Tretboots: Einsteigen (`n` 0) und Aussteigen (1) „Plitsch“, sonst still; anderes: undefined */
export function tretScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'wasserort' || e.ort !== 'tretboot') return undefined;
  return e.n === 0 || e.n === 1 ? [...PLITSCH] : [];
}

/**
 * Liegt das Boot (Mitte x, y) ganz oder halb unter dem Bogen der Brücke: dessen Platte, Stufen und Bretter, damit 2D
 * sie über dem Boot noch einmal zeichnet (`RideBody.cover`, nördliche Reihe zuerst); sonst nichts
 */
function coverOf(world: World, x: number, y: number): { cover?: readonly CoverBox[] } {
  const out: CoverBox[] = [];
  for (let cy = cellAt(y - COVER_R); cy <= cellAt(y + COVER_R); cy++)
    for (let cx = cellAt(x - COVER_R); cx <= cellAt(x + COVER_R); cx++) {
      const c = world.cell(cx, cy);
      if (c.deco === 'planke' && ((c.note ?? 0) & ARCH) !== 0) out.push(...archCover(c, cx, cy));
    }
  return out.length ? { cover: out } : {};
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
