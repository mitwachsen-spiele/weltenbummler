// Der Rodelreifen am Rodelberg (Issue 50) – rein, ohne DOM: was die Fahr-Engine (Paket der Fahrzeuge, worlds/fahrt/) über
// ihn wissen muss (`tube`, `WorldRules.more` aus dem Welt-Paket der Eis-Welt). Er fährt nur bergab (`RideSpec.slide`):
// Er steht immer oben auf dem Gipfel, vom ersten Besuch an und ohne Eintrag im Spielstand; wer hineinläuft oder ihn
// antippt, steigt ein, 2 s später geht es die Bahn hinab bis ans Ende des Auslaufs, dort steigt die Figur aus, und der
// Reifen steht wieder oben (im Bild wird er hochgezogen, mitwachsen-tube-look.ts). Gelenkt wird nie. Folgende Tiere
// fahren nie mit: Sie warten unten am Ziel. Nach der ersten Abfahrt merkt der Spielstand sie (`offen`: Dann lockt der
// Berg nicht mehr).
// Seit #175 Aufgabe D4 fährt er auf dem gemeinsamen Bogen-Modul (`tubeBend`): Die Bahn (Feld für Feld, ein Schwung
// schräg nach Südosten; bis #175 D4 drei Kehren) wird zur geschwungenen Linie, die im Bogen auf die Felder daneben
// gleicher Höhe ausholen darf und nie bergauf führt; in engen Bögen fährt er langsamer.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Rodelberg“)

import { SLOW_WIDTH, rememberBend, type Laid } from '../../../../lib/games/bend';
import { RING_STEP, bendStair, paceOf } from '../../../../lib/games/bend-stair';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { stageOf, withRide } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { key } from './mitwachsen-flood';
import { TUBE, hillOf } from './mitwachsen-hill';

/** Der Rodelreifen in `RIDES` */
export const TUBE_SPEC = RIDES.find((r) => r.id === TUBE)!;

/** So weit (Felder längs des Bogens) dreht der Reifen vor seiner Mitte in einen Bogen */
export const TUBE_HITCH = 0.3;
/** So weit (Felder) gleitet er je Bild (50 ms) bei vollem Tempo: halb so weit wie je Takt */
const TUBE_STEP = TUBE_SPEC.pace! / 2;
/**
 * Bögen mindestens so weit (Halbmesser, Felder) fährt er ohne Langsamer an engen Stellen (`sharpAt`): Bis dorthin hält
 * schon das Tempo je Feld (`paced`, höchstens halb so schnell) die Drehung je Bild unter `TURN`
 */
export const TUBE_WIDE = 1.8;
/** Über so viele Felder kommt er oben sanft in Fahrt und läuft unten sanft aus (`RideRoute.ease`) */
export const TUBE_EASE = 2;

/**
 * Die Bahn `run` (vom Gipfel bis ans Ende des Auslaufs) auf dem Bogen (#175 D4): geglättet und gerundet (`bendStair`),
 * über Felder neben der Bahn nur auf blanken Schnee höchstens eine Stufe anders hoch als die Bahn daneben (seit #188 F1,
 * `RING_STEP`; vorher genau so hoch, auf demselben Ring des Bergs), nie bergauf und nie mehr als eine Stufe hinab. Undefined ohne Bahn
 */
export function tubeBend(world: World, run: readonly Point[]): Laid | undefined {
  const h = (x: number, y: number) => world.cell(x, y).h;
  return bendStair(run, {
    fixed: () => false,
    free: (x, y, near) => {
      const c = world.cell(x, y);
      return (
        c.region === 'eis' &&
        c.ground === 'snow' &&
        !c.solid &&
        !c.deco &&
        !c.ride &&
        !c.stop &&
        Math.abs(c.h - h(...near)) <= RING_STEP
      );
    },
    step: (a, b) => h(...b) <= h(...a) && h(...a) - h(...b) <= 1,
  });
}

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke des Rodelreifens: die Felder unter dem Bogen der Bahn vom Gipfel bis ans Ende des Auslaufs (`tubeBend`; gibt
 * es keinen, die Bahn selbst), in engen Bögen langsamer; undefined ohne Rodelberg. Je Welt einmal
 */
export function tubeRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) {
    const h = hillOf(world);
    const laid = h ? tubeBend(world, h.run) : undefined;
    const path = laid?.path ?? h?.run;
    const r: RideRoute | null =
      h && path
        ? {
            path,
            stops: { home: path[0]!, out: path.at(-1)! },
            shed: [],
            seats: { home: h.foot, out: h.foot }, // die Tiere warten unten
            on: new Set([...h.run, ...path].map((p) => key(...p))),
            solo: true,
            ...(laid && { ...paceOf(laid, TUBE_HITCH, TUBE_WIDE, SLOW_WIDTH, TUBE_EASE, TUBE_STEP), ease: TUBE_EASE }),
          }
        : null;
    routes.set(world, r && laid ? rememberBend(r, { curve: laid.curve, arcs: laid.arcs }) : r);
  }
  return routes.get(world) ?? undefined;
}

/** Der Rodelreifen für die Fahr-Engine: Eintrag, Strecke; nach der ersten Abfahrt gemerkt (gespeichert) */
export const tube: Vehicle = {
  spec: TUBE_SPEC,
  route: tubeRoute,
  landed(s) {
    if (!stageOf(s.packs, TUBE)) s.packs = withRide(s.packs, TUBE, 'offen');
  },
};
