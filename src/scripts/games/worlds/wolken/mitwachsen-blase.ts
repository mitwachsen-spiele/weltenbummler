// Die Glitzerblase, die Rundfahrt der Wolkenwelt (#27, Lieferung 7 des Plans docs/games/wolkenwelt.md, Teil D) – rein,
// ohne DOM: was der Bau setzt (`placeBlase`: Blasenring und Zahlensteine, vor der Suche, was man erreicht), was die
// Fahr-Engine über sie wissen muss (`blase`, `WorldRules.more`) und die Regeln zu Fuß (`blaseBump`). Eine große
// schillernde Seifenblase mit rundem Sitz steht am Blasenring auf dem Rand der Bettwolke; wer hineinläuft oder sie
// antippt, schwebt über Wulst und Himmel auf die Schleife (`WOLKEN.lane`, Felder bleiben Himmel mit `Cell.lane`), einmal
// um die Himmelsmitte und zurück an den Ring (`RideRoute.loop`, fliegt: `air`, Höhe nur im Bild). Sie steht vom ersten
// Besuch der Wolkenwelt an am Ring, samt Zahlensteinen (`RideSpec.always`, ohne Stufe im Spielstand; #96, Aufgabe 11:
// bis Dezember 2026 erst ab dem zweiten Besuch, gezählt in `packs.wolken.gast`, das alte Stände noch tragen und das
// nichts mehr liest). Davor der kleine Pfad der Zahlensteine 1–3 (Wolkenbällchen, begehbar): Betreten wählt so viele
// Runden (`Rider.laps`, nicht gespeichert, wie bei Funkel). Glitzi, der Begleiter, fliegt nebenher (kein Tunnel). Bild und Ton: mitwachsen-blase-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzerblase)

import { SLOW_WIDTH, flyLine, nearestOf, rememberBend, type Faults } from '../../../../lib/games/bend';
import { flightPath } from '../../../../lib/games/flight';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WOLKEN } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import { lapsIn, type RideRoute, type Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { bare, seatsNear, wolkenField } from './mitwachsen-ferry';
import { airFaults } from './mitwachsen-flight';
import { key } from '../../mitwachsen-ride-kit';

/** Kennung der Glitzerblase in `RIDES` */
export const BLASE = 'blase';
/** Ihr Eintrag in `RIDES` */
export const BLASE_SPEC = RIDES.find((r) => r.id === BLASE)!;

/**
 * Schleife der Glitzerblase (`WOLKEN.lane`): Felder einer Ellipse um die Himmelsmitte, je eines neben dem vorigen,
 * geschlossen, ab dem Feld am nächsten bei `start` (dem Blasenring gegenüber) als [quer, vom Tor weg]
 */
export function lanePath(): Point[] {
  const { at, rx, ry, start } = WOLKEN.lane;
  const steps = 48;
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    points.push([Math.round(at[0] + rx * Math.cos(a)), Math.round(at[1] + ry * Math.sin(a))]);
  }
  const loop = flightPath(points).slice(0, -1); // das letzte Feld ist wieder das erste
  const near = (p: Point) => Math.hypot(p[0] - start[0], p[1] - start[1]);
  const first = loop.reduce((best, p, i) => (near(p) < near(loop[best]!) ? i : best), 0);
  return [...loop.slice(first), ...loop.slice(0, first)];
}

/**
 * Blasenring und Zahlensteine setzen (aus `buildWolken`, vor Laternen und Suche, was man erreicht: Dort wohnt niemand);
 * nur, wenn alle vier Felder frei sind (sonst gibt es hier keine Glitzerblase; die Tests prüfen jede Lage)
 */
export function placeBlase(
  at: (u: number, o: number) => Point,
  map: Map<string, Cell>,
  put: (p: Point, c: Cell) => void,
) {
  const { halt, stones } = WOLKEN.blase;
  const spots = [halt, ...stones].map(([u, o]) => at(u, o));
  if (!spots.every((p) => bare(map.get(key(...p))))) return;
  spots.forEach((p, i) =>
    put(p, { ...map.get(key(...p))!, ...(i ? { deco: 'cloudstone', note: i } : { deco: 'bubblering' }) }),
  );
}

/**
 * So breit (Felder je Seite) glättet das Bogen-Modul die Treppe der Glitzerblase höchstens (`bendLine`, sonst `WINDOW`
 * 8): Die Schleife ist eine kleine Ellipse (Halbachsen 7 und 8), breiter geglättet läge sie deutlich innerhalb ihrer
 * Felder
 */
