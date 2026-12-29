// Regeln drinnen – rein, nur für Welt-Pakete (#234 P5, neben mitwachsen-inside.ts, Architektur-Regel
// `inside-is-for-packs`): Vierteldrehungen (`insideMove`, Zeiten aus dem Test-Gang P0), das Tür-Ereignis hinein und
// hinaus über den Weg durch die Tür (`InsideWay`, gebaut von `buildInside`), Treppen mit kurzem Abblenden, der
// Raus-Knopf aus jedem Zustand, und die Tiere warten draußen vor der Tür. Das Paket eines Innenraums reicht sie als
// `WorldRules.inside` (`INSIDE_RULES`), der Kern ruft sie in `step`. Neutral: kein bestimmter Ort in den Typen (die
// Pyramide, später der Unterwasser-Teil #235). Der Neustart in der Bettkammer ist die Regel „Start im Bett der Gegend“
// mit der Spielstufe (`startRealm` in mitwachsen-home.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Regeln drinnen (#234 P5)“)

import type { Point } from '../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../lib/games/front';
import { rejoin } from './mitwachsen-border';
import { dirTo, freeNear } from './mitwachsen-free';
import type { InsideWay } from './mitwachsen-pack-types';
import type { MoveCmd } from './mitwachsen-rider';
import type { GameEvent, InsideRules, State } from './mitwachsen-state';
import { canStep, type World } from './mitwachsen-world';
import { BACK, STEP, turned } from './mitwachsen-inside-turn';
import { markEntered, placeOfRegion } from './mitwachsen-stage-door';

const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;

// Drehen (P5): Vierteldrehungen vor den Regeln, in mitwachsen-inside-turn.ts (auch für den Test-Gang, ohne die Regeln)
export {
  CLOCK,
  HALF_MS,
  HALF_RAMP,
  MAX_TURN_DEG,
  QUARTER_MS,
  QUARTER_RAMP,
  TURNS,
  insideMove,
  peakTurnSpeed,
  turnMs,
  turnProgress,
  turned,
  type InsideKey,
} from './mitwachsen-inside-turn';

// ——— Tür, Treppen und Raus (P5) ——————————————————————————————————————————————————————————————————————————————————————
// Das Tür-Ereignis ist eigenes, kein Portal: Nur Abblenden und Landen sind wie beim Reisen (die Figur steht danach auf
// einem anderen Feld, die Ansicht blendet warm ab). Hinein geht es nur durch die wache Tür (`InsideWay.open`, die Regel
// der äußeren Welt mit der Spielstufe); hinaus zu Fuß durch die Tür drinnen oder mit dem Raus-Knopf aus jedem Zustand.
// Die Tiere der Kette warten draußen vor der Tür und reihen sich ein, sobald die Figur wieder draußen steht.

/**
 * So lange blendet das Bild warm ab (ms): hinein, zu Fuß hinaus, Treppe, Raus-Knopf (unter 1 s, Plan „Raus“), Mond-Knopf
 * (P10: „Glitzi bringt Jonas mit kurzem Abblenden ins Bett“), seit P11 durch einen offenen Geheimgang (kurz wie eine
 * Treppe) und der Flug am Schluss (Plan: „Glitzi trägt Jonas in einem kurzen, sanften Flug zur Tür“, länger und weich);
 * seit #255 X1d das Sinken auf einem Geheimweg hinab vor die Tür (Garten oben: „der Korb sinkt langsam“, noch etwas
 * länger als der Flug)
 */
export const INSIDE_FADE = {
  in: 600,
  out: 600,
  stair: 300,
  raus: 450,
  mond: 500,
  geheim: 300,
  flug: 1400,
  sinken: 1600,
} as const;

/** Index des Felds (x, y) in `list`, sonst -1 */
const indexAt = (list: readonly Point[], x: number, y: number) => list.findIndex(([a, b]) => a === x && b === y);

