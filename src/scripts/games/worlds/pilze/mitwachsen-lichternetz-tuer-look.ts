// Die Tür zum Lichternetz im Bild (#255 X7b), gleich für 2D und 3D – rein, ohne DOM und Three.js: die Hutklappe am Fuß
// des Weltenpilzes, als Körper (`View2D.bodies`, wie der runde Eingang des Biberbaus). Eigene Form: eine runde Klappe im
// Boden wie ein alter, flacher Pilzhut (warmes Braun mit hellen Tupfen, hebt sich vom lila Moos ab), in einem Kranz aus
// dunklerem Moos und einem Rand aus Erde; unter ihrem Rand schauen feine Fäden des Netzes hervor.
// - Schlafend (auch verschlossen ohne den Schalter `LICHTERNETZ_LIVE`, Regel des Vaters, #327): Die Klappe liegt flach
//   und zu, die Fäden sind matt, kein Licht, kein Gold, kein Ton.
// - Wach (über Schlaf, Tür-Kette #255 K2; Hub-Seite: „Die Klappe hebt sich ein Stück, davor ein goldener Trittstein,
//   darüber der weiße Stern wie bei allen Orten“): Die Klappe hebt sich vorn ein Stück, darunter leuchtet das Netz lila,
//   die Fäden glimmen; davor auf den zwei Feldern des Hauptwegs der goldene Trittstein (Gold ist Aktion: hier hinein),
//   darüber der weiße Wach-Stern (beide neutral, mitwachsen-inside-tuer-look.ts).
// Wo sie liegt, sagt die Tür, die die Welt gemeldet hat (`World.insides`, ohne Schalter `World.doors`; `hutklappeOf`),
// nicht ein zweites Rechnen. Stumm: Den Ton der wachen Tür spielt der Kern als Antwort, wenn Jonas hineingeht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Tür und Zone 1 (#255 X7b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Fine, Part } from '../../../../lib/games/front';
import { BACK } from '../../mitwachsen-inside-turn';
import { doorOf } from '../../mitwachsen-inside-tuer';
import { wachBodies, type WachLage } from '../../mitwachsen-inside-tuer-look';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { hutklappeWach, type Hutklappe } from './mitwachsen-lichternetz-tuer';

/**
 * Farben der Hutklappe: ein Kranz aus dunklerem Moos, der Rand aus Erde, der Hut der Klappe in warmem Braun mit hellen
 * Tupfen (wie die Erde des Netzes darunter; auf dem lila Moos gut zu sehen), die Fäden matt (schlafend) oder leuchtend
 * lila (wach), darunter das Licht des Netzes; kein Gold
 */
export const HUTKLAPPE_COLORS = {
  moss: '#5c4c9c',
  mossTop: '#6a58ae',
  rim: '#4a3428',
  rimTop: '#5e4434',
  cap: '#8e5e40',
  capTop: '#ad7a52',
  dot: '#f3efe6',
  thread: '#9c8cb8',
  threadLit: '#e08cff',
  glow: '#e08cff',
  glowCore: '#f4c8ff',
  hole: '#2a2038',
} as const;
const C = HUTKLAPPE_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };

/**
 * Maße der Klappe (Felder): der Kranz aus Moos so breit quer und so tief (Halbachsen), die Klappe darin, ihre Höhe als
 * flacher Hut, und wie weit sie sich wach vorn hebt
 */
export const KLAPPE = { ringR: 1.05, ringD: 0.76, r: 0.82, d: 0.58, high: 0.3, lift: 0.34 } as const;
/** Lage von Trittstein und Wach-Stern vor der wachen Klappe (neutral `wachBodies`) */
export const HUTKLAPPE_WACH: WachLage = {
  tritt: { out: 1.0, wide: 1.3, deep: 0.7, high: 0.07 },
  stern: { out: 0.2, z: 2.2 },
};

/** Ein Quader um die Mitte (vorn `f`, rechts `r`), unten `z`, Länge `lf` (vorn–hinten), Breite `wr`, Höhe `h` */
const bx = (
  f: number,
  r: number,
  z: number,
  lf: number,
  wr: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
): Part => [f - lf / 2, r - wr / 2, z, lf, wr, h, color, top ?? color, undefined, fine];

/** Eine runde Scheibe aus `rows` Reihen (vorn–hinten): Halbachsen quer `r`, tief `d`; je Reihe ihre Höhe `z(f)` */
function disc(
  r: number,
  d: number,
  rows: number,
  h: number,
  z: (f: number) => number,
  color: string,
  top: string,
  fine?: Fine,
): Part[] {
  const out: Part[] = [];
  const lf = (2 * d) / rows;
  for (let i = 0; i < rows; i++) {
    const f = -d + lf * (i + 0.5);
    const half = r * Math.sqrt(Math.max(0, 1 - (f / d) ** 2));
    out.push(bx(f, 0, z(f), lf, 2 * half, h, color, top, fine));
  }
  return out;
}

/**
 * Die Hutklappe (vorn heißt hinaus zum Hauptweg): der Kranz aus Moos, der Rand der Klappe, der flache Hut in zwei Lagen
 * mit fünf hellen Tupfen; wach hebt sich der Hut vorn um `KLAPPE.lift` (hinten bleibt er auf dem Rand, wie aufgeklappt),
 * darunter leuchtet das Netz. Unter dem Rand schauen vier Fäden hervor, matt oder leuchtend.
 * Von oben in 2D (`plan`, Durchsicht X7b): Die Höhe der gehobenen Reihen stünde dort senkrecht im Bild (ein hoher
 * brauner Zapfen statt eines flachen Huts). Dort bleibt der Hut darum flach liegen, und wach zeigt ihn das Licht: ein
 * lila Ring rund um den Hut, die leuchtenden Fäden, Trittstein und Stern – derselbe flache Hut wie in 3D
 */
