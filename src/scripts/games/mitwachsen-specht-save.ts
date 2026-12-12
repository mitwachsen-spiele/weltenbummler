// Spielstand des alten Spechts, des Boten der Wald-Welt (#147 Aufgabe 9, Plan docs/games/waldwelt.md) – rein, ohne DOM.
// Eintrag `packs.wald` (Paket der Wald-Welt): `specht`, wie weit er ist (`stage`: `faellig` beim Einschlafen, wenn jede
// Art samt Wolken- und Lava-Welt getroffen ist; `offen`, sobald der Traktor das Kind durch das offene Tor im Spechtbaum
// ans Waldbett gebracht hat; `schlaeft`: kam zur „ins Bett“-Zeit schlafend, wacht am nächsten echten Spieltag auf) und
// `bett`, das Bett, an dem morgens der Traktor mit ihm wartet (das zuletzt beschlafene, seit er fällig ist). Liegt im
// Kern, nicht im Paket, weil zwei Pakete ihn lesen: die Wald-Welt (Traktor, Specht, Ritual) und die Wolkenwelt (Glitzi
// fliegt das Kind vom Wolkenbett zum Fuß der Treppe, wo der Traktor wach wartet, `spechtWaits`); Pakete importieren einander
// nicht. Wie `mitwachsen-way-out.ts` nur von Paketen importiert, nie vom Kern. Kein neues Format des Spielstands
// (`VERSION` bleibt): Ältere Stände ohne Eintrag gelten als „noch nicht da“, ein kaputter Eintrag oder ein unbekanntes
// Bett fällt weg, andere Felder bleiben, wie sie sind.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Öffnung)

import { REGION_IDS, keyInPlay, type GateId, type RegionId } from '../../data/games/mitwachsen';

/** Das Tor, das er aufklopft */
export const SPECHT_GATE = 'wald' as const;

/** Wie weit der alte Specht ist */
export type SpechtStage = 'faellig' | 'offen';
export type Specht = { stage: SpechtStage; schlaeft?: true };
const STAGES: readonly SpechtStage[] = ['faellig', 'offen'];

type Packs = Readonly<Record<string, unknown>>;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const waldOf = (packs: Packs) => (isRecord(packs.wald) ? packs.wald : {});
const withWald = (packs: Packs, more: Record<string, unknown>) => ({ ...packs, wald: { ...waldOf(packs), ...more } });

/** Sein Eintrag (`packs.wald.specht`); undefined: noch nicht da, kaputt oder unbekannte Stufe */
export function spechtOf(packs: Packs): Specht | undefined {
  const p = waldOf(packs).specht;
  if (!isRecord(p) || !(STAGES as readonly unknown[]).includes(p.stage)) return undefined;
  return { stage: p.stage as SpechtStage, ...(p.schlaeft === true && { schlaeft: true as const }) };
}

/** Neuer Zustand der Pakete mit diesem Eintrag; andere Felder von `packs.wald` und alle Pakete bleiben */
export const withSpecht = (packs: Packs, specht: Specht): Record<string, unknown> => withWald(packs, { specht });

/** Bett, an dem morgens der Traktor wartet (`packs.wald.bett`); undefined: keins gemerkt, kaputt oder unbekannt */
export function spechtBett(packs: Packs): RegionId | undefined {
  const bett = waldOf(packs).bett;
  return (REGION_IDS as readonly unknown[]).includes(bett) ? (bett as RegionId) : undefined;
}

/** Neuer Zustand der Pakete mit diesem Bett */
export const withSpechtBett = (packs: Packs, bett: RegionId): Record<string, unknown> => withWald(packs, { bett });

/**
 * Ein neuer echter Spieltag (`WorldPack.dawn`): Kam er zur „ins Bett“-Zeit schlafend, wacht er auf (`schlaeft` fällt
 * weg); sonst bleibt der Zustand, wie er ist (dasselbe Objekt)
 */
export function dawnWald(packs: Packs): Packs {
  const p = spechtOf(packs);
  return p?.schlaeft ? withSpecht(packs, { stage: p.stage }) : packs;
}

/**
 * Wartet der alte Specht wach mit dem Traktor (das Ereignis der Öffnung)? Er ist fällig, nicht seit dem Abend schlafend
 * (`schlaeft`: Er klopft erst am nächsten Spieltag, der Traktor nimmt dann niemanden mit), sein Schlüssel im Spiel
 * (`keyInPlay`: nur mit dem Schalter `WALD_LIVE`, nach der Lava-Welt) und das Tor im Spechtbaum zu. Dann fliegt Glitzi
 * das Kind vom Wolkenbett nur bis zum Fuß der Treppe (Paket der Wolkenwelt), wo der Traktor wartet; schläft er, fliegt
 * Glitzi wie sonst
 */
export function spechtWaits(packs: Packs, open: readonly GateId[]): boolean {
  const p = spechtOf(packs);
  return p?.stage === 'faellig' && !p.schlaeft && !open.includes(SPECHT_GATE) && keyInPlay(SPECHT_GATE, open);
}
