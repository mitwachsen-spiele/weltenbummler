// Die vier Wellensteine – rein, ohne DOM: das Ritual am Muscheltor (#235 W11, Konzept „Fahrt und Ritual am Tor“, in
// Anteilen statt fester Zeit). Teil des Welt-Pakets der Wasserwelt (`rules.ritual`, Form der Regeln eines Boten,
// mitwachsen-herald.ts), nach dem Muster des Wassers für das Kamel am Sandsteinbogen (worlds/sand/mitwachsen-sand-ritual.ts).
// Auslöser: Auf der Fahrt der Öffnung hält das Muschelboot vor dem Muscheltor (`holdOf` in mitwachsen-muschelboot-tor.ts,
// das Kind sitzt darin), das Tor ist zu und hat seinen Schlüssel (`keyOf`: die Otter, nur mit dem Schalter). Gleich neben
// dem Halt liegen vier Wellensteine im Halbkreis (mitwachsen-wellen-platz.ts), von Westen nach Osten C5, E5, G5, A5. Die
// drei Otter hüpfen ab und setzen sich vor die Steine; ab `STEP_FROM` haben die Steine einen goldenen Rand: Jeder Pfeil
// und jedes Antippen lässt das Kind auf einen Stein hüpfen (`tread`): nach Westen oder Osten auf den Nachbarn in dieser
// Richtung, sonst auf den nächsten, der noch nicht leuchtet. Der Stein leuchtet und spielt seinen Ton; tritt es noch
// einmal auf einen leuchtenden, klingt der Ton noch einmal. Jede Reihenfolge zählt, es gibt keine falsche und keine
// Zeitgrenze: Ohne Zutun hüpft es nach `STEP_ALONE` Takten von selbst auf den nächsten dunklen (das Ritual bleibt nie
// stehen). Leuchten alle vier, spielt Glitzi einmal die ganze Melodie der Tor-Geschichte (`song`), und die Wasserwand
// sinkt ins Becken, wie die Öffnung gebaut ist (mitwachsen-gate-wasser.ts, über `wasserAjar`), in `OPEN` Takten; dann ist
// das Tor offen (Ereignis `gate`, sofort gespeichert), die kleinen Otter tauchen ins Becken und kommen klatschend hoch,
// das Kind hüpft zurück ins Boot. Noch `HEAVE_END` Takte (3 s), dann fährt es weiter, durch das Tor bis an das Pfahlhaus
// (die Fahr-Engine fragt `muschelboot.hold`). Jede Taste, solange das Kind nicht treten kann, lässt die Figur hüpfen, nie
// ein Fehlerton. Der Zustand steht wie beim Hau-ruck in `State.heave` (mit dem Tor `wasser`, `lit` die leuchtenden Steine,
// `on` der Stein, auf dem das Kind steht; nicht gespeichert: Wer mitten darin neu lädt, findet das Tor zu, das Boot
// wartet wieder am Bett). Bild und Ton in mitwachsen-otter-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Öffnung)

import { keyOf } from '../../../../data/games/mitwachsen';
import type { Dir } from '../../../../lib/games/front';
import { HEAVE_END, type Heave } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import type { MoveCmd, Rider } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { MUSCHELBOOT } from './mitwachsen-muschelboot';
import { muschelboot } from './mitwachsen-muschelboot-fahrt';
import { holdOf } from './mitwachsen-muschelboot-tor';
import { GATE, OTTER } from './mitwachsen-otter';
import { STONES } from './mitwachsen-wellen-platz';

/** Ab so vielen Takten nach dem Halt kann das Kind auf die Steine treten (die Otter sitzen vor ihnen) */
export const STEP_FROM = 16;
/** So viele Takte nach einem Tritt frühestens der nächste (der Hüpfer ist auf dem Stein) */
export const STEP_GAP = 5;
/** Ohne Zutun hüpft es nach so vielen Takten von selbst auf den nächsten dunklen Stein */
export const STEP_ALONE = 25;
/** Leuchten alle vier: so viele Takte sinkt die Wasserwand, dann ist das Tor offen (die Melodie spielt dabei) */
export const OPEN = 35;
/** Alle vier Steine leuchten (Bits der Steine in `Heave.lit`) */
export const ALL_LIT = (1 << STONES) - 1;

/** Hält das Muschelboot auf der Fahrt der Öffnung vor dem Muscheltor (am Halt unterwegs)? */
export function atHold(s: Pick<Rider, 'ride' | 'packs' | 'openGates'>, world: World): boolean {
  const ride = s.ride;
  if (ride?.id !== MUSCHELBOOT || ride.stopover !== 'ahead') return false;
  const r = muschelboot.route(world, s);
  const hold = r && holdOf(r);
  return hold !== undefined && ride.pos >= hold - 1e-6;
}

/** Leuchtet der Stein `i`? */
export const isLit = (h: Pick<Heave, 'lit'>, i: number) => !!((h.lit ?? 0) & (1 << i));

/**
 * Wie weit das Ritual ist: vor dem Öffnen Takte seit dem Halt bzw. dem letzten Tritt (`t`), `n` leuchtende Steine, `on`
 * der Stein unter dem Kind (undefined: es sitzt im Boot); danach `open` Takte seit dem Öffnen (negativ: die Wand sinkt
 * gerade); undefined ohne Ritual
 */
export function phaseOf(s: {
  tick: number;
  heave?: Heave;
}):
  | { n: number; lit: number; on?: number; t: number; open?: undefined }
  | { n: number; lit: number; on?: number; t?: undefined; open: number }
  | undefined {
  const h = s.heave;
  if (h?.gate !== GATE) return undefined;
  const base = { n: h.n, lit: h.lit ?? 0, ...(h.on !== undefined && { on: h.on }) };
  return h.n >= STONES ? { ...base, open: s.tick - h.at } : { ...base, t: s.tick - h.at };
}