export function klappeParts(wach: boolean, plan = false): Part[] {
  const { ringR, ringD, r, d, high, lift } = KLAPPE;
  const out: Part[] = [];
  // der Kranz aus lila Moos, flach auf dem Boden
  out.push(...disc(ringR, ringD, 7, 0.08, () => 0, C.moss, C.mossTop));
  // der Rand der Klappe, ein wenig höher
  out.push(...disc(r + 0.06, d + 0.05, 7, 0.06, () => 0.06, C.rim, C.rimTop));
  // wach: das Licht darunter (von oben als Ring rund um den Hut), dann hebt sich der Hut vorn (nur in 3D)
  if (wach && plan) out.push(...disc(r + 0.16, d + 0.13, 7, 0.02, () => 0.1, C.glow, C.glowCore, GLOW));
  else if (wach) out.push(...disc(r * 0.8, d * 0.8, 5, 0.05, () => 0.1, C.glow, C.glowCore, GLOW));
  const up = (f: number) => (wach && !plan ? lift * Math.max(0, (f + d) / (2 * d)) : 0); // vorn am höchsten
  const base = 0.12;
  out.push(...disc(r, d, 7, high * 0.55, (f) => base + up(f), C.cap, C.capTop));
  out.push(...disc(r * 0.66, d * 0.66, 5, high * 0.45, (f) => base + high * 0.55 + up(f), C.cap, C.capTop));
  // fünf helle Tupfen obenauf
  for (const [f, q] of [
    [0, 0],
    [0.24, 0.36],
    [-0.22, -0.32],
    [0.2, -0.4],
    [-0.2, 0.42],
  ] as const) {
    const top = Math.hypot(f / d, q / r) < 0.5 ? base + high : base + high * 0.55;
    out.push(bx(f, q, top + up(f) - 0.005, 0.12, 0.14, 0.02, C.dot, C.dot));
  }
  // die Fäden unter dem Rand hervor, vorn und an den Seiten (quer und längs, wie Wurzeln)
  const thread = wach ? C.threadLit : C.thread;
  const fine = wach ? GLOW : undefined;
  out.push(bx(d + 0.18, -0.35, 0.01, 0.34, 0.04, 0.02, thread, thread, fine));
  out.push(bx(d + 0.12, 0.42, 0.01, 0.24, 0.04, 0.02, thread, thread, fine));
  out.push(bx(0.1, -(r + 0.22), 0.01, 0.04, 0.36, 0.02, thread, thread, fine));
  out.push(bx(-0.18, r + 0.2, 0.01, 0.04, 0.32, 0.02, thread, thread, fine));
  return out;
}

/**
 * Die Hutklappe einer Welt, wie sie sie gemeldet hat: die Tür des Lichternetzes (`World.insides`, ohne Schalter
 * `World.doors`), Blick hinein gegen `outward`; ohne Tür undefined. Eine Quelle für Bau, Regeln und Bild
 */
export const hutklappeOf = (world: Pick<World, 'insides' | 'doors'>): Hutklappe | undefined =>
  doorOf(world, 'lichternetz');

/** Die Teile der Klappe, einmal gebaut: schlafend (in 2D und 3D gleich), wach in 3D, wach von oben in 2D */
const PARTS = {
  zu: klappeParts(false),
  wach: klappeParts(true),
  wachOben: klappeParts(true, true),
} as const;

/**
 * Der Körper der Klappe je Welt und Bild-Art, gemerkt (Durchsicht X7b, wie `memo` in mitwachsen-vorfeld.ts): Der
 * Pilzwald fragt ihn in jedem Bild ab, er ändert sich aber nur mit der Welt, wach oder schlafend und 2D oder 3D; so
 * entsteht je Bild nichts Neues, neu gebaut werden nur Trittstein und der bewegte Wach-Stern
 */
const KLAPPEN = new WeakMap<World, Map<string, RideBody>>();

function klappeBody(world: World, k: Hutklappe, wach: boolean, plan: boolean): RideBody {
  const art = wach ? (plan ? 'wachOben' : 'wach') : 'zu';
  let byArt = KLAPPEN.get(world);
  if (!byArt) KLAPPEN.set(world, (byArt = new Map<string, RideBody>()));
  const hit = byArt.get(art);
  if (hit) return hit;
  const [g0, g1] = k.gate as [Point, Point];
  const body: RideBody = {
    id: 'pilze:hutklappe',
    key: `pilze:hutklappe:${art}`,
    x: (g0[0] + g1[0]) / 2,
    y: (g0[1] + g1[1]) / 2,
    z: world.cell(...g0).h,
    dir: BACK[k.inward], // die Klappe schaut hinaus zum Hauptweg
    parts: PARTS[art],
    foot: 0,
    fixed: true,
    landmark: true,
  };
  byArt.set(art, body);
  return body;
}

/** Die Hutklappe je Bild: schlafend oder wach, wach dazu Trittstein und Wach-Stern */
export function hutklappeBodies(state: State, world: World, at: RideAt): RideBody[] {
  const k = hutklappeOf(world);
  if (!k) return [];
  const wach = hutklappeWach(state.packs, state.age);
  const klappe = klappeBody(world, k, wach, at.plan === true);
  if (!wach) return [klappe];
  const [p0] = k.porch as [Point];
  const mid: [number, number] = [klappe.x, klappe.y];
  return [klappe, ...wachBodies('pilze:hutklappe', mid, klappe.dir, klappe.z, world.cell(...p0).h, HUTKLAPPE_WACH, at)];
}
