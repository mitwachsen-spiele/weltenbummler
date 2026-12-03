// Pünktchen kommt – rein, ohne DOM: der Bote der Lava-Welt im Welt-Paket der Lava-Welt (`WorldRules.herald`,
// mitwachsen-herald.ts), Aufgabe 5 des Plans docs/games/lavawelt.md (#96, „Pünktchen und das Ereignis“). Kann er kommen
// (Lavator zu, sein Schlüssel im Spiel: nach der Wolkenwelt, nur mit dem Schalter `LAVA_LIVE`) und hat das Kind in allen
// Gegenden, die es erreicht, jede Art getroffen, die Wolkenwelt eingeschlossen (`allMet` mit `OPENING.lava`), wird er
// beim nächsten Einschlafen in irgendeinem Bett fällig: gespeichert `packs.lava.punkt = { stage: 'faellig' }` und das
// Bett `packs.lava.bett` (mitwachsen-lava-save.ts). In dieser Nacht leuchten auf dem warmen Stein neben dem Bett fünf
// Pünktchen nacheinander auf (Bild in mitwachsen-puenktchen-look.ts); das Bett selbst glüht nie. Beim Aufwachen sitzt er
// auf diesem Stein (`stoneOf`: rechts neben dem Bett, ein Feld nach vorn, nie auf Glitzis Kissen) am Bett der Gegend,
// in der die Figur ist: Lichtung, Schneebett, Grottenbett oder Wolkenbett. Schläft das Kind zur „ins Bett“-Zeit ein
// (`late`) oder wird es Abend, bevor es ihn getroffen hat, liegt er schlafend dort (`schlaeft`) und wacht erst am
// nächsten echten Spieltag auf (`dawnLava` als Haken `dawn`); antippen: Er schnarcht. Läuft die Figur in ihn hinein oder
// tippt ihn an, leuchten seine fünf Punkte nacheinander auf, dazu fünf Töne aufwärts: „Komm mit“ (`wake`, Stufe
// `bereit`, gleich gespeichert). Er führt nicht und folgt nicht (kein Begleiter, zu Sehenswürdigkeiten führt immer
// Glitzi): Glitzi, der am selben Bett liegt, fliegt Kind und Pünktchen (vorn auf seinem Hals, `pillion`) zum Vorfeld des
// Lavators (`lavaRoute` in worlds/wolken/mitwachsen-flight.ts); solange sitzt er nicht als Wesen am Stein. Kommt die
// Figur ans Vorfeld (geflogen oder zu Fuß), steht er neben ihr, klopft dreimal (`tap`), und die Plattenreihe legt sich
// Platte für Platte leise neben dem Weg bis zur Torplatte (`plate`, `packs.lava.platten`, die letzte gleich gespeichert);
// er tappst auf jede neue Platte und sitzt am Ende auf der letzten, neben der Torplatte, nie auf ihr. Die Platten bleiben
// Weg der Welt. Das Ritual an der Torplatte regelt mitwachsen-glut.ts. Nie auf Gleis, Torplatte, Plattform oder Lava;
// läuft die Figur in ihn, solange er am Vorfeld ist, tauscht er den Platz mit ihr (er steht nie im Weg). Gespeichert wird
// nie, wo er sitzt: Nach dem Laden sitzt er wieder am Stein des Betts der Gegend, in der die Figur ist.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Pünktchen)

