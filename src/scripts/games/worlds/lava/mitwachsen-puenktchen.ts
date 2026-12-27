// Pünktchen kommt – rein, ohne DOM: der Bote der Lava-Welt im Welt-Paket der Lava-Welt (`WorldRules.herald`,
// mitwachsen-herald.ts), Aufgabe 5 des Plans docs/games/lavawelt.md (#96, „Pünktchen und das Ereignis“), seit Aufgabe
// 14 („Mit dem Ballon zum Tor“) so: Kann er kommen (Lavator zu, sein Schlüssel im Spiel: nach der Wolkenwelt) und hat
// das Kind in allen Gegenden, die es erreicht, jede Art getroffen, die Wolkenwelt eingeschlossen (`allMet` mit
// `OPENING.lava`), wird er beim nächsten Einschlafen in irgendeinem Bett fällig: gespeichert `packs.lava.punkt = {
// stage: 'faellig' }` und das Bett `packs.lava.bett` (mitwachsen-lava-save.ts). In dieser Nacht leuchten neben dem Bett
// fünf Pünktchen nacheinander auf, dort, wo morgens der Glutballon steht (`seatAt`: rechts neben dem Bett, ein Feld
// nach vorn, nie auf Glitzis Kissen; Bild in mitwachsen-puenktchen-look.ts); das Bett selbst glüht nie. Morgens steht
// der Glutballon dort und fliegt das Kind zum Vorfeld des Lavators (mitwachsen-ballon-tor.ts). Pünktchen selbst sitzt
// nicht mehr am Bett: Er wartet am Vorfeld, am Anfang der Plattenreihe (`rowAt`, Feld `ROW`), solange er fällig oder
// bereit ist und das Kind wach. Schläft das Kind zur „ins Bett“-Zeit ein (`late`) oder wird es Abend, bevor er es am
// Vorfeld begrüßt hat (und es ist nicht gerade dort), schläft er (`schlaeft`, auch der Ballon schläft) und wacht erst
// am nächsten echten Spieltag auf (`dawnLava` als Haken `dawn`); antippen: Er schnarcht. Kommt die Figur ans Vorfeld
// (geflogen oder zu Fuß), begrüßt er sie (`arrive`, Stufe `bereit`, gleich gespeichert), klopft dreimal (`tap`), und
// die Plattenreihe legt sich Platte für Platte leise neben dem Weg bis zur Torplatte (`plate`, `packs.lava.platten`,
// die letzte gleich gespeichert). Dann hüpft er voraus, Platte für Platte bis neben die Torplatte, und wartet auf
// jeder, bis die Figur nah ist (`LEAD_NEAR`, wie der Pinguin, der führt). Geht die Figur vorher weg, wartet er, wo er
// ist; kommt sie wieder, geht es mit der nächsten Platte weiter (eigene Uhr `since`, nicht gespeichert). Die Platten
// bleiben Weg der Welt. Das Ritual an der Torplatte regelt mitwachsen-glut.ts. Er führt nie zu Sehenswürdigkeiten (das
// tut Glitzi) und folgt nicht. Nie auf Gleis, Torplatte, Plattform oder Lava; läuft die Figur in ihn, solange er am
// Vorfeld bereit ist, tauscht er den Platz mit ihr (er steht nie im Weg). Gespeichert wird nie, wo er sitzt: Nach dem
// Laden sitzt er wieder am Anfang der Reihe.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Pünktchen)

