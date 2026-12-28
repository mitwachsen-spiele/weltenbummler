// Das Wolkenschloss von innen – die Wesen im Bild (#255 X5b, X5c), gleich für 2D und 3D – rein, ohne DOM und Three.js.
// Das große Aufzug-Wölkchen hinter der Tür: dasselbe Modell wie draußen am Rand der Kuschelwolke (`aufzugParts`,
// src/data/games/mitwachsen-aufzug-model.ts), wach mit goldenem Rand (hier steigt man auf, um hinabzufahren). Kommt
// Jonas nah, lächelt es breit (`lacht`), sonst schaut es freundlich (`wach`). Still (reduzierte Bewegung, „Kamera
// bewegen: aus“): dasselbe Bild ohne Wechsel.
// Seit Schritt c (#255 X5c):
// - Die Pusteln: kleine Wolken mit geschlossenen Augen auf ihrem Sims. Antworten sie, pusten sie sich über dem Sims in
//   eine Form aus kleinen Würfeln, die Jonas ansieht (Herz in Rosa, Stern in hellem Gelb, Alpaka in Weiß; welche, hängt
//   an Pustel und Takt), dabei sind die Augen offen; dann sinkt die Form wieder in die Wolke, und sie schläft weiter.
//   Still: die Form gleich ganz, ohne Wachsen. Seit dem Review die Pustel blaugrau und jede Form mit lila Rand (nie weiß
//   auf der weißen Mauer); von oben (2D, `RideAt.plan`) steht die Form größer vor dem Sims und schaut zum Bild.
// - Das kleine Aufzug-Wölkchen in der Torhalle: dasselbe Modell, kleiner, ohne Gold (hier steigt man nicht auf).
// - Die Windharfe: ein Rahmen aus lila Holz an der Wand, darin sieben Saiten. Klingt sie, leuchten die Saiten weich und
//   schimmern nacheinander (still: alle zugleich).
// - Das Sternbild: hoch über der Mitte des Sternenzimmers sieben blasse Sterne. Steht Jonas in der Mitte, leuchten sie
//   auf, mit feinen Linien dazwischen, und verblassen nach 6 s wieder (still: gleich hell, ohne Verblassen). Von oben
//   (2D) leuchtet es flach auf dem Boden um die Mitte, sonst läge es am Rand des Bilds.
// Töne (Liste „Alle Töne im Wolkenschloss“ in docs/games/wolkenschloss.md): nur als Antwort, alle in der C-Pentatonik und
// höher als in den Wolkenwegen (Hub-Seite: „Töne steigen mit der Höhe“). Die Aufzug-Wölkchen sind still.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Wolkenschloss: Tür und Zone 1 (#255 X5b)“ und „Wolkenschloss:
// Zonen 2 und 3 (#255 X5c)“)

import type { Fine, Part } from '../../../../lib/games/front';
import { aufzugParts } from '../../../../data/games/mitwachsen-aufzug-model';
import { STEP } from '../../mitwachsen-inside-look';
import { beingsShown, type BeingShown } from '../../mitwachsen-inside-wesen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { WOLKENSCHLOSS_COLORS as C } from './mitwachsen-wolkenschloss-teile';
import { WOLKENSCHLOSS_ARTEN, WOLKENSCHLOSS_WESEN, type WolkenschlossArt } from './mitwachsen-wolkenschloss-wesen';

/** So weit (Felder) schaut das Aufzug-Wölkchen über die Kante des Wulsts zur Tür hin vor */
export const AUFZUG_VOR = 0.15;
/** Größe des kleinen Aufzug-Wölkchens in der Torhalle (Anteil des großen) */
export const AUFZUG_KLEIN = 0.62;

const SOFT: Fine = { noShadow: true };
const SHINE: Fine = { halo: true, noShadow: true };

/** Ein Quader im Modell um die Mitte: vorn, rechts, unten, Länge, Breite, Höhe */
const bx = (f: number, r: number, z: number, lf: number, wr: number, h: number, color: string, fine?: Fine): Part => [
  f - lf / 2,
  r - wr / 2,
  z,
  lf,
  wr,
  h,
  color,
  color,
  undefined,
  fine ?? SOFT,
];

