// Der Morgen eines Boten, der mit dem Fahrzeug der Öffnung am Bett wartet (#298 PZ11 Review, aus den Ottern der
// Wasserwelt gezogen, damit Schnirkel des Pilzwalds ihn ohne Kopie nutzt) – rein, ohne DOM, nur für Pakete: Wann der
// Morgen der Öffnung begann (`morningAt`: beim Aufwachen; am Wolkenbett, sobald Glitzi das Kind am Fuß der Treppe
// absetzt), und der Schritt nach jedem Befehl (`step`): beim Einschlafen fällig werden bzw. das neue Bett merken
// (`heraldNights` in mitwachsen-herald-save.ts), beim Aufwachen einmal der Ton des Zeichens auf der Decke (`bedFx`, gleich
// gespeichert, nie wieder), am Morgen einmal sein Ruf (`call`, zum Takt `callAt`, nur wo das Kind ihn sieht), am Abend
// schlafen, nach dem Laden mit offenem Tor `offen` (das Fahrzeug steht dann an seinem Halt). Was jeder Bote anders macht
// (die Szene am Morgen, das Ritual am Tor, Bild und Ton), bleibt in seinem Welt-Paket.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Wasserwelt“ und „Der Pilzwald“, Öffnung)

import { keyInPlay, type GateId, type Point, type RegionId } from '../../data/games/mitwachsen';
import { FLOWN } from './mitwachsen-foot';
import type { HeraldEvent, HeraldEvents as Events, HeraldRules, Heralded } from './mitwachsen-herald';
import { heraldNights, type HeraldEntry, type HeraldSave } from './mitwachsen-herald-save';
import type { State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';

/** Was der Morgen eines Boten von anderen unterscheidet */
export type MorningSpec<E extends HeraldEntry> = {
  /** Sein Spielstand (`heraldSave`) */
  readonly save: HeraldSave<E>;
  /** Kennung des Boten in den Ereignissen (`herald`) */
  readonly id: string;
  /** Das Tor, das er mit dem Kind öffnet */
  readonly gate: GateId;
  /** Das Fahrzeug der Öffnung (`RideId`) */
  readonly ride: string;
  /** Betten, an denen es morgens wartet */
  readonly beds: readonly RegionId[];
  /** Platz des Fahrzeugs am Bett (null: keiner) */
  readonly seatAt: (world: World, bett: RegionId) => Point | null;
  /** Kann er kommen (jede Art bis zu seiner Welt getroffen)? */
  readonly wanted: (s: Heralded) => boolean;
  /** Gilt das Ereignis der Öffnung (`torOn` des Fahrzeugs)? */
  readonly on: (s: Pick<Heralded, 'packs' | 'openGates' | 'ride'>) => boolean;
  /** Das Zeichen auf der Decke beim Aufwachen: sein Ereignis, ob es schon klang, der Eintrag danach */
  readonly bedFx: { readonly what: HeraldEvent['what']; readonly done: (e: E) => boolean; readonly mark: (e: E) => E };
  /** Zu diesem Takt des Morgens ruft er einmal (`call`) */
  readonly callAt: number;
};

/** Was `morningAt` vom Zustand braucht */
export type Morning = Pick<Heralded, 'packs' | 'openGates' | 'sleeping'> & {
  wokeAt?: number; // Takt des Aufwachens (`State.wokeAt`)
  ride?: Heralded['ride'];
  alighted?: { id: string; at: number }; // zuletzt ausgestiegen (`State.alighted`)
};

/** Der Morgen eines Boten (`heraldMorning`) */
export type HeraldMorning = {
  /**
   * Wann der Morgen der Öffnung begann (Takt), solange das Ereignis gilt und das Kind wach ist: beim Aufwachen
   * (`wokeAt`); am Wolkenbett, sobald Glitzi es am Fuß der Treppe absetzt. Undefined: kein Morgen (nicht fällig,
   * schlafend, seit dem Abend schlafend, am Wolkenbett noch nicht gelandet, schon eingestiegen)
   */
  readonly morningAt: (s: Morning) => number | undefined;
  /** Nach jedem Befehl (`HeraldRules.step`) */
  readonly step: (s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: Events) => void;
  /** Seine Regeln für `step` (`WorldRules.herald`); er ist kein Wesen, in das man läuft */
  readonly rules: HeraldRules;
};

/** Der Morgen nach `spec` */
export function heraldMorning<E extends HeraldEntry>(spec: MorningSpec<E>): HeraldMorning {
  const { save, id, gate } = spec;
  const { evening, sleepIn } = heraldNights({
    save,
    id,
    gate,
    beds: spec.beds,
    seatAt: spec.seatAt,
    wanted: spec.wanted,
  });

  function morningAt(s: Morning): number | undefined {
    if (s.sleeping || s.ride?.id === spec.ride || !spec.on(s) || save.of(s.packs)?.schlaeft) return undefined;
    if (s.openGates.includes(gate)) return undefined;
    if (save.bett(s.packs) !== FLOWN) return s.wokeAt;
    return s.alighted?.id === 'wolken' ? s.alighted.at : undefined;
  }

  /** Beim Aufwachen in dem Bett mit dem Zeichen auf der Decke: einmal sein Ton, gleich gespeichert, nie wieder */
  function bedFx(s: Heralded, world: World, saved: E, events: Events) {
    const bett = save.bett(s.packs);
    if (spec.bedFx.done(saved) || !bett || world.realm(s.player.x, s.player.y) !== bett) return;
    s.packs = save.with(s.packs, spec.bedFx.mark(saved));
    const [x, y] = world.homes[bett]?.bed ?? [s.player.x, s.player.y];
    events.push({ type: 'herald', what: spec.bedFx.what, id, x, y, persist: true });
  }

  /** Ruft er jetzt? Nur am Morgen zu seinem Takt und wo das Kind ihn sieht: in der Welt seines Platzes */
  function calls(s: Heralded, world: World, seat: Point): boolean {
    const at = morningAt(s);
    if (at === undefined || s.tick - at !== spec.callAt) return false;
    return world.realm(s.player.x, s.player.y) === world.realm(seat[0], seat[1]);
  }

  function step(s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: Events) {
    if (s.heave?.gate === gate || !keyInPlay(gate, s.openGates)) return;
    if (events.some((e) => e.type === 'sleep')) return sleepIn(s, world, events);
    const saved = save.of(s.packs);
    if (!saved || saved.stage === 'offen') return;
    if (s.openGates.includes(gate)) {
      // das Tor ist offen, das Kind sitzt nicht (mehr) im Fahrzeug: geladen mitten in der Fahrt hinein. Wie nach der
      // Ankunft (`landed` des Fahrzeugs): Es steht an seinem Halt in seiner Welt
      if (s.ride?.id !== spec.ride) {
        s.packs = save.with(s.packs, { ...save.awake(saved), stage: 'offen' });
        const d = s as Heralded & Pick<State, 'docked'>; // `step` gibt den ganzen Zustand
        d.docked = { ...d.docked, [spec.ride]: 'home' };
      }
      return;
    }
    if (s.sleeping) return; // nachts nur das Zeichen auf der Decke (Bild)
    if (events.some((e) => e.type === 'wake')) bedFx(s, world, saved, events);
    const bett = save.bett(s.packs);
    const seat = bett && spec.seatAt(world, bett);
    if (!bett || !seat) return;
    const now = save.of(s.packs) ?? saved;
    if (cmd === 'tick' && !now.schlaeft && calls(s, world, seat))
      events.push({ type: 'herald', what: 'call', id, x: seat[0], y: seat[1] });
    evening(s, now, seat, events);
  }

  return { morningAt, step, rules: { step, meet: () => false } };
}
