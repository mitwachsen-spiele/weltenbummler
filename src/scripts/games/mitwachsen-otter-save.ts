// Spielstand der Otter, des Boten der Wasserwelt (#235 W11, Plan docs/games/wasserwelt.md) – rein, ohne DOM. Eintrag
// `packs.wasser` (Paket der Wasserwelt, neben `trog`, `fruechte` und `post`): `otter`, wie weit sie sind (`stage`:
// `faellig` beim Einschlafen, wenn jede Art samt Wüste getroffen ist; `offen`, sobald das Muschelboot das Kind durch das
// offene Muscheltor an seinen Halt neben dem Pfahlhaus gebracht hat; `schlaeft`: kamen zur „ins Bett“-Zeit schlafend,
// wachen am nächsten echten Spieltag auf; `rauschte`: die rosa Muschel auf der Decke hat schon einmal leise wie das
// Meer gerauscht, sie tut es nie wieder) und `bett`, das Bett, an dem morgens das Muschelboot mit ihnen wartet (das
// zuletzt beschlafene, seit sie fällig sind). Liegt im Kern, nicht im Paket, weil zwei Pakete ihn lesen: die Wasserwelt
// (Muschelboot, Otter, Wellensteine) und die Wolkenwelt (Glitzi fliegt das Kind vom Wolkenbett zum Fuß der Treppe, wo
// das Muschelboot wach wartet, `otterWaits` über `waitsAtFoot` in mitwachsen-foot.ts); Pakete importieren einander
// nicht. Wie die Erdmännchen der Wüste auf dem gemeinsamen Spielstand der Boten (`heraldSave` in
// mitwachsen-herald-save.ts, Review W11: vorher eine Kopie), wie diese nur von Paketen importiert, nie vom Kern. Kein neues Format des Spielstands (`VERSION` bleibt): Ältere Stände ohne
// Eintrag gelten als „noch nicht da“, ein kaputter Eintrag oder ein unbekanntes Bett fällt weg, andere Felder bleiben.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Öffnung)

import type { GateId, RegionId } from '../../data/games/mitwachsen';
import { heraldSave, type HeraldStage, type Packs } from './mitwachsen-herald-save';

/** Das Tor, das sie mit dem Kind öffnen */
export const OTTER_GATE = 'wasser' as const;

/** Wie weit die Otter sind */
export type OtterStage = HeraldStage;
export type Otter = { stage: OtterStage; schlaeft?: true; rauschte?: true };

/** Ihr Spielstand (`heraldSave`, wie die Erdmännchen): `rauschte` kennen nur sie, es bleibt auch am neuen Spieltag */
export const OTTER_SAVE = heraldSave<Otter>({
  pack: 'wasser',
  key: 'otter',
  gate: OTTER_GATE,
  extras: (p) => (p.rauschte === true ? { rauschte: true as const } : {}),
  awake: (o) => o,
});

/** Ihr Eintrag (`packs.wasser.otter`); undefined: noch nicht da, kaputt oder unbekannte Stufe */
export const otterOf = (packs: Packs): Otter | undefined => OTTER_SAVE.of(packs);

/** Neuer Zustand der Pakete mit diesem Eintrag; andere Felder von `packs.wasser` und alle Pakete bleiben */
export const withOtter = (packs: Packs, otter: Otter): Record<string, unknown> => OTTER_SAVE.with(packs, otter);

/** Bett, an dem morgens das Muschelboot wartet (`packs.wasser.bett`); undefined: keins gemerkt, kaputt oder unbekannt */
export const otterBett = (packs: Packs): RegionId | undefined => OTTER_SAVE.bett(packs);

/** Neuer Zustand der Pakete mit diesem Bett */
export const withOtterBett = (packs: Packs, bett: RegionId): Record<string, unknown> =>
  OTTER_SAVE.withBett(packs, bett);

/**
 * Ein neuer echter Spieltag (`WorldPack.dawn`): Kamen sie zur „ins Bett“-Zeit schlafend, wachen sie auf (`schlaeft`
 * fällt weg); sonst bleibt der Zustand, wie er ist (dasselbe Objekt)
 */
export const dawnWasser = (packs: Packs): Packs => OTTER_SAVE.dawn(packs);

/**
 * Wartet das Muschelboot mit den Ottern wach (das Ereignis der Öffnung)? Sie sind fällig, nicht seit dem Abend
 * schlafend, ihr Schlüssel im Spiel (`keyInPlay`: nur mit dem Schalter `WASSER_LIVE`, nach der Wüste) und das Muscheltor
 * zu. Dann fliegt Glitzi das Kind vom Wolkenbett nur bis zum Fuß der Treppe (Paket der Wolkenwelt), wo es wartet
 */
export const otterWaits = (packs: Packs, open: readonly GateId[]): boolean => OTTER_SAVE.waits(packs, open);
