// Bild und Ton von Pünktchen, dem Salamander der Lava-Welt (Welt-Paket der Lava-Welt, Haken `View2D.bodies`,
// `heraldFx`, `lacks` und `ajar`), gleich für 2D und 3D – rein, ohne DOM und Three.js. Aufgabe 5 des Plans
// docs/games/lavawelt.md (#96). Körper: der warme Stein neben dem Bett, an dem er sitzt (flach, dunkel, warmer Rand;
// der Stein ist Sitz, keine Glut, das Bett glüht nie); in der Nacht, in der er fällig wird, leuchten darauf fünf
// Pünktchen nacheinander auf (je `DOT_TICKS`, bei reduzierter Bewegung alle zugleich) und glimmen ruhig weiter; bei
// „Komm mit“ (und wenn er wartend leise ruft) leuchten seine Punkte eins bis fünf über dem Rücken auf; im Flug mit Glitzi
// sitzt er vorn auf dessen Hals (`pillion`, Glitzi gibt den Platz, worlds/wolken/mitwachsen-flight-look.ts); die
// Plattenreihe am Vorfeld des Lavators: dunkle Basaltplatten, die Glut nur gedämpft in den Fugen, nie unter dem Fuß
// (sie bleibt nach dem Öffnen als Weg). Töne in der C-Pentatonik, nichts lauter als die Tiere: „tschipp“, fünf Töne
// aufwärts, leises „Zzz“, ein weiches Klopfen, je Platte ein leises aufsteigendes „blubb“ (jede zweite mit einem weißen
// Dampfwölkchen), an der Kaskade vier weiche „tsss“ mit tiefem Ton und der Akkord beim Öffnen. Kein Rot, kein Feuer,
// keine Funken: Was aufstiebt, ist weißer Dampf oder das Glitzern der Lava-Welt in Weiß, Vanille und Honig. Was dem Lavator fehlt (`lacks`): die erste noch nicht getroffene Art (alle offenen Welten samt
// Wolken), dann Pünktchen selbst, bis er bereit ist und die Reihe liegt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Pünktchen)

import { DIRS, type Dir } from '../../../../lib/games/front';
import { keyInPlay, type GateId, type SpeciesId } from '../../../../data/games/mitwachsen';
import {
  DOTS_F,
  DOT_PARTS,
  DOT_SIZE,
  DOT_Z,
  PLATE_PARTS,
  PUNKT_FINE,
  SEAM_PARTS,
  STONE_PARTS,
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
import {
  CALL_EVERY,
  GATE,
  KOMM_FOR,
  PUNKT,
  atApron,
  greetedAt,
  punktHome,
  punktReady,
  rowAt,
  stoneOf,
} from './mitwachsen-puenktchen';
import { yardOf } from './mitwachsen-lava';

/** In der Nacht leuchtet je so viele Takte (0,5 s) ein Pünktchen mehr auf dem Stein auf */
export const DOT_TICKS = 5;
/** „Komm mit“: je so viele Takte (0,3 s) ein Punkt mehr über seinem Rücken, `KOMM_FOR` Takte (3 s) leuchten sie */
export const KOMM_TICKS = 3;
/** Weißer Dampf (Plattenreihe, Kaskade): nie grau, nie Rauch */
const STEAM = ['#ffffff', '#f6f6f2'] as const;
/**
 * Glitzern bei „Komm mit“ und beim Öffnen: das der Lava-Welt (Weiß, Vanille, Honig wie an den Brücken), kein Orange,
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
const blubb = (n: number): Scored => [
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
 * die Pünktchen auf dem Stein), zieht an ein anderes Bett (`nap`) oder schnarcht (`snore`: Zzz), „Komm mit“ (`wake`:
 * tschipp, fünf Töne aufwärts, Hüpfer, Glitzern in Weiß, Vanille und Honig), ruft leise oder tauscht den Platz (`call`), ist
 * am Vorfeld bzw. neben der Torplatte (`arrive`: Hüpfer, Herz), klopft (`tap`), eine Platte legt sich (`plate`), die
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
    case 'wake':
      return { score: [...tschipp(), ...five(0.2)], who: e.id, burst: GLITTER };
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
 * Körper je Bild: der warme Stein am Bett (solange Pünktchen fällig oder bereit ist), nachts die fünf Pünktchen darauf,
 * bei „Komm mit“ seine Punkte über dem Rücken, im Flug mit Glitzi Pünktchen auf dessen Hals, die Plattenreihe
 */
export function punktBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const h = groundOf(world, state);
  const p = punktOf(state.packs);
  const out: RideBody[] = [...plates(state, world, h)];
  if (!p || p.stage === 'offen' || state.openGates.includes(GATE)) return out;
  const bett = punktBett(state.packs);
  const stone = bett && stoneOf(world, bett);
  if (stone) {
    const [x, y] = stone;
    out.push({ id: 'lava:stein', key: 'lava:stein', x, y, z: h(x, y), dir: 's', parts: STONE_PARTS, foot: 0 });
    if (state.sleeping && p.stage === 'faellig') out.push(...nightDots(state, stone, h(x, y), at));
  }
  if (state.ride?.id === 'wolken' && punktReady(state.packs))
    out.push({
      id: 'lava:punkt:hals',
      key: 'lava:punkt:hals',
      x: 0,
      y: 0,
      z: 0,
      dir: 's',
      parts: PUNKT_FINE,
      pillion: true,
    });
  out.push(...kommMit(state, world, h, at));
  return out;
}

