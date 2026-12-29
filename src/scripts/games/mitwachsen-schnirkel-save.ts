// Spielstand von Schnecke Schnirkel, dem Boten des Pilzwalds (#298 PZ11, Plan docs/games/pilzwelt.md) – rein, ohne DOM.
// Eintrag `packs.pilze` (Paket des Pilzwalds, neben `trog`, `fruechte` und den Orten): `bote`, wie weit sie ist
// (`stage`: `faellig` beim Einschlafen, wenn jede Art samt Wasserwelt getroffen ist; `offen`, sobald sie das Kind im
// Blattwägelchen durch das offene Pilztor an ihren Halt am Pilzbett gebracht hat; `schlaeft`: kam zur „ins Bett“-Zeit
// ins Haus zurückgezogen, wacht am nächsten echten Spieltag auf; `blubbte`: die kleine Schnecke auf der Decke hat schon
// einmal leise „blubb“ gemacht, sie tut es nie wieder) und `bett`, das Bett, an dem morgens Schnirkel mit dem
// Blattwägelchen wartet (das zuletzt beschlafene, seit sie fällig ist). Liegt im Kern, nicht im Paket, weil zwei Pakete
// ihn lesen: der Pilzwald (Schnirkel, Ritual am Pilztor) und die Wolkenwelt (Glitzi fliegt das Kind vom Wolkenbett zum
// Fuß der Treppe, wo Schnirkel wach wartet, `schnirkelWaits` über `waitsAtFoot` in mitwachsen-foot.ts); Pakete
// importieren einander nicht. Auf dem gemeinsamen Spielstand der Boten (`heraldSave` in mitwachsen-herald-save.ts), wie
// die Erdmännchen der Wüste und die Otter der Wasserwelt. Kein neues Format des Spielstands (`VERSION` bleibt): Ältere
// Stände ohne Eintrag gelten als „noch nicht da“, ein kaputter Eintrag oder ein unbekanntes Bett fällt weg, andere Felder
// bleiben.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Öffnung)

import type { GateId, RegionId } from '../../data/games/mitwachsen';
import { heraldSave, type HeraldStage, type Packs } from './mitwachsen-herald-save';

/** Das Tor, das sie mit dem Kind öffnet */
export const SCHNIRKEL_GATE = 'pilze' as const;

/** Wie weit Schnirkel als Bote ist */
export type BoteStage = HeraldStage;
export type Bote = { stage: BoteStage; schlaeft?: true; blubbte?: true };

/** Ihr Spielstand (`heraldSave`, wie die Otter): `blubbte` kennt nur sie, es bleibt auch am neuen Spieltag */
export const BOTE_SAVE = heraldSave<Bote>({
  pack: 'pilze',
  key: 'bote',
  gate: SCHNIRKEL_GATE,
  extras: (p) => (p.blubbte === true ? { blubbte: true as const } : {}),
  awake: (o) => o,
});

/** Ihr Eintrag (`packs.pilze.bote`); undefined: noch nicht da, kaputt oder unbekannte Stufe */
export const boteOf = (packs: Packs): Bote | undefined => BOTE_SAVE.of(packs);

/** Neuer Zustand der Pakete mit diesem Eintrag; andere Felder von `packs.pilze` und alle Pakete bleiben */
export const withBote = (packs: Packs, bote: Bote): Record<string, unknown> => BOTE_SAVE.with(packs, bote);

/** Bett, an dem morgens Schnirkel wartet (`packs.pilze.bett`); undefined: keins gemerkt, kaputt oder unbekannt */
export const boteBett = (packs: Packs): RegionId | undefined => BOTE_SAVE.bett(packs);

/** Neuer Zustand der Pakete mit diesem Bett */
export const withBoteBett = (packs: Packs, bett: RegionId): Record<string, unknown> => BOTE_SAVE.withBett(packs, bett);

/**
 * Ein neuer echter Spieltag (`WorldPack.dawn`): Hat sie sich zur „ins Bett“-Zeit ins Haus zurückgezogen, kommt sie
 * wieder heraus (`schlaeft` fällt weg); sonst bleibt der Zustand, wie er ist (dasselbe Objekt)
 */
export const dawnPilze = (packs: Packs): Packs => BOTE_SAVE.dawn(packs);

/**
 * Wartet Schnirkel wach (das Ereignis der Öffnung)? Sie ist fällig, nicht seit dem Abend im Haus, ihr Schlüssel im
 * Spiel (`keyInPlay`: nur mit dem Schalter `PILZ_LIVE`, nach der Wasserwelt) und das Pilztor zu. Dann fliegt Glitzi das
 * Kind vom Wolkenbett nur bis zum Fuß der Treppe (Paket der Wolkenwelt), wo sie wartet
 */
export const schnirkelWaits = (packs: Packs, open: readonly GateId[]): boolean => BOTE_SAVE.waits(packs, open);
