// Bild und Ton, wenn der Maulwurf den Glitzergang gräbt (Rückmeldung zur Höhle, Schritt 17), gleich für 2D und 3D (Haken
// `View2D.bodies` und `heraldFx`) – rein, ohne DOM und Three.js. Die Erdwelle ist ein kleiner Erdhügel mit zwei
// Kristallkrümeln, der einmal die künftige Runde entlangläuft, vom Grubenhalt bis zurück zum Halt (unter dem Fels des
// Gangs auf seiner Oberkante); er glimmt ein wenig (`beacon`: kleines Loch der Dunkelmaske mitten auf ihm, ohne
// Grenze der Entfernung zur Figur), damit man ihn im Dunkel sieht. Er startet und endet langsam (am Halt, wo das Kind
// zusieht) und ist in der Mitte der Runde schnell (`moundAt`); hinter ihm bleibt Stück für Stück liegen, was er baut
// (`laidBodies`, Issue 14): auf der offenen Strecke das schmale Gleis auf frischer Erde, seit #175 Aufgabe D3 genau so
// fein im Bogen, wie es danach liegt (`plannedBent`), auf dem Fels des Gangs Glitzerkrümel, bis zum Augenblick `pop`,
// dann liegt das echte Gleis in der Welt (ohne Sprung: dieselben Quader, nur das Erdbett fällt weg). Bei
// reduzierter Bewegung steht er in drei festen Bildern, statt zu gleiten. Töne, alle in der C-Pentatonik und über C5:
// Der Maulwurf klopft dreimal leise, die Erde brummelt dreimal weich hinab, der Gang geht auf und seine Klingeltore singen
// hinauf wie beim Durchfahren, Funkel kommt an seinem Halt an (sein Signal abwärts). Funkel rollt dabei aus dem Gang an
// den Halt (`funkelAt` in mitwachsen-funkel-look.ts).
// Spezifikation: docs/specs/mitwachsen.md („Die Grubenbahn Funkel“, Der Maulwurf gräbt)

import type { Point } from '../../../../data/games/mitwachsen';
import {
  BED_H,
  BED_PART,
  CRUMB_PARTS,
  DIG,
  DIG_CRUMBS,
  DIG_SEEN,
  MOUND_PARTS,
} from '../../../../data/games/worlds/grube/mitwachsen-dig-model';
import type { Part } from '../../../../lib/games/front';
import type { HeraldEvent } from '../../mitwachsen-herald';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { RULE_TICK_MS } from '../../mitwachsen-turn-pace';
import type { Scored } from '../../sfx';
import { SEAT, laneOf, plannedBent } from './mitwachsen-funkel';
import { fineLocals, type Local } from './mitwachsen-funkel-look';
import { gateScore } from './mitwachsen-gang-look';
import { digAt } from './mitwachsen-dig';

/** Kennung des Erdhügels der Erdwelle (ein Körper, nie antippbar: Antippen trifft nur `ride:`) */
export const MOUND_ID = 'grube-erde';
/** Feste Bilder der Erdwelle bei reduzierter Bewegung */
export const MOUND_STAGES = 3;

/** Kennung dessen, was der Erdhügel liegen lässt (Gleis auf frischer Erde, Glitzerkrümel; nie antippbar) */
export const LAID_ID = 'grube-bau';

/** Langsam los, in der Mitte schnell, langsam an (kubisch): Anfang und Ende der Runde liegen am Halt, dort sieht das Kind zu */
const ease = (f: number) => (f < 0.5 ? 4 * f * f * f : 1 - (2 - 2 * f) ** 3 / 2);

/**
 * Wo die Erdwelle bei Fortschritt `w` (0 … 1) des Grabens auf der künftigen Runde der Länge `n` ist, als Index (vom
 * ersten Feld des Halts an); undefined vor und nach ihr. Sie startet und endet langsam und ist in der Mitte schnell
 * (`ease`). Bei reduzierter Bewegung die Mitte einer von drei Stufen
 */
export function moundAt(w: number, n: number, reduced: boolean): number | undefined {
  const [from, to] = DIG.wave;
  if (w < from || w >= to || n < 2) return undefined;
  const f = (w - from) / (to - from);
  if (!reduced) return ease(f) * n;
  const k = Math.min(MOUND_STAGES - 1, Math.floor(f * MOUND_STAGES));
  return ((k + 0.5) / MOUND_STAGES) * n;
}

/** Ein Stück Gleis, das der Erdhügel liegen lässt: Feld, wann er es erreicht (Index der künftigen Runde), Modell */
type LaidRail = { at: Point; order: number; key: string; parts: readonly Part[] };

