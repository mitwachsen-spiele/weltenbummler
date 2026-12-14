// Die Baumrutsche am Riesenbaum der Wald-Welt (#168 Aufgabe C4, Rückmeldung des Vaters vom 13.12.2026: „es fehlt noch
// eine rutsche. vielleicht auch am baum als zweite möglichkeit, runterzukommen“) – rein, ohne DOM: ihre Strecke, ihre
// Form in der Höhe und was die Fahr-Engine über sie wissen muss (`baumrutsche`, `WorldRules.more`). Neben dem Seilzug
// der zweite Weg von der begehbaren Krone hinunter, vom ersten Besuch an da: Am Rand der Krone, rechts des Stamms, liegt
// gleich vor dem Randfeld ein Startbrett auf der Höhe der Krone, darauf eine Moosmatte. Wer oben vom Randfeld auf das
// Startbrett geht oder die Matte antippt, setzt sich darauf (Glitzi neben sie, `RideSpec.perch`) und gleitet in einer
// geschwungenen Holzrinne hinab (oben fast eben, in der Mitte steil, unten flach) bis auf das Laubkissen am Boden, zwei
// Felder vor dem Ringweg; dort steigt sie aus, und die Matte liegt wieder oben. Nur bergab (`RideSpec.slide`, wie
// Rodelreifen und Obsidianrutsche); ihr Halt liegt oben auf der Ebene des Seilzugs (`RideRoute.atop`): Unten steigt
// niemand ein, Glitzi lockt erst oben zur Matte; Antippen und Hineinlaufen stupsen nur an (ein Hüpfer und ein Herz),
// auf dem Laubkissen fliegen Blätter (`rutscheFoot`). In den ersten 2 s steigt ein Pfeil zurück auf die Krone wieder aus. Gemeinsame Glättung wie Seilzug und
// Gondel: Die Strecke zählt die Länge der Rinne samt Höhe als Weg (`RideRoute.seen`), sanft an- und auslaufen
// (`RideRoute.ease`), Tempo wie der Seilzug, keine feste Dauer. Die Höhe kennt nur das Bild (`slideZ`). Seit #175
// Aufgabe D5 schwingt die Rinne in einem weiten Bogen zur Seite (gemeinsames Bogen-Modul, `slideLaid`): Die Bahn sind
// die Felder unter dem Bogen, die Matte gleitet genau auf ihm.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Baumrutsche)

