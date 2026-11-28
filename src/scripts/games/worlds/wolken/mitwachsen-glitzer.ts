// Glitzerfeuer am Wolkentor – rein, ohne DOM: das Ritual, mit dem Glitzi die schlafende Riesenwolke weckt (Plan
// docs/games/wolkenwelt.md, Teil A „Torplatte und Glitzerfeuer“). Teil des Welt-Pakets der Wolkenwelt (`rules.ritual`,
// Form der Regeln eines Boten, mitwachsen-herald.ts). Auslöser wie am Eistor und Höhlentor: Die wache Figur steht seit
// 0,4 s still auf der Torplatte des Wolkentors (`still`, nur Stehen zählt), das Tor ist zu und hat seinen Schlüssel
// (`keyOf`: Glitzi, nur mit dem Schalter), und Glitzi ist wach und bereit (Stufe `bereit`, nicht seit dem Abend schlafend).
// Wo er auch ist, er landet neben der Platte (`BESIDE`, mitwachsen-bay.ts; `arrive`): So geht es auch ohne Flug, zu Fuß.
// Dann das Vorspiel, in dem die Kamera zur Front dreht (`leadTicks` je Torlage; in 2D und bei reduzierter Bewegung kommt
// die Postkarte), danach ohne Zeitgrenze davor und ohne Zutun (etwa 3,5 s): Glitzi holt tief Luft (`glitter` 0), pustet
// Glitzerfeuer (1, nach `FIRE`), die Wolke kichert und niest (2, nach `SNEEZE`), ihr Bauch wird zur Treppe, der
// Regenbogen baut sich auf, und nach `OPEN` Takten ist das Tor offen (Ereignis `gate`, sofort gespeichert; `glitter` 3
// mit dem Akkord) und Glitzis Stufe `offen`. Noch `HEAVE_END` Takte (3 s), dann pustet er einen Glitzerpuff (`board`) und
// bleibt als Begleiter bei der Figur (#33, mitwachsen-drache.ts). Jede Taste lässt die Figur hüpfen und Glitzi ein kleines
// Extra-Glitzerwölkchen pusten (`glitter` 4, höchstens alle `PUFF_GAP` Takte), nie ein Fehlerton. Der Zustand steht wie
// beim Hau-ruck in `State.heave` (mit dem Tor `wolken`, nicht gespeichert: Wer mitten darin neu lädt, findet das Tor zu
// und Glitzi am Bett). Bild und Ton in mitwachsen-drache-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzerfeuer)

import { keyOf, type GateId, type Point } from '../../../../data/games/mitwachsen';
import { BESIDE, bay, plateRow } from '../../mitwachsen-bay';
import { dirTo, freeNear } from '../../mitwachsen-free';
import { HEAVE_END, type Heave } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import { rank, withRide } from '../../mitwachsen-ride-save';
import { lageOf, leadTicks } from '../../mitwachsen-turn-pace';
import type { World } from '../../mitwachsen-world';
import { DRACHE, PUFF_EVERY, RIDE, dracheOf, dracheReady, freeFor } from './mitwachsen-drache';

/** Das Tor des Glitzerfeuers: das Wolkentor */
export const GATE: GateId = 'wolken';
/** So lange (0,4 s) steht die Figur still auf der Torplatte, dann beginnt das Glitzerfeuer (wie am Eistor) */
export const OPEN_TICKS = 4;
/** Nach dem Vorspiel: so viele Takte bis zum Glitzerfeuer (0,8 s), bis die Wolke niest (1,5 s), bis das Tor offen ist (3,5 s) */
export const FIRE = 8;
export const SNEEZE = 15;
export const OPEN = 35;
/** Höchstens so oft pustet Glitzi auf einen Tastendruck ein Extra-Glitzerwölkchen (1,5 s) */
export const PUFF_GAP = 15;

type Walker = Heralded['animals'][number];
const toGate = (door: { mid: Point }, a: { x: number; y: number }) => dirTo(door.mid[0] - a.x, door.mid[1] - a.y);

/** Glitzer-Ereignis an Glitzi (oder, wenn er fehlt, am Tor) */
function glitter(s: Heralded, door: { mid: Point }, n: number, events: Events) {
  const d = s.animals.find((a) => a.id === DRACHE);
  const [x, y] = d ? [d.x, d.y] : door.mid;
  events.push({ type: 'herald', what: 'glitter', id: DRACHE, x, y, n });
}

/**
 * Nach jedem Befehl: Beginn (Figur still auf der Platte, Glitzi bereit, Tor zu mit Schlüssel; er landet neben der
 * Platte), dann die Schritte des Glitzerfeuers im Takt, das Öffnen und am Ende sein Flug durch das Tor
 */
