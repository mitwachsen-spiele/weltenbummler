// Glitzi kommt – rein, ohne DOM: der Bote der Wolkenwelt im Welt-Paket der Wolkenwelt (`WorldRules.herald`,
// mitwachsen-herald.ts), Lieferung 3 des Plans docs/games/wolkenwelt.md (Teil A „Nach dem Schlafen passiert etwas“,
// „Sonderfälle“). Kann er kommen (Wolkentor zu, sein Schlüssel im Spiel: nach der Höhlenwelt, nur mit dem Schalter
// `WOLKEN_LIVE`) und hat das Kind in allen Gegenden, die es erreicht, jede Art getroffen (`allMet`, „getroffen genügt“),
// wird er beim nächsten Einschlafen in irgendeinem Bett fällig: gespeichert `packs.fahrt.wolken = { stage: 'faellig' }`
// und das Bett `packs.wolken.bett` (mitwachsen-wolken-save.ts); eine Sternschnuppe zieht auf den Platz neben dem Bett
// (`appear`). Schläft das Kind zur „ins Bett“-Zeit ein (`late`), kommt er schlafend (`schlaeft`) und wacht erst am
// nächsten echten Spieltag auf (`wakeRides` als Haken `dawn`). Beim Aufwachen liegt er eingerollt auf seinem Wolkenkissen
// am Platz des Gasts neben dem Bett der Gegend, in der die Figur ist (`GUEST`, besetzt: das nächste freie Feld),
// und schnarcht Glitzerwölkchen. Läuft die Figur in ihn hinein oder tippt ihn an, niest er Glitzer, wacht auf und
// trillert (`wake`, Stufe `bereit`, gleich gespeichert, goldener Sattel); schläft er seit dem Abend, schnarcht er nur.
// Wach flattert er der Figur zu Fuß hinterher, höchstens `FOLLOW` Felder hinter ihr, über Brücken, durch offene Tore
// und Gänge (Ausnahme von der Weltgrenze, nur für ihn); auf einer Torplatte, einem Gleis oder einer Plattform bleibt er
// nie stehen (darüber hinweg flattert er nur); ist sie weiter als
// `LOST` Felder weg oder findet er keinen Weg (etwa nach einer Reise mit der Plattform), ist er gleich wieder neben ihr.
// Wartet sie, pustet er etwa alle 20 s einen leisen Glitzerpuff (`call`). Läuft sie in den wachen Glitzi, tauscht er den
// Platz mit ihr: Er steht nie im Weg. Schläft das Kind woanders ein, liegt er beim Aufwachen an diesem Bett (`bett` wird
// überschrieben), solange das Tor zu ist. Nach dem Laden liegt er wieder am Bett der Gegend der Figur. Gespeichert wird
// nie, wo er steht. Das Glitzerfeuer am Wolkentor regelt mitwachsen-glitzer.ts; Flug und Pendel kommen mit Lieferung 4.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi kommt)

