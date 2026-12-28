// Drehen drinnen – rein, nur für Welt-Pakete und den Test-Gang (#234 P5, Architektur-Regel `inside-is-for-packs`):
// Vierteldrehungen vor den Regeln (`insideMove`) und die Zeiten des Bilds aus dem Test-Gang (P0). Eigene kleine Datei,
// damit der Test-Gang nur sie lädt und nicht die Regeln der Tür (mitwachsen-inside-rules.ts, das sie weiterreicht).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Regeln drinnen (#234 P5)“)

import type { Dir } from '../../lib/games/front';
import type { MoveCmd } from './mitwachsen-rider';

// Drinnen heißen die Pfeile „vor, links drehen, rechts drehen, umdrehen“ (P1: über die Schulter, Vierteldrehungen, kein
// freies Umschauen). Die Regeln bleiben Felder mit vier Richtungen: Eine Drehung wird vor den Regeln in eine Richtung
// übersetzt (`insideMove`) und zählt nicht als Schritt (`MoveCmd.turn`). Zeiten und Anlauf stammen aus dem Test-Gang
// (P0, gang/gang-walk.ts nutzt sie von hier); das Bild dreht sanft (P6), die Regeln drehen sofort.

/** Was die Pfeile drinnen bedeuten: vor, Viertel nach links, Viertel nach rechts, umdrehen */
export type InsideKey = 'vor' | 'links' | 'rechts' | 'um';
/** Die vier Richtungen im Uhrzeigersinn ab Norden (eine Vierteldrehung nach rechts ist ein Platz weiter) */
export const CLOCK: readonly Dir[] = ['n', 'e', 's', 'w'];

/** Schritt je Richtung (x, y) */
export const STEP: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

/** Die Gegenrichtung je Richtung */
export const BACK: Readonly<Record<Dir, Dir>> = { n: 's', s: 'n', e: 'w', w: 'e' };

/** Dauer einer Vierteldrehung und einer halben Drehung im Bild (ms) */
export const QUARTER_MS = 550;
export const HALF_MS = 1050;
/** Anteil der Drehzeit, in dem sie anläuft (und ebenso lange ausläuft) */
export const QUARTER_RAMP = 0.18;
export const HALF_RAMP = 0.12;
/** Nie schneller drehen als so viele Grad je Sekunde (Entwurf „Schutz vor Übelkeit“) */
export const MAX_TURN_DEG = 200;

/**
 * Fortschritt 0 … 1 einer Drehung zur Zeit `t` (0 … 1): Tempo steigt in `ramp` gleichmäßig an, bleibt, fällt in `ramp`
 * wieder ab (Trapez). So ist das größte Tempo `1 / (1 − ramp)` mal das mittlere, und keine Stelle springt
 */
export function turnProgress(t: number, ramp: number): number {
  const u = Math.max(0, Math.min(1, t));
  const peak = 1 / (1 - ramp);
  if (u < ramp) return (peak * u * u) / (2 * ramp);
  if (u > 1 - ramp) return 1 - (peak * (1 - u) * (1 - u)) / (2 * ramp);
  return peak * (u - ramp / 2);
}

/** Größtes Drehtempo (Grad je Sekunde) einer Drehung um `deg` Grad in `ms` mit Anlauf `ramp` */
export const peakTurnSpeed = (deg: number, ms: number, ramp: number) => (deg / (ms / 1000)) * (1 / (1 - ramp));

/** Um so viele Viertel dreht ein Pfeil (rechts herum positiv); „vor“ dreht nicht */
export const TURNS: Readonly<Record<InsideKey, number>> = { vor: 0, links: -1, rechts: 1, um: 2 };

/** Die Richtung nach einer Drehung um `by` Viertel (rechts herum positiv) */
export const turned = (dir: Dir, by: number): Dir => CLOCK[(((CLOCK.indexOf(dir) + by) % 4) + 4) % 4]!;

/**
 * Ein Pfeil drinnen als Befehl der Regeln: „vor“ ein Schritt in Blickrichtung `facing`, sonst nur drehen (`turn`, kein
 * Schritt). Dauer der Drehung im Bild: `turnMs`
 */
export const insideMove = (facing: Dir, k: InsideKey): MoveCmd =>
  k === 'vor' ? { type: 'move', dir: facing } : { type: 'move', dir: turned(facing, TURNS[k]), turn: true };

/** So lange dreht das Bild bei einem Pfeil (ms; „vor“ 0) */
export const turnMs = (k: InsideKey): number => (k === 'um' ? HALF_MS : k === 'vor' ? 0 : QUARTER_MS);