export function glitterStep(s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: Events) {
  const door = world.gates.get(GATE);
  if (!door || cmd !== 'tick') return;
  if (s.heave?.gate === GATE) return glowing(s, s.heave, door, events);
  const p = s.player;
  if (s.heave || s.sleeping || s.openGates.includes(GATE) || keyOf(GATE) !== 'drache') return;
  if (world.cell(p.x, p.y).plate !== GATE || s.still < OPEN_TICKS || !dracheReady(s.packs)) return;
  const d = s.animals.find((a) => a.id === DRACHE && !a.nap);
  if (!d || !land(s, world, d, door)) return;
  s.heave = { gate: GATE, n: 0, at: s.tick + leadTicks(lageOf(door.out)) };
  p.dir = dirTo(door.out[0], door.out[1]); // beide schauen zur Riesenwolke
  events.push({ type: 'herald', what: 'arrive', id: DRACHE, x: d.x, y: d.y });
}

/** Solange das Glitzerfeuer läuft: seine Schritte im Takt, das Öffnen und am Ende Glitzis Flug durch das Tor */
function glowing(s: Heralded, h: Heave, door: { mid: Point }, events: Events) {
  const t = s.tick - h.at;
  if ((h.n === 0 && t >= 0) || (h.n === 1 && t >= FIRE)) {
    s.heave = { ...h, n: h.n + 1 }; // 0: Glitzi holt tief Luft, 1: er pustet Glitzerfeuer
    glitter(s, door, h.n, events);
  } else if (h.n === 2 && t === SNEEZE)
    glitter(s, door, 2, events); // die Wolke kichert, niest und gähnt
  else if (h.n === 2 && t >= OPEN) open(s, door, events);
  else if (h.n >= 3 && t >= HEAVE_END) {
    delete s.heave;
    // er bleibt als Begleiter (#33, mitwachsen-drache.ts): ein Glitzerpuff, dann folgt er der Figur durch das Tor
    const d = s.animals.find((a) => a.id === DRACHE);
    if (d) d.rest = PUFF_EVERY;
    events.push({ type: 'herald', what: 'board', id: DRACHE, x: d?.x ?? door.mid[0], y: d?.y ?? door.mid[1] });
  }
}

/** Glitzi landet neben der Torplatte (`BESIDE`, sonst das nächste freie Feld der Bucht); false, wenn keins frei ist */
function land(s: Heralded, world: World, d: Walker, door: NonNullable<ReturnType<World['gates']['get']>>): boolean {
  const cells = new Set(bay(door).map(([x, y]) => `${x},${y}`));
  const ok = (x: number, y: number) => cells.has(`${x},${y}`) && freeFor(s, world, x, y);
  const want = [plateRow(door, BESIDE), plateRow(door, -BESIDE)].find(([x, y]) => ok(x, y));
  const spot = want ?? freeNear(s, world, plateRow(door, BESIDE), ok, DRACHE);
  if (!spot) return false;
  [d.x, d.y] = spot;
  d.dir = toGate(door, d);
  d.rest = -PUFF_GAP; // ab jetzt der Takt seines letzten Extra-Wölkchens (`glitterMeet`)
  return true;
}

/** Das Tor ist offen: zu den offenen Toren (Ereignis `gate`, sofort gespeichert), Glitzis Stufe mindestens `offen` */
function open(s: Heralded, door: { mid: Point }, events: Events) {
  if (!s.openGates.includes(GATE)) s.openGates.push(GATE);
  if (rank(dracheOf(s.packs)?.stage) < rank('offen')) s.packs = withRide(s.packs, RIDE, 'offen');
  s.heave = { gate: GATE, n: 3, at: s.tick };
  events.push({ type: 'gate', id: GATE, at: 0 });
  glitter(s, door, 3, events);
}

/**
 * Vor dem Schritt der Figur, solange das Glitzerfeuer läuft: Sie bleibt auf der Platte und hüpft; Glitzi pustet ein
 * Extra-Glitzerwölkchen (höchstens alle `PUFF_GAP` Takte, sein Takt in `rest`). true: Der Zug ist damit erledigt
 */
export function glitterMeet(s: Heralded, world: World, _cmd: unknown, events: Events): boolean {
  if (s.heave?.gate !== GATE) return false;
  events.push({ type: 'hop' });
  const d = s.animals.find((a) => a.id === DRACHE);
  const door = world.gates.get(GATE);
  if (d && door && s.tick - d.rest >= PUFF_GAP) {
    d.rest = s.tick;
    glitter(s, door, 4, events);
  }
  return true;
}

/** Das Glitzerfeuer für `step` (`WorldRules.ritual`) */
export const GLITTER: HeraldRules = { step: glitterStep, meet: glitterMeet };
