// Die Reise-Geschichte des Pilzwalds im Ton (#298 PZ13; Regeln: mitwachsen-pilze-fest.ts, Bild der Wimpel:
// mitwachsen-pilze-fest-look.ts) – rein, ohne DOM und Three.js: Schläft das Kind nach dem Fest zum ersten Mal im Bett der
// Lichtung ein, erzählt der Gute-Nacht-Stein einmal die ganze Reise, vor allen Fahrzeugen (`GoodNight.first`); zu jedem
// Ton seiner Melodie leuchtet ein Wimpel der Kette, einer nach dem anderen (`reiseNote`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Das Besondere)

import { STORIES } from '../../../../data/games/mitwachsen-stories';
import { BEDTIME } from '../../mitwachsen-bedtime';
import type { GoodNight } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Scored } from '../../sfx';
import { scene } from './mitwachsen-pilze-fest';

const T = 10; // Takte je Sekunde

/** Wann (s nach dem Einschlafen) die Reise-Geschichte beginnt: gleich nach dem Schlaflied, vor allen Fahrzeugen */
const REISE_FROM = BEDTIME.from;

/** Welcher Wimpel zur Zeit `t` (Takte nach dem Einschlafen) seinen Ton hat; −1: keiner */
export function reiseNote(t: number): number {
  const m = STORIES.reise.melody;
  let at = REISE_FROM * T;
  for (let i = 0; i < m.notes.length; i++) {
    const len = (m.notes[i]![1] + m.gap) * T;
    if (t >= at && t < at + len) return i;
    at += len;
  }
  return -1;
}

/** Die Melodie der Reise-Geschichte als Töne (ab 0 s) */
export function reiseScore(): Scored[] {
  const m = STORIES.reise.melody;
  let at = 0;
  return m.notes.map(([hz, len, gain]) => {
    const s: Scored = [hz, len, m.wave, gain ?? 0.06, 1, at];
    at += len + m.gap;
    return s;
  });
}

/**
 * „Gute Nacht“ am Lichtungsbett: In der Nacht, in der der Stein die Reise erzählt (`erzaehlt` in den Regeln), seine
 * Melodie zuerst, vor den Fahrzeugen (`first`); sonst nichts
 */
export function festGoodNight(state: State): GoodNight | undefined {
  if (scene.erzaehlt === undefined || scene.erzaehlt !== state.sleptAt) return undefined;
  return { score: reiseScore(), first: true };
}
