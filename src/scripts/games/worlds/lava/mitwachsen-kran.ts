// Der Hebekran der Lava-Welt (#125 Aufgabe 3, Kran A „Hebekran auf den Terrassenberg“; bis dahin der Drehkran aus #96
// Aufgabe 8, ein Karussell am See) – rein, ohne DOM: seine Strecke und was die Fahr-Engine über ihn wissen muss (`kran`,
// `WorldRules.more`). Am Fuß des Terrassenbergs steht sein Mast (`cranemast`, fest), unten am Rundweg und oben auf dem
// Gipfel je ein Halt, ein Basaltkreis (`cranestop`, gesetzt im Bau: mitwachsen-kran-place.ts). Beide liegen gleich weit
// vom Mast, eine Viertelrunde voneinander: Wer unten in den Topf am Seil steigt, wird gehoben, der Arm schwenkt eine
// Viertelrunde, und der Topf setzt sich oben weich auf den Kreis; von oben geht es ebenso hinunter, oder man rutscht die
// Obsidianrutsche hinab (hoch mit dem Kran, runter mit der Rutsche). Ein Spielgerät zwischen zwei Halten wie die
// Trage-Wölkchen (`RideSpec.ferry`): immer da, fährt in beide Richtungen, wartet, wo er ankam, und holt das Kind am
// anderen Halt ab. Er schwebt (`RideRoute.air`): Die Figur steht in den Regeln auf dem Feld unter ihm, die Höhe kennt
// nur das Bild. Gemeinsame Glättung wie der Glutballon (#125, „Fahrten wie Zug und Schlitten“): Die Strecke ist der
// Bogen der Viertelrunde um den Mast (`roundPath`, die Felder folgen ihm: `cellsAlong`), er hebt sanft an und setzt sanft
// auf (`RideRoute.ease`), und weil er dabei steigt und sinkt, geht das Bild gleichmäßig längs dessen, was man sieht,
// Bogen samt Höhe (`arcOfLift`, `liftAt`): Im Bild fährt er gleichmäßig, auch beim Heben. Glitzi, der Begleiter, sitzt auf der
// Kugel an der Spitze des Arms (`RideSpec.perch`). Bild und Ton: mitwachsen-kran-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Hebekran)

import { rememberBend } from '../../../../lib/games/bend';
import { cellsAlong, roundPath, type Curve } from '../../../../lib/games/curve';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { HANG } from '../../../../data/games/worlds/lava/mitwachsen-kran-model';
import { key } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { lavaField, seatsNear } from './mitwachsen-topf';

/** Kennung des Hebekrans in `RIDES` (bis #125 der Drehkran) */
export const KRAN = 'kran';
/** Sein Eintrag in `RIDES` */
export const KRAN_SPEC = RIDES.find((r) => r.id === KRAN)!;
/** Über so viele Felder hebt er sanft an und setzt sanft auf (`RideRoute.ease`; die Strecke hat gut 14 Felder) */
export const EASE = 5;
/** Auf diesem Anteil des Bogens steigt der Topf vom Halt unten bis über den Gipfel (danach schwenkt er oben) … */
export const RISE = 0.4;
/** … und auf diesem letzten Anteil sinkt er auf den Halt oben (umgekehrt beim Hinunterfahren ebenso) */
export const SINK = 0.25;
/** So fein wird die sichtbare Länge über den Bogen gezählt (Proben je Feld) */
const PROBES = 40;

const smooth = (t: number) => {
  const q = Math.max(0, Math.min(1, t));
  return q * q * (3 - 2 * q);
};

/**
 * Höhe der Unterkante des Topfs über dem Boden am Mast an der Stelle `t` (0 am Halt unten … 1 am Halt oben) des Bogens:
 * vom Boden des Halts unten (`from`) weich hinauf bis `HANG` (über dem Gipfel, `LAVA.crane.clear`), oben schwenkend, am
 * Ende weich hinab auf den Boden des Halts oben (`to`); alle Höhen relativ zum Boden am Mast
 */
export function liftAt(t: number, from: number, to: number): number {
  if (t <= RISE) return from + (HANG - from) * smooth(t / RISE);
  if (t >= 1 - SINK) return HANG - (HANG - to) * smooth((t - (1 - SINK)) / SINK);
  return HANG;
}

/** Strecke, Bogen und Höhen des Hebekrans in einer Welt (Bild und Regeln lesen dieselbe Form) */
export type Lift = {
  r: RideRoute;
  curve: Curve;
  arcs: readonly number[];
  mast: Point;
  /** Boden am Mast, am Halt unten und am Halt oben */
  floor: number;
  from: number;
  to: number;
  /** sichtbare Länge (Bogen samt Steigen und Sinken) an `PROBES` Stellen je Feld des Bogens, vom Halt unten an */
  table: readonly number[];
};