import { rememberBend, type Laid } from '../../../../lib/games/bend';
import { arcAt } from '../../../../lib/games/curve';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { key } from '../../mitwachsen-ride-kit';
import { stageOf, withRide } from '../../mitwachsen-ride-save';
import type { RideEvents, RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';
import { waldField } from './mitwachsen-gondel';
import { slideLaid } from './mitwachsen-rutsche-place';
import { SEILZUG, crownWalk } from './mitwachsen-seilzug';

/** Kennung der Baumrutsche in `RIDES` */
export const BAUMRUTSCHE = 'baumrutsche';
/** Ihr Eintrag in `RIDES` */
export const BAUMRUTSCHE_SPEC = RIDES.find((r) => r.id === BAUMRUTSCHE)!;
/** So hoch ist das Laubkissen am Fuß: Dort setzt die Matte auf */
export const CUSHION = 0.14;
/** Über so viele Felder läuft sie sanft an und aus (die halbe Bahn: Sie ist kurz, oben und unten ist sie ohnehin flach) */
export const EASE = 3.5;
/** So viele Warteplätze am Fuß für folgende Tiere */
const SEATS = 8;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
/** Weich von 0 nach 1, an beiden Enden flach */
const smooth = (t: number) => {
  const q = Math.max(0, Math.min(1, t));
  return q * q * (3 - 2 * q);
};

/** Die Bahn in dieser Welt auf dem Bogen (#175 D5): Felder unter ihm, oben zuerst; leer ohne Wald-Welt oder Rutsche */
type Slide = { path: readonly Point[]; laid?: Laid };
const slides = new WeakMap<World, Slide>();
function slideOf(world: World): Slide {
  let out = slides.get(world);
  if (out) return out;
  const at = waldField(world);
  const laid = at ? slideLaid(at) : undefined;
  const path = laid?.path ?? [];
  const last = path.length - 1;
  const ok =
    path.length > 2 &&
    path.every((p, i) => {
      const c = world.cell(...p);
      return (
        world.realm(...p) === 'wald' &&
        (i < last ? c.deco === 'baumrutsche' && c.note === i : c.deco === 'rutschkissen')
      );
    });
  slides.set(world, (out = ok && laid ? { path, laid } : { path: [] }));
  return out;
}

/**
 * Die Felder der Bahn in dieser Welt (unter ihrem Bogen), oben zuerst; leer ohne Wald-Welt oder wenn der Bau sie nicht
 * setzen konnte
 */
export const slideCells = (world: World): readonly Point[] => slideOf(world).path;

/** Der Bogen der Bahn (#175 D5) mit der Stelle je Feld (`arcs`); undefined ohne Rutsche */
export const slideBend = (world: World): Pick<Laid, 'curve' | 'arcs'> | undefined => slideOf(world).laid;

/**
 * Das Randfeld der Krone gleich vor dem Startbrett (eins weiter zum Stamm hin): Von dort geht man auf die Matte; null ohne
 * Rutsche oder wenn es nicht auf der Krone liegt
 */
export function rimOf(world: World): Point | null {
  const path = slideCells(world);
  const deck = crownWalk(world);
  if (path.length < 2 || !deck) return null;
  const [a, b] = [path[0]!, path[1]!];
  const rim: Point = [2 * a[0] - b[0], 2 * a[1] - b[1]];
  return deck.cells.has(key(...rim)) ? rim : null;
}

/**
 * Höhe der Rinne (Oberseite, Blöcke wie `Cell.h`) an der Stelle `s` längs ihres Bogens (0 am Startbrett bis zur Länge
 * des Bogens am Laubkissen): oben auf der Höhe der Krone, unten auf dem Laubkissen, dazwischen geschwungen (oben fast
 * eben, in der Mitte am steilsten, unten flach auslaufend). 0 ohne Rutsche
 */
export function slideZAt(world: World, s: number): number {
  const { path, laid } = slideOf(world);
  const deck = crownWalk(world);
  if (!laid || !deck) return 0;
  const foot = world.cell(...path.at(-1)!).h + CUSHION;
  return foot + (deck.z - foot) * (1 - smooth(s / laid.curve.length));
}

/**
 * Höhe der Rinne bei Fortschritt `p` einer Fahrt (0 am Startbrett bis zur Zahl der Felder am Laubkissen, Stelle auf dem
 * Bogen aus `arcs`); 0 ohne Rutsche
 */
export function slideZ(world: World, p: number): number {
  const laid = slideOf(world).laid;
  return laid ? slideZAt(world, arcAt(laid.arcs, Math.max(0, Math.min(laid.arcs.length - 1, p)))) : 0;
}

/** Sichtbare Länge der Rinne bis zu jedem Feld der Bahn (längs des Bogens samt Höhe, fein aufsummiert; am Start 0) */
function seenOf(world: World, laid: Pick<Laid, 'arcs'>): number[] {
  const out = [0];
  const STEPS = 16;
  let acc = 0;
  for (let i = 0; i < laid.arcs.length - 1; i++) {
    const [a, b] = [laid.arcs[i]!, laid.arcs[i + 1]!];
    for (let k = 0; k < STEPS; k++) {
      const [s, t] = [a + ((b - a) * k) / STEPS, a + ((b - a) * (k + 1)) / STEPS];
      acc += Math.hypot(t - s, slideZAt(world, t) - slideZAt(world, s));
    }
    out.push(acc);
  }
  return out;
}

/** Begehbare Felder am Fuß, nah am Laubkissen, nicht auf der Bahn, vom Baum weg zuerst: Aussteigen und Warteplätze */
export function footSeats(world: World): Point[] {
  const path = slideCells(world);
  if (path.length < 2) return [];
  const end = path.at(-1)!;
  const before = path.at(-2)!;
  const [dx, dy] = [end[0] - before[0], end[1] - before[1]];
  const on = new Set(path.map((p) => key(...p)));
  const ok = (p: Point) => {
    const c = world.cell(...p);
    return (
      !on.has(key(...p)) &&
      world.realm(...p) === 'wald' &&
      !c.deco &&
      !c.solid &&
      Math.abs((standHeight(world, [], ...p) ?? 99) - world.cell(...end).h) <= 1
    );
  };
  // gerade weiter, dann zu den Seiten des Kissens, dann alles bis 3 Felder weit
  const first: Point[] = [
    [end[0] + dx, end[1] + dy],
    [end[0] - dy, end[1] + dx],
    [end[0] + dy, end[1] - dx],
  ];
  const out = first.filter(ok);
  for (let d = 1; d <= 3 && out.length < SEATS; d++)
    for (let y = end[1] - d; y <= end[1] + d; y++)
      for (let x = end[0] - d; x <= end[0] + d; x++) {
        const p: Point = [x, y];
        if (out.length < SEATS && cheb(p, end) === d && ok(p) && !out.some((q) => key(...q) === key(...p))) out.push(p);
      }
  return out;
}

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke der Baumrutsche (je Welt einmal): vom Startbrett (`home`, oben auf der Ebene des Seilzugs) bis auf das
 * Laubkissen (`out`); die Höhe kennt nur das Bild (`slideZ`), gezählt wird die Rinne samt Höhe als Weg (`seen`).
 * Undefined ohne Wald-Welt, ohne Rutsche oder ohne begehbare Krone davor
 */
export function rutscheRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) routes.set(world, buildRoute(world));
  return routes.get(world) ?? undefined;
}