import { DIRS } from '../../../../lib/games/front';
import { animalId, keyInPlay, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import type { RideId } from '../../../../data/games/mitwachsen-rides';
import { PACE, allMet } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import { dirTo, freeNear, occupied } from '../../mitwachsen-free';
import type { MoveCmd } from '../../mitwachsen-rider';
import { TAP_REACH } from '../../mitwachsen-ride-kit';
import { rank, rideOf, withRide, type RideEntry } from '../../mitwachsen-ride-save';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { bettOf, withBett } from './mitwachsen-wolken-save';

/** Glitzi unter den Wesen: ein Gast aus der Wolkenwelt (wie Tok `hoehle:tok`) */
export const DRACHE = animalId('wolken', 'drache');
/** Sein Eintrag im Spielstand der Fahrzeuge (`packs.fahrt.wolken`): als Fahrzeug fliegt er erst ab Lieferung 4 */
export const RIDE: RideId = 'wolken';
/** So weit (Felder, Schachbrett) bleibt er hinter der Figur, wenn er ihr folgt */
export const FOLLOW = 3;
/** Weiter weg (oder ohne Weg zu ihr): Er ist gleich wieder neben ihr */
export const LOST = 10;
/** Wartet die Figur, pustet er höchstens so oft einen leisen Glitzerpuff (20 s) */
export const PUFF_EVERY = 200;
/** So nah am Bett (Felder, Schachbrett) liegt sein Wolkenkissen höchstens */
export const BEDSIDE = 4;
/**
 * Platz des Gasts am Bett, relativ zum Bett (im Raster der Karte wie `HOMES`): rechts daneben, ein Feld nach hinten, auf
 * der anderen Seite als der Futtertrog (links vorn); gleich für jedes Bett. Eigene Angabe im Paket statt eines Felds in
 * `HOMES`, damit die Welt des Kindes ohne Schalter bleibt, wie sie war (Fingerabdruck der Betten)
 */
export const GUEST: Point = [3, -1];

type Walker = Heralded['animals'][number];
type Cmd = 'move' | 'action' | 'tick';
const STEPS = Object.values(DIRS);
const key = (x: number, y: number) => `${x},${y}`;
const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/**
 * Kann Glitzi kommen? Das Wolkentor ist zu, sein Schlüssel im Spiel (`keyInPlay`: nach der Höhlenwelt, nur mit dem
 * Schalter) und jede Art der erreichten Gegenden getroffen (`allMet`). Fällig wird er erst beim nächsten Einschlafen
 */
export const dracheWanted = (s: Pick<Heralded, 'openGates' | 'met'>): boolean =>
  !s.openGates.includes('wolken') && keyInPlay('wolken', s.openGates) && allMet(s);

/** Sein Eintrag (undefined: noch nicht da; ab `offen` ist er durch das Tor geflogen) */
export const dracheOf = (packs: Readonly<Record<string, unknown>>): RideEntry | undefined => rideOf(packs)[RIDE];

/** Liegt er schlafend auf dem Kissen? Bis man ihn weckt (`faellig`), seit dem Abend (`schlaeft`) und im Schlaf der Figur */
const napping = (s: Pick<Heralded, 'sleeping'>, e: RideEntry) => s.sleeping || e.stage === 'faellig' || !!e.schlaeft;

/** Darf er auf diesem Feld stehen? Nie auf einer Torplatte, einem Gleis oder einer Plattform */
const fits = (world: World, x: number, y: number) => {
  const c = world.cell(x, y);
  return !c.plate && !c.rail && !c.portal;
};

/**
 * Sein Wolkenkissen am Bett der Gegend `realm`: der Platz des Gasts (`GUEST`, rechts neben dem Bett), sonst das
 * nächste freie Feld höchstens `BEDSIDE` Felder vom Bett in derselben Gegend, nicht auf einem Platz zum Aufwachen; null,
 * wenn dort keins frei ist
 */
export function guestSpot(s: Heralded, world: World, realm: RegionId): Point | null {
  const { bed, wake } = world.homes[realm];
  const guest: Point = [bed[0] + GUEST[0], bed[1] + GUEST[1]];
  const waking = new Set(wake.map(([x, y]) => key(x, y)));
  const ok = (x: number, y: number) =>
    cheb({ x, y }, { x: bed[0], y: bed[1] }) <= BEDSIDE &&
    world.realm(x, y) === realm &&
    !waking.has(key(x, y)) &&
    world.cell(x, y).deco !== 'bed' &&
    fits(world, x, y);
  return freeNear(s, world, guest, ok, DRACHE);
}

/** Glitzi als Wesen auf (x, y), zum Bett gewandt */
const dracheAt = ([x, y]: Point, to: Point): Walker => ({
  id: DRACHE,
  species: 'drache',
  x,
  y,
  dir: dirTo(to[0] - x, to[1] - y),
  mode: 'herald',
  home: { kind: 'region', region: 'wolken' },
  realm: 'wolken',
  spawn: [x, y],
  rest: PUFF_EVERY,
});

/** Ihn aus der Welt nehmen (das Tor ist offen oder sein Schlüssel nicht mehr im Spiel) */
const remove = (s: Heralded) => void (s.animals = s.animals.filter((a) => a.id !== DRACHE));

/**
 * Nach jedem Befehl (`HeraldRules.step`): beim Einschlafen fällig werden bzw. ans neue Bett ziehen, nach dem Aufwachen
 * (und nach dem Laden) am Bett liegen, aufwachen, wenn der Spielstand es sagt, wach der Figur folgen und warten. Solange
 * das Glitzerfeuer läuft, regelt es ihn (mitwachsen-glitzer.ts)
 */
export function dracheStep(s: Heralded, world: World, cmd: Cmd, events: Events) {
  if (s.heave?.gate === 'wolken') return;
  const d = s.animals.find((a) => a.id === DRACHE);
  if (s.openGates.includes('wolken') || !keyInPlay('wolken', s.openGates)) return void (d && remove(s));
  if (events.some((e) => e.type === 'sleep')) return sleepIn(s, world, d, events);
  const saved = dracheOf(s.packs);
  if (!saved || rank(saved.stage) >= rank('offen')) return void (d && remove(s));
  if (!d) return void (!s.sleeping && lieDown(s, world, saved));
  if (d.nap && !napping(s, saved)) {
    delete d.nap; // morgens mit der Figur wach (er war schon geweckt) oder am neuen Spieltag
    d.rest = PUFF_EVERY;
    if (cheb(d, s.player) <= LOST) events.push({ type: 'herald', what: 'call', id: DRACHE, x: d.x, y: d.y });
  } else if (!d.nap && napping(s, saved)) d.nap = true;
  if (cmd === 'tick' && !d.nap && !s.sleeping) follow(s, world, d, events);
}

/**
 * Beim Einschlafen in einem Bett: Kann er kommen, wird er fällig (am Abend schlafend), oder er zieht an dieses Bett
 * (`bett` überschrieben), solange das Tor zu ist; ist er schon da, legt er sich dort schlafen. Beim ersten Mal zieht
 * die Sternschnuppe auf seinen Platz (`appear`, gleich gespeichert)
 */
function sleepIn(s: Heralded, world: World, d: Walker | undefined, events: Events) {
  const saved = dracheOf(s.packs);
  if (saved ? rank(saved.stage) >= rank('offen') : !dracheWanted(s)) return;
  const realm = world.realm(s.player.x, s.player.y);
  const fresh = !saved;
  s.packs = withBett(
    withRide(s.packs, RIDE, saved?.stage ?? 'faellig', fresh && s.late ? true : saved?.schlaeft),
    realm,
  );
  const spot = guestSpot(s, world, realm);
  const bed = world.homes[realm].bed;
  if (d && spot) {
    [d.x, d.y] = spot;
    d.dir = dirTo(bed[0] - d.x, bed[1] - d.y);
    d.nap = true;
  } else if (d) remove(s); // kein Platz frei: Er liegt beim Aufwachen dort, wo dann Platz ist
  const [x, y] = spot ?? bed;
  events.push({ type: 'herald', what: fresh ? 'appear' : 'nap', id: DRACHE, x, y, persist: true });
}

/** Nach dem Aufwachen oder Laden: Er liegt am Bett der Gegend, in der die Figur ist (schlafend, bis man ihn weckt) */
function lieDown(s: Heralded, world: World, saved: RideEntry) {
  const realm = world.realm(s.player.x, s.player.y);
  const spot = guestSpot(s, world, realm) ?? guestSpot(s, world, bettOf(s.packs) ?? realm);
  if (!spot) return; // gleich noch einmal
  const d = dracheAt(spot, world.homes[world.realm(...spot)].bed);
  if (napping(s, saved)) d.nap = true;
  s.animals.push(d);
}

/**
 * Wach: Er flattert der Figur nach (ein Feld je `PACE.lead` Takte, auf dem kürzesten Weg zu einem Feld höchstens
 * `FOLLOW` Felder von ihr, auf dem er bleiben darf; über Gleis, Torplatte und Plattform flattert er nur hinweg, an ihr
 * selbst nie vorbei, durch ein Tier in einem engen Durchgang hindurch: Sie tauschen). Ist er da, schaut er sie an und
 * pustet höchstens alle `PUFF_EVERY` Takte einen Glitzerpuff. Gibt es nah bei ihr kein solches Feld oder nur auf einem
 * Umweg (sie steht mitten in einem Einschnitt oder auf einem Damm des Gleises), schwebt er so nah heran, wie es geht;
 * zu weit weg oder ohne Weg ist er gleich wieder
 * neben ihr
 */
function follow(s: Heralded, world: World, d: Walker, events: Events) {
  const gap = cheb(d, s.player);
  if (d.rest > 0) d.rest--;
  if (gap <= FOLLOW && fits(world, d.x, d.y)) {
    d.dir = dirTo(s.player.x - d.x, s.player.y - d.y);
    if (d.rest <= 0) {
      d.rest = PUFF_EVERY;
      events.push({ type: 'herald', what: 'call', id: DRACHE, x: d.x, y: d.y });
    }
    return;
  }
  if (s.tick % PACE.lead !== 0) return;
  if (gap > LOST) return catchUp(s, world, d);
  // zu einem Feld nah bei ihr, auf dem er bleiben darf; ist das ein Umweg (sie steht auf einem schmalen Damm, und die
  // Felder liegen vor ihr), schwebt er lieber gleich zu ihr
  const [rest, plain] = [fieldTo(s, world, true), fieldTo(s, world, false)];
  const [r, p] = [rest.get(key(d.x, d.y)), plain.get(key(d.x, d.y))];
  const field = r !== undefined && (p === undefined || r <= p + FOLLOW) ? rest : plain;
  const here = field.get(key(d.x, d.y));
  if (here === undefined) return void (gap > FOLLOW && catchUp(s, world, d));
  const closer = STEPS.map(([dx, dy]): Point => [d.x + dx, d.y + dy]).filter(([x, y]) => {
    const there = field.get(key(x, y));
    return there !== undefined && there < here && (x !== s.player.x || y !== s.player.y);
  });
  // lieber ein freies Feld; steht dort nur ein Tier (ein enger Durchgang), flattert er über es hinweg: Sie tauschen
  const next = closer.find(([x, y]) => !occupied(s, x, y, DRACHE)) ?? closer[0];
  if (next) hop(s, d, next);
}

/** Ein Schritt auf ein Nachbarfeld; steht dort ein Tier (ein enger Durchgang), flattert er über es hinweg: Sie tauschen */
function hop(s: Heralded, d: Walker, [x, y]: Point) {
  const other = s.animals.find((a) => a.id !== DRACHE && a.x === x && a.y === y);
  if (other) [other.x, other.y] = [d.x, d.y];
  d.dir = dirTo(x - d.x, y - d.y);
  [d.x, d.y] = [x, y];
}

/**
 * Schritte bis zum Ziel von jedem Feld höchstens `LOST` + 2 Felder um die Figur (Breitensuche rückwärts über Felder, auf
 * die er treten darf: Stufen wie zu Fuß, offene Tore und Gänge, jede Gegend, auch über Gleis und Platte hinweg). Ziel
 * mit `rest`: jedes freie Feld nah bei ihr (`near`), auf dem er bleiben darf (an ihr vorbei geht es nie); sonst sie
 * selbst
 */
function fieldTo(s: Heralded, world: World, rest: boolean): Map<string, number> {
  const { x: px, y: py } = s.player;
  const ok = (x: number, y: number) =>
    fits(world, x, y) && standHeight(world, s.openGates, x, y) !== null && !occupied(s, x, y, DRACHE);
  const goals = rest ? [...near(s, world)].filter(([x, y]) => ok(x, y)) : [[px, py] as const];
  const field = new Map<string, number>(goals.map(([x, y]) => [key(x, y), 0]));
  const queue: Point[] = [...goals];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    const n = field.get(key(x, y))!;
    for (const [dx, dy] of STEPS) {
      const [nx, ny] = [x + dx, y + dy];
      if (field.has(key(nx, ny)) || (rest && nx === px && ny === py)) continue;
      if (Math.max(Math.abs(nx - px), Math.abs(ny - py)) > LOST + 2) continue;
      if (!canStep(world, s.openGates, nx, ny, x, y)) continue; // von dort hierher
      field.set(key(nx, ny), n + 1);
      queue.push([nx, ny]);
    }
  }
  return field;
}

