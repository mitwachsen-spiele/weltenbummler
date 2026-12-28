// Wie ein Wesen drinnen im Bild antwortet, für jeden Ort gleich (#255 X6b Review) – rein, ohne DOM und Three.js. Die
// Pakete zeichnen ihre Wesen selbst (eigene Formen, eigene Farben); wie weit eine Antwort ist, wie sie sanft hinauf und
// wieder hinab geht und wann die Augen dabei blinzeln, steht einmal hier, nicht in jedem Paket.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Tür und Zone 1 (#255 X6b)“)

import type { BeingShown } from './mitwachsen-inside-wesen';
import type { RideAt } from './mitwachsen-ride-view';
import type { State } from './mitwachsen-state';

/** Wie weit die Antwort eines Wesens ist (0 … 1), das `answerTicks` Takte lang antwortet; ohne Antwort undefined */
export function answerProgress(
  b: Pick<BeingShown, 'said'>,
  answerTicks: number,
  state: Pick<State, 'tick'>,
  at: Pick<RideAt, 'frac'>,
): number | undefined {
  if (b.said === undefined) return undefined;
  const p = (state.tick - b.said + at.frac) / answerTicks;
  return p >= 0 && p < 1 ? p : undefined;
}

/**
 * Wie stark die Antwort gerade ist (`p` 0 … 1): sanft hinauf bis zur Mitte, dann wieder hinab, in Vierteln (so bleiben
 * die Körper wenige); still: ganz (ein festes Bild der Antwort); ohne Antwort 0
 */
export function answerPulse(p: number | undefined, quiet: boolean): number {
  if (p === undefined) return 0;
  if (quiet) return 1;
  const u = p < 0.5 ? p / 0.5 : (1 - p) / 0.5;
  return Math.round(u * u * (3 - 2 * u) * 4) / 4;
}

/**
 * Augen bei der Antwort: auf, einmal kurz zu (das Blinzeln, zwischen 0,35 und 0,45), wieder auf, am Ende zu (es döst
 * weiter); still: auf; ohne Antwort zu
 */
export function answerEyes(p: number | undefined, quiet: boolean): 'zu' | 'auf' {
  if (p === undefined) return 'zu';
  if (quiet) return 'auf';
  return (p >= 0.35 && p < 0.45) || p >= 0.92 ? 'zu' : 'auf';
}
