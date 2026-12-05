// Der Drehkran, die zweite Rundfahrt der Lava-Welt (#96, Aufgabe 8 des Plans docs/games/lavawelt.md) – rein, ohne DOM:
// die Runde in Lagen [quer, vom Tor weg] (`kranLegs`, `swingAt`: wo der Topf bei welchem Fortschritt hängt, für Regeln
// und Bild dieselbe Form) und was die Fahr-Engine über ihn wissen muss (`kran`, `WorldRules.more`). Am Ostufer des
// Glutsees steht ein Mast (`cranemast`, fest), gleich davor zum See hin sein Halt, ein Basaltkreis (`cranestop`, gesetzt
// im Bau: mitwachsen-kran-place.ts). Dort steht der Topf am Seil auf dem Boden; wer hineinläuft oder ihn antippt, sitzt
// darin. Der Topf hebt ab und fährt am Arm hinaus bis über die Mitte des Sees, dann dreht sich der Arm einmal ganz herum
// wie ein Karussell (über dem See weit draußen, hinter dem Mast eingezogen, so bleibt er über der Lava-Welt und nie
// über den Klippen) und holt den Topf zurück auf den Kreis (`RideRoute.loop`, eine Runde, keine Zahlensteine). Er fliegt
// (`RideRoute.air`): Die Figur steht in den Regeln auf dem Feld unter ihm, die Höhe kennt nur das Bild; unten darf Lava
// sein, das Kind sitzt hoch darüber im geschlossenen Topf. Vom ersten Besuch an da (`RideSpec.always`, „Alles auf
// einmal“); Glitzi, der Begleiter, sitzt auf der Spitze des Arms (`RideSpec.perch`). Bild und Ton: mitwachsen-kran-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Drehkran)

import { flightPath } from '../../../../lib/games/flight';
import { smoothRamp } from '../../../../lib/games/smooth-ramp';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import { key } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { lavaField, seatsNear } from './mitwachsen-topf';

/** Kennung des Drehkrans in `RIDES` */
export const KRAN = 'kran';
/** Sein Eintrag in `RIDES` */
export const KRAN_SPEC = RIDES.find((r) => r.id === KRAN)!;
/** So viele Stützpunkte hat die Runde (der Feldweg verbindet sie Schritt für Schritt) */
const STEPS = 96;
/**
 * Über so viele Felder wird der Winkel des Arms geglättet (`smoothRamp`, zweimal, Aufgabe 17 „Kran ohne Ruckeln“): Die
 * Felder der Runde liegen ungleich dicht auf dem Bogen (der Winkel springt je Feld 0 bis 0,2), Feld für Feld gelesen stand
 * der Arm fast still und ruckte wieder an. Geglättet dreht er gleichmäßig, das Bild bleibt gut ein Feld beim Feld der Regeln
 */
export const SMOOTH = 5;

const { at: MAST, arm: ARM, back: BACK } = LAVA.crane;

/** Wie weit der Topf beim Winkel `a` der Runde vom Mast hängt (0: zum See, ganz draußen; π: hinter dem Mast, eingezogen) */
export const reachAt = (a: number) => BACK + ((ARM - BACK) * (1 + Math.cos(a))) / 2;

/** Lage [quer, vom Tor weg] beim Winkel `a` (0: zum See, also quer zurück; dann zum Tor hin und herum) und Abstand `r` */
export const spotAt = (a: number, r: number): [number, number] => [
  MAST[0] - r * Math.cos(a),
  MAST[1] - r * Math.sin(a),
];

/**
 * Die Stücke der Strecke, je Feld der Runde der Winkel des Arms (stetig, 0 … 2π, steigt nie ab) und der glatte Winkel
 * beim Fortschritt auf der Runde (`turn`, 0 … Felder der Runde)
 */
type Legs = { out: Point[]; round: Point[]; back: Point[]; angles: number[]; turn: (t: number) => number };
let legs: Legs | undefined;
/**
 * Die drei Stücke der Strecke als Feldwege [quer, vom Tor weg]: hinaus vom Halt (ein Feld vor dem Mast) bis über die
 * Mitte des Sees, einmal herum (zurück an denselben Punkt), herein auf den Halt
 */
