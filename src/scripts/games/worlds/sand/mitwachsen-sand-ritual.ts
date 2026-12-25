// Wasser für das Kamel – rein, ohne DOM: das Ritual am Sandsteinbogen (#217 Aufgabe 10, Entwurf „Fahrt und Ritual am
// Tor“, etwa 8 s in Anteilen statt fester Zeit). Teil des Welt-Pakets der Wüste (`rules.ritual`, Form der Regeln eines
// Boten, mitwachsen-herald.ts), nach dem Muster des Spechts am Spechtbaum (worlds/wald/mitwachsen-ritual.ts). Auslöser:
// Auf der Fahrt der Öffnung hält der Sandsegler zwei Reihen vor der Torplatte (`holdOf` in mitwachsen-segler-tor.ts, das
// Kind sitzt darin), das Sandtor ist zu und hat seinen Schlüssel (`keyOf`: die Erdmännchen, nur mit dem Schalter). Gleich
// neben dem Halt steht das Kamel aus der Tor-Geschichte an einer trockenen Mulde (seit dem Review nach Aufgabe 10 im
// Bild, mitwachsen-erdmaennchen-platz.ts). Die drei Erdmännchen springen ab und ploppen nacheinander aus drei
// Sandlöchern (`POPS`, je einmal C4, E4, G4), das letzte zeigt auf die Mulde. Dann hüpft das Kind mit der großen gelben
// Gießkanne (schon gefüllt) aus dem Segler neben die Mulde und gießt: jeder Pfeil und jedes
// Antippen ein Guss (`pour`), ohne Zutun kommt der nächste nach `POUR_ALONE` Takten von selbst; drei Güsse, ein
// Fehlschlag ist nicht möglich; die Mulde füllt sich Guss für Guss. Danach läuft die Öffnung, wie sie gebaut ist
// (mitwachsen-gate-sand.ts, über `sandAjar`: Die Sandfäden reißen ab, die Düne rinnt weg, helle Platten, die
// Tonglöckchen; die Mulde im Pfeiler bleibt seit dem Review C trocken, es gibt nur eine, in die gegossen wird), in `OPEN` Takten;
// dann ist das Tor offen (Ereignis `gate`, sofort gespeichert), das Kamel trinkt, das Kind hüpft zurück in den Segler,
// und einmal spielt die Melodie der
// Tor-Geschichte „schaukelnd wie ein Kamel“ (`song`). Noch `HEAVE_END` Takte (3 s), dann fährt der Segler weiter, durch
// den Bogen bis in die Oase (die Fahr-Engine fragt `segler.hold`); das Kamel trottet hinterher. Jede andere Taste lässt
// die Figur im Segler hüpfen, nie ein Fehlerton. Der Zustand steht wie beim Hau-ruck in `State.heave` (mit dem Tor
// `sand`, nicht gespeichert: Wer mitten darin neu lädt, findet das Tor zu, der Segler wartet wieder am Bett).
// Bild und Ton in mitwachsen-erdmaennchen-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Öffnung)

import { keyOf } from '../../../../data/games/mitwachsen';
import { HEAVE_END, type Heave } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import type { Rider } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { ERD, GATE } from './mitwachsen-erdmaennchen';
import { SEGLER } from './mitwachsen-segler';
import { segler } from './mitwachsen-segler-fahrt';
import { holdOf } from './mitwachsen-segler-tor';

/** Takte nach dem Halt, zu denen die drei Erdmännchen aus ihren Sandlöchern ploppen (C4, E4, G4) */
export const POPS = [8, 14, 20] as const;
/** Ab so vielen Takten nach dem Halt kann das Kind gießen (das letzte Erdmännchen zeigt auf die Mulde) */
export const POUR_FROM = 26;
/** So viele Takte nach einem Guss frühestens der nächste (der Wasserbogen ist in der Mulde) */
export const POUR_GAP = 6;
/** Ohne Zutun kommt der nächste Guss nach so vielen Takten von selbst (das Ritual bleibt nie stehen) */
export const POUR_ALONE = 25;
/** So viele Güsse, dann geht das Tor auf */
export const POURS = 3;
/** Nach dem dritten Guss: so viele Takte, bis das Tor offen ist (die gebaute Öffnung, 3,5 s wie am Spechtbaum) */
export const OPEN = 35;

/** Hält der Segler auf der Fahrt der Öffnung vor dem Sandtor (am Halt unterwegs)? */
export function atHold(s: Pick<Rider, 'ride' | 'packs' | 'openGates'>, world: World): boolean {
  const ride = s.ride;
  if (ride?.id !== SEGLER || ride.stopover !== 'ahead') return false;
  const r = segler.route(world, s);
  const hold = r && holdOf(r);
  return hold !== undefined && ride.pos >= hold - 1e-6;
}

