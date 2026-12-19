// Sanft an einem Halt unterwegs (#147 Aufgabe 9, der Traktor hält auf der Baumscheibe) – rein, generisch, läuft im
// Browser. Eigene Datei neben ramp.ts: Nur die Fahr-Engine (Paket der Fahrzeuge) lädt sie; ramp.ts teilen auch die
// Welt-Pakete (der Glutballon der Lava-Welt), deren Grenze das nicht tragen soll.

import { arriveRamp, ramp } from './ramp';

/**
 * Sanft an einem Halt unterwegs (#147 Aufgabe 9, der Traktor hält auf der Baumscheibe): Anteil des Tempos bei
 * Fortschritt `pos`, wenn es über `ease` Felder vor dem Halt `cap` weich bis auf `CRAWL` langsamer wird und nach dem
 * Halt bei `held` ebenso weich wieder anfährt, wie an Start und Ziel (`ramp`); mit `even` (#210 J1, der Zug) bremst es
 * davor gleichmäßig wie am Ziel (`arriveRamp`). Ohne `ease` immer 1
 */
export function holdRamp(
  pos: number,
  cap: number | undefined,
  held: number | undefined,
  ease: number | undefined,
  even = false,
) {
  if (!ease) return 1;
  const rest = Math.max(0, (cap ?? Infinity) - pos);
  const before = cap === undefined ? 1 : even ? arriveRamp(rest, ease) : ramp(rest, Infinity, ease);
  const after = held === undefined ? 1 : ramp(Math.max(0, pos - held), Infinity, ease);
  return Math.min(before, after);
}
