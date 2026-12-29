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

import { animalId, keyInPlay } from '../../../../data/games/mitwachsen';
import { OPENING, allMet } from '../../mitwachsen-guide';
import type { HeraldRules, Heralded } from '../../mitwachsen-herald';
import { heraldMorning, type Morning } from '../../mitwachsen-herald-morning';
import { OTTER_GATE, OTTER_SAVE } from '../../mitwachsen-otter-save';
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

/**
 * Ihr Morgen und ihre Nächte (`heraldMorning` im gemeinsamen Modul mitwachsen-herald-morning.ts): beim Einschlafen
 * fällig werden bzw. das neue Bett merken, beim Aufwachen einmal das Rauschen der Muschel auf der Decke (`rush`, gespeichert
 * `rauschte`: nie wieder), morgens einmal pfeifen zum Takt `MORNING.whistle` (`call`, wo das Kind sie sieht), am Abend
 * einschlafen, nach dem Laden mit offenem Tor `offen`. Solange das Ritual läuft, regelt es sie (mitwachsen-wasser-ritual.ts)
 */
const MORNING_OF = heraldMorning({
  save: OTTER_SAVE,
  id: OTTER,
  gate: GATE,
  ride: MUSCHELBOOT,
  beds: BEDS,
  seatAt,
  wanted: otterWanted,
  on: torOn,
  bedFx: { what: 'rush', done: (o) => !!o.rauschte, mark: (o) => ({ ...o, rauschte: true as const }) },
  callAt: MORNING.whistle,
});

/**
 * Wann der Morgen der Öffnung begann (Takt), solange das Ereignis gilt und das Kind wach ist: beim Aufwachen
 * (`wokeAt`); am Wolkenbett, sobald Glitzi es am Fuß der Treppe absetzt. Undefined: kein Morgen (nicht fällig,
 * schlafend, seit dem Abend schlafend, am Wolkenbett noch nicht gelandet). Steigt das Kind ein, ist der Morgen vorbei,
 * auch mitten im Heraufrollen: Das Boot steht dann an seinem Platz, die Otter sitzen zur Seite gerückt darin, es pfeift
 * keiner mehr
 */
export const morningAt: (s: Morning) => number | undefined = MORNING_OF.morningAt;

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

/** Nach jedem Befehl (`HeraldRules.step`, `heraldMorning`) */
export const otterStep = MORNING_OF.step;

/** Die Regeln der Otter für `step` (`WorldRules.herald`); sie sind keine Wesen, in sie läuft niemand */
export const OTTER_RULES: HeraldRules = MORNING_OF.rules;
