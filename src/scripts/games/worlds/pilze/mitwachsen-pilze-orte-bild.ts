// Bild und Ton der Orte des Pilzwalds, die antworten (#298 PZ7, Regeln in mitwachsen-pilze-orte.ts), gleich für 2D und
// 3D – rein, ohne DOM und Three.js. Fest im Gelände (Quader je Feld, `orteBoxes`): der Stiel jedes Hüpfhuts und der
// Krötenstein, grau in drei versetzten Lagen mit lila Moos obenauf (seit dem Review PZ14). Alles, was sich bewegt, ist ein Körper (`RideBody`), und zwar überall im
// Pilzwald, nicht nur nah an der Figur: Sonst stünden in der Ferne Stiele ohne Hut (es sind nur gut 30 Körper):
// - Hüpfhut: der flache rote Hut mit cremeweißen Tupfen auf seinem Stiel; antwortet er, federt er (drückt sich flach und
//   breit, schwingt zweimal nach).
// - Pustepilz: eine runde, cremeweiße Kugel mit zarten Warzen, so groß, wie sie nachgewachsen ist (`pusteSize`);
//   antwortet sie, steigt eine Sporenwolke langsam auf wie Seifenblasen (Creme und helles Lila), schwankt und vergeht.
// - Glockenpilz: schlanker Stiel, darüber eine orange Glocke mit heller Spitze; antwortet er, nickt die Glocke (neigt sich
//   ein wenig nach vorn und zurück).
// - Seerosen-Pilze auf dem Tauteich vor dem Krötenstein: ein grünes Blatt, darauf ein kleiner rosa Pilz, geschlossen
//   schmal und hoch; antwortet der Krötenstein, öffnen sie sich (der Hut wird breit und flach) und schließen sich langsam.
// - Tauteich: Schöpft das Kind, laufen zwei Ringe aus hellblauen Tropfen auf dem Wasser auseinander.
// - Schnirkels Glitzerspur: auf jedem ihrer Felder ein paar flache Glanzpunkte in Silber und Rosa; antwortet sie, steigen
//   dort Funken auf und vergehen (kein Gold).
// - Spur hinauf auf den Weltenpilz (#352 F3): kleine Glitzerpilze in Silber und Rosa auf dem Moos vom Ringweg bis an
//   die Rampe, auf der Rampe flache Glanzpunkte wie Schnirkels Glitzerspur bis zum Hut; still, nur Bild.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (Hüte federn nicht, keine Sporen, Funken und
// Ringe; die Seerosen-Pilze öffnen sich trotzdem, ohne Bewegung), der Ton bleibt.
// Ton (Konzept „Alle Töne der Pilzwelt“: „Wenige, sanfte Töne, nur als Antwort“): Hüpfhut ein weiches „boing“, je
// Hutgröße eine Tonhöhe; Pustepilz ein leises „pfff“ (Rauschen ohne Tonhöhe); Glockenpilz ein Ton je Pilz in C-Pentatonik;
// Tauteich ein leises „plitsch“; Krötenstein das „ung“ der Kröte; Glitzerspur still. Ruft Glitzi zu einem Ort (`n` −1),
// ist alles still. Teil des Welt-Pakets des Pilzwalds.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Orte)

import type { Point } from '../../../../data/games/mitwachsen';
import { PILZE_SPECIES } from '../../../../data/games/mitwachsen-pilze';
import { PILZE_COLORS as C } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import type { Part } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { cellsOf } from '../../mitwachsen-sight';
import type { State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { WATER_TOP, type World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { answering, orteOf, pusteSize, type Answer, type Orte } from './mitwachsen-pilze-orte';

type Tone = readonly [string, string];
/** Die Decos der Orte, die als Quader im Gelände stehen (Stiel des Hüpfhuts, Krötenstein; die anderen sind Körper) */
export const ORTE_DECOS = ['huepfhut', 'pustepilz', 'glockenpilz', 'kroetenstein'] as const;

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
/** Ein Bogen 0 → 1 → 0 */
const arc = (p: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, p)));
const part = (f: number, r: number, z: number, l: number, w: number, h: number, t: Tone): Part => [
  f,
  r,
  z,
  l,
  w,
  h,
  t[0],
  t[1],
];
/** Ein Quader um die Mitte (f, r) mit Breite `l` × `w` */
const mid = (f: number, r: number, z: number, l: number, w: number, h: number, t: Tone): Part =>
  part(f - l / 2, r - w / 2, z, l, w, h, t);

