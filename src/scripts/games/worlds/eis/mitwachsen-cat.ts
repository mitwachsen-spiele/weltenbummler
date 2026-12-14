// Die Schneeraupe, die Rundfahrt der Eis-Welt (Issue 54) – rein, ohne DOM: was die Fahr-Engine (Paket der Fahrzeuge,
// worlds/fahrt/) über sie wissen muss (`cat`, `WorldRules.more` aus dem Welt-Paket der Eis-Welt). Sie fährt eine
// Schleife (`RideSpec.loop`, wie Funkel in der Grotte): vom Halt nah am Schneebett einmal um das Tal und wieder an den
// Halt, eine Runde ohne Wahl. Sie steht vom ersten Besuch der Eis-Welt an ihrem Halt (`RideSpec.always`, ohne Stufe
// im Spielstand, ohne Herbeitraben; #96, Aufgabe 11: bis Dezember 2026 erst ab dem zweiten Besuch, gezählt in
// `packs.eis.gast`, das alte Stände noch tragen und das nichts mehr liest). Ohne Runde im Tal (mitwachsen-loop.ts) gibt
// es sie nicht.
// Seit #175 Aufgabe D4 fährt sie auf dem gemeinsamen Bogen-Modul wie der Traktor (`catBend`): Die Runde (Feld für Feld,
// rechtwinklig) wird mit Überhang an beiden Enden geglättet und gerundet, daraus die eine Runde vom Halt zurück zum Halt
// ohne Knick; für die Regeln zählen die Felder unter dem Bogen, in engen Bögen fährt sie langsamer.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Schneeraupe“)

import { SLOW_WIDTH, rememberBend, type Laid } from '../../../../lib/games/bend';
import { bendStair, paceOf } from '../../../../lib/games/bend-stair';
import { cellsAlong, roundPath, type Spot } from '../../../../lib/games/curve';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { Cell } from '../../mitwachsen-cell';
import { canStep, type World } from '../../mitwachsen-world';
import { SNOW_FILLS } from './mitwachsen-snow-fill';
import { key } from './mitwachsen-flood';
import { CAT, loopOf } from './mitwachsen-loop';

/** Die Schneeraupe in `RIDES` */
export const CAT_SPEC = RIDES.find((r) => r.id === CAT)!;
/** So viele Warteplätze am Halt für folgende Tiere */
const WAIT = 8;

/**
 * Felder neben dem Halt `seat`, auf denen man steht und die nicht Runde sind (weder Feld der Runde, `Cell.ride`, noch
 * Feld unter ihrem Bogen, `on`), die nächsten zuerst
 */
function beside(world: World, [sx, sy]: Point, on: ReadonlySet<string>): Point[] {
  const out: { p: Point; d: number }[] = [];
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const c = world.cell(sx + dx, sy + dy);
      if (
        (dx || dy) &&
        !c.solid &&
        !c.ride &&
        !c.deco &&
        c.ground === 'snow' &&
        c.region === 'eis' &&
        !on.has(key(sx + dx, sy + dy))
      )
        out.push({ p: [sx + dx, sy + dy], d: Math.hypot(dx, dy) });
    }
  return out.sort((a, b) => a.d - b.d).map((o) => o.p);
}

/**
 * So viele Proben je Feld nimmt die eine Runde aus dem gelegten Bogen: Am Halt, wo sie sich schließt, unterscheidet sich
 * der Kurs von Anfang und Ende so nur um die Krümmung mal ein Zweiunddreißigstel Feld
 */
const SAMPLES = 32;
/** So viele Felder der Runde legt der Bogen vor und hinter die eine Runde: Dort schließt sie sich ohne Knick */
export const OVER = 30;
/** So weit (Felder längs des Bogens) dreht die Spitze der Raupe vor ihrem Sitz in eine Kurve (die Kabine sitzt hinten) */
export const CAT_HITCH = 0.5;
/** Bögen mindestens so weit (Halbmesser, Felder) fährt sie ohne Langsamer an engen Stellen (wie der Schlitten) */
export const CAT_WIDE = 2.4;
/** Über so viele Felder fährt sie sanft an und hält sanft (`RideRoute.ease`) */
export const CAT_EASE = 3;
/**
 * So weit (Felder, Schachbrett) darf das Feld unter dem Bogen am Halt neben dem Halt der Runde (`Cell.stop`) liegen: Dort
 * hält die Raupe (der Bogen geht seinen Weg, ohne für den Halt einzuknicken); seit #188 F1 zwei, vorher eins
 */
const AT_SEAT = 2;
/**
 * So nah (Felder) an der Mitte des Halts der Runde führt der geglättete Weg vorbei, sonst wird das Fenster dort schmaler;
 * seit #188 F1 2,2 (vorher 0,9: Lag der Halt in einer Ecke der Runde, musste der Bogen eng durch die Ecke)
 */
const NEAR_SEAT = 2.2;

/** Flache Zierde im Schnee, über die die Raupe fährt (Fülle und Schneewehen); die Piste deckt sie zu */
export const FLAT: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>([...SNOW_FILLS, 'snowdrift']);

/**
 * Ist das Feld frei für den Bogen der Runde: Boden des Tals (Schnee oder ebenes Eis), höchstens flache Zierde darauf
 * (`FLAT`), keine Spur, kein Halt, kein Wohnplatz, höchstens eine Stufe neben der Runde
 */
function catFree(world: World, homes: ReadonlySet<string>, x: number, y: number, near: Point): boolean {
  const c = world.cell(x, y);
  return (
    c.region === 'eis' &&
    world.realm(x, y) === 'eis' &&
    (c.ground === 'snow' || c.ground === 'ice') &&
    !c.solid &&
    (!c.deco || FLAT.has(c.deco)) &&
    !c.slide &&
    !c.portal &&
    !c.garden &&
    !c.stop &&
    !c.ride &&
    Math.abs(c.h - world.cell(...near).h) <= 1 &&
    !homes.has(key(x, y))
  );
}

