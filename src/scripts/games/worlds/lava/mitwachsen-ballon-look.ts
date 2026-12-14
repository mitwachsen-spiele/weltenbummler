// Der Glutballon im Bild, gleich für 2D und 3D (Haken `View2D.bodies`, `rideFx` und `goodNight`, mitwachsen-ride-view.ts)
// – rein, ohne DOM und Three.js (#96, Aufgabe 6; Regeln: mitwachsen-ballon.ts). Körper: an beiden Halten der Basaltkreis,
// in der Bucht dazu Pünktchens Stein; der Ballon am Halt der Gegend der Figur (wiegt sich sanft, goldener Korbrand bis
// zur ersten Fahrt) oder unterwegs, zwischen den Takten gleitend, bei reduzierter Bewegung in ruhigen Sprüngen (`JUMP`);
// die Höhe kommt nur aus dem Bild (`flightZ`): langsam steigen, niedrig über die höchste Stelle darunter, sanft sinken.
// Seit Aufgabe 19 („Ballon geschmeidig“) folgt das Bild dem Bogen seiner Strecke (`bendOf`, ohne Ecke und ohne Treppe),
// Kurs und Blickrichtung drehen stufenlos (wie bei Glitzi: `yawAt`, `bankAt`, `faces` aus flight.ts), zwischen den Takten
// gleitet er genau so weit, wie die Regeln mit sanftem Anfahren fahren (`Ride.was`), und in der Luft wiegt er sich ein
// wenig hin und her (`SWAY`, nicht bei reduzierter Bewegung und nicht bei „Kamera bewegen: aus“).
// Beim Einsteigen macht er „Puff“ (A2 und E3) und die Hülle wird kurz praller. Fährt Glitzi mit (`aboard`), sitzt er auf
// dem Korbrand neben der Figur (`BALLON_PERCH`). Am Halt in der Bucht sitzt Pünktchen auf seinem Stein, solange der
// Ballon dort steht, abhebt oder landet und die Figur in der Nähe ist (`greeting`): Beim Aussteigen leuchten seine fünf Punkte nacheinander auf
// („tschipp“, dann fünf Töne aufwärts), beim Abflug von dort winkt er mit einem „tschipp“. „Gute Nacht“: Steht der Ballon
// in Sichtweite des Lichtungsbetts, pufft er leise, dann glimmt sein Glutstein nicht mehr. Töne in der C-Pentatonik,
// leise und tief; kein Feuer, kein Rauch. Seit Aufgabe 14 („Mit dem Ballon zum Tor“): Beim Ereignis steht er ohne
// Basaltkreis neben dem Bett bzw. am Vorfeld, und Pünktchens fünf Punkte leuchten ringsum auf dem Korb (`dots`): Er
// gehört zum Ereignis. Schläft Pünktchen seit dem Abend, schläft er mit (Glutstein aus, kein Goldrand).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Glutballon)

