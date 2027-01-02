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
// - Das Andenken (#255 X7d; Entscheidung vom 24.12.2026: „je Geheimort genau ein kleines bleibendes Zeichen in der Welt,
//   aber kein neues Tier“; Hub-Seite: „Ist das Herz wach, liegt draußen ein Ring aus leuchtenden Fäden im Moos um den Fuß
//   des Weltenpilzes. Er glimmt jede Nacht. Kein Gold.“): Ist die Geschichte drinnen erzählt (`keepsakes`), liegt im
//   Moos rund um den Fuß des Weltenpilzes ein Ring aus feinen Fäden, tags blass lila, am Abend und in der Nacht
//   leuchtend (`ringBodies`); schlafend wie wach, für immer, nur Bild. Nur mit dem Schalter (`hutklappeOn`).
// Wo sie liegt, sagt die Tür, die die Welt gemeldet hat (`World.insides`, ohne Schalter `World.doors`; `hutklappeOf`),
// nicht ein zweites Rechnen. Stumm: Den Ton der wachen Tür spielt der Kern als Antwort, wenn Jonas hineingeht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Lichternetz: Tür und Zone 1 (#255 X7b)“ und „Lichternetz: Zone 4
// und die Geschichte (#255 X7d)“)

import { around, placeTor, torKeep, torLage, torShown, type TorLage } from '../../mitwachsen-inside-tor';
import { hutCells } from './mitwachsen-hutrutsche';
import { weltenpilzOf } from './mitwachsen-weltenpilz';
import type { Point } from '../../../../data/games/mitwachsen';
import type { Fine, Part } from '../../../../lib/games/front';
import { BACK } from '../../mitwachsen-inside-turn';
import { doorOf } from '../../mitwachsen-inside-tuer';
import { wachBodies, type WachLage } from '../../mitwachsen-inside-tuer-look';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { joinBodies } from '../../mitwachsen-body-join';
import { keepsakes } from '../../mitwachsen-stage-door';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { hutklappeOn, hutklappeWach, type Hutklappe } from './mitwachsen-lichternetz-tuer';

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
 * Das große Pilztor (#355, Vater 31.12.2026: „Lichternetz und Riff: von Anfang an groß“, so groß wie die Pyramide): Rechts
 * und links der Hutklappe wachsen zwei Riesenpilze (`pilze`: Seite, Höhe des Huts, wie weit er quer reicht), ihre Stiele
 * stehen auf der Klappe und neigen sich nach außen, ihre Hüte in warmem Braun mit hellen Tupfen (wie die Klappe) laden zur
 * Seite aus, nicht nach hinten: So bleibt der Weltenpilz dahinter frei, sein lila Hut und der Anfang der Hutrutsche
 * (#355 Review; `pilztorOf` sperrt beide samt Rand). Zwischen den Stielen spannt sich über Kopfhöhe das Lichternetz aus
 * Fäden, unter den Hüten die Lamellen, von ihrem Rand hängen Lichtfäden. Schlafend ist alles matt, wach leuchtet es lila
 * (kein Gold). Unten steht es nur auf den Feldern der Klappe (`placeTor`). Im Rahmen der Tür (vorn zum Hauptweg)
 */
export const PILZTOR = {
  stiel: { innen: 0.45, dick: 0.5 },
  tief: 2.2,
  pilze: [
    { side: -1, z: 6.4, innen: 0.8, aussen: 4.7 },
    { side: 1, z: 7.2, innen: 0.8, aussen: 4.9 },
  ],
  hut: [
    [1.5, 0, 0],
    [1.1, 0.6, 0.35],
    [0.8, 1.3, 0.7],
  ] as const,
  netz: { z0: 3.0, z1: 6.2 },
} as const;

/** Farben des Pilztors: Stiele hell, Lamellen; Hut, Tupfen und Fäden wie die Klappe */
export const PILZTOR_COLORS = { stem: '#e6dac4', stemTop: '#f2e8d6', gill: ['#8a78a8', '#c89cf0'] } as const;
const TOR_PLAIN: Fine = { noShadow: true };
const TOR_GLOW: Fine = { halo: true, noShadow: true };

/** Das Pilztor im Rahmen der Tür (f nach vorn zum Hauptweg, r rechts vom Blick des Tors, z über dem Boden) */
export function pilztorParts(wach: boolean): Part[] {
  const i = wach ? 1 : 0;
  const { stiel, tief, pilze, hut, netz } = PILZTOR;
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
  const f0 = 0.45 - tief; // Hinterkante der Hüte
  for (const m of pilze) {
    const { side } = m;
    // der Stiel auf der Klappe, nach oben in drei Stücken nach außen geneigt
    const r0 = side < 0 ? -stiel.innen - stiel.dick : stiel.innen;
    const steps = [0, 2.6, 4.9, m.z] as const;
    for (let k = 0; k < 3; k++) {
      const lean = side * 0.35 * k;
      out.push(p(-0.55, r0 + lean, steps[k]!, 0.5, stiel.dick, steps[k + 1]! - steps[k]!, T.stem, T.stemTop));
    }
    // der Hut in drei Lagen, nach oben schmaler, quer von innen nach außen
    const [a, b] = side < 0 ? [-m.aussen, -m.innen] : [m.innen, m.aussen];
    let z = m.z;
    for (const [h, inset, back] of hut) {
      out.push(p(f0 + back, a + inset, z, tief - 2 * back, b - a - 2 * inset, h, C.cap, C.capTop));
      z += h;
    }
    // Lamellen unter dem Hut, zwei helle Tupfen obenauf, ein Lichtfaden an jedem Ende
    out.push(p(f0 + 0.1, a + 0.15, m.z - 0.14, tief - 0.2, b - a - 0.3, 0.14, T.gill[i], T.gill[i], lit));
    out.push(p(f0 + 0.6, a + 0.9, m.z + 0.9, 0.45, 0.45, 0.06, C.dot, C.dot));
    out.push(p(f0 + 1.0, b - 1.4, m.z + 1.6, 0.4, 0.4, 0.06, C.dot, C.dot));
    out.push(p(0.38, (a + b) / 2 - 0.3, m.z + 0.3, 0.06, 0.6, 0.35, C.dot, C.dot));
    for (const rr of [a + 0.3, b - 0.5]) out.push(p(0.2, rr, m.z - 2.6, 0.08, 0.08, 2.6, thread, thread, lit));
  }
  // das Netz zwischen den Stielen über Kopfhöhe: zwei Fäden quer, zwei längs
  for (const zz of [netz.z0, netz.z1])
    out.push(p(-0.35, -stiel.innen, zz, 0.05, 2 * stiel.innen, 0.05, thread, thread, lit));
  for (const r of [-0.2, 0.2])
    out.push(p(-0.35, r - 0.025, netz.z0, 0.05, 0.05, netz.z1 - netz.z0, thread, thread, lit));
  return out;
}

/**
 * Das Pilztor unten auf den Platz zugeschnitten (#355): unten steht es nur auf den Feldern der Klappe, nie auf dem
 * Hauptweg, unter dem Hut des Weltenpilzes oder auf einem Tierplatz (`torFree`)
 */
export function pilztorOf(world: World, k: Hutklappe, l: TorLage, wach: boolean): Part[] {
  // der Weltenpilz ist das Wahrzeichen der Welt, die Hutrutsche beginnt auf seinem Hut: beide bleiben in jeder Höhe frei
  // (#355 Review), samt einem Feld Rand
  const own = around([...(weltenpilzOf(world)?.cells ?? []), ...hutCells(world)]);
  return placeTor(world, 'pilze', l, k.gate, pilztorParts(wach), (c) => !c.deco, own);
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

/**
 * Farben des Andenkens: tags ein blasses Rosa-Lila (hell auf dem lila Moos und doch anders als die weißen Kanten des
 * Wegs), nachts leuchtend lila wie das Netz (kein Gold)
 */
export const RING_COLORS = { day: '#e4b4ec', dayTop: '#f0ccf4', night: '#e08cff', nightTop: '#f4c8ff' } as const;
/**
 * Ein Faden des Rings: so breit und hoch, so weit vom Fuß des Weltenpilzes (in sein Nachbarfeld hinein), nachts ein
 * Knoten so groß. Breit und hoch genug, dass er über der Schulter in 3D als Ring zu lesen ist (im Bild geprüft, Review
 * #255 X7d: mit 0,14 × 0,05 sah er tags aus wie die Kanten des Wegs)
 */
export const RING_FORM = { w: 0.22, h: 0.1, in: 0.2, bead: 0.3 } as const;

/** Wie weit die Rampe des Weltenpilzes höchstens über den Rand seines Huts hinaus reicht (Felder) */
const FUSS = 4;
const N4: readonly Point[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * Die Felder des Rings: das Moos rund um den Fuß des Weltenpilzes. Der Fuß ist der Hut und die Rampe aus Erdpfad um ihn
 * (von den Feldern des Huts aus über alles, was kein Moos ist, höchstens `FUSS` Felder weit); der Ring liegt auf den
 * Moosfeldern gleich daneben, mit je einem Faden an jeder Seite zum Fuß. Nicht auf Klappe und davor, nicht unter Pilzen
 * oder Steinen. Gleich neben dem Hut läge er unter der Rampe und wäre in keinem Bild zu sehen (#255 X7d, im Bild geprüft)
 */
const RINGE = new WeakMap<World, { at: Point; sides: Point[] }[]>();
const id = ([x, y]: readonly [number, number]) => `${x},${y}`;

/** Der Fuß des Weltenpilzes: die Felder seines Huts und der Rampe um ihn (alles, was kein Moos ist, bis `FUSS` weit) */
function fussOf(world: World): Set<string> {
  const hut = weltenpilzOf(world)?.cells ?? [];
  const xs = hut.map(([x]) => x);
  const ys = hut.map(([, y]) => y);
  const [x0, x1, y0, y1] = [
    Math.min(...xs) - FUSS,
    Math.max(...xs) + FUSS,
    Math.min(...ys) - FUSS,
    Math.max(...ys) + FUSS,
  ];
  const fuss = new Set(hut.map(id));
  const todo: Point[] = hut.map(([x, y]) => [x, y]);
  for (let p = todo.pop(); p; p = todo.pop())
    for (const [dx, dy] of N4) {
      const q: Point = [p[0] + dx, p[1] + dy];
      if (fuss.has(id(q)) || q[0] < x0 || q[0] > x1 || q[1] < y0 || q[1] > y1) continue;
      const c = world.cell(...q);
      if (c.solid || c.ground === 'moss' || world.realm(...q) !== 'pilze') continue;
      fuss.add(id(q));
      todo.push(q);
    }
  return fuss;
}

export function ringCells(world: World): { at: Point; sides: Point[] }[] {
  const memo = RINGE.get(world);
  if (memo) return memo;
  const fuss = fussOf(world);
  // die Klappe sucht der Ring selbst: Ein Zwischenspeicher je Welt darf nicht davon abhängen, wer zuerst fragt
  const k = hutklappeOf(world);
  const skip = new Set([...(k?.gate ?? []), ...(k?.porch ?? [])].map(id));
  const moos = (at: Point) => {
    const c = world.cell(...at);
    return !c.solid && c.ground === 'moss' && !c.deco && world.realm(...at) === 'pilze';
  };
  const seen = new Set<string>([...fuss, ...skip]);
  const out: { at: Point; sides: Point[] }[] = [];
  for (const f of fuss) {
    const [fx, fy] = f.split(',').map(Number) as [number, number];
    for (const [dx, dy] of N4) {
      const at: Point = [fx + dx, fy + dy];
      if (seen.has(id(at))) continue;
      seen.add(id(at));
      // die Seiten dieses Felds, an denen der Fuß liegt
      if (moos(at)) out.push({ at, sides: N4.filter(([sx, sy]) => fuss.has(id([at[0] + sx, at[1] + sy]))) });
    }
  }
  out.sort((a, b) => a.at[1] - b.at[1] || a.at[0] - b.at[0]); // Reihe für Reihe (von oben in 2D zählt die Reihe)
  RINGE.set(world, out);
  return out;
}

/**
 * Die Fäden des Rings auf einem Feld (Blick nach Norden, die Mitte des Felds ist die Mitte): an jeder Seite zum
 * Weltenpilz ein Faden entlang der Seite, ein wenig ins Feld hinein. Nachts leuchtend, mit `bead` dazu ein kleiner
 * Knoten in der Mitte des ersten Fadens: Nur so kleine Stücke bekommen in 3D einen Schein (`haloCompact`), der lange
 * Faden allein bliebe nachts matt (im Bild geprüft, #255 X7d)
 */
export function ringParts(sides: readonly Point[], night: boolean, bead = false): Part[] {
  const { w, h, in: inset, bead: b } = RING_FORM;
  const [c, t] = night ? [RING_COLORS.night, RING_COLORS.nightTop] : [RING_COLORS.day, RING_COLORS.dayTop];
  const fine = night ? GLOW : undefined;
  // vorn ist −y, rechts +x; die Seite liegt bei 0,5 − `inset` vom Rand
  const off = 0.5 - inset;
  const out = sides.map(([sx, sy]): Part =>
    sx
      ? [-0.5, sx * off - w / 2, 0, 1, w, h, c, t, undefined, fine]
      : [-sy * off - w / 2, -0.5, 0, w, 1, h, c, t, undefined, fine],
  );
  const [sx, sy] = sides[0] ?? [0, 0];
  if (night && bead && sides.length)
    out.push(
      sx
        ? [-b / 2, sx * off - b / 2, 0, b, b, h * 2, RING_COLORS.nightTop, RING_COLORS.nightTop, undefined, GLOW]
        : [-sy * off - b / 2, -b / 2, 0, b, b, h * 2, RING_COLORS.nightTop, RING_COLORS.nightTop, undefined, GLOW],
    );
  return out;
}

/**
 * Das Andenken im Bild (nur mit `LICHTERNETZ_LIVE` und erzählter Geschichte): von oben in 2D je Feld ein flacher Körper
 * (dort zählt die Reihe), in 3D einer für den ganzen Ring. Nachts (und im Schlaf) leuchtet er
 */
export function ringBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!hutklappeOn() || !keepsakes(state.packs).includes('lichternetz')) return [];
  const cells = ringCells(world);
  if (!cells.length) return [];
  const night = state.sleeping || (at.night ?? 0) > 0.3 || (at.evening ?? 0) > 0.6;
  const each = cells.map(({ at: p, sides }, i): RideBody => ({
    id: `pilze:faden-ring:${i}`,
    key: `pilze:faden-ring:${sides.map(([x, y]) => `${x}${y}`).join('')}:${night}`,
    x: p[0],
    y: p[1],
    z: world.cell(...p).h,
    dir: 'n',
    parts: ringParts(sides, night, true), // ein Knoten auf jedem Feld
    flat: true,
    fixed: true,
    shadowless: true,
    foot: 0,
    ...(night && { shine: true as const }),
  }));
  if (at.plan) return each;
  // in 3D: ein Körper für den ganzen Ring (ein Zeichenaufruf, neutral `joinBodies`). Er hängt am ersten Feld des Rings;
  // damit er nicht mit diesem Feld im Nebel bleibt, gilt er als Wahrzeichen wie die Klappe (`landmark`)
  const one = joinBodies(each, 'pilze:faden-ring', `pilze:faden-ring:${night}`);
  return one ? [{ ...one, landmark: true }] : [];
}

/** Die Hutklappe je Bild: schlafend oder wach, wach dazu Trittstein und Wach-Stern; nach der Geschichte das Andenken */
export function hutklappeBodies(state: State, world: World, at: RideAt): RideBody[] {
  const k = hutklappeOf(world);
  if (!k) return [];
  const ring = ringBodies(state, world, at);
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
    () => torKeep(world, l),
  );
  if (!wach) return [klappe, ...tor, ...ring];
  const [p0] = k.porch as [Point];
  const mid: [number, number] = [klappe.x, klappe.y];
  return [
    klappe,
    ...wachBodies('pilze:hutklappe', mid, klappe.dir, klappe.z, world.cell(...p0).h, HUTKLAPPE_WACH, at),
    ...tor,
    ...ring,
  ];
}