/**
 * Felder nah bei der Figur: höchstens `FOLLOW` Felder (Schachbrett) und zu Fuß höchstens `FOLLOW` + 2 Schritte von ihr
 * (nicht hinter einer Wand oder einem Wasser, wo er von ihr abgeschnitten wäre), ohne ihr eigenes
 */
function near(s: Heralded, world: World): Point[] {
  const { x: px, y: py } = s.player;
  const steps = new Map<string, number>([[key(px, py), 0]]);
  const queue: Point[] = [[px, py]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    const n = steps.get(key(x, y))!;
    if (n >= FOLLOW + 2) continue;
    for (const [dx, dy] of STEPS) {
      const [nx, ny] = [x + dx, y + dy];
      if (steps.has(key(nx, ny)) || Math.max(Math.abs(nx - px), Math.abs(ny - py)) > FOLLOW) continue;
      if (!canStep(world, s.openGates, x, y, nx, ny)) continue;
      steps.set(key(nx, ny), n + 1);
      queue.push([nx, ny]);
    }
  }
  return queue.slice(1);
}

/** Gleich wieder neben der Figur: ein freies Feld zwei bis `FOLLOW` Felder von ihr, in ihrer Gegend */
function catchUp(s: Heralded, world: World, d: Walker) {
  const realm = world.realm(s.player.x, s.player.y);
  const ok = (x: number, y: number) => {
    const gap = cheb({ x, y }, s.player);
    return gap >= 2 && gap <= FOLLOW && world.realm(x, y) === realm && fits(world, x, y);
  };
  const spot = freeNear(s, world, [s.player.x, s.player.y], ok, DRACHE);
  if (!spot) return;
  [d.x, d.y] = spot;
  d.dir = dirTo(s.player.x - d.x, s.player.y - d.y);
}