/** Lächelt das Aufzug-Wölkchen gerade breit (in den Takten nach seinem `nah`)? */
export function lachtNow(b: Pick<BeingShown, 'near'>, tick: number): boolean {
  return b.near !== undefined && b.near <= tick && tick - b.near < WOLKENSCHLOSS_ARTEN.aufzug.answer;
}

/** Wie weit die Antwort eines Wesens ist (0 … 1), seit `said` oder `near`; keine: undefined */
export function answerOf(b: BeingShown, kind: WolkenschlossArt, tick: number, frac = 0): number | undefined {
  const since = Math.max(b.said ?? -Infinity, b.near ?? -Infinity);
  if (!Number.isFinite(since)) return undefined;
  const p = (tick - since + frac) / WOLKENSCHLOSS_ARTEN[kind].answer;
  return p >= 0 && p < 1 ? p : undefined;
}

/** Still: keine Bewegung im Bild (reduzierte Bewegung, „Kamera bewegen: aus“) */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Höhe des Bodens vor einem Wesen in der Wand (das Feld in seiner Blickrichtung) */
function floorBefore(b: BeingShown, world: World): number {
  const [x, y] = b.plan.cells[0]!;
  const [fx, fy] = STEP[b.plan.dir];
  return world.cell(x + fx, y + fy).h;
}