const memo = new Map<string, readonly Part[]>();
/** Teile je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

/* ---------- fest im Gelände ---------- */

/** Maße der Hüpfhüte je Größe: halbe Breite des Huts; der Hut liegt oben auf der Stufe (`PILZE.floor` + 1) */
export const HUT_HALF = [0.34, 0.4, 0.46] as const;
/** So dick ist ein Hüpfhut; so breit sein Stiel */
const HUT_DICK = 0.2;
const HUT_STIEL = 0.26;

/** Moosbart am Krötenstein: so weit ragt er vorn über die mittlere Lage hinaus, so tief hängt er (Review PZ14) */
const BART_VOR = 0.06;
const BART_H = 0.16;

/** Stiel eines Hüpfhuts und der Krötenstein als Quader (gleich in 2D und 3D); sonst nichts (die anderen sind Körper) */
export function orteBoxes(c: Cell, x: number, y: number): Box[] {
  const z0 = c.swell ?? c.h;
  if (c.deco === 'huepfhut') {
    const s = HUT_STIEL;
    return [[x + 0.5 - s / 2, y + 0.5 - s / 2, z0, s, s, c.h - z0 - HUT_DICK, ...C.stalk]];
  }
  if (c.deco === 'kroetenstein') {
    // drei Lagen, nach oben schmaler und gegeneinander versetzt, oben ein Moospolster, ein Moosbart hängt vorn (zur
    // Kamera, Süden) über die Kante der mittleren Lage (Review PZ14: als ein Quader las sich der Stein wie eine Kiste)
    const top = c.h - z0;
    const [lo, mi] = [0.42 * top, 0.72 * top];
    const moos = 0.08;
    return [
      [x + 0.06, y + 0.14, z0, 0.88, 0.76, lo, ...C.orte.stein],
      [x + 0.1, y + 0.08, z0 + lo, 0.8, 0.8, mi - lo, ...C.orte.stein],
      [x + 0.18, y + 0.16, z0 + mi, 0.64, 0.66, top - mi - moos, ...C.orte.stein],
      [x + 0.22, y + 0.2, z0 + top - moos, 0.56, 0.58, moos, C.orte.moos[0], C.orte.moos[1]],
      [x + 0.34, y + 0.82, z0 + mi - BART_H, 0.34, BART_VOR + 0.06, BART_H, C.orte.moos[0], C.orte.moos[1]],
    ];
  }
  return [];
}

/* ---------- Körper ---------- */

/** Hut eines Hüpfhuts der Größe `size`, um `squash` (0 … 1) flach gedrückt */
function hutParts(size: number, squash: number): Part[] {
  const half = HUT_HALF[size] ?? HUT_HALF[1];
  const w = 2 * half * (1 + 0.12 * squash);
  const h = HUT_DICK * (1 - 0.35 * squash);
  const rot = C.hut.rot.cap;
  const dots: Part[] = [
    [-0.18, -0.12],
    [0.14, 0.16],
    [0.06, -0.2],
  ].map(([f, r]) => mid(f! * half * 2, r! * half * 2, -0.002, 0.08, 0.08, 0.004, C.riese.tupfen));
  return [
    mid(0, 0, -h, w, w, h, rot),
    mid(0, 0, -h - 0.04, w * 0.8, w * 0.8, 0.04, C.riese.lamellen),
    ...dots.map((p): Part => [p[0], p[1], 0, p[3], p[4], 0.012, p[6], p[7]]),
  ];
}

