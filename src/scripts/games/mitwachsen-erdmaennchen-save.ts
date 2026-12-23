// Spielstand der Erdmännchen, des Boten der Wüstenwelt (#217 Aufgabe 10, Plan docs/games/wuestenwelt.md) – rein, ohne
// DOM. Eintrag `packs.sand` (Paket der Wüste, neben `fruechte` und `burg`): `erdmaennchen`, wie weit sie sind (`stage`:
// `faellig` beim Einschlafen, wenn jede Art samt Wald-Welt getroffen ist; `offen`, sobald der Sandsegler das Kind durch
// den offenen Sandsteinbogen ans Zeltbett gebracht hat; `schlaeft`: kamen zur „ins Bett“-Zeit schlafend, wachen am
// nächsten echten Spieltag auf; `kamel`: das Kamel aus der Tor-Geschichte trottet nach der Fahrt hinein zum Wasserloch
// der Oase (`kommt`) und liegt dort (`liegt`), bis zum nächsten Spieltag) und `bett`, das Bett, an dem morgens der Sandsegler mit ihnen wartet (das zuletzt
// beschlafene, seit sie fällig sind). Liegt im Kern, nicht im Paket, weil zwei Pakete ihn lesen: die Wüste (Segler,
// Erdmännchen, Ritual) und die Wolkenwelt (Glitzi fliegt das Kind vom Wolkenbett zum Fuß der Treppe, wo der Segler wach
// wartet, `erdWaits` über `waitsAtFoot` in mitwachsen-foot.ts); Pakete importieren einander nicht. Nach dem Muster des
// alten Spechts (mitwachsen-specht-save.ts), wie dieser nur von Paketen importiert, nie vom Kern. Kein neues Format des
// Spielstands (`VERSION` bleibt): Ältere Stände ohne Eintrag gelten als „noch nicht da“, ein kaputter Eintrag oder ein
// unbekanntes Bett fällt weg, andere Felder bleiben, wie sie sind.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Öffnung)

import { REGION_IDS, keyInPlay, type GateId, type RegionId } from '../../data/games/mitwachsen';

/** Das Tor, das sie mit dem Kind öffnen */
export const ERD_GATE = 'sand' as const;

/** Wie weit die Erdmännchen sind */
export type ErdStage = 'faellig' | 'offen';
/** Das Kamel aus der Tor-Geschichte nach der Fahrt hinein: trottet zum Wasserloch (`kommt`), liegt dort (`liegt`) */
export type Kamel = 'kommt' | 'liegt';
export type Erd = { stage: ErdStage; schlaeft?: true; kamel?: Kamel };
const STAGES: readonly ErdStage[] = ['faellig', 'offen'];
const KAMEL: readonly Kamel[] = ['kommt', 'liegt'];

type Packs = Readonly<Record<string, unknown>>;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const sandOf = (packs: Packs) => (isRecord(packs.sand) ? packs.sand : {});
const withSand = (packs: Packs, more: Record<string, unknown>) => ({ ...packs, sand: { ...sandOf(packs), ...more } });

/** Ihr Eintrag (`packs.sand.erdmaennchen`); undefined: noch nicht da, kaputt oder unbekannte Stufe */
export function erdOf(packs: Packs): Erd | undefined {
  const p = sandOf(packs).erdmaennchen;
  if (!isRecord(p) || !(STAGES as readonly unknown[]).includes(p.stage)) return undefined;
  return {
    stage: p.stage as ErdStage,
    ...(p.schlaeft === true && { schlaeft: true as const }),
    ...((KAMEL as readonly unknown[]).includes(p.kamel) && { kamel: p.kamel as Kamel }),
  };
}

/** Neuer Zustand der Pakete mit diesem Eintrag; andere Felder von `packs.sand` und alle Pakete bleiben */
export const withErd = (packs: Packs, erd: Erd): Record<string, unknown> => withSand(packs, { erdmaennchen: erd });

/** Bett, an dem morgens der Sandsegler wartet (`packs.sand.bett`); undefined: keins gemerkt, kaputt oder unbekannt */
export function erdBett(packs: Packs): RegionId | undefined {
  const bett = sandOf(packs).bett;
  return (REGION_IDS as readonly unknown[]).includes(bett) ? (bett as RegionId) : undefined;
}

/** Neuer Zustand der Pakete mit diesem Bett */
export const withErdBett = (packs: Packs, bett: RegionId): Record<string, unknown> => withSand(packs, { bett });

/**
 * Ein neuer echter Spieltag (`WorldPack.dawn`): Kamen sie zur „ins Bett“-Zeit schlafend, wachen sie auf (`schlaeft`
 * fällt weg); das Kamel liegt nicht mehr am Wasserloch (`kamel` fällt weg, es ist wieder eins der Kamele der Oase);
 * sonst bleibt der Zustand, wie er ist (dasselbe Objekt)
 */
export function dawnSand(packs: Packs): Packs {
  const p = erdOf(packs);
  return p?.schlaeft || p?.kamel ? withErd(packs, { stage: p.stage }) : packs;
}

/**
 * Wartet der Sandsegler mit den Erdmännchen wach (das Ereignis der Öffnung)? Sie sind fällig, nicht seit dem Abend
 * schlafend (`schlaeft`: Sie pfeifen erst am nächsten Spieltag, der Segler nimmt dann niemanden mit), ihr Schlüssel im
 * Spiel (`keyInPlay`: nur mit dem Schalter `SAND_LIVE`, nach der Wald-Welt) und das Sandtor zu. Dann fliegt Glitzi das
 * Kind vom Wolkenbett nur bis zum Fuß der Treppe (Paket der Wolkenwelt), wo der Segler wartet
 */
export function erdWaits(packs: Packs, open: readonly GateId[]): boolean {
  const p = erdOf(packs);
  return p?.stage === 'faellig' && !p.schlaeft && !open.includes(ERD_GATE) && keyInPlay(ERD_GATE, open);
}
