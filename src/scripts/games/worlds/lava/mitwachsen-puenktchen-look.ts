// Bild und Ton von Pünktchen, dem Salamander der Lava-Welt (Welt-Paket der Lava-Welt, Haken `View2D.bodies`,
// `heraldFx`, `lacks` und `ajar`), gleich für 2D und 3D – rein, ohne DOM und Three.js. Aufgabe 5 des Plans
// docs/games/lavawelt.md (#96), seit Aufgabe 14 („Mit dem Ballon zum Tor“): In der Nacht, in der er fällig wird,
// leuchten neben dem Bett, wo morgens der Glutballon steht (`seatAt`), fünf Pünktchen nacheinander auf (je `DOT_TICKS`,
// bei reduzierter Bewegung alle zugleich) und glimmen ruhig weiter; das Bett glüht nie. Nach dem Öffnen leuchten seine
// Punkte eins bis fünf über dem Rücken auf, wenn er am warmen Stein antwortet; die Plattenreihe am Vorfeld des
// Lavators: dunkle Basaltplatten, die Glut nur gedämpft in den Fugen, nie unter dem Fuß (sie bleibt nach dem Öffnen als
// Weg). Töne in der C-Pentatonik, nichts lauter als die Tiere: „tschipp“, fünf Töne aufwärts, leises „Zzz“, ein weiches
// Klopfen, je Platte ein leises aufsteigendes „blubb“ (jede zweite mit einem weißen Dampfwölkchen), an der Kaskade vier
// weiche „tsss“ mit tiefem Ton und der Akkord beim Öffnen. Was aufstiebt, ist ruhig: weißer Dampf oder das Glitzern
// der Lava-Welt in Weiß, Vanille und Honig (die Flammen am Lavator brennen daneben, #137). Was dem Lavator fehlt
// (`lacks`): die erste noch nicht getroffene Art (alle offenen Welten samt Wolken), dann Pünktchen selbst, bis er bereit ist und die Reihe
// liegt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Pünktchen)

