// Spielstand eines Boten, der morgens mit seinem Fahrzeug am Bett wartet (#235 W11, Review: aus den Erdmännchen der Wüste
// und den Ottern der Wasserwelt gezogen, die ihn Zeile für Zeile gleich hatten) – rein, ohne DOM. Ein Eintrag im Paket
// seiner Welt (`packs.<pack>`): der Bote unter `key` (`stage`: `faellig` beim Einschlafen, `offen`, sobald das Fahrzeug
// das Kind durch sein offenes Tor gebracht hat; `schlaeft`: kam zur „ins Bett“-Zeit schlafend, wacht am nächsten echten
// Spieltag auf; dazu, was nur er kennt, `extras`) und `bett`, das Bett, an dem morgens das Fahrzeug wartet. Kein neues
// Format des Spielstands: Ältere Stände ohne Eintrag gelten als „noch nicht da“, ein kaputter Eintrag oder ein
// unbekanntes Bett fällt weg, andere Felder des Pakets bleiben. `heraldSave` baut daraus Lesen, Schreiben, den neuen
// Spieltag und „wartet wach“, `heraldNights` Abend und Einschlafen; die Erdmännchen der Wüste und die Otter der
// Wasserwelt nutzen beides.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wüstenwelt“ und „Die Wasserwelt“, Öffnung)

import { REGION_IDS, keyInPlay, type GateId, type Point, type RegionId } from '../../data/games/mitwachsen';
import type { HeraldEvents, Heralded } from './mitwachsen-herald';
import type { World } from './mitwachsen-world';

/** Wie weit ein Bote ist */
export type HeraldStage = 'faellig' | 'offen';
/** Was jeder solche Bote im Spielstand hat */
export type HeraldEntry = { stage: HeraldStage; schlaeft?: true };
const STAGES: readonly HeraldStage[] = ['faellig', 'offen'];

export type Packs = Readonly<Record<string, unknown>>;
/** Ein Objekt (kein Array, nicht null) */
export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Was ein Bote von den anderen unterscheidet */
export type HeraldSpec<E extends HeraldEntry> = {
  /** Paket seiner Welt im Spielstand (`packs.<pack>`) */
  readonly pack: string;
  /** Sein Eintrag darin */
  readonly key: string;
  /** Das Tor, das er mit dem Kind öffnet */
  readonly gate: GateId;
  /** Was nur er kennt, aus dem gelesenen Eintrag (unbekannte Werte fallen weg) */
  readonly extras: (raw: Record<string, unknown>) => Omit<E, 'stage' | 'schlaeft'>;
  /** Was am neuen Spieltag bleibt: ein Teil der Felder des Eintrags (`schlaeft` fällt immer weg) */
  readonly awake: (e: E) => E;
};

/** Lesen und Schreiben des Spielstands eines Boten (`heraldSave`) */
export type HeraldSave<E extends HeraldEntry> = {
  /** Sein Eintrag; undefined: noch nicht da, kaputt oder unbekannte Stufe */
  of(packs: Packs): E | undefined;
  /** Neuer Zustand der Pakete mit diesem Eintrag; andere Felder seines Pakets und alle Pakete bleiben */
  with(packs: Packs, e: E): Record<string, unknown>;
  /** Bett, an dem morgens sein Fahrzeug wartet; undefined: keins gemerkt, kaputt oder unbekannt */
  bett(packs: Packs): RegionId | undefined;
  /** Neuer Zustand der Pakete mit diesem Bett */
  withBett(packs: Packs, bett: RegionId): Record<string, unknown>;
  /** Was von einem Eintrag über die Nacht bleibt (`HeraldSpec.awake`, ohne `schlaeft`) */
  awake(e: E): E;
  /**
   * Ein neuer echter Spieltag (`WorldPack.dawn`): `schlaeft` fällt weg, sonst bleibt, was `awake` sagt; ändert sich
   * nichts, dasselbe Objekt
   */
  dawn(packs: Packs): Packs;
  /**
   * Wartet sein Fahrzeug wach (das Ereignis der Öffnung)? Er ist fällig, nicht seit dem Abend schlafend, sein Schlüssel
   * im Spiel (`keyInPlay`: nur mit dem Schalter seiner Welt) und sein Tor zu
   */
  waits(packs: Packs, open: readonly GateId[]): boolean;
};

