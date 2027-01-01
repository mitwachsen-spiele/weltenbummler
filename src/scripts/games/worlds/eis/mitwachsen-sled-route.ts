// Strecke des Schlittens von Halt zu Halt – rein, ohne DOM, je Welt einmal berechnet: Im Kessel und im Gang folgt sie
// den Feldern mit `ride` (gebaut von mitwachsen-sled-ground.ts), durch Tür und Bucht geht sie gerade bei u = −2 der
// Torplatte (neben Platte und Platz des Pinguins, `BESIDE`) und weiter in die Lichtung, solange es geht (bis
// `STRAIGHT` Reihen; vor der Bucht liegen oft Teich, Fels oder Busch), dann auf dem günstigsten Weg (`costs`) zum Halt
// auf der Lichtung (`lichtungStop`): direkt außen an der Plattform des Eistor-Portals am Bett, auf der Linie des Weltpfads. Auf der
// Lichtung liegt sie nie im Feld (die Lichtung bleibt mit und ohne Paket gleich), nur hier.
// Dazu je Halt 8 feste Warteplätze für die folgenden Tiere, abseits von Strecke und dem freien Platz hinter dem Halt.
// Der Teil auf der Lichtung (gerade Reihen, Wegsuche, Halt, Warteplätze) steht in mitwachsen-ride-sled.ts: Den muss auch
// der Traktor der Wald-Welt kennen (#147 Aufgabe 7).
// Seit #175 Aufgabe D4 fährt er auf dem gemeinsamen Bogen-Modul wie der Traktor (`sledBend` in mitwachsen-ride-sled.ts):
// Die Treppe der Schneespur wird zur geschwungenen Linie, durch die Tür bleibt sie gerade auf ihrer Spur, an den Halten
// läuft sie gerade an; für die Regeln zählen die Felder unter dem Bogen (`path`), das Rentier zieht den Schlitten an
// einer Deichsel (`SLED_HITCH`), in engen Bögen fährt er langsamer.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Schlitten“)

import { SLOW_WIDTH, SNUG_WIDE, rememberBend } from '../../../../lib/games/bend';
import { paceOf } from '../../../../lib/games/bend-stair';
import type { Point, RegionId } from '../../../../data/games/mitwachsen';
import { grow, sledLane, sledSeats, type StopStage } from '../../mitwachsen-ride-sled';
import type { RideRoute } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { key } from './mitwachsen-flood';
import { postOf, yardOf } from './mitwachsen-sled-ground';

export {
  RIDE_SEATS,
  STOP_STAGES,
  STRAIGHT,
  TIGHT,
  lichtungStop,
  onFootpath,
  trackAt,
  type StopStage,
} from '../../mitwachsen-ride-sled';

/**
 * Die Strecke: `path` vom Halt im Kessel (`stops.home`) bis zum Halt auf der Lichtung (`stops.out`), Feld
 * für Feld; das Feld des Laternenpfahls am Halt im Kessel (`shed`, fest wie eine Wand), die Warteplätze je Halt, alle Felder der Strecke (`on`, "x,y") und die Ausweichstufe
 * des Halts auf der Lichtung (`stage`, 0 im Wunschbereich)
 */
export type Route = RideRoute & { stage: StopStage };

/** So weit (Felder längs des Bogens) läuft das Schlittenrentier vor dem Schlitten (Deichsel) */
export const SLED_HITCH = 1;
/**
 * Bögen mindestens so weit (Halbmesser, Felder) fährt er ohne Langsamer an engen Stellen (`sharpAt`); enger hält das
 * Tempo je Feld (`paced`) die Drehung je Bild unter `TURN` (wie der Zug, `TRAIN_WIDE`). Der Wert steht im gemeinsamen
 * Bogen-Modul (`SNUG_WIDE`), Schnirkel im Pilzwald nimmt ihn auch
 */
export const SLED_WIDE = SNUG_WIDE;
/** Über so viele Felder fährt er sanft an und hält sanft (`RideRoute.ease`), wie Zug und Traktor */
export const SLED_EASE = 3;

const routes = new WeakMap<World, Route | null>();
/**
 * Die Strecke des Schlittens in dieser Welt (je Welt einmal): undefined ohne Paket der Eis-Welt (keine Felder mit
 * `ride`) oder ohne Weg; dann gibt es keinen Schlitten, und man geht zu Fuß wie bisher
 */
export function sledRoute(world: World): Route | undefined {
  if (!routes.has(world)) routes.set(world, build(world) ?? null);
  return routes.get(world) ?? undefined;
}

function build(world: World): Route | undefined {
  const lane = sledLane(world);
  if (!lane) return undefined;
  const { stop, path, bend: laid } = lane; // die Felder unter dem Bogen (#175 D4)
  const home = path[0]!;
  const [bx, by] = lane.stair[1]!;
  const back: Point = [home[0] - bx, home[1] - by];
  const shed = [postOf(home, back)];
  const on = new Set(path.map((p) => key(...p)));
  const keep = new Set([...grow(path, 1), ...grow(yardOf(home, back), 1)]);
  const seats = (realm: RegionId, at: Point) => sledSeats(world, realm, at, keep);
  const r: Route = {
    path,
    stops: { home, out: stop.at },
    shed,
    seats: { home: seats('eis', home), out: seats('lichtung', stop.at) },
    on,
    stage: stop.stage,
    ...(laid && {
      ...paceOf(laid, SLED_HITCH, SLED_WIDE, SLOW_WIDTH, SLED_EASE),
      ease: SLED_EASE,
      both: true as const,
    }),
  };
  return laid ? rememberBend(r, { curve: laid.curve, arcs: laid.arcs }) : r;
}
