// Die Otter kommen – rein, ohne DOM: der Bote der Wasserwelt im Welt-Paket der Wasserwelt (`WorldRules.herald`,
// mitwachsen-herald.ts), #235 W11 „Öffnen“ (Konzept „So kommen wir hin: das Öffnen“, „Der Bote: die Otter-Familie“),
// nach dem Muster der Erdmännchen der Wüste (worlds/sand/mitwachsen-erdmaennchen.ts). Können sie kommen (Muscheltor zu,
// ihr Schlüssel im Spiel: nach der Wüste, nur mit dem Schalter `WASSER_LIVE`) und hat das Kind in allen Gegenden, die es
// erreicht, jede Art getroffen, die acht der Wüste eingeschlossen (`allMet` mit `OPENING.wasser`; „getroffen genügt“),
// werden sie beim nächsten Einschlafen in irgendeinem Bett fällig: gespeichert `packs.wasser.otter = { stage: 'faellig' }`
// und das Bett `packs.wasser.bett` (mitwachsen-otter-save.ts). Beim letzten Tier passiert nichts. In dieser Nacht liegt
// eine rosa Jakobsmuschel auf der Bettdecke (Bild in mitwachsen-otter-look.ts); die Taste, die das Kind am Morgen weckt,
// lässt sie einmal leise wie das Meer rauschen (`rush`, gespeichert `rauschte`: nie wieder). Morgens rollt das
// Muschelboot neben genau dieses Bett (am Wolkenbett an den Fuß der Treppe, wo Glitzi das Kind absetzt): Der große Otter
// geht voraus, die beiden kleinen schieben, es kommt die letzten Felder seiner Strecke herauf und wendet auf der Stelle
// (`MORNING`, Anteile eines gut sechs Sekunden langen Morgens); dann stehen sie daneben, die Kleinen klatschen mit den
// Pfoten, einmal pfeifen sie sanft (`call`, nur wo das Kind sie sieht), und sie hüpfen ins Boot. Schläft das Kind zur
// „ins Bett“-Zeit ein (`late`) oder wird es Abend, bevor es eingestiegen ist, rollen sie sich im Boot zusammen
// (`schlaeft`, auch das Boot schläft) und wachen am nächsten echten Spieltag auf (`dawnWasser` als Haken `dawn`). Schläft
// das Kind wieder ein, bevor es losfuhr, wartet das Boot morgens am neuen Bett. Sie sind keine Tiere der Leiste. Ist das
// Tor offen und das Kind sitzt nicht im Boot (nach dem Laden mitten in der Fahrt hinein), sind sie `offen`, und das Boot
// steht an seinem Halt am Pfahlhaus; dort wohnen die Otter danach am Strand.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Öffnung)

import { animalId, keyInPlay, type RegionId } from '../../../../data/games/mitwachsen';
import { OPENING, allMet } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import { FLOWN } from '../../mitwachsen-foot';
import { OTTER_GATE, otterBett, otterOf, withOtter, withOtterBett, type Otter } from '../../mitwachsen-otter-save';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { MUSCHELBOOT } from './mitwachsen-muschelboot';
import { BEDS, seatAt } from './mitwachsen-muschelboot-tor';
import { torOn } from './mitwachsen-muschelboot-fahrt';

/** Die Otter unter den Wesen (Kennung ihrer Ereignisse; sie sind keine Tiere der Leiste) */
export const OTTER = animalId('wasser', 'otter');
/** Das Tor, das sie mit dem Kind öffnen */
export const GATE = OTTER_GATE;

/**
 * Der Morgen der Öffnung in Takten ab seinem Beginn (Aufwachen, am Wolkenbett Glitzis Landung am Fuß der Treppe), in
 * Anteilen wie im Konzept („Otter bringen das Boot“): das Boot rollt herauf (bis `roll`), wendet auf der Stelle (bis
 * `turn`), die Kleinen klatschen (ab `clap`), einmal pfeifen (`whistle`), ins Boot hüpfen (bis `hop`)
 */