/** Der Innenraum, in dem das Feld (x, y) liegt, sonst undefined */
export const wayAt = (world: Pick<World, 'insides' | 'realm'>, x: number, y: number): InsideWay | undefined =>
  world.insides?.get(world.realm(x, y));

/** Weit genug von Tür und Platz davor: Hier sitzt ein wartendes Tier nicht im Weg (Schachbrett, mehr als 1) */
const clearOf = (way: InsideWay, x: number, y: number) =>
  [...way.gate, ...way.porch].every(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) > 1);

/**
 * Hinein (die Figur lief bei wacher Tür gegen ihr Feld `i`; seit #255 K2 gilt der Ort damit als betreten, `markEntered`): Jedes Tier der Kette setzt sich draußen auf einen Platz nahe
 * der Tür, nicht davor im Weg, und schaut zur Tür (`wait`, gemerkt in `door`). Am liebsten dort, wo Tiere seiner Gegend
 * wohnen dürfen; ein Gast aus einer anderen Gegend (kam per Portal oder Fahrzeug mit) setzt sich auf ein anderes freies
 * Feld der äußeren Welt, nie auf Tür oder Platz davor. Die Figur steht drinnen an der Ankunft hinter der Tür und schaut
 * hinein
 */
function enter(s: State, world: World, way: InsideWay, i: number, events: GameEvent[]) {
  const porch = way.porch[0]!;
  const outer = world.realm(...porch);
  for (const id of s.followers) {
    const a = s.animals.find((t) => t.id === id)!;
    const room = new Set(world.spotsOf(a.realm).map(key));
    const seat =
      freeNear(s, world, porch, (x, y) => room.has(`${x},${y}`) && clearOf(way, x, y), id) ??
      freeNear(s, world, porch, (x, y) => world.realm(x, y) === outer && clearOf(way, x, y), id);
    if (seat) [a.x, a.y] = seat;
    a.mode = 'wait';
    a.door = way.region;
    a.dir = dirTo(porch[0] - a.x, porch[1] - a.y);
    events.push({ type: 'wait', id, species: a.species });
  }
  s.followers = [];
  const [x, y] = way.landing[Math.min(i, way.landing.length - 1)]!;
  Object.assign(s.player, { x, y, dir: way.inward });
  s.arrived = null;
  s.packs = markEntered(s.packs, placeOfRegion(way.region)); // betreten: In der nächsten Nacht kann die nächste Tür aufwachen (#255 K2)
  events.push({ type: 'inside', what: 'in', region: way.region, fade: INSIDE_FADE.in });
  return true;
}

/** Wer der Figur folgt, steht danach neben ihr (drinnen folgt heute niemand: Die Tiere warten draußen) */
function bring(s: State, world: World, [x, y]: Point) {
  const realm = world.realm(x, y);
  for (const id of s.followers) {
    const a = s.animals.find((t) => t.id === id)!;
    const spot = freeNear(s, world, [x, y], (u, v) => world.realm(u, v) === realm, id);
    if (spot) [a.x, a.y] = spot;
  }
}

/** Wer vor der Tür von `way` wartet, reiht sich wieder ein, gleich aus welcher Gegend */
function back(s: State, way: InsideWay, events: GameEvent[]) {
  for (const a of s.animals)
    if (a.mode === 'wait' && a.door === way.region) {
      a.mode = 'follow';
      delete a.door;
      s.followers.push(a.id);
      events.push({ type: 'rejoin', id: a.id, species: a.species });
    }
}

/**
 * Hinaus (zu Fuß durch Feld `i` der Tür drinnen, `out`, oder mit dem Raus-Knopf, `raus`): Die Figur steht draußen vor
 * der Tür und schaut hinaus, die vor der Tür Wartenden reihen sich wieder ein (auch Gäste aus anderen Gegenden), dazu
 * wie überall die Wartenden der äußeren Gegend. Was drinnen geschafft ist, bleibt (es steht im Spielstand der Pakete,
 * nichts wird zurückgesetzt)
 */