/** Ein Aufzug-Wölkchen im Bild (groß an der Tür, klein in der Torhalle): zwischen seinen zwei Feldern, Blick hinein */
function aufzug(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const klein = b.plan.kind === 'aufzug-klein';
  const face = !at.reduced && lachtNow(b, state.tick) ? 'lacht' : 'wach';
  const [a, c] = [b.plan.cells[0]!, b.plan.cells[1] ?? b.plan.cells[0]!];
  const fwd = STEP[b.plan.dir];
  const vor = klein ? 0.4 : AUFZUG_VOR;
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:${b.plan.kind}:${face}`,
    x: (a[0] + c[0]) / 2 + fwd[0] * vor,
    y: (a[1] + c[1]) / 2 + fwd[1] * vor,
    z: floorBefore(b, world) - (klein ? 0.05 : 0.25),
    dir: b.plan.dir,
    parts: aufzugParts(klein ? AUFZUG_KLEIN : 1, face, 0, !klein),
    landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
    foot: 0,
  };
}

/** Die Formen der Pusteln als Bild aus Würfeln (Zeilen von oben, `X` ein Würfel), so wie Jonas sie von vorn sieht */
export const PUSTEL_FORMEN = {
  herz: { color: '#f7c6d9', rows: ['.X.X.', 'XXXXX', 'XXXXX', '.XXX.', '..X..'] },
  stern: { color: '#fff2bc', rows: ['..X..', '.XXX.', 'XXXXX', '.X.X.', 'X...X'] },
  alpaka: { color: '#f6ead2', rows: ['.X....', 'XX....', '.X....', '.XXXX.', '.XXXX.', '.X..X.'] },
} as const;
/**
 * Review X5c: der weiche Rand jeder Form (lila, etwas größer hinter jedem Würfel), damit sie sich von der hellen Mauer
 * abhebt; die Pustel selbst ein wenig blaugrau, nicht weiß auf weiß
 */
export const PUSTEL_RAND = '#c9bcec';
export const PUSTEL_KOERPER = { base: '#d9e0f2', puff: '#e8edf8' } as const;
/**
 * Review X5c: Von oben (2D) ist die Form so viel größer und steht über dem Sims, zum Bild gedreht: neben Jonas, der vor
 * dem Sims steht, nicht über ihm
 */
export const PUSTEL_OBEN = { scale: 1.9, vor: 0.4, z: 1.05 } as const;
export type PustelForm = keyof typeof PUSTEL_FORMEN;
const FORMEN = Object.keys(PUSTEL_FORMEN) as PustelForm[];

/** Welche Form eine Pustel bei einer Antwort pustet: fest aus ihrer Nummer und dem Takt der Antwort (nie Zufall) */
export function formOf(id: string, said: number): PustelForm {
  const n = Number(/\d+$/.exec(id)?.[0] ?? 0);
  return FORMEN[(n + Math.floor(said / 7)) % FORMEN.length]!;
}

/** Kantenlänge eines Würfels der Form (Felder) */
const PUSTE_CUBE = 0.11;

/**
 * Die Teile einer Pustel: eine kleine Wolke (drei Bausche) mit Augen vorn (zu: Striche, auf: Punkte) und rosa Bäckchen;
 * mit `form` und `grow` (0 … 1) darüber die Form, so groß, quer zum Blick (Jonas sieht sie von vorn)
 */
export function pustelParts(eyes: 'zu' | 'auf', form?: PustelForm, grow = 1): Part[] {
  const out: Part[] = [
    bx(0, 0, 0, 0.36, 0.42, 0.18, PUSTEL_KOERPER.base),
    bx(0, -0.1, 0.14, 0.26, 0.2, 0.14, PUSTEL_KOERPER.puff),
    bx(0, 0.1, 0.16, 0.26, 0.22, 0.15, PUSTEL_KOERPER.puff),
  ];
  const eh = eyes === 'zu' ? 0.015 : 0.05;
  out.push(bx(0.18, -0.07, 0.1, 0.02, 0.05, eh, '#5a5a7a'), bx(0.18, 0.07, 0.1, 0.02, 0.05, eh, '#5a5a7a'));
  out.push(bx(0.18, -0.13, 0.06, 0.02, 0.05, 0.03, C.pink), bx(0.18, 0.13, 0.06, 0.02, 0.05, 0.03, C.pink));
  if (!form || grow <= 0) return out;
  return [...out, ...formParts(form, PUSTE_CUBE * grow, 0.32)];
}

/**
 * Die Form aus Würfeln der Kante `s`, quer zum Blick (man sieht sie von vorn), Unterkante bei `z0`; hinter jedem Würfel
 * ein etwas größerer im lila Rand (`PUSTEL_RAND`), so hat die Form einen weichen Umriss
 */
export function formParts(form: PustelForm, s: number, z0: number): Part[] {
  const { color, rows } = PUSTEL_FORMEN[form];
  const w = rows[0].length;
  const out: Part[] = [];
  rows.forEach((row, i) =>
    [...row].forEach((ch, j) => {
      if (ch !== 'X') return;
      const [r, z] = [(j - (w - 1) / 2) * s, z0 + (rows.length - 1 - i) * s];
      out.push(bx(-s * 0.4, r, z - s * 0.2, s, s * 1.4, s * 1.4, PUSTEL_RAND), bx(0, r, z, s, s, s, color));
    }),
  );
  return out;
}

/**
 * Wie groß die Form bei der Antwort `p` (0 … 1) ist: sie wächst im ersten Siebtel, hält, sinkt im letzten Siebtel
 * zurück; in Vierteln (wenige Körper); still: ganz
 */
export function growOf(p: number, quiet: boolean): number {
  if (quiet) return 1;
  const u = Math.min(1, p * 7, (1 - p) * 7);
  return Math.max(0.25, Math.round(u * 4) / 4);
}

/**
 * Eine Pustel im Bild: vorn auf ihrem Sims, schlafend oder (bei der Antwort) mit ihrer Form darüber. Von oben (2D,
 * `RideAt.plan`, Review X5c) steht die Form größer als eigener Körper über dem Sims und schaut zum Bild (nach Süden);
 * quer zur Wand sähe man sie von oben nur als Strich
 */
function pustel(b: BeingShown, world: World, state: State, at: RideAt): RideBody[] {
  const p = answerOf(b, 'pustel', state.tick, at.frac);
  const form = p !== undefined && b.said !== undefined ? formOf(b.plan.id, b.said) : undefined;
  const grow = p === undefined ? 0 : growOf(p, still(at));
  const [x, y] = b.plan.cells[0]!;
  const [fx, fy] = STEP[b.plan.dir];
  const floor = floorBefore(b, world);
  const body: RideBody = {
    id: `innen:${b.plan.id}`,
    key: `innen:pustel:${form ?? 'schlaf'}:${grow}${at.plan ? ':oben' : ''}`,
    x: x + fx * 0.72,
    y: y + fy * 0.72,
    z: floor + 0.87, // auf dem Sims (mitwachsen-wolkenschloss-schloss.ts, `simse`)
    dir: b.plan.dir,
    parts: pustelParts(form ? 'auf' : 'zu', at.plan ? undefined : form, grow),
    landmark: true,
    foot: 0,
  };
  if (!at.plan || !form || grow <= 0) return [body];
  return [
    body,
    {
      id: `innen:${b.plan.id}:form`,
      key: `innen:pustel-form:${form}:${grow}`,
      x: x + fx * PUSTEL_OBEN.vor,
      y: y + fy * PUSTEL_OBEN.vor,
      z: floor + PUSTEL_OBEN.z,
      dir: 's',
      parts: formParts(form, PUSTE_CUBE * PUSTEL_OBEN.scale * grow, 0),
      landmark: true,
      aloft: true,
      foot: 0,
    },
  ];
}

/** Die Windharfe: Rahmen aus lila Holz (zwei Pfosten, oben ein Bogen, unten ein Fuß), darin sieben Saiten */
export function harfeParts(lit: number): Part[] {
  const out: Part[] = [
    bx(0, -0.85, 0, 0.12, 0.12, 1.7, C.harp),
    bx(0, 0.85, 0, 0.12, 0.12, 1.7, C.harp),
    bx(0, 0, 1.7, 0.14, 1.84, 0.14, C.harpDark),
    bx(0, 0, 0.2, 0.14, 1.84, 0.1, C.harpDark),
  ];
  for (let i = 0; i < 7; i++) {
    const on = lit > 0 && (lit >= 7 || i % 7 < lit);
    out.push(bx(0, -0.66 + i * 0.22, 0.3, 0.03, 0.03, 1.4, on ? C.star : C.string, on ? SHINE : SOFT));
  }
  return out;
}

/** Die Windharfe im Bild: an der Wand, zwischen ihren zwei Feldern; klingt sie, leuchten die Saiten nacheinander auf */
function harfe(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const p = answerOf(b, 'harfe', state.tick, at.frac);
  const lit = p === undefined ? 0 : still(at) ? 7 : Math.min(7, 1 + Math.floor(p * 14));
  const [a, c] = [b.plan.cells[0]!, b.plan.cells[1] ?? b.plan.cells[0]!];
  const [fx, fy] = STEP[b.plan.dir];
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:harfe:${lit}`,
    x: (a[0] + c[0]) / 2 + fx * 0.56,
    y: (a[1] + c[1]) / 2 + fy * 0.56,
    z: floorBefore(b, world),
    dir: b.plan.dir,
    parts: harfeParts(lit),
    landmark: true,
    foot: 0,
  };
}

