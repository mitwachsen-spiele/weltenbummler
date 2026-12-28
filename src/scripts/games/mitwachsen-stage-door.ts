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
// Seit #255 K2 die Tür-Kette (entschieden am 24.12.2026, Frage 20): eine Tür je Nacht, in der Reihe von `STAGE_PLACES`
// (Pyramide, Garten oben, Riff, Eisgrotte, Glutküche, Wolkenschloss, Biberbau). Die nächste Tür wacht erst in der Nacht
// nach dem ersten Betreten des vorigen Orts (`packs.innen.betreten`, gemerkt beim Hineingehen: `markEntered`), nie mehr
// als eine je Nacht (`chainNext`); ein Ort, der nicht gebaut ist, dessen Schalter aus ist oder dessen Welt draußen nicht
// fertig ist (Tor zu, `ready` nicht geschafft), wird übersprungen und kommt dazu, sobald er so weit ist. Die Tür dieser
// Nacht merkt sich der Spielstand als Morgen-Ruf (`packs.innen.morgen`), wenn Jonas ihren Ort noch nie betreten hat:
// Beim nächsten Aufwachen bringt Glitzi Jonas mit warmem Abblenden vor sie (`morningSpot`, aus `wake` in
// mitwachsen-state.ts), aus jedem Bett, auch aus einer anderen Welt; ohne lange Wege. Alte Spielstände: ohne `betreten` hat Jonas noch keinen Ort betreten, wache Türen bleiben wach.
// Seit #255 X1e kann ein Ort dazu eine volle Leiste verlangen (`StagePlace.full`, der Garten oben die der Grotte): Die
// vollen Gegenden kommen vom Spielstand der Tiere (`full` in mitwachsen-guide.ts, aus `sleep`), ohne sie zählt keine.
// Seit #255 X5e kann ein Ort verlangen, dass Jonas draußen schon einmal an einer Stelle war (`StagePlace.seen`, das
// Wolkenschloss: die Sternwolke): gezählt an den gefundenen Sehenswürdigkeiten (`found` im Spielstand, aus `sleep`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Spielstufe (#234 P2)“ und „Tür-Kette (#255 K2)“)

import { insideOn, liveOn, type InsideId } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES, stageAllows, type Age, type StagePlace } from '../../data/games/mitwachsen-stage';
import { REGIONS, type GateId, type Point, type RegionId } from '../../data/games/mitwachsen';
import type { InsideWorld } from './mitwachsen-pack-types';

type Packs = Readonly<Record<string, unknown>>;
/** Schlüssel im Spielstand der Pakete */
export const DOORS_KEY = 'innen';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const placeOf = (id: string): StagePlace | undefined => STAGE_PLACES.find((p) => p.id === id);

/** Bekannte Orte der Liste `packs.innen[key]`, ohne doppelte; ein kaputter Eintrag gilt als leer */
function placesIn(packs: Packs, key: 'wach' | 'betreten' | 'andenken'): InsideId[] {
  const entry = packs[DOORS_KEY];
  const list: unknown = isRecord(entry) ? entry[key] : undefined;
  return Array.isArray(list)
    ? [...new Set(list.filter((id): id is InsideId => typeof id === 'string' && !!placeOf(id)))]
    : [];
}

/** Kennungen der wachen Türen (`packs.innen.wach`), nur bekannte Orte, ohne doppelte */
export const awakeDoors = (packs: Packs): InsideId[] => placesIn(packs, 'wach');

/** Orte, die Jonas schon einmal betreten hat (`packs.innen.betreten`, #255 K2); alte Stände: keiner */
export const enteredPlaces = (packs: Packs): InsideId[] => placesIn(packs, 'betreten');

/**
 * Orte, deren Geschichte Jonas zu Ende gebracht hat und die darum draußen ihr Andenken hinterlassen
 * (`packs.innen.andenken`, #255 X1d; Entscheidung vom 24.12.2026: „Je Ort genau ein kleines Andenken draußen, kein neues
 * Tier“). Für immer; alte Stände: keins
 */
export const keepsakes = (packs: Packs): InsideId[] => placesIn(packs, 'andenken');

/**
 * Das Andenken des Orts `id` merken (#255 X1d, vom Paket des Orts am Ende seiner Geschichte): Es bleibt für immer.
 * Dasselbe Objekt, wenn es schon da ist
 */
export function markKeepsake(packs: Packs, id: InsideId): Packs {
  const have = keepsakes(packs);
  return have.includes(id) ? packs : withEntry(packs, { andenken: [...have, id].sort() });
}