function leave(
  s: State,
  world: World,
  way: InsideWay,
  i: number,
  what: 'out' | 'raus' | 'flug' | 'sinken',
  events: GameEvent[],
) {
  const want = way.porch[Math.min(i, way.porch.length - 1)]!;
  const outer = world.realm(...want);
  const [x, y] = freeNear(s, world, want, (u, v) => world.realm(u, v) === outer) ?? want;
  Object.assign(s.player, { x, y, dir: way.outward });
  s.arrived = null;
  bring(s, world, [x, y]);
  events.push({ type: 'inside', what, region: way.region, fade: INSIDE_FADE[what] });
  back(s, way, events);
  rejoin(s, outer, events);
  return true;
}

/**
 * Vor dem Schritt der Figur (`InsideRules.meet`): drinnen auf die Tür hinaus oder auf eine Treppe in die andere Etage
 * (an den Absatz, Blick von der Treppe weg); draußen gegen die wache Tür hinein. Nicht im Fahrzeug, nicht oben auf einer
 * Ebene, nie per Antippen. true, wenn der Zug damit erledigt ist
 */
export function insideMeet(s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || s.deck || cmd.tap || !world.insides?.size) return false;
  const [dx, dy] = DIRS[cmd.dir];
  const [tx, ty] = [s.player.x + dx, s.player.y + dy];
  const here = wayAt(world, s.player.x, s.player.y);
  if (here) {
    const i = indexAt(here.inner, tx, ty);
    if (i >= 0) return leave(s, world, here, i, 'out', events);
    const stair = here.stairs.get(`${tx},${ty}`);
    if (!stair) return false;
    Object.assign(s.player, { x: stair.to[0], y: stair.to[1], dir: stair.dir });
    s.arrived = null;
    bring(s, world, stair.to);
    events.push({ type: 'inside', what: 'stair', region: here.region, fade: INSIDE_FADE.stair });
    return true;
  }
  for (const way of world.insides.values()) {
    const i = indexAt(way.gate, tx, ty);
    if (i >= 0 && way.open(s.packs, s.age ?? 3)) return enter(s, world, way, i, events);
  }
  return false;
}

/**
 * Der Raus-Knopf (oder Escape, `InsideRules.raus`): aus jedem Zustand drinnen mit einem Befehl vor die Tür, ohne
 * Rückfrage (beim Drehen, auf der Treppe, während abgeblendet wird oder die Bett-Blase offen ist: Die Regeln kennen
 * dabei keinen Zwischenzustand). Draußen und im Schlaf nichts (im Bett der Bettkammer zeigt die Spielseite keinen Knopf)
 */
export function insideRaus(s: State, world: World, events: GameEvent[]): boolean {
  const way = !s.sleeping && wayAt(world, s.player.x, s.player.y);
  return !!way && leave(s, world, way, 0, 'raus', events);
}

/**
 * Der Mond-Knopf (#234 P10, `InsideRules.mond`; Plan „Müde werden und das Bett“): Drinnen, wach, nicht im Fahrzeug und
 * nur am Abend (`State.late`: die gewohnte Medienzeit hat `BED_AT` erreicht, keine eigene Uhr) bringt er die Figur mit
 * kurzem Abblenden ins Bett ihrer Gegend, der Bettkammer; den Schlaf legt der Kern (`sleep`, wie im Bett: Gute Nacht,
 * Türen und Welten öffnen über Schlaf). Kein „Spiel früh beenden“: Vor dem Abend tut er nichts, ebenso draußen und im
 * Schlaf. true: Die Figur darf jetzt ins Bett
 */
