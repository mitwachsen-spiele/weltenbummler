// Die Fahrt einer Rutsche nur bergab mit Startplatz oben und Landeplatz unten (#235 W7, aus der Dünenrutsche der Wüste
// gezogen, #217 Aufgabe 6) – rein, ohne DOM, für Pakete: die Bahn als Felder unter einem gemeinsamen Bogen (`Laid`,
// vom Paket gelegt und vom Bau gesetzt; geprüft, ob jedes Feld trägt, was der Bau dort hinlegte), die Höhe der Rinne
// längs des Bogens (`profileAt`: oben fast eben, in der Mitte am steilsten, unten flach auslaufend), die sichtbare
// Länge samt Höhe als Weg (`RideRoute.seen`), die Plätze zum Aussteigen am Fuß und die Strecke für die Fahr-Engine
// (nur die Figur oben, folgende Tiere warten unten, sanft an- und auslaufen, keine feste Dauer). Was eine Rutsche davon
// unterscheidet, sagt ihr Paket in `SlideSpec` (Kennung, Welt, Bahn, Felder, Höhe oben und unten, was ein Platz zum
// Aussteigen sein darf). Pakete importieren einander nicht, darum liegt das hier: Die Dünenrutsche der Wüste
// (worlds/sand/mitwachsen-sand-rutsche.ts) und die Muschelrutsche der Wasserwelt
// (worlds/wasser/mitwachsen-wasser-rutsche.ts) fahren darauf. Die Höhe kommt aus dem gemeinsamen Glätte-Baustein der
// Rutschen (src/lib/games/slide-slope.ts, #352 F4): `easeSlope` hier, `stairSlope` für die Rutschen über Stufen des
// Geländes (`stairSlopeOf`: Rodelreifen, Regenbogen- und Obsidianrutsche).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wüstenwelt“, Dünenrutsche, und „Die Wasserwelt“, Muschelrutsche)

import { arcOfBend, bendFor, rememberBend, type Laid } from '../../lib/games/bend';
import { poseOnBend } from '../../lib/games/bend-pose';
import { arcAt, cellsAlong, roundPath } from '../../lib/games/curve';
import type { Dir } from '../../lib/games/front';
import { easeSlope, stairSlope, type Slope } from '../../lib/games/slide-slope';
import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { RideId } from '../../data/games/mitwachsen-rides';
import type { Cell } from './mitwachsen-cell';
import { key } from './mitwachsen-ride-kit';
import type { RideRoute } from './mitwachsen-rider';
import { standHeight, type World } from './mitwachsen-world';

/**
 * Höhe der Rinne (Oberseite, Blöcke wie `Cell.h`) an der Stelle `s` eines Bogens der Länge `length`: oben `top` (der
 * Startplatz), unten `foot` (der Landeplatz), dazwischen geschwungen (oben fast eben, in der Mitte am steilsten, unten
 * flach auslaufend); der gemeinsame Glätte-Baustein der Rutschen (`easeSlope`)
 */
export const profileAt = easeSlope;

const slopes = new WeakMap<World, WeakMap<RideRoute, Slope | null>>();
/**
 * Die glatte Bahn einer Rutsche über Stufen des Geländes (#352 F4: Rodelreifen, Regenbogen- und Obsidianrutsche, bis
 * dahin Stufe für Stufe `heightUnder`): `stairSlope` längs des Bogens der Strecke `r` über die Höhen der Felder der Welt
 * `world`, oben auf dem Startfeld, unten auf dem Landeplatz; je Welt und Strecke einmal (dieselbe Strecke in einer
 * anderen Welt liest deren Höhen). Undefined ohne Bogen
 */
export function stairSlopeOf(r: RideRoute, world: World): Slope | undefined {
  let mine = slopes.get(world);
  if (!mine) slopes.set(world, (mine = new WeakMap()));
  if (!mine.has(r)) {
    const b = bendFor(r);
    mine.set(r, b ? stairSlope(b.curve, (x, y) => world.cell(x, y).h) : null);
  }
  return mine.get(r) ?? undefined;
}

/**
 * Höhe einer Rutsche über Stufen bei Fortschritt `p` ihrer Fahrt (Felder der Strecke `r`, rückwärts mit `back`): die
 * glatte Bahn (`stairSlopeOf`) an der Stelle des Bogens, an der auch die Lage liegt (`arcOfBend`, wie `poseOnBend`).
 * Ohne Bogen die Höhe des Felds
 */
export function stairZ(r: RideRoute, world: World, p: number, back = false): number {
  const b = bendFor(r);
  const slope = stairSlopeOf(r, world);
  const q = Math.max(0, Math.min(r.path.length - 1, p));
  if (!b || !slope) {
    const [x, y] = r.path[Math.round(q)] ?? [0, 0];
    return world.cell(x, y).h;
  }
  return slope.at(arcOfBend(b, q, back));
}

