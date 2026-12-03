// Spielstand der Wolkenwelt – rein, nur im Welt-Paket der Wolkenwelt: ihr eigener Eintrag `packs.wolken` (das Paket
// migriert ihn selbst, der Kern trägt ihn nur). Seit Lieferung 3 (Plan docs/games/wolkenwelt.md, „Berichtigungen am
// Plan“ des Spikes): `bett`, das Bett, an dem Glitzi nach dem Schlafen liegt (die Gegend, in deren Bett die Figur zuletzt
// eingeschlafen ist, seit er fällig ist). Wie weit Glitzi ist (`stage`, `schlaeft`), steht wie bei jedem Fahrzeug in
// `packs.fahrt.wolken` (mitwachsen-ride-save.ts). Kein neues Format des Spielstands (`VERSION` bleibt): Ältere Stände
// ohne Eintrag gelten als „noch nicht da“, ein kaputter Eintrag oder ein unbekanntes Bett fällt weg, andere Felder
// (etwa `gast` der Glitzerblase, Lieferung 7, seit #96 ungelesen) bleiben, wie sie sind. Seit #34 `bruecken`: die angeschalteten
// Regenbogenbrücken (`a` … `e`); ohne Eintrag sind alle blass. Seit #46 über die feste Kennung jeder Brücke
// (`Bridge.id`), nicht über ihre Stelle in `WOLKEN.bridges`: So überstehen angeschaltete Schalter den Umbau. Seit #35
// `schafe`: wie weit jeder der drei Wolkenhaufen auf der Hüpfwolke zum Wolkenschaf gewachsen ist (Stufe je Haufen,
// 0 … 3); ohne Eintrag sind es lauter Haufen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi kommt)

import { REGION_IDS, type RegionId } from '../../../../data/games/mitwachsen';
import { BRIDGE_IDS, WOLKEN, type Bridge, type BridgeId } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Bett, an dem Glitzi liegt (`packs.wolken.bett`); undefined: keins gemerkt, kaputt oder unbekannt */
export function bettOf(packs: Readonly<Record<string, unknown>>): RegionId | undefined {
  const bett = isRecord(packs.wolken) ? packs.wolken.bett : undefined;
  return (REGION_IDS as readonly unknown[]).includes(bett) ? (bett as RegionId) : undefined;
}

/**
 * Neuer Zustand der Pakete mit diesem Bett: Ein kaputter Eintrag `packs.wolken` wird ersetzt, andere Felder darin und
 * alle anderen Pakete bleiben
 */
export const withBett = (packs: Readonly<Record<string, unknown>>, bett: RegionId): Record<string, unknown> => ({
  ...packs,
  wolken: { ...(isRecord(packs.wolken) ? packs.wolken : {}), bett },
});

export { BRIDGE_IDS };
/**
 * Kennungen der Brücken, die es in der Wolkenwelt gibt (`WOLKEN.bridges`, #46): heute `a` … `e`, nach dem Umbau (U5)
 * `b`, `c`, `d`
 */
export const LIVE_BRIDGES: readonly BridgeId[] = (WOLKEN.bridges as readonly Bridge[]).map((b) => b.id);
/** Nummer `note` der Brücke mit dieser Kennung: ihre Stelle in `BRIDGE_IDS` (0 = A … 4 = E), fest, auch nach dem Umbau */
export const noteOf = (id: BridgeId): number => BRIDGE_IDS.indexOf(id);
const NONE: ReadonlySet<number> = new Set();
const clean = new WeakMap<object, ReadonlySet<number>>();

/** Angeschaltete Brücken (Nummern) aus einem Eintrag `bruecken`, nur Brücken aus `live` */
const litIn = (list: unknown, live: readonly BridgeId[]): ReadonlySet<number> => {
  const ids: readonly unknown[] = Array.isArray(list) ? list : [];
  return new Set(BRIDGE_IDS.flatMap((id, n) => (ids.includes(id) && live.includes(id) ? [n] : [])));
};

