// Das Topfboot im Bild und im Ton (#125 Aufgabe 3, mitwachsen-topf.ts; bis dahin der Stapftopf aus #96 Aufgabe 7), gleich
// für 2D und 3D – rein, ohne DOM und Three.js. Steg: ein dunkler Basaltsteg vom Krustensaum ein Stück auf die Lava
// hinaus. Zahlensteine: runde, dunkle Basaltsteine mit ihrer Ziffer obenauf in Vanille (nie Orange: Begehbares glüht
// nie offen); auf dem gewählten liegt ein kleiner heller Punkt. Tierinsel: ein flacher Basaltfels im See, darauf sitzen
// die Glutschnecke und (seit #125 Aufgabe 5) der Glutklecks. Der Topf (Modell in src/data/games/worlds/lava/mitwachsen-topf-model.ts, ohne Beine) schwimmt vor
// dem Steg, bis zur ersten Fahrt mit goldenem Rand, und gleitet mit der Figur und Glitzi auf dem Deckelknauf (`spare`,
// `RideSpec.perch`) um die Insel: auf dem Bogen seiner Runde (`topfBend`, ohne Treppe und ohne Ecke), Kurs und
// Blickrichtung stufenlos (wie der Glutballon: `yawAt`, `faces`), zwischen den Takten gleitend, so weit die Regeln mit
// sanftem Anfahren, Anlegen und den langsamen Stellen fahren (`Ride.was`), und er wiegt sich ganz leicht auf der Lava
// (`BOB`, nicht bei reduzierter Bewegung und nicht bei „Kamera bewegen: aus“): Er schwimmt auf der Lava, wie sie im Bild liegt
// (`LAVA_TOP`, eine Stufe unter dem Saum; #137), der Bauch ein wenig eingetaucht, Wand, Figur und Glitzi darüber. An jedem Höhepunkt 1 bis 3 leuchtet über
// ihm die Ziffer, aus der Tülle steigen so viele weiße Dampfringe: 1 an der Tierinsel (Glutschnecke und Glutklecks
// winken: Sie hüpfen zweimal, ein Herz steigt über der Insel auf, mit ihren Stimmen; sie schauen immer zur Runde hin), 2 hinten, wo die große Fontäne im Herz des Sees aufsteigt (#125 Aufgabe 4, „blobb“), 3 am Westufer, wo der Kochtopfberg zurückpustet.
// Bei reduzierter Bewegung steht er in festen Bildern (alle `JUMP` Felder auf den Feldern) ohne Ringe und Wiegen, die
// Ziffer zeigt er trotzdem. Töne in der C-Pentatonik, leise: die Kesselpfeife G5 → C6 mit „pfff“ auf G6 beim Anfahren,
// die Töne der Höhepunkte, „Puh“ beim Anlegen; dazwischen still (#122: nichts im Takt, kein „tapp“, er stapft nicht
// mehr). Farben Kupfer, Messing und Vanille, Dampf weiß, kein Rauch.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Topfboot)

