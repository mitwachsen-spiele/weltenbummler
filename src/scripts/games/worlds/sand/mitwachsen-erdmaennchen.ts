// Die Erdmännchen kommen – rein, ohne DOM: der Bote der Wüstenwelt im Welt-Paket der Wüste (`WorldRules.herald`,
// mitwachsen-herald.ts), #217 Aufgabe 10 „Öffnen“ (Entwurf „Wie kommen wir hin? Das Öffnen“), nach dem Muster des alten
// Spechts (worlds/wald/mitwachsen-specht.ts). Können sie kommen (Sandtor zu, ihr Schlüssel im Spiel: nach der Wald-Welt,
// nur mit dem Schalter `SAND_LIVE`) und hat das Kind in allen Gegenden, die es erreicht, jede Art getroffen, die Wald-Welt
// eingeschlossen (`allMet` mit `OPENING.sand`; „getroffen genügt“), werden sie beim nächsten Einschlafen in irgendeinem
// Bett fällig: gespeichert `packs.sand.erdmaennchen = { stage: 'faellig' }` und das Bett `packs.sand.bett`
// (mitwachsen-erdmaennchen-save.ts). Beim letzten Tier passiert nichts. In dieser Nacht liegt eine kleine Sandrose auf
// der Bettdecke (stumm, Bild in mitwachsen-erdmaennchen-look.ts). Morgens liegt neben genau diesem Bett ein runder
// Sandhügel (am Wolkenbett am Fuß der Treppe, wo Glitzi das Kind absetzt): Drei Erdmännchen ploppen nacheinander
// heraus, machen Männchen, schauen nach links und rechts und pfeifen einmal sanft (`call`, nur wo das Kind sie sieht),
// dann buddeln sie, Sand fliegt in Wölkchen, und darunter kommt der Sandsegler zum Vorschein (`MORNING`, Anteile eines
// gut sechs Sekunden langen Morgens; Bild in mitwachsen-erdmaennchen-look.ts); sie setzen sich auf die Bordwand.
// Schläft das Kind zur „ins Bett“-Zeit ein (`late`) oder wird es Abend, bevor es eingestiegen ist, rollen sie sich im
// Segler zusammen (`schlaeft`, auch der Segler schläft) und wachen am nächsten echten Spieltag auf (`dawnSand` als Haken
// `dawn`). Schläft das Kind wieder ein, bevor es losfuhr, wartet der Segler morgens am neuen Bett. Sie sind keine Tiere
// der Leiste. Nach der Fahrt hinein liegt das Kamel aus der Tor-Geschichte am Wasserloch der Oase und brummt einmal
// (`hum`, `kamel` im Spielstand). Ist das Tor offen und das Kind sitzt nicht im Segler (nach dem Laden mitten in der
// Fahrt hinein), sind sie `offen`, das Kamel liegt schon am Wasserloch, der Segler steht an seinem Halt in der Oase.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Öffnung)

import { animalId, keyInPlay, type RegionId } from '../../../../data/games/mitwachsen';
import { OPENING, allMet } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import { ERD_GATE, erdBett, erdOf, withErd, withErdBett, type Erd } from '../../mitwachsen-erdmaennchen-save';
import { FLOWN } from '../../mitwachsen-foot';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { SEGLER } from './mitwachsen-segler';
import { BEDS, seatAt } from './mitwachsen-segler-tor';
import { torOn } from './mitwachsen-segler-fahrt';

/** Die Erdmännchen unter den Wesen (Kennung ihrer Ereignisse; sie sind keine Tiere der Leiste) */
export const ERD = animalId('sand', 'erdmaennchen');
/** Das Tor, das sie mit dem Kind öffnen */
export const GATE = ERD_GATE;

/**
 * Der Morgen der Öffnung in Takten ab seinem Beginn (Aufwachen, am Wolkenbett Glitzis Landung am Fuß der Treppe), in
 * Anteilen wie im Entwurf: Hügel; die drei ploppen nacheinander heraus (`pop`); Männchen, nach links und rechts schauen;
 * einmal pfeifen (`whistle`); buddeln, der Segler kommt hervor (`dig` bis `up`); auf die Bordwand hüpfen (bis `hop`)
 */
