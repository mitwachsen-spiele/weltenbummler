// Der Stand des Tretboots der Wasserwelt im Spielstand (#336 R3a, Regeln in mitwachsen-tretboot.ts) – rein: lesen
// (`paddleOf`, `boatOf`, `aboard`, `tretRidden`), schreiben (`written`), wie es ohne Spielstand am Steg liegt (`docked`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt (#336 R3a: Tretboot)“)

import type { Dir } from '../../../../lib/games/front';
import type { Heralded } from '../../mitwachsen-herald';
import type { World } from '../../mitwachsen-world';
import { tretGebiet, type Gebiet } from './mitwachsen-tretboot-gebiet';

/** Ein Stand des Boots für das Bild: Lage und Kurs */
export type Pose = readonly [x: number, y: number, yaw: number];

/**
 * Das Tretboot im Spielstand (`packs.wasser.tretboot`): Mitte (x, y) in der Karte, Kurs `yaw`, Tempo `v` (Felder je Takt),
 * die Stände der zwei Takte davor (`was`, `before`, fürs Bild), der Takt dieses Stands (`at`). `mode`: liegt am Steg
 * (`dock`), das Kind lenkt (`steer`), gleitet mit dem Kind allein zum Steg (`home`) oder leer zurück (`back`); `rider`:
 * das Kind sitzt darin. Beim Lenken: zuletzt gedrückter Pfeil (`want`) und bis zu welchem Takt ein Tipp schiebt
 * (`push`). Allein unterwegs: der Weg (`path`, Punkte der Karte, der letzte der Platz am Steg) und der nächste Punkt
 * (`i`). `rock`: Takt des letzten Anstoßens (das Boot schaukelt, nur Bild); `touch`: liegt gerade an
 */
export type Paddle = {
  x: number;
  y: number;
  yaw: number;
  v: number;
  was: Pose;
  before: Pose;
  at: number;
  mode: 'dock' | 'steer' | 'home' | 'back';
  rider?: true;
  want?: Dir;
  push?: number;
  path?: readonly (readonly [number, number])[];
  i?: number;
  rock?: number;
  touch?: true;
  stall?: number; // allein unterwegs: Takte ohne Fortschritt
  near?: readonly string[]; // #336 R3b: an welchen Stellen das Boot gerade ist (Klippe, Seekuh, Delfin), mitwachsen-tretboot-see.ts
  klippe?: Klippe; // #336 R3b: die letzte Ankunft an der Klippe (es tropft, Fische springen am Bug; nur Bild)
};

/** Die Ankunft an der Klippe im Stand des Boots (#336 R3b): Takt, Lage und Kurs des Boots, Feld des Felsens, von dem es tropft */
export type Klippe = { at: number; x: number; y: number; yaw: number; rock: readonly [number, number] };

/** Das Boot am Steg, wie es ohne Spielstand liegt */
export const docked = (g: Gebiet, tick: number): Paddle => {
  const { x, y, yaw } = g.home;
  return { x, y, yaw, v: 0, was: [x, y, yaw], before: [x, y, yaw], at: tick, mode: 'dock' };
};

/** Einträge des Pakets der Wasserwelt im Spielstand */
export type Own = Record<string, unknown>;
export const ownOf = (packs: Readonly<Record<string, unknown>>): Own => {
  const own = packs.wasser;
  return own && typeof own === 'object' ? (own as Own) : {};
};

/** Ist das Tretboot schon einmal gefahren (`packs.wasser.tretbootOffen`)? Bis dahin goldener Rand, Glitzi führt hin */
export const tretRidden = (packs: Readonly<Record<string, unknown>>): boolean => ownOf(packs).tretbootOffen === true;

/**
 * Das Boot aus dem Spielstand; aus einem früheren Laden (sein Takt liegt nach dem jetzigen) oder kaputt: undefined (dann
 * liegt es am Steg)
 */
export function paddleOf(s: Pick<Heralded, 'packs' | 'tick'>): Paddle | undefined {
  const p = ownOf(s.packs).tretboot;
  if (!p || typeof p !== 'object') return undefined;
  const q = p as Partial<Paddle>;
  const num = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
  if (!num(q.x) || !num(q.y) || !num(q.yaw) || !num(q.v) || !num(q.at) || q.at! > s.tick) return undefined;
  if (!Array.isArray(q.was) || !Array.isArray(q.before)) return undefined;
  if (q.mode !== 'dock' && q.mode !== 'steer' && q.mode !== 'home' && q.mode !== 'back') return undefined;
  return q as Paddle;
}

/** Wo das Boot jetzt ist (aus dem Spielstand, sonst am Steg); undefined ohne Gebiet */
export const boatOf = (s: Pick<Heralded, 'packs' | 'tick'>, world: World): Paddle | undefined => {
  const g = tretGebiet(world);
  return g && (paddleOf(s) ?? docked(g, s.tick));
};

/** Sitzt das Kind gerade im Tretboot? */
export const aboard = (s: Pick<Heralded, 'packs' | 'tick'>): boolean => !!paddleOf(s)?.rider;

/** Das Boot in den Spielstand schreiben (ersetzt; `extra`: weitere Einträge des Pakets) */
export function written(s: Heralded, p: Paddle | undefined, extra: Own = {}) {
  const rest: Own = { ...ownOf(s.packs), ...extra };
  delete rest.tretboot;
  s.packs = { ...s.packs, wasser: p ? { ...rest, tretboot: p } : rest };
}
