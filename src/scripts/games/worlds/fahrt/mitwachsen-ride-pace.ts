// Tempo der Fahr-Engine (mitwachsen-ride.ts) – rein, ohne DOM: wie lange eine Fahrt dauert (`rideTicks`), ihr Tempo
// (`speedOf`), wie weit sie je Takt fährt (`stepAt`: sanft an und ab, im Bild gleichmäßig, langsame Stellen) und wie viele
// Takte ein Fahrzeug leer über die ganze Strecke braucht (`emptyTicks`, der Korb des Seilzugs beim Abholen, #161 B3).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Der Schlitten“ und „Tok und die Bahn“, Fahren)

import { dip, gait, ramp, seenRest } from '../../../../lib/games/ramp';
import type { Ride } from '../../mitwachsen-pack-types';
import type { End, RideRoute, Vehicle } from '../../mitwachsen-rider';

const EPS = 1e-6;

/** So weit (Faktor) darf eine lange Strecke in 20 s über das Tempo gehen; noch länger, dauert die Fahrt länger (Seed 221) */
export const LONG = 1.1;

/**
 * Dauer einer Fahrt in Takten, in `ticks` gehalten (15–20 s): mit Tempo (`spec.pace`, der Zug) Länge / Tempo, das
 * Tempo ist also die Höchstgeschwindigkeit (eine kurze Strecke, etwa bis zum Prellbock in der Bucht, fährt langsamer;
 * eine lange darf in 20 s bis `LONG` darüber, eine noch längere, wenn die Grotte sehr weit weg liegt wie in Seed 221,
 * dauert länger als 20 s, schneller fährt sie nie); sonst Länge × 1,5 (der Schlitten)
 */
export function rideTicks(spec: Pick<Vehicle['spec'], 'ticks' | 'pace'>, len: number): number {
  const [lo, hi] = spec.ticks;
  const cap = spec.pace ? Math.max(hi, Math.ceil(len / (spec.pace * LONG))) : hi;
  return Math.min(cap, Math.max(lo, Math.round(spec.pace ? len / spec.pace : len * 1.5)));
}

/**
 * Tempo einer Fahrt ab Fortschritt `pos` auf der Strecke `r`: aus der Restlänge, damit auch eine Fahrt, die mitten auf
 * der Strecke beginnt (`Vehicle.onward`), in `ticks` bleibt; die Dauer aus der sichtbaren Restlänge (`RideRoute.seen`)
 */
export function speedOf(spec: Vehicle['spec'], r: RideRoute, pos: number): number {
  const rest = r.path.length - 1 - pos;
  return rest / rideTicks(spec, r.seen ? seenRest(r.seen, pos) : rest);
}

/**
 * So weit fährt es in diesem Takt: sein Tempo, sanft anfahren und ankommen (`RideRoute.ease`), im Bild gleichmäßig
 * (`RideRoute.seen`: der Glutballon), an langsamen Stellen weich langsamer (`RideRoute.slow`: das Topfboot an seinen
 * Höhepunkten, der Traktor in engen Kurven). Mit `RideRoute.both` (der Traktor, #147 Aufgabe 7) gelten `seen` und
 * `slow` vom Halt `home` aus gezählt auch heim (rückwärts auf `path`): Dort zählt das Feld, auf dem es gerade fährt
 */
export function stepAt(r: RideRoute, ride: Pick<Ride, 'pos' | 'speed' | 'to'>, len: number): number {
  // heim (`both` nur bei einem Pendel): das Feld vor ihm, vom Halt `home` aus gezählt
  const at = r.both && ride.to === 'home' ? Math.max(0, len - ride.pos - 1e-3) : ride.pos;
  const slow = r.slow ? dip(at, r.slow.at, r.slow.width, r.slow.low) : 1;
  return ride.speed * ramp(ride.pos, len, r.ease) * gait(r.seen, at) * slow;
}

/**
 * So viele Takte fährt es leer über die ganze Strecke, gerechnet wie `go` ohne Halt (Tempo, sanft an und ab, `gait`,
 * `slow`): so lange fährt das Bild es herbei (`call` in mitwachsen-ride.ts), ohne feste Dauer
 */
export function emptyTicks(spec: Vehicle['spec'], r: RideRoute): number {
  const len = r.path.length - 1;
  const ride = { pos: 0, speed: speedOf(spec, r, 0), to: 'out' as End };
  let n = 0;
  for (; ride.pos < len && n < 10_000; n++) {
    const v = stepAt(r, ride, len);
    ride.pos = len - ride.pos - v < EPS ? len : ride.pos + v;
  }
  return n;
}