import { DIRS, type Dir, type Part } from '../../../../lib/games/front';
import { keyInPlay, type GateId, type SpeciesId } from '../../../../data/games/mitwachsen';
import {
  DOTS_F,
  DOT_PARTS,
  DOT_SIZE,
  DOT_Z,
  KEEPER,
  PLATE_PARTS,
  PUNKT_FINE,
  SEAM_PARTS,
  grow,
} from '../../../../data/games/worlds/lava/mitwachsen-puenktchen-model';
import { dirTo } from '../../mitwachsen-free';
import { SPARKS } from '../../mitwachsen-glyphs';
import { OPENING, unmet } from '../../mitwachsen-guide';
import type { HeraldEvent, Heralded } from '../../mitwachsen-herald';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { standHeight, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { OPEN, STEPS } from './mitwachsen-glut';
import { ROW, plattenOf, punktBett, punktOf } from './mitwachsen-lava-save';
import { GATE, KOMM_FOR, PUNKT, greetedAt, punktHome, punktReady, rowAt, seatAt } from './mitwachsen-puenktchen';
import { yardOf } from './mitwachsen-lava';
import { punktAnDerKlappe } from './mitwachsen-glutkueche-tuer';

/** In der Nacht leuchtet je so viele Takte (0,5 s) ein Pünktchen mehr im Gras neben dem Bett auf */
export const DOT_TICKS = 5;
/** Antwort am warmen Stein: je so viele Takte (0,3 s) ein Punkt mehr über seinem Rücken, `KOMM_FOR` Takte (3 s) leuchten sie */
export const KOMM_TICKS = 3;
/** Weißer Dampf (Plattenreihe, Kaskade): nie grau, nie Rauch */
const STEAM = ['#ffffff', '#f6f6f2'] as const;
/**
 * Glitzern beim Öffnen: das der Lava-Welt (Weiß, Vanille, Honig wie an den Brücken), kein Orange,
 * kein Gelb, nichts, das wie Funken aus Feuer aussieht
 */
const GLITTER = SPARKS.lava;

const C5 = 523.25;
const PENTA = [C5, 587.33, 659.25, 783.99, 880]; // C–D–E–G–A
/** „tschipp“: E5 kurz hinauf, dann G5 */
export const tschipp = (at = 0, gain = 0.05): Scored[] => [
  [659.25, 0.05, 'triangle', gain, 1.06, at],
  [783.99, 0.07, 'triangle', gain, 1, at + 0.06],
];
/** Fünf Töne aufwärts (C–D–E–G–A), je ein Punkt, ab `at` s im Abstand `gap` */
export const five = (at = 0, gap = 0.3, gain = 0.045): Scored[] =>
  PENTA.map((f, i): Scored => [f, 0.14, 'sine', gain, 1, at + i * gap]);
/** Leises „Zzz“ */
const ZZZ: Scored = [392, 0.5, 'sine', 0.03, 329.63 / 392, 0];
/** Weiches Klopfen mit dem Schwanz: tiefes Dreieck */
const knock = (at = 0): Scored => [196, 0.08, 'triangle', 0.06, 0.9, at];
/** Leises, aufsteigendes „blubb“ je Platte: tief, von Platte zu Platte einen Ton höher (C3 … D4) */
const BLUBB = [130.81, 146.83, 164.81, 196, 220, 261.63, 293.66];
export const blubb = (n: number): Scored => [
  BLUBB[Math.max(0, Math.min(BLUBB.length - 1, n - 1))]!,
  0.18,
  'sine',
  0.05,
  1.5,
  0,
];
/** Weiches „tsss“ (hoch, leise, gleitet hinab) mit tiefem Ton darunter, ab `at` s */
const tsss = (at: number): Scored[] => [
  [2093, 0.35, 'sine', 0.012, 0.7, at],
  [130.81, 0.5, 'sine', 0.035, 1, at],
];
/** Akkord beim Öffnen: höchstens fünf Stimmen (C–E–G–A–C6) */
const chord = (): Scored[] => [C5, 659.25, 783.99, 880, 1046.5].map((f): Scored => [f, 1.2, 'sine', 0.035, 1, 0]);

/**
 * Ton und Bild zu einem Ereignis von Pünktchen: fällig beim Einschlafen (`appear`: fünf ganz leise Töne aufwärts, wie
 * die fünf Pünktchen im Gras neben dem Bett), merkt sich ein anderes Bett oder schläft ein (`nap`) oder schnarcht
 * (`snore`: Zzz), ruft leise, hüpft voraus oder tauscht den Platz (`call`), begrüßt die Figur am Vorfeld (`arrive`:
 * Hüpfer, Herz), klopft (`tap`), eine Platte legt sich (`plate`), die
 * Glutkaskade (`cool`: 0 Klopfen und vier „tsss“, 1 Akkord beim Öffnen, 2 Extra-Dampfring), tappst durch das Tor
 * (`board`); Ereignisse eines anderen Boten: undefined
 */
export function punktFx(e: HeraldEvent): RideFx | undefined {
  if (e.id !== PUNKT) return undefined;
  const step = (OPEN / STEPS) * 0.1; // s je Stufe der Kaskade
  switch (e.what) {
    case 'appear':
      return { score: five(0, DOT_TICKS / 10, 0.02) };
    case 'nap':
    case 'snore':
      return { score: [ZZZ], zzz: true };
    case 'call':
      return { score: tschipp(0, 0.03), who: e.id };
    case 'arrive':
      return { score: tschipp(), who: e.id, heart: true };
    case 'tap':
      return { score: [knock()], who: e.id };
    case 'plate':
      return { score: [blubb(e.n ?? 1)], ...((e.n ?? 1) % 2 === 0 && { burst: STEAM }) };
    case 'cool':
      if (e.n === 0) return { score: [knock(), ...[0, 1, 2, 3].flatMap((i) => tsss(0.3 + i * step))], who: e.id };
      if (e.n === 1) return { score: chord(), who: e.id, heart: true, burst: GLITTER };
      return { score: [[1567.98, 0.3, 'sine', 0.012, 0.75, 0]], burst: STEAM };
    case 'board':
      return { score: [...tschipp(), ...five(0.15, 0.1, 0.03)] };
    default:
      return undefined;
  }
}

/**
 * Was dem Lavator als nächster Schritt fehlt, solange es zu ist und Pünktchen kommen kann (nach der Wolkenwelt, nur mit
 * dem Schalter): die erste noch nicht getroffene Art, sonst Pünktchen selbst (schlafen gehen, ihn treffen, die Reihe
 * legen), bis er bereit ist und die Plattenreihe liegt. Vorher nichts von hier: Das Tor zeigt das Zeichen seiner Welt
 */
export const lacks = (
  state: Pick<Heralded, 'openGates' | 'met' | 'packs'> & Partial<Pick<Heralded, 'garden'>>,
  gate: GateId,
): SpeciesId | undefined => {
  if (gate !== GATE || state.openGates.includes(GATE) || !keyInPlay(GATE, state.openGates)) return undefined;
  const ready = punktReady(state.packs) && plattenOf(state.packs) >= ROW;
  return unmet(state, OPENING.lava) ?? (ready ? undefined : 'salamander');
};

type H = (x: number, y: number) => number;
const groundOf =
  (world: World, state: State): H =>
  (x, y) =>
    standHeight(world, state.openGates, x, y) ?? world.cell(x, y).h;

/**
 * Körper je Bild: in der Nacht, in der er fällig wird, die fünf Pünktchen im Gras neben dem Bett (wo morgens der
 * Glutballon steht), die Plattenreihe
 */
export function punktBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const h = groundOf(world, state);
  const p = punktOf(state.packs);
  const out: RideBody[] = [...plates(state, world, h)];
  if (!p || p.stage === 'offen' || state.openGates.includes(GATE)) return out;
  const bett = punktBett(state.packs);
  const seat = bett && seatAt(world, bett);
  if (seat && state.sleeping && p.stage === 'faellig') out.push(...nightDots(state, seat, h(...seat), at));
  return out;
}