import { DIRS } from '../../../../lib/games/front';
import { animalId, keyInPlay, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { rowOf } from '../../mitwachsen-bay';
import { dirTo, freeNear, occupied } from '../../mitwachsen-free';
import { OPENING, allMet } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import type { MoveCmd } from '../../mitwachsen-rider';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { punktAnDerKlappe, punktSitz } from './mitwachsen-glutkueche-tuer';
import {
  ROW,
  plattenOf,
  punktOf,
  withBallonAt,
  withPlatten,
  withPunkt,
  withPunktBett,
  type Punkt,
} from './mitwachsen-lava-save';

/** Pünktchen unter den Wesen: ein Gast aus der Lava-Welt (wie Glitzi `wolken:drache`) */
export const PUNKT = animalId('lava', 'salamander');
/** Das Tor, das er aufschließt */
export const GATE = 'lava' as const;
/**
 * Platz des Glutballons am Bett, relativ zum Bett (bis Aufgabe 14 Pünktchens warmer Stein): rechts daneben, ein Feld nach
 * vorn (Glitzis Kissen liegt ein Feld nach hinten)
 */
export const SEAT: Point = [3, 1];
/** Glitzis Kissen, relativ zum Bett (wie `GUEST` in worlds/wolken/mitwachsen-drache.ts): Dort steht der Ballon nie */
const CUSHION: Point = [3, -1];
/** So nah am Bett (Felder, Schachbrett) steht der Ballon höchstens */
export const BEDSIDE = 4;
/** So nah (Felder, Schachbrett) an der Plattenreihe ist die Figur „am Vorfeld“: Dann begrüßt er sie und legt die Reihe */
export const NEAR_ROW = 6;
/** Er klopft dreimal, je so viele Takte auseinander (0,4 s) */
export const TAP_GAP = 4;
export const TAPS = 3;
/** Danach legt sich je so viele Takte (0,5 s) eine Platte */
export const PLATE_GAP = 5;
/** Liegt die Reihe, hüpft er auf die nächste Platte, sobald die Figur so nah ist (Felder, Schachbrett) */
export const LEAD_NEAR = 2;
/** Zwischen zwei Hüpfern wartet er mindestens so viele Takte (0,4 s) */
export const HOP_GAP = 4;
/** So lange (3 s) leuchten seine Punkte über dem Rücken, wenn er am warmen Stein antwortet (nach dem Öffnen, Bild) */
export const KOMM_FOR = 30;
/** Betten, an denen der Ballon morgens steht (das Kachelofen-Bett nicht: Dann ist das Lavator schon offen) */
export const BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle', 'wolken'];
/** So viele Felder hinter dem Anfang der Plattenreihe (zur Lichtung hin) landet der Glutballon am Vorfeld */
export const LAND = 2;

type Walker = Heralded['animals'][number];
type Cmd = 'move' | 'action' | 'tick';
const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
/** Niemand da: für Plätze, die nur von der Welt abhängen (Ballon und Kissen, je Welt gleich) */
const NOBODY = { sleeping: true, player: { x: NaN, y: NaN }, animals: [], openGates: [] };

/** Darf er (oder der Ballon) auf diesem Feld stehen? Nie auf einer Torplatte, einem Gleis oder einer Plattform (Lava schließt `freeNear` aus) */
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
 * Platz des Glutballons am Bett der Gegend `realm` (Aufgabe 14): das Feld `SEAT` neben dem Bett, sonst das nächste
 * freie, nie auf Glitzis Kissen; nur aus der Welt (je Welt und Bett gleich, auch nachts für die fünf Pünktchen); null
 * ohne Platz
 */
export function seatAt(world: World, realm: RegionId): Point | null {
  if (!BEDS.includes(realm) || !world.homes[realm]) return null;
  const cushion = cushionAt(world, realm);
  return bedside(world, realm, SEAT, (x, y) => !cushion || x !== cushion[0] || y !== cushion[1]);
}

/**
 * Kann Pünktchen kommen? Das Lavator ist zu, sein Schlüssel im Spiel (`keyInPlay`: nach der Wolkenwelt, nur mit dem
 * Schalter) und jede Art der erreichten Gegenden getroffen, die Wolkenwelt eingeschlossen. Fällig wird er erst beim
 * nächsten Einschlafen (wie `lavaWanted` in mitwachsen-pack.ts, dort für das Laden des Pakets)
 */
export const punktWanted = (s: Pick<Heralded, 'openGates' | 'met'> & Partial<Pick<Heralded, 'garden'>>): boolean =>
  !s.openGates.includes(GATE) && keyInPlay(GATE, s.openGates) && allMet(s, OPENING.lava);

/** Hat er die Figur am Vorfeld begrüßt (Stufe `bereit`, nicht seit dem Abend schlafend)? */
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
  rest: HOP_GAP, // seine Uhr für das Voraushüpfen (`lead`)
});

const remove = (s: Heralded) => void (s.animals = s.animals.filter((a) => a.id !== PUNKT));

/** Die Plattenreihe vor dem Lavator, dazu das Feld davor, auf dem er klopft (`ROW`); leer ohne Lavator */
export const rowAt = (world: World): Point[] => {
  const g = world.gates.get(GATE);
  return g ? rowOf(g, 1) : [];
};

