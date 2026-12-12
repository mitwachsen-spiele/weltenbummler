// Der alte Specht kommt – rein, ohne DOM: der Bote der Wald-Welt im Welt-Paket der Wald-Welt (`WorldRules.herald`,
// mitwachsen-herald.ts), #147 Aufgabe 9 „Öffnung“ (Entwurf B „Auslöser“, „Nacht und Morgen“). Kann er kommen (Tor im
// Spechtbaum zu, sein Schlüssel im Spiel: nach der Lava-Welt, nur mit dem Schalter `WALD_LIVE`) und hat das Kind in
// allen Gegenden, die es erreicht, jede Art getroffen, Wolken- und Lava-Welt eingeschlossen (`allMet` mit
// `OPENING.wald`; die Lavaschwimmer zählen auch vom Topfboot aus), wird er beim nächsten Einschlafen in irgendeinem
// Bett fällig: gespeichert `packs.wald.specht = { stage: 'faellig' }` und das Bett `packs.wald.bett`
// (mitwachsen-specht-save.ts). In dieser Nacht segelt ein goldenes Eichenblatt auf die Bettdecke (stumm, Bild in
// mitwachsen-specht-look.ts). Morgens steht der Traktor mit ihm auf dem Kabinendach neben diesem Bett (am Wolkenbett am
// Fuß der Treppe, mitwachsen-traktor-tor.ts), und er klopft einmal „tock-tock-tock“ (`tap`, nur wo das Kind ihn
// sieht: am Wolkenbett erst, wenn Glitzi es am Fuß der Treppe absetzt). Schläft das Kind zur „ins
// Bett“-Zeit ein (`late`) oder wird es Abend, bevor es eingestiegen ist, schläft er mit dem Kopf im Gefieder
// (`schlaeft`, auch der Traktor schläft) und wacht am nächsten echten Spieltag auf (`dawnWald` als Haken `dawn`).
// Schläft das Kind wieder ein, bevor es losfuhr, wartet der Traktor morgens am neuen Bett. Er ist kein Wesen unter den
// Tieren: Er sitzt auf dem Traktor, im Ritual klopft er das Tor auf (mitwachsen-ritual.ts). Er zählt nie in der Leiste.
// Ist das Tor offen und das Kind sitzt nicht im Traktor (nach dem Laden mitten in der Fahrt hinein), ist er `offen`.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Öffnung)

import { animalId, keyInPlay, type RegionId } from '../../../../data/games/mitwachsen';
import { OPENING, allMet } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import {
  SPECHT_GATE,
  spechtBett,
  spechtOf,
  withSpecht,
  withSpechtBett,
  type Specht,
} from '../../mitwachsen-specht-save';
import type { World } from '../../mitwachsen-world';
import { BEDS, seatAt } from './mitwachsen-traktor-tor';

/** Der alte Specht unter den Wesen (Kennung seiner Ereignisse; er ist kein Tier der Leiste) */
export const SPECHT = animalId('wald', 'specht');
/** Das Tor, das er aufklopft */
export const GATE = SPECHT_GATE;

/**
 * Kann der alte Specht kommen? Das Tor im Spechtbaum ist zu, sein Schlüssel im Spiel (`keyInPlay`: nach der Lava-Welt,
 * nur mit dem Schalter) und jede Art der erreichten Gegenden getroffen, Wolken- und Lava-Welt eingeschlossen. Fällig
 * wird er erst beim nächsten Einschlafen (wie `waldWanted` in mitwachsen-pack.ts, dort für das Laden des Pakets)
 */
export const spechtWanted = (s: Pick<Heralded, 'openGates' | 'met'> & Partial<Pick<Heralded, 'garden'>>): boolean =>
  !s.openGates.includes(GATE) && keyInPlay(GATE, s.openGates) && allMet(s, OPENING.wald);

/**
 * Nach jedem Befehl (`HeraldRules.step`): beim Einschlafen fällig werden bzw. das neue Bett merken, morgens auf dem
 * Traktor einmal klopfen, am Abend einschlafen, nach dem Laden mit offenem Tor `offen`. Solange das Ritual läuft,
 * regelt es ihn (mitwachsen-ritual.ts)
 */