export function insideMond(s: State, world: World, events: GameEvent[]): boolean {
  const way = !s.sleeping && !s.ride && s.late && wayAt(world, s.player.x, s.player.y);
  if (!way) return false;
  events.push({ type: 'inside', what: 'mond', region: way.region, fade: INSIDE_FADE.mond });
  return true;
}

/**
 * Der Flug am Schluss (#234 P11, Plan „Ich will hier raus“: „Am Ende des Abenteuers geht es durch den Lichtschacht oben
 * hinaus: Glitzi trägt Jonas in einem kurzen, sanften Flug zur Tür“): wie der Raus-Knopf vor die Tür, nur mit eigenem,
 * längerem Abblenden (`flug`). Wann, entscheidet das Paket (Pyramide: in den Lichtschacht, wenn die Sonne wieder
 * leuchtet). Draußen und im Schlaf nichts. true: Die Figur steht draußen
 */
export function insideFly(s: State, world: World, events: GameEvent[]): boolean {
  const way = !s.sleeping && !s.ride && wayAt(world, s.player.x, s.player.y);
  return !!way && leave(s, world, way, 0, 'flug', events);
}

/**
 * Hinab vor die Tür (#255 X1d, Hub-Seite „Der Garten oben“, Geheimweg D: „Jonas steigt ein, der Korb sinkt langsam, und
 * er steht wieder am Höhlenbett“): wie der Raus-Knopf vor die Tür, die am Bett der Welt draußen liegt, nur mit eigenem,
 * langem Abblenden (`sinken`). Wann, entscheidet das Paket (Garten: in Toks Korb-Aufzug steigen). Draußen und im Schlaf
 * nichts. true: Die Figur steht draußen
 */
export function insideSink(s: State, world: World, events: GameEvent[]): boolean {
  const way = !s.sleeping && !s.ride && wayAt(world, s.player.x, s.player.y);
  return !!way && leave(s, world, way, 0, 'sinken', events);
}

/**
 * Durch einen Geheimgang (#234 P11): Die Figur steht danach auf `to` und schaut nach `dir`, mit kurzem Abblenden wie auf
 * einer Treppe (`geheim`). Wo es einen gibt und wann er offen ist, entscheidet das Paket. true: erledigt
 */
export function insideSlip(s: State, world: World, to: Point, dir: Dir, events: GameEvent[]): boolean {
  const way = !s.sleeping && !s.ride && wayAt(world, s.player.x, s.player.y);
  if (!way) return false;
  Object.assign(s.player, { x: to[0], y: to[1], dir });
  s.arrived = null;
  bring(s, world, to);
  events.push({ type: 'inside', what: 'geheim', region: way.region, fade: INSIDE_FADE.geheim });
  return true;
}

/** Die Regeln drinnen für `WorldRules.inside` (jedes Paket eines Innenraums reicht dieselben) */
// ——— Ecke mitnehmen (#336 R1) ————————————————————————————————————————————————————————————————————————————————————————
// Über der Schulter liegt neben Bauch und Kopf der Figur im Bild der Boden ein bis zwei Felder voraus (Kamera 2,8 Felder
// hinter ihr, Rückmeldung vom 28.12.2026). Darum dreht man oft ein Feld zu früh und schaut auf die Wand. Die Regel nimmt
// das ab: Geht es in die neue Richtung nicht weiter, öffnet sich aber ein Feld voraus auf dieser Seite ein Gang, geht die
// Figur erst den einen Schritt und dreht dort. Hier die Lage der Felder (`cornerAhead`) und die Regel des Innenraums
// (`insideCorner`); ob der Schritt voraus ein schlichter Schritt ist (keine Treppe, Tür, kein Bett, keine Geheimwand,
// kein Wesen), prüft der Kern (`cornered` in mitwachsen-corner.ts). Nicht in mitwachsen-inside-turn.ts: Der Test-Gang
// lädt das Drehen und braucht die Ecke nicht (Bundle-Zeile „Test-Gang Pyramide“).