export const MORNING = { roll: 22, turn: 30, clap: 32, whistle: 38, hop: 62 } as const;
/** So viele Felder seiner Strecke vor dem Platz am Bett beginnt es am Morgen herauf zu rollen */
export const ROLL_FROM = 4;

/**
 * Können die Otter kommen? Das Muscheltor ist zu, ihr Schlüssel im Spiel (`keyInPlay`: nach der Wüste, nur mit dem
 * Schalter) und jede Art der erreichten Gegenden getroffen, die Wüste eingeschlossen. Fällig werden sie erst beim
 * nächsten Einschlafen (wie `wasserWanted` in mitwachsen-pack.ts, dort für das Laden des Pakets)
 */
export const otterWanted = (s: Pick<Heralded, 'openGates' | 'met'> & Partial<Pick<Heralded, 'garden'>>): boolean =>
  !s.openGates.includes(GATE) && keyInPlay(GATE, s.openGates) && allMet(s, OPENING.wasser);

type Morning = Pick<Heralded, 'packs' | 'openGates' | 'sleeping'> & {
  wokeAt?: number; // Takt des Aufwachens (`State.wokeAt`)
  ride?: Heralded['ride'];
  alighted?: { id: string; at: number }; // zuletzt ausgestiegen (`State.alighted`)
};

/**
 * Wann der Morgen der Öffnung begann (Takt), solange das Ereignis gilt und das Kind wach ist: beim Aufwachen
 * (`wokeAt`); am Wolkenbett, sobald Glitzi es am Fuß der Treppe absetzt. Undefined: kein Morgen (nicht fällig,
 * schlafend, seit dem Abend schlafend, am Wolkenbett noch nicht gelandet). Steigt das Kind ein, ist der Morgen vorbei,
 * auch mitten im Heraufrollen: Das Boot steht dann an seinem Platz, die Otter sitzen zur Seite gerückt darin, es pfeift
 * keiner mehr
 */
export function morningAt(s: Morning): number | undefined {
  if (s.sleeping || s.ride?.id === MUSCHELBOOT || !torOn(s) || otterOf(s.packs)?.schlaeft) return undefined;
  if (s.openGates.includes(GATE)) return undefined;
  if (otterBett(s.packs) !== FLOWN) return s.wokeAt;
  return s.alighted?.id === 'wolken' ? s.alighted.at : undefined;
}

/**
 * Wie weit das Boot am Morgen der Öffnung noch vor seinem Platz am Bett ist (Felder seiner Strecke, 0: steht dort):
 * `ROLL_FROM` bis zum Beginn, dann rollt es sanft herauf bis `MORNING.roll`; ohne Morgen 0
 */
export function rollAt(s: Morning & { tick: number }, frac = 0): number {
  const at = morningAt(s);
  if (at === undefined) return 0;
  const q = Math.max(0, Math.min(1, (s.tick - at + frac) / MORNING.roll));
  return ROLL_FROM * (1 - q * q * (3 - 2 * q));
}

/**
 * Nach jedem Befehl (`HeraldRules.step`): beim Einschlafen fällig werden bzw. das neue Bett merken, beim Aufwachen
 * einmal das Rauschen der Muschel, morgens einmal pfeifen, wo das Kind sie sieht, am Abend einschlafen, nach dem Laden
 * mit offenem Tor `offen`. Solange das Ritual läuft, regelt es sie (mitwachsen-wasser-ritual.ts)
 */
