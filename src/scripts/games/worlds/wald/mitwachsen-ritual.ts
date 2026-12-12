// Der Specht klopft das Tor im Spechtbaum auf – rein, ohne DOM: das Ritual der Wald-Welt (#147 Aufgabe 9, Entwurf C
// „Wie geht die Welt auf?“). Teil des Welt-Pakets der Wald-Welt (`rules.ritual`, Form der Regeln eines Boten,
// mitwachsen-herald.ts), Muster der Glutkaskade am Lavator. Auslöser: Auf der Fahrt der Öffnung hält der Traktor mit
// dem Anhänger auf der Baumscheibe (`holdOf` in mitwachsen-traktor-tor.ts, das Kind sitzt darin), das Tor ist zu und
// hat seinen Schlüssel (`keyOf`: der alte Specht, nur mit dem Schalter). Dann das Vorspiel, in dem die Kamera zur Front
// dreht (`leadTicks`; in 2D und bei reduzierter Bewegung kommt die Postkarte); dabei fliegt der Specht vom Kabinendach
// ins Spechtloch über der Spitzbogentür (`arrive`). Danach ohne Zutun `OPEN` Takte (3,5 s, wie die Glutkaskade): Er
// klopft dreimal (`KNOCK` sind Anteile am Öffnen, wie im Bild des Torhauses, mitwachsen-gate-wald.ts: bei 10, 40 und
// 70 %), bei jedem Klopfen ein „tock“ (G3, A3, C4), ein grünes Licht läuft über die Tür, und eine Rindenbahn gleitet in
// den Stamm (erst die mittlere, dann die linke, dann die rechte; geführt über `waldAjar`). Nach `OPEN` Takten ist das
// Tor offen (Ereignis `gate`, sofort gespeichert), und einmal singt ein Vogel (`song`). Noch `HEAVE_END` Takte (3 s),
// dann fährt der Traktor weiter, durch den Stamm bis ans Waldbett (die Fahr-Engine fragt `traktor.hold`). Jede Taste
// lässt die Figur im Anhänger hüpfen, nie ein Fehlerton. Der Zustand steht wie beim Hau-ruck in `State.heave` (mit dem
// Tor `wald`, nicht gespeichert: Wer mitten darin neu lädt, findet das Tor zu, der Traktor wartet wieder am Bett).
// Bild und Ton in mitwachsen-specht-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Öffnung)

import { keyOf } from '../../../../data/games/mitwachsen';
import { HEAVE_END, type Heave } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import type { Rider } from '../../mitwachsen-rider';
import { lageOf, leadTicks } from '../../mitwachsen-turn-pace';
import type { World } from '../../mitwachsen-world';
import { GATE, SPECHT } from './mitwachsen-specht';
import { holdOf } from './mitwachsen-traktor-tor';
import { traktor } from './mitwachsen-traktor';

/** Nach dem Vorspiel: so viele Takte, bis das Tor offen ist (3,5 s, wie die Glutkaskade) */
export const OPEN = 35;
/** Die drei Klopfer als Anteile am Öffnen (wie `KNOCK` im Bild des Torhauses): danach gleitet je eine Bahn */
export const KNOCK = [0.1, 0.4, 0.7] as const;
/** Die drei Klopfer in Takten nach dem Vorspiel */
export const KNOCK_TICKS: readonly number[] = KNOCK.map((k) => Math.round(k * OPEN));

/** Steht der Anhänger auf der Fahrt der Öffnung auf der Baumscheibe (am Halt unterwegs)? */
export function onDisc(s: Pick<Rider, 'ride' | 'packs' | 'openGates'>, world: World): boolean {
  const ride = s.ride;
  if (ride?.id !== 'traktor' || ride.stopover !== 'ahead') return false;
  const r = traktor.route(world, s);
  const hold = r && holdOf(r);
  return hold !== undefined && ride.pos >= hold - 1e-6;
}

/** Vorspiel in Takten: so lange dreht die Kamera zur Front (wie bei der Glutkaskade, aus der Lage des Tors) */
export const leadOf = (world: World): number => {
  const door = world.gates.get(GATE);
  return door ? leadTicks(lageOf(door.out)) : 0;
};

/**
 * Nach jedem Takt: Beginn (der Anhänger hält auf der Baumscheibe, das Tor ist zu und hat seinen Schlüssel), dann die
 * drei Klopfer, das Öffnen mit dem Vogellied und am Ende die Weiterfahrt
 */
export function ritualStep(s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: Events) {
  const door = world.gates.get(GATE);
  if (!door || cmd !== 'tick') return;
  if (s.heave?.gate === GATE) return knocking(s, s.heave, events);
  if (s.heave || s.sleeping || s.openGates.includes(GATE) || keyOf(GATE) !== 'specht') return;
  if (!onDisc(s, world)) return;
  s.heave = { gate: GATE, n: 0, at: s.tick + leadOf(world) };
  events.push({ type: 'herald', what: 'arrive', id: SPECHT, x: door.mid[0], y: door.mid[1] }); // er fliegt ins Loch
}

/** Solange das Ritual läuft: drei Klopfer, das Tor geht auf, der Vogel singt; danach fährt der Traktor weiter */
function knocking(s: Heralded, h: Heave, events: Events) {
  const t = s.tick - h.at;
  const { x, y } = s.player;
  if (h.n === 0) {
    const n = KNOCK_TICKS.indexOf(t);
    if (n >= 0) events.push({ type: 'herald', what: 'tap', id: SPECHT, x, y, n });
    if (t < OPEN) return;
    if (!s.openGates.includes(GATE)) s.openGates.push(GATE);
    s.heave = { gate: GATE, n: 3, at: s.tick };
    events.push({ type: 'gate', id: GATE, at: 0 });
    events.push({ type: 'herald', what: 'song', id: SPECHT, x, y });
  } else if (t >= HEAVE_END) delete s.heave;
}

/** Vor dem Schritt der Figur, solange das Ritual läuft: Sie hüpft im Anhänger. true: Der Zug ist damit erledigt */
export function ritualMeet(s: Heralded, _world: World, _cmd: unknown, events: Events): boolean {
  if (s.heave?.gate !== GATE) return false;
  events.push({ type: 'hop' });
  return true;
}

/**
 * Wie weit das Tor im Spechtbaum im Ritual offen ist (`View2D.ajar`, 2D, 3D und Postkarte): im Vorspiel kaum (0,01),
 * dann bis `OPEN` gleichmäßig bis 1 (die Bahnen gleiten nach jedem Klopfer, `KNOCK` im Bild des Torhauses); bei
 * reduzierter Bewegung springt es beim Öffnen. Ohne Ritual null
 */
export function waldAjar(s: { tick: number; heave?: Heave }, reduced: boolean): readonly ['wald', number] | null {
  const h = s.heave;
  if (h?.gate !== GATE) return null;
  if (h.n >= 3) return [GATE, 1];
  const t = s.tick - h.at;
  if (reduced || t < 0) return [GATE, 0.01];
  return [GATE, Math.max(0.01, Math.min(1, t / OPEN))];
}

/** Das Ritual für `step` (`WorldRules.ritual`) */
export const RITUAL: HeraldRules = { step: ritualStep, meet: ritualMeet };