/** Darf das Kind jetzt treten (mit einem Pfeil oder Antippen)? */
const canTread = (h: Heave, t: number) => (h.n === 0 && h.on === undefined ? t >= STEP_FROM : t >= STEP_GAP);
/** Hüpft es jetzt von selbst? */
const alone = (h: Heave, t: number) =>
  h.n === 0 && h.on === undefined ? t >= STEP_FROM + STEP_ALONE : t >= STEP_ALONE;

/**
 * Auf welchen Stein es hüpft: nach Westen oder Osten (`dir`) auf den Nachbarn in dieser Richtung, wenn es einen gibt;
 * sonst auf den nächsten dunklen (vom Stein unter ihm aus, bei Gleichstand nach Osten; aus dem Boot nach Westen der
 * westlichste, sonst der östlichste dunkle, ohne Richtung der westlichste)
 */
export function targetOf(h: Pick<Heave, 'lit' | 'on'>, dir?: Dir): number {
  const on = h.on;
  if (on !== undefined && dir === 'w' && on > 0) return on - 1;
  if (on !== undefined && dir === 'e' && on < STONES - 1) return on + 1;
  const dark = Array.from({ length: STONES }, (_, i) => i).filter((i) => !isLit(h, i));
  if (!dark.length) return on ?? 0;
  if (on === undefined) return dir === 'e' ? dark.at(-1)! : dark[0]!;
  return dark.reduce((a, b) =>
    Math.abs(b - on) < Math.abs(a - on) || (Math.abs(b - on) === Math.abs(a - on) && b > a) ? b : a,
  );
}

/**
 * Ein Tritt auf den Stein `i`: Er leuchtet und klingt (`stone`, auch noch einmal); leuchten danach alle vier, spielt
 * Glitzi die Melodie (`song`), und die Wand beginnt zu sinken (`at`: Takt, an dem das Tor offen ist)
 */
function tread(s: Heralded, h: Heave, i: number, events: Events) {
  const lit = (h.lit ?? 0) | (1 << i);
  const n = [...Array(STONES).keys()].filter((k) => lit & (1 << k)).length;
  events.push({ type: 'herald', what: 'stone', id: OTTER, x: s.player.x, y: s.player.y, n: i });
  if (n >= STONES) {
    s.heave = { gate: GATE, n, at: s.tick + OPEN, lit, on: i };
    events.push({ type: 'herald', what: 'song', id: OTTER, x: s.player.x, y: s.player.y }); // Glitzi spielt die Melodie
  } else s.heave = { gate: GATE, n, at: s.tick, lit, on: i };
}

/**
 * Nach jedem Takt: Beginn (das Boot hält vor dem Muscheltor, das Tor ist zu und hat seinen Schlüssel), Tritte von selbst,
 * das Öffnen und am Ende die Weiterfahrt
 */
export function ritualStep(s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: Events) {
  const door = world.gates.get(GATE);
  if (!door || cmd !== 'tick') return;
  if (s.heave?.gate === GATE) return running(s, s.heave, events);
  if (s.heave || s.sleeping || s.openGates.includes(GATE) || keyOf(GATE) !== 'otter') return;
  if (!atHold(s, world)) return;
  s.heave = { gate: GATE, n: 0, at: s.tick, lit: 0 };
  events.push({ type: 'herald', what: 'arrive', id: OTTER, x: door.mid[0], y: door.mid[1] }); // die Otter hüpfen ab, still
}

/** Solange das Ritual läuft */
function running(s: Heralded, h: Heave, events: Events) {
  const t = s.tick - h.at;
  if (h.n < STONES) {
    if (alone(h, t)) tread(s, h, targetOf(h), events);
    return;
  }
  if (t === 0 && !s.openGates.includes(GATE)) {
    s.openGates.push(GATE);
    events.push({ type: 'gate', id: GATE, at: 0 });
  } else if (t >= HEAVE_END) delete s.heave;
}

/**
 * Vor dem Schritt der Figur, solange das Ritual läuft: Ein Pfeil oder Antippen lässt das Kind auf einen Stein hüpfen,
 * wenn es treten kann; sonst hüpft die Figur nur. true: Der Zug ist damit erledigt
 */
export function ritualMeet(s: Heralded, _world: World, cmd: MoveCmd, events: Events): boolean {
  const h = s.heave;
  if (h?.gate !== GATE) return false;
  if (h.n < STONES && canTread(h, s.tick - h.at)) tread(s, h, targetOf(h, cmd.dir), events);
  else events.push({ type: 'hop' });
  return true;
}

/**
 * Wie weit das Muscheltor im Ritual offen ist (`View2D.ajar`, 2D, 3D und Postkarte): zu, solange getreten wird; dann in
 * `OPEN` Takten gleichmäßig bis 1 (die gebaute Öffnung: Die Wasserwand sinkt ins Becken, Planken legen sich darüber);
 * bei reduzierter Bewegung springt es beim Öffnen. Ohne Ritual null
 */
export function wasserAjar(s: { tick: number; heave?: Heave }, reduced: boolean): readonly ['wasser', number] | null {
  const p = phaseOf(s);
  if (!p) return null;
  if (p.open === undefined) return [GATE, 0];
  if (p.open >= 0) return [GATE, 1];
  if (reduced) return [GATE, 0];
  return [GATE, Math.max(0, Math.min(1, 1 + p.open / OPEN))];
}

/** Das Ritual für `step` (`WorldRules.ritual`) */
export const RITUAL: HeraldRules = { step: ritualStep, meet: ritualMeet };