export function otterStep(s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: Events) {
  if (s.heave?.gate === GATE || !keyInPlay(GATE, s.openGates)) return;
  if (events.some((e) => e.type === 'sleep')) return sleepIn(s, world, events);
  const saved = otterOf(s.packs);
  if (!saved || saved.stage === 'offen') return;
  if (s.openGates.includes(GATE)) {
    // das Tor ist offen, das Kind sitzt nicht (mehr) im Boot: geladen mitten in der Fahrt hinein. Wie nach der Ankunft
    // (`muschelboot.landed`): Die Otter wohnen am Strand, das Boot steht an seinem Halt am Pfahlhaus
    if (s.ride?.id !== MUSCHELBOOT) {
      s.packs = withOtter(s.packs, { stage: 'offen', ...(saved.rauschte && { rauschte: true as const }) });
      const d = s as Heralded & Pick<State, 'docked'>; // `step` gibt den ganzen Zustand
      d.docked = { ...d.docked, [MUSCHELBOOT]: 'home' };
    }
    return;
  }
  if (s.sleeping) return; // nachts nur die Muschel auf der Decke (Bild)
  if (events.some((e) => e.type === 'wake')) rush(s, world, saved, events);
  const bett = otterBett(s.packs);
  const seat = bett && seatAt(world, bett);
  if (!bett || !seat) return;
  const now = otterOf(s.packs) ?? saved;
  if (cmd === 'tick' && !now.schlaeft && whistles(s, world, seat))
    events.push({ type: 'herald', what: 'call', id: OTTER, x: seat[0], y: seat[1] }); // morgens: ein sanfter Pfiff
  evening(s, now, seat, events);
}

/**
 * Beim Aufwachen in dem Bett, auf dessen Decke die Muschel liegt: Sie rauscht einmal leise wie das Meer (die Taste, die
 * weckt, tippt sie an), gleich gespeichert, nie wieder
 */
function rush(s: Heralded, world: World, saved: Otter, events: Events) {
  const bett = otterBett(s.packs);
  if (saved.rauschte || !bett || world.realm(s.player.x, s.player.y) !== bett) return;
  s.packs = withOtter(s.packs, { ...saved, rauschte: true });
  const [x, y] = world.homes[bett]?.bed ?? [s.player.x, s.player.y];
  events.push({ type: 'herald', what: 'rush', id: OTTER, x, y, persist: true });
}

/**
 * Pfeifen sie jetzt einmal? Nur am Morgen der Öffnung zu seinem Takt `MORNING.whistle` und wo das Kind sie sieht: in der
 * Welt ihres Platzes (am Wolkenbett steht das Boot auf der Lichtung am Fuß der Treppe)
 */
function whistles(s: Heralded, world: World, seat: readonly [number, number]): boolean {
  const at = morningAt(s);
  if (at === undefined || s.tick - at !== MORNING.whistle) return false;
  return world.realm(s.player.x, s.player.y) === world.realm(seat[0], seat[1]);
}

/** Wird es Abend, bevor das Kind eingestiegen ist, rollen sie sich im Boot zusammen (gleich gespeichert), es schläft */
function evening(s: Heralded, saved: Otter, [x, y]: readonly [number, number], events: Events) {
  if (!s.late || saved.schlaeft || s.ride) return;
  s.packs = withOtter(s.packs, { ...saved, stage: 'faellig', schlaeft: true });
  events.push({ type: 'herald', what: 'nap', id: OTTER, x, y, persist: true });
}

/**
 * Beim Einschlafen in einem Bett: Können sie kommen, werden sie fällig (zur „ins Bett“-Zeit schlafend; das Bild legt die
 * Muschel auf die Decke, `appear` gleich gespeichert); sind sie schon fällig, merken sie dieses Bett (morgens wartet
 * das Boot dort). In einem Bett ohne Platz für das Boot bleibt alles, wie es war
 */
function sleepIn(s: Heralded, world: World, events: Events) {
  const realm: RegionId = world.realm(s.player.x, s.player.y);
  const saved = otterOf(s.packs);
  if (s.openGates.includes(GATE) || saved?.stage === 'offen' || (!saved && !otterWanted(s))) return;
  if (!BEDS.includes(realm) || !world.homes[realm] || !seatAt(world, realm)) return;
  const otter: Otter = {
    stage: 'faellig',
    ...((s.late || saved?.schlaeft) && { schlaeft: true }),
    ...(saved?.rauschte && { rauschte: true }),
  };
  s.packs = withOtterBett(withOtter(s.packs, otter), realm);
  const [x, y] = world.homes[realm].bed;
  events.push({ type: 'herald', what: saved ? 'nap' : 'appear', id: OTTER, x, y, persist: true });
}

/** Die Regeln der Otter für `step` (`WorldRules.herald`); sie sind keine Wesen, in sie läuft niemand */
export const OTTER_RULES: HeraldRules = { step: otterStep, meet: () => false };
