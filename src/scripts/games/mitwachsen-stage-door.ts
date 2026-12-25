// Türen der Orte, die eine Spielstufe brauchen (#234 P2) – rein, ohne DOM. Unter der Stufe schläft die Tür (im Bild die
// schlafende Sonne, kein Rot, kein Schloss); nach dem Hochstellen wacht sie nicht sofort auf, sondern erst über Schlaf:
// beim nächsten Einschlafen in irgendeinem Bett (`wakeDoors`, aus `sleep` in mitwachsen-state.ts), wie jede Welt
// öffnet. Dazu muss der Ort freigeschaltet sein (`insideOn`, `liveOn` seiner Welt) und das Tor seiner Welt offen. Wird
// die Stufe heruntergestellt, schläft die Tür sofort wieder (`sleepBelow`, aus dem Menü für Eltern) und wacht nach
// erneutem Hochstellen wieder erst über Schlaf auf. Gespeichert in `packs.innen.wach` (Kennungen wacher Türen), ohne
// neues Format des Spielstands; ein kaputter Eintrag gilt als leer. Bei Stufe 3 und bei ausgeschaltetem Ort bleibt der
// Spielstand der Pakete dasselbe Objekt: Für das Kind ändert sich nichts. Neutral, ohne einen bestimmten Ort in den
// Typen: auch für den späteren Unterwasser-Teil der Wasserwelt (#235). Seit #217 Aufgabe 11 muss draußen vorher
// geschafft sein, was der Ort verlangt (`StagePlace.ready`, `placeReady`; die Pyramide: alle sechs Feuerschalen
// brennen, der Sturm ist fort); das Hineingehen kommt mit P5.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Spielstufe (#234 P2)“)

import { insideOn, liveOn, type InsideId } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES, stageAllows, type Age, type StagePlace } from '../../data/games/mitwachsen-stage';
import type { GateId } from '../../data/games/mitwachsen';

type Packs = Readonly<Record<string, unknown>>;
/** Schlüssel im Spielstand der Pakete */
export const DOORS_KEY = 'innen';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const placeOf = (id: string): StagePlace | undefined => STAGE_PLACES.find((p) => p.id === id);

/** Kennungen der wachen Türen (`packs.innen.wach`), nur bekannte Orte, ohne doppelte */
export function awakeDoors(packs: Packs): InsideId[] {
  const entry = packs[DOORS_KEY];
  const list = isRecord(entry) && Array.isArray(entry.wach) ? entry.wach : [];
  return [...new Set(list.filter((id): id is InsideId => typeof id === 'string' && !!placeOf(id)))];
}

/** Ist der Ort freigeschaltet: sein eigener Schalter und der seiner Welt (ohne Welt-Schalter ist sie immer da, #255 K1)? */
export const placeLive = (p: StagePlace): boolean => insideOn(p.id) && (!p.world || liveOn(p.world));

/**
 * Ist draußen geschafft, was der Ort verlangt (`StagePlace.ready`): eine Liste im Spielstand der Pakete, die jeden
 * verlangten Eintrag (`ids`) enthält? Andere Einträge zählen nicht (eine Schale 99 ersetzt keine der sechs). Ohne
 * Bedingung immer; ein kaputter Eintrag zählt nicht
 */
export function placeReady(packs: Packs, p: Pick<StagePlace, 'ready'>): boolean {
  if (!p.ready) return true;
  const entry = packs[p.ready.pack];
  const list: unknown = isRecord(entry) ? entry[p.ready.key] : undefined;
  return Array.isArray(list) && p.ready.ids.every((id) => list.includes(id));
}

/** Ist die Tür des Orts `id` wach: freigeschaltet, Stufe reicht, über Schlaf aufgewacht? */
export function doorAwake(packs: Packs, id: InsideId, age: Age): boolean {
  const p = placeOf(id);
  return !!p && placeLive(p) && stageAllows(age, p.minAge) && awakeDoors(packs).includes(id);
}

/** Spielstand der Pakete mit diesen wachen Türen; dasselbe Objekt, wenn sich nichts ändert */
function withDoors(packs: Packs, wach: readonly InsideId[]): Packs {
  const before = awakeDoors(packs);
  if (before.length === wach.length && wach.every((id) => before.includes(id))) return packs;
  const old = packs[DOORS_KEY];
  const entry = isRecord(old) ? old : {};
  return { ...packs, [DOORS_KEY]: { ...entry, wach: [...wach].sort() } };
}

/**
 * Beim Einschlafen: Türen, deren Ort freigeschaltet ist, deren Stufe reicht, deren Tor offen ist (`open`) und vor denen
 * geschafft ist, was der Ort verlangt (`placeReady`), wachen auf (am Morgen sind sie wach); Türen über der Stufe
 * schlafen. Sonst bleibt alles, wie es war
 */
export function wakeDoors(packs: Packs, age: Age, open: readonly GateId[]): Packs {
  const wach = new Set(awakeDoors(packs));
  for (const p of STAGE_PLACES) {
    if (!stageAllows(age, p.minAge)) wach.delete(p.id);
    else if (placeLive(p) && open.includes(p.gate) && placeReady(packs, p)) wach.add(p.id);
  }
  return withDoors(packs, [...wach]);
}

/** Nach dem Herunterstellen im Menü: Türen über der neuen Stufe schlafen sofort wieder (dann erst über Schlaf wach) */
export const sleepBelow = (packs: Packs, age: Age): Packs =>
  withDoors(
    packs,
    awakeDoors(packs).filter((id) => stageAllows(age, placeOf(id)!.minAge)),
  );
