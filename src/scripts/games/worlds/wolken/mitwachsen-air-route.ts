// Glitzis Flugstrecken auf dem gemeinsamen Bogen-Modul (#175 Aufgabe D6) – rein, ohne DOM: Tempo (`WOLKEN_SPEC`),
// senkrechter Aufstieg (`HOVER`), sanft an und ab (`EASE`), wo ein Bogen nicht passt (`airFaults`) und die Strecke aus
// Wegpunkten (`airRoute`). Eigenes Modul, damit der Flug (mitwachsen-flight.ts) und sein gerader Weg aus Gletschertal
// und Grotte (mitwachsen-flight-way.ts, er prüft die Felder unter genau diesem Bogen) es teilen, ohne Zyklus.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi fliegt)

import { SLOW_WIDTH, capsOf, flyLine, nearestOf, rememberBend, type Faults } from '../../../../lib/games/bend';
import { flightPath } from '../../../../lib/games/flight';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { key } from '../../mitwachsen-ride-kit';
import type { RideRoute } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';

/** Sein Eintrag in `RIDES` */
export const WOLKEN_SPEC = RIDES.find((r) => r.id === 'wolken')!;
/** So viele Felder lang steigt er am Lichtungsbett und am Höhlenbett senkrecht auf (etwa 2 s) */
export const HOVER = 8;
/** So weit (Felder je Bild) fliegt er bei vollem Tempo (`RideSpec.pace` je Takt, zwei Bilder je Takt), für `paced` */
const STEP = (WOLKEN_SPEC.pace ?? 1) / 2;
/** Über so viele Felder fliegt er sanft an und landet sanft (`RideRoute.ease`, #175 D6) */
export const EASE = 3;

/**
 * Wo ein Flug über die Treppe `stair` auf dem Bogen nicht passt (für `bendLine`, #175 D6): ein Feld unter dem Bogen ist
 * eine Torplatte (sie sänke ein) oder fest (Fels, Wand), ohne dass die Treppe selbst darüber führt (so bleibt er im Gang
 * und schneidet keine Ecke über die Felsen; gerade über die Felsen fliegt er nur, wo die Treppe es tut)
 */
export function airFaults(world: World, stair: readonly Point[]): Faults {
  const own = new Set(stair.map((p) => key(...p)));
  return (pts, _curve, path) =>
    path.flatMap(([x, y]) => {
      const c = world.cell(x, y);
      return c.plate || (c.solid && !own.has(key(x, y))) ? [nearestOf(pts, x, y)] : [];
    });
}

/** So breit (Felder je Seite) glättet das Bogen-Modul die Schleife höchstens (`bendLine`, sonst `WINDOW` 8) */
const LOOP_WIN = 3;

/**
 * Eine Strecke aus Wegpunkten (#175 D6: auf dem gemeinsamen Bogen-Modul, `flyLine`): die Treppe durch die Wegpunkte
 * (`flightPath`) geschwungen wie beim Traktor, die Felder darunter ohne Höhe, `hover` Felder senkrechter Aufstieg am
 * Anfang, Halte an beiden Enden, sanft an und ab, in engen Kurven langsamer, fliegt; null, wenn sie über eine Torplatte
 * führt
 */
export function airRoute(
  world: World,
  points: readonly Point[],
  hover: number,
  oneway: boolean,
  narrow?: readonly [number, number],
): RideRoute | null {
  const stair = flightPath(points);
  if (stair.length < 2 || stair.some(([x, y]) => world.cell(x, y).plate)) return null;
  // `narrow`: zwischen diesen Wegpunkten (die Schleife der Festfahrt) schmal geglättet, sonst würde sie viel kleiner
  const at = (k: number) => flightPath(points.slice(0, k + 1)).length - 1;
  const span = narrow && ([at(narrow[0]), at(narrow[1])] as const);
  const cap = span && capsOf(stair.length, (i) => i >= span[0] && i <= span[1]).map((c) => Math.max(LOOP_WIN, c));
  const f = flyLine(stair, airFaults(world, stair), { hover, step: STEP, ease: EASE, ...(cap && { cap }) });
  if (!f) return null;
  const { path } = f;
  const r: RideRoute = {
    path,
    stops: { home: path[0]!, out: path.at(-1)! },
    shed: [],
    seats: { home: [], out: [] },
    on: new Set(path.map((p) => key(...p))),
    solo: true, // ohne Zugtier: Am Halt belegt er nur sein Feld
    air: true,
    ease: EASE,
    seen: f.seen, // Dauer und Tempo je Feld aus dem Bogen: im Bild gleichmäßig, in engen Kurven langsamer
    ...(f.slow.length && { slow: { at: f.slow, width: SLOW_WIDTH, low: f.low } }),
    ...(oneway && { oneway: true as const }),
  };
  return rememberBend(r, { curve: f.curve, arcs: f.arcs }); // auf dem gemeinsamen Bogen-Modul (#175 D6)
}