/**
 * Die Bahn auf dem Bogen in Feldern der Welt (`at`): die Wegpunkte `pts` [quer, nach Norden] abgebildet, jede Ecke ein
 * Kreisbogen mit ihrem Halbmesser aus `radii` (an den Enden 0; `roundPath`, gemeinsames Bogen-Modul), die Felder darunter
 * (`cellsAlong`: je Feld ein Schritt, Start und Landeplatz genau auf ihren Feldern). Hängt nur an der Lage: Der Bau setzt
 * die Rinne auf dieselben Felder, auf denen später die Strecke fährt (`Laid.path`). Für Muschel- und Hutrutsche (#298 PZ8)
 */
export function laidFrom(
  pts: readonly (readonly [number, number])[],
  radii: readonly number[],
  at: (u: number, v: number) => Point,
): Laid {
  const curve = roundPath(
    pts.map(([u, v]) => at(u, v)),
    radii,
  );
  const { path, arcs } = cellsAlong(curve);
  return { curve, path, arcs };
}

/**
 * Höhe eines Felds unter der Rinne (Feld `i`, Stellen `arcs` längs des Bogens, Rinne von `top` bis `foot`): ganz,
 * höchstens so hoch, dass die Rinne am tiefsten Punkt über dem Feld (am Ende zum Landeplatz hin) noch `bed` über ihm
 * liegt, nie unter dem Boden der Welt (`floor`). Für Dünen-, Muschel- und Hutrutsche (#298 PZ8)
 */
export const fieldHeightFor =
  (floor: number, bed: number) =>
  (top: number, foot: number, laid: Pick<Laid, 'arcs' | 'curve'>, i: number): number => {
    const s = Math.min(laid.curve.length, (laid.arcs[i] ?? 0) + 0.5);
    return Math.max(floor, Math.floor(profileAt(top, foot, laid.curve.length, s) - bed));
  };

/** Was eine Rutsche über sich sagt */
export type SlideSpec = {
  id: RideId;
  /** ihre Welt: Bahn und Plätze zum Aussteigen liegen darin */
  realm: RegionId;
  /** die Bahn auf dem Bogen in dieser Welt (oben zuerst); undefined ohne ihre Welt */
  laid(world: World): Laid | undefined;
  /** trägt das Feld `i` von `last` (0 oben, `last` der Landeplatz), was der Bau dort hinlegte? */
  holds(c: Cell, i: number, last: number): boolean;
  /** so hoch liegt die Rinne oben auf dem Startplatz und unten auf dem Landeplatz (Blöcke) */
  top: number;
  foot: number;
  /** darf man auf diesem Feld neben dem Landeplatz aussteigen (frei und begehbar prüft die Fahrt selbst)? Ohne: kein Ding darauf */
  seat?(c: Cell): boolean;
  /** über so viele Felder läuft sie sanft an und aus (`RideRoute.ease`) */
  ease: number;
  /** so viele Takte nach dem Einsteigen geht es los (`RideRoute.depart`) */
  depart: number;
};

/** So viele Warteplätze am Fuß für folgende Tiere */
const SEATS = 8;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Eine Rutsche auf diesem Weg (`slideRun`): Bahn, Höhe, Plätze am Fuß, Strecke und Lage der Schale */
export type SlideRun = {
  /** Die Felder der Bahn in dieser Welt (unter ihrem Bogen), oben zuerst; leer ohne Welt oder wenn der Bau sie nicht setzen konnte */
  cells: (world: World) => readonly Point[];
  /** Der Bogen der Bahn mit der Stelle je Feld (`arcs`); undefined ohne Rutsche */
  bend: (world: World) => Pick<Laid, 'curve' | 'arcs'> | undefined;
  /** Höhe der Rinne an der Stelle `s` längs ihres Bogens; 0 ohne Rutsche */
  zAt: (world: World, s: number) => number;
  /** Höhe der Rinne bei Fortschritt `p` einer Fahrt (Felder, Stelle auf dem Bogen aus `arcs`); 0 ohne Rutsche */
  z: (world: World, p: number) => number;
  /** Begehbare Felder am Fuß, nah am Landeplatz, nicht auf der Bahn, gerade weiter zuerst: Aussteigen und Warteplätze */
  seats: (world: World) => Point[];
  /** Die Strecke (je Welt einmal); undefined ohne Rutsche */
  route: (world: World) => RideRoute | undefined;
  /** Lage der Schale bei Fortschritt `p`: genau auf dem Bogen, Höhe der Rinne, stufenloser Kurs */
  poseAt: (world: World, p: number) => { x: number; y: number; z: number; yaw: number; dir: Dir };
};

/** Die Bahn einer Rutsche in einer Welt: Felder und Bogen (ohne Bogen, wenn der Bau sie nicht setzen konnte) */
type Slide = { path: readonly Point[]; laid?: Laid };