/**
 * Vor dem Schritt der Figur (`HeraldRules.meet`): In den schlafenden Glitzi gelaufen (oder ihn angetippt, höchstens
 * `TAP_REACH` Felder weg): Ist er fällig, niest er Glitzer und wacht auf (`wake`, Stufe `bereit`, gleich gespeichert);
 * schläft er seit dem Abend, schnarcht er nur (`snore`); die Figur bleibt stehen. In den wachen gelaufen: Er tauscht den
 * Platz mit ihr und trillert (`call`), sie geht weiter. Sonst nichts (false)
 */
export function dracheMeet(s: Heralded, world: World, cmd: Pick<MoveCmd, 'dir' | 'tap' | 'who'>, events: Events) {
  if (cmd.tap && cmd.who !== DRACHE) return false;
  const d = s.animals.find((a) => a.id === DRACHE);
  const saved = dracheOf(s.packs);
  if (cmd.tap && (!d || cheb(d, s.player) > TAP_REACH)) return true; // zu weit weg: nichts
  const [dx, dy] = DIRS[cmd.dir];
  const [tx, ty] = [s.player.x + dx, s.player.y + dy];
  if (!d || !saved || (!cmd.tap && (d.x !== tx || d.y !== ty))) return false;
  if (!d.nap) {
    if (cmd.tap || !canStep(world, s.openGates, tx, ty, s.player.x, s.player.y)) return false; // singt (Kern)
    [d.x, d.y] = [s.player.x, s.player.y]; // Platz tauschen: Er steht nie im Weg
    d.dir = dirTo(-dx, -dy);
    events.push({ type: 'herald', what: 'call', id: DRACHE, x: d.x, y: d.y });
    return false; // die Figur geht auf sein Feld
  }
  s.player.dir = cmd.tap ? dirTo(d.x - s.player.x, d.y - s.player.y) : cmd.dir;
  if (saved.stage !== 'faellig' || saved.schlaeft) {
    events.push({ type: 'herald', what: 'snore', id: DRACHE, x: d.x, y: d.y });
    return true;
  }
  s.packs = withRide(s.packs, RIDE, 'bereit');
  delete d.nap;
  d.rest = PUFF_EVERY;
  events.push({ type: 'herald', what: 'wake', id: DRACHE, x: d.x, y: d.y, persist: true });
  return true;
}

/** Glitzis Regeln für `step` (`WorldRules.herald`) */
export const DRACHE_RULES: HeraldRules = { step: dracheStep, meet: dracheMeet };

/** Ist Glitzi wach und bereit fürs Glitzerfeuer (Stufe `bereit`, nicht seit dem Abend schlafend)? */
export const dracheReady = (packs: Readonly<Record<string, unknown>>): boolean => {
  const e = dracheOf(packs);
  return e?.stage === 'bereit' && !e.schlaeft;
};

/** Steht ein Feld frei für ihn (für das Glitzerfeuer: neben der Torplatte landen) */
export const freeFor = (s: Heralded, world: World, x: number, y: number) =>
  fits(world, x, y) && standHeight(world, s.openGates, x, y) !== null && !occupied(s, x, y, DRACHE);
