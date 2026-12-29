// Der blaue Pilzhut – rein, ohne DOM: das Ritual am Pilztor (#298 PZ11, Konzept „Fahrt und Ritual am Tor“, in Anteilen
// statt fester Zeit). Teil des Welt-Pakets des Pilzwalds (`rules.ritual`, Form der Regeln eines Boten,
// mitwachsen-herald.ts), nach dem Muster der Wellensteine am Muscheltor (worlds/wasser/mitwachsen-wasser-ritual.ts).
// Auslöser: Auf der Fahrt der Öffnung hält Schnirkel vor dem Pilztor (`holdOf` in mitwachsen-schnirkel-tor.ts, das Kind
// sitzt im Blattwägelchen), das Tor ist zu und hat seinen Schlüssel (`keyOf`: Schnirkel, nur mit dem Schalter). Gleich
// vor dem Tor liegt die Torplatte, ein flacher blauer Pilzhut. Ab `STEP_FROM` hat er einen goldenen Rand: Jeder Pfeil und
// jedes Antippen lässt das Kind aussteigen und auf den Hut hüpfen (`tread`). Er federt, sein Rand leuchtet hell, Sporen
// steigen langsam wie Seifenblasen, und es klingt ein weiches „pomf“. Es gibt kein Falsch und keine Zeit: Ohne Zutun
// hüpft es nach `STEP_ALONE` Takten von selbst (das Ritual bleibt nie stehen). Dann gleitet Licht aus Schnirkels
// Fühlern zu den Ranken (`FEEL` Takte, Ereignis `feel`): Sie berührt sie, Glitzi spielt einmal die Melodie der
// Tor-Geschichte (`song`), und die Ranken rollen sich zu beiden Seiten auf, wie die Öffnung des Pilztors gebaut ist
// (mitwachsen-gate-pilze.ts, über `pilzAjar`), in `OPEN` Takten; dann ist das Tor offen (Ereignis `gate`, sofort
// gespeichert), das Kind hüpft zurück ins Wägelchen. Solange es auf dem Hut steht, federt jeder weitere Pfeil noch einmal
// mit „pomf“ (höchstens alle `STEP_GAP` Takte). Noch `HEAVE_END` Takte (3 s), dann gleitet Schnirkel weiter, durch das
// Tor bis an das Pilzbett (die Fahr-Engine fragt `schnirkel.hold`). Jede Taste, solange das Kind nicht treten kann,
// lässt die Figur hüpfen, nie ein Fehlerton. Der Zustand steht wie beim Hau-ruck in `State.heave` (mit dem Tor `pilze`,
// `n` die Tritte, `on` 0 auf dem Hut, `hop` der Takt des letzten Tritts; nicht gespeichert: Wer mitten darin neu lädt,
// findet das Tor zu, Schnirkel wartet wieder am Bett). Bild und Ton in mitwachsen-schnirkel-bote-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Öffnung)

import { keyOf } from '../../../../data/games/mitwachsen';
import { HEAVE_END, type Heave } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import type { MoveCmd, Rider } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { SCHNIRKEL } from './mitwachsen-schnirkel';
import { BOTE, GATE } from './mitwachsen-schnirkel-bote';
import { schnirkel } from './mitwachsen-schnirkel-fahrt';
import { holdOf } from './mitwachsen-schnirkel-tor';

/** Ab so vielen Takten nach dem Halt kann das Kind auf den Hut treten (Schnirkel ist zur Ruhe gekommen) */
export const STEP_FROM = 16;
/** So viele Takte nach einem Tritt frühestens der nächste (der Hüpfer ist auf dem Hut) */
export const STEP_GAP = 5;
/** Ohne Zutun hüpft es nach so vielen Takten von selbst auf den Hut */
export const STEP_ALONE = 25;
/** So viele Takte läuft das Licht aus Schnirkels Fühlern zu den Ranken, bis sie sie berührt */
export const FEEL = 14;
/** Berührt sie die Ranken: so viele Takte rollen sie sich auf, dann ist das Tor offen (die Melodie spielt dabei) */
export const OPEN = 35;

/** Hält Schnirkel auf der Fahrt der Öffnung vor dem Pilztor (am Halt unterwegs)? */
export function atHold(s: Pick<Rider, 'ride' | 'packs' | 'openGates'>, world: World): boolean {
  const ride = s.ride;
  if (ride?.id !== SCHNIRKEL || ride.stopover !== 'ahead') return false;
  const r = schnirkel.route(world, s);
  const hold = r && holdOf(r);
  return hold !== undefined && ride.pos >= hold - 1e-6;
}

/**
 * Wie weit das Ritual ist: vor dem ersten Tritt Takte seit dem Halt (`t`), danach `open` Takte seit dem Öffnen (negativ:
 * Licht läuft, die Ranken rollen sich gerade auf), `n` Tritte, `on` 0, solange das Kind auf dem Hut steht, `hop` Takte
 * seit dem letzten Tritt; undefined ohne Ritual
 */