/** Der gemerkte Eintrag `packs.innen.morgen`, wenn er einen bekannten Ort nennt (auch einen schon betretenen) */
function calledDoor(packs: Packs): InsideId | undefined {
  const entry = packs[DOORS_KEY];
  const id = isRecord(entry) ? entry.morgen : undefined;
  return typeof id === 'string' && placeOf(id) ? (id as InsideId) : undefined;
}

/**
 * Der Morgen-Ruf (`packs.innen.morgen`, #255 K2): die Tür, die zuletzt über Nacht aufwachte und noch nicht betreten ist.
 * Ein Ruf zu einem schon betretenen Ort gilt nicht (Glitzi bringt Jonas nie an einen Ort, den er schon kennt)
 */
export function morningDoor(packs: Packs): InsideId | undefined {
  const id = calledDoor(packs);
  return id && !enteredPlaces(packs).includes(id) ? id : undefined;
}

/** Spielstand der Pakete mit geändertem Eintrag `innen` (`undefined` löscht den Schlüssel) */
function withEntry(packs: Packs, patch: Record<string, unknown>): Packs {
  const old = packs[DOORS_KEY];
  const entry: Record<string, unknown> = { ...(isRecord(old) ? old : {}), ...patch };
  for (const k of Object.keys(patch)) if (patch[k] === undefined) delete entry[k];
  return { ...packs, [DOORS_KEY]: entry };
}

/** Der Ort hinter der Gegend `region` (`Region.inside`), sonst undefined */
export const placeOfRegion = (region: string): InsideId | undefined => REGIONS.find((r) => r.id === region)?.inside;

/** Ist der Ort freigeschaltet: sein eigener Schalter und der seiner Welt (ohne Welt-Schalter ist sie immer da, #255 K1)? */
export const placeLive = (p: StagePlace): boolean => insideOn(p.id) && (!p.world || liveOn(p.world));

/**
 * Ist draußen geschafft, was der Ort verlangt (`StagePlace.ready`): eine Liste im Spielstand der Pakete, die jeden
 * verlangten Eintrag (`ids`) enthält? Andere Einträge zählen nicht (eine Schale 99 ersetzt keine der sechs). Ohne
 * Bedingung immer; ein kaputter Eintrag zählt nicht. Verlangt der Ort eine volle Leiste (`StagePlace.full`, #255 X1e),
 * muss ihre Gegend unter den vollen sein (`full`; ohne Angabe ist keine voll). Verlangt er, dass Jonas schon einmal
 * dort war (`StagePlace.seen`, #255 X5e), muss eins der Dinge gefunden sein (`found`; ohne Angabe keins)
 */