/**
 * Angeschaltete Regenbogenbrücken als Nummern (`noteOf`: 0 = A … 4 = E) aus `packs.wolken.bruecken` (#34), über ihre
 * feste Kennung zugeordnet, nie über ihre Stelle in `WOLKEN.bridges` (#46). Nur Brücken, die es gibt (`live`): Eine
 * gespeicherte Brücke, die mit dem Umbau wegfiel, zeigt nichts an. Ältere Stände ohne Eintrag, ein kaputter Eintrag und
 * unbekannte Kennungen ergeben keine: Dann ist jede Brücke blass (aber begehbar)
 */
export function litOf(
  packs: Readonly<Record<string, unknown>>,
  live: readonly BridgeId[] = LIVE_BRIDGES,
): ReadonlySet<number> {
  const raw = packs.wolken;
  if (!isRecord(raw)) return NONE;
  if (live !== LIVE_BRIDGES) return litIn(raw.bruecken, live);
  let lit = clean.get(raw);
  if (!lit) {
    lit = litIn(raw.bruecken, live);
    clean.set(raw, lit);
  }
  return lit;
}

/**
 * Neuer Zustand der Pakete mit angeschalteter Brücke `n` (`noteOf`): Ein kaputter Eintrag `packs.wolken` wird ersetzt,
 * andere Felder darin (`bett`) und alle anderen Pakete bleiben. Gespeicherte Brücken, die es nicht mehr gibt (`live`),
 * fallen dabei still heraus
 */
export function withLit(
  packs: Readonly<Record<string, unknown>>,
  n: number,
  live: readonly BridgeId[] = LIVE_BRIDGES,
): Record<string, unknown> {
  const lit = new Set([...litOf(packs, live), n]);
  const bruecken = BRIDGE_IDS.filter((id, i) => lit.has(i) && live.includes(id));
  return { ...packs, wolken: { ...(isRecord(packs.wolken) ? packs.wolken : {}), bruecken } };
}

/** So oft hineinlaufen, dann steht das Wolkenschaf (Stufe 0 Haufen, 1 Bauch, 2 mit Beinchen, 3 Wolkenschaf) */
export const SHEEP = 3;
const NO_HEAPS: readonly number[] = Object.freeze([]);
const heapsClean = new WeakMap<object, readonly number[]>();

/**
 * Stufen der Wolkenhaufen (Index = Nummer des Haufens, `Cell.note`) aus `packs.wolken.schafe` (#35); ältere Stände ohne
 * Eintrag und kaputte Einträge ergeben lauter Haufen, Stufen außerhalb 1 … `SHEEP` gelten als 0
 */
export function heapsOf(packs: Readonly<Record<string, unknown>>): readonly number[] {
  const raw = packs.wolken;
  if (!isRecord(raw)) return NO_HEAPS;
  let heaps = heapsClean.get(raw);
  if (!heaps) {
    const list = raw.schafe;
    heaps = Array.isArray(list)
      ? list.map((v) => (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= SHEEP ? v : 0))
      : NO_HEAPS;
    heapsClean.set(raw, heaps);
  }
  return heaps;
}

/** Wie weit der Wolkenhaufen `n` gewachsen ist: 0 Haufen … `SHEEP` Wolkenschaf */
export const heapAt = (packs: Readonly<Record<string, unknown>>, n: number): number => heapsOf(packs)[n] ?? 0;

/**
 * Neuer Zustand der Pakete mit dem Wolkenhaufen `n` auf Stufe `stage`: Ein kaputter Eintrag `packs.wolken` wird ersetzt,
 * andere Felder darin (`bett`, `bruecken`) und alle anderen Pakete bleiben
 */
export function withHeap(packs: Readonly<Record<string, unknown>>, n: number, stage: number): Record<string, unknown> {
  const schafe = Array.from({ length: Math.max(heapsOf(packs).length, n + 1) }, (_, i) =>
    i === n ? stage : heapAt(packs, i),
  );
  return { ...packs, wolken: { ...(isRecord(packs.wolken) ? packs.wolken : {}), schafe } };
}
