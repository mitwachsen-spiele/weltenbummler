// Wann die Äpfel auf der Krone des Riesenbaums nachwachsen (#168 Aufgabe C3, Rückmeldung des Vaters vom 13.12.2026:
// „die äpfel wachsen zu schnell. wenn man alles eingesammelt hat, gibt es da schon neue“) – rein, ohne DOM. Ein
// gepflücktes Nest wächst erst nach `APPLE_REGROW` Takten Spielzeit am Tag wieder voll (4 Minuten), und immer nur eins
// nach dem anderen: Die leeren Nester stehen in einer Schlange in der Reihenfolge des Pflückens, nur das vorderste wächst.
// Gezählt werden nur wache Takte (nachts ist es still, die Äpfel warten); Fahren, Laufen und Stehen zählen gleich.
// Eintrag `packs.wald.aepfel` (Paket der Wald-Welt): `leer`, die leeren Nester als "x,y" in der Reihenfolge der
// Schlange, und `wuchs`, wie viele Takte das vorderste schon gewachsen ist. Gezählte Takte statt eines Takts des Spiels,
// denn der Takt beginnt nach jedem Laden bei 0: So übersteht der Stand das Neuladen (gespeichert wie jeder Paketzustand,
// spätestens alle 10 s und beim Verlassen der Seite). Liegt im Kern, weil der Takt der Regeln im Kern läuft; die
// Wald-Welt (mitwachsen-wald-aepfel.ts) liest und schreibt ihn beim Pflücken. Kein neues Format des Spielstands
// (`VERSION` bleibt): Ältere Stände ohne Eintrag haben alle Nester voll, Kaputtes fällt weg, andere Felder bleiben.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Äpfel auf der Krone)

import { fromKey } from '../../lib/games/chunks';

/** So viele wache Takte (je 100 ms) wächst ein Nest, bis wieder Äpfel darin liegen: 4 Minuten Spielzeit am Tag */
export const APPLE_REGROW = 2400;

/** Die leeren Nester in der Reihenfolge der Schlange und wie weit das vorderste schon gewachsen ist (Takte) */
export type Aepfel = { leer: readonly string[]; wuchs: number };

type Packs = Readonly<Record<string, unknown>>;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const waldOf = (packs: Packs) => (isRecord(packs.wald) ? packs.wald : {});
const KEY = /^-?\d+,-?\d+$/;
const NONE: Aepfel = { leer: [], wuchs: 0 };

/** Der Eintrag (`packs.wald.aepfel`); ohne oder kaputt: alle Nester voll. Doppelte und kaputte Felder fallen weg */
export function aepfelOf(packs: Packs): Aepfel {
  const a = waldOf(packs).aepfel;
  if (!isRecord(a) || !Array.isArray(a.leer)) return NONE;
  const leer = [...new Set(a.leer.filter((k): k is string => typeof k === 'string' && KEY.test(k)))];
  if (!leer.length) return NONE;
  const w = typeof a.wuchs === 'number' && Number.isFinite(a.wuchs) ? Math.floor(a.wuchs) : 0;
  return { leer, wuchs: Math.min(APPLE_REGROW - 1, Math.max(0, w)) };
}

/** Neuer Zustand der Pakete mit diesem Eintrag; andere Felder von `packs.wald` und alle Pakete bleiben */
const withAepfel = (packs: Packs, aepfel: Aepfel): Record<string, unknown> => ({
  ...packs,
  wald: { ...waldOf(packs), aepfel: { leer: [...aepfel.leer], wuchs: aepfel.wuchs } },
});

/** Ist das Nest auf (x, y) gerade leer (gepflückt und noch nicht nachgewachsen)? */
export const isEmptied = (packs: Packs, x: number, y: number) => aepfelOf(packs).leer.includes(`${x},${y}`);

/**
 * Das Nest auf (x, y) ist gepflückt: Es stellt sich hinten an (war die Schlange leer, wächst es gleich von vorn). Schon
 * leer: Der Zustand bleibt, wie er ist
 */
export function emptied(packs: Record<string, unknown>, x: number, y: number): Record<string, unknown> {
  const a = aepfelOf(packs);
  const k = `${x},${y}`;
  return a.leer.includes(k) ? packs : withAepfel(packs, { leer: [...a.leer, k], wuchs: a.leer.length ? a.wuchs : 0 });
}

/** Wohin das Ereignis des Nachwachsens geht (wie `regrow` am Busch, mit `apple`: 3D baut nichts neu) */
type Events = { push(e: { type: 'regrow'; x: number; y: number; apple: true }): unknown };

/**
 * Ein wacher Takt (`tick` im Kern, nicht nachts): Das vorderste leere Nest wächst einen Takt; nach `APPLE_REGROW` liegen
 * darin wieder Äpfel (Ereignis `regrow` mit `apple`, stumm), dann wächst das nächste. Ohne leere Nester bleibt der
 * Zustand der Pakete, wie er ist (dasselbe Objekt)
 */
export function growApples(s: { packs: Record<string, unknown> }, events: Events) {
  const a = aepfelOf(s.packs);
  const [head, ...rest] = a.leer;
  if (head === undefined) return;
  if (a.wuchs + 1 < APPLE_REGROW) return void (s.packs = withAepfel(s.packs, { leer: a.leer, wuchs: a.wuchs + 1 }));
  s.packs = withAepfel(s.packs, { leer: rest, wuchs: 0 });
  const [x, y] = fromKey(head);
  events.push({ type: 'regrow', x, y, apple: true });
}