export function spechtStep(s: Heralded, world: World, _cmd: 'move' | 'action' | 'tick', events: Events) {
  if (s.heave?.gate === GATE || !keyInPlay(GATE, s.openGates)) return;
  if (events.some((e) => e.type === 'sleep')) return sleepIn(s, world, events);
  const saved = spechtOf(s.packs);
  if (!saved || saved.stage === 'offen') return;
  if (s.openGates.includes(GATE)) {
    // das Tor ist offen, das Kind sitzt nicht (mehr) im Traktor: geladen mitten in der Fahrt hinein
    if (s.ride?.id !== 'traktor') s.packs = withSpecht(s.packs, { stage: 'offen' });
    return;
  }
  if (s.sleeping) return; // nachts nur das goldene Blatt auf der Decke (Bild)
  const bett = spechtBett(s.packs);
  const seat = bett && seatAt(world, bett);
  if (!seat) return;
  if (!saved.schlaeft && knocks(s, world, bett, seat, events))
    events.push({ type: 'herald', what: 'tap', id: SPECHT, x: seat[0], y: seat[1] }); // morgens: tock-tock-tock
  evening(s, saved, seat, events);
}

/** Glitzis Fahrzeug (`RIDE` im Paket der Wolkenwelt; hier ohne den Import, Pakete importieren einander nicht) */
const GLITZI = 'wolken';
/** So nah (Schachbrett) am Traktor steigt das Kind am Fuß der Treppe aus Glitzis Sattel (`FOOT_BACK` und Bucht) */
const FOOT_NEAR = 16;

/**
 * Klopft er jetzt einmal? Nur wo das Kind ihn auch sieht: Morgens beim Aufwachen in der Welt seines Platzes; am
 * Wolkenbett steht er auf der Lichtung, dort klopft er erst, wenn Glitzi das Kind am Fuß der Treppe absetzt (das
 * Aussteigen ist ein Ereignis, so klopft er je Landung einmal)
 */
function knocks(s: Heralded, world: World, bett: RegionId, seat: readonly [number, number], events: Events): boolean {
  const { x, y } = s.player;
  if (world.realm(x, y) !== world.realm(seat[0], seat[1])) return false;
  if (events.some((e) => e.type === 'wake')) return true;
  if (bett !== 'wolken' || Math.max(Math.abs(x - seat[0]), Math.abs(y - seat[1])) > FOOT_NEAR) return false;
  return events.some((e) => {
    const r = e as { type: string; what?: string; id?: string };
    return r.type === 'ride' && r.what === 'alight' && r.id === GLITZI;
  });
}

/** Wird es Abend, bevor das Kind eingestiegen ist, steckt er den Kopf ins Gefieder (gleich gespeichert), der Traktor schläft */
function evening(s: Heralded, saved: Specht, [x, y]: readonly [number, number], events: Events) {
  if (!s.late || saved.schlaeft || s.ride) return;
  s.packs = withSpecht(s.packs, { stage: 'faellig', schlaeft: true });
  events.push({ type: 'herald', what: 'nap', id: SPECHT, x, y, persist: true });
}

/**
 * Beim Einschlafen in einem Bett: Kann er kommen, wird er fällig (zur „ins Bett“-Zeit schlafend; das Bild lässt das
 * goldene Blatt auf die Decke segeln, `appear` gleich gespeichert); ist er schon fällig, merkt er dieses Bett (morgens
 * wartet der Traktor dort). In einem Bett ohne Platz für den Traktor bleibt alles, wie es war
 */
function sleepIn(s: Heralded, world: World, events: Events) {
  const realm = world.realm(s.player.x, s.player.y);
  const saved = spechtOf(s.packs);
  if (s.openGates.includes(GATE) || saved?.stage === 'offen' || (!saved && !spechtWanted(s))) return;
  if (!BEDS.includes(realm) || !world.homes[realm] || !seatAt(world, realm)) return;
  const specht: Specht = { stage: 'faellig', ...((s.late || saved?.schlaeft) && { schlaeft: true }) };
  s.packs = withSpechtBett(withSpecht(s.packs, specht), realm);
  const [x, y] = world.homes[realm].bed;
  events.push({ type: 'herald', what: saved ? 'nap' : 'appear', id: SPECHT, x, y, persist: true });
}

/** Die Regeln des alten Spechts für `step` (`WorldRules.herald`); er ist kein Wesen, in ihn läuft niemand */
export const SPECHT_RULES: HeraldRules = { step: spechtStep, meet: () => false };