/**
 * Das Feld der Lichtung nah bei `want`, das man vom Vorfeld zu Fuß erreicht (Breitensuche über begehbare Felder ab der
 * ersten Platte der Reihe, hin und zurück höchstens eine Stufe, wie `canStep`), `ok` ist und auf dem niemand steht
 * (`s`); bei Gleichstand das zuerst erreichte. So landet der Ballon und sitzt Pünktchen nie hinter Büschen oder Wasser,
 * von wo die Figur nur auf Umwegen zur Reihe käme. Null ohne Lavator oder Platz
 */
function reachNear(
  s: Parameters<typeof occupied>[0],
  world: World,
  want: Point,
  ok: (x: number, y: number) => boolean,
): Point | null {
  const row = rowAt(world);
  const start = row[ROW - 1];
  if (!start) return null;
  const seen = new Set([`${start[0]},${start[1]}`]);
  const queue: Point[] = [start];
  let best: Point | null = null;
  let far = Infinity;
  for (let i = 0; i < queue.length && i < REACH; i++) {
    const [x, y] = queue[i]!;
    const d = cheb({ x, y }, { x: want[0], y: want[1] });
    if (d < far && ok(x, y) && !occupied(s, x, y, PUNKT)) [best, far] = [[x, y], d];
    for (const [dx, dy] of Object.values(DIRS)) {
      const [nx, ny] = [x + dx, y + dy];
      const k = `${nx},${ny}`;
      if (seen.has(k) || world.realm(nx, ny) !== 'lichtung') continue;
      if (!canStep(world, [], x, y, nx, ny) || !canStep(world, [], nx, ny, x, y)) continue;
      seen.add(k);
      queue.push([nx, ny]);
    }
  }
  return best;
}
/** So viele Felder durchsucht `reachNear` höchstens (das Vorfeld, gut zehn Felder um die Reihe) */
const REACH = 500;

const lands = new WeakMap<World, Point | null>();
/**
 * Wo der Glutballon am Vorfeld landet (je Welt einmal): `LAND` Felder hinter dem Anfang der Plattenreihe, sonst das
 * nächste Feld dort, das man vom Vorfeld zu Fuß erreicht (`reachNear`), nie auf der Reihe, einer Torplatte, einem Gleis
 * oder einer Plattform; undefined ohne Lavator oder Platz
 */
export function landAt(world: World): Point | undefined {
  if (!lands.has(world)) {
    const g = world.gates.get(GATE);
    const row = new Set(rowAt(world).map(([x, y]) => `${x},${y}`));
    const ok = (x: number, y: number) => fits(world, x, y) && !row.has(`${x},${y}`);
    lands.set(world, g ? reachNear(NOBODY, world, rowOf(g, LAND + 1).at(-1)!, ok) : null);
  }
  return lands.get(world) ?? undefined;
}

/** Ist die Figur am Vorfeld des Lavators (auf der Lichtung, höchstens `NEAR_ROW` von der Plattenreihe)? */
export function atApron(s: Pick<Heralded, 'player'>, world: World): boolean {
  const { x, y } = s.player;
  if (world.realm(x, y) !== 'lichtung') return false;
  return rowAt(world).some(([rx, ry]) => cheb({ x, y }, { x: rx, y: ry }) <= NEAR_ROW);
}

/**
 * Nach jedem Befehl (`HeraldRules.step`): beim Einschlafen fällig werden bzw. das Bett merken, nach dem Aufwachen (und
 * nach dem Laden) am Anfang der Plattenreihe warten, am Abend einschlafen, ist die Figur am Vorfeld: sie begrüßen,
 * klopfen, die Plattenreihe legen und voraushüpfen. Solange die Glutkaskade erkaltet, regelt sie ihn (mitwachsen-glut.ts)
 */
export function punktStep(s: Heralded, world: World, cmd: Cmd, events: Events) {
  if (s.heave?.gate === GATE) return;
  let d = s.animals.find((a) => a.id === PUNKT);
  if (s.openGates.includes(GATE) || !keyInPlay(GATE, s.openGates)) return void (d && remove(s));
  if (events.some((e) => e.type === 'sleep')) return sleepIn(s, world, d, events);
  const saved = punktOf(s.packs);
  if (!saved || saved.stage === 'offen') return void (d && remove(s));
  if (s.sleeping) return; // nachts nur die fünf Pünktchen neben dem Bett (Bild)
  d ??= sitDown(s, world);
  if (!d) return; // gleich noch einmal
  // erst schauen, ob die Figur am Vorfeld ist (auch gleich nach der Landung): Dann begrüßt er sie, statt einzuschlafen
  const there = !s.ride && atApron(s, world);
  const nap = evening(s, d, saved, events, there);
  const here = !nap && there;
  // wartet er ohne die Figur, lockt anderes weiter (Glitzi führt zum Ballon; `quiet` in mitwachsen-sight.ts)
  if (!here) {
    d.solo = true;
    if (d.since !== undefined) delete d.since; // die Figur ging vom Vorfeld weg: Kommt sie wieder, geht es weiter
    return;
  }
  delete d.solo;
  apron(s, world, d, cmd, events);
}