const lifts = new WeakMap<World, Lift | null>();
/**
 * Der Hebekran einer Welt (je Welt einmal): Bogen der Viertelrunde vom Halt unten zum Halt oben um den Mast, die Felder
 * darunter (Halt unten `home`, Halt oben `out`), sichtbare Länge samt Heben und Senken; die Tiere warten schon drüben
 * (die Warteplätze eines Halts liegen am anderen Ende, wie bei den Trage-Wölkchen). Undefined ohne Lava-Welt, Mast oder
 * Halte
 */
export function kranLift(world: World): Lift | undefined {
  if (!lifts.has(world)) lifts.set(world, buildLift(world));
  return lifts.get(world) ?? undefined;
}

function buildLift(world: World): Lift | null {
  const at = lavaField(world);
  if (!at) return null;
  const [mast, home, out] = [at(...LAVA.crane.at), at(...LAVA.crane.halt), at(...LAVA.crane.top)];
  if (world.cell(...mast).deco !== 'cranemast' || ![home, out].every((p) => world.cell(...p).deco === 'cranestop'))
    return null;
  // die Ecke des Quadrats aus Mast und beiden Halten: Der Bogen mit dem Halbmesser des Arms an ihr ist genau die
  // Viertelrunde um den Mast
  const corner: Point = [home[0] + out[0] - mast[0], home[1] + out[1] - mast[1]];
  const arm = Math.hypot(home[0] - mast[0], home[1] - mast[1]);
  const curve = roundPath([home, corner, out], arm);
  const { path, arcs } = cellsAlong(curve);
  const floor = world.cell(...mast).h;
  const [from, to] = [world.cell(...home).h - floor, world.cell(...out).h - floor];
  // sichtbare Länge: der Bogen samt Steigen und Sinken (Proben längs des Bogens)
  const L = curve.length;
  const n = Math.max(1, Math.ceil(L * PROBES));
  const len = [0];
  for (let k = 1; k <= n; k++) {
    const [s0, s1] = [(L * (k - 1)) / n, (L * k) / n];
    const dz = liftAt(s1 / L, from, to) - liftAt(s0 / L, from, to);
    len.push(len[k - 1]! + Math.hypot(s1 - s0, dz));
  }
  const on = new Set(path.map((p) => key(...p)));
  const r: RideRoute = {
    path,
    stops: { home, out },
    shed: [],
    seats: { home: seatsNear(world, out, on), out: seatsNear(world, home, on) }, // die Tiere warten schon drüben
    on,
    solo: true,
    air: true,
    ease: EASE,
  };
  const lift: Lift = { r, curve, arcs, mast, floor, from, to, table: len };
  // auf dem gemeinsamen Bogen-Modul (#175 D1): Das Bild geht längs der sichtbaren Länge samt Heben (`arcOfLift`)
  rememberBend(r, { curve, arcs, arcOf: (p, back) => arcOfLift(lift, p, back ? 'home' : 'out') });
  return lift;
}

/**
 * Stelle auf dem Bogen (0 am Halt unten … seine Länge am Halt oben) zum Fortschritt `p` einer Fahrt nach `to` (hinunter
 * rückwärts): Das Bild geht mit dem Fortschritt gleichmäßig längs der sichtbaren Länge (Bogen samt Steigen und Sinken),
 * so hebt und schwenkt der Topf im selben Tempo, das die Regeln mit sanftem Anfahren und Aufsetzen fahren; die Stelle
 * auf dem Bogen sucht es dazu in der Tafel (`table`). So bleibt das Bild höchstens knapp zwei Felder beim Feld der Regeln (gemessen 1,74)
 */
export function arcOfLift(l: Lift, p: number, to: 'home' | 'out'): number {
  const last = l.r.path.length - 1;
  const q = Math.max(0, Math.min(last, to === 'out' ? p : last - p));
  const want = (l.table.at(-1)! * q) / last;
  const t = l.table;
  let [lo, hi] = [0, t.length - 1];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (t[mid]! <= want) lo = mid;
    else hi = mid;
  }
  const f = t[hi]! > t[lo]! ? (want - t[lo]!) / (t[hi]! - t[lo]!) : 0;
  return (l.curve.length * (lo + Math.max(0, Math.min(1, f)))) / (t.length - 1);
}

/** Strecke des Hebekrans (undefined ohne Hebekran) */
export const kranRoute = (world: World): RideRoute | undefined => kranLift(world)?.r;

/** Der Mast einer Welt (undefined ohne Hebekran) */
export function mastIn(world: World): Point | undefined {
  const p = lavaField(world)?.(...LAVA.crane.at);
  return p && world.cell(...p).deco === 'cranemast' ? p : undefined;
}

/** Der Hebekran für die Fahr-Engine: Eintrag, Strecke, aussteigen neben dem Kreis am Ziel */
export const kran: Vehicle = {
  spec: KRAN_SPEC,
  route: kranRoute,
  exit: (_, world, end) => {
    const r = kranRoute(world);
    return r ? (end === 'out' ? r.seats.home : r.seats.out) : [];
  },
  landed(s) {
    s.packs = withRiddenAlways(s.packs, KRAN);
  },
};