/**
 * Die Runde `loop` (Felder vom Halt einmal herum, ohne ihn am Ende) auf dem Bogen (#175 D4): `OVER` Felder Überhang an
 * beiden Enden, in jeder Runde gleich geglättet und gerundet (`bendStair` mit `period`; über Felder daneben nur auf
 * freien Boden, je Schritt begehbar), daraus das Stück vom Punkt am nächsten am Halt einmal herum zurück dorthin: genau
 * eine Runde, die sich ohne Knick schließt (in Proben je `SAMPLES` neu gerundet, wie das Gleis von Funkel). `path`: die
 * Felder darunter, das erste (und letzte) der Halt der Raupe, höchstens `AT_SEAT` neben dem der Runde. Undefined ohne
 * Runde
 */
export function catBend(world: World, loop: readonly Point[]): Laid | undefined {
  const n = loop.length;
  const seat = loop[0];
  if (!seat || n < 8) return undefined;
  const m = Math.min(OVER, n);
  const g = Array.from({ length: n + 1 + 2 * m }, (_, k): Point => loop[(((k - m) % n) + n) % n]!);
  const homes = new Set(world.spotsOf('eis').map((p) => key(...p)));
  const walk = (a: Point, b: Point) => canStep(world, ['eis'], ...a, ...b) && canStep(world, ['eis'], ...b, ...a);
  const laid = bendStair(g, {
    fixed: () => false,
    period: n,
    free: (x, y, near) => catFree(world, homes, x, y, near),
    step: walk,
    // führt der Bogen fern am Halt vorbei, dort enger an der Runde
    more: (pts) => [m, m + n].filter((k) => Math.hypot(pts[k]![0] - seat[0], pts[k]![1] - seat[1]) > NEAR_SEAT),
  });
  if (!laid) return undefined;
  // die eine Runde: vom Punkt am Halt im ersten Drittel bis zu dem am Ende, je Achtel Feld eine Probe
  const c = laid.curve;
  const near = (from: number) => {
    let best = { s: from, d: Infinity };
    for (let s = Math.max(0, from - 12); s <= Math.min(c.length, from + 12); s += 0.02) {
      const q = c.at(s);
      const d = Math.hypot(q.x - seat[0], q.y - seat[1]);
      if (d < best.d) best = { s, d };
    }
    return best.s;
  };
  const per = c.length / (g.length - 1);
  const [s0, s1] = [near(m * per), near((m + n) * per)];
  const steps = Math.max(8, Math.round((s1 - s0) * SAMPLES));
  // genau zurück zum Anfang: Was am Ende fehlt (Hundertstel eines Felds), verteilt sich über die ganze Runde
  const [a, b] = [c.at(s0), c.at(s1)];
  const pts: Spot[] = Array.from({ length: steps + 1 }, (_, i) => {
    const q = c.at(s0 + ((s1 - s0) * i) / steps);
    return [q.x + ((a.x - b.x) * i) / steps, q.y + ((a.y - b.y) * i) / steps] as const;
  });
  const curve = roundPath(pts, 50);
  const { path, arcs } = cellsAlong(curve);
  // der Halt: das Feld unter dem Bogen am Halt der Runde, höchstens ein Feld daneben
  const halt = path[0]!;
  if (Math.max(Math.abs(halt[0] - seat[0]), Math.abs(halt[1] - seat[1])) > AT_SEAT) return undefined;
  return { curve, path, arcs };
}

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke der Schneeraupe: die Felder unter dem Bogen der Runde vom Halt einmal herum zurück zum Halt (`RideRoute.loop`,
 * `catBend`; gibt es keinen, Feld für Feld), ohne Zugtier (`solo`), in engen Bögen langsamer; undefined ohne Runde. Je
 * Welt einmal
 */
export function catRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) {
    const loop = loopOf(world);
    const laid = loop[0] ? catBend(world, loop) : undefined;
    const seat = laid?.path[0] ?? loop[0]; // der Halt unter dem Bogen (#175 D4)
    // die Felder der Runde und die unter ihrem Bogen: Dort fährt sie, dort wohnt, wartet und steigt niemand aus
    const on = new Set([...loop, ...(laid?.path ?? [])].map((p) => key(...p)));
    const seats = seat ? beside(world, seat, on).slice(0, WAIT) : [];
    const r: RideRoute | null = seat
      ? {
          path: laid?.path ?? [...loop, seat],
          stops: { home: seat, out: seat },
          shed: [],
          seats: { home: seats, out: seats },
          on,
          loop: true,
          solo: true,
          ...(laid && { ...paceOf(laid, CAT_HITCH, CAT_WIDE, SLOW_WIDTH, CAT_EASE), ease: CAT_EASE }),
        }
      : null;
    routes.set(world, r && laid ? rememberBend(r, { curve: laid.curve, arcs: laid.arcs }) : r);
  }
  return routes.get(world) ?? undefined;
}

/** Wo die Figur neben dem Halt aussteigt: die Felder daneben, die nächsten zuerst */
const exit = (world: World): Point[] => {
  const r = catRoute(world);
  return r ? beside(world, r.stops.home, r.on) : [];
};

/** Die Schneeraupe für die Fahr-Engine: Eintrag, Runde, Aussteigen neben dem Halt, nach der ersten Fahrt gemerkt */
export const cat: Vehicle = {
  spec: CAT_SPEC,
  route: catRoute,
  exit: (_, world) => exit(world),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, CAT);
  },
};