/**
 * Ein glattes Stück des feinen Gleises im Feld als Teil eines Körpers in der Mitte des Felds (Blick nach vorn, `s`: vorn
 * ist +y, rechts −x), auf dem Bett; sein Band mit (Ecken vorn, rechts, unten relativ zum Teil)
 */
const asPart = ([x, y, z, w, d, h, side, top, fine, band]: Local): Part => [
  y - 0.5,
  0.5 - x - w,
  z + BED_H,
  d,
  w,
  h,
  side,
  top,
  undefined,
  fine,
  {
    h: band.h,
    pts: band.pts.flatMap((_, i, p) => (i % 3 ? [] : [p[i + 1]!, w - p[i]!, p[i + 2]!])),
    ...(band.caps && { caps: band.caps }),
  },
];

/** Modell eines Stücks: ein Bett frischer Erde, darauf genau die Quader des feinen Gleises, das danach dort liegt */
export const laidParts = (fine: Parameters<typeof fineLocals>[0]): readonly Part[] => [
  BED_PART,
  ...fineLocals(fine).map(asPart),
];

let plansMade = 0;
const laidRails = new WeakMap<World, readonly LaidRail[]>();
/**
 * Die Stücke Gleis, die der Erdhügel liegen lässt (#175 Aufgabe D3): je Feld des Gleises, wie es nach dem Graben auf dem
 * Bogen liegt (`plannedBent`), auf offenem Boden (auf dem Fels des Gangs liegen Krümel), mit genau seinen feinen
 * Quadern. Wann der Hügel ein Feld erreicht (`order`): der Index des nächsten Felds der künftigen Runde (`lane`, ab dem
 * ersten Feld des Halts), gesucht nah an der Stelle, die dem Feld auf dem Bogen entspricht. `key` je Feld und Welt: Das
 * gibt es einmal je Spielstand (der Gang wird nur einmal gegraben). Je Welt einmal
 */
export function laidRailsOf(world: World, lane: readonly Point[]): readonly LaidRail[] {
  const known = laidRails.get(world);
  if (known) return known;
  const plan = plannedBent(world);
  const n = lane.length;
  const serial = ++plansMade;
  const out: LaidRail[] = [];
  plan.forEach(({ at, fine }, i) => {
    const c = world.cell(...at);
    if (!fine.length || c.solid || c.lane?.part === 'gang') return;
    // die Treppe vom Sitz an (wie `bendLoop` sie bekommt): Index g dort ist Index (g + SEAT) mod n der Runde
    const g0 = Math.round((i * n) / plan.length);
    let best = g0;
    let far = Infinity;
    for (let g = Math.max(0, g0 - SEARCH_NEAR); g <= Math.min(n, g0 + SEARCH_NEAR); g++) {
      const q = lane[(g + SEAT) % n]!;
      const d = (q[0] - at[0]) ** 2 + (q[1] - at[1]) ** 2 + Math.abs(g - g0) * 1e-3;
      if (d < far) [far, best] = [d, g];
    }
    out.push({ at, order: (best + SEAT) % n, key: `${LAID_ID}:${serial}:${i}`, parts: laidParts(fine) });
  });
  laidRails.set(world, out);
  return out;
}
/** So weit (Felder der Runde) sucht `laidRailsOf` um die entsprechende Stelle nach dem nächsten Feld der Runde */
const SEARCH_NEAR = 8;

/**
 * Was der Erdhügel hinter sich liegen lässt, wenn er `upto` Felder der künftigen Runde `lane` geschafft hat: auf der
 * offenen Strecke das Gleis, genau wie es danach auf dem Bogen liegt, auf frischer Erde (`laidRailsOf`), auf dem Fels des
 * Gangs auf jedem zweiten Feld Glitzerkrümel (dort geht erst zum Augenblick `pop` der Gang auf). Nur, was höchstens
 * `DIG_SEEN` Felder von der Figur liegt
 */
export function laidBodies(world: World, lane: readonly Point[], upto: number, player: State['player']): RideBody[] {
  const out: RideBody[] = [];
  const seen = ([x, y]: Point) => Math.max(Math.abs(x - player.x), Math.abs(y - player.y)) <= DIG_SEEN;
  const flat = (id: string, [x, y]: Point) => ({ id, x, y, z: world.cell(x, y).h, dir: 's' as const, foot: 0 }); // liegt flach: kein Fleck
  for (let k = 0; k < Math.min(lane.length, Math.floor(upto)); k++) {
    const p = lane[k]!;
    if (k % 2 === 0 && seen(p) && world.cell(...p).lane?.part === 'gang')
      out.push({ ...flat(`${LAID_ID}:kruemel:${k}`, p), key: `${LAID_ID}:kruemel`, parts: CRUMB_PARTS });
  }
  laidRailsOf(world, lane).forEach((r, i) => {
    if (r.order < upto && seen(r.at)) out.push({ ...flat(`${LAID_ID}:gleis:${i}`, r.at), key: r.key, parts: r.parts });
  });
  return out;
}

