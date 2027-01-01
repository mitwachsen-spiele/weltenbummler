// Die Schneckenbahn, die Rundfahrt des Pilzwalds (#352 F5, Rückmeldung des Vaters vom 31.12.2026: ohne Bahn „eher
// lahm“) – rein, ohne DOM: was die Fahr-Engine über die Bahn wissen muss (`schneckenbahn`, `WorldRules.more`). Schnirkel
// zieht das Blattwägelchen (und ein zweites Blatt dahinter) auf einer festen Moosbahn einmal rund durch den Pilzwald (die
// Moosbahn legt der Bau, mitwachsen-schneckenbahn-place.ts). Eine Schleife mit Halten wie Dattelbahn und
// Glasbodenboot (`RideRoute.halts`, Fahrart aus worlds/fahrt/mitwachsen-ride-halts.ts; gebaut mit dem gemeinsamen
// mitwachsen-ride-loop.ts, keine Kopie): vier Halte, Pilzbett (der erste, dort steigt man zuerst ein), Weltenpilz,
// Tauteich und Tanzkreis, je ein Sitz auf der Moosbahn (`PILZE.bahn.seats`). Man steigt an jedem Halt ein, sie hält an
// jedem anderen kurz; aussteigen geht dort oder unterwegs mit einem Antippen (am nächsten Halt). Sie kommt leer zu dem
// Halt, an dem das Kind wartet. Gefahren wird auf dem gemeinsamen Bogen-Modul wie Dattelbahn und Funkel: Tempo des Zugs
// aus der Länge (`pace` 0,8, keine feste Dauer), im Bild gleichmäßig (`paceOf`), sanft an jedem Halt. Gelenkt wird nie.
// Am Boden: Vor einem Tier auf der Moosbahn wartet sie, das Tier hüpft beiseite. Vom ersten Besuch an da
// (`RideSpec.always`), Glitzi sitzt oben auf Schnirkels Haus (`RideSpec.perch`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Schneckenbahn)

import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { haltLoop, nearby, perWorld, type LoopStop } from '../../mitwachsen-ride-loop';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { pilzField } from './mitwachsen-pilze-feld';
import { SCHNECKENBAHN, bahnLaid } from './mitwachsen-schneckenbahn-place';

export { SCHNECKENBAHN } from './mitwachsen-schneckenbahn-place';
/** Ihr Eintrag in `RIDES` */
export const SCHNECKE_SPEC = RIDES.find((r) => r.id === SCHNECKENBAHN)!;
/**
 * So weit (Felder längs des Bogens) reichen Schnirkel vorn und das zweite Blatt hinten vor und hinter dem Sitz (im
 * ersten Blatt), je ein Feld wie bei Dattelbahn und Funkel: Dreht Schnirkel in einen Bogen, fährt die Bahn schon
 * langsam (`paceOf`)
 */
export const SCHNECKE_HITCH = 1;
/** Über so viele Felder fährt sie mindestens sanft an und hält sanft (`RideRoute.ease`, wie die Dattelbahn) */
export const SCHNECKE_EASE = 5;
/** Die Halte in der Reihe der Runde: Pilzbett (der erste), Weltenpilz, Tauteich, Tanzkreis */
export const SCHNECKE_HALTS = ['pilzbett', 'weltenpilz', 'tauteich', 'tanzkreis'] as const;
export type SchneckeHalt = (typeof SCHNECKE_HALTS)[number];

/**
 * Felder neben dem Sitz `seat`, auf denen man steht und die nicht auf der Moosbahn liegen, ohne festes Ding (über kleine
 * Pilze geht man), nicht im Zuhause, höchstens eine Stufe anders hoch, die nächsten zuerst: Warteplätze und Aussteigen
 */