import { arcAt } from '../../../../lib/games/curve';
import { PER, bankAt, faceAt, faces, wrap, yawAt } from '../../../../lib/games/flight';
import { rollAt } from '../../../../lib/games/track';
import type { Dir, Part } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { LAVA_FINE_MODELS } from '../../../../data/games/worlds/lava/mitwachsen-lava-models';
import {
  KNOB_Z,
  POT_SIZE,
  SPOUT,
  TOPF_SPARE,
  digitParts,
  ringParts,
  topfParts,
} from '../../../../data/games/worlds/lava/mitwachsen-topf-model';
import { DIGITS } from '../../../../data/games/mitwachsen-digits';
import { DIRS } from '../../../../lib/games/front';
import { dirTo } from '../../mitwachsen-free';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { ridePos } from '../../../../lib/games/glide-clock';
import { lapsIn, type RideRoute } from '../../mitwachsen-rider';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import { LAVA_TOP, surfaceOf, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import {
  ISLE_KLECKS,
  ISLE_SNAIL,
  TOPF,
  TOPF_SPEC,
  isletIn,
  lavaField,
  marksOf,
  stonesIn,
  topfBend,
  topfRoute,
  type Bend,
} from './mitwachsen-topf';
import { meetScore } from './mitwachsen-lava-tiere';
import { herzBody } from './mitwachsen-lava-orte-look';
import { CRATER } from './mitwachsen-lava-wetter-look';

/** Kennung des Körpers (`ride:` trifft das Antippen) */
export const TOPF_ID = `ride:${TOPF}`;
/** Bei reduzierter Bewegung springt er alle so viele Felder weiter */
export const JUMP = 8;
/** So viele Felder nach einem Höhepunkt leuchtet seine Ziffer, steigen die Ringe */
export const SHOW = 8;
/** Springt der Fortschritt zwischen zwei Aufrufen von `TopfFx.ambient` weiter (Pause, Menü), bleibt er still */
export const SKIP = 2;
/**
 * So tief taucht der Topf in die Lava (Felder unter ihrer Oberfläche im Bild, `LAVA_TOP`, liegt die Unterkante seines
 * Bauchs). Bis #137 maß er an der Höhe des Lavafelds (0) statt an der Lava im Bild (0,6, eine Stufe unter dem Saum): Er
 * fuhr unter der Lava, nur der Kopf der Figur schaute heraus (Spieltest 06.12.2026)
 */
export const SINK = 0.08;
/** Er wiegt sich auf der Lava so weit auf und ab (Felder; kleiner als `SINK`: Der Bauch bleibt immer in der Lava) … */
export const BOB = 0.04;
/** … in dieser Zeit einmal (ms), ganz langsam */
export const BOB_MS = 2400;
/** So hoch hüpft die Glutschnecke auf der Tierinsel, wenn sie am ersten Höhepunkt winkt (zweimal) */
export const WAVE_HOP = 0.25;
/** So stark (Anteil der Neigung eines Fliegers, `bankAt`) neigt er sich in die Kurve: kaum, er schwimmt */
const LEAN = 0.25;

const memo = new Map<string, readonly Part[]>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (k: string, make: () => readonly Part[]) => memo.get(k) ?? (memo.set(k, make()), memo.get(k)!);

// ---------- Steg, Zahlensteine, Tierinsel ----------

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

/** Basaltkreis: ein flacher dunkler Ring, innen eine Spur heller (hier hält ein Fahrzeug; der Hebekran nutzt ihn auch) */
export function stopBoxes(h: number, x: number, y: number): Box[] {
  return [
    q(x + 0.2, y + 0.2, h, 0.6, 0.6, 0.012, [C.stop[1], C.stop[1]]),
    q(x + 0.08, y + 0.08, h, 0.84, 0.12, 0.05, C.stop),
    q(x + 0.08, y + 0.8, h, 0.84, 0.12, 0.05, C.stop),
    q(x + 0.08, y + 0.2, h, 0.12, 0.6, 0.05, C.stop),
    q(x + 0.8, y + 0.2, h, 0.12, 0.6, 0.05, C.stop),
  ];
}

/** So weit reicht der Steg über den Rand seines Felds auf die Lava hinaus */
export const REACH_OUT = 0.35;
/**
 * Der Steg auf dem Feld (x, y), Boden `h`: drei dunkle Basaltplatten quer zur Lava, die vorderste ragt `REACH_OUT` über
 * die Kante hinaus zum Topf (`dx`, `dy`: Richtung zum Feld vor dem Steg); flach und begehbar, nie glühend
 */
export function stegBoxes(h: number, x: number, y: number, [dx, dy]: readonly [number, number]): Box[] {
  const way = dx || dy || 1; // +1 oder −1 längs der Achse zum Topf
  const plates: readonly [number, number][] = [
    [0.05, 0.34],
    [0.43, 0.34],
    [0.81, 0.19 + REACH_OUT],
  ];
  return plates.map(([a, len]) => {
    const lo = way > 0 ? a : 1 - a - len;
    return dx ? q(x + lo, y + 0.15, h, len, 0.7, 0.06, C.stop) : q(x + 0.15, y + lo, h, 0.7, len, 0.06, C.stop);
  });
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

/** Oberkante der Tierinsel über dem Boden ihres Felds (dort sitzt die Glutschnecke) */
export const ISLE_TOP = 0.22;
/** Tierinsel: ein flacher, runder Basaltfels im See, oben etwas heller (fest, nie glühend) */
export function isleBoxes(h: number, x: number, y: number): Box[] {
  return [
    q(x + 0.06, y + 0.12, h - 0.2, 0.88, 0.76, 0.3, C.basalt),
    q(x + 0.12, y + 0.06, h - 0.2, 0.76, 0.88, 0.3, C.basalt),
    q(x + 0.2, y + 0.2, h + 0.1, 0.6, 0.6, ISLE_TOP - 0.1, C.basalt),
  ];
}

/** Steg, Zahlensteine und Tierinsel für die Ansichten */
export const topfDeco: DrawDeco = (world, c, x, y) => {
  if (c.deco === 'potisle') return isleBoxes(c.h, x, y);
  if (c.deco !== 'potstop') return stoneBoxes(c.h, x, y, c.note ?? 1);
  const seat = topfRoute(world)?.path[0];
  return seat ? stegBoxes(c.h, x, y, [Math.sign(seat[0] - x), Math.sign(seat[1] - y)]) : stopBoxes(c.h, x, y);
};

// ---------- Lauf ----------

type Look = { yaws: number[]; faces: Dir[] };
const looks = new WeakMap<Bend, Look>();
/** Kurs längs der Runde (`PER` Proben je Feld) und Blickrichtungen in 2D (mit Hysterese), je Bogen einmal */
function courseOf(b: Bend): Look {
  let l = looks.get(b);
  if (!l) {
    const len = b.arcs.length - 1;
    const yaws = Array.from({ length: len * PER + 1 }, (_, i) => b.curve.at(arcAt(b.arcs, i / PER)).yaw);
    looks.set(b, (l = { yaws, faces: faces(yaws) }));
  }
  return l;
}

/** Wo der Topf schwimmt (Lage, Höhe, Kurs) */
type Spot = { x: number; y: number; z: number; dir: Dir; yaw?: number; bank?: number };

/**
 * Wo der Topf bei Fortschritt `p` der Runde schwimmt: auf ihrem Bogen (stufenloser Kurs, kaum in die Kurve geneigt), auf
 * der Lava, ganz leicht wiegend; bei reduzierter Bewegung auf den Feldern ohne Kurs und ohne Wiegen
 */
function along(world: World, r: RideRoute, p: number, at: RideAt): Spot {
  const surface = surfaceOf(world.cell(...r.path[0]!)) ?? LAVA_TOP; // die Lava des Sees, im Bild überall gleich hoch
  const z = floatZ(surface);
  const b = topfBend(r);
  if (at.reduced || !b) {
    const roll = rollAt(r.path, p, { loop: true, reduced: true });
    return { x: roll.x, y: roll.y, z, dir: roll.dir };
  }
  const len = r.path.length - 1;
  const qq = Math.max(0, Math.min(len, p));
  const { x, y } = b.curve.at(arcAt(b.arcs, qq));
  const l = courseOf(b);
  const yaw = wrap(yawAt(l.yaws, qq));
  const dir = faceAt(l.faces, qq);
  if (at.calm) return { x, y, z, dir, yaw };
  const bob = BOB * Math.sin((2 * Math.PI * at.now) / BOB_MS);
  const bank = LEAN * bankAt(l.yaws, qq);
  return { x, y, z: z + bob, dir, yaw, ...(bank && { bank }) };
}

/**
 * Höhe des Topfs (Unterkante seiner Teile) auf einer Oberfläche `surface` (im Bild, `surfaceOf`): Die Unterkante seines
 * Bauchs (`POT_SIZE.low` − 0,02) liegt `SINK` darunter, Wand, Rand, Figur und Glitzi ragen heraus
 */
export const floatZ = (surface: number) => surface - SINK - (POT_SIZE.low - 0.02);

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
 * Bild an einem Höhepunkt: Ziffer über dem Topf, Ringe aus der Tülle, die große Fontäne im Herz des Sees steigt (2, #125
 * Aufgabe 4: solange das Boot fährt, nur hier), der Berg pustet zurück (3)
 */
function highlight(world: World, spot: Spot, m: { n: number; t: number }, at: RideAt) {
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
  if (m.n === 2 && field) {
    const [x, y] = field(...LAVA.topf.bubble);
    out.push(herzBody(x, y, world.cell(x, y).h, m.t));
  }
  if (m.n === 3 && field && m.t > 0.35) {
    const [x, y] = field(...LAVA.topf.answer);
    out.push(...rings('topf:berg', 1, (m.t - 0.35) / 0.65, { x, y, z: world.cell(x, y).h + CRATER }));
  }
  return out;
}

/** Fortschritt der Fahrt im Bild (zwischen den Takten weiter; bei reduzierter Bewegung in Sprüngen), am Steg 0 */
function progressOf(ride: Ride | undefined, len: number, at: RideAt): number {
  if (!ride) return 0;
  const p = ridePos(ride, at);
  return at.reduced && p < len ? Math.floor(ride.pos / JUMP) * JUMP : p;
}

/**
 * Der Topf bei Fortschritt `p`: Lage auf der Runde, goldener Rand bis zur ersten Fahrt (nur solange das Kind einsteigen
 * kann), Figur und Glitzis Platz (`spare`) nur mit ihr
 */
function potBody(state: State, world: World, r: RideRoute, ride: Ride | undefined, p: number, at: RideAt): RideBody {
  const spot = along(world, r, p, at);
  const look = {
    gold: !ride && !state.ride && !ridden(state.packs, TOPF) && !state.dozing?.includes(TOPF),
    rider: !!ride,
    shut: !ride && !!at.asleep?.includes(TOPF), // Gute Nacht am Kachelofen-Bett: „klapp“, der Deckel ist zu (Aufgabe 10)
  };
  const k = `${TOPF_ID}:${+look.gold}${+look.rider}${look.shut ? ':zu' : ''}`;
  const pillion = !!ride && state.animals.some((a) => a.aboard); // Glitzi auf dem Deckelknauf
  return {
    id: TOPF_ID,
    key: k,
    ...spot,
    parts: model(k, () => topfParts(look)),
    foot: 0, // er schwimmt: kein Fleck auf der Lava
    ...(ride && { seat: true as const, ...(pillion && { spare: TOPF_SPARE }) }),
  };
}

/**
 * Wohin die Glutschnecke auf der Tierinsel `p` schaut: zum nächsten Feld der Runde, in Feldern der Welt (die Lava-Welt
 * liegt je nach Richtung des Tors anders in ihr, `lavaField`)
 */
export function snailDir(r: RideRoute, [x, y]: Point): Dir {
  let best = r.path[0]!;
  for (const c of r.path) if (Math.hypot(c[0] - x, c[1] - y) < Math.hypot(best[0] - x, best[1] - y)) best = c;
  return dirTo(best[0] - x, best[1] - y);
}

/** Wo Glutschnecke und Glutklecks auf der Tierinsel sitzen (Versatz vom Mittelpunkt des Felds) */
export const ISLE_SEATS = [
  [-0.14, -0.1],
  [0.2, 0.16],
] as const;

/**
 * Glutschnecke und Glutklecks auf der Tierinsel (sie sitzen dort immer, man trifft sie vom Topfboot aus), zur Runde
 * schauend. Am ersten Höhepunkt (`mark` 1) winken sie: Sie hüpfen zweimal, der Klecks ein wenig später (nicht bei
 * reduzierter Bewegung; das Herz über der Insel kommt aus `topfFx`)
 */
function snailBody(world: World, r: RideRoute, mark: { n: number; t: number } | undefined, at: RideAt): RideBody[] {
  const p = isletIn(world);
  if (!p) return [];
  const [x, y] = p;
  const hop = (lag: number) =>
    mark?.n === 1 && !at.reduced ? WAVE_HOP * Math.abs(Math.sin(Math.max(0, mark.t - lag) * 2 * Math.PI)) : 0;
  const folk = [
    ['topf:schnecke', LAVA_FINE_MODELS.glutschnecke, 0],
    ['topf:klecks', LAVA_FINE_MODELS.glutklecks, 0.15],
  ] as const;
  return folk.map(([id, parts, lag], i): RideBody => {
    const [dx, dy] = ISLE_SEATS[i]!;
    return {
      id,
      key: id,
      x: x + 0.5 + dx,
      y: y + 0.5 + dy,
      z: world.cell(x, y).h + ISLE_TOP + hop(lag),
      dir: snailDir(r, p),
      parts,
      foot: 0,
    };
  });
}

/**
 * Körper je Bild, solange die Figur in der Lava-Welt ist oder mit ihm fährt: der Topf vor dem Steg (bis zur ersten Fahrt
 * mit goldenem Rand) oder unterwegs mit Figur, Glitzis Platz auf dem Knauf (`spare`) und an den Höhepunkten Ziffer,
 * Ringe und Blase; die Glutschnecke auf der Tierinsel; der helle Punkt auf dem gewählten Zahlenstein. Leer ohne Topfboot
 */
export function topfBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = topfRoute(world);
  const ride = state.ride?.id === TOPF ? state.ride : undefined;
  if (!r || (!ride && world.realm(state.player.x, state.player.y) !== 'lava')) return [];
  if (!ride) {
    const snail = snailBody(world, r, undefined, at);
    return parked(TOPF_SPEC, r, state, world)
      ? [potBody(state, world, r, ride, 0, at), ...snail, ...chosen(state, world)]
      : [...snail, ...chosen(state, world)];
  }
  const p = progressOf(ride, r.path.length - 1, at);
  const body = potBody(state, world, r, ride, p, at);
  const mark = markAt(at.reduced ? ride.pos : p, marksOf(world)); // die Ziffer auch zwischen den festen Bildern
  const snail = snailBody(world, r, mark, at);
  return mark ? [body, ...snail, ...highlight(world, body, mark, at)] : [body, ...snail];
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

/** Das erste Treffen eines Tiers (wie `Sfx.friend` zu Fuß): C5 E5 G5 C6 hinauf, nach ihrer Stimme */
const FRIEND: readonly Scored[] = [523.25, 659.25, 783.99, 1046.5].map((f, i): Scored => [
  f,
  0.16,
  'triangle',
  0.1,
  1,
  0.6 + i * 0.08,
]);

/** Dieselben Töne `by` s später */
const later = (by: number, score: readonly Scored[]): Scored[] =>
  score.map(([f, len, wave, gain, slide, at]): Scored => [f, len, wave, gain, slide, at + by]);

/** Ein Zahlenstein klingt so oft wie seine Zahl, C5 D5 E5 hinauf */
export const stoneScore = (n: number): Scored[] =>
  [523.25, 587.33, 659.25]
    .slice(0, Math.max(1, Math.min(3, n)))
    .map((f, i): Scored => [f, 0.14, 'triangle', 0.045, 1, i * 0.18]);

/**
 * Töne eines Höhepunkts: 1 ein Ring (die Glutschnecke antwortet mit ihrer Stimme, `cheer`), 2 „blobb“ und zwei Ringe,
 * 3 drei Ringe und der Berg antwortet tief
 */
export function markScore(n: number): Scored[] {
  const rings = Array.from({ length: n }, (_, j) => puff(0.35 + j * 0.3));
  if (n === 1) return rings;
  if (n === 2) return [BLOBB, ...rings];
  return [...rings, [130.81, 0.9, 'sine', 0.05, 1, 1.4], [196, 0.6, 'sine', 0.03, 1, 1.6]];
}

/**
 * Töne aus dem Fortschritt der Fahrt (`View2D.ambient`, je Bild): nur an jedem Höhepunkt seine Töne, jedes einmal je
 * Runde, in der Reihe der Runde; dazwischen still (#122). Springt der Fortschritt um mehr als `SKIP` Felder (das Spiel
 * stand, etwa im Menü, und holt auf), bleibt es still: keine Höhepunkte auf einmal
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
    if (from === undefined || to < from || to - from > SKIP) return []; // neue Runde am Steg, oder nach einer Pause
    const out: Scored[] = [];
    marksOf(world).forEach((m, i) => {
      if (from < m && m <= to) out.push(...markScore(i + 1));
    });
    return out;
  }
}

/** Bild und Ton zu einem Ereignis des Topfboots (ein anderes Fahrzeug: undefined) */
export function topfFx(e: RideEvent): RideFx | undefined {
  if (e.id !== TOPF) return undefined;
  switch (e.what) {
    case 'board': // hinein aufs Kissen: „blobb“, und die Pfeife grüßt
      return { score: [BLOBB, ...whistle(0.25, 0.03)], who: 'player', heart: true };
    case 'go':
      return { score: whistle() };
    case 'wave': // jeder Druck ein Winken, der Topf pfeift kurz mit
      return { score: e.ring ? whistle(0, 0.03) : [[C6, 0.1, 'sine', 0.03, 1, 0]], who: 'player' };
    case 'cheer': // an der Tierinsel: Die Glutschnecke winkt mit ihrer Stimme, ein Herz über der Insel; der Glutklecks
      // antwortet kurz danach mit seinem „plopp“. Beim ersten Mal dazu der Klang des ersten Treffens (wie zu Fuß), je
      // Vorbeifahrt nur einmal (`first` trägt nur das erste neue der beiden, `pass` in mitwachsen-topf.ts)
      return e.who === ISLE_SNAIL
        ? { score: [...meetScore('glutschnecke'), ...(e.first ? FRIEND : [])], heartAt: ISLE_TOP }
        : e.who === ISLE_KLECKS
          ? { score: later(0.5, [...meetScore('glutklecks'), ...(e.first ? FRIEND : [])]) }
          : { score: [] };
    case 'arrive': // zurück am Steg, er legt an: „Puh“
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
