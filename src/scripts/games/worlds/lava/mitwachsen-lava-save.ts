// Spielstand der Lava-Welt – rein, nur im Welt-Paket der Lava-Welt: ihr eigener Eintrag `packs.lava` (das Paket liest
// und schreibt ihn selbst, der Kern trägt ihn nur). Seit Aufgabe 5 (#96, Plan docs/games/lavawelt.md): `punkt`, wie
// weit Pünktchen ist (`stage`: `faellig` beim Einschlafen, `bereit`, sobald er die Figur am Vorfeld begrüßt hat,
// `offen`, wenn das Lavator offen ist; `schlaeft`: kam am Abend schlafend, wacht am nächsten echten Spieltag auf),
// `bett`, das Bett, an dem er sitzt (die Gegend, in deren Bett die Figur zuletzt eingeschlafen ist, seit er fällig
// ist), und `platten`, wie viele Basaltplatten der Plattenreihe am Vorfeld des Lavators liegen (0 … `ROW`; einmal ganz
// gelegt, bleibt sie Weg der Welt). Eigener Eintrag statt `packs.fahrt`, weil Pünktchen kein Fahrzeug ist (der
// Glutballon bekommt dort seinen). Seit Aufgabe 14 („Mit dem Ballon zum Tor“): `ballon`, wo der Glutballon des
// Ereignisses steht (`tor`: gelandet am Vorfeld des Lavators; fehlt: am Bett; fällt weg, sobald das Lavator offen ist);
// `bett` ist dann das Bett, an dem er morgens steht. Kein neues Format des Spielstands (`VERSION` bleibt): Ältere
// Stände ohne Eintrag gelten als „noch nicht da“, ein kaputter Eintrag oder ein unbekanntes Bett fällt weg, andere
// Felder bleiben, wie sie sind. Seit Aufgabe 10: `turm`, wie hoch die Steinmännchen auf der obersten Terrasse sind (je
// eines 0 … `CAIRN_TOP` Steine, als Liste; fehlt sie oder ist eine Stufe kaputt, zählt sie als 0).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Pünktchen)

import { REGION_IDS, type RegionId } from '../../../../data/games/mitwachsen';
import { LAVA_ROW } from '../../mitwachsen-apron';

/** Wie weit Pünktchen ist */
export type PunktStage = 'faellig' | 'bereit' | 'offen';
export type Punkt = { stage: PunktStage; schlaeft?: true };
const STAGES: readonly PunktStage[] = ['faellig', 'bereit', 'offen'];
/** Reihenfolge der Stufen (-1: noch nicht da) */
export const punktRank = (stage: PunktStage | undefined): number => (stage ? STAGES.indexOf(stage) : -1);
/** So viele Basaltplatten hat die Reihe am Vorfeld */
export const ROW = LAVA_ROW.rows;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const lavaOf = (packs: Readonly<Record<string, unknown>>) => (isRecord(packs.lava) ? packs.lava : {});
const withLava = (packs: Readonly<Record<string, unknown>>, more: Record<string, unknown>) => ({
  ...packs,
  lava: { ...lavaOf(packs), ...more },
});

/** Pünktchens Eintrag (`packs.lava.punkt`); undefined: noch nicht da, kaputt oder unbekannte Stufe */
export function punktOf(packs: Readonly<Record<string, unknown>>): Punkt | undefined {
  const p = lavaOf(packs).punkt;
  if (!isRecord(p) || !(STAGES as readonly unknown[]).includes(p.stage)) return undefined;
  return { stage: p.stage as PunktStage, ...(p.schlaeft === true && { schlaeft: true as const }) };
}

/** Neuer Zustand der Pakete mit diesem Eintrag für Pünktchen; andere Felder von `packs.lava` und alle Pakete bleiben */
export const withPunkt = (packs: Readonly<Record<string, unknown>>, punkt: Punkt): Record<string, unknown> =>
  withLava(packs, { punkt });

/** Bett, an dem Pünktchen sitzt (`packs.lava.bett`); undefined: keins gemerkt, kaputt oder unbekannt */
export function punktBett(packs: Readonly<Record<string, unknown>>): RegionId | undefined {
  const bett = lavaOf(packs).bett;
  return (REGION_IDS as readonly unknown[]).includes(bett) ? (bett as RegionId) : undefined;
}

/** Neuer Zustand der Pakete mit diesem Bett */
export const withPunktBett = (packs: Readonly<Record<string, unknown>>, bett: RegionId): Record<string, unknown> =>
  withLava(packs, { bett });

/** Steht der Glutballon des Ereignisses am Vorfeld des Lavators (`packs.lava.ballon` `tor`; sonst am Bett)? */
export const ballonAtGate = (packs: Readonly<Record<string, unknown>>): boolean => lavaOf(packs).ballon === 'tor';

/** Neuer Zustand der Pakete, in dem der Glutballon des Ereignisses am Vorfeld steht (`tor`) oder am Bett (Feld fehlt) */
export function withBallonAt(packs: Readonly<Record<string, unknown>>, tor: boolean): Record<string, unknown> {
  if (tor) return withLava(packs, { ballon: 'tor' });
  if (!ballonAtGate(packs)) return { ...packs };
  const lava = { ...lavaOf(packs) };
  delete lava.ballon;
  return { ...packs, lava };
}

/** Wie viele Platten der Reihe liegen (0 … `ROW`; ohne Eintrag oder kaputt: 0) */
export function plattenOf(packs: Readonly<Record<string, unknown>>): number {
  const n = lavaOf(packs).platten;
  return typeof n === 'number' && Number.isInteger(n) ? Math.max(0, Math.min(ROW, n)) : 0;
}

/** Neuer Zustand der Pakete mit so vielen gelegten Platten */
export const withPlatten = (packs: Readonly<Record<string, unknown>>, n: number): Record<string, unknown> =>
  withLava(packs, { platten: Math.max(0, Math.min(ROW, n)) });

/**
 * Ein neuer echter Spieltag (`WorldPack.dawn`): Kam Pünktchen am Abend schlafend, wacht er auf (`schlaeft` fällt weg);
 * sonst bleibt der Zustand, wie er ist (dasselbe Objekt)
 */
export function dawnLava(packs: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const p = punktOf(packs);
  return p?.schlaeft ? withPunkt(packs, { stage: p.stage }) : packs;
}

/** So viele Steine trägt ein Steinmännchen höchstens (Aufgabe 10) */
export const CAIRN_TOP = 3;

/** Wie viele Steine das Steinmännchen `n` trägt (`packs.lava.turm`, 0 … `CAIRN_TOP`; fehlt oder kaputt: 0) */
export function turmOf(packs: Readonly<Record<string, unknown>>, n: number): number {
  const list = lavaOf(packs).turm;
  const v = Array.isArray(list) ? (list as unknown[])[n] : undefined;
  return typeof v === 'number' && Number.isInteger(v) ? Math.max(0, Math.min(CAIRN_TOP, v)) : 0;
}

/** Neuer Zustand der Pakete, in dem das Steinmännchen `n` so viele Steine trägt; die anderen bleiben */
export function withTurm(packs: Readonly<Record<string, unknown>>, n: number, stage: number): Record<string, unknown> {
  const len = Math.max(n + 1, Array.isArray(lavaOf(packs).turm) ? (lavaOf(packs).turm as unknown[]).length : 0);
  const turm = Array.from({ length: len }, (_, i) =>
    i === n ? Math.max(0, Math.min(CAIRN_TOP, stage)) : turmOf(packs, i),
  );
  return withLava(packs, { turm });
}
