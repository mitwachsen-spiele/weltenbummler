// Der Stapftopf im Bild und im Ton (#96, Aufgabe 7, mitwachsen-topf.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Basaltkreis am Halt: ein dunkler Ring auf dem Boden. Zahlensteine: runde, dunkle Basaltsteine mit ihrer
// Ziffer obenauf in Vanille (nie Orange: Begehbares glüht nie offen); auf dem gewählten liegt ein kleiner heller Punkt.
// Der Topf (Modell in src/data/games/worlds/lava/mitwachsen-topf-model.ts) steht auf dem Kreis, bis zur ersten Fahrt mit
// goldenem Rand, und stapft mit der Figur und Glitzi auf dem Deckelknauf (`spare`, `RideSpec.perch`) um den See: die
// Beine paarweise im Schritt, er schaukelt leicht (in 3D seitlich, in 2D auf und ab). An jedem Höhepunkt 1 bis 3 wird
// er langsamer und steht kurz (nur im Bild, `dwell`; die Regeln fahren gleichmäßig), über ihm leuchtet die Ziffer, aus
// der Tülle steigen so viele weiße Dampfringe: 1 am See mit einer großen Blase („blobb“), 2 an den Geysiren (er pfeift
// mit), 3 am Nordufer, und der Kochtopfberg pustet hinter der Klippe zurück. Dazwischen pustet er unterwegs alle `PUFF`
// Felder einen kleinen Ring aus der Tülle, er ist ja ein Kessel. Bei reduzierter Bewegung steht er in
// festen Bildern (alle `JUMP` Felder) ohne Ringe, Schritt und Schaukeln, die Ziffer zeigt er trotzdem; bei „Kamera
// bewegen: aus“ (`RideAt.calm`) steht still, was nur Bild ist (Schaukeln). Töne in der C-Pentatonik, leise: die
// Kesselpfeife G5 → C6 mit „pfff“ auf G6, „tapp, tapp“ beim Stapfen, „Puh“ am Ende. Kein Rot, kein Feuer, kein Rauch.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Stapftopf)