/**
 * Wie weit das Ritual ist: vor dem ersten Guss Takte seit dem Halt (`t`), danach seit dem letzten Guss; `n` Güsse;
 * `open` Takte seit dem Öffnen (negativ: geht gerade auf); undefined ohne Ritual
 */
export function phaseOf(s: {
  tick: number;
  heave?: Heave;
}): { n: number; t: number; open?: undefined } | { n: number; t?: undefined; open: number } | undefined {
  const h = s.heave;
  if (h?.gate !== GATE) return undefined;
  return h.n >= POURS ? { n: h.n, open: s.tick - h.at } : { n: h.n, t: s.tick - h.at };
}

/** Darf das Kind jetzt gießen (mit einem Pfeil oder Antippen)? */
const canPour = (n: number, t: number) => (n === 0 ? t >= POUR_FROM : t >= POUR_GAP);
/** Kommt der nächste Guss jetzt von selbst? */
const pourAlone = (n: number, t: number) => (n === 0 ? t >= POUR_FROM + POUR_ALONE : t >= POUR_ALONE);

/** Ein Guss: gezählt; nach dem dritten beginnt die Öffnung (`at`: Takt, an dem das Tor offen ist) */
function pour(s: Heralded, h: Heave, events: Events) {
  const n = h.n + 1;
  events.push({ type: 'herald', what: 'pour', id: ERD, x: s.player.x, y: s.player.y, n: h.n });
  s.heave = n >= POURS ? { gate: GATE, n, at: s.tick + OPEN } : { gate: GATE, n, at: s.tick };
}

/**
 * Nach jedem Takt: Beginn (der Segler hält vor dem Sandtor, das Tor ist zu und hat seinen Schlüssel), die drei
 * Erdmännchen ploppen, Güsse von selbst, das Öffnen mit der Melodie und am Ende die Weiterfahrt
 */
export function ritualStep(s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: Events) {
  const door = world.gates.get(GATE);
  if (!door || cmd !== 'tick') return;
  if (s.heave?.gate === GATE) return running(s, s.heave, events);
  if (s.heave || s.sleeping || s.openGates.includes(GATE) || keyOf(GATE) !== 'erdmaennchen') return;
  if (!atHold(s, world)) return;
  s.heave = { gate: GATE, n: 0, at: s.tick };
  events.push({ type: 'herald', what: 'arrive', id: ERD, x: door.mid[0], y: door.mid[1] }); // das Kamel wartet, still
}

/** Solange das Ritual läuft */
function running(s: Heralded, h: Heave, events: Events) {
  const t = s.tick - h.at;
  const { x, y } = s.player;
  if (h.n < POURS) {
    const i = h.n === 0 ? POPS.indexOf(t as (typeof POPS)[number]) : -1;
    if (i >= 0) events.push({ type: 'herald', what: 'pop', id: ERD, x, y, n: i });
    if (pourAlone(h.n, t)) pour(s, h, events);
    return;
  }
  if (t === 0 && !s.openGates.includes(GATE)) {
    s.openGates.push(GATE);
    events.push({ type: 'gate', id: GATE, at: 0 });
    events.push({ type: 'herald', what: 'song', id: ERD, x, y }); // das Kamel trinkt, die Melodie der Tor-Geschichte
  } else if (t >= HEAVE_END) delete s.heave;
}

/**
 * Vor dem Schritt der Figur, solange das Ritual läuft: Ein Pfeil oder Antippen gießt, wenn das Kind gießen kann; sonst
 * hüpft die Figur im Segler. true: Der Zug ist damit erledigt
 */
export function ritualMeet(s: Heralded, _world: World, _cmd: unknown, events: Events): boolean {
  const h = s.heave;
  if (h?.gate !== GATE) return false;
  if (h.n < POURS && canPour(h.n, s.tick - h.at)) pour(s, h, events);
  else events.push({ type: 'hop' });
  return true;
}

/**
 * Wie weit das Sandtor im Ritual offen ist (`View2D.ajar`, 2D, 3D und Postkarte): zu, solange gegossen wird; dann in
 * `OPEN` Takten gleichmäßig bis 1 (die gebaute Öffnung: Fäden, Düne, Platten, Glöckchen); bei reduzierter
 * Bewegung springt es beim Öffnen. Ohne Ritual null
 */
export function sandAjar(s: { tick: number; heave?: Heave }, reduced: boolean): readonly ['sand', number] | null {
  const p = phaseOf(s);
  if (!p) return null;
  if (p.open === undefined) return [GATE, 0];
  if (p.open >= 0) return [GATE, 1];
  if (reduced) return [GATE, 0];
  return [GATE, Math.max(0, Math.min(1, 1 + p.open / OPEN))];
}

/** Das Ritual für `step` (`WorldRules.ritual`) */
export const RITUAL: HeraldRules = { step: ritualStep, meet: ritualMeet };
