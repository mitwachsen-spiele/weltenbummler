// Schnirkel kommt ans Bett – rein, ohne DOM: Schnecke Schnirkel als Bote des Pilzwalds im Welt-Paket des Pilzwalds
// (`WorldRules.herald`, mitwachsen-herald.ts), #298 PZ11 „Öffnen“ (Konzept „Öffnen: Schnirkel kommt ans Bett“), nach dem
// Muster der Otter der Wasserwelt (worlds/wasser/mitwachsen-otter.ts); Morgen und Nächte aus dem gemeinsamen Modul
// mitwachsen-herald-morning.ts (`heraldMorning`). Kann sie kommen (Pilztor zu, ihr Schlüssel im
// Spiel: nach der Wasserwelt, nur mit dem Schalter `PILZ_LIVE`) und hat das Kind in allen Gegenden, die es erreicht, jede
// Art getroffen, die acht der Wasserwelt eingeschlossen (`allMet` mit `OPENING.pilze`; „getroffen genügt“), wird sie
// beim nächsten Einschlafen in irgendeinem Bett fällig: gespeichert `packs.pilze.bote = { stage: 'faellig' }` und das
// Bett `packs.pilze.bett` (mitwachsen-schnirkel-save.ts). Beim letzten Tier passiert nichts. In dieser Nacht sitzt eine
// kleine Kristallschnecke mit rosa glimmendem Haus auf der Bettdecke (Bild in mitwachsen-schnirkel-bote-look.ts); die
// Taste, die das Kind am Morgen weckt, tippt sie an, sie macht einmal leise „blubb“ (`blubb`, gespeichert `blubbte`: nie
// wieder). Morgens wartet Schnirkel mit dem Blattwägelchen neben genau diesem Bett (am Wolkenbett am Fuß der Treppe,
// wo Glitzi das Kind absetzt), Glitzi oben auf ihrem Haus; sobald das Kind sie sehen kann, wackelt sie mit den Fühlern
// (`MORNING`) und macht einmal „blubb“ (`call`, nur wo das Kind sie sieht). Schläft das Kind zur „ins Bett“-Zeit ein
// (`late`) oder wird es Abend, bevor es eingestiegen ist, zieht sie sich ins Haus zurück (`schlaeft`, auch das
// Fahrzeug schläft) und kommt am nächsten echten Spieltag wieder heraus (`dawnPilze` als Haken `dawn`): Schnecken warten
// gern. Schläft das Kind wieder ein, bevor es losfuhr, wartet sie morgens am neuen Bett. Sie ist keine Art der Leiste.
// Ist das Tor offen und das Kind sitzt nicht im Wägelchen (nach dem Laden mitten in der Fahrt hinein), ist sie `offen`
// und steht an ihrem Halt neben dem Pilzbett.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Öffnung)

import { animalId, keyInPlay } from '../../../../data/games/mitwachsen';
import { OPENING, allMet } from '../../mitwachsen-guide';
import type { HeraldRules, Heralded } from '../../mitwachsen-herald';
import { heraldMorning, type Morning } from '../../mitwachsen-herald-morning';
import { BOTE_SAVE, SCHNIRKEL_GATE } from '../../mitwachsen-schnirkel-save';
import { SCHNIRKEL } from './mitwachsen-schnirkel';
import { torOn } from './mitwachsen-schnirkel-fahrt';
import { BEDS, seatAt } from './mitwachsen-schnirkel-tor';

/** Schnirkel unter den Wesen (Kennung ihrer Ereignisse; sie ist keine Art der Leiste) */
export const BOTE = animalId('pilze', 'schnirkel');
/** Das Tor, das sie mit dem Kind öffnet */
export const GATE = SCHNIRKEL_GATE;

/**
 * Der Morgen der Öffnung in Takten ab seinem Beginn (Aufwachen, am Wolkenbett Glitzis Landung am Fuß der Treppe): Sie
 * wackelt mit den Fühlern (ab `feel` bis `still`) und macht dabei einmal „blubb“ (`call`)
 */
export const MORNING = { feel: 6, call: 10, still: 30 } as const;

/**
 * Kann Schnirkel kommen? Das Pilztor ist zu, ihr Schlüssel im Spiel (`keyInPlay`: nach der Wasserwelt, nur mit dem
 * Schalter) und jede Art der erreichten Gegenden getroffen, die Wasserwelt eingeschlossen. Fällig wird sie erst beim
 * nächsten Einschlafen (wie `pilzeWanted` in mitwachsen-pack.ts, dort für das Laden des Pakets)
 */
export const boteWanted = (s: Pick<Heralded, 'openGates' | 'met'> & Partial<Pick<Heralded, 'garden'>>): boolean =>
  !s.openGates.includes(GATE) && keyInPlay(GATE, s.openGates) && allMet(s, OPENING.pilze);

/**
 * Ihr Morgen und ihre Nächte (`heraldMorning` im gemeinsamen Modul mitwachsen-herald-morning.ts, wie die Otter): beim
 * Einschlafen fällig werden bzw. das neue Bett merken, beim Aufwachen einmal das „blubb“ der kleinen Schnecke auf der
 * Decke (`blubb`, gespeichert `blubbte`: nie wieder), morgens einmal Schnirkels „blubb“ zum Takt `MORNING.call` (`call`,
 * wo das Kind sie sieht), am Abend ins Haus, nach dem Laden mit offenem Tor `offen`. Solange das Ritual läuft, regelt es
 * sie (mitwachsen-pilz-ritual.ts)
 */
const MORNING_OF = heraldMorning({
  save: BOTE_SAVE,
  id: BOTE,
  gate: GATE,
  ride: SCHNIRKEL,
  beds: BEDS,
  seatAt,
  wanted: boteWanted,
  on: torOn,
  bedFx: { what: 'blubb', done: (o) => !!o.blubbte, mark: (o) => ({ ...o, blubbte: true as const }) },
  callAt: MORNING.call,
});

/**
 * Wann der Morgen der Öffnung begann (Takt), solange das Ereignis gilt und das Kind wach ist: beim Aufwachen
 * (`wokeAt`); am Wolkenbett, sobald Glitzi es am Fuß der Treppe absetzt. Undefined: kein Morgen (nicht fällig,
 * schlafend, seit dem Abend im Haus, am Wolkenbett noch nicht gelandet, schon eingestiegen)
 */
export const morningAt: (s: Morning) => number | undefined = MORNING_OF.morningAt;

/**
 * Wie die Fühler am Morgen gerade stehen (0 still, 1 und 2 im Wechsel, `FEEL_STEPS` im Modell): zwischen `MORNING.feel`
 * und `MORNING.still` wackeln sie gemächlich (je drei Takte eine Stellung), sonst still; bei reduzierter Bewegung immer
 * still
 */
export function feelAt(s: Morning & { tick: number }, reduced: boolean): number {
  const at = morningAt(s);
  if (at === undefined || reduced) return 0;
  const t = s.tick - at;
  if (t < MORNING.feel || t >= MORNING.still) return 0;
  return 1 + (Math.floor((t - MORNING.feel) / 3) % 2);
}

/** Nach jedem Befehl (`HeraldRules.step`, `heraldMorning`) */
export const boteStep = MORNING_OF.step;

/** Die Regeln von Schnirkel als Bote für `step` (`WorldRules.herald`); sie ist kein Wesen, in das man läuft */
export const BOTE_RULES: HeraldRules = MORNING_OF.rules;
