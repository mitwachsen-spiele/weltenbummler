// Spielstand der Otter, des Boten der Wasserwelt (#235 W11, Plan docs/games/wasserwelt.md) – rein, ohne DOM. Eintrag
// `packs.wasser` (Paket der Wasserwelt, neben `trog`, `fruechte` und `post`): `otter`, wie weit sie sind (`stage`:
// `faellig` beim Einschlafen, wenn jede Art samt Wüste getroffen ist; `offen`, sobald das Muschelboot das Kind durch das
// offene Muscheltor an seinen Halt neben dem Pfahlhaus gebracht hat; `schlaeft`: kamen zur „ins Bett“-Zeit schlafend,
// wachen am nächsten echten Spieltag auf; `rauschte`: die rosa Muschel auf der Decke hat schon einmal leise wie das
// Meer gerauscht, sie tut es nie wieder) und `bett`, das Bett, an dem morgens das Muschelboot mit ihnen wartet (das
// zuletzt beschlafene, seit sie fällig sind). Liegt im Kern, nicht im Paket, weil zwei Pakete ihn lesen: die Wasserwelt
// (Muschelboot, Otter, Wellensteine) und die Wolkenwelt (Glitzi fliegt das Kind vom Wolkenbett zum Fuß der Treppe, wo
// das Muschelboot wach wartet, `otterWaits` über `waitsAtFoot` in mitwachsen-foot.ts); Pakete importieren einander
// nicht. Nach dem Muster der Erdmännchen der Wüste (mitwachsen-erdmaennchen-save.ts) und des alten Spechts, wie diese
// nur von Paketen importiert, nie vom Kern. Kein neues Format des Spielstands (`VERSION` bleibt): Ältere Stände ohne
// Eintrag gelten als „noch nicht da“, ein kaputter Eintrag oder ein unbekanntes Bett fällt weg, andere Felder bleiben.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Öffnung)

import { REGION_IDS, keyInPlay, type GateId, type RegionId } from '../../data/games/mitwachsen';

/** Das Tor, das sie mit dem Kind öffnen */
export const OTTER_GATE = 'wasser' as const;

/** Wie weit die Otter sind */
export type OtterStage = 'faellig' | 'offen';
export type Otter = { stage: OtterStage; schlaeft?: true; rauschte?: true };
const STAGES: readonly OtterStage[] = ['faellig', 'offen'];

type Packs = Readonly<Record<string, unknown>>;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const wasserOf = (packs: Packs) => (isRecord(packs.wasser) ? packs.wasser : {});
const withWasser = (packs: Packs, more: Record<string, unknown>) => ({
  ...packs,
  wasser: { ...wasserOf(packs), ...more },
});

/** Ihr Eintrag (`packs.wasser.otter`); undefined: noch nicht da, kaputt oder unbekannte Stufe */
export function otterOf(packs: Packs): Otter | undefined {
  const p = wasserOf(packs).otter;
  if (!isRecord(p) || !(STAGES as readonly unknown[]).includes(p.stage)) return undefined;
  return {
    stage: p.stage as OtterStage,
    ...(p.schlaeft === true && { schlaeft: true as const }),
    ...(p.rauschte === true && { rauschte: true as const }),
  };
}

/** Neuer Zustand der Pakete mit diesem Eintrag; andere Felder von `packs.wasser` und alle Pakete bleiben */
export const withOtter = (packs: Packs, otter: Otter): Record<string, unknown> => withWasser(packs, { otter });

/** Bett, an dem morgens das Muschelboot wartet (`packs.wasser.bett`); undefined: keins gemerkt, kaputt oder unbekannt */
export function otterBett(packs: Packs): RegionId | undefined {
  const bett = wasserOf(packs).bett;
  return (REGION_IDS as readonly unknown[]).includes(bett) ? (bett as RegionId) : undefined;
}

/** Neuer Zustand der Pakete mit diesem Bett */
export const withOtterBett = (packs: Packs, bett: RegionId): Record<string, unknown> => withWasser(packs, { bett });

/**
 * Ein neuer echter Spieltag (`WorldPack.dawn`): Kamen sie zur „ins Bett“-Zeit schlafend, wachen sie auf (`schlaeft`
 * fällt weg); sonst bleibt der Zustand, wie er ist (dasselbe Objekt)
 */
export function dawnWasser(packs: Packs): Packs {
  const p = otterOf(packs);
  if (!p?.schlaeft) return packs;
  return withOtter(packs, { stage: p.stage, ...(p.rauschte && { rauschte: true as const }) });
}

/**
 * Wartet das Muschelboot mit den Ottern wach (das Ereignis der Öffnung)? Sie sind fällig, nicht seit dem Abend
 * schlafend, ihr Schlüssel im Spiel (`keyInPlay`: nur mit dem Schalter `WASSER_LIVE`, nach der Wüste) und das Muscheltor
 * zu. Dann fliegt Glitzi das Kind vom Wolkenbett nur bis zum Fuß der Treppe (Paket der Wolkenwelt), wo es wartet
 */
export function otterWaits(packs: Packs, open: readonly GateId[]): boolean {
  const p = otterOf(packs);
  return p?.stage === 'faellig' && !p.schlaeft && !open.includes(OTTER_GATE) && keyInPlay(OTTER_GATE, open);
}
