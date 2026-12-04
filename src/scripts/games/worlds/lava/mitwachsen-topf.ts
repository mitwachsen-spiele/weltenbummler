// Der Stapftopf, die Rundfahrt der Lava-Welt (#96, Aufgabe 7 des Plans docs/games/lavawelt.md, Teil D) – rein, ohne
// DOM: was der Bau setzt (`placeTopf`: Basaltkreis am Halt und drei Zahlensteine, vor der Suche, was man erreicht), was
// die Fahr-Engine über ihn wissen muss (`topf`, `WorldRules.more`) und die Regeln zu Fuß (`topfBump`). Ein Kupfertopf
// auf vier Stummelbeinen steht auf dem Basaltkreis gleich westlich neben dem Anfang seines Rings beim Dampftal; wer
// hineinläuft oder ihn antippt, sitzt darin, und er stapft einmal auf dem freigehaltenen Ring (`LAVA.lane`, Felder mit
// `Cell.lane` `'topf'`) um den Glutsee und zurück an den Kreis (`RideRoute.loop`). Er geht über keine Brücke, und unter
// ihm liegt nie Lava: Der Ring ist Basalt außerhalb des Krustensaums. Er steht vom ersten Besuch der Lava-Welt an da
// (`RideSpec.always`, ohne Stufe im Spielstand; „Alles auf einmal“), seine Zahlensteine wählen ebenso vom ersten Besuch
// an die Runden (`Rider.laps`, nicht gespeichert, wie bei Funkel und der Glitzerblase). Unterwegs drei Höhepunkte mit
// den Ziffern 1 bis 3 (`marksOf`; Bild und Ton in mitwachsen-topf-look.ts): 1 am See (eine große Blase), 2 an den
// Geysiren, 3 der Berg antwortet. Glitzi, der Begleiter, sitzt auf dem Deckelknauf (`RideSpec.perch`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Stapftopf)

import { flightPath } from '../../../../lib/games/flight';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { key } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import { lapsIn, type RideRoute, type Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import { standHeight, type World } from '../../mitwachsen-world';
import { lanePath } from './mitwachsen-lava';

/** Kennung des Stapftopfs in `RIDES` */
export const TOPF = 'topf';
/** Sein Eintrag in `RIDES` */
export const TOPF_SPEC = RIDES.find((r) => r.id === TOPF)!;
/** So viele Warteplätze am Halt für folgende Tiere */
const SEATS = 8;

/**
 * Felder der Lava-Welt [quer, vom Tor weg] dieser Welt (gerechnet vom Bett im Dampftal, wie `wolkenField` der
 * Wolkenwelt); undefined ohne Lava-Welt
 */
export function lavaField(world: World): ((u: number, o: number) => Point) | undefined {
  const g = world.gates.get('lava');
  const bed = world.homes.lava?.bed;
  if (!g || !bed || world.realm(...bed) !== 'lava') return undefined;
  const across: Point = g.out[0] ? [0, 1] : [1, 0]; // wie das Raster des Gangs (mitwachsen-world.ts)
  const [bu, bo] = LAVA.bed;
  return (u, o) => [
    bed[0] + across[0] * (u - bu) + g.out[0] * (o - bo),
    bed[1] + across[1] * (u - bu) + g.out[1] * (o - bo),
  ];
}

/**
 * Begehbare Felder der Lava-Welt nah bei `p`, nicht auf `skip` und nicht im Ring des Stapftopfs (dort stünde ein
 * wartendes Tier ihm im Weg), die nächsten zuerst; auch für den Drehkran (mitwachsen-kran.ts)
 */
export function seatsNear(world: World, p: Point, skip: ReadonlySet<string>): Point[] {
  const out: Point[] = [];
  for (let d = 1; d <= 3 && out.length < SEATS; d++)
    for (let y = p[1] - d; y <= p[1] + d; y++)
      for (let x = p[0] - d; x <= p[0] + d; x++) {
        if (Math.max(Math.abs(x - p[0]), Math.abs(y - p[1])) !== d || skip.has(key(x, y))) continue;
        const c = world.cell(x, y);
        if (
          out.length < SEATS &&
          world.realm(x, y) === 'lava' &&
          !c.deco &&
          !c.lane &&
          standHeight(world, [], x, y) !== null
        )
          out.push([x, y]);
      }
  return out;
}

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke des Stapftopfs (je Welt einmal): vom Basaltkreis auf den Ring, einmal herum und zurück auf den Kreis; die
 * Tiere warten neben dem Kreis (nicht auf den Zahlensteinen). Undefined ohne Lava-Welt, ohne Kreis oder ohne Ring
 */
export function topfRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) {
    const at = lavaField(world);
    const halt = at?.(...LAVA.topf.halt);
    const lane = at ? lanePath().map((p) => at(...p)) : [];
    const ok =
      !!halt && world.cell(...halt).deco === 'potstop' && lane.every((p) => world.cell(...p).lane?.ride === TOPF);
    if (ok) {
      const path = [...flightPath([halt, lane[0]!]), ...lane.slice(1), ...flightPath([lane[0]!, halt])];
      const on = new Set(path.map((p) => key(...p)));
      const seats = seatsNear(world, halt, new Set([...on, ...stonesIn(world).map((p) => key(...p))]));
      routes.set(world, {
        path,
        stops: { home: halt, out: halt },
        shed: [],
        seats: { home: seats, out: seats },
        on,
        solo: true,
        loop: true,
      });
    } else routes.set(world, null);
  }
  return routes.get(world) ?? undefined;
}

