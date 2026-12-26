// Die Dattelbahn, die Rundfahrt der Wüstenwelt (#217 Aufgabe 8, Entwurf „Rundfahrt: die Dattelbahn“) – rein, ohne DOM:
// was die Fahr-Engine über die Bahn wissen muss (`dattelbahn`, `WorldRules.more`). Eine kleine Lok mit zwei Bankwagen
// fährt auf einem niedrigen Bohlengleis einmal rund durch die Wüste (das Gleis legt der Bau,
// mitwachsen-dattelbahn-place.ts): von der Oase an der großen Düne vorbei auf den Pyramiden-Vorplatz, über den Kamm der
// singenden Düne und durch den Palmenhain zurück. Sie ist die erste Schleife mit Halten (`RideRoute.halts`, Fahrart aus
// Aufgabe 7, worlds/fahrt/mitwachsen-ride-halts.ts; gebaut mit mitwachsen-ride-loop.ts wie das Glasbodenboot): drei
// Halte, Oase (der erste), Dünenrutsche und Vorplatz, je ein Sitz auf dem Gleis gleich neben der Bohle mit dem Schild
// (`SAND.bahn.seats`, `SAND.stops`). Man steigt an jedem Halt ein, sie hält an jedem anderen kurz, man steigt dort aus
// oder unterwegs per Antippen; sie kommt leer zu dem Halt, an dem das Kind wartet. Gefahren wird auf dem gemeinsamen Bogen-Modul wie Funkel und die Schneeraupe: Tempo aus der Länge
// (`pace`, keine feste Dauer), im Bild gleichmäßig (`RideRoute.seen`, `paceOf`), sanft an jedem Halt. Am Boden: Vor
// einem Tier auf dem Gleis wartet sie, das Tier hüpft beiseite. Vom ersten Besuch an da (`RideSpec.always`), Glitzi sitzt
// oben auf dem Sonnendach der Lok (`RideSpec.perch`). Fährt sie mit dem Kind über den Kamm der singenden Düne, tanzen die
// Körner wie zu Fuß, summen tut die Düne dabei höchstens einmal je Spieltag (`bahnHum`, mitwachsen-sand-orte.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Dattelbahn)

import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { haltLoop, nearby, perWorld, type LoopStop } from '../../mitwachsen-ride-loop';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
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
/** Die Halte in der Reihe der Runde: Oase (der erste), Dünenrutsche, Vorplatz */
export const BAHN_HALTS = ['oase', 'rutsche', 'vorplatz'] as const;
export type BahnHalt = (typeof BAHN_HALTS)[number];

/**
 * Felder neben dem Sitz `seat`, auf denen man steht und die nicht Gleis sind, ohne Ding (die Bohle mit dem Schild ist
 * eins), höchstens eine Stufe anders hoch, die nächsten zuerst: Warteplätze und Aussteigen
 */
function beside(world: World, seat: Point, on: ReadonlySet<string>): Point[] {
  const h = world.cell(...seat).h;
  return nearby(
    world,
    seat,
    on,
    2,
    (c, x, y, z) =>
      !c.solid &&
      !c.ride &&
      !c.deco &&
      !c.garden &&
      c.region === 'sand' &&
      world.realm(x, y) === 'sand' &&
      Math.abs(z - h) <= 1,
  );
}

/**
 * Die Halte in dieser Welt: je Halt der Sitz auf dem Gleis (`seat`), die Bohle mit dem Schild daneben (`board`) und sein
 * Fortschritt auf der Runde (`at`, der erste 0); leer ohne Wüste oder Bahn
 */
export type BahnStop = LoopStop<BahnHalt> & { board: Point };

/**
 * Die Runde der Dattelbahn (je Welt einmal, gemeinsame Rundfahrt mit Halten, mitwachsen-ride-loop.ts): vom Sitz an der
 * Oase einmal herum zurück dorthin, mit den weiteren Halten an der Rutsche und auf dem Vorplatz (`halts`). Null ohne
 * Wüste oder wenn der Bau das Gleis nicht legen konnte
 */
const built = perWorld((world) => {
  const at = sandField(world);
  if (!at) return null;
  return haltLoop({
    laid: bahnLaid(at),
    fits: (p) => world.cell(...p).ride === DATTELBAHN && world.realm(...p) === 'sand',
    halts: BAHN_HALTS,
    seatOf: (halt) => at(...SAND.bahn.seats[halt]),
    more: (halt) => ({ board: at(...SAND.stops[halt]) }),
    wait: (home, on) => beside(world, home, on),
    hitch: BAHN_HITCH,
    ease: BAHN_EASE,
  });
});

/** Die Runde der Dattelbahn in dieser Welt; undefined ohne Wüste oder Gleis */
export function bahnRoute(world: World): RideRoute | undefined {
  return built(world)?.r;
}

/** Die drei Halte der Bahn in dieser Welt (Reihe der Runde); leer ohne Bahn */
export const bahnStops = (world: World): readonly BahnStop[] => built(world)?.stops ?? [];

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
      bahnHum(s.tick, s.day, p[0], p[1], events);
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
