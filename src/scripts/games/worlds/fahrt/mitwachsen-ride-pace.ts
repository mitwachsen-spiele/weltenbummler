// Tempo der Fahr-Engine (mitwachsen-ride.ts) – rein, ohne DOM: wie lange eine Fahrt dauert (`rideTicks`), ihr Tempo
// (`speedOf`), wie weit sie je Takt fährt (`stepAt`: sanft an und ab, im Bild gleichmäßig, langsame Stellen) und wie viele
// Takte ein Fahrzeug leer über die ganze Strecke braucht (`emptyTicks`, der Korb des Seilzugs beim Abholen, #161 B3).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Der Schlitten“ und „Tok und die Bahn“, Fahren)

import { brake, dip, gait, ramp, speedFrom } from '../../../../lib/games/ramp';
import type { Ride } from '../../mitwachsen-pack-types';
import type { End, RideRoute, Vehicle } from '../../mitwachsen-rider';

const EPS = 1e-6;

// Dauer einer Fahrt (`rideTicks`, `LONG`) steht in src/lib/games/ramp.ts, damit `settleSlow` im Bogen-Modul das Tempo
// der Engine genauso rechnet (#175 D7); hier weitergereicht
export { LONG, rideTicks } from '../../../../lib/games/ramp';

/**
 * Tempo einer Fahrt ab Fortschritt `pos` auf der Strecke `r`: aus der Restlänge, damit auch eine Fahrt, die mitten auf
 * der Strecke beginnt (`Vehicle.onward`), in `ticks` bleibt; die Dauer aus der sichtbaren Restlänge (`RideRoute.seen`)
 */
export function speedOf(spec: Vehicle['spec'], r: RideRoute, pos: number): number {
  return speedFrom(spec, r.path.length - 1, r.seen, pos);
}

/**
 * So weit fährt es in diesem Takt: sein Tempo, sanft anfahren und ankommen (`RideRoute.ease`), im Bild gleichmäßig
 * (`RideRoute.seen`: der Glutballon), an langsamen Stellen weich langsamer (`RideRoute.slow`: das Topfboot an seinen
 * Höhepunkten, der Traktor in engen Kurven). Mit `RideRoute.both` (der Traktor, #147 Aufgabe 7) gelten `seen` und
 * `slow` vom Halt `home` aus gezählt auch heim (rückwärts auf `path`): Dort zählt das Feld, auf dem es gerade fährt.
 * `hold`: Anteil des Tempos vor einem Halt unterwegs (`holdRamp`), wie das sanfte Ankommen. Sanft ankommen und
 * langsamer an engen Stellen zählen nicht doppelt, das Langsamere gilt (`brake`, #187 E1). Ebenso der Halt unterwegs
 * und ein im Bild gestrecktes Feld in einer engen Kurve (`gait` unter 1): Dort gilt das Langsamere von beiden, nicht
 * beides malgenommen (sonst kröche der Traktor nach einer Kurve auf die Baumscheibe, eine Rundfahrt zum Aussteigen per
 * Antippen in eine Kurve hinein). Ohne Halt (`hold` 1) bleibt es `gait · brake(ramp, slow)`. Ohne `own` (eine Schleife
 * mit Halten, #217 Aufgabe 7) gilt das sanfte An- und Abfahren der Strecke an ihren Enden nicht: Sanft an jedem Halt,
 * auch am ersten, macht dort `hold` (sonst bremste sie am ersten Halt zweimal, und leer führe sie dort langsam vorbei)
 */
export function stepAt(
  r: RideRoute,
  ride: Pick<Ride, 'pos' | 'speed' | 'to'>,
  len: number,
  hold = 1,
  own = true,
): number {
  // heim (`both` nur bei einem Pendel): das Feld vor ihm, vom Halt `home` aus gezählt
  const at = r.both && ride.to === 'home' ? Math.max(0, len - ride.pos - 1e-3) : ride.pos;
  const slow = r.slow ? dip(at, r.slow.at, r.slow.width, r.slow.low) : 1;
  const g = gait(r.seen, at);
  const eased = own ? ramp(ride.pos, len, r.ease, r.even) : 1;
  return ride.speed * Math.min(g * brake(eased, slow), Math.max(1, g) * brake(eased * hold, slow));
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