import { arcAt } from '../../../../lib/games/curve';
import { gait } from '../../../../lib/games/ramp';
import { PER, bankAt, faceAt, faces, flightTop, flightZ, wrap, yawAt } from '../../../../lib/games/flight';
import type { Dir, Part } from '../../../../lib/games/front';
import { rollAt } from '../../../../lib/games/track';
import type { GateId, Point } from '../../../../data/games/mitwachsen';
import {
  BALLON_PERCH,
  CIRCLE_PARTS,
  STONE_PARTS,
  ballonParts,
  puenktchenParts,
  type BallonLook,
} from '../../../../data/games/worlds/lava/mitwachsen-ballon-model';
import { dirTo } from '../../mitwachsen-free';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import { RIDE_PRELOAD } from '../../../../data/games/mitwachsen-rides';
import { bedSight, cellOf, parked } from '../../mitwachsen-ride-kit';
import { toots } from '../../mitwachsen-ride-toots';
import { ridden, stageOf } from '../../mitwachsen-ride-save';
import type { GoodNight, RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { State } from '../../mitwachsen-state';
import { standHeight, surfaceOf, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { BALLON, BALLON_SPEC, EASE, ballon, bendOf, isTor, type Bend } from './mitwachsen-ballon';
import { torAsleep, torOn } from './mitwachsen-ballon-tor';
import { cloudParts } from './mitwachsen-lava-wetter-look';
import { rowAt } from './mitwachsen-puenktchen';

/** Kennung seines Körpers (`ride:` trifft das Antippen) */
export const BALLON_ID = `ride:${BALLON}`;
/** Bei reduzierter Bewegung rückt er in Sprüngen so vieler Felder vor */
export const JUMP = 4;
/** So viele Felder steigt und sinkt er (langsam, wie ein Ballon) */
export const RISE = 8;
/** So lange (Takte) nach dem Einsteigen ist die Hülle praller („Puff“) */
export const PUFF = 6;
/** So viele Takte nach dem Aussteigen in der Bucht leuchtet je ein Punkt von Pünktchen mehr auf (fünf Punkte) */
export const DOT_TICKS = 3;
/** Höher als so viel über dem Boden zeichnet 2D ihn nach allen Reihen (`aloft`) */
const ALOFT = 1;
const BOB = 0.03;
/** So weit (Felder) wiegt er sich in der Luft quer zur Fahrt, so weit (Bogenmaß) neigt er sich dabei, so lang ist ein Hin und Her (ms) */
export const SWAY = 0.06;
export const SWAY_TILT = 0.06;
export const SWAY_MS = 2600;

type Spot = { x: number; y: number; z: number; dir: Dir; yaw?: number; bank?: number };
type H = (x: number, y: number) => number;

const memo = new Map<string, Part[]>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (key: string, make: () => Part[]) => memo.get(key) ?? (memo.set(key, make()), memo.get(key)!);
const tops = new WeakMap<RideRoute, number>();
/** Reisehöhe einer Strecke: niedrig, zwei über der höchsten Stelle darunter (je Strecke einmal) */
const topOf = (r: RideRoute, world: World) =>
  tops.get(r) ?? (tops.set(r, flightTop(r.path.map(([x, y]) => world.cell(x, y).h))), tops.get(r)!);
const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

type Look = { yaws: number[]; faces: Dir[] };
const looks = new WeakMap<Bend, Look[]>();
/** Kurs längs der Fahrt (`PER` Proben je Feld) und Blickrichtungen in 2D (mit Hysterese), je Bogen und Richtung einmal */
function courseOf(b: Bend, back: boolean): Look {
  let l = looks.get(b);
  if (!l) looks.set(b, (l = []));
  const k = +back;
  if (!l[k]) {
    const len = b.arcs.length - 1;
    const yaws = Array.from({ length: len * PER + 1 }, (_, i) => yawOn(b, i / PER, back));
    l[k] = { yaws, faces: faces(yaws) };
  }
  return l[k];
}

/** Kurs auf dem Bogen bei Fortschritt `p` (heim: rückwärts, der Kurs umgekehrt) */
function yawOn(b: Bend, p: number, back: boolean): number {
  const len = b.arcs.length - 1;
  const { yaw } = b.curve.at(arcAt(b.arcs, back ? len - p : p));
  return back ? wrap(yaw + Math.PI) : yaw;
}

/**
 * Wo er bei Fortschritt `p` der Fahrt `ride` ist: auf dem Bogen seiner Strecke (stufenloser Kurs, Neigung in die Kurve,
 * in der Luft ein sanftes Wiegen), bei reduzierter Bewegung auf den Feldern; Höhe im Bild
 */
function along(r: RideRoute, ride: Pick<Ride, 'to'>, p: number, world: World, h: H, floor: H, at: RideAt): Spot {
  const s = flying(r, ride, p, world, h, at);
  return { ...s, z: Math.max(s.z, floorNear(r, ride, p, world, h, floor, at)) };
}

/** Was unter dem Korb gezeichnet wird: Stehhöhe, sonst die Oberfläche im Bild (Lava auf `LAVA_TOP`, nicht auf 0) */
export const floorOf =
  (world: World, open: readonly GateId[]): H =>
  (x, y) => {
    const c = world.cell(x, y);
    return standHeight(world, open, x, y) ?? surfaceOf(c) ?? c.h;
  };

/** Halbe Breite des Korbs samt Rand (Felder, um seine Mitte bei x + 0,5) */
export const REACH = 0.35;
/** So viele Felder Fortschritt liegen zwischen zwei Proben des Bodens längs der Fahrt */
const PROBE = 0.1;
/** So weit (Felder Fortschritt) schaut er voraus und zurück */
const LOOK = 3;
/** So steil (Felder hoch je Feld Fortschritt) steigt er vor einer Stufe und sinkt hinter ihr: weich, ohne Sprung */
export const CLIMB = 1.5;
/**
 * Beim Abheben und Landen fährt er langsam (`EASE`): dort darf es je Feld steiler sein, höchstens um so viel (bis #175
 * D6 0,3; seit er heim wie hin dasselbe Tempo je Feld fährt, `RideRoute.both`, hob er am Halt auf der Lichtung in
 * Seed 1 sonst um 0,7 Blöcke je Bild über eine Stufe)
 */
const SLOW = 0.4;

/**
 * Höchste Oberfläche unter dem Korb bei (x, y) (`floor`, gezeichnet wie im Bild: Lava auf `LAVA_TOP`, nicht auf der Höhe
 * ihres Felds), über allen Feldern, die er überdeckt; nie ein Mittel, sonst schnitte er mit der Hälfte in die höhere
 * Seite einer Stufe. `pad`: um so viel breiter (so weit wiegt er sich gerade)
 */
export function floorAt(floor: H, x: number, y: number, pad = 0): number {
  const [cx, cy] = [x + 0.5, y + 0.5];
  const r = REACH + pad;
  let best = -Infinity;
  for (let gx = Math.floor(cx - r); gx <= Math.floor(cx + r - 1e-9); gx++)
    for (let gy = Math.floor(cy - r); gy <= Math.floor(cy + r - 1e-9); gy++) best = Math.max(best, floor(gx, gy));
  return best;
}

/**
 * Boden unter dem Korb bei Fortschritt `p`: über Proben längs der Fahrt (alle `PROBE` Felder, fest, damit nichts
 * springt) der höchste Boden unter ihm (`floorAt`), je Feld Abstand im Fortschritt um `CLIMB` tiefer. Beim Sinken zum
 * Halt (`flightZ` kennt nur Start, Reisehöhe und Ziel) fuhr der Korb sonst durch eine Stufe vor einem tieferen Halt (#137
 * Aufgabe 1, „Andere Fahrzeuge auf dieselbe Höhe prüfen“); so steigt er vor ihr sacht an und sinkt hinter ihr sacht
 * wieder, statt zu springen. Seine eigene Stelle zählt immer ganz (nie unter dem Boden unter ihm, auch zwischen zwei
 * Proben). Am Halt steht er mitten auf seinem Feld: Dort zählt nur dieses
 */
function floorNear(r: RideRoute, ride: Pick<Ride, 'to'>, p: number, world: World, h: H, floor: H, at: RideAt): number {
  const len = r.path.length - 1;
  const calm = { ...at, calm: true };
  // je Bild steigt er höchstens etwa gleich viel: wo er langsam fährt (abheben, landen), je Feld steiler; wo er je Feld
  // schneller vorankommt (`gait`: die Felder liegen dort dichter auf dem Bogen, #175 D6 heim wie hin), je Feld flacher
  const at0 = ride.to !== 'out' ? Math.max(0, len - p - 1e-3) : p;
  const climb = CLIMB / Math.max(SLOW, Math.min(1, Math.min(p, len - p) / EASE)) / gait(r.seen, at0);
  const sway = at.reduced || at.calm ? 0 : SWAY; // so weit wiegt er sich quer (in der Luft, am Halt nicht)
  const under = (q: number) => {
    const s = flying(r, ride, q, world, h, calm);
    const pad = sway * Math.min(1, Math.min(q, len - q) / EASE);
    return floorAt(floor, s.x, s.y, pad) - climb * Math.abs(p - q);
  };
  let best = under(Math.max(0, Math.min(len, p)));
  const look = LOOK * (CLIMB / climb) + PROBE; // weiter weg liegt nichts, das ihn hebt
  for (let k = Math.ceil(Math.max(0, p - look) / PROBE); k * PROBE <= Math.min(len, p + look); k++)
    best = Math.max(best, under(k * PROBE));
  return best;
}

/** Wie `along`, ohne Rücksicht auf den Boden unter dem Korb */
function flying(r: RideRoute, ride: Pick<Ride, 'to'>, p: number, world: World, h: H, at: RideAt): Spot {
  const len = r.path.length - 1;
  const z = flightZ(p, len, {
    from: h(...cellOf(r, ride, 0)),
    top: topOf(r, world),
    to: h(...cellOf(r, ride, len)),
    rise: RISE,
    sink: RISE,
  });
  const back = ride.to !== 'out';
  const b = bendOf(r);
  if (at.reduced || !b) {
    const roll = rollAt(r.path, p, { back, reduced: at.reduced });
    return at.reduced ? { x: roll.x, y: roll.y, z, dir: roll.dir } : { ...roll, z };
  }
  const q = Math.max(0, Math.min(len, p));
  const { x, y } = b.curve.at(arcAt(b.arcs, back ? len - q : q));
  const l = courseOf(b, back);
  const yaw = yawAt(l.yaws, q);
  const dir = faceAt(l.faces, q);
  if (at.calm) return { x, y, z, dir, yaw };
  // in der Luft wiegt er sich: quer zur Fahrt ein wenig hin und her, am Boden still
  const aloft = Math.min(1, Math.min(q, len - q) / EASE);
  const swing = Math.sin((2 * Math.PI * at.now) / SWAY_MS) * aloft;
  const bank = bankAt(l.yaws, q) + SWAY_TILT * swing;
  return {
    x: x - Math.sin(yaw) * SWAY * swing,
    y: y + Math.cos(yaw) * SWAY * swing,
    z,
    dir,
    yaw,
    ...(bank && { bank }),
  };
}

/** Der Ballon fährt gerade selbst (sonst fährt die Figur mit einem anderen Fahrzeug oder gar nicht) */
const own = (state: Pick<State, 'ride'>) => (state.ride?.id === BALLON ? state.ride : undefined);

/** Basaltkreis an einem Halt (flach, ohne Fleck) */
const circle = (end: string, [x, y]: Point, h: H): RideBody => ({
  id: `ballon:kreis:${end}`,
  key: 'ballon:kreis',
  x,
  y,
  z: h(x, y),
  dir: 's',
  parts: CIRCLE_PARTS,
  foot: 0,
});

/**
 * Pünktchen grüßt: Er sitzt auf seinem Stein am Halt in der Bucht, solange die Figur höchstens `RIDE_PRELOAD` Felder vom
 * Halt entfernt ist und der Ballon dort steht (vom ersten Besuch an), dort einsteigen lässt, von dort abhebt oder dort
 * landet: Er bleibt beim ganzen Abflug sitzen (sein „tschipp“ beim Abheben kommt von ihm, mitten im Bild) und ist schon
 * da, wenn der Ballon heranschwebt. Liefert, wie viele seiner Punkte leuchten (alle, bis die Figur in der Bucht
 * aussteigt; danach einer nach dem anderen), sonst undefined (er ist nicht da)
 */
export function greeting(state: State, world: World, r: RideRoute, frac = 0): number | undefined {
  const home = r.stops.home;
  const ride = own(state);
  const here = ride ? true : parked(BALLON_SPEC, r, state, world)?.end === 'home';
  if (!here || cheb([state.player.x, state.player.y], home) > RIDE_PRELOAD) return undefined;
  if (ride) return ride.to === 'out' ? 5 : 0; // heim: seine Punkte leuchten erst nach dem Aussteigen auf
  const since = state.alighted?.id === BALLON ? state.tick - state.alighted.at + frac : Infinity;
  return Math.min(5, Math.floor(since / DOT_TICKS));
}

/** Basaltkreise an beiden Halten, Pünktchens Stein und, wenn er grüßt, Pünktchen darauf (schaut zur Figur) */
function halts(state: State, world: World, r: RideRoute, h: H, frac: number): RideBody[] {
  const out: RideBody[] = [circle('home', r.stops.home, h), circle('out', r.stops.out, h)];
  const [stone] = r.shed; // Pünktchens Stein (mitwachsen-ballon.ts baut keine Strecke ohne ihn)
  if (!stone) return out;
  const [sx, sy] = stone;
  out.push({
    id: 'ballon:stein',
    key: 'ballon:stein',
    x: sx,
    y: sy,
    z: h(sx, sy),
    dir: 's',
    parts: STONE_PARTS,
    foot: 0,
  });
  const dots = greeting(state, world, r, frac);
  if (dots === undefined) return out;
  const key = `ballon:puenktchen:${dots}`;
  const [x, y, z, dir] = [sx, sy, h(sx, sy) + 0.2, dirTo(state.player.x - sx, state.player.y - sy)];
  return [...out, { id: 'ballon:puenktchen', key, x, y, z, dir, parts: model(key, () => puenktchenParts(dots)) }];
}

/** Wo der Ballon im Bild ist: unterwegs (zwischen den Takten weiter, reduziert in Sprüngen) oder am Halt; sonst undefined */
function spotOf(state: State, world: World, r: RideRoute, h: H, floor: H, at: RideAt): Spot | undefined {
  const ride = own(state);
  const len = r.path.length - 1;
  if (ride) {
    // zwischen den Takten weiter, vom Fortschritt vor dem letzten Takt (`Ride.was`) zum neuen, genau wie die Regeln
    // fuhren (auch der letzte, kürzere Schritt ans Ziel: nie zurück), nach der glatten Uhr (`ridePos`, Aufgabe 17)
    let p = ridePos(ride, at);
    if (at.reduced && p < len) p = Math.floor(p / JUMP) * JUMP;
    return along(r, ride, p, world, h, floor, at);
  }
  const stop = parked(BALLON_SPEC, r, state, world);
  if (!stop) return undefined;
  const [x, y] = stop.seat;
  const next = stop.end === 'home' ? r.path[1]! : r.path.at(-2)!; // schaut, wohin er gleich abhebt
  const bob = at.reduced || at.calm ? 0 : Math.sin(at.now / 700) * BOB; // wiegt sich sanft
  return { x, y, z: h(x, y) + bob, dir: dirTo(next[0] - x, next[1] - y) };
}

/**
 * Seine Variante: goldener Korbrand bis zur ersten Fahrt, Wimpel nach dem Fest, Glutstein, Figur, „Puff“, beim
 * Ereignis Pünktchens Punkte auf dem Korb; schläft er mit Pünktchen, ohne Goldrand und mit dunklem Glutstein
 */
function lookOf(state: State, at: RideAt): BallonLook {
  const ride = own(state);
  const asleep = torAsleep(state);
  return {
    gold: !ride && !asleep && !ridden(state.packs, BALLON) && !state.dozing?.includes(BALLON),
    pennant: stageOf(state.packs, BALLON) === 'fest',
    lit: !asleep && !at.asleep?.includes(BALLON),
    seated: !!ride,
    puff: !!ride && ride.phase === 'seated' && !at.reduced && state.tick - ride.at < PUFF,
    dots: torOn(state),
  };
}

/**
 * Körper je Bild: Basaltkreise an beiden Halten, Pünktchens Stein (und Pünktchen, wenn er grüßt), der Ballon am Halt der
 * Gegend der Figur oder unterwegs mit ihr (nur seine eigene Fahrt bewegt ihn und setzt sie hinein). Leer ohne Strecke
 * (Lavator zu, keine Lava-Welt)
 */
export function ballonBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = ballon.route(world, state);
  if (!r) return [];
  const h: H = (x, y) => standHeight(world, state.openGates, x, y) ?? world.cell(x, y).h;
  const floor = floorOf(world, state.openGates); // `h` bleibt für Start, Ziel und Reisehöhe
  const out = isTor(r) ? [] : halts(state, world, r, h, at.frac); // beim Ereignis ohne Basaltkreis und Stein
  const spot = spotOf(state, world, r, h, floor, at);
  if (!spot) return out;
  const look = lookOf(state, at);
  const key = `${BALLON_ID}:${+look.gold}${+look.pennant}${+look.lit}${+look.seated}${+look.puff}${+!!look.dots}`;
  const ride = !!own(state);
  const perch = ride && state.animals.some((a) => a.aboard); // Glitzi sitzt auf dem Korbrand
  const high = spot.z - h(Math.round(spot.x), Math.round(spot.y)) > ALOFT;
  out.push({
    id: BALLON_ID,
    key,
    ...spot,
    parts: model(key, () => ballonParts(look)),
    ...(ride && { seat: true as const }),
    ...(perch && { spare: BALLON_PERCH }),
    ...(high && { aloft: true as const, foot: 0 }),
  });
  return out;
}

const [A2, E3] = BALLON_SPEC.signal as readonly [number, number];
/** „Puff“: A2 und E3 zusammen, tief und weich, kurz (Luft in der Hülle), ab `at` s */
export const puff = (at = 0, gain = 0.07): Scored[] => [
  [A2, 0.22, 'triangle', gain, 1.3, at],
  [E3, 0.22, 'sine', gain * 0.8, 1.2, at + 0.02],
];
/** C-Pentatonik aufwärts (C5 D5 E5 G5 A5): Pünktchens fünf Punkte, einer nach dem anderen */
const DOTS = [523.25, 587.33, 659.25, 783.99, 880];
/** Pünktchens „tschipp“: kurz und hell, ab `at` s */
const tschipp = (at = 0): Scored[] => [
  [1567.98, 0.05, 'sine', 0.04, 1.2, at],
  [2093, 0.06, 'sine', 0.035, 0.9, at + 0.06],
];
/** Pünktchen grüßt: „tschipp“, dann fünf Töne aufwärts, je ein Punkt (`DOT_TICKS` Takte auseinander) */
export const GREET: readonly Scored[] = [
  ...tschipp(),
  ...DOTS.map((f, i): Scored => [f, 0.12, 'sine', 0.035, 1, 0.3 + (i * DOT_TICKS) / 10]),
];

/**
 * Bild und Ton zu einem Ereignis des Glutballons (ein anderes Fahrzeug: undefined): „Puff“ beim Anstoßen und
 * Einsteigen, sein Signal beim Abheben, sanftes Aufsetzen, beim Aussteigen ein Herz; in der Bucht grüßt dazu Pünktchen
 * (`docked` ist dann `home`), beim Abflug von dort winkt er mit einem „tschipp“
 */
export function ballonFx(e: RideEvent, state: State): RideFx | undefined {
  if (e.id !== BALLON) return undefined;
  switch (e.what) {
    case 'board':
      return { score: puff(), who: 'player', heart: true };
    case 'go': // er hebt ab: „Puff“ und ein langer, leiser Ton, der langsam mit ihm steigt
      return {
        score: [
          ...puff(0, 0.05),
          [329.63, 1.4, 'sine', 0.02, 1.25, 0.3],
          ...(state.ride?.to === 'out' && !torOn(state) ? tschipp(0.2) : []), // Pünktchen am Halt in der Bucht
        ],
      };
    case 'wave':
      return { score: e.ring ? puff(0, 0.05) : [[E3, 0.1, 'sine', 0.03, 1, 0]], who: 'player' };
    case 'arrive': // sanft aufgesetzt
      return { score: [[261.63, 0.25, 'triangle', 0.04, 0.85, 0], ...puff(0.15, 0.04)] };
    case 'alight':
      return state.docked?.[BALLON] === 'home'
        ? { score: [...GREET], who: 'player', heart: true }
        : {
            score: [
              [523.25, 0.12, 'sine', 0.04, 1, 0],
              [659.25, 0.18, 'sine', 0.04, 1, 0.12],
            ],
            who: 'player',
            heart: true,
          };
    case 'feast': // Festfahrt (Aufgabe 10): alle Fahrzeuge, die das Kind kennt, tuten; fünf Dampfwölkchen an der Plattenreihe
      fest = { tick: state.tick };
      return {
        score: [
          ...puff(0, 0.05),
          ...toots(state.packs, state.openGates, BALLON).map((t): Scored => [t[0], t[1], t[2], t[3], t[4], t[5] + 0.4]),
        ],
        who: 'player',
        heart: true,
        burst: FEST_GLITTER,
      };
    case 'leave':
      return { score: [[E3, 0.1, 'sine', 0.04, 0.8, 0]] };
    default: // anstoßen, vor einem Tier warten: „Puff“; was sonst geschieht, zeigt das Bild
      return { score: e.what === 'nudge' || e.what === 'stop' ? puff() : [] };
  }
}

/** Leises Gute-Nacht des Glutballons: zweimal ganz leise „Puff“, dann glimmt der Glutstein nicht mehr */
export const BALLON_NIGHT: readonly Scored[] = [...puff(0, 0.03), ...puff(0.5, 0.02)];

/**
 * „Gute Nacht, Fahrzeuge“ (`View2D.goodNight`): Schläft die Figur im Bett der Lichtung und steht der Glutballon auf
 * seinem Basaltkreis in Sichtweite (`bedSight`), pufft er leise gute Nacht, danach glimmt sein Glutstein nicht mehr
 */
export function ballonGoodNight(state: State, world: World): GoodNight | undefined {
  const r = ballon.route(world, state);
  if (!r || state.dozing?.includes(BALLON)) return undefined;
  return bedSight(BALLON_SPEC, r, state, world) ? { id: BALLON, score: BALLON_NIGHT } : undefined;
}

/** Glitzern zur Festfahrt: Weiß, Vanille, Honig (wie überall in der Lava-Welt, nie Funken) */
const FEST_GLITTER = ['#ffffff', '#fff3c4', '#ffd34d'] as const;
/** Wann die Festfahrt gelandet ist (das Bild merkt es sich, nicht der Spielstand) */
let fest: { tick: number } | undefined;
/** Vergessen, wann die Festfahrt gelandet ist (für Tests) */
export const forgetFest = () => void (fest = undefined);
/** Fünf Dampfwölkchen an der Plattenreihe, je `FEST_GAP` Takte nacheinander, jedes steigt `FEST_RISE` Takte */
export const FEST_PUFFS = 5;
export const FEST_GAP = 6;
export const FEST_RISE = 30;

/**
 * Nach der Festfahrt steigen an der Plattenreihe vor dem Lavator fünf weiße Dampfwölkchen auf, eins für jeden Punkt
 * Pünktchens, nacheinander von vorn bis an die Torplatte (bei reduzierter Bewegung keine Teilchen)
 */
export function festBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (!fest || at.reduced || state.tick < fest.tick) return [];
  const row = rowAt(world);
  if (!row.length) return [];
  const out: RideBody[] = [];
  for (let k = 0; k < FEST_PUFFS; k++) {
    const t = state.tick - fest.tick - k * FEST_GAP + at.frac;
    if (t < 0 || t >= FEST_RISE) continue;
    const [x, y] = row[Math.round((k * (row.length - 1)) / (FEST_PUFFS - 1))]!;
    const stage = Math.min(4, 1 + Math.floor((t / FEST_RISE) * 4));
    out.push({
      id: `lava:festwolke:${k}`,
      key: `lava:festwolke:${stage}`,
      x,
      y,
      z: world.cell(x, y).h + 0.5 + (t / FEST_RISE) * 1.6,
      dir: 's',
      parts: cloudParts(stage),
      foot: 0,
      aloft: true,
    });
  }
  return out;
}