/** Federn eines Hüpfhuts beim Betreten: drückt sich flach, schwingt zweimal nach (0 am Ende) */
const springOf = (p: number) => Math.max(0, Math.sin(p * Math.PI * 4) * (1 - p));

/** Pustepilz in der Größe `k` (Faktor) und seiner Grundgröße `size`: eine Kugel aus gestuften Lagen, oben zwei Warzen */
function pusteParts(size: number, k: number): Part[] {
  const d = (size ? 0.66 : 0.54) * k;
  const lagen = [
    [0.62, 0, 0.1],
    [0.88, 0.1, 0.14],
    [1, 0.24, 0.22],
    [0.88, 0.46, 0.14],
    [0.64, 0.6, 0.1],
    [0.34, 0.7, 0.06],
  ] as const;
  return [
    ...lagen.map(([w, z, h], i) => mid(0, 0, z * d, w * d, w * d, h * d, i ? C.orte.puste : C.orte.warze)),
    mid(0.12 * d, -0.14 * d, 0.7 * d, 0.06, 0.06, 0.03, C.orte.warze),
    mid(-0.16 * d, 0.1 * d, 0.6 * d, 0.06, 0.06, 0.03, C.orte.warze),
  ];
}

/** Glockenpilz: Stiel und Glocke, die Glocke um `nod` (0 … 1) nach vorn geneigt */
function glockeParts(nod: number): Part[] {
  const f = 0.1 * nod;
  const dz = -0.06 * nod;
  return [
    mid(0, 0, 0, 0.14, 0.14, 0.62, C.stalk),
    mid(f * 0.6, 0, 0.55 + dz, 0.5, 0.5, 0.18, C.orte.glocke),
    mid(f * 0.8, 0, 0.73 + dz, 0.4, 0.4, 0.18, C.orte.glocke),
    mid(f, 0, 0.91 + dz, 0.26, 0.26, 0.12, C.orte.spitze),
    mid(f, 0, 1.03 + dz, 0.1, 0.1, 0.06, C.orte.spitze),
  ];
}

/** Seerosen-Pilz: grünes Blatt, darauf der kleine Pilz, um `open` (0 … 1) geöffnet */
function roseParts(open: number): Part[] {
  const w = 0.12 + 0.22 * open;
  const h = 0.16 - 0.09 * open;
  return [
    mid(0, 0, 0, 0.6, 0.56, 0.03, C.orte.blatt),
    mid(0, 0, 0.03, 0.06, 0.06, 0.12, C.stalk),
    mid(0, 0, 0.15 - 0.03 * open, w, w, h, C.orte.rose),
  ];
}

/** Ring auf dem Wasser: acht Tropfen im Kreis mit Halbmesser `r` */
function ringParts(r: number): Part[] {
  return Array.from({ length: 8 }, (_, k) => {
    const a = (k / 8) * Math.PI * 2;
    return mid(Math.cos(a) * r, Math.sin(a) * r, 0, 0.07, 0.07, 0.02, C.orte.ring);
  });
}

/** Glanzpunkte von Schnirkels Glitzerspur auf einem Feld (Anordnung `v` 0 … 2) */
function spurParts(v: number): Part[] {
  const spots = [
    [-0.2, -0.1],
    [0.05, 0.15],
    [0.22, -0.18],
  ];
  return spots.map(([f, r], k) =>
    mid(f! + 0.05 * v, r! - 0.04 * v, 0, 0.13, 0.13, 0.012, k % 2 ? C.orte.rosa : C.orte.silber),
  );
}

const dot = (z: Tone, s: number): Part[] => [mid(0, 0, 0, s, s, s, z)];

