// Die Glutkaskade erkaltet – rein, ohne DOM: das Ritual am Lavator mit Pünktchen (Plan docs/games/lavawelt.md, Aufgabe
// 5, #96; Teil A „Das Ritual an der Platte“). Teil des Welt-Pakets der Lava-Welt (`rules.ritual`, Form der Regeln eines
// Boten, mitwachsen-herald.ts), Muster des Glitzerfeuers am Wolkentor. Auslöser wie an den anderen Toren: Die wache
// Figur steht seit 0,4 s still auf der Torplatte des Lavators (`still`), das Tor ist zu und hat seinen Schlüssel
// (`keyOf`: Pünktchen, nur mit dem Schalter), Pünktchen ist bereit (er hat die Figur am Vorfeld begrüßt, `arrive`;
// nicht seit dem Abend schlafend), und die Plattenreihe liegt ganz bis zur Torplatte. Er sitzt auf der letzten Platte
// neben der Torplatte (nie auf ihr). Dann das Vorspiel, in dem die Kamera zur Front dreht (`leadTicks`; in 2D und bei
// reduzierter Bewegung kommt die Postkarte), danach ohne Zeitgrenze davor und ohne Zutun (etwa 4 s): Pünktchen klopft,
// die Risse der Torplatte glimmen in Orange und Gelb (`cool` 0), die Kaskade erkaltet von oben Stufe für Stufe, das
// Becken am Fuß zuletzt, bei jeder Stufe ein weiches „tsss“ mit weißem Dampfring (das Bild aus mitwachsen-gate-lava.ts,
// geführt über `glutAjar`), und nach `OPEN` Takten ist das Tor offen (Ereignis `gate`, sofort gespeichert; `cool` 1 mit
// dem Akkord), Pünktchens Stufe `offen`, und der Glutballon des Ereignisses gehört wieder zum Pendel
// (`packs.lava.ballon` fällt weg). Noch `HEAVE_END` Takte (3 s), dann tappst er durch das Tor in seine Welt (`board`).
// Jede Taste lässt die Figur hüpfen und einen zusätzlichen Dampfring aufsteigen (`cool` 2, höchstens alle `PUFF_GAP`
// Takte), nie ein Fehlerton. Der Zustand steht wie beim Hau-ruck in `State.heave` (mit dem Tor `lava`, nicht
// gespeichert: Wer mitten darin neu lädt, findet das Tor zu, die Platten liegen, Pünktchen sitzt wieder am Anfang der
// Plattenreihe). Bild und Ton in mitwachsen-puenktchen-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Pünktchen)

import { keyOf, type Point } from '../../../../data/games/mitwachsen';
import { dirTo, freeNear } from '../../mitwachsen-free';
import { HEAVE_END, type Heave } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import { lageOf, leadTicks } from '../../mitwachsen-turn-pace';
import type { World } from '../../mitwachsen-world';
import { ROW, plattenOf, withBallonAt, withPunkt } from './mitwachsen-lava-save';
import { GATE, PUNKT, freeFor, punktReady, rowAt } from './mitwachsen-puenktchen';

/** So lange (0,4 s) steht die Figur still auf der Torplatte, dann beginnt das Ritual (wie an den anderen Toren) */
export const OPEN_TICKS = 4;
/** Nach dem Vorspiel: so viele Takte, bis die Kaskade erkaltet und das Tor offen ist (3,5 s) */
export const OPEN = 35;
/** Die Kaskade hat vier Stufen: Jede erkaltet mit einem „tsss“ und einem Dampfring */
export const STEPS = 4;
/** Höchstens so oft steigt auf einen Tastendruck ein Extra-Dampfring auf (1,5 s) */
export const PUFF_GAP = 15;

const toGate = (door: { mid: Point }, a: { x: number; y: number }) => dirTo(door.mid[0] - a.x, door.mid[1] - a.y);

/** Ereignis der Glutkaskade an Pünktchen (oder, wenn er fehlt, am Tor) */
function cool(s: Heralded, door: { mid: Point }, n: number, events: Events) {
  const d = s.animals.find((a) => a.id === PUNKT);
  const [x, y] = d ? [d.x, d.y] : door.mid;
  events.push({ type: 'herald', what: 'cool', id: PUNKT, x, y, n });
}

/**
 * Nach jedem Befehl: Beginn (Figur still auf der Platte, Pünktchen bereit, Reihe ganz gelegt, Tor zu mit Schlüssel; er
 * setzt sich neben die Platte), dann das Erkalten im Takt, das Öffnen und am Ende sein Weg durch das Tor
 */
