// Der Stand der Geschichte eines Geheimorts – rein, nur für Welt-Pakete (#255, Review X4d; Architektur-Regel
// `inside-is-for-packs`). Garten oben, Eisgrotte und Glutküche hielten dasselbe Werkzeug je in einer eigenen Kopie; hier
// steht es einmal:
// - Jede Geschichte speichert Takte (`State.tick`, nach jedem Laden wieder bei 0) in `packs[pack].geschichte`. Was fertig
//   ist oder aus einem früheren Laden stammt, setzt das Aufräumen je Takt auf `DONE` (`settledTick` der Geheimwände);
//   sonst holte der neue Takt den alten Wert ein, und es liefe vor Jonas' Augen noch einmal ab.
// - `progressOf`: wie weit etwas ist, das zu einem Takt begann; `DONE` oder ein Takt aus einem früheren Laden heißt
//   fertig.
// - `writePackKey`: einen Eintrag im Spielstand des Pakets ersetzen, der übrige Spielstand (Wesen, Geheimwand) bleibt.
// Was je Ort bleibt: welche Einträge die Geschichte hat, wie lange etwas dauert, Bild und Ton.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Zone 4 und die Geschichte (#255 X4d)“)

import { settledTick } from './mitwachsen-inside-geheim';
import type { State } from './mitwachsen-state';

/**
 * Der Takt, der im Spielstand „längst fertig“ heißt: weit vor jedem Takt eines Ladens, so gilt er immer als fertig, und
 * kein Takt trifft je wieder genau das Ende
 */
export const DONE = -1_000_000;

/** Ein Objekt aus dem Spielstand (kein Array, nicht null) */
export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Wie weit etwas ist, das zum Takt `at` begann (0 … 1); `DONE` oder ein Takt aus einem früheren Laden (später als jetzt,
 * noch nicht aufgeräumt): fertig
 */
export const progressOf = (at: number | undefined, tick: number, span: number): number =>
  at === undefined ? 0 : at === DONE || at > tick ? 1 : Math.max(0, Math.min(1, (tick - at) / span));

/** Ein Takt aufgeräumt (`settledTick` mit `DONE`); ohne Takt undefined */
export const settled = (at: number | undefined, tick: number, span: number): number | undefined =>
  at === undefined ? undefined : settledTick(at, tick, span, DONE);

/** Alle Takte eines Eintrags aufgeräumt; derselbe Eintrag, wenn sich nichts ändert */
export function settledAll(
  rec: Readonly<Record<string, number>>,
  tick: number,
  span: number,
): Readonly<Record<string, number>> {
  const stale = Object.entries(rec).filter(([, at]) => settledTick(at, tick, span, DONE) !== at);
  return stale.length ? { ...rec, ...Object.fromEntries(stale.map(([id]) => [id, DONE])) } : rec;
}

/** Der gespeicherte Stand der Geschichte eines Pakets als Objekt (fehlt oder kaputt: undefined) */
export function storyRecord(
  packs: Readonly<Record<string, unknown>>,
  pack: string,
): Record<string, unknown> | undefined {
  const own = packs[pack];
  const v = isRecord(own) ? own.geschichte : undefined;
  return isRecord(v) ? v : undefined;
}

/** Einen Eintrag (`key`) im Spielstand des Pakets ersetzen; der übrige Spielstand des Pakets bleibt */
export function writePackKey(s: State, pack: string, key: string, value: unknown) {
  const own = s.packs[pack];
  s.packs = { ...s.packs, [pack]: { ...(isRecord(own) ? own : {}), [key]: value } };
}