/** Die Zahlensteine einer Welt in der Reihe 1 bis 3 (leer ohne Lava-Welt oder ohne Stapftopf) */
export function stonesIn(world: World): Point[] {
  const at = lavaField(world);
  return at ? LAVA.topf.stones.map(([u, o]) => at(u, o)).filter((p) => world.cell(...p).deco === 'potstone') : [];
}

const marks = new WeakMap<World, readonly number[]>();
/**
 * Die drei Höhepunkte als Fortschritt auf der Strecke (Stelle in `path`, aufsteigend): je das Feld des Rings am nächsten
 * bei `LAVA.topf.marks` (1 am Südwestufer, 2 am Ostufer, 3 am Nordufer); leer ohne Stapftopf
 */
export function marksOf(world: World): readonly number[] {
  let m = marks.get(world);
  if (!m) {
    const r = topfRoute(world);
    const at = lavaField(world);
    m =
      r && at
        ? LAVA.topf.marks.map(([u, o]) => {
            const [x, y] = at(u, o);
            const last = r.path.length - 2; // ohne die Rückkehr auf den Kreis
            let best = 1;
            for (let i = 1; i <= last; i++) {
              const [px, py] = r.path[i]!;
              const [bx, by] = r.path[best]!;
              if (Math.hypot(px - x, py - y) < Math.hypot(bx - x, by - y)) best = i;
            }
            return best;
          })
        : [];
    marks.set(world, m);
  }
  return m;
}

/** Der Stapftopf für die Fahr-Engine: Eintrag, Runde, aussteigen neben dem Kreis, Runden der Zahlensteine */
export const topf: Vehicle = {
  spec: TOPF_SPEC,
  route: topfRoute,
  exit: (_, world) => topfRoute(world)?.seats.home ?? [],
  landed(s) {
    s.packs = withRiddenAlways(s.packs, TOPF);
  },
  laps: (s) => lapsIn(s.laps?.[TOPF]),
};

/**
 * Bei jedem Schritt (`WorldRules.bump`, nie ein Halt): auf einem Zahlenstein so viele Runden (Ereignis `potstone`,
 * nicht gespeichert), vom ersten Besuch an
 */
export const topfBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (!walks) return false;
  if (c.deco === 'potstone' && c.note) {
    s.laps = { ...s.laps, [TOPF]: c.note };
    events.push({ type: 'potstone', x, y, n: c.note });
  }
  return false;
};

/**
 * Sehenswürdigkeit Zahlensteine: Sie locken vom ersten Besuch an (#96, „Alles auf einmal“), bis das Kind auf einen
 * getreten ist (der Ruf sind seine Töne). Der Halt lockt über `haltSight` (index.ts); kein `first`, kein Gold
 */
export const STONES_SIGHT: Sight = {
  id: 'lava:zahlensteine',
  cells: stonesIn,
  call: (world, [x, y]) => ({ type: 'potstone', x, y, n: world.cell(x, y).note ?? 1 }),
  color: TOPF_SPEC.color,
};