export const MORNING = { pop: [6, 12, 18], whistle: 26, dig: 32, up: 56, hop: 64 } as const;
/** So viele Takte nach dem Aussteigen in der Oase ist das Kamel am Wasserloch angekommen und legt sich (dann brummt es) */
export const KAMEL_TROT = 40;

/**
 * Können die Erdmännchen kommen? Das Sandtor ist zu, ihr Schlüssel im Spiel (`keyInPlay`: nach der Wald-Welt, nur mit dem
 * Schalter) und jede Art der erreichten Gegenden getroffen, die Wald-Welt eingeschlossen. Fällig werden sie erst beim
 * nächsten Einschlafen (wie `sandWanted` in mitwachsen-pack.ts, dort für das Laden des Pakets)
 */
export const erdWanted = (s: Pick<Heralded, 'openGates' | 'met'> & Partial<Pick<Heralded, 'garden'>>): boolean =>
  !s.openGates.includes(GATE) && keyInPlay(GATE, s.openGates) && allMet(s, OPENING.sand);

type Morning = Pick<Heralded, 'packs' | 'openGates' | 'sleeping'> & {
  wokeAt?: number; // Takt des Aufwachens (`State.wokeAt`)
  ride?: Heralded['ride'];
  alighted?: { id: string; at: number }; // zuletzt ausgestiegen (`State.alighted`)
};

/**
 * Wann der Morgen der Öffnung begann (Takt), solange das Ereignis gilt und das Kind wach ist: beim Aufwachen
 * (`wokeAt`); am Wolkenbett, sobald Glitzi es am Fuß der Treppe absetzt (Aussteigen aus Glitzis Sattel). Undefined: kein
 * Morgen (nicht fällig, schlafend, seit dem Abend schlafend, am Wolkenbett noch nicht gelandet). Steigt das Kind ein,
 * ist der Morgen vorbei, auch mitten im Buddeln (es läuft in unter 2 s hin): Der Segler steht dann frei, Hügel und
 * Erdmännchen am Platz sind weg, sie sitzen zur Seite gerückt im Segler (`erdSeatOf`), und es pfeift keiner mehr
 */
export function morningAt(s: Morning): number | undefined {
  if (s.sleeping || s.ride?.id === SEGLER || !torOn(s) || erdOf(s.packs)?.schlaeft || s.openGates.includes(GATE))
    return undefined;
  if (erdBett(s.packs) !== FLOWN) return s.wokeAt;
  return s.alighted?.id === 'wolken' ? s.alighted.at : undefined;
}

/**
 * Wie tief der Segler am Morgen der Öffnung noch im Sand steckt (1: ganz, 0: steht frei): bis zum Buddeln ganz, dann
 * kommt er hervor bis `MORNING.up`; ohne Morgen 0
 */
export function buriedAt(s: Morning & { tick: number }, frac = 0): number {
  const at = morningAt(s);
  if (at === undefined) return 0;
  const t = s.tick - at + frac;
  if (t >= MORNING.up) return 0;
  if (t <= MORNING.dig) return 1;
  const q = (t - MORNING.dig) / (MORNING.up - MORNING.dig);
  return 1 - q * q * (3 - 2 * q);
}

/**
 * Nach jedem Befehl (`HeraldRules.step`): beim Einschlafen fällig werden bzw. das neue Bett merken, morgens einmal
 * pfeifen, wo das Kind sie sieht, am Abend einschlafen, nach dem Laden mit offenem Tor `offen`; danach das Kamel am
 * Wasserloch. Solange das Ritual läuft, regelt es sie (mitwachsen-sand-ritual.ts)
 */