/**
 * Ein Glitzerpilz der Spur hinauf auf den Weltenpilz (#352 F3), auf dem Moos neben dem Weg: schlanker heller Stiel, ein
 * runder Hut in Silber oder Rosa (`v` 0 oder 1, im Wechsel) in drei Stufen mit hellen Glanzpunkten obenauf, knapp eine
 * halbe Figur hoch, damit man ihn über das Moos hinweg sieht. Still, kein Gold
 */
export function glitzerParts(v: number): Part[] {
  const [hut, glanz] = v ? [C.orte.rosa, C.orte.silber] : [C.orte.silber, C.orte.rosa];
  return [
    mid(0, 0, 0, 0.12, 0.12, 0.5, C.stalk),
    mid(0, 0, 0.48, 0.48, 0.48, 0.08, hut),
    mid(0, 0, 0.56, 0.36, 0.36, 0.07, hut),
    mid(0, 0, 0.63, 0.2, 0.2, 0.05, hut),
    mid(0.1, -0.08, 0.63, 0.08, 0.08, 0.02, glanz),
    mid(-0.1, 0.07, 0.63, 0.07, 0.07, 0.02, glanz),
    mid(0, 0, 0.68, 0.06, 0.06, 0.02, glanz),
  ];
}

/** Ein Körper, fest an einem Feld (macht Laub nicht durchsichtig) */
const fixedBody = (id: string, k: string, x: number, y: number, z: number, parts: readonly Part[]): RideBody => ({
  id,
  key: k,
  x,
  y,
  z,
  dir: 'e',
  parts,
  foot: 0,
  fixed: true,
});

/** Felder eines Dings des Pilzwalds (je Welt einmal, vom Pilzbett aus gesucht) */
const things = (world: World, name: string, deco: Cell['deco']): readonly Point[] =>
  cellsOf(world, 'pilze', `pilze:${name}`, (c) => c.deco === deco);

/** Hüpfhüte, Pustepilze und Glockenpilze, mit ihrer Antwort */
function thingBodies(state: State, world: World, at: RideAt, answers: readonly Answer[]) {
  const out: RideBody[] = [];
  const of = (what: Answer['what'], x: number, y: number) =>
    answers.find((a) => a.what === what && a.x === x && a.y === y);
  for (const [x, y] of things(world, 'huete', 'huepfhut')) {
    const c = world.cell(x, y);
    const a = of('hut', x, y);
    const sq = a && !still(at) ? Math.round(springOf(a.p) * 4) / 4 : 0;
    out.push(
      fixedBody(
        `pilze:hut:${x},${y}`,
        `pilze:hut:${c.note}:${sq}`,
        x,
        y,
        c.h,
        model(`hut:${c.note}:${sq}`, () => hutParts(c.note ?? 1, sq)),
      ),
    );
  }
  for (const [x, y] of things(world, 'puste', 'pustepilz')) {
    const c = world.cell(x, y);
    const k = Math.round(pusteSize(x, y, state.tick) * 10) / 10;
    out.push(
      fixedBody(
        `pilze:puste:${x},${y}`,
        `pilze:puste:${c.note}:${k}`,
        x,
        y,
        c.h,
        model(`puste:${c.note}:${k}`, () => pusteParts(c.note ?? 0, k)),
      ),
    );
    const a = of('puste', x, y);
    if (a && !still(at)) out.push(...sporeBodies(x, y, c.h, a));
  }
  for (const [x, y] of things(world, 'glocken', 'glockenpilz')) {
    const a = of('glocke', x, y);
    const nod = a && !still(at) ? Math.round(arc(a.p * 2) * 4) / 4 : 0;
    out.push(
      fixedBody(
        `pilze:glocke:${x},${y}`,
        `pilze:glocke:${nod}`,
        x,
        y,
        world.cell(x, y).h,
        model(`glocke:${nod}`, () => glockeParts(nod)),
      ),
    );
  }
  return out;
}

