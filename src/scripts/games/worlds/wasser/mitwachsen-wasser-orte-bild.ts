// Bild und Ton der Orte der Wasserwelt, die antworten (#235 W6, Regeln in mitwachsen-wasser-orte.ts), gleich für 2D und
// 3D – rein, ohne DOM und Three.js. Alles, was sich bewegt oder hoch über seine Felder ragt, ist ein Körper (`RideBody`):
// - Der Leuchtturm auf seinem Sockel (`landmark`: man sieht ihn von überall, auch über dem Nebel; durchscheinend, wenn
//   die Figur hinter ihm steht): weiß mit Bändern in Meertürkis, Umgang mit Geländer, Laterne, Schieferdach. Seine Lampe
//   leuchtet am Abend warmweiß (`RideAt.evening`, wie die Laterne des Muschelboots), nie in Aktionsgold. Antwortet er,
//   dreht sich ein Lichtstrahl einmal langsam um die Lampe, und eine Möwe gleitet herbei, landet auf dem Geländer und
//   fliegt am Ende wieder auf.
// - Der Wasserfall an der Klippe: eine Felskante, über die Wasser fließt, und davor der Vorhang aus fallendem Wasser
//   (durchscheinend, in Streifen; helle Streifen gleiten hinab), am Fuß Gischt. Steht die Figur in der Nische dahinter oder
//   davor, teilt sich der Vorhang um sie (die Streifen bei ihr fehlen); in der Nische wird es heller: ein warmweißer
//   Schein am Boden und langsam steigende Lichtpünktchen; die Felskante wird dann durchscheinend.
// - Der Fischschwarm am Ende des langen Stegs: fünf kleine Fische springen nacheinander in einem Bogen über die Planken
//   (abwechselnd hin und her) und platschen mit ein paar Tropfen zurück.
// - Das Schilf: die oberen Halme mit ihren Kolben (unten stehen sie fest, mitwachsen-wasser-orte-look.ts), nur in der
//   Nähe der Figur gezeichnet. Antwortet es, läuft eine Welle von der Figur aus durch das Schilf, die Halme neigen sich
//   von ihr weg; in der Lagune taucht ein Ohr des Zwergflusspferds samt Augen auf, zwei Blasen steigen.
// - Im Gezeitenbecken steigen ein paar Blasen (die Spritzringe um die Füße kommen aus mitwachsen-wasser-rutsche-look.ts).
// - Die Flaschenpost liegt am Strand, solange sie da ist; liest das Kind sie, steigt eine Postkarte aus Creme mit Rand in
//   Meertürkis auf, darauf ein Tier aus einer anderen Welt, das das Kind schon getroffen hat (der Reihe nach; ohne eins
//   der Hase der Lichtung), und sinkt am Ende wieder.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Ort), der Ton bleibt.
// Ton (Konzept „Alle Töne der Wasserwelt“): nur das leise Rauschen des Wasserfalls, wenn das Kind herankommt (weiches
// Rauschen ohne Tonhöhe und ohne Takt, `RAUSCH`); Leuchtturm, Fischschwarm, Gezeitenbecken, Schilf und Flaschenpost
// sind still. Teil des Welt-Pakets der Wasserwelt. Der Leuchtturm steht in mitwachsen-wasser-orte-turm.ts, Wasserfall
// und Fischschwarm in mitwachsen-wasser-orte-fall.ts, die Flaschenpost in mitwachsen-wasser-orte-post.ts; hier Schilf,
// Lagune, Becken, das Zusammenstellen und der Ton.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Orte)

import { WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { WASSER_ANIMAL_COLORS as A } from '../../../../data/games/worlds/wasser/mitwachsen-wasser-models';
import type { Part } from '../../../../lib/games/front';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { cellsOf } from '../../mitwachsen-sight';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { ANSWER_TICKS, answering, lagoonOf, orteOf, postOf, type Answer } from './mitwachsen-wasser-orte';
import { fallBodies, fishBodies } from './mitwachsen-wasser-orte-fall';
import { arc, cube, model, still } from './mitwachsen-wasser-orte-kit';
import { REED_BASE, STALK, STALKS, stalksOf } from './mitwachsen-wasser-orte-look';
import { postBodies } from './mitwachsen-wasser-orte-post';
import { towerBodies } from './mitwachsen-wasser-orte-turm';
import { WATER } from './mitwachsen-wasser-rutsche-place';

export { DUSK, towerSheer } from './mitwachsen-wasser-orte-turm';
export { cardSpecies } from './mitwachsen-wasser-orte-post';

/* ---------- Schilf und Lagune ---------- */

/** So nah (Felder) muss die Figur sein, damit die oberen Halme gezeichnet werden */
export const REED_SEEN = 16;
/**
 * So schnell (Felder je Anteil der Antwort) läuft die Welle durchs Schilf; so breit ist sie; so viel ihrer Höhe hat sie
 * am Ende verloren (sie ebbt ab, bleibt aber bis zuletzt sichtbar)
 */
export const WAVE_RUN = 12;
export const WAVE_WIDTH = 2.4;
export const WAVE_FADE = 0.5;
/** Neigung der Halme in Stufen (0: aufrecht); so weit (Felder) neigt sich die Spitze je Stufe (ganz geneigt fast ½ Feld) */
export const LEANS = 3;
const LEAN = 0.15;
const TOPS = [1.0, 1.16, 1.08] as const;

/** Die oberen Halme eines Schilffelds (Anordnung `v`), um `lean` Stufen in Richtung `d` (0 … 7, je 45°) geneigt */
function reedTop(v: number, lean: number, d: number): Part[] {
  const a = (d / 8) * Math.PI * 2;
  const [lx, ly] = [Math.cos(a) * lean * LEAN, Math.sin(a) * lean * LEAN];
  const out: Part[] = [];
  const stalks = STALKS[v] ?? STALKS[0]!;
  stalks.forEach(([sx, sy], k) => {
    const [f, r] = [sx - 0.5 - STALK / 2, sy - 0.5 - STALK / 2];
    const tip = TOPS[k]!;
    const mid = (REED_BASE + tip) / 2;
    out.push([f + lx * 0.35, r + ly * 0.35, REED_BASE, STALK, STALK, mid - REED_BASE, C.halm[0], C.halm[1]]);
    out.push([f + lx, r + ly, mid, STALK, STALK, tip - mid - 0.2, C.halm[0], C.halm[1]]);
    out.push([f + lx * 1.1 - 0.015, r + ly * 1.1 - 0.015, tip - 0.2, 0.08, 0.08, 0.18, C.kolben[0], C.kolben[1]]);
    out.push(cube(f + lx * 1.2 + 0.01, r + ly * 1.2 + 0.01, tip - 0.02, 0.03, 0.03, 0.08, C.halm[1]));
  });
  return out;
}

/** Neigung eines Halms an (x, y) durch die Welle der Antwort `a` (Stufe und Richtung weg vom Ursprung) */
export function leanAt(x: number, y: number, a: Answer | undefined, calm: boolean): { lean: number; d: number } {
  if (!a || calm) return { lean: 0, d: 0 };
  const dist = Math.hypot(x - a.x, y - a.y);
  const front = a.p * WAVE_RUN;
  const w = Math.max(0, 1 - Math.abs(dist - front) / WAVE_WIDTH) * (1 - WAVE_FADE * a.p);
  const lean = Math.round(LEANS * w);
  const d = (Math.round((Math.atan2(y - a.y, x - a.x) / (Math.PI * 2)) * 8) + 8) % 8;
  return { lean, d: lean ? d : 0 };
}

/** Die oberen Halme in der Nähe der Figur; während der Antwort des Schilfs mit der Welle */
function reedBodies(state: State, world: World, at: RideAt, a: Answer | undefined): RideBody[] {
  const { x: px, y: py } = state.player;
  const reeds = cellsOf(world, 'wasser', 'wasser:schilf', (c) => c.deco === 'reed');
  const out: RideBody[] = [];
  for (const [x, y] of reeds) {
    if (Math.max(Math.abs(x - px), Math.abs(y - py)) > REED_SEEN) continue;
    const v = STALKS.indexOf(stalksOf(x, y));
    const { lean, d } = leanAt(x, y, a, still(at));
    out.push({
      id: `wasser:halm:${x},${y}`,
      key: `wasser:halm:${v}:${lean}:${d}`,
      x,
      y,
      z: world.cell(x, y).h,
      dir: 'e',
      parts: model(`halm:${v}:${lean}:${d}`, () => reedTop(v, lean, d)),
      foot: 0,
      fixed: true,
    });
  }
  return out;
}

/** Das Ohr des Zwergflusspferds in der Lagune: Kopf knapp über dem Wasser, zwei Ohren, zwei Augen (blickt zur Kamera) */
const earParts = (): Part[] => [
  [-0.16, -0.18, 0, 0.32, 0.36, 0.1, A.hippo, A.hippoTop],
  [-0.12, -0.17, 0.08, 0.07, 0.07, 0.08, A.hippoDeep, A.hippo],
  [-0.12, 0.1, 0.08, 0.07, 0.07, 0.08, A.hippoDeep, A.hippo],
  cube(0.12, -0.1, 0.06, 0.03, 0.05, 0.05, A.eye),
  cube(0.12, 0.05, 0.06, 0.03, 0.05, 0.05, A.eye),
];

/** Während der Antwort des Schilfs taucht in der Lagune ein Ohr auf, zwei Blasen steigen */
function earBodies(world: World, at: RideAt, a: Answer): RideBody[] {
  const lagoon = lagoonOf(world);
  if (!lagoon.length) return [];
  const [x, y] = lagoon.reduce((s, [lx, ly]) => [s[0] + lx / lagoon.length, s[1] + ly / lagoon.length], [0, 0]);
  const z0 = world.cell(...lagoon[0]!).h + WATER;
  const q = still(at) ? 0.5 : (a.p - 0.2) / 0.7;
  if (q <= 0 || q >= 1) return [];
  const out: RideBody[] = [
    {
      id: 'wasser:ohr',
      key: 'wasser:ohr',
      x,
      y,
      z: z0 - 0.12 + 0.14 * arc(q),
      dir: 's',
      parts: model('ohr', earParts),
      foot: 0,
    },
  ];
  if (still(at)) return out;
  for (let k = 0; k < 2; k++) {
    const b = (q * 2 + k * 0.5) % 1;
    out.push({
      id: `wasser:ohrblase:${k}`,
      key: 'wasser:blase',
      x: x + 0.3 - 0.15 * k,
      y: y + 0.1,
      z: z0 + 0.5 * b,
      dir: 's',
      parts: model('blase', () => [cube(-0.035, -0.035, 0, 0.07, 0.07, 0.07, C.gischt)]),
      foot: 0,
    });
  }
  return out;
}

/** Blasen im Gezeitenbecken, wenn es antwortet */
function poolBodies(world: World, at: RideAt, a: Answer): RideBody[] {
  if (still(at)) return [];
  const z0 = world.cell(a.x, a.y).h + WATER;
  return [0, 1, 2].map((k) => ({
    id: `wasser:beckenblase:${a.x},${a.y}:${k}`,
    key: 'wasser:blase',
    x: a.x + [-0.25, 0.2, 0.05][k]!,
    y: a.y + [0.15, -0.1, 0.25][k]!,
    z: z0 + 0.6 * ((a.p * 1.6 + k * 0.3) % 1),
    dir: 's',
    parts: model('blase', () => [cube(-0.035, -0.035, 0, 0.07, 0.07, 0.07, C.gischt)]),
    foot: 0,
  }));
}

/* ---------- Zusammen ---------- */

/**
 * Körper der Orte je Bild (`View2D.bodies`): Leuchtturm (immer, solange es die Wasserwelt gibt), Wasserfall und Schilf
 * in der Nähe der Figur, Flaschenpost, und was gerade antwortet. Leer ohne Wasserwelt
 */
export function orteBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const o = orteOf(world);
  if (!o) return [];
  const answers = answering(state.tick, at.frac);
  const of = (what: Answer['what']) => answers.find((a) => a.what === what);
  const out: RideBody[] = [
    ...towerBodies(state, world, o, at, answers),
    ...fallBodies(state, world, o, at),
    ...reedBodies(state, world, at, of('schilf')),
    ...postBodies(state, world, o, at, of('post')),
  ];
  const fische = of('fische');
  if (fische) out.push(...fishBodies(o, at, fische));
  const schilf = of('schilf');
  if (schilf) out.push(...earBodies(world, at, schilf));
  for (const a of answers) if (a.what === 'becken') out.push(...poolBodies(world, at, a));
  return out;
}

/** Leises Rauschen des Wasserfalls beim Herankommen: weiches Rauschen ohne Tonhöhe, langsam an und ab */
export const RAUSCH: readonly Scored[] = [
  [700, 1.8, RAUSCHEN, 0.014, 1, 0],
  [1400, 1.2, RAUSCHEN, 0.008, 1, 0.35],
];

/** Töne der Orte: nur das Rauschen des Wasserfalls, wenn er darf (`n` 1); alles andere still. Kein Ort: undefined */
export function orteScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'wasserort') return undefined;
  return e.ort === 'rauschen' && e.n === 1 ? [...RAUSCH] : [];
}

/** So lange (ms) antwortet ein Ort im Bild (aus `ANSWER_TICKS`, je Takt 100 ms) */
export const answerMs = (what: Answer['what']) => ANSWER_TICKS[what] * 100;
/** Die Flaschenpost im Spielstand (für Tests und Bild) */
export { postOf };