/** Die sieben Sterne des Sternbilds (vorn, rechts, Höhe über seiner Mitte) und die Linien zwischen ihnen */
export const STERNBILD = {
  z: 2.5,
  stars: [
    [-1.4, -1.2, 0.2],
    [-0.7, -0.6, 0.5],
    [0, -0.9, 0.3],
    [0.6, -0.2, 0.6],
    [0.2, 0.6, 0.4],
    [1.0, 0.9, 0.2],
    [1.5, 0.2, 0.5],
  ],
  lines: [
    [0, 1],
    [1, 2],
    [1, 3],
    [3, 4],
    [4, 5],
    [5, 6],
    [6, 3],
  ],
} as const;

/** Wie weit das Sternbild vor der Mitte des Sternenzimmers schwebt (Felder) */
export const STERNBILD_VOR = 3.5;

/**
 * Das Sternbild: blasse Sterne; leuchtet es (`glow` 1 … 4), werden sie hell und die Linien erscheinen. `oben` (2D, Review
 * X5c): flach auf dem Boden rings um die Mitte, größer, nur solange es leuchtet (von oben läge es sonst hoch im Norden
 * am Rand des Bilds)
 */
export function sternbildParts(glow: number, oben = false): Part[] {
  if (oben && !glow) return [];
  const z0 = oben ? STERNBILD_BODEN.z : STERNBILD.z;
  const lift = (z: number) => (oben ? 0 : z);
  const out: Part[] = [];
  const size = (glow ? 0.16 + glow * 0.02 : 0.12) * (oben ? STERNBILD_BODEN.scale : 1);
  const thin = oben ? 0.03 : size;
  for (const [f, r, z] of STERNBILD.stars)
    out.push(bx(f, r, z0 + lift(z), size, size, thin, glow ? C.star : '#e8ecfa', glow ? SHINE : SOFT));
  if (!glow) return out;
  const dot = oben ? 0.08 : 0.05;
  for (const [i, j] of STERNBILD.lines) {
    const [a, b] = [STERNBILD.stars[i], STERNBILD.stars[j]];
    for (let k = 1; k < 4; k++) {
      const t = k / 4;
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as const;
      out.push(bx(p[0], p[1], z0 + lift(p[2]), dot, dot, oben ? 0.02 : dot, '#fffbe6', SHINE));
    }
  }
  return out;
}