/** Was die Regel „Ecke mitnehmen“ über die Felder wissen muss: Geht ein Schritt von (x, y) nach (u, v)? */
export type CornerGrid = { walks: (x: number, y: number, u: number, v: number) => boolean };

/** So viele Felder geht es von (x, y) aus geradeaus in Richtung `d`, höchstens `max` */
export function freeRun(g: CornerGrid, x: number, y: number, d: Dir, max: number): number {
  const [dx, dy] = STEP[d];
  let n = 0;
  while (n < max && g.walks(x + dx * n, y + dy * n, x + dx * (n + 1), y + dy * (n + 1))) n++;
  return n;
}

/** Ein Gang ist so breit (die Figur geht in einer der zwei Spuren); breiter ist ein Raum */
export const LANES = 2;

/**
 * Die Regel „Ecke mitnehmen“ (#336 R1), nur die Lage: Steht die Figur auf (x, y) mit Blick `facing` in einem Gang (quer
 * höchstens `LANES` Felder frei, sonst ein Raum: wie heute) und dreht eine Viertel nach `to`, und geht es dorthin nicht
 * weiter (höchstens ein freies Feld: nur die andere Spur, dann Wand), öffnet sich aber ein Feld voraus auf dieser Seite
 * ein Gang (von dort mindestens zwei freie Felder nach `to`, gezählt ab der Wand neben der eigenen Reihe): das Feld voraus, auf das sie erst geht. Sonst null (die Seite
 * ist frei, eine Sackgasse, voraus Wand, umdrehen oder „vor“: nur drehen wie heute)
 */
export function cornerAhead(g: CornerGrid, x: number, y: number, facing: Dir, to: Dir): [number, number] | null {
  if (to !== turned(facing, 1) && to !== turned(facing, -1)) return null;
  const side = freeRun(g, x, y, to, 2);
  if (side >= 2) return null; // die Seite ist frei: drehen wie heute
  if (1 + side + freeRun(g, x, y, BACK[to], LANES) > LANES) return null; // ein Raum
  const [ax, ay] = [x + STEP[facing][0], y + STEP[facing][1]];
  if (!g.walks(x, y, ax, ay)) return null; // voraus Wand: eine Sackgasse
  // der Gang geht von dort mindestens zwei Felder weit über die Wand neben der eigenen Reihe hinaus (aus der fernen Spur
  // zählt die andere Spur mit: so greift die Regel aus beiden Spuren gleich, nie an einer Nische von einem Feld)
  return freeRun(g, ax, ay, to, side + 2) >= side + 2 ? [ax, ay] : null;
}

/**
 * „Ecke mitnehmen“ (#336 R1, `InsideRules.corner`): Dreht die wache Figur drinnen eine Viertel ein Feld zu früh, das Feld
 * voraus, auf das sie erst geht (`cornerAhead`: im Gang, zur Seite Wand, ein Feld voraus öffnet sich ein Gang); gezählt
 * werden nur Felder derselben Gegend, auf die ein Schritt geht (Rampen höchstens eine Stufe hinauf). Nicht im Fahrzeug,
 * nicht oben auf einer Ebene, nie per Antippen, draußen nie. Ob der Schritt dorthin schlicht ist, prüft der Kern
 */
export function insideCorner(s: State, world: World, cmd: MoveCmd): Point | null {
  if (s.ride || s.deck || cmd.tap || !cmd.turn || s.sleeping) return null;
  const realm = world.realm(s.player.x, s.player.y);
  if (!world.insides?.has(realm)) return null;
  const walks = (x: number, y: number, u: number, v: number) =>
    world.realm(u, v) === realm && canStep(world, s.openGates, x, y, u, v);
  return cornerAhead({ walks }, s.player.x, s.player.y, s.player.dir, cmd.dir);
}

export const INSIDE_RULES: InsideRules = { meet: insideMeet, raus: insideRaus, mond: insideMond, corner: insideCorner };