/** Sporenwolke über einem Pustepilz: acht Sporen steigen langsam, schwanken und werden kleiner */
function sporeBodies(x: number, y: number, z: number, a: Answer): RideBody[] {
  return Array.from({ length: 8 }, (_, k) => {
    const q = Math.min(1, a.p * 1.3 - k * 0.04);
    const s = Math.max(0, Math.round((1 - q) * 4) / 4) * 0.1;
    const ang = k * 2.4;
    return {
      id: `pilze:spore:${x},${y}:${k}`,
      key: `pilze:spore:${k % 2}:${s}`,
      x: x + Math.cos(ang) * 0.25 * q + Math.sin(q * 6 + k) * 0.08,
      y: y + Math.sin(ang) * 0.25 * q,
      z: z + 0.5 + q * 1.6 + (k % 3) * 0.1,
      dir: 's' as const,
      parts: model(`spore:${k % 2}:${s}`, () =>
        s ? dot(k % 2 ? C.orte.sporen : [C.orte.sporen[1], C.orte.sporen[1]], s) : [],
      ),
      foot: 0,
    };
  }).filter((b) => b.parts.length);
}

/**
 * Die Spur hinauf auf den Weltenpilz (#352 F3): Glitzerpilze auf dem Moos, auf der Rampe flache Glanzpunkte wie
 * Schnirkels Glitzerspur (sie ist nur zwei Felder breit, man geht darüber hinweg)
 */
function aufstiegBodies(world: World, o: Pick<Orte, 'glitzer' | 'aufstieg'>): RideBody[] {
  return [
    ...o.glitzer.map(([x, y], i) =>
      fixedBody(
        `pilze:glitzer:${x},${y}`,
        `pilze:glitzer:${i % 2}`,
        x,
        y,
        world.cell(x, y).h,
        model(`glitzer:${i % 2}`, () => glitzerParts(i % 2)),
      ),
    ),
    ...o.aufstieg.map(([x, y], i) =>
      fixedBody(
        `pilze:aufstieg:${x},${y}`,
        `pilze:spur:${i % 3}`,
        x,
        y,
        world.cell(x, y).h + 0.01,
        model(`spur:${i % 3}`, () => spurParts(i % 3)),
      ),
    ),
  ];
}

/** Seerosen-Pilze, Ringe des Tauteichs, Spur hinauf auf den Weltenpilz (#352 F3), Glitzerspur und ihre Funken */
function shoreBodies(world: World, at: RideAt, answers: readonly Answer[]) {
  const o = orteOf(world);
  if (!o) return [];
  const out: RideBody[] = [];
  const stein = answers.find((a) => a.what === 'stein');
  // öffnen in den ersten 20 %, offen bleiben, in den letzten 30 % langsam schließen; still: einfach offen
  const open = !stein ? 0 : still(at) ? 1 : Math.min(1, stein.p / 0.2, (1 - stein.p) / 0.3);
  const o4 = Math.round(open * 4) / 4;
  for (const [x, y] of o.seerosen) {
    out.push(
      fixedBody(
        `pilze:seerose:${x},${y}`,
        `pilze:seerose:${o4}`,
        x,
        y,
        world.cell(x, y).h + WATER_TOP + 0.01,
        model(`seerose:${o4}`, () => roseParts(o4)),
      ),
    );
  }
  const teich = answers.find((a) => a.what === 'teich');
  if (teich && !still(at))
    for (let k = 0; k < 2; k++) {
      const q = teich.p * 1.4 - k * 0.35;
      if (q <= 0 || q >= 1) continue;
      const r = Math.round((0.2 + q * 0.9) * 10) / 10;
      out.push({
        id: `pilze:ring:${k}`,
        key: `pilze:ring:${r}`,
        x: teich.x,
        y: teich.y,
        z: world.cell(teich.x, teich.y).h + WATER_TOP + 0.01,
        dir: 's',
        parts: model(`ring:${r}`, () => ringParts(r)),
        foot: 0,
      });
    }
  out.push(...aufstiegBodies(world, o));
  o.spur.forEach(([x, y], i) => {
    out.push(
      fixedBody(
        `pilze:spur:${x},${y}`,
        `pilze:spur:${i % 3}`,
        x,
        y,
        world.cell(x, y).h + 0.01,
        model(`spur:${i % 3}`, () => spurParts(i % 3)),
      ),
    );
  });
  for (const a of answers)
    if (a.what === 'spur' && !still(at))
      for (let k = 0; k < 5; k++) {
        const q = Math.min(1, a.p * 1.2 - k * 0.05);
        const s = Math.max(0, Math.round((1 - q) * 3) / 3) * 0.08;
        if (!s) continue;
        out.push({
          id: `pilze:funke:${a.x},${a.y}:${k}`,
          key: `pilze:funke:${k % 2}:${s}`,
          x: a.x + [-0.25, 0.2, 0, -0.1, 0.25][k]!,
          y: a.y + [0.1, -0.2, 0.25, -0.15, 0.2][k]!,
          z: world.cell(a.x, a.y).h + 0.1 + q * 0.8,
          dir: 's',
          parts: model(`funke:${k % 2}:${s}`, () => dot(k % 2 ? C.orte.rosa : C.orte.silber, s)),
          foot: 0,
        });
      }
  return out;
}