/** Nachts neben dem Bett: fünf Pünktchen nebeneinander, je `DOT_TICKS` eins mehr (reduzierte Bewegung: alle zugleich) */
function nightDots(state: State, [x, y]: readonly [number, number], z: number, at: RideAt): RideBody[] {
  const t = state.tick - state.sleptAt + at.frac;
  const lit = at.reduced ? 5 : Math.max(0, Math.min(5, Math.floor(t / DOT_TICKS) + 1));
  return Array.from({ length: lit }, (_, i): RideBody => ({
    id: `lava:pünktchen:${i}`,
    key: 'lava:punkt',
    x: x + (i - 2) * 0.13,
    y: y + (i % 2 ? 0.08 : -0.04),
    z: z + 0.02, // im Gras (bis Aufgabe 14 auf seinem Stein)
    dir: 's',
    parts: DOT_PARTS,
    foot: 0,
  }));
}

/**
 * Seine Punkte über dem Rücken, die nacheinander aufleuchten: `t` Takte, nachdem es begann, je `KOMM_TICKS` einer mehr,
 * `KOMM_FOR` Takte lang (reduzierte Bewegung: alle zugleich); Pünktchen steht auf (x, y) in der Höhe `z`, schaut nach
 * `dir`, so groß wie `k`
 */
function litDots(x: number, y: number, z: number, dir: Dir, t: number, reduced: boolean, k = 1): RideBody[] {
  if (t < 0 || t >= KOMM_FOR) return [];
  const lit = reduced ? 5 : Math.max(0, Math.min(5, Math.floor(t / KOMM_TICKS) + 1));
  const [fx, fy] = DIRS[dir];
  return DOTS_F.slice(0, lit).map((f, i): RideBody => ({
    id: `lava:punkt:${i}`,
    key: 'lava:punkt',
    x: x + fx * (f + DOT_SIZE / 2) * k,
    y: y + fy * (f + DOT_SIZE / 2) * k,
    z: z + DOT_Z * k + 0.01,
    dir,
    parts: DOT_PARTS,
    foot: 0,
  }));
}

/** Wie hoch Pünktchen auf seinem warmen Stein sitzt (über dem Boden: so hoch ist der Stein, wie zur guten Nacht) */
export const ON_STONE = 0.2;
/** Pünktchen als Hüter am Bett: sein Modell `KEEPER`-mal so groß (#125 Aufgabe 5) */
export const KEEPER_PARTS: readonly Part[] = grow(PUNKT_FINE, KEEPER);

/** So nah (Felder, nach Chebyshev) muss die Figur an seinen Stein kommen, damit er sich über ein neues Wesen freut */
export const CHEER_NEAR = 2;
/** So lange (ms) dauert sein Freudenhüpfer: zweimal hoch */
export const CHEER_MS = 900;
/** So hoch hüpft er dabei */
export const CHEER_HOP = 0.22;
/** Zwei leise Klopfer mit dem Schwanz („tock tock“), tief und weich, nach dem Hüpfer */
export const TOCK: readonly Scored[] = [
  [196, 0.07, 'triangle', 0.035, 1, 0.55],
  [196, 0.07, 'triangle', 0.03, 1, 0.8],
];

/** Wie viele Arten der Lava-Welt das Kind schon getroffen hat (Pünktchen selbst zählt nicht) */
export const metLava = (met: readonly string[]) =>
  new Set(met.filter((m) => m.startsWith('lava:') && !m.startsWith(PUNKT)).map((m) => m.split(':')[1])).size;

/**
 * Pünktchen als Hüter am Bett (#125 Aufgabe 5, Begegnung D; er führt weiter nie): Kommt die Figur an seinen Stein
 * (`CHEER_NEAR`), nachdem sie seit dem letzten Mal ein neues Wesen gefunden hat, macht er einen Freudenhüpfer und klopft
 * zweimal leise mit dem Schwanz. Nur einmal je neuem Fund, nie im Takt; was beim Laden schon gefunden war, zählt als
 * erzählt (nicht gespeichert). `step` je Bild (Ton aus `View2D.ambient`), `hop` die Höhe im Bild
 */
