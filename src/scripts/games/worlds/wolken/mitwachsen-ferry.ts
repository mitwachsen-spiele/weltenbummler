// Die Trage-Wölkchen der Wolkenwelt – rein, ohne DOM: was die Fahr-Engine über sie wissen muss (`FERRIES`,
// `WorldRules.more` aus dem Welt-Paket der Wolkenwelt; Lieferung 5 des Plans docs/games/wolkenwelt.md, Teil B und Spike
// „Entwurf ferry“). Zwei kleine Wölkchen mit Gesicht tragen die Figur auf die Sternwolke und zurück: T1 vom Gipfel des
// Regenbogenbergs, T2 vom Nordrand der Blütenwolke. Sie sind Spielgeräte wie der Rodelreifen (`RideSpec.ferry`): immer
// da, ohne Stufe; nach der ersten Fahrt merkt der Spielstand `offen` (dann lockt der Halt nicht mehr). Einsteigen wie
// überall (hineinlaufen oder antippen), in den ersten 2 s steigt ein Pfeil weg wieder aus, unterwegs ist jeder Druck ein
// Winken, am Ziel steigt die Figur nach 1 s auf ein Feld der Insel aus. Steht die Figur am leeren Halt, schwebt das
// Wölkchen leer herbei (Fahr-Engine). Die Strecke ist ein Feldweg über den Himmel (`flightPath`), es fliegt
// (`RideRoute.air`): Die Figur steht in den Regeln auf dem Feld darunter, die Höhe kennt nur das Bild
// (mitwachsen-ferry-look.ts); auf dem Himmel steigt niemand aus. Folgende Tiere warten schon drüben (die Warteplätze
// eines Halts liegen am anderen Ende, der Trick des Rodelreifens), das Bild lässt sie auf Mini-Wölkchen hinüberschweben.
// Glitzi, der Begleiter, fliegt nebenher (kein Tunnel).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Trage-Wölkchen)

import { SLOW_WIDTH, flyLine, rememberBend } from '../../../../lib/games/bend';
import { flightPath } from '../../../../lib/games/flight';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { WOLKEN, type Ferry } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import { stageOf, withRide } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';
import type { Cell } from '../../mitwachsen-cell';
import { airFaults, wolkenAt } from './mitwachsen-flight';
import { key } from '../../mitwachsen-ride-kit';

/** So viele Warteplätze hat jedes Ende für folgende Tiere */
const SEATS = 4;
/** Über so viele Felder schwebt es sanft an und landet sanft (`RideRoute.ease`, #175 D6) */
export const EASE = 2;
/** So weit (Felder je Bild) schwebt es etwa (16 bis 25 Felder in 4 bis 5 s, zwei Bilder je Takt), für `paced` */
const STEP = 0.25;

const routes = new WeakMap<World, Map<RideId, RideRoute | null>>();

/** Freier Wolkenboden der Wolkenwelt: nichts darauf, nicht fest, kein Garten, keine Plattform, keine Schleife */
export const bare = (c: Cell | undefined): c is Cell =>
  !!c && c.ground === 'cloud' && c.region === 'wolken' && !c.deco && !c.solid && !c.garden && !c.portal && !c.lane;

/** Felder der Wolkenwelt [quer, vom Tor weg] dieser Welt; undefined ohne Wolkenwelt */
export function wolkenField(world: World): ((u: number, o: number) => Point) | undefined {
  const w = world.gates.get('wolken');
  if (!w || world.realm(...world.homes.wolken.bed) !== 'wolken') return undefined;
  return wolkenAt(world, w);
}

/** Begehbare Felder der Wolkenwelt nah bei `p`, nicht auf der Strecke, die nächsten zuerst (Warteplätze; auch für die Rutsche) */
export function seatsNear(world: World, p: Point, on: ReadonlySet<string>): Point[] {
  const out: Point[] = [];
  for (let d = 1; d <= 3 && out.length < SEATS; d++)
    for (let y = p[1] - d; y <= p[1] + d; y++)
      for (let x = p[0] - d; x <= p[0] + d; x++) {
        if (Math.max(Math.abs(x - p[0]), Math.abs(y - p[1])) !== d || on.has(key(x, y))) continue;
        if (out.length < SEATS && world.realm(x, y) === 'wolken' && standHeight(world, [], x, y) !== null)
          out.push([x, y]);
      }
  return out;
}

/**
 * Strecke eines Trage-Wölkchens in einer Welt (je Welt einmal): vom Halt `home` (Gipfel bzw. Nordrand der Blütenwolke)
 * über den Himmel zum Halt `out` auf der Sternwolke; die Warteplätze eines Halts liegen am anderen Ende. Undefined ohne
 * Wolkenwelt oder ohne Boden an einem Halt
 */
export function ferryRoute(world: World, f: Ferry): RideRoute | undefined {
  let all = routes.get(world);
  if (!all) routes.set(world, (all = new Map<RideId, RideRoute | null>()));
  if (!all.has(f.id)) all.set(f.id, buildFerry(world, f));
  return all.get(f.id) ?? undefined;
}

function buildFerry(world: World, f: Ferry): RideRoute | null {
  const at = wolkenField(world);
  if (!at) return null;
  const [home, out] = [at(...f.home), at(...f.out)];
  if ([home, out].some((p) => world.realm(...p) !== 'wolken' || standHeight(world, [], ...p) === null)) return null;
  // über den Himmel auf dem gemeinsamen Bogen-Modul (#175 D6): gerade, sanft an und ab
  const stair = flightPath([home, out]);
  const line = flyLine(stair, airFaults(world, stair), { step: STEP, ease: EASE });
  if (!line) return null;
  const { path } = line;
  const on = new Set(path.map((p) => key(...p)));
  const r: RideRoute = {
    path,
    stops: { home, out },
    shed: [],
    seats: { home: seatsNear(world, out, on), out: seatsNear(world, home, on) }, // die Tiere warten schon drüben
    on,
    solo: true, // ohne Zugtier: Am Halt belegt es nur sein Feld
    air: true,
    ease: EASE,
    seen: line.seen,
    ...(line.slow.length && { slow: { at: line.slow, width: SLOW_WIDTH, low: line.low } }),
    both: true, // ein Pendel: Tempo je Feld hin wie zurück am selben Ort
  };
  return rememberBend(r, { curve: line.curve, arcs: line.arcs });
}

/** Die Trage-Wölkchen für die Fahr-Engine (`pack.rules.more`): Eintrag, Strecke; nach der ersten Fahrt gemerkt */
export const FERRIES: readonly Vehicle[] = (WOLKEN.ferries as readonly Ferry[]).map((f): Vehicle => ({
  spec: RIDES.find((r) => r.id === f.id)!, // beide stehen in `RIDES` (Test)
  route: (world) => ferryRoute(world, f),
  landed(s) {
    if (!stageOf(s.packs, f.id)) s.packs = withRide(s.packs, f.id, 'offen');
  },
}));

/** Ist das eine Kennung eines Trage-Wölkchens? */
export const isFerry = (id: string): id is Ferry['id'] => WOLKEN.ferries.some((f) => f.id === id);
