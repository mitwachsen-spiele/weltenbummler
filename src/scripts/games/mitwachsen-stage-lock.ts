// Sperre beim Hochstellen der Spielstufe (#234 P2) – rein, ohne DOM, die Zeit kommt von außen. Halten allein reicht
// nicht (ein Dreijähriger hält Knöpfe gern lange gedrückt), lesen und rechnen kann er noch nicht. Drei Schritte:
// 1. `LOCK_HOLD_MS` (3 s) gedrückt halten, ein Ring füllt sich; loslassen vorher fängt von vorn an.
// 2. Eine kleine Rechenaufgabe mit Zifferntasten 1 bis 10. Eine falsche Antwort bringt still eine neue Aufgabe, kein
//    Fehlerton.
// 3. Ein Satz, was sich öffnet; erst „Einstellen“ stellt hoch. „Abbrechen“ geht in jedem Schritt.
// Herunterstellen geht frei, ohne Sperre (`pickStage`). Das Menü für Eltern zeigt die Schritte (mitwachsen-menu.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Spielstufe (#234 P2)“)

import { isAge, type Age } from '../../data/games/mitwachsen-stage';

/** So lange halten (ms), bis die Rechenaufgabe kommt */
export const LOCK_HOLD_MS = 3000;
/** Höchste Antwort einer Rechenaufgabe (so viele Zifferntasten) */
export const SUM_MAX = 10;

export type LockStep = 'hold' | 'sum' | 'confirm';
/** Laufende Sperre zur Stufe `to`: Schritt, seit wann gehalten wird (`since`), die Aufgabe `a + b` */
export type Lock = { to: Age; step: LockStep; since?: number; a: number; b: number };

/** Was ein Klick auf das Feld `age` heißt, wenn die Welt auf Stufe `current` steht */
export type Pick = 'same' | 'lower' | 'raise' | 'later';
export function pickStage(current: Age, age: number): Pick {
  if (!isAge(age)) return 'later';
  if (age === current) return 'same';
  return age < current ? 'lower' : 'raise';
}

/** Eine Aufgabe `a + b` mit Summanden ab 2 und Summe höchstens `SUM_MAX`; `rand` liefert Zahlen in [0, 1) */
export function sumOf(rand: () => number): { a: number; b: number } {
  const a = 2 + Math.floor(rand() * (SUM_MAX - 3)); // 2 … 8
  const b = 2 + Math.floor(rand() * (SUM_MAX - a - 1)); // 2 … 10 − a
  return { a, b };
}

/** Sperre zur Stufe `to` beginnen: erst halten */
export const startLock = (to: Age, rand: () => number): Lock => ({ to, step: 'hold', ...sumOf(rand) });

/** Finger oder Taste auf dem Halte-Knopf (zur Zeit `now`) */
export const press = (lock: Lock, now: number): Lock =>
  lock.step === 'hold' && lock.since === undefined ? { ...lock, since: now } : lock;

/** Wie weit der Ring gefüllt ist, 0 bis 1 */
export const holdProgress = (lock: Lock, now: number): number =>
  lock.step !== 'hold' ? 1 : lock.since === undefined ? 0 : Math.min(1, Math.max(0, (now - lock.since) / LOCK_HOLD_MS));

/** Je Bild: Ist lange genug gehalten, kommt die Rechenaufgabe */
export const holdTick = (lock: Lock, now: number): Lock =>
  lock.step === 'hold' && holdProgress(lock, now) >= 1 ? { to: lock.to, step: 'sum', a: lock.a, b: lock.b } : lock;

/** Losgelassen: vor der Zeit fängt das Halten von vorn an, danach gilt es */
export function release(lock: Lock, now: number): Lock {
  const held = holdTick(lock, now);
  if (held.step !== 'hold') return held;
  return { to: lock.to, step: 'hold', a: lock.a, b: lock.b };
}

/** Eine Zifferntaste: richtig führt zum Bestätigen, falsch still zu einer neuen Aufgabe */
export function answer(lock: Lock, n: number, rand: () => number): Lock {
  if (lock.step !== 'sum') return lock;
  if (n === lock.a + lock.b) return { ...lock, step: 'confirm' };
  return { ...lock, ...sumOf(rand) };
}

/** „Einstellen“: die neue Stufe, nur nach allen drei Schritten (sonst null) */
export const confirmLock = (lock: Lock): Age | null => (lock.step === 'confirm' ? lock.to : null);
