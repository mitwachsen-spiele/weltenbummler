// Spielstand der Wolkenwelt – rein, nur im Welt-Paket der Wolkenwelt: ihr eigener Eintrag `packs.wolken` (das Paket
// migriert ihn selbst, der Kern trägt ihn nur). Seit Lieferung 3 (Plan docs/games/wolkenwelt.md, „Berichtigungen am
// Plan“ des Spikes): `bett`, das Bett, an dem Glitzi nach dem Schlafen liegt (die Gegend, in deren Bett die Figur zuletzt
// eingeschlafen ist, seit er fällig ist). Wie weit Glitzi ist (`stage`, `schlaeft`), steht wie bei jedem Fahrzeug in
// `packs.fahrt.wolken` (mitwachsen-ride-save.ts). Kein neues Format des Spielstands (`VERSION` bleibt): Ältere Stände
// ohne Eintrag gelten als „noch nicht da“, ein kaputter Eintrag oder ein unbekanntes Bett fällt weg, andere Felder
// (etwa `gast` der Glitzerblase, Lieferung 7) bleiben, wie sie sind.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi kommt)

import { REGION_IDS, type RegionId } from '../../../../data/games/mitwachsen';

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