/** Nachts auf dem Stein: fünf Pünktchen nebeneinander, je `DOT_TICKS` eins mehr (reduzierte Bewegung: alle zugleich) */
function nightDots(state: State, [x, y]: readonly [number, number], z: number, at: RideAt): RideBody[] {
  const t = state.tick - state.sleptAt + at.frac;
  const lit = at.reduced ? 5 : Math.max(0, Math.min(5, Math.floor(t / DOT_TICKS) + 1));
  return Array.from({ length: lit }, (_, i): RideBody => ({
    id: `lava:pünktchen:${i}`,
    key: 'lava:punkt',
    x: x + (i - 2) * 0.13,
    y: y + (i % 2 ? 0.08 : -0.04),
    z: z + 0.1,
    dir: 's',
    parts: DOT_PARTS,
    foot: 0,
  }));
}

/**
 * „Komm mit“ (und sein leiser Ruf beim Warten am Stein): Seine fünf Punkte leuchten über dem Rücken nacheinander auf, je
 * `KOMM_TICKS` einer mehr, `KOMM_FOR` Takte lang (reduzierte Bewegung: alle zugleich); nicht am Vorfeld, dort klopft er
 */
function kommMit(state: State, world: World, h: H, at: RideAt): RideBody[] {
  const d = state.animals.find((a) => a.id === PUNKT);
  if (!d || d.nap || d.rest <= 0 || d.rest > CALL_EVERY || atApron(state, world)) return [];
  return litDots(d.x, d.y, h(d.x, d.y), d.dir, CALL_EVERY - d.rest + at.frac, at.reduced);
}

/**
 * Seine Punkte über dem Rücken, die nacheinander aufleuchten: `t` Takte, nachdem es begann, je `KOMM_TICKS` einer mehr,
 * `KOMM_FOR` Takte lang (reduzierte Bewegung: alle zugleich); Pünktchen steht auf (x, y) in der Höhe `z`, schaut nach `dir`
 */
function litDots(x: number, y: number, z: number, dir: Dir, t: number, reduced: boolean): RideBody[] {
  if (t < 0 || t >= KOMM_FOR) return [];
  const lit = reduced ? 5 : Math.max(0, Math.min(5, Math.floor(t / KOMM_TICKS) + 1));
  const [fx, fy] = DIRS[dir];
  return DOTS_F.slice(0, lit).map((f, i): RideBody => ({
    id: `lava:punkt:${i}`,
    key: 'lava:punkt',
    x: x + fx * (f + DOT_SIZE / 2),
    y: y + fy * (f + DOT_SIZE / 2),
    z: z + DOT_Z + 0.01,
    dir,
    parts: DOT_PARTS,
    foot: 0,
  }));
}

/** Wie hoch Pünktchen auf seinem warmen Stein sitzt (über dem Boden: so hoch ist der Stein, wie zur guten Nacht) */
export const ON_STONE = 0.2;

/**
 * Tagsüber nach dem Öffnen (Nachtrag zu #96): Pünktchen sitzt auf seinem warmen Stein links neben dem Kachelofen-Bett,
 * ruhig, mit offenen Augen, seine fünf Punkte glimmen weich (`PUNKT_FINE`), und schaut zur Figur. Ist sie in den Stein
 * gelaufen, leuchten seine Punkte über dem Rücken nacheinander auf (`greetedAt`, wie bei „Komm mit“). Schläft die Figur,
 * liegt er dort zur guten Nacht eingerollt (mitwachsen-lava-nacht-look.ts), sonst ist er nicht da. Leer ohne Lava-Welt
 * oder bevor das Lavator mit ihm aufging
 */
export function dayBodies(state: State, world: World, at: RideAt): RideBody[] {
  const bed = world.homes.lava?.bed;
  if (!bed || state.sleeping || !punktHome(state.packs)) return [];
  const [x, y] = yardOf(bed).warm;
  if (world.cell(x, y).deco !== 'warmstone') return [];
  const z = world.cell(x, y).h + ON_STONE;
  const dir = dirTo(state.player.x - x, state.player.y - y);
  const since = greetedAt(state.tick);
  const lit = since === undefined ? [] : litDots(x, y, z, dir, state.tick - since + at.frac, at.reduced);
  return [{ id: 'lava:punkt:tag', key: 'lava:punkt:tag', x, y, z, dir, parts: PUNKT_FINE, foot: 0 }, ...lit];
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