import { SOFT, rollAt } from '../../../../lib/games/track';
import type { Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import {
  KNOB_Z,
  SPOUT,
  TOPF_SPARE,
  bubbleParts,
  digitParts,
  ringParts,
  topfParts,
} from '../../../../data/games/worlds/lava/mitwachsen-topf-model';
import { DIGITS } from '../../../../data/games/mitwachsen-digits';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { shownPos } from '../../../../lib/games/glide-clock';
import { lapsIn, type RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { TOPF, TOPF_SPEC, lavaField, marksOf, stonesIn, topfRoute } from './mitwachsen-topf';

/** Kennung des Körpers (`ride:` trifft das Antippen) */
export const TOPF_ID = `ride:${TOPF}`;
/** Bei reduzierter Bewegung springt er alle so viele Felder weiter */
export const JUMP = 8;
/** Über so viele Felder vor und nach einem Höhepunkt wird er im Bild langsamer und wieder schneller (`dwell`) */
export const DWELL = 3;
/** So viele Felder nach einem Höhepunkt leuchtet seine Ziffer, steigen die Ringe */
export const SHOW = 8;
/** Unterwegs steigt zwischen den Höhepunkten alle so viele Felder ein kleiner weißer Ring aus der Tülle … */
export const PUFF = 7;
/** … über so viele Felder, dann ist er verweht */
const PUFF_LEN = 3;
/** Springt der Fortschritt zwischen zwei Aufrufen von `TopfFx.ambient` weiter (Pause, Menü), bleibt er still */
export const SKIP = 2;
/** Er schaukelt so weit seitlich (3D, Bogenmaß) bzw. hüpft so hoch (Felder) je Schritt */
const ROCK = 0.06,
  HOP = 0.03;

const memo = new Map<string, readonly Part[]>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

// ---------- Basaltkreis und Zahlensteine ----------

type Pair = readonly [string, string];
const q = (x: number, y: number, z: number, w: number, d: number, h: number, [s, t]: Pair): Box => [
  x,
  y,
  z,
  w,
  d,
  h,
  s,
  t,
];

/** Basaltkreis: ein flacher dunkler Ring, innen eine Spur heller (hier hält der Topf) */
export function stopBoxes(h: number, x: number, y: number): Box[] {
  return [
    q(x + 0.2, y + 0.2, h, 0.6, 0.6, 0.012, [C.stop[1], C.stop[1]]),
    q(x + 0.08, y + 0.08, h, 0.84, 0.12, 0.05, C.stop),
    q(x + 0.08, y + 0.8, h, 0.84, 0.12, 0.05, C.stop),
    q(x + 0.08, y + 0.2, h, 0.12, 0.6, 0.05, C.stop),
    q(x + 0.8, y + 0.2, h, 0.12, 0.6, 0.05, C.stop),
  ];
}

/** Größe eines Pixels der Ziffer auf einem Zahlenstein */
const PX = 0.07;
/** Zahlenstein: ein runder, flacher Basaltstein, obenauf seine Ziffer in Vanille (flach, nie glühend) */
export function stoneBoxes(h: number, x: number, y: number, n: number): Box[] {
  const top = h + 0.14;
  return [
    q(x + 0.2, y + 0.2, h, 0.6, 0.6, 0.08, C.stop),
    q(x + 0.26, y + 0.26, h + 0.08, 0.48, 0.48, 0.06, C.stop),
    ...(DIGITS[n] ?? []).flatMap((line, row) =>
      [...line].flatMap((ch, col) =>
        ch === '#' ? [q(x + 0.395 + col * PX, y + 0.325 + row * PX, top, PX, PX, 0.012, [C.digit, C.digit])] : [],
      ),
    ),
  ];
}

/** Basaltkreis und Zahlensteine für die Ansichten */
export const topfDeco: DrawDeco = (_world, c, x, y) =>
  c.deco === 'potstop' ? stopBoxes(c.h, x, y) : stoneBoxes(c.h, x, y, c.note ?? 1);

// ---------- Lauf ----------

/**
 * Fortschritt im Bild zum Fortschritt `p` der Regeln: An jedem Höhepunkt `m` (± `DWELL` Felder) wird der Topf weich
 * langsamer, steht genau dort einen Augenblick (Tempo 0) und holt danach auf; außerhalb gleich `p`. Steigt nie ab
 * (Tempo 0 … gut 1,5), an den Rändern des Bereichs stetig (Tempo 1)
 */
export function dwell(p: number, marks: readonly number[]): number {
  for (const m of marks) {
    const x = p - m;
    if (Math.abs(x) >= DWELL) continue;
    const a = (Math.PI * x) / DWELL;
    return p - (DWELL / (2 * Math.PI)) * Math.sin(a) - (DWELL / (4 * Math.PI)) * Math.sin(2 * a);
  }
  return p;
}

/**
 * Punkt bei Fortschritt `p` auf der Runde (sie schließt sich am Kreis): glatt durch die Felder mit stufenlosem Kurs
 * (`rollAt`); `glide` false (am Halt ohne Fahrt, reduzierte Bewegung): von Feld zu Feld, ohne Kurs. Höhe linear
 */
function along(path: readonly Point[], p: number, world: World, glide: boolean) {
  const n = path.length - 1;
  const at = (i: number) => path[Math.max(0, Math.min(n, Math.floor(i)))]!;
  const [a, b] = [at(p), at(p + 1)];
  const z = world.cell(...a).h + (world.cell(...b).h - world.cell(...a).h) * (p - Math.floor(p));
  const r = rollAt(path, p, glide ? { loop: true, width: SOFT } : { loop: true, reduced: true });
  return { x: r.x, y: r.y, z, dir: r.dir, ...(glide && r.yaw !== undefined && { yaw: r.yaw }) };
}

/** Welcher Höhepunkt (1 bis 3) gerade läuft und wie weit (0 … 1); undefined dazwischen */
export function markAt(p: number, marks: readonly number[]): { n: number; t: number } | undefined {
  const i = marks.findIndex((m) => p >= m && p < m + SHOW);
  return i < 0 ? undefined : { n: i + 1, t: (p - marks[i]!) / SHOW };
}

/** Dampfringe: `n` Ringe, nacheinander aus der Tülle, steigen auf, werden größer und blasser (`t` 0 … 1 des Höhepunkts) */
function rings(id: string, n: number, t: number, base: { x: number; y: number; z: number }): RideBody[] {
  const out: RideBody[] = [];
  for (let j = 0; j < n; j++) {
    const age = t * 1.6 - j * 0.28;
    if (age <= 0 || age >= 1) continue;
    const k = Math.round((0.5 + age) * 4) / 4; // wenige feste Größen (die 3D-Ansicht hält jede Form)
    out.push({
      id: `${id}:${j}`,
      key: `topf:ring:${k}`,
      x: base.x,
      y: base.y,
      z: base.z + age * 1.4,
      dir: 's',
      parts: model(`ring:${k}`, () => ringParts(k)),
      sheer: true,
      foot: 0,
      aloft: true,
    });
  }
  return out;
}

/**
 * Die Tülle des Topfs bei `spot`: `SPOUT.f` vor seiner Mitte in Fahrtrichtung (stufenloser Kurs `yaw`, ohne ihn die
 * Blickrichtung `dir`), auf Höhe `SPOUT.z` – dort kommen die Dampfringe heraus, nicht aus dem Topf mit Figur und Glitzi
 */
export function spoutAt(spot: { x: number; y: number; z: number; dir: Dir; yaw?: number }) {
  const [dx, dy] = spot.yaw === undefined ? DIRS[spot.dir] : [Math.cos(spot.yaw), Math.sin(spot.yaw)];
  return { x: spot.x + dx * SPOUT.f, y: spot.y + dy * SPOUT.f, z: spot.z + SPOUT.z };
}

/**
 * Zwischen den Höhepunkten: alle `PUFF` Felder (ab dem ersten Ring hinter dem Kreis) steigt ein kleiner Ring aus der
 * Tülle, über `PUFF_LEN` Felder; keiner, dessen Weg in das Fenster eines Höhepunkts reicht (dort pustet der Höhepunkt)
 */
export function hauch(p: number, marks: readonly number[]): number | undefined {
  const p0 = Math.floor(p / PUFF) * PUFF;
  if (p0 < PUFF || p - p0 >= PUFF_LEN) return undefined;
  return marks.some((m) => m < p0 + PUFF_LEN && p0 < m + SHOW) ? undefined : (p - p0) / PUFF_LEN;
}

/** Bild an einem Höhepunkt: Ziffer über dem Topf, Ringe aus der Tülle, die Blase im See (1), der Berg pustet zurück (3) */
function highlight(
  world: World,
  spot: { x: number; y: number; z: number; dir: Dir; yaw?: number },
  m: { n: number; t: number },
  at: RideAt,
) {
  const out: RideBody[] = [
    {
      id: 'topf:ziffer',
      key: `topf:ziffer:${m.n}`,
      x: spot.x,
      y: spot.y,
      z: spot.z + KNOB_Z + 0.6,
      dir: 's',
      parts: model(`ziffer:${m.n}`, () => digitParts(m.n)),
      foot: 0,
      aloft: true,
    },
  ];
  if (at.reduced) return out;
  out.push(...rings('topf:dampf', m.n, m.t, spoutAt(spot)));
  const field = lavaField(world);
  if (m.n === 1 && field) {
    const [x, y] = field(...LAVA.topf.bubble);
    const k = Math.round(Math.sin(Math.min(1, m.t * 1.5) * Math.PI) * 4) / 4;
    if (k > 0)
      out.push({
        id: 'topf:blase',
        key: `topf:blase:${k}`,
        x,
        y,
        z: world.cell(x, y).h + 0.6,
        dir: 's',
        parts: model(`blase:${k}`, () => bubbleParts(k)),
        foot: 0,
      });
  }
  if (m.n === 3 && field && m.t > 0.35) {
    const [x, y] = field(...LAVA.topf.answer);
    out.push(...rings('topf:berg', 1, (m.t - 0.35) / 0.65, { x, y, z: world.cell(x, y).h + 1 }));
  }
  return out;
}

/** Fortschritt der Fahrt im Bild (zwischen den Takten weiter; bei reduzierter Bewegung in Sprüngen), am Kreis 0 */
function progressOf(ride: Ride | undefined, len: number, at: RideAt): number {
  if (!ride) return 0;
  const p = ride.phase === 'go' ? shownPos(ride, at) : ride.pos;
  return at.reduced && p < len ? Math.floor(ride.pos / JUMP) * JUMP : p;
}

/**
 * Der Topf bei Fortschritt `p`: Lage (an den Höhepunkten verweilend), Schritt der Beine und Schaukeln nur unterwegs,
 * goldener Rand bis zur ersten Fahrt (nur solange das Kind einsteigen kann), Figur und Glitzis Platz (`spare`) nur mit ihr
 */
function potBody(state: State, world: World, r: RideRoute, ride: Ride | undefined, p: number, at: RideAt): RideBody {
  const shown = ride && !at.reduced ? dwell(p, marksOf(world)) : p;
  const spot = along(r.path, shown, world, !at.reduced && !!ride);
  const moving = ride?.phase === 'go' && !at.reduced;
  const sway = moving && !at.calm ? Math.sin(shown * Math.PI) : 0;
  const look = {
    step: moving ? 1 + (Math.floor(shown * 2) % 2) : 0,
    gold: !ride && !state.ride && !ridden(state.packs, TOPF) && !state.dozing?.includes(TOPF),
    rider: !!ride,
    shut: !ride && !!at.asleep?.includes(TOPF), // Gute Nacht am Kachelofen-Bett: „klapp“, der Deckel ist zu (Aufgabe 10)
  };
  const k = `${TOPF_ID}:${look.step}${+look.gold}${+look.rider}${look.shut ? ':zu' : ''}`;
  const pillion = !!ride && state.animals.some((a) => a.aboard); // Glitzi auf dem Deckelknauf
  return {
    id: TOPF_ID,
    key: k,
    ...spot,
    z: spot.z + Math.abs(sway) * HOP,
    parts: model(k, () => topfParts(look)),
    ...(sway && { bank: sway * ROCK }),
    ...(ride && { seat: true as const, ...(pillion && { spare: TOPF_SPARE }) }),
  };
}

/**
 * Körper je Bild, solange die Figur in der Lava-Welt ist oder mit ihm fährt: der Topf am Kreis (bis zur ersten Fahrt
 * mit goldenem Rand) oder unterwegs mit Figur, Glitzis Platz auf dem Knauf (`spare`) und an den Höhepunkten Ziffer,
 * Ringe und Blase; dazu der helle Punkt auf dem gewählten Zahlenstein. Leer ohne Stapftopf
 */
export function topfBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = topfRoute(world);
  const ride = state.ride?.id === TOPF ? state.ride : undefined;
  if (!r || (!ride && world.realm(state.player.x, state.player.y) !== 'lava')) return [];
  if (!ride)
    return parked(TOPF_SPEC, r, state, world)
      ? [potBody(state, world, r, ride, 0, at), ...chosen(state, world)]
      : chosen(state, world);
  const p = progressOf(ride, r.path.length - 1, at);
  const body = potBody(state, world, r, ride, p, at);
  const marks = marksOf(world);
  const mark = markAt(at.reduced ? ride.pos : p, marks); // die Ziffer auch zwischen den festen Bildern
  if (mark) return [body, ...highlight(world, body, mark, at)];
  const t = ride.phase === 'go' && !at.reduced ? hauch(p, marks) : undefined;
  if (t === undefined) return [body];
  // ein kleiner Ring (Größen 0,5 bis 1 der Ringe an den Höhepunkten), steigt und verweht
  const k = Math.round((0.5 + t * 0.5) * 4) / 4;
  const from = spoutAt(body);
  return [
    body,
    {
      id: 'topf:hauch',
      key: `topf:ring:${k}`,
      ...from,
      z: from.z + t * 1.1,
      dir: 's',
      parts: model(`ring:${k}`, () => ringParts(k)),
      sheer: true,
      foot: 0,
      aloft: true,
    },
  ];
}

/** Kleiner heller Punkt auf dem gewählten Zahlenstein (Vanille, leuchtet weich) */
const DOT: readonly Part[] = [[-0.08, -0.08, 0, 0.16, 0.16, 0.05, C.digit, C.digit, undefined, { halo: true }]];
function chosen(state: State, world: World): RideBody[] {
  const n = state.laps?.[TOPF];
  const p = n === undefined ? undefined : stonesIn(world)[lapsIn(n) - 1];
  if (!p) return [];
  const [x, y] = p;
  return [{ id: 'topf:wahl', key: 'topf:wahl', x, y, z: world.cell(x, y).h + 0.16, dir: 's', parts: DOT, foot: 0 }];
}

// ---------- Ton ----------

const [G5, C6, G6] = TOPF_SPEC.signal as readonly [number, number, number];
/** Die Kesselpfeife: G5 → C6, weich, darüber ein leises „pfff“ auf G6 (gleitet hinab), ab `at` s */
const whistle = (at = 0, gain = 0.045): Scored[] => [
  [G5, 0.16, 'sine', gain, 1, at],
  [C6, 0.28, 'sine', gain, 1, at + 0.17],
  [G6, 0.25, 'triangle', 0.012, 0.6, at + 0.45],
];
/** Ein Dampfring „pfff“, ab `at` s */
const puff = (at: number): Scored => [1318.51, 0.18, 'triangle', 0.014, 0.6, at];
/** „Blobb“: tief und hinaufgleitend */
const BLOBB: Scored = [196, 0.22, 'sine', 0.06, 1.8, 0];
/** „Tapp“: ein weicher, tiefer Schritt (abwechselnd C4 und D4) */
const tapp = (i: number): Scored => [i % 2 ? 293.66 : 261.63, 0.07, 'sine', 0.018, 0.9, 0];

/** Ein Zahlenstein klingt so oft wie seine Zahl, C5 D5 E5 hinauf (wie kleine Schritte des Topfs) */
export const stoneScore = (n: number): Scored[] =>
  [523.25, 587.33, 659.25]
    .slice(0, Math.max(1, Math.min(3, n)))
    .map((f, i): Scored => [f, 0.14, 'triangle', 0.045, 1, i * 0.18]);

/** Töne eines Höhepunkts: 1 „blobb“ und ein Ring, 2 die Pfeife und zwei Ringe, 3 drei Ringe und der Berg antwortet tief */
export function markScore(n: number): Scored[] {
  const rings = Array.from({ length: n }, (_, j) => puff(0.35 + j * 0.3));
  if (n === 1) return [BLOBB, ...rings];
  if (n === 2) return [...whistle(0, 0.035), ...rings];
  return [...rings, [130.81, 0.9, 'sine', 0.05, 1, 1.4], [196, 0.6, 'sine', 0.03, 1, 1.6]];
}

/**
 * Töne aus dem Fortschritt der Fahrt (`View2D.ambient`, je Bild): „tapp“ je Feld, an jedem Höhepunkt seine Töne, jedes
 * einmal je Runde, in der Reihe der Strecke. Springt der Fortschritt um mehr als `SKIP` Felder (das Spiel stand, etwa
 * im Menü, und holt auf), bleibt es still: keine Höhepunkte auf einmal
 */
export class TopfFx {
  private last: number | undefined;

  ambient(world: World, state: State): Scored[] {
    const ride = state.ride?.id === TOPF ? state.ride : undefined;
    if (!ride || ride.phase !== 'go') {
      this.last = ride ? this.last : undefined;
      return [];
    }
    const [from, to] = [this.last, ride.pos];
    this.last = to;
    if (from === undefined || to < from || to - from > SKIP) return []; // neue Runde am Kreis, oder nach einer Pause
    const out: Scored[] = [];
    if (Math.floor(to) > Math.floor(from)) out.push(tapp(Math.floor(to)));
    marksOf(world).forEach((m, i) => {
      if (from < m && m <= to) out.push(...markScore(i + 1));
    });
    return out;
  }
}

/** Bild und Ton zu einem Ereignis des Stapftopfs (ein anderes Fahrzeug: undefined) */
export function topfFx(e: RideEvent): RideFx | undefined {
  if (e.id !== TOPF) return undefined;
  switch (e.what) {
    case 'board': // hinein aufs Kissen: „blobb“, und die Pfeife grüßt
      return { score: [BLOBB, ...whistle(0.25, 0.03)], who: 'player', heart: true };
    case 'go':
      return { score: whistle() };
    case 'wave': // jeder Druck ein Winken, der Topf pfeift kurz mit
      return { score: e.ring ? whistle(0, 0.03) : [[C6, 0.1, 'sine', 0.03, 1, 0]], who: 'player' };
    case 'arrive': // zurück am Kreis, er setzt sich: „Puh“
      return { score: [[392, 0.35, 'sine', 0.04, 0.7, 0], puff(0.3)] };
    case 'alight':
      return {
        score: [
          [C6, 0.12, 'triangle', 0.05, 1, 0],
          [G5, 0.24, 'triangle', 0.04, 1, 0.1],
        ],
        who: 'player',
        heart: true,
      };
    case 'shoo':
      return { score: [[G5, 0.1, 'sine', 0.03, 1, 0]], who: e.who };
    case 'snore':
      return { score: [[G5 / 2, 0.5, 'sine', 0.02, 0.9, 0]], zzz: true };
    default:
      return { score: e.what === 'nudge' || e.what === 'stop' ? whistle() : [] };
  }
}