export function placeReady(
  packs: Packs,
  p: Pick<StagePlace, 'ready' | 'full' | 'seen'>,
  full: readonly RegionId[] = [],
  found: readonly string[] = [],
): boolean {
  if (p.full && !full.includes(p.full)) return false;
  if (p.seen && !p.seen.some((id) => found.includes(id))) return false;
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

/**
 * Nur der Entwickler-Schalter (`awakeIn` in mitwachsen-dev.ts, #255 X1b): Spielstand der Pakete, in dem dazu die Türen
 * `ids` wach sind (sonst wachen sie nur über Schlaf, `wakeDoors`); gespeichert wird im Blick hinein nichts
 */
export const withAwake = (packs: Packs, ids: readonly InsideId[]): Packs =>
  withDoors(packs, [...new Set([...awakeDoors(packs), ...ids])]);

/** Spielstand der Pakete mit diesen wachen Türen; dasselbe Objekt, wenn sich nichts ändert */
function withDoors(packs: Packs, wach: readonly InsideId[]): Packs {
  const before = awakeDoors(packs);
  if (before.length === wach.length && wach.every((id) => before.includes(id))) return packs;
  return withEntry(packs, { wach: [...wach].sort() });
}

/**
 * Die Tür der Kette, die heute Nacht aufwacht (#255 K2), sonst undefined. Die Orte in der Reihe von `STAGE_PLACES`: Wer
 * nicht dran sein kann (Stufe zu klein, nicht gebaut oder Schalter aus, Tor seiner Welt zu, draußen nicht geschafft), wird
 * übersprungen. Der erste übrige Ort, dessen Tür schläft, ist dran; eine wache Tür, deren Ort Jonas noch nie betreten
 * hat, hält die Kette an. So wacht nie mehr als eine Tür je Nacht, und ein übersprungener Ort kommt später dazu. `full`:
 * die Gegenden, deren Leiste voll ist (#255 X1e); `found`: die gefundenen Sehenswürdigkeiten (#255 X5e)
 */
export function chainNext(
  packs: Packs,
  age: Age,
  open: readonly GateId[],
  full: readonly RegionId[] = [],
  found: readonly string[] = [],
): InsideId | undefined {
  const [wach, betreten] = [awakeDoors(packs), enteredPlaces(packs)];
  for (const p of STAGE_PLACES) {
    const ready = placeReady(packs, p, full, found);
    if (!stageAllows(age, p.minAge) || !placeLive(p) || !open.includes(p.gate) || !ready) continue;
    if (!wach.includes(p.id)) return p.id;
    if (!betreten.includes(p.id)) return undefined;
  }
  return undefined;
}

/**
 * Beim Einschlafen: Türen über der Stufe schlafen; von den übrigen wacht höchstens eine auf, die nächste der Kette
 * (`chainNext`), und wird der Morgen-Ruf, wenn Jonas ihren Ort noch nie betreten hat. Wacht eine schon bekannte Tür
 * wieder auf (der Vater stellte die Stufe herunter und wieder hoch), ruft sie nicht: Jonas wacht wie immer im Bett auf.
 * Ein liegengebliebener Ruf zu einem betretenen Ort fällt weg. Sonst bleibt alles, wie es war (dasselbe Objekt), auch
 * ein offener Morgen-Ruf
 */
export function wakeDoors(
  packs: Packs,
  age: Age,
  open: readonly GateId[],
  full: readonly RegionId[] = [],
  found: readonly string[] = [],
): Packs {
  const wach = awakeDoors(packs).filter((id) => stageAllows(age, placeOf(id)!.minAge));
  const [next, betreten, called] = [chainNext(packs, age, open, full, found), enteredPlaces(packs), calledDoor(packs)];
  const doors = withDoors(packs, next ? [...wach, next] : wach);
  if (next && !betreten.includes(next)) return withEntry(doors, { morgen: next });
  return called && betreten.includes(called) ? withEntry(doors, { morgen: undefined }) : doors;
}

/**
 * Beim Hineingehen in den Ort `id` (#255 K2, aus `enter` in mitwachsen-inside-rules.ts über `placeOfRegion`): Er gilt
 * als betreten, ein Morgen-Ruf zu ihm ist erledigt. Dasselbe Objekt, wenn sich nichts ändert (kein Ort, schon betreten)
 */
export function markEntered(packs: Packs, id: InsideId | undefined): Packs {
  const [betreten, morgen] = [enteredPlaces(packs), calledDoor(packs)];
  if (!id || (betreten.includes(id) && morgen !== id)) return packs;
  return withEntry(packs, {
    betreten: [...new Set([...betreten, id])].sort(),
    morgen: morgen === id ? undefined : morgen,
  });
}

/**
 * Der Morgen-Ruf beim Aufwachen (#255 K2): Ist eine Tür über Nacht aufgewacht (`morningDoor`), noch wach und ihr Ort in
 * der Welt gebaut, bringt Glitzi Jonas vor sie: ein freies Feld vor der Tür (`porch`, in der Gegend davor), gleich aus
 * welchem Bett; `door`: das Feld der Tür, zu dem Jonas schaut (die Richtung rechnet `wake` mit `dirTo` aus
 * mitwachsen-free.ts, damit dieses Modul für das Menü leicht bleibt). Sonst undefined; dann wartet der Ruf auf einen
 * Morgen, an dem der Ort da ist und vor der Tür ein Feld frei ist
 */
export function morningSpot(
  packs: Packs,
  age: Age,
  world: InsideWorld,
  free: (near: Point, ok: (x: number, y: number) => boolean) => Point | null,
): { at: Point; door: Point; region: RegionId } | undefined {
  const id = morningDoor(packs);
  const region = REGIONS.find((r) => r.inside === id)?.id;
  const way = region && world.insides?.get(region);
  if (!id || !way || !doorAwake(packs, id, age)) return undefined;
  const porch = way.porch[0]!;
  const outer = world.realm(...porch);
  const at = free(porch, (x, y) => world.realm(x, y) === outer);
  if (!at) return undefined;
  return { at, door: way.gate[0]!, region };
}

/**
 * So lange blendet das Bild beim Morgen-Ruf warm ab (ms): wie der Flug am Schluss der Pyramide (`INSIDE_FADE.flug`,
 * „Glitzi trägt Jonas in einem kurzen, sanften Flug“), hier vom Bett vor die Tür; bei reduzierter Bewegung ein Schnitt
 */
export const MORNING_FADE = 1400;

/** Den Morgen-Ruf löschen (nach dem Bringen) */
export const withoutMorning = (packs: Packs): Packs => withEntry(packs, { morgen: undefined });

/** Nach dem Herunterstellen im Menü: Türen über der neuen Stufe schlafen sofort wieder (dann erst über Schlaf wach) */
export const sleepBelow = (packs: Packs, age: Age): Packs =>
  withDoors(
    packs,
    awakeDoors(packs).filter((id) => stageAllows(age, placeOf(id)!.minAge)),
  );