export class PunktCheer {
  private told: number | undefined;
  private at: number | undefined;

  step(state: State, world: World, now: number): Scored[] {
    const bed = world.homes.lava?.bed;
    if (!bed || state.sleeping || !punktHome(state.packs)) return [];
    // #255 X4e: wartet er an der wachen Ofenklappe der Glutküche (nur mit `GLUTKUECHE_LIVE`), ist er nicht am Bett
    if (punktAnDerKlappe(state.packs, state.age)) return [];
    const n = metLava(state.met);
    if (this.told === undefined || n < this.told) this.told = n;
    const [x, y] = yardOf(bed).warm;
    const near = Math.max(Math.abs(state.player.x - x), Math.abs(state.player.y - y)) <= CHEER_NEAR;
    if (!near || n <= this.told) return [];
    this.told = n;
    this.at = now;
    return [...TOCK];
  }

  hop(now: number, reduced: boolean): number {
    if (reduced || this.at === undefined) return 0;
    const t = now - this.at;
    return t >= 0 && t < CHEER_MS ? CHEER_HOP * Math.abs(Math.sin((t / CHEER_MS) * 2 * Math.PI)) : 0;
  }
}
/** Sein Freudenhüpfer in dieser Ansicht (Ton und Bild lesen dasselbe) */
export const cheer = new PunktCheer();

/**
 * Tagsüber nach dem Öffnen (Nachtrag zu #96): Pünktchen sitzt auf seinem warmen Stein links neben dem Kachelofen-Bett,
 * ruhig, mit offenen Augen, seine fünf Punkte glimmen weich (`PUNKT_FINE`), und schaut zur Figur; seit #125 Aufgabe 5
 * als Hüter am Bett größer (`KEEPER`), und er freut sich über jedes neue Wesen (`cheer`). Ist sie in den Stein
 * gelaufen, leuchten seine Punkte über dem Rücken nacheinander auf (`greetedAt`, `litDots`). Schläft die Figur,
 * liegt er dort zur guten Nacht eingerollt (mitwachsen-lava-nacht-look.ts), sonst ist er nicht da. Leer ohne Lava-Welt
 * oder bevor das Lavator mit ihm aufging
 */
export function dayBodies(state: State, world: World, at: RideAt): RideBody[] {
  const bed = world.homes.lava?.bed;
  if (!bed || state.sleeping || !punktHome(state.packs)) return [];
  // #255 X4e: wartet er an der wachen Ofenklappe der Glutküche (nur mit `GLUTKUECHE_LIVE`), ist er nicht am Bett
  if (punktAnDerKlappe(state.packs, state.age)) return [];
  const [x, y] = yardOf(bed).warm;
  if (world.cell(x, y).deco !== 'warmstone') return [];
  const z = world.cell(x, y).h + ON_STONE + cheer.hop(at.now, at.reduced);
  const dir = dirTo(state.player.x - x, state.player.y - y);
  const since = greetedAt(state.tick);
  const lit = since === undefined ? [] : litDots(x, y, z, dir, state.tick - since + at.frac, at.reduced, KEEPER);
  return [{ id: 'lava:punkt:tag', key: 'lava:punkt:tag', x, y, z, dir, parts: KEEPER_PARTS, foot: 0 }, ...lit];
}

/** Seine Antwort am warmen Stein (Ereignis `punkt`): „tschipp“, dann seine fünf Töne aufwärts, je ein Punkt */
export const dayScore = (): Scored[] => [...tschipp(), ...five(0.2)];

/**
 * Die Plattenreihe am Vorfeld: so viele dunkle Basaltplatten, wie liegen (von vorn bis an die Torplatte), zwischen zwei
 * Platten eine schmale, gedämpft glimmende Fuge; liegt nur auf dem Boden (`foot` 0), bleibt nach dem Öffnen
 */
function plates(state: State, world: World, h: H): RideBody[] {
  const laid = plattenOf(state.packs);
  const g = world.gates.get(GATE);
  if (!laid || !g) return [];
  const row = rowAt(world);
  const dir = dirTo(g.out[0], g.out[1]);
  const out: RideBody[] = [];
  for (let k = 1; k <= laid; k++) {
    const [x, y] = row[ROW - k]!;
    out.push({ id: `lava:platte:${k}`, key: 'lava:platte', x, y, z: h(x, y), dir, parts: PLATE_PARTS, foot: 0 });
    if (k === 1) continue;
    const [px, py] = row[ROW - k + 1]!;
    const [mx, my] = [(x + px) / 2, (y + py) / 2];
    out.push({ id: `lava:fuge:${k}`, key: 'lava:fuge', x: mx, y: my, z: h(x, y), dir, parts: SEAM_PARTS, foot: 0 });
  }
  return out;
}
