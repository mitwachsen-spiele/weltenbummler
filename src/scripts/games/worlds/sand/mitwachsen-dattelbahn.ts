// Die Dattelbahn, die Rundfahrt der Wüstenwelt (#217 Aufgabe 8, Entwurf „Rundfahrt: die Dattelbahn“) – rein, ohne DOM:
// was die Fahr-Engine über die Bahn wissen muss (`dattelbahn`, `WorldRules.more`). Eine kleine Lok mit zwei Bankwagen
// fährt auf einem niedrigen Bohlengleis einmal rund durch die Wüste (das Gleis legt der Bau,
// mitwachsen-dattelbahn-place.ts): von der Oase an der großen Düne vorbei auf den Pyramiden-Vorplatz, über den Kamm der
// singenden Düne und durch den Palmenhain zurück. Sie ist die erste Schleife mit Halten (`RideRoute.halts`, Fahrart aus
// Aufgabe 7, worlds/fahrt/mitwachsen-ride-halts.ts): drei Halte, Oase (der erste), Dünenrutsche und Vorplatz, je ein Sitz
// auf dem Gleis gleich neben der Bohle mit dem Schild (`SAND.bahn.seats`, `SAND.stops`). Man steigt an jedem Halt ein,
// sie hält an jedem anderen kurz, man steigt dort aus oder unterwegs per Antippen; sie kommt leer zu dem Halt, an dem das
// Kind wartet. Gefahren wird auf dem gemeinsamen Bogen-Modul wie Funkel und die Schneeraupe: Tempo aus der Länge
// (`pace`, keine feste Dauer), im Bild gleichmäßig (`RideRoute.seen`, `paceOf`), sanft an jedem Halt. Am Boden: Vor
// einem Tier auf dem Gleis wartet sie, das Tier hüpft beiseite. Vom ersten Besuch an da (`RideSpec.always`), Glitzi sitzt
// oben auf dem Sonnendach der Lok (`RideSpec.perch`). Fährt sie mit dem Kind über den Kamm der singenden Düne, tanzen die
// Körner wie zu Fuß, summen tut die Düne dabei höchstens einmal je Spieltag (`bahnHum`, mitwachsen-sand-orte.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Dattelbahn)

import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { SLOW_WIDTH, WIDE, rememberBend } from '../../../../lib/games/bend';
import { paceOf } from '../../../../lib/games/bend-stair';
import { key, loopOk } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';
import { DATTELBAHN, bahnLaid } from './mitwachsen-dattelbahn-place';
import { DUNE_NOTE } from './mitwachsen-sand';
import { bahnHum } from './mitwachsen-sand-orte';
import { sandField } from './mitwachsen-sand-rutsche';

export { DATTELBAHN } from './mitwachsen-dattelbahn-place';
/** Ihr Eintrag in `RIDES` */
export const BAHN_SPEC = RIDES.find((r) => r.id === DATTELBAHN)!;
/**
 * So weit (Felder längs des Bogens) fahren Lok und hinterer Bankwagen vor und hinter dem Sitz (im ersten Bankwagen), je
 * ein Feld wie bei Funkel: Dreht die Lok in einen Bogen, fährt die Bahn schon langsam (`paceOf`)
 */
export const BAHN_HITCH = 1;
/** Über so viele Felder fährt sie mindestens sanft an und hält sanft (`RideRoute.ease`, wie Funkel) */
export const BAHN_EASE = 5;
/** So viele Warteplätze am Halt der Oase für folgende Tiere */
const WAIT = 8;
/** Die Halte in der Reihe der Runde: Oase (der erste), Dünenrutsche, Vorplatz */
export const BAHN_HALTS = ['oase', 'rutsche', 'vorplatz'] as const;
export type BahnHalt = (typeof BAHN_HALTS)[number];

/**
 * Felder neben dem Sitz `seat`, auf denen man steht und die nicht Gleis sind, ohne Ding (die Bohle mit dem Schild ist
 * eins), höchstens eine Stufe anders hoch, die nächsten zuerst: Warteplätze und Aussteigen
 */
function beside(world: World, [sx, sy]: Point, on: ReadonlySet<string>): Point[] {
  const out: { p: Point; d: number }[] = [];
  const h = world.cell(sx, sy).h;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const [x, y] = [sx + dx, sy + dy];
      const c = world.cell(x, y);
      const z = standHeight(world, [], x, y);
      if (
        (dx || dy) &&
        !c.solid &&
        !c.ride &&
        !c.deco &&
        !c.garden &&
        c.region === 'sand' &&
        world.realm(x, y) === 'sand' &&
        z !== null &&
        Math.abs(z - h) <= 1 &&
        !on.has(key(x, y))
      )
        out.push({ p: [x, y], d: Math.hypot(dx, dy) });
    }
  return out.sort((a, b) => a.d - b.d).map((o) => o.p);
}

