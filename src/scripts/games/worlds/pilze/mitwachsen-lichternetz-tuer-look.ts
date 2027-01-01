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

import { fitTor, torFree, torLage, torRoom, torShown, walkOf, type TorLage } from '../../mitwachsen-inside-tor';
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
 * Das große Pilztor (#355, Vater 31.12.2026: „Lichternetz und Riff: von Anfang an groß“, so groß wie die Pyramide):
 * Über der Hutklappe neigen sich zwei schlanke Stiele (`stiel`) zueinander und tragen einen gemeinsamen großen Hut
 * (`hut`: Lagen von unten, halbe Breite, Tiefe) in warmem Braun mit hellen Tupfen, wie die Klappe. Unter dem Hut die
 * Lamellen, vom Rand hängen Lichtfäden herab, und zwischen den Stielen spannt sich über Kopfhöhe ein Netz aus Fäden: das
 * Lichternetz. Schlafend sind Lamellen und Fäden matt, wach leuchten sie lila (kein Gold). Unten steht es nur auf den
 * Feldern der Klappe (`fitTor`), der Hut lädt über Kopfhöhe aus. Im Rahmen der Tür (vorn zum Hauptweg)
 */
export const PILZTOR = {
  stiel: { innen: 0.7, dick: 0.3, hoch: 6.3 },
  hut: {
    z: 6.2,
    lagen: [
      [1.0, 3.6, 4.2],
      [0.9, 3.0, 3.6],
      [0.7, 2.1, 2.7],
      [0.5, 1.1, 1.6],
    ] as const,
  },
  netz: { z0: 3.2, z1: 6.0 },
  spitze: 9.3,
} as const;

/** Farben des Pilztors: Stiele hell, Lamellen; Hut, Tupfen und Fäden wie die Klappe */
export const PILZTOR_COLORS = { stem: '#e6dac4', stemTop: '#f2e8d6', gill: ['#8a78a8', '#c89cf0'] } as const;
const TOR_PLAIN: Fine = { noShadow: true };
const TOR_GLOW: Fine = { halo: true, noShadow: true };

/** Das Pilztor im Rahmen der Tür (f nach vorn zum Hauptweg, r rechts vom Blick des Tors, z über dem Boden) */
export function pilztorParts(wach: boolean): Part[] {
  const i = wach ? 1 : 0;
  const { stiel, hut, netz } = PILZTOR;
  const T = PILZTOR_COLORS;
  const p = (
    f: number,
    r: number,
    z: number,
    d: number,
    w: number,
    h: number,
    c: string,
    t?: string,
    fine = TOR_PLAIN,
  ): Part => [f, r, z, d, w, h, c, t ?? c, undefined, fine];
  const thread = wach ? C.threadLit : C.thread;
  const lit = wach ? TOR_GLOW : TOR_PLAIN;
  const out: Part[] = [];
  // zwei Stiele hinter der Klappe, oben nach innen geneigt (in drei Stücken)
  for (const side of [-1, 1]) {
    const r0 = side < 0 ? -stiel.innen - stiel.dick : stiel.innen;
    const lean = -side * 0.18;
    out.push(p(-0.5, r0, 0, 0.36, stiel.dick, 2.4, T.stem, T.stemTop));
    out.push(p(-0.55, r0 + lean, 2.4, 0.38, stiel.dick, 2.2, T.stem, T.stemTop));
    out.push(p(-0.6, r0 + 2 * lean, 4.6, 0.4, stiel.dick + 0.05, stiel.hoch - 4.6, T.stem, T.stemTop));
  }
  // der Hut in Lagen, nach oben schmaler; vorn bündig mit der Reihe der Tür
  let z = hut.z;
  hut.lagen.forEach(([h, half, tief], k) => {
    out.push(p(0.45 - tief - k * 0.1, -half, z, tief, 2 * half, h, C.cap, C.capTop));
    z += h;
  });
  // helle Tupfen oben auf dem Hut und an seinem Rand
  for (const [f, r, zz] of [
    [-1.6, -2.4, hut.z + 1.0],
    [-2.4, 1.6, hut.z + 1.0],
    [-1.2, 0.6, hut.z + 1.9],
    [-2.0, -1.0, hut.z + 2.6],
    [-1.5, 0.2, hut.z + 3.1],
  ] as const)
    out.push(p(f, r, zz, 0.5, 0.5, 0.06, C.dot, C.dot));
  for (const r of [-2.8, -1.2, 0.5, 2.2]) out.push(p(0.44, r, hut.z + 0.3, 0.05, 0.45, 0.4, C.dot, C.dot));
  // die Lamellen unter dem Hut: feine Streifen quer
  for (let k = 0; k < 6; k++)
    out.push(p(0.3 - k * 0.65, -3.3, hut.z - 0.16, 0.14, 6.6, 0.16, T.gill[i], T.gill[i], lit));
  // Lichtfäden hängen vom Rand des Huts herab, verschieden lang (unten nie tiefer als Kopfhöhe)
  for (const [f, r, low] of [
    [0.3, -3.3, 4.4],
    [0.3, -2.3, 3.5],
    [0.3, 2.0, 3.8],
    [0.3, 3.2, 4.7],
    [-1.8, -3.5, 4.0],
    [-2.6, 3.5, 3.6],
  ] as const) {
    out.push(p(f, r, low, 0.06, 0.06, hut.z - low, thread, thread, lit));
    out.push(p(f - 0.06, r - 0.06, low - 0.12, 0.18, 0.18, 0.14, thread, thread, lit));
  }
  // das Netz zwischen den Stielen über Kopfhöhe: drei Fäden quer, drei längs
  for (const zz of [netz.z0, (netz.z0 + netz.z1) / 2, netz.z1 - 0.2])
    out.push(p(-0.42, -stiel.innen, zz, 0.05, 2 * stiel.innen, 0.05, thread, thread, lit));
  for (const r of [-0.35, 0, 0.35])
    out.push(p(-0.42, r - 0.025, netz.z0, 0.05, 0.05, netz.z1 - netz.z0, thread, thread, lit));
  return out;
}

/**
 * Das Pilztor unten auf den Platz zugeschnitten (#355): unten steht es nur auf den Feldern der Klappe, nie auf dem
 * Hauptweg, unter dem Hut des Weltenpilzes oder auf einem Tierplatz (`torFree`)
 */
export function pilztorOf(world: World, k: Hutklappe, l: TorLage, wach: boolean): Part[] {
  const free = torFree(
    (x, y) => world.cell(x, y),
    walkOf(world, 'pilze', l),
    (c) => !c.deco,
  );
  return fitTor(pilztorParts(wach), torRoom(l, free, k.gate));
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
  const l = torLage(k.gate, k.inward, klappe.z);
  const vorfeld = world.doors?.get('lichternetz')?.vorfeld ?? k.porch;
  const tor = torShown(
    world,
    'pilze:pilztor',
    wach ? 'wach' : 'zu',
    l,
    () => pilztorOf(world, k, l, wach),
    at,
    [state.player.x, state.player.y],
    wach ? [] : vorfeld,
  );
  if (!wach) return [klappe, ...tor];
  const [p0] = k.porch as [Point];
  const mid: [number, number] = [klappe.x, klappe.y];
  return [
    klappe,
    ...wachBodies('pilze:hutklappe', mid, klappe.dir, klappe.z, world.cell(...p0).h, HUTKLAPPE_WACH, at),
    ...tor,
  ];
}