function buildRoute(world: World): RideRoute | null {
  const { path, laid } = slideOf(world);
  const deck = crownWalk(world);
  if (!laid || !deck || !rimOf(world)) return null;
  const seats = footSeats(world);
  const r: RideRoute = {
    path,
    stops: { home: path[0]!, out: path.at(-1)! },
    shed: [],
    seats: { home: seats, out: seats }, // oben ist nur die Figur; folgende Tiere warten ohnehin unten am Seilzug
    on: new Set(path.map((p) => key(...p))),
    solo: true,
    ease: EASE,
    seen: seenOf(world, laid),
    atop: { ride: SEILZUG, deck },
  };
  return rememberBend(r, { curve: laid.curve, arcs: laid.arcs });
}

/** Die Baumrutsche für die Fahr-Engine (`pack.rules.more`): nach der ersten Fahrt gemerkt (`offen`, gespeichert) */
export const baumrutsche: Vehicle = {
  spec: BAUMRUTSCHE_SPEC,
  route: rutscheRoute,
  exit: (_, world, end) => (end === 'out' ? footSeats(world) : []),
  landed(s) {
    if (!stageOf(s.packs, BAUMRUTSCHE)) s.packs = withRide(s.packs, BAUMRUTSCHE, 'offen');
  },
  foot: rutscheFoot,
};

/**
 * Unten antwortet sie sanft, ohne Fahrt (`Vehicle.foot`): Wer gegen die Rinne läuft, stupst sie an (`nudge`: ein Hüpfer
 * und ein Herz, still) und bleibt stehen; wer auf das Laubkissen tritt, wirbelt ein paar Blätter auf (`arrive` wie beim
 * Aufsetzen der Matte, still) und geht weiter. Das Startbrett beantwortet die Fahr-Engine (sein Halt liegt oben)
 */
export function rutscheFoot(s: Pick<Rider, 'animals'>, world: World, x: number, y: number, events: RideEvents) {
  const path = slideCells(world);
  const i = path.findIndex((p) => p[0] === x && p[1] === y);
  if (i < 1) return false;
  if (i < path.length - 1) {
    events.push({ type: 'ride', what: 'nudge', id: BAUMRUTSCHE, x, y });
    return true;
  }
  // auf dem Kissen steht ein Tier: Dann gilt die Begegnung, keine Blätter
  if (!s.animals.some((a) => a.x === x && a.y === y && !a.aloft))
    events.push({ type: 'ride', what: 'arrive', id: BAUMRUTSCHE, x, y });
  return false;
}