/** Die Bahn der Rutsche `spec` in dieser Welt, wenn jedes Feld trägt, was der Bau dort hinlegte */
function slideIn(spec: SlideSpec, world: World): Slide {
  const laid = spec.laid(world);
  const path = laid?.path ?? [];
  const last = path.length - 1;
  const ok =
    path.length > 2 && path.every((p, i) => world.realm(...p) === spec.realm && spec.holds(world.cell(...p), i, last));
  return ok && laid ? { path, laid } : { path: [] };
}

/** Sichtbare Länge der Rinne bis zu jedem Feld der Bahn (längs des Bogens samt Höhe `zAt`, fein aufsummiert; am Start 0) */
function seenOf(laid: Pick<Laid, 'arcs'>, zAt: (s: number) => number): number[] {
  const out = [0];
  const STEPS = 16;
  let acc = 0;
  for (let i = 0; i < laid.arcs.length - 1; i++) {
    const [a, b] = [laid.arcs[i]!, laid.arcs[i + 1]!];
    for (let k = 0; k < STEPS; k++) {
      const [s, t] = [a + ((b - a) * k) / STEPS, a + ((b - a) * (k + 1)) / STEPS];
      acc += Math.hypot(t - s, zAt(t) - zAt(s));
    }
    out.push(acc);
  }
  return out;
}

/** Begehbare Felder am Fuß der Bahn `path`: gerade weiter, dann zu den Seiten des Landeplatzes, dann bis 3 Felder weit */
function seatsOf(spec: SlideSpec, world: World, path: readonly Point[]): Point[] {
  if (path.length < 2) return [];
  const end = path.at(-1)!;
  const before = path.at(-2)!;
  const [dx, dy] = [end[0] - before[0], end[1] - before[1]];
  const on = new Set(path.map((p) => key(...p)));
  const ok = (p: Point) => {
    const c = world.cell(...p);
    return (
      !on.has(key(...p)) &&
      world.realm(...p) === spec.realm &&
      (spec.seat ? spec.seat(c) : !c.deco) &&
      !c.solid &&
      Math.abs((standHeight(world, [], ...p) ?? 99) - world.cell(...end).h) <= 1
    );
  };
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

/** Die Strecke der Bahn: vom Startplatz (`home`) zum Landeplatz (`out`), nur die Figur oben, Tiere warten unten */
function routeOf(spec: SlideSpec, path: readonly Point[], laid: Laid, foot: Point[], seen: number[]): RideRoute {
  const r: RideRoute = {
    path,
    stops: { home: path[0]!, out: path.at(-1)! },
    shed: [],
    seats: { home: foot, out: foot }, // oben ist nur die Figur; folgende Tiere warten unten am Landeplatz
    on: new Set(path.map((p) => key(...p))),
    solo: true,
    ease: spec.ease,
    depart: spec.depart,
    seen,
  };
  return rememberBend(r, { curve: laid.curve, arcs: laid.arcs });
}

/** Die Fahrt der Rutsche `spec`: alles je Welt gemerkt */
export function slideRun(spec: SlideSpec): SlideRun {
  const slides = new WeakMap<World, Slide>();
  const slideOf = (world: World): Slide => {
    const had = slides.get(world);
    if (had) return had;
    const out = slideIn(spec, world);
    slides.set(world, out);
    return out;
  };
  const zAt = (world: World, s: number) => {
    const { path, laid } = slideOf(world);
    if (!laid) return 0;
    const top = world.cell(...path[0]!).h + spec.top;
    const foot = world.cell(...path.at(-1)!).h + spec.foot;
    return profileAt(top, foot, laid.curve.length, s);
  };
  const z = (world: World, p: number) => {
    const laid = slideOf(world).laid;
    return laid ? zAt(world, arcAt(laid.arcs, Math.max(0, Math.min(laid.arcs.length - 1, p)))) : 0;
  };
  const seats = (world: World) => seatsOf(spec, world, slideOf(world).path);
  const routes = new WeakMap<World, RideRoute | null>();
  const route = (world: World) => {
    if (!routes.has(world)) {
      const { path, laid } = slideOf(world);
      routes.set(
        world,
        laid
          ? routeOf(
              spec,
              path,
              laid,
              seats(world),
              seenOf(laid, (s) => zAt(world, s)),
            )
          : null,
      );
    }
    return routes.get(world) ?? undefined;
  };
  const poseAt = (world: World, p: number) => {
    const r = route(world);
    const b = r && bendFor(r);
    const path = slideOf(world).path;
    const q = Math.max(0, Math.min(path.length - 1, p));
    if (!b) return { x: path[0]?.[0] ?? 0, y: path[0]?.[1] ?? 0, z: z(world, q), yaw: 0, dir: 's' as Dir };
    const pose = poseOnBend(b, q);
    return { x: pose.x, y: pose.y, z: z(world, q), yaw: pose.yaw, dir: pose.dir };
  };
  return { cells: (world) => slideOf(world).path, bend: (world) => slideOf(world).laid, zAt, z, seats, route, poseAt };
}