export function phaseOf(s: {
  tick: number;
  heave?: Heave;
}):
  | { n: 0; t: number; open?: undefined; on?: undefined; hop?: undefined }
  | { n: number; t?: undefined; open: number; on: 0; hop: number }
  | undefined {
  const h = s.heave;
  if (h?.gate !== GATE) return undefined;
  if (h.n === 0) return { n: 0, t: s.tick - h.at };
  return { n: h.n, open: s.tick - h.at, on: 0, hop: s.tick - (h.hop ?? h.at) };
}

/**
 * Ein Tritt auf den Hut: Er federt und klingt (`pomf`, `n` der wievielte); beim ersten beginnt das Öffnen (`at`: Takt,
 * an dem das Tor offen ist)
 */
function tread(s: Heralded, h: Heave, events: Events) {
  events.push({ type: 'herald', what: 'pomf', id: BOTE, x: s.player.x, y: s.player.y, n: h.n });
  s.heave =
    h.n === 0 ? { gate: GATE, n: 1, at: s.tick + FEEL + OPEN, on: 0, hop: s.tick } : { ...h, n: h.n + 1, hop: s.tick };
}

/**
 * Nach jedem Takt: Beginn (Schnirkel hält vor dem Pilztor, das Tor ist zu und hat seinen Schlüssel), der Tritt von
 * selbst, das Berühren der Ranken, das Öffnen und am Ende die Weiterfahrt
 */
export function ritualStep(s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: Events) {
  const door = world.gates.get(GATE);
  if (!door || cmd !== 'tick') return;
  if (s.heave?.gate === GATE) return running(s, s.heave, door.mid, events);
  if (s.heave || s.sleeping || s.openGates.includes(GATE) || keyOf(GATE) !== 'schnirkel') return;
  if (!atHold(s, world)) return;
  s.heave = { gate: GATE, n: 0, at: s.tick };
  events.push({ type: 'herald', what: 'arrive', id: BOTE, x: door.mid[0], y: door.mid[1] }); // still
}

/** Solange das Ritual läuft */
function running(s: Heralded, h: Heave, [mx, my]: readonly [number, number], events: Events) {
  if (h.n === 0) {
    if (s.tick - h.at >= STEP_FROM + STEP_ALONE) tread(s, h, events);
    return;
  }
  const open = s.tick - h.at;
  if (open === -OPEN) {
    // Schnirkel berührt die Ranken; Glitzi spielt die Melodie der Tor-Geschichte
    events.push({ type: 'herald', what: 'feel', id: BOTE, x: mx, y: my });
    events.push({ type: 'herald', what: 'song', id: BOTE, x: s.player.x, y: s.player.y });
  } else if (open === 0 && !s.openGates.includes(GATE)) {
    s.openGates.push(GATE);
    events.push({ type: 'gate', id: GATE, at: 0 });
  } else if (open >= HEAVE_END) delete s.heave;
}

/**
 * Vor dem Schritt der Figur, solange das Ritual läuft: Ein Pfeil oder Antippen lässt das Kind auf den Hut hüpfen bzw.
 * darauf noch einmal federn, wenn es treten kann; sonst hüpft die Figur nur. true: Der Zug ist damit erledigt
 */
export function ritualMeet(s: Heralded, _world: World, _cmd: MoveCmd, events: Events): boolean {
  const h = s.heave;
  if (h?.gate !== GATE) return false;
  const first = h.n === 0 && s.tick - h.at >= STEP_FROM;
  const again = h.n > 0 && s.tick < h.at && s.tick - (h.hop ?? h.at) >= STEP_GAP;
  if (first || again) tread(s, h, events);
  else events.push({ type: 'hop' });
  return true;
}

/**
 * Wie weit das Pilztor im Ritual offen ist (`View2D.ajar`, 2D, 3D und Postkarte): zu bis Schnirkel die Ranken berührt;
 * dann in `OPEN` Takten gleichmäßig bis 1 (die gebaute Öffnung: Licht läuft die Ranken entlang, sie rollen sich ein);
 * bei reduzierter Bewegung springt es beim Öffnen. Ohne Ritual null
 */
export function pilzAjar(s: { tick: number; heave?: Heave }, reduced: boolean): readonly ['pilze', number] | null {
  const p = phaseOf(s);
  if (!p) return null;
  if (p.open === undefined) return [GATE, 0];
  if (p.open >= 0) return [GATE, 1];
  if (reduced) return [GATE, 0];
  return [GATE, Math.max(0, Math.min(1, 1 + p.open / OPEN))];
}

/** Das Ritual für `step` (`WorldRules.ritual`) */
export const RITUAL: HeraldRules = { step: ritualStep, meet: ritualMeet };
