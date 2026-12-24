// Drehen im Bild und Pfeile drinnen – rein, nur für Welt-Pakete und den Test-Gang (#234 P6, Architektur-Regel
// `inside-is-for-packs`): Die Regeln drehen sofort (`insideMove` in mitwachsen-inside-turn.ts), das Bild folgt sanft
// (`ShownTurn`), und über der Schulter heißen die Pfeile „vor, links drehen, rechts drehen, umdrehen“ (`steerInside`).
// Eigene Datei neben dem Drehen der Regeln, damit das Paket der Regeln (welt-pyramide) sie nicht mitlädt: Sie braucht
// nur die Ansicht drinnen (3D-Teil des Pakets) und der Test-Gang.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramiden-Ansicht (#234 P6)“)

import type { Dir } from '../../lib/games/front';
import {
  CLOCK,
  HALF_MS,
  HALF_RAMP,
  QUARTER_MS,
  QUARTER_RAMP,
  insideMove,
  turnProgress,
  type InsideKey,
} from './mitwachsen-inside-turn';
import type { MoveCmd } from './mitwachsen-rider';

// Die Regeln drehen sofort, das Bild folgt sanft: eine Vierteldrehung in `QUARTER_MS`, umdrehen in `HALF_MS`, mit Anlauf
// und Auslauf, nie schneller als `MAX_TURN_DEG` je Sekunde. Der Test-Gang (gang-walk.ts) und die Ansicht drinnen nutzen
// dieselbe Drehung.

/** Eine Drehung im Bild: von, nach (Viertel, rechts herum wachsend), Beginn und Dauer (ms), Anlauf */
export type TurnShow = { from: number; to: number; t0: number; ms: number; ramp: number };

/** Drehung im Bild von `from` um `by` Viertel (±1 eine Vierteldrehung, ±2 umdrehen), beginnend zur Zeit `now` */
export function turnShow(from: number, by: number, now: number): TurnShow {
  const half = Math.abs(by) > 1.5;
  return { from, to: from + by, t0: now, ms: half ? HALF_MS : QUARTER_MS, ramp: half ? HALF_RAMP : QUARTER_RAMP };
}

/** Gezeigter Blick (Viertel) einer Drehung zur Zeit `now` */
export const shownAt = (t: TurnShow, now: number): number =>
  t.from + (t.to - t.from) * turnProgress((now - t.t0) / t.ms, t.ramp);

/**
 * Der Blick im Bild zum Blick der Regeln: Ändert sich die Richtung der Figur, dreht das Bild sanft dorthin (der kürzere
 * Weg; eine halbe Drehung rechts herum), sonst steht es. `instant` (reduzierte Bewegung, erstes Bild, nach einem
 * Abblenden): sofort. Die Viertel wachsen ohne Sprung über 4 hinaus, damit eine Drehung nie den langen Weg nimmt
 */
export class ShownTurn {
  private q: number | null = null;
  private turn: TurnShow | null = null;

  /** Blick im Bild (Viertel) zur Richtung `dir` der Regeln, zur Zeit `now` */
  at(dir: Dir, now: number, instant = false): number {
    const want = CLOCK.indexOf(dir);
    if (this.q === null) this.q = want;
    const by = (((want - this.q) % 4) + 4) % 4;
    const delta = by === 3 ? -1 : by;
    if (instant) {
      this.q += delta;
      this.turn = null;
    } else if (delta) {
      const from = this.turn ? shownAt(this.turn, now) : this.q;
      this.q += delta;
      this.turn = { ...turnShow(from, delta, now), to: this.q };
    }
    if (this.turn && now - this.turn.t0 >= this.turn.ms) this.turn = null;
    return this.turn ? shownAt(this.turn, now) : this.q;
  }

  /** Dreht das Bild noch? */
  get turning(): boolean {
    return this.turn !== null;
  }
}

/** Pfeile drinnen über der Schulter (P6): hoch = vor, links und rechts drehen, runter = umdrehen */
export const KEYS: Readonly<Record<Dir, InsideKey>> = { n: 'vor', w: 'links', e: 'rechts', s: 'um' };

/**
 * Ein Pfeil drinnen als Befehl der Regeln (P6, die Ansicht über der Schulter): hoch ein Schritt in Blickrichtung
 * `facing`, links und rechts eine Vierteldrehung, runter umdrehen. Drehen nur bei einem neuen Druck (`fresh`; gehalten
 * dreht nichts, nur „vor“ läuft weiter) und nicht, solange das Bild noch dreht (`turning`; sonst würde es schneller als
 * `MAX_TURN_DEG`). null heißt verwerfen; schon übersetzte Befehle und Antippen bleiben, wie sie sind
 */
export function steerInside(cmd: MoveCmd, facing: Dir, turning: boolean): MoveCmd | null {
  if (cmd.turn || cmd.tap) return cmd;
  const key = KEYS[cmd.dir];
  if (key !== 'vor' && (!cmd.fresh || turning)) return null;
  const out = insideMove(facing, key);
  return cmd.fresh ? { ...out, fresh: true } : out;
}