export function kranLegs(): Legs {
  if (!legs) {
    const round = (p: readonly [number, number]): Point => [Math.round(p[0]), Math.round(p[1])];
    const tip = round(spotAt(0, ARM));
    const turn = Array.from({ length: STEPS + 1 }, (_, i) => {
      const a = (i / STEPS) * 2 * Math.PI;
      return round(spotAt(a, reachAt(a)));
    });
    const ring = flightPath(turn);
    // Winkel jedes Felds der Runde um den Mast (wie `spotAt`), fortlaufend; das letzte Feld schließt bei 2π
    const angles: number[] = [];
    for (const [u, o] of ring) {
      const raw = Math.atan2(MAST[1] - o, MAST[0] - u);
      const last = angles.at(-1) ?? 0;
      const a = raw + 2 * Math.PI * Math.round((last - raw) / (2 * Math.PI));
      angles.push(Math.max(last, a));
    }
    angles[angles.length - 1] = 2 * Math.PI;
    legs = {
      out: flightPath([LAVA.crane.halt, tip]),
      round: ring,
      back: flightPath([tip, LAVA.crane.halt]),
      angles,
      turn: smoothRamp(angles, SMOOTH),
    };
  }
  return legs;
}

/** Die ganze Strecke [quer, vom Tor weg]: hinaus, herum, herein (jedes Feld neben dem vorigen) */
export function kranPath(): Point[] {
  const { out, round, back } = kranLegs();
  return [...out, ...round.slice(1), ...back.slice(1)];
}

/**
 * Wo der Topf beim Fortschritt `p` (Felder der Strecke) hängt: Winkel des Arms (`a`, 0 zum See), Abstand vom Mast
 * (`r`) und Lage [quer, vom Tor weg] auf der glatten Form (nicht auf den Feldern): hinaus geradeaus, herum auf dem Bogen,
 * herein geradeaus. Am Anfang und am Ende der Halt
 */
export function swingAt(p: number): { a: number; r: number; at: [number, number] } {
  const { out, round, back, turn } = kranLegs();
  const [n1, n2, n3] = [out.length - 1, round.length - 1, back.length - 1];
  const t = Math.max(0, Math.min(n1 + n2 + n3, p));
  const near = 1; // der Halt liegt ein Feld vor dem Mast
  let a = 0;
  let r: number;
  if (t <= n1) r = near + ((ARM - near) * t) / n1;
  else if (t <= n1 + n2) {
    // der Winkel folgt den Feldern der Runde (so bleibt das Bild beim Feld der Regeln), geglättet: gleichmäßig, ohne Ruck
    a = turn(t - n1);
    r = reachAt(a);
  } else r = ARM - ((ARM - near) * (t - n1 - n2)) / n3;
  return { a, r, at: spotAt(a, r) };
}

/** Wo die Runde beginnt und endet (Fortschritt): dort hängt der Topf über der Mitte des Sees */
export const roundSpan = (): [number, number] => {
  const { out, round } = kranLegs();
  return [out.length - 1, out.length - 1 + round.length - 1];
};

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke des Drehkrans (je Welt einmal): vom Kreis hinaus, einmal herum und zurück auf den Kreis; die Tiere warten
 * neben dem Kreis (nicht auf der Strecke und nicht im Ring des Stapftopfs). Undefined ohne Lava-Welt, ohne Mast oder
 * ohne Kreis
 */
export function kranRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) {
    const at = lavaField(world);
    const halt = at?.(...LAVA.crane.halt);
    const mast = at?.(...MAST);
    if (at && halt && mast && world.cell(...halt).deco === 'cranestop' && world.cell(...mast).deco === 'cranemast') {
      const path = kranPath().map(([u, o]) => at(u, o));
      const on = new Set(path.map((p) => key(...p)));
      const seats = seatsNear(world, halt, on);
      routes.set(world, {
        path,
        stops: { home: halt, out: halt },
        shed: [],
        seats: { home: seats, out: seats },
        on,
        solo: true,
        air: true,
        loop: true,
      });
    } else routes.set(world, null);
  }
  return routes.get(world) ?? undefined;
}

/** Der Mast einer Welt (undefined ohne Drehkran) */
export function mastIn(world: World): Point | undefined {
  const p = lavaField(world)?.(...MAST);
  return p && world.cell(...p).deco === 'cranemast' ? p : undefined;
}

/** Der Drehkran für die Fahr-Engine: Eintrag, Runde, aussteigen neben dem Kreis; immer eine Runde */
export const kran: Vehicle = {
  spec: KRAN_SPEC,
  route: kranRoute,
  exit: (_, world) => kranRoute(world)?.seats.home ?? [],
  landed(s) {
    s.packs = withRiddenAlways(s.packs, KRAN);
  },
};