import { DIRS } from '../../../../lib/games/front';
import { animalId, keyInPlay, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { rowOf } from '../../mitwachsen-bay';
import { dirTo, freeNear, occupied } from '../../mitwachsen-free';
import { OPENING, allMet } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import type { MoveCmd } from '../../mitwachsen-rider';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import {
  ROW,
  plattenOf,
  punktBett,
  punktOf,
  withPlatten,
  withPunkt,
  withPunktBett,
  type Punkt,
} from './mitwachsen-lava-save';

/** Pünktchen unter den Wesen: ein Gast aus der Lava-Welt (wie Glitzi `wolken:drache`) */
export const PUNKT = animalId('lava', 'salamander');
/** Das Tor, das er aufschließt */
export const GATE = 'lava' as const;
/** Sein warmer Stein am Bett, relativ zum Bett: rechts daneben, ein Feld nach vorn (Glitzis Kissen liegt ein Feld nach hinten) */
export const STONE: Point = [3, 1];
/** Glitzis Kissen, relativ zum Bett (wie `GUEST` in worlds/wolken/mitwachsen-drache.ts): Dort sitzt Pünktchen nie */
const CUSHION: Point = [3, -1];
/** So nah am Bett (Felder, Schachbrett) liegt sein Stein höchstens */
export const BEDSIDE = 4;
/** So nah (Felder, Schachbrett) an der Plattenreihe ist die Figur „am Vorfeld“: Dann steht er neben ihr */
export const NEAR_ROW = 6;
/** Er klopft dreimal, je so viele Takte auseinander (0,4 s) */
export const TAP_GAP = 4;
export const TAPS = 3;
/** Danach legt sich je so viele Takte (0,5 s) eine Platte */
export const PLATE_GAP = 5;
/** Wartet die Figur, leuchten seine Punkte höchstens so oft leise auf (20 s) */
export const CALL_EVERY = 200;
/** Betten, an denen er sitzen kann (das Lava-Bett hat seinen Stein erst mit dem Zuhause, Aufgabe 2) */
export const BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle', 'wolken'];

type Walker = Heralded['animals'][number];
type Cmd = 'move' | 'action' | 'tick';
const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
const STEPS = Object.values(DIRS);
/** Niemand da: für Plätze, die nur von der Welt abhängen (Stein und Kissen, je Welt gleich) */
const NOBODY = { sleeping: true, player: { x: NaN, y: NaN }, animals: [], openGates: [] };

/** Darf er auf diesem Feld sitzen? Nie auf einer Torplatte, einem Gleis oder einer Plattform (Lava schließt `freeNear` aus) */
const fits = (world: World, x: number, y: number) => {
  const c = world.cell(x, y);
  return !c.plate && !c.rail && !c.portal;
};

/** Nächstes Feld zu `from` am Bett der Gegend `realm`, höchstens `BEDSIDE` vom Bett, kein Platz zum Aufwachen, kein Bett */
function bedside(world: World, realm: RegionId, from: Point, also?: (x: number, y: number) => boolean): Point | null {
  const { bed, wake } = world.homes[realm];
  const waking = new Set(wake.map(([x, y]) => `${x},${y}`));
  const ok = (x: number, y: number) =>
    cheb({ x, y }, { x: bed[0], y: bed[1] }) <= BEDSIDE &&
    world.realm(x, y) === realm &&
    !waking.has(`${x},${y}`) &&
    world.cell(x, y).deco !== 'bed' &&
    fits(world, x, y) &&
    (!also || also(x, y));
  return freeNear(NOBODY, world, [bed[0] + from[0], bed[1] + from[1]], ok);
}

/** Glitzis Kissen am Bett der Gegend `realm` (dieselbe Regel wie `cushionOf` in der Wolkenwelt); null ohne Platz */
export const cushionAt = (world: World, realm: RegionId): Point | null => bedside(world, realm, CUSHION);

/**
 * Pünktchens warmer Stein am Bett der Gegend `realm`: das Feld `STONE` neben dem Bett, sonst das nächste freie, nie auf
 * Glitzis Kissen; nur aus der Welt (je Welt und Bett gleich, auch nachts für die fünf Pünktchen); null ohne Platz
 */
export function stoneOf(world: World, realm: RegionId): Point | null {
  if (!BEDS.includes(realm) || !world.homes[realm]) return null;
  const cushion = cushionAt(world, realm);
  return bedside(world, realm, STONE, (x, y) => !cushion || x !== cushion[0] || y !== cushion[1]);
}

/**
 * Kann Pünktchen kommen? Das Lavator ist zu, sein Schlüssel im Spiel (`keyInPlay`: nach der Wolkenwelt, nur mit dem
 * Schalter) und jede Art der erreichten Gegenden getroffen, die Wolkenwelt eingeschlossen. Fällig wird er erst beim
 * nächsten Einschlafen (wie `lavaWanted` in mitwachsen-pack.ts, dort für das Laden des Pakets)
 */
export const punktWanted = (s: Pick<Heralded, 'openGates' | 'met'> & Partial<Pick<Heralded, 'garden'>>): boolean =>
  !s.openGates.includes(GATE) && keyInPlay(GATE, s.openGates) && allMet(s, OPENING.lava);

/** Ist er wach und hat „Komm mit“ gesagt (Stufe `bereit`, nicht seit dem Abend schlafend)? */
export const punktReady = (packs: Readonly<Record<string, unknown>>): boolean => {
  const p = punktOf(packs);
  return p?.stage === 'bereit' && !p.schlaeft;
};

/** Pünktchen als Wesen auf (x, y), zu `to` gewandt */
export const punktAt = ([x, y]: Point, to: Point): Walker => ({
  id: PUNKT,
  species: 'salamander',
  x,
  y,
  dir: dirTo(to[0] - x, to[1] - y),
  mode: 'herald',
  home: { kind: 'region', region: 'lava' },
  realm: 'lava',
  spawn: [x, y],
  rest: CALL_EVERY,
});

const remove = (s: Heralded) => void (s.animals = s.animals.filter((a) => a.id !== PUNKT));

/** Die Plattenreihe vor dem Lavator, dazu das Feld davor, auf dem er klopft (`ROW`); leer ohne Lavator */
export const rowAt = (world: World): Point[] => {
  const g = world.gates.get(GATE);
  return g ? rowOf(g, 1) : [];
};

/** Ist die Figur am Vorfeld des Lavators (auf der Lichtung, höchstens `NEAR_ROW` von der Plattenreihe)? */
export function atApron(s: Pick<Heralded, 'player'>, world: World): boolean {
  const { x, y } = s.player;
  if (world.realm(x, y) !== 'lichtung') return false;
  return rowAt(world).some(([rx, ry]) => cheb({ x, y }, { x: rx, y: ry }) <= NEAR_ROW);
}

/**
 * Nach jedem Befehl (`HeraldRules.step`): beim Einschlafen fällig werden bzw. ans neue Bett ziehen, nach dem Aufwachen
 * (und nach dem Laden) am Stein sitzen, am Abend einschlafen, im Flug mit Glitzi auf dessen Hals sitzen (kein Wesen), am
 * Vorfeld klopfen und die Plattenreihe legen. Solange die Glutkaskade erkaltet, regelt sie ihn (mitwachsen-glut.ts)
 */
export function punktStep(s: Heralded, world: World, cmd: Cmd, events: Events) {
  if (s.heave?.gate === GATE) return;
  const d = s.animals.find((a) => a.id === PUNKT);
  if (s.openGates.includes(GATE) || !keyInPlay(GATE, s.openGates)) return void (d && remove(s));
  if (events.some((e) => e.type === 'sleep')) return sleepIn(s, world, d, events);
  const saved = punktOf(s.packs);
  if (!saved || saved.stage === 'offen') return void (d && remove(s));
  if (s.ride) {
    // mit Glitzi unterwegs zum Vorfeld: Er sitzt vorn auf dessen Hals (das Bild zeigt ihn dort, `pillion`)
    if (d && s.ride.id === 'wolken' && punktReady(s.packs)) remove(s);
    return;
  }
  if (s.sleeping) return; // nachts nur die fünf Pünktchen auf dem Stein (Bild)
  if (punktReady(s.packs) && atApron(s, world)) return apron(s, world, d, cmd, events);
  if (!d) return sitDown(s, world, saved); // er wartet, wo er ist; nach dem Laden am Stein
  wait(s, d, saved, cmd, events);
}

/**
 * Er wartet (am Stein oder wo er gerade ist): Wird es Abend, bevor das Kind ihn getroffen hat, rollt er sich ein und
 * wacht erst am neuen Spieltag auf (gleich gespeichert); wach leuchten seine Punkte höchstens alle `CALL_EVERY` Takte
 * leise auf, wenn die Figur nah ist
 */
function wait(s: Heralded, d: Walker, saved: Punkt, cmd: Cmd, events: Events) {
  if (s.late && saved.stage === 'faellig' && !saved.schlaeft) {
    s.packs = withPunkt(s.packs, { stage: 'faellig', schlaeft: true });
    events.push({ type: 'herald', what: 'nap', id: PUNKT, x: d.x, y: d.y, persist: true });
  }
  const nap = !!punktOf(s.packs)?.schlaeft;
  if (nap) d.nap = true;
  else delete d.nap;
  if (cmd !== 'tick' || nap) return;
  if (d.rest > 0) d.rest--;
  if (d.rest <= 0 && cheb(d, s.player) <= NEAR_ROW) {
    d.rest = CALL_EVERY;
    d.dir = dirTo(s.player.x - d.x, s.player.y - d.y);
    events.push({ type: 'herald', what: 'call', id: PUNKT, x: d.x, y: d.y });
  }
}

/**
 * Beim Einschlafen in einem Bett: Kann er kommen, wird er fällig (am Abend schlafend; das Bild lässt die fünf Pünktchen
 * auf dem Stein aufleuchten, `appear` gleich gespeichert); ist er schon fällig oder bereit, zieht er an dieses Bett
 * (`bett` überschrieben), am Abend schläft er dort. Bis zum Aufwachen ist er kein Wesen
 */
function sleepIn(s: Heralded, world: World, d: Walker | undefined, events: Events) {
  const realm = world.realm(s.player.x, s.player.y);
  const saved = punktOf(s.packs);
  if (saved?.stage === 'offen' || (!saved && !punktWanted(s))) return;
  const spot = stoneOf(world, realm);
  if (!spot) return; // in einem Bett ohne Stein (Lava-Bett): Er bleibt, wo er war
  if (d) remove(s);
  const punkt: Punkt = { stage: saved?.stage ?? 'faellig', ...((s.late || saved?.schlaeft) && { schlaeft: true }) };
  s.packs = withPunktBett(withPunkt(s.packs, punkt), realm);
  events.push({ type: 'herald', what: saved ? 'nap' : 'appear', id: PUNKT, x: spot[0], y: spot[1], persist: true });
}

/**
 * Nach dem Aufwachen oder Laden: Er sitzt auf dem Stein am Bett der Gegend, in der die Figur ist (dieses Bett merkt er
 * sich), sonst am gemerkten Bett; schlafend, seit dem Abend. Ist der Stein besetzt, auf dem nächsten freien Feld daneben
 */
function sitDown(s: Heralded, world: World, saved: Punkt) {
  const here = world.realm(s.player.x, s.player.y);
  const realm = stoneOf(world, here) ? here : punktBett(s.packs);
  const stone = realm && stoneOf(world, realm);
  if (!realm || !stone) return;
  const { bed } = world.homes[realm];
  const ok = (x: number, y: number) =>
    world.realm(x, y) === realm && fits(world, x, y) && cheb({ x, y }, { x: bed[0], y: bed[1] }) <= BEDSIDE + 1;
  const spot = freeNear(s, world, stone, ok, PUNKT);
  if (!spot) return; // gleich noch einmal
  const d = punktAt(spot, bed);
  if (saved.schlaeft) d.nap = true;
  if (punktBett(s.packs) !== realm) s.packs = withPunktBett(s.packs, realm);
  s.animals.push(d);
}

/**
 * Am Vorfeld des Lavators (die Figur ist da, er ist bereit): Fehlt er, steht er gleich neben ihr, am Anfang der
 * Plattenreihe (`rowAt`, Feld `ROW`). Dann klopft er dreimal (`TAP_GAP`), danach legt sich je `PLATE_GAP` Takte eine
 * Platte, von vorn bis an die Torplatte (gespeichert `platten`, die letzte gleich); er tappst auf jede neue Platte, wenn
 * dort niemand steht. Liegt die ganze Reihe, sitzt er auf der letzten neben der Torplatte und wartet
 */
function apron(s: Heralded, world: World, d: Walker | undefined, cmd: Cmd, events: Events) {
  const row = rowAt(world);
  const laid = plattenOf(s.packs);
  const door = world.gates.get(GATE)!; // ohne Lavator gibt es keine Reihe und kein Vorfeld
  if (d && !row.some(([x, y]) => cheb(d!, { x, y }) <= 2)) {
    remove(s); // er saß noch am Stein, die Figur kam zu Fuß: Er ist gleich neben ihr (er tappste hinterher)
    d = undefined;
  }
  if (!d) {
    const from = row[ROW - laid] ?? row[0]!;
    const ok = (x: number, y: number) => world.realm(x, y) === 'lichtung' && fits(world, x, y);
    const spot = freeNear(s, world, from, ok, PUNKT);
    if (!spot) return;
    d = punktAt(spot, door.mid);
    // schon gelegte Platten zählen mit: Es geht mit der nächsten weiter, ohne erneut zu klopfen
    d.rest = laid ? s.tick - (TAPS * TAP_GAP + (laid - 1) * PLATE_GAP) - 1 : s.tick;
    s.animals.push(d);
    events.push({ type: 'herald', what: 'arrive', id: PUNKT, x: d.x, y: d.y });
  }
  delete d.nap;
  if (cmd !== 'tick') return;
  if (laid >= ROW) return hopTo(s, world, d, row[0]!, door.mid);
  const t = s.tick - d.rest;
  if (t >= 0 && t < TAPS * TAP_GAP && t % TAP_GAP === 0) {
    d.dir = dirTo(door.mid[0] - d.x, door.mid[1] - d.y);
    events.push({ type: 'herald', what: 'tap', id: PUNKT, x: d.x, y: d.y, n: t / TAP_GAP });
    return;
  }
  const want = Math.min(ROW, Math.floor((t - TAPS * TAP_GAP) / PLATE_GAP) + 1);
  if (want <= laid) return;
  s.packs = withPlatten(s.packs, want);
  const [x, y] = row[ROW - want]!;
  events.push({ type: 'herald', what: 'plate', id: PUNKT, x, y, n: want, ...(want === ROW && { persist: true }) });
  hopTo(s, world, d, [x, y], door.mid);
}

/** Ein Hüpfer auf das Feld `to` der Reihe, wenn dort niemand steht; er schaut zum Tor */
function hopTo(s: Heralded, world: World, d: Walker, to: Point, gate: Point) {
  if ((d.x !== to[0] || d.y !== to[1]) && !occupied(s, to[0], to[1], PUNKT) && fits(world, ...to)) [d.x, d.y] = to;
  d.dir = dirTo(gate[0] - d.x, gate[1] - d.y);
}

/**
 * Vor dem Schritt der Figur (`HeraldRules.meet`): In Pünktchen gelaufen (oder ihn angetippt, höchstens zwei Felder
 * weg): Schläft er seit dem Abend, schnarcht er (`snore`); fällig, leuchten seine Punkte eins bis fünf und er sagt
 * „Komm mit“ (`wake`, Stufe `bereit`, gleich gespeichert); bereit, leuchten sie noch einmal (`call`). Die Figur bleibt
 * stehen; am Vorfeld tauscht er dagegen den Platz mit ihr (er steht nie im Weg). Sonst nichts (false)
 */
export function punktMeet(s: Heralded, world: World, cmd: Pick<MoveCmd, 'dir' | 'tap' | 'who'>, events: Events) {
  if (cmd.tap && cmd.who !== PUNKT) return false;
  const d = s.animals.find((a) => a.id === PUNKT);
  const saved = punktOf(s.packs);
  if (cmd.tap && (!d || cheb(d, s.player) > 2)) return true; // zu weit weg: nichts
  const [dx, dy] = DIRS[cmd.dir];
  const [tx, ty] = [s.player.x + dx, s.player.y + dy];
  if (!d || !saved || (!cmd.tap && (d.x !== tx || d.y !== ty))) return false;
  if (!cmd.tap && !d.nap && punktReady(s.packs) && atApron(s, world)) return swap(s, world, d, cmd.dir, events);
  s.player.dir = cmd.tap ? dirTo(d.x - s.player.x, d.y - s.player.y) : cmd.dir;
  d.dir = dirTo(s.player.x - d.x, s.player.y - d.y);
  d.rest = CALL_EVERY;
  if (saved.schlaeft) {
    events.push({ type: 'herald', what: 'snore', id: PUNKT, x: d.x, y: d.y });
    return true;
  }
  if (saved.stage === 'faellig') {
    s.packs = withPunkt(s.packs, { stage: 'bereit' });
    events.push({ type: 'herald', what: 'wake', id: PUNKT, x: d.x, y: d.y, persist: true });
    return true;
  }
  events.push({ type: 'herald', what: 'call', id: PUNKT, x: d.x, y: d.y });
  return true;
}

/**
 * Am Vorfeld in ihn gelaufen: Er tauscht den Platz mit der Figur, wenn ihr Feld für ihn passt, sonst rückt er beiseite;
 * sie geht weiter (false)
 */
function swap(s: Heralded, world: World, d: Walker, dir: MoveCmd['dir'], events: Events): false {
  const [dx, dy] = DIRS[dir];
  const [tx, ty] = [s.player.x + dx, s.player.y + dy];
  if (!canStep(world, s.openGates, tx, ty, s.player.x, s.player.y)) return false;
  const spot = fits(world, s.player.x, s.player.y)
    ? ([s.player.x, s.player.y] as const)
    : freeNear(s, world, [s.player.x, s.player.y], (x, y) => fits(world, x, y) && (x !== tx || y !== ty), PUNKT);
  if (!spot) return false;
  [d.x, d.y] = spot;
  d.dir = dirTo(-dx, -dy);
  events.push({ type: 'herald', what: 'call', id: PUNKT, x: d.x, y: d.y });
  return false;
}

/** Steht ein Feld frei für ihn (die Glutkaskade: neben der Torplatte sitzen) */
export const freeFor = (s: Heralded, world: World, x: number, y: number) =>
  fits(world, x, y) && standHeight(world, s.openGates, x, y) !== null && !occupied(s, x, y, PUNKT);

/** Nachbarfelder (für Tests und das Ritual) */
export const around = ([x, y]: Point): Point[] => STEPS.map(([dx, dy]): Point => [x + dx, y + dy]);

/** Pünktchens Regeln für `step` (`WorldRules.herald`) */
export const PUNKT_RULES: HeraldRules = { step: punktStep, meet: punktMeet };