export function glutStep(s: Heralded, world: World, cmd: 'move' | 'action' | 'tick', events: Events) {
  const door = world.gates.get(GATE);
  if (!door || cmd !== 'tick') return;
  if (s.heave?.gate === GATE) return cooling(s, s.heave, door, events);
  const p = s.player;
  if (s.heave || s.sleeping || s.openGates.includes(GATE) || keyOf(GATE) !== 'salamander') return;
  if (world.cell(p.x, p.y).plate !== GATE || s.still < OPEN_TICKS) return;
  if (!punktReady(s.packs) || plattenOf(s.packs) < ROW) return;
  const d = s.animals.find((a) => a.id === PUNKT && !a.nap);
  if (!d || !sit(s, world, d, door)) return;
  s.heave = { gate: GATE, n: 0, at: s.tick + leadTicks(lageOf(door.out)) };
  p.dir = dirTo(door.out[0], door.out[1]); // beide schauen zur Kaskade
  events.push({ type: 'herald', what: 'arrive', id: PUNKT, x: d.x, y: d.y });
}

/** Solange die Kaskade erkaltet: Pünktchen klopft, das Tor geht auf, am Ende tappst er durch das Tor */
function cooling(s: Heralded, h: Heave, door: { mid: Point }, events: Events) {
  const t = s.tick - h.at;
  if (h.n === 0 && t >= 0) {
    s.heave = { ...h, n: 1 }; // er klopft, die Risse glimmen, die oberste Stufe erkaltet
    cool(s, door, 0, events);
  } else if (h.n === 1 && t >= OPEN) open(s, door, events);
  else if (h.n >= 3 && t >= HEAVE_END) {
    delete s.heave;
    const d = s.animals.find((a) => a.id === PUNKT);
    events.push({ type: 'herald', what: 'board', id: PUNKT, x: d?.x ?? door.mid[0], y: d?.y ?? door.mid[1] });
    s.animals = s.animals.filter((a) => a.id !== PUNKT); // er tappst durch das Tor in seine Welt
  }
}

/**
 * Pünktchen sitzt auf der letzten Platte neben der Torplatte (`rowAt`, Feld 0), sonst auf dem nächsten freien Feld der
 * Reihe; false, wenn keins frei ist
 */
function sit(s: Heralded, world: World, d: Heralded['animals'][number], door: { mid: Point }): boolean {
  const row = rowAt(world).slice(0, ROW);
  const cells = new Set(row.map(([x, y]) => `${x},${y}`));
  const ok = (x: number, y: number) => cells.has(`${x},${y}`) && freeFor(s, world, x, y);
  const first = row[0]!;
  const spot = ok(...first) || (d.x === first[0] && d.y === first[1]) ? first : freeNear(s, world, first, ok, PUNKT);
  if (!spot) return false;
  [d.x, d.y] = spot;
  d.dir = toGate(door, d);
  d.rest = -PUFF_GAP; // ab jetzt der Takt des letzten Extra-Dampfrings (`glutMeet`)
  return true;
}

/**
 * Das Tor ist offen: zu den offenen Toren (Ereignis `gate`, sofort gespeichert), Pünktchens Stufe `offen`; wo der Ballon
 * des Ereignisses stand (`ballon`), braucht niemand mehr
 */
function open(s: Heralded, door: { mid: Point }, events: Events) {
  if (!s.openGates.includes(GATE)) s.openGates.push(GATE);
  s.packs = withBallonAt(withPunkt(s.packs, { stage: 'offen' }), false);
  s.heave = { gate: GATE, n: 3, at: s.tick };
  events.push({ type: 'gate', id: GATE, at: 0 });
  cool(s, door, 1, events);
}

/**
 * Vor dem Schritt der Figur, solange die Kaskade erkaltet: Sie bleibt auf der Platte und hüpft; ein Extra-Dampfring
 * steigt auf (höchstens alle `PUFF_GAP` Takte, sein Takt in Pünktchens `rest`). true: Der Zug ist damit erledigt
 */
export function glutMeet(s: Heralded, world: World, _cmd: unknown, events: Events): boolean {
  if (s.heave?.gate !== GATE) return false;
  events.push({ type: 'hop' });
  const d = s.animals.find((a) => a.id === PUNKT);
  const door = world.gates.get(GATE);
  if (d && door && s.tick - d.rest >= PUFF_GAP) {
    d.rest = s.tick;
    cool(s, door, 2, events);
  }
  return true;
}

/**
 * Wie weit das Lavator im Ritual offen ist (`View2D.ajar`, 2D, 3D und Postkarte): im Vorspiel kaum (0,01), dann bis
 * `OPEN` gleichmäßig bis 1 (das Bild der Glutkaskade erkaltet dabei von oben und sinkt zum Weg, `flow` in
 * mitwachsen-gate-lava.ts); bei reduzierter Bewegung springt es beim Öffnen. Ohne Ritual null
 */
export function glutAjar(s: { tick: number; heave?: Heave }, reduced: boolean): readonly ['lava', number] | null {
  const h = s.heave;
  if (h?.gate !== GATE) return null;
  if (h.n >= 3) return [GATE, 1];
  const t = s.tick - h.at;
  if (reduced || h.n === 0 || t < 0) return [GATE, 0.01];
  return [GATE, Math.max(0.01, Math.min(1, t / OPEN))];
}

/** Die Glutkaskade für `step` (`WorldRules.ritual`) */
export const GLUT: HeraldRules = { step: glutStep, meet: glutMeet };