export function erdStep(s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: Events) {
  if (s.heave?.gate === GATE || !keyInPlay(GATE, s.openGates)) return;
  if (events.some((e) => e.type === 'sleep')) return sleepIn(s, world, events);
  const saved = erdOf(s.packs);
  if (!saved) return;
  if (saved.stage === 'offen') return kamelStep(s, world, saved, events);
  if (s.openGates.includes(GATE)) {
    // das Tor ist offen, das Kind sitzt nicht (mehr) im Segler: geladen mitten in der Fahrt hinein. Wie nach der
    // Ankunft (`segler.landed`): Das Kamel liegt schon still am Wasserloch, der Segler steht an seinem Halt in der Oase
    if (s.ride?.id !== SEGLER) {
      s.packs = withErd(s.packs, { stage: 'offen', kamel: 'liegt' });
      const d = s as Heralded & Pick<State, 'docked'>; // `step` gibt den ganzen Zustand
      d.docked = { ...d.docked, [SEGLER]: 'home' };
    }
    return;
  }
  if (s.sleeping) return; // nachts nur die Sandrose auf der Decke (Bild)
  const bett = erdBett(s.packs);
  const seat = bett && seatAt(world, bett);
  if (!bett || !seat) return;
  if (cmd === 'tick' && !saved.schlaeft && whistles(s, world, seat))
    events.push({ type: 'herald', what: 'call', id: ERD, x: seat[0], y: seat[1] }); // morgens: ein sanfter Pfiff
  evening(s, saved, seat, events);
}

/**
 * Pfeifen sie jetzt einmal? Nur am Morgen der Öffnung zu seinem Takt `MORNING.whistle` und wo das Kind sie sieht: in der
 * Welt ihres Platzes (am Wolkenbett steht der Segler auf der Lichtung am Fuß der Treppe, dort beginnt der Morgen erst mit
 * Glitzis Landung, `morningAt`)
 */
function whistles(s: Heralded, world: World, seat: readonly [number, number]): boolean {
  const at = morningAt(s);
  if (at === undefined || s.tick - at !== MORNING.whistle) return false;
  return world.realm(s.player.x, s.player.y) === world.realm(seat[0], seat[1]);
}

/** Wird es Abend, bevor das Kind eingestiegen ist, rollen sie sich im Segler zusammen (gleich gespeichert), er schläft */
function evening(s: Heralded, saved: Erd, [x, y]: readonly [number, number], events: Events) {
  if (!s.late || saved.schlaeft || s.ride) return;
  s.packs = withErd(s.packs, { stage: 'faellig', schlaeft: true });
  events.push({ type: 'herald', what: 'nap', id: ERD, x, y, persist: true });
}

/**
 * Beim Einschlafen in einem Bett: Können sie kommen, werden sie fällig (zur „ins Bett“-Zeit schlafend; das Bild legt die
 * Sandrose auf die Decke, `appear` gleich gespeichert); sind sie schon fällig, merken sie dieses Bett (morgens wartet
 * der Segler dort). In einem Bett ohne Platz für den Segler bleibt alles, wie es war
 */
function sleepIn(s: Heralded, world: World, events: Events) {
  const realm: RegionId = world.realm(s.player.x, s.player.y);
  const saved = erdOf(s.packs);
  if (s.openGates.includes(GATE) || saved?.stage === 'offen' || (!saved && !erdWanted(s))) return;
  if (!BEDS.includes(realm) || !world.homes[realm] || !seatAt(world, realm)) return;
  const erd: Erd = { stage: 'faellig', ...((s.late || saved?.schlaeft) && { schlaeft: true }) };
  s.packs = withErdBett(withErd(s.packs, erd), realm);
  const [x, y] = world.homes[realm].bed;
  events.push({ type: 'herald', what: saved ? 'nap' : 'appear', id: ERD, x, y, persist: true });
}

/**
 * Nach der Fahrt hinein: Das Kamel trottet vom Halt in der Oase zum Wasserloch (`KAMEL_TROT` Takte nach dem Aussteigen),
 * legt sich und brummt einmal tief (`hum`, nur in der Wüste zu hören); nach dem Laden liegt es gleich dort, still
 */
function kamelStep(s: Heralded, world: World, saved: Erd, events: Events) {
  if (saved.kamel !== 'kommt') return;
  const a = (s as { alighted?: { id: string; at: number } }).alighted;
  const since = a?.id === SEGLER ? s.tick - a.at : Infinity;
  if (since < KAMEL_TROT) return;
  s.packs = withErd(s.packs, { ...saved, kamel: 'liegt' });
  const { x, y } = s.player;
  if (since === KAMEL_TROT && world.realm(x, y) === 'sand') events.push({ type: 'herald', what: 'hum', id: ERD, x, y });
}

/** Die Regeln der Erdmännchen für `step` (`WorldRules.herald`); sie sind keine Wesen, in sie läuft niemand */
export const ERD_RULES: HeraldRules = { step: erdStep, meet: () => false };