/**
 * Körper je Bild, solange gegraben wird, bis zum Augenblick `pop` (dann liegt das echte Gleis in der Welt): der Erdhügel
 * der Erdwelle auf der künftigen Runde und, was er hinter sich liegen lässt; nach der Welle liegt alles. Solange der
 * Maulwurf vorher klopft, nichts
 */
export function digBodies(state: State, world: World, at: Pick<RideAt, 'frac' | 'reduced'>): readonly RideBody[] {
  const w = digAt(state, at.frac);
  if (w === undefined || w >= DIG.pop || state.dig?.laid) return [];
  const lane = laneOf(world);
  // das Gleis nach dem Graben schon rechnen, solange der Maulwurf klopft (einmal je Welt, gut 20 ms): nicht erst, wenn
  // der Hügel losläuft
  if (w < DIG.wave[0]) {
    laidRailsOf(world, lane);
    return [];
  }
  const i = moundAt(w, lane.length, at.reduced);
  const laid = laidBodies(world, lane, i ?? lane.length, state.player);
  if (i === undefined) return laid;
  const [a, b] = [lane[Math.floor(i) % lane.length]!, lane[(Math.floor(i) + 1) % lane.length]!];
  const f = i - Math.floor(i);
  const [ha, hb] = [world.cell(...a).h, world.cell(...b).h];
  return [
    {
      id: MOUND_ID,
      key: MOUND_ID,
      x: a[0] + (b[0] - a[0]) * f,
      y: a[1] + (b[1] - a[1]) * f,
      z: Math.max(ha, hb),
      dir: 's',
      parts: MOUND_PARTS,
      beacon: true, // die Kristallkrümel glimmen: ein kleines Loch der Dunkelmaske mitten auf ihm, wie weit die Figur auch weg ist
    },
    ...laid,
  ];
}

/** Sekunden ab dem Beginn des Grabens bis zu einem seiner Augenblicke (`DIG`) */
const sec = (beat: number) => (beat * DIG.ticks * RULE_TICK_MS) / 1000;
const [C5, D5, E5, A5] = [523.25, 587.33, 659.25, 880];

/**
 * Töne des ganzen Grabens, eingeplant, wenn der Maulwurf zu klopfen beginnt: dreimal leise „tapp“ (A5), dreimal weich
 * brummelt die Erde hinab, während die Welle läuft (E5, D5, C5), zum Augenblick `pop` singen die Klingeltore hinauf
 * (D5 E5 G5 A5 C6 mit Nachhall, wie beim Durchfahren), am Ende kommt Funkel an (A5 → D5). Alles höchstens 0,05 laut
 */
export function digScore(): Scored[] {
  const [w0, w1] = DIG.wave;
  const tap = (at: number): Scored => [A5, 0.06, 'triangle', 0.045, 1, at];
  const hum = (f: number, at: number): Scored => [f, 0.3, 'sine', 0.035, 1, at];
  return [
    ...Array.from({ length: DIG.taps }, (_, i) => tap(0.05 + i * 0.22)),
    ...[E5, D5, C5].map((f, k) => hum(f, sec(w0 + (k * (w1 - w0)) / 3))),
    ...gateScore(true).map(([f, len, wave, gain, slide, at]): Scored => [f, len, wave, gain, slide, at + sec(DIG.pop)]),
    [A5, 0.14, 'triangle', 0.05, 1, sec(DIG.roll[1])],
    [D5, 0.3, 'triangle', 0.05, 1, sec(DIG.roll[1]) + 0.16],
  ];
}

/**
 * Bild und Ton zu einem Ereignis des Maulwurfs (eines anderen Boten, Tok: undefined): Er beginnt zu graben (alle Töne
 * des Grabens, er hüpft, Erdkrümel stieben), der Gang ist gegraben (Erdkrümel und Glitzern am Halt; die Töne laufen
 * schon), Funkel ist angekommen (still, sein Signal ist eingeplant)
 */
export function digFx(e: HeraldEvent): RideFx | undefined {
  switch (e.what) {
    case 'dig':
      return { score: digScore(), who: e.id, burst: DIG_CRUMBS };
    case 'dug':
      return { score: [], burst: DIG_CRUMBS };
    case 'rolled':
      return { score: [] };
    default:
      return undefined;
  }
}