/** Review X5c: von oben (2D) liegt das Sternbild knapp über dem Boden um die Mitte, die Sterne so viel größer */
export const STERNBILD_BODEN = { z: 0.03, scale: 1.6 } as const;

/** Wie hell das Sternbild bei der Antwort `p` ist (0 aus, 1 … 4): gleich hell, im letzten Viertel verblassend; still: 4 */
export function sternGlow(p: number | undefined, quiet: boolean): number {
  if (p === undefined) return 0;
  if (quiet) return 4;
  return Math.max(1, Math.min(4, Math.ceil((1 - p) * 16)));
}

/**
 * Das Sternbild im Bild: hoch über dem Turm, `STERNBILD_VOR` Felder vor der Mitte seiner vier Felder (in seiner
 * Blickrichtung). Wer von Süden auf die Mitte tritt, sieht es über der Schulter vor sich (genau darüber sähe er es nicht)
 */
function sternbild(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const glow = sternGlow(answerOf(b, 'sternbild', state.tick, at.frac), still(at));
  const [x, y] = b.plan.cells[0]!;
  const [fx, fy] = STEP[b.plan.dir];
  // von oben (2D) genau über der Mitte der vier Felder, sonst davor
  const cells = b.plan.cells;
  const mid = (i: 0 | 1) => cells.reduce((a, c) => a + c[i], 0) / cells.length;
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:sternbild:${glow}${at.plan ? ':oben' : ''}`,
    x: at.plan ? mid(0) : b.x + fx * STERNBILD_VOR,
    y: at.plan ? mid(1) : b.y + fy * STERNBILD_VOR,
    z: world.cell(x, y).h,
    dir: b.plan.dir,
    parts: sternbildParts(glow, at.plan),
    landmark: true,
    ...(at.plan ? { flat: true as const } : { aloft: true as const }),
    foot: 0,
  };
}

const BILD: Readonly<
  Record<WolkenschlossArt, (b: BeingShown, world: World, state: State, at: RideAt) => RideBody | RideBody[]>
> = {
  aufzug,
  'aufzug-klein': aufzug,
  pustel,
  harfe,
  sternbild,
};

/** Alle Wesen des Wolkenschlosses im Bild, nur wenn die Figur im Wolkenschloss ist */
export function wolkenschlossWesenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('wolkenschloss') || world.realm(state.player.x, state.player.y) !== 'wolkenschloss')
    return [];
  return beingsShown(WOLKENSCHLOSS_WESEN, world, state.packs, state.tick).flatMap((b) =>
    (BILD[b.plan.kind as WolkenschlossArt] ?? aufzug)(b, world, state, at),
  );
}

/** Ein weicher Ton: Sinus, leise, sofort oder nach `delay` s */
const ton = (hz: number, len: number, gain: number, delay = 0): Scored => [hz, len, 'sine', gain, 1, delay];

/**
 * Die Töne der Wesen (`View2D.score`), C-Pentatonik, höher als in den Wolkenwegen: Pustel ein weiches „puff“ (E4) und ein
 * heller Ton (C6); Windharfe fünf Töne aufwärts (C6 D6 E6 G6 A6, gezupft nacheinander); Sternbild drei Töne (G6 A6 C7)
 * wie ein Funkeln. Die Aufzug-Wölkchen sind still. Ein anderes Ereignis: undefined
 */
export function wolkenschlossWesenScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in WOLKENSCHLOSS_ARTEN)) return undefined;
  switch (e.who as WolkenschlossArt) {
    case 'pustel':
      return [ton(329.63, 0.2, 0.018), ton(1046.5, 0.7, 0.016, 0.08)];
    case 'harfe':
      return [1046.5, 1174.66, 1318.51, 1567.98, 1760].map((hz, i) => ton(hz, 0.9, 0.013, i * 0.09));
    case 'sternbild':
      return [1567.98, 1760, 2093].map((hz, i) => ton(hz, 1.2, 0.01, i * 0.22));
    default:
      return [];
  }
}