export const LANE_WIN = 3;
/** So weit (Felder je Bild) schwebt sie bei vollem Tempo (`RideSpec.pace` je Takt, zwei Bilder je Takt), für `paced` */
const STEP = (BLASE_SPEC.pace ?? 0.3) / 2;

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke der Glitzerblase (je Welt einmal): vom Blasenring auf die Schleife, einmal herum und zurück an den Ring; die
 * Tiere warten neben dem Ring (nicht auf den Zahlensteinen). Undefined ohne Wolkenwelt oder ohne Ring
 */
export function blaseRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) {
    const at = wolkenField(world);
    const halt = at?.(...WOLKEN.blase.halt);
    const lane = at ? lanePath().map((p) => at(...p)) : [];
    const ok = !!halt && world.cell(...halt).deco === 'bubblering' && lane.every((p) => world.cell(...p).lane);
    // auf dem gemeinsamen Bogen-Modul (#175 D6): die Treppe über die Felder der Schleife, schmal geglättet (`LANE_WIN`,
    // sonst schnitte sie die enge Ellipse nach innen ab), die Ecken an Ein- und Ausflug zu Bögen gerundet; nie über die
    // Zahlensteine
    const stair = ok ? [...flightPath([halt, lane[0]!]), ...lane.slice(1), ...flightPath([lane[0]!, halt])] : [];
    const air = airFaults(world, stair);
    const faults: Faults = (pts, curve, path) => [
      ...air(pts, curve, path),
      ...path.flatMap(([x, y]) => (world.cell(x, y).deco === 'cloudstone' ? [nearestOf(pts, x, y)] : [])),
    ];
    const f = ok ? flyLine(stair, faults, { cap: stair.map(() => LANE_WIN), step: STEP }) : undefined;
    if (f) {
      const { path } = f;
      // Strecke: die Felder unter dem Bogen und die ganze Schleife (sie bleibt Himmel der Glitzerblase)
      const on = new Set([...path, ...lane].map((p) => key(...p)));
      const seats = seatsNear(world, halt!, new Set([...on, ...stonesIn(world).map((p) => key(...p))]));
      const r: RideRoute = {
        path,
        stops: { home: halt!, out: halt! },
        shed: [],
        seats: { home: seats, out: seats },
        on,
        solo: true,
        air: true,
        loop: true,
        seen: f.seen,
        ...(f.slow.length && { slow: { at: f.slow, width: SLOW_WIDTH, low: f.low } }),
      };
      routes.set(world, rememberBend(r, { curve: f.curve, arcs: f.arcs }));
    } else routes.set(world, null);
  }
  return routes.get(world) ?? undefined;
}

/** Die Zahlensteine einer Welt in der Reihe 1 bis 3 (leer ohne Wolkenwelt oder ohne Glitzerblase) */
export function stonesIn(world: World): Point[] {
  const at = wolkenField(world);
  return at ? WOLKEN.blase.stones.map(([u, o]) => at(u, o)).filter((p) => world.cell(...p).deco === 'cloudstone') : [];
}

/** Die Glitzerblase für die Fahr-Engine: Eintrag, Schleife, aussteigen neben dem Ring, Runden der Zahlensteine */
export const blase: Vehicle = {
  spec: BLASE_SPEC,
  route: blaseRoute,
  exit: (_, world) => blaseRoute(world)?.seats.home ?? [],
  landed(s) {
    s.packs = withRiddenAlways(s.packs, BLASE);
  },
  laps: (s) => lapsIn(s.laps?.[BLASE]),
  // Aussteigen per Antippen (#168 Aufgabe C5): Sie fliegt über dem Himmel, 3 bis 9 Felder neben den Wolken; so weit
  // schwebt sie zum Aussteigen hinüber (gemessen an Seeds 1 und 7: ab knapp einem Viertel der Runde überall erreichbar)
  offReach: 5,
};

/**
 * Bei jedem Schritt (`WorldRules.bump`, nie ein Halt): auf einem Zahlenstein so viele Runden (Ereignis `cloudstone`,
 * nicht gespeichert), vom ersten Besuch an
 */
export const blaseBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (!walks) return false;
  if (c.deco === 'cloudstone' && c.note) {
    s.laps = { ...s.laps, [BLASE]: c.note };
    events.push({ type: 'cloudstone', x, y, n: c.note });
  }
  return false;
};

/**
 * Sehenswürdigkeit Zahlensteine: Sie locken vom ersten Besuch an (#96, „Alles auf einmal“: kein `ready`, nichts wartet
 * auf die erste Fahrt), bis das Kind auf einen getreten ist (der Ruf sind seine Töne). Ihr Halt lockt über `haltSight`
 * (index.ts); kein `first`, kein Gold
 */
export const STONES_SIGHT: Sight = {
  id: 'wolken:zahlensteine',
  cells: stonesIn,
  call: (world, [x, y]) => ({ type: 'cloudstone', x, y, n: world.cell(x, y).note ?? 1 }),
  color: BLASE_SPEC.color,
};