/**
 * Wird es Abend, bevor er die Figur begrüßt hat, rollt er sich ein (gleich gespeichert), der Ballon schläft mit; nicht,
 * solange sie fliegt oder am Vorfeld ist (`there`: Dann begrüßt er sie gleich, `bereit` schläft am Abend nicht ein);
 * liefert, ob er schläft
 */
function evening(s: Heralded, d: Walker, saved: Punkt, events: Events, there: boolean): boolean {
  if (s.late && saved.stage === 'faellig' && !saved.schlaeft && !s.ride && !there) {
    s.packs = withPunkt(s.packs, { stage: 'faellig', schlaeft: true });
    events.push({ type: 'herald', what: 'nap', id: PUNKT, x: d.x, y: d.y, persist: true });
  }
  const nap = !!punktOf(s.packs)?.schlaeft;
  if (nap) d.nap = true;
  else delete d.nap;
  return nap;
}

/**
 * Beim Einschlafen in einem Bett: Kann er kommen, wird er fällig (am Abend schlafend; das Bild lässt die fünf Pünktchen
 * neben dem Bett aufleuchten, `appear` gleich gespeichert); ist er schon fällig oder bereit, merkt er dieses Bett
 * (`bett` überschrieben, morgens steht der Ballon dort), am Abend schläft er. Bis zum Aufwachen ist er kein Wesen
 */
function sleepIn(s: Heralded, world: World, d: Walker | undefined, events: Events) {
  const realm = world.realm(s.player.x, s.player.y);
  const saved = punktOf(s.packs);
  if (saved?.stage === 'offen' || (!saved && !punktWanted(s))) return;
  const spot = seatAt(world, realm);
  if (!spot) return; // in einem Bett ohne Platz für den Ballon: alles bleibt, wie es war
  if (d) remove(s);
  const punkt: Punkt = { stage: saved?.stage ?? 'faellig', ...((s.late || saved?.schlaeft) && { schlaeft: true }) };
  s.packs = withBallonAt(withPunktBett(withPunkt(s.packs, punkt), realm), false);
  events.push({ type: 'herald', what: saved ? 'nap' : 'appear', id: PUNKT, x: spot[0], y: spot[1], persist: true });
}

/**
 * Nach dem Aufwachen oder Laden: Er sitzt am Anfang der Plattenreihe (`rowAt`, Feld `ROW`), sonst auf dem nächsten
 * freien Feld daneben, das man vom Vorfeld zu Fuß erreicht (`reachNear`), nie neben dem Landeplatz des Ballons; zum Tor
 * gewandt. Schlafend, seit dem Abend
 */
function sitDown(s: Heralded, world: World): Walker | undefined {
  const row = rowAt(world);
  const door = world.gates.get(GATE);
  if (!door || !row.length) return undefined;
  const land = landAt(world);
  const ok = (x: number, y: number) => fits(world, x, y) && (!land || cheb({ x, y }, { x: land[0], y: land[1] }) > 1);
  const spot = reachNear(s, world, row[ROW]!, ok);
  if (!spot) return undefined;
  const d = punktAt(spot, door.mid);
  if (punktOf(s.packs)?.schlaeft) d.nap = true;
  s.animals.push(d);
  return d;
}

/**
 * Am Vorfeld des Lavators (die Figur ist da, er ist wach): Beim ersten Mal begrüßt er sie (`arrive`, Stufe `bereit`,
 * gleich gespeichert). Dann klopft er dreimal (`TAP_GAP`), danach legt sich je `PLATE_GAP` Takte eine Platte, von vorn
 * bis an die Torplatte (gespeichert `platten`, die letzte gleich). Seine Uhr dafür ist `since` (nicht gespeichert, ohne
 * sie neu gestellt): Liegen schon Platten, geht es ohne neues Klopfen mit der nächsten weiter. Liegt die ganze Reihe,
 * hüpft er voraus (`lead`)
 */
