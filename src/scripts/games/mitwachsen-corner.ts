// „Ecke mitnehmen“ im Kern (#336 R1, Rückmeldung vom 28.12.2026) – rein, ohne DOM: Dreht die Figur drinnen über der
// Schulter ein Feld zu früh, geht sie erst den Schritt voraus und schaut dann in die neue Richtung. Wo das gilt (nur die
// Lage der Felder), sagt der Innenraum selbst (`InsideRules.corner`, neutral in mitwachsen-inside-rules.ts und
// mitwachsen-inside-turn.ts); hier prüft der Kern, dass der Schritt dorthin ein schlichter Schritt ist. Eigene Datei
// neben mitwachsen-state.ts, die `step` mit dem einen Befehl ohne Ecke (`once`) hereinreicht; die Typen nur nach ihrer
// Form, damit es keinen Kreis mit mitwachsen-state.ts gibt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Ecke mitnehmen drinnen (#336 R1)“)

import type { Point } from '../../data/games/mitwachsen';
import type { Dir } from '../../lib/games/front';

/** Was hier vom Zustand zählt: schläft die Figur, wo steht sie, wohin schaut sie */
type Who = { sleeping: boolean; player: { x: number; y: number; dir: Dir } };
/** Ein Pfeil als Befehl `move` (wie `MoveCmd`), hier nur ein Schritt oder eine Drehung */
type Arrow = { type: 'move'; dir: Dir; fresh?: true; turn?: true };
/** Ein Befehl (wie `Cmd`): nur seine Art und, bei einem Pfeil, Richtung, neu gedrückt und Drehung */
type AnyCmd = { type: string; dir?: Dir; fresh?: true; turn?: true };
/** Ergebnis eines Befehls (wie `Step`) */
type Done<S> = { state: S; events: readonly { type: string }[] };
/** Die Regel „Ecke mitnehmen“ eines Innenraums (`InsideRules.corner`) in den Regeln der Pakete */
type CornerRules<S, W> = readonly { rules?: { inside?: { corner?: (s: S, world: W, cmd: Arrow) => Point | null } } }[];

/**
 * „Ecke mitnehmen“ (#336 R1): Sagt die Regel eines Innenraums (`InsideRules.corner`) zu einer Vierteldrehung (`turn`)
 * ein Feld voraus, geht die Figur erst diesen Schritt (ein ganz normaler Schritt nach vorn mit allem, was dazugehört:
 * `once`, der Befehl ohne Ecke) und schaut dann in die neue Richtung. Nur, wenn der Schritt ein schlichter Schritt war:
 * Die Figur steht danach genau dort (ein Wesen, ein Tier oder eine Geheimwand hielte sie an), wach (kein Bett), und
 * keine Treppe, Tür oder kein Geheimgang hat sie versetzt (Ereignis `inside`). Sonst null: Die Drehung bleibt eine
 * Drehung auf der Stelle wie bisher. Die Ansicht zeigt erst das Gleiten, dann die Drehung (`CornerHold`)
 */
export function cornered<
  S extends Who,
  W extends { cell(x: number, y: number): { deco: string | null } },
  R extends Done<S>,
>(state: S, world: W, cmd: AnyCmd, rules: CornerRules<S, W>, once: (cmd: Arrow) => R): R | null {
  if (cmd.type !== 'move' || !cmd.turn || !cmd.dir || state.sleeping) return null;
  const turn: Arrow = { type: 'move', dir: cmd.dir, turn: true, ...(cmd.fresh && { fresh: true as const }) };
  let at: Point | null | undefined = null;
  for (const r of rules) if ((at = r.rules?.inside?.corner?.(state, world, turn))) break;
  if (!at || world.cell(...at).deco === 'bed') return null;
  const r = once({ type: 'move', dir: state.player.dir, ...(cmd.fresh && { fresh: true as const }) });
  const p = r.state.player;
  if (p.x !== at[0] || p.y !== at[1] || r.state.sleeping || r.events.some((e) => e.type === 'inside')) return null;
  p.dir = cmd.dir;
  return r;
}