/** Spielstand des Boten nach `spec` */
export function heraldSave<E extends HeraldEntry>(spec: HeraldSpec<E>): HeraldSave<E> {
  const packOf = (packs: Packs) => {
    const p = packs[spec.pack];
    return isRecord(p) ? p : {};
  };
  const withPack = (packs: Packs, more: Record<string, unknown>) => ({
    ...packs,
    [spec.pack]: { ...packOf(packs), ...more },
  });
  const of = (packs: Packs): E | undefined => {
    const p = packOf(packs)[spec.key];
    if (!isRecord(p) || !(STAGES as readonly unknown[]).includes(p.stage)) return undefined;
    return {
      stage: p.stage as HeraldStage,
      ...(p.schlaeft === true && { schlaeft: true as const }),
      ...spec.extras(p),
    } as E;
  };
  const save: HeraldSave<E> = {
    of,
    with: (packs, e) => withPack(packs, { [spec.key]: e }),
    bett(packs) {
      const bett = packOf(packs).bett;
      return (REGION_IDS as readonly unknown[]).includes(bett) ? (bett as RegionId) : undefined;
    },
    withBett: (packs, bett) => withPack(packs, { bett }),
    awake(e) {
      const next: E = { ...spec.awake(e) };
      delete next.schlaeft;
      return next;
    },
    dawn(packs) {
      const p = of(packs);
      if (!p) return packs;
      const next = save.awake(p);
      const same = Object.keys(next).length === Object.keys(p).length;
      return same ? packs : save.with(packs, next);
    },
    waits(packs, open) {
      const p = of(packs);
      return p?.stage === 'faellig' && !p.schlaeft && !open.includes(spec.gate) && keyInPlay(spec.gate, open);
    },
  };
  return save;
}

/** Was die Nächte eines Boten brauchen (`heraldNights`) */
export type NightSpec<E extends HeraldEntry> = {
  /** Sein Spielstand (`heraldSave`) */
  readonly save: HeraldSave<E>;
  /** Kennung des Boten in den Ereignissen (`herald`) */
  readonly id: string;
  /** Das Tor, das er mit dem Kind öffnet */
  readonly gate: GateId;
  /** Betten, an denen sein Fahrzeug morgens wartet */
  readonly beds: readonly RegionId[];
  /** Platz seines Fahrzeugs am Bett (null: keiner, dann kommt er dort nicht) */
  readonly seatAt: (world: World, bett: RegionId) => Point | null;
  /** Kann er kommen (jede Art bis zu seiner Welt getroffen)? */
  readonly wanted: (s: Heralded) => boolean;
};

/** Abend und Einschlafen eines Boten, der morgens mit seinem Fahrzeug am Bett wartet (Erdmännchen, Otter) */
export type HeraldNights<E extends HeraldEntry> = {
  /** Wird es Abend, bevor das Kind eingestiegen ist, rollen sie sich im Fahrzeug zusammen (gleich gespeichert) */
  readonly evening: (s: Heralded, saved: E, at: Point, events: HeraldEvents) => void;
  /**
   * Beim Einschlafen in einem Bett: Können sie kommen, werden sie fällig (zur „ins Bett“-Zeit schlafend; das Bild legt
   * das Zeichen der Nacht auf die Decke, `appear` gleich gespeichert); sind sie schon fällig, merken sie dieses Bett
   * (morgens wartet das Fahrzeug dort). In einem Bett ohne Platz für das Fahrzeug bleibt alles, wie es war
   */
  readonly sleepIn: (s: Heralded, world: World, events: HeraldEvents) => void;
};

/** Abend und Einschlafen nach `spec` (aus den Erdmännchen der Wüste gezogen, #235 W11) */
export function heraldNights<E extends HeraldEntry>(spec: NightSpec<E>): HeraldNights<E> {
  const { save, id } = spec;
  return {
    evening(s, saved, [x, y], events) {
      if (!s.late || saved.schlaeft || s.ride) return;
      s.packs = save.with(s.packs, { ...save.awake(saved), stage: 'faellig', schlaeft: true });
      events.push({ type: 'herald', what: 'nap', id, x, y, persist: true });
    },
    sleepIn(s, world, events) {
      const realm: RegionId = world.realm(s.player.x, s.player.y);
      const saved = save.of(s.packs);
      if (s.openGates.includes(spec.gate) || saved?.stage === 'offen' || (!saved && !spec.wanted(s))) return;
      if (!spec.beds.includes(realm) || !world.homes[realm] || !spec.seatAt(world, realm)) return;
      const kept = saved ? save.awake(saved) : {};
      const e = { ...kept, stage: 'faellig', ...((s.late || saved?.schlaeft) && { schlaeft: true }) } as E;
      s.packs = save.withBett(save.with(s.packs, e), realm);
      const [x, y] = world.homes[realm].bed;
      events.push({ type: 'herald', what: saved ? 'nap' : 'appear', id, x, y, persist: true });
    },
  };
}