function apron(s: Heralded, world: World, d: Walker, cmd: Cmd, events: Events) {
  const row = rowAt(world);
  const laid = plattenOf(s.packs);
  const door = world.gates.get(GATE)!; // ohne Lavator gibt es keine Reihe und kein Vorfeld
  if (punktOf(s.packs)?.stage === 'faellig') {
    s.packs = withPunkt(s.packs, { stage: 'bereit' });
    d.dir = dirTo(s.player.x - d.x, s.player.y - d.y);
    d.rest = 0;
    events.push({ type: 'herald', what: 'arrive', id: PUNKT, x: d.x, y: d.y, persist: true });
  }
  // schon gelegte Platten zählen mit: Es geht mit der nächsten weiter, ohne erneut zu klopfen
  d.since ??= laid ? s.tick - (TAPS * TAP_GAP + (laid - 1) * PLATE_GAP) - 1 : s.tick;
  if (cmd !== 'tick') return;
  if (laid >= ROW) return lead(s, world, d, row, door.mid, events);
  const t = s.tick - d.since;
  if (t >= 0 && t < TAPS * TAP_GAP && t % TAP_GAP === 0) {
    d.dir = dirTo(door.mid[0] - d.x, door.mid[1] - d.y);
    events.push({ type: 'herald', what: 'tap', id: PUNKT, x: d.x, y: d.y, n: t / TAP_GAP });
    return;
  }
  const want = Math.min(ROW, Math.floor((t - TAPS * TAP_GAP) / PLATE_GAP) + 1);
  if (want <= laid) return;
  s.packs = withPlatten(s.packs, want);
  const [x, y] = row[ROW - want]!;
  d.dir = dirTo(door.mid[0] - d.x, door.mid[1] - d.y); // er schaut zu, wie die Reihe wächst
  events.push({ type: 'herald', what: 'plate', id: PUNKT, x, y, n: want, ...(want === ROW && { persist: true }) });
}

/**
 * Die Reihe liegt: Er hüpft voraus, Platte für Platte zum Tor bis auf die letzte neben der Torplatte (`rowAt`, Feld 0),
 * und wartet auf jeder, bis die Figur höchstens `LEAD_NEAR` Felder weg ist (mindestens `HOP_GAP` Takte zwischen zwei
 * Hüpfern, seine Uhr dafür ist `rest`); jeder Hüpfer ein leises „tschipp“ (`call`). Steht dort jemand, hüpft er auf die
 * nächste freie Platte davor. Ist er neben der Reihe (die Figur tauschte mit ihm den Platz), hüpft er zurück auf die
 * nächste Platte. Am Ende sitzt er neben der Torplatte und schaut zum Tor
 */
function lead(s: Heralded, world: World, d: Walker, row: readonly Point[], gate: Point, events: Events) {
  d.rest = Math.max(0, Math.min(d.rest, HOP_GAP) - 1);
  const at = row.findIndex(([x, y]) => x === d.x && y === d.y);
  if (at === 0 || d.rest > 0 || cheb(d, s.player) > LEAD_NEAR) {
    if (at === 0) d.dir = dirTo(gate[0] - d.x, gate[1] - d.y);
    return;
  }
  const near = row.reduce(
    (b, p, i) => (cheb(d, { x: p[0], y: p[1] }) < cheb(d, { x: row[b]![0], y: row[b]![1] }) ? i : b),
    0,
  );
  const from = at < 0 ? Math.min(ROW, near + 1) : at;
  const free = (i: number) => fits(world, ...row[i]!) && !occupied(s, row[i]![0], row[i]![1], PUNKT);
  let i = from - 1;
  while (i > 0 && !free(i)) i--;
  if (i < 0 || !free(i)) return;
  [d.x, d.y] = row[i]!;
  d.dir = dirTo(gate[0] - d.x, gate[1] - d.y);
  d.rest = HOP_GAP;
  events.push({ type: 'herald', what: 'call', id: PUNKT, x: d.x, y: d.y });
}