/**
 * Körper der Orte je Bild (`View2D.bodies`): Hüpfhüte, Pustepilze, Glockenpilze, Seerosen-Pilze und Glitzerspur im
 * ganzen Pilzwald, und was gerade antwortet. Leer ohne Pilzwald
 */
export function orteBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (!orteOf(world)) return [];
  const answers = answering(state.tick, at.frac);
  return [...thingBodies(state, world, at, answers), ...shoreBodies(world, at, answers)];
}

/* ---------- Ton ---------- */

/** Weiches „boing“ eines Hüpfhuts je Größe (groß tiefer): G4, E4, C4, hinauf und wieder hinab, leise */
export const BOING_HZ = [392, 329.63, 261.63] as const;
/** Die Töne der Glockenpilze in C-Pentatonik (C4 D4 E4 G4 A4 C5 D5 E5), einer je Pilz */
export const GLOCKE_HZ = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25] as const;

/**
 * Töne der Orte (Konzept „Alle Töne der Pilzwelt“): Hüpfhut „boing“, Pustepilz „pfff“, Glockenpilz sein Ton, Tauteich
 * „plitsch“, Krötenstein das „ung“ der Kröte, Glitzerspur still; der stille Ruf Glitzis (`n` −1) ist still. Kein Ort:
 * undefined
 */
export function orteScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'pilzort') return undefined;
  const n = e.n ?? 0;
  if (n < 0) return [];
  switch (e.ort) {
    case 'hut': {
      const f = BOING_HZ[n] ?? BOING_HZ[1];
      return [
        [f, 0.11, 'sine', 0.05, 1.45, 0],
        [f * 1.5, 0.15, 'sine', 0.035, 0.8, 0.09],
      ];
    }
    case 'puste':
      return [
        [1800, 0.45, RAUSCHEN, 0.009, 1, 0],
        [900, 0.6, RAUSCHEN, 0.005, 1, 0.1],
      ];
    case 'glocke':
      return [[GLOCKE_HZ[n % GLOCKE_HZ.length]!, 0.45, 'triangle', 0.04, 1, 0]];
    case 'teich':
      return [
        [783.99, 0.07, 'sine', 0.03, 0.55, 0.25],
        [2400, 0.14, RAUSCHEN, 0.006, 1, 0.25],
      ];
    case 'stein': {
      const t = PILZE_SPECIES.kroete.tone;
      return [[t.notes[0]!, t.len, t.wave, t.gain ?? 0.1, 1, 0.2]];
    }
    default:
      return [];
  }
}