function beside(world: World, seat: Point, on: ReadonlySet<string>, reach = 2): Point[] {
  const h = world.cell(...seat).h;
  return nearby(
    world,
    seat,
    on,
    reach,
    (c, x, y, z) =>
      !c.solid &&
      !c.ride &&
      (!c.deco || c.deco === 'pilzchen') &&
      !c.garden &&
      c.region === 'pilze' &&
      world.realm(x, y) === 'pilze' &&
      Math.abs(z - h) <= 1,
  );
}

/**
 * Die Halte in dieser Welt: je Halt der Sitz auf der Moosbahn (`seat`), das Ziel, zu dem man dort aussteigt (`toward`,
 * Feld der Welt), und sein Fortschritt auf der Runde (`at`, der erste 0); leer ohne Pilzwald oder Bahn
 */
export type SchneckeStop = LoopStop<SchneckeHalt> & { toward: Point };

/**
 * Die Runde der Schneckenbahn (je Welt einmal, gemeinsame Rundfahrt mit Halten, mitwachsen-ride-loop.ts): vom Sitz am
 * Pilzbett einmal herum zurück dorthin, mit den weiteren Halten am Weltenpilz, am Tauteich und am Tanzkreis (`halts`).
 * Null ohne Pilzwald oder wenn der Bau die Moosbahn nicht legen konnte
 */
const built = perWorld((world) => {
  const at = pilzField(world);
  if (!at) return null;
  return haltLoop({
    laid: bahnLaid(at),
    fits: (p) => world.cell(...p).ride === SCHNECKENBAHN && world.realm(...p) === 'pilze',
    halts: SCHNECKE_HALTS,
    seatOf: (halt) => at(...PILZE.bahn.seats[halt]),
    more: (halt) => ({ toward: at(...PILZE.bahn.toward[halt]) }),
    wait: (home, on) => beside(world, home, on),
    hitch: SCHNECKE_HITCH,
    ease: SCHNECKE_EASE,
  });
});

/** Die Runde der Schneckenbahn in dieser Welt; undefined ohne Pilzwald oder Moosbahn */
export function schneckeRoute(world: World): RideRoute | undefined {
  return built(world)?.r;
}

/** Die vier Halte der Bahn in dieser Welt (Reihe der Runde); leer ohne Bahn */
export const schneckeStops = (world: World): readonly SchneckeStop[] => built(world)?.stops ?? [];

/**
 * Wo die Figur am Halt bei Fortschritt `at` aussteigt (0: am Pilzbett): gleich neben dem Sitz, zuerst die vier Nachbarn
 * (von dort steigt man mit einem Schritt wieder ein), dann schräg daneben, dann weiter weg, je das Feld am nächsten am
 * Ziel des Halts zuerst (zum Pilzbett, zum Antritt des Weltenpilzes, ans Ufer, zum Trittpilz vor dem Karussell)
 */
export function schneckeExit(world: World, at: number): Point[] {
  const r = schneckeRoute(world);
  const stop = schneckeStops(world).find((s) => s.at === at);
  if (!r || !stop) return [];
  const [tx, ty] = stop.toward;
  const ring = (p: Point) => {
    const [dx, dy] = [Math.abs(p[0] - stop.seat[0]), Math.abs(p[1] - stop.seat[1])];
    return dx + dy === 1 ? 0 : Math.max(dx, dy) === 1 ? 1 : 2;
  };
  const toGoal = (p: Point) => Math.hypot(p[0] - tx, p[1] - ty);
  return beside(world, stop.seat, r.on).sort((p, q) => ring(p) - ring(q) || toGoal(p) - toGoal(q));
}

/**
 * Die Schneckenbahn für die Fahr-Engine: Eintrag, Runde mit vier Halten, aussteigen an jedem Halt neben dem Sitz zum
 * Ziel des Halts hin, nach der ersten Fahrt gemerkt (wie jede Rundfahrt mit `always`)
 */
export const schneckenbahn: Vehicle = {
  spec: SCHNECKE_SPEC,
  route: schneckeRoute,
  exit: (_, world) => schneckeExit(world, 0),
  exitAt: (_, world, at) => schneckeExit(world, at),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, SCHNECKENBAHN);
  },
};