/**
 * Vor dem Schritt der Figur (`HeraldRules.meet`): In Pünktchen gelaufen (oder ihn angetippt, höchstens zwei Felder
 * weg): Schläft er seit dem Abend, schnarcht er (`snore`); sonst ein leises „tschipp“ (`call`). Die Figur bleibt
 * stehen; ist er bereit, tauscht er beim Hineinlaufen dagegen den Platz mit ihr (er steht nie im Weg). Begrüßt
 * (`bereit`) wird sie schon, sobald sie ans Vorfeld kommt (`apron`), noch bevor sie ihn erreicht. Sonst nichts (false)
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
  d.rest = HOP_GAP; // er hüpft danach nicht gleich weiter
  if (saved.schlaeft) {
    events.push({ type: 'herald', what: 'snore', id: PUNKT, x: d.x, y: d.y });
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

/**
 * Tagsüber nach dem Öffnen (Nachtrag zu #96, Entscheidung 2 „warmer Stein am Lava-Bett“): Ist das Lavator mit ihm
 * aufgegangen (`packs.lava.punkt` Stufe `offen`), sitzt Pünktchen auf seinem warmen Stein links neben dem
 * Kachelofen-Bett (nur Bild, mitwachsen-puenktchen-look.ts; kein Wesen, also führt und folgt er nie). Läuft die Figur
 * in den Stein, antwortet er freundlich: seine fünf Töne aufwärts, die Punkte leuchten nacheinander auf (Ereignis
 * `punkt`); die Figur bleibt stehen. Höchstens alle `KOMM_FOR` Takte, solange die Antwort noch läuft, bleibt es still
 */
export const punktHome = (packs: Readonly<Record<string, unknown>>): boolean => punktOf(packs)?.stage === 'offen';

/** Takt der letzten Antwort am warmen Stein (nicht gespeichert; nur das Bild fragt ihn, `greetedAt`) */
let greeted: number | undefined;
/** Seit wann (Takt) antwortet Pünktchen am warmen Stein? undefined: nie oder in einem anderen Spiel (Takt danach) */
export const greetedAt = (tick: number): number | undefined =>
  greeted !== undefined && greeted <= tick ? greeted : undefined;

/** Er antwortet (Ereignis `punkt`, seine fünf Töne), höchstens alle `KOMM_FOR` Takte; sonst bleibt es still */
function answer(
  tick: number,
  x: number,
  y: number,
  events: { push(e: { type: 'punkt'; x: number; y: number }): unknown },
) {
  const at = greetedAt(tick);
  if (at !== undefined && tick - at < KOMM_FOR) return;
  greeted = tick;
  events.push({ type: 'punkt', x, y });
}

/**
 * Wartet er an der wachen Ofenklappe der Glutküche (`punktAnDerKlappe`, #255 X4e), ist sein warmer Stein leer: Dann
 * antwortet dort niemand (Review X4e), der Stein ist nur ein Stein (false, die Figur stößt an wie sonst)
 */
export const punktBump: WorldRules['bump'] = (s, c, x, y, events) => {
  if (c.deco !== 'warmstone' || c.biome !== 'lava' || !punktHome(s.packs)) return false;
  if (punktAnDerKlappe(s.packs, s.age)) return false;
  answer(s.tick, x, y, events);
  return true;
};

/**
 * An der wachen Ofenklappe (#255 X4e, Review): Läuft die Figur in Pünktchen auf seiner Platte (`punktSitz`), antwortet er
 * wie am warmen Stein (Ereignis `punkt`, dieselben fünf Töne, höchstens alle `KOMM_FOR` Takte) und sie bleibt stehen,
 * Blick zu ihm. Nur solange er dort wartet; ein Antippen läuft nie (er ist kein Wesen, nur Bild)
 */
export function punktKlappeMeet(s: Heralded, world: World, cmd: Pick<MoveCmd, 'dir' | 'tap'>, events: Events): boolean {
  if (cmd.tap || !punktAnDerKlappe(s.packs, s.age)) return false;
  const seat = punktSitz(world.insides?.get('glutkueche'));
  const [dx, dy] = DIRS[cmd.dir];
  if (!seat || seat[0] !== s.player.x + dx || seat[1] !== s.player.y + dy) return false;
  s.player.dir = cmd.dir;
  answer(s.tick, seat[0], seat[1], events);
  return true;
}

/** Pünktchens Regeln für `step` (`WorldRules.herald`) */
export const PUNKT_RULES: HeraldRules = {
  step: punktStep,
  meet: (s, world, cmd, events) => punktKlappeMeet(s, world, cmd, events) || punktMeet(s, world, cmd, events),
};