/**
 * Die Halte in dieser Welt: je Halt der Sitz auf dem Gleis (`seat`), die Bohle mit dem Schild daneben (`board`) und sein
 * Fortschritt auf der Runde (`at`, der erste 0); leer ohne Wüste oder Bahn
 */
export type BahnStop = { halt: BahnHalt; seat: Point; board: Point; at: number };

const routes = new WeakMap<World, { r: RideRoute; stops: BahnStop[] } | null>();
/**
 * Die Runde der Dattelbahn (je Welt einmal): vom Sitz an der Oase einmal herum zurück dorthin, mit den weiteren Halten an
 * der Rutsche und auf dem Vorplatz (`halts`). Undefined ohne Wüste oder wenn der Bau das Gleis nicht legen konnte
 */
export function bahnRoute(world: World): RideRoute | undefined {
  return built(world)?.r;
}

/** Die drei Halte der Bahn in dieser Welt (Reihe der Runde); leer ohne Bahn */
export const bahnStops = (world: World): readonly BahnStop[] => built(world)?.stops ?? [];

function built(world: World) {
  if (!routes.has(world)) routes.set(world, build(world));
  return routes.get(world) ?? undefined;
}

function build(world: World): { r: RideRoute; stops: BahnStop[] } | null {
  const at = sandField(world);
  if (!at) return null;
  const laid = bahnLaid(at);
  const { path } = laid;
  const ok = path.every((p) => world.cell(...p).ride === DATTELBAHN && world.realm(...p) === 'sand');
  if (!ok || path.length < 3) return null;
  const stops = BAHN_HALTS.map((halt): BahnStop | undefined => {
    const seat = at(...SAND.bahn.seats[halt]);
    const i = halt === 'oase' ? 0 : path.findIndex((p, k) => k > 0 && p[0] === seat[0] && p[1] === seat[1]);
    return i < 0 ? undefined : { halt, seat, board: at(...SAND.stops[halt]), at: i };
  });
  if (stops.some((s) => !s) || stops[0]!.seat[0] !== path[0]![0] || stops[0]!.seat[1] !== path[0]![1]) return null;
  const on = new Set(path.map((p) => key(...p)));
  const home = path[0]!;
  const seats = beside(world, home, on).slice(0, WAIT);
  const r: RideRoute = {
    path,
    stops: { home, out: home },
    shed: [],
    seats: { home: seats, out: seats },
    on,
    loop: true,
    halts: stops.slice(1).map((s) => s!.at),
    ease: BAHN_EASE,
    ...paceOf(laid, BAHN_HITCH, WIDE, SLOW_WIDTH, BAHN_EASE),
  };
  if (!loopOk(r)) return null;
  return { r: rememberBend(r, { curve: laid.curve, arcs: laid.arcs }), stops: stops as BahnStop[] };
}

/**
 * Wo die Figur am Halt bei Fortschritt `at` aussteigt (0: an der Oase): auf die Bohle mit dem Schild, sonst die Felder
 * daneben, die nächsten zuerst
 */
function exit(world: World, at: number): Point[] {
  const r = bahnRoute(world);
  const stop = bahnStops(world).find((s) => s.at === at);
  return r && stop ? [stop.board, ...beside(world, stop.seat, r.on)] : [];
}

/**
 * Unterwegs (`Vehicle.pass`, je Takt): Fährt sie mit dem Kind über den Kamm der singenden Düne (`DUNE_NOTE.kamm`),
 * antwortet die Düne wie zu Fuß (tanzende Körner); summen tut sie dabei höchstens einmal je Spieltag (`bahnHum`)
 */
const pass: NonNullable<Vehicle['pass']> = (s, world, from, events) => {
  const ride = s.ride;
  const r = bahnRoute(world);
  if (!ride || ride.id !== DATTELBAHN || !r) return;
  const len = r.path.length - 1;
  const cells: number[] = [];
  if (from <= ride.pos) for (let i = Math.floor(from) + 1; i <= Math.floor(ride.pos); i++) cells.push(i);
  else for (let i = Math.floor(from) + 1; i <= len + Math.floor(ride.pos); i++) cells.push(i % len);
  for (const i of cells) {
    const p = r.path[i];
    if (p && world.cell(...p).note === DUNE_NOTE.kamm) {
      bahnHum(s.tick, s.day, p[0], p[1], events as unknown as Parameters<typeof bahnHum>[4]);
      return;
    }
  }
};

/**
 * Die Dattelbahn für die Fahr-Engine: Eintrag, Runde mit drei Halten, aussteigen an jedem Halt auf die Bohle, nach der
 * ersten Fahrt gemerkt (wie jede Rundfahrt mit `always`), die singende Düne im Vorbeifahren (`pass`)
 */
export const dattelbahn: Vehicle = {
  spec: BAHN_SPEC,
  route: bahnRoute,
  exit: (_, world) => exit(world, 0),
  exitAt: (_, world, at) => exit(world, at),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, DATTELBAHN);
  },
  pass,
};
