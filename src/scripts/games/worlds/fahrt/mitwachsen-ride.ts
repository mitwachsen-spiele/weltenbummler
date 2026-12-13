// Fahrregeln aller Fahrzeuge – rein, ohne DOM, allgemein: die Fahr-Engine im Paket der Fahrzeuge (`WorldRules.ride`).
// Sie kennt kein einzelnes Fahrzeug; was eines ausmacht (Eintrag in `RIDES`, Strecke, wann es erscheint), sagt das Paket
// seiner Welt (`WorldRules.vehicle`: der Schlitten aus der Eis-Welt, der Zug aus dem Paket der Bahn). Ein Fahrzeug
// pendelt auf seiner Strecke zwischen dem Halt in der Welt (`home`: im Kessel bzw. Bahnhof Fledermaus, bei Ausbau 1 der
// Prellbock in der Bucht) und dem Halt auf der Lichtung (`out`). Es erscheint, sobald die Welt es will (`ready`, dann
// gut 2 s; der Zug kommt mit Bau 1), und steht danach immer am Halt der Gegend, in der die Figur ist (`parked`); wo,
// wird nie gespeichert. Ein neuer Druck zum Fahrzeug oder Antippen steigt ein, ein gehaltener Pfeil stößt nur an; 2 s
// später geht es los, in diesen 2 s steigt ein Pfeil weg wieder aus. Gelenkt wird nie, jeder Druck unterwegs bekommt ein
// Winken. Vor Tieren auf der Strecke hält es, nach 1 s hüpfen sie beiseite; hindurch fährt es nie. Vor einem Tunnel
// kündigt es ihn an. Am Ziel steigt die Figur nach 1 s aus (wohin, darf das Fahrzeug vorschlagen: `Vehicle.exit`).
// Folgende Tiere fahren nie mit, sie warten am Halt. Fehlt ihm ein Paket (Ziel-Gegend, `Rider.dozing`), schläft es am
// Halt: schnarcht, steigt niemanden ein, bis es da ist. Eine Schleife (`RideRoute.loop`, die Grubenbahn in der Grotte)
// hat nur einen Halt: Sie fährt von ihm immer vorwärts herum und kommt dort wieder an, ohne Fest; so viele Runden, wie
// das Fahrzeug will (`Vehicle.laps`, höchstens `MAX_LAPS`; ohne: eine), immer zu Ende, zwischen den Runden ohne Halt.
// Ein Fahrzeug nur bergab (`RideSpec.slide`, der Rodelreifen) ist immer da und steht immer oben an `home`: Es fährt
// hinab ans Ende seiner Strecke, die Figur steigt aus, und es steht wieder oben. Ein Spielgerät zwischen zwei Halten
// derselben Welt (`RideSpec.ferry`, die Trage-Wölkchen) ist ebenso immer da, fährt hin und zurück und schwebt herbei,
// wenn die Figur am leeren Halt steht. Liegt ein Halt oben auf einer begehbaren Ebene (`RideRoute.deck`, der Seilzug
// auf die flache Krone des Riesenbaums, #161 Aufgabe B3), steigt die Figur dort auf die Ebene aus und geht oben nur über
// deren Felder (`deckMove`), bis sie oben wieder einsteigt; ein Halt antwortet nur auf der Ebene, auf der die Figur ist.
// Ein Fahrzeug nur bergab darf oben auf der Ebene eines anderen beginnen (`RideRoute.atop`, die Baumrutsche vom Rand der
// Krone, #168 Aufgabe C4): Oben steigt ein, wer auf seinen Sitz geht oder es antippt, jeder andere Schritt oben gehört
// dem Fahrzeug der Ebene.
// Tempo und Dauer einer Fahrt rechnet mitwachsen-ride-pace.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Der Schlitten“ und „Tok und die Bahn“, Fahren)

import { holdRamp } from '../../../../lib/games/hold-ramp';
import { emptyTicks, speedOf, stepAt } from './mitwachsen-ride-pace';
import { DIRS } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDE_PRELOAD, alwaysThere, type RideId } from '../../../../data/games/mitwachsen-rides';
import { dirTo, freeNear, occupied } from '../../mitwachsen-free';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import {
  ALIGHT,
  CHEER,
  COME,
  DEPART,
  DUE,
  JINGLE_EVERY,
  SHOO,
  SNORE_EVERY,
  TAP_REACH,
  cellOf,
  key,
  parked,
  rankOf,
  stopsOf,
  trotFrom,
  type Parked,
} from '../../mitwachsen-ride-kit';
import { rank, stageOf, withRide } from '../../mitwachsen-ride-save';
import {
  lapsIn,
  type End,
  type MoveCmd,
  type RideEngine,
  type RideEvents,
  type RideRoute,
  type RideRules,
  type Rider,
  type Vehicle,
} from '../../mitwachsen-rider';
import { canStep, standHeight, type World } from '../../mitwachsen-world';

const AHEAD = 2; // so viele Felder vor dem Sitz müssen frei sein (dort geht das Zugtier), wenn die Strecke nichts sagt
/** So viele Felder vor einem Tunnel kündigt es ihn an („Uh-uh“) */
export const WARN = 3;
const EPS = 1e-6;

type Ctx = { v: Vehicle; id: RideId; r: RideRoute };
type Walker = Rider['animals'][number];

const cheb = (ax: number, ay: number, bx: number, by: number) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
/**
 * Liegt der Halt `end` oben auf einer Ebene: auf der eigenen (`RideRoute.deck`, Halt `out`) oder auf der eines anderen
 * Fahrzeugs (`RideRoute.atop`, Halt `home`: die Baumrutsche)?
 */
const upper = (c: Ctx, end: End) => (!!c.r.deck && end === 'out') || (!!c.r.atop && end === 'home');
/** Die Ebene, auf der ein Halt dieses Fahrzeugs liegt (eigene oder die eines anderen), sonst undefined */
const deckOf = (c: Ctx) => c.r.deck ?? c.r.atop?.deck;
/** Steht die Figur oben auf der Ebene, auf der ein Halt dieses Fahrzeugs liegt (`Rider.deck`)? */
const onDeck = (c: Ctx, s: Rider) => !!s.deck && s.deck.ride === (c.r.atop ? c.r.atop.ride : c.id);
/** Liegt der Halt `end` auf der Ebene, auf der die Figur ist (ohne Ebene immer)? */
const level = (c: Ctx, s: Rider, end: End) => !deckOf(c) || upper(c, end) === onDeck(c, s);

const ev = (c: Ctx, what: RideEvent['what'], [x, y]: readonly [number, number], more: Partial<RideEvent> = {}) =>
  ({ type: 'ride', what, id: c.id, x, y, ...more }) as RideEvent;

/**
 * Darf ein Tier hierhin beiseite hüpfen (oder die Figur aussteigen)? Nicht auf die Strecke, nicht an einen Halt, nicht
 * auf eine Plattform, in derselben Gegend
 */
function aside(c: Ctx, world: World, from: Point) {
  const at = stopsOf(c.r);
  const realm = world.realm(...from);
  return (x: number, y: number) =>
    !c.r.on.has(key(x, y)) &&
    !at.home.cells.has(key(x, y)) &&
    !at.out.cells.has(key(x, y)) &&
    !world.cell(x, y).portal &&
    world.realm(x, y) === realm;
}

/** Ein Tier hüpft beiseite (`shoo`); false, wenn ringsum nichts frei ist (dann gleich noch einmal) */
function hop(c: Ctx, s: Rider, world: World, a: Walker, events: RideEvents): boolean {
  const spot = freeNear(s, world, [a.x, a.y], aside(c, world, [a.x, a.y]), a.id);
  if (!spot) return false;
  [a.x, a.y] = spot;
  a.dir = dirTo(s.player.x - a.x, s.player.y - a.y);
  events.push(ev(c, 'shoo', spot, { who: a.id }));
  return true;
}

/** Sicherheitsnetz am Halt: Steht ein Tier auf Sitz, Zugtier, Wagen oder Laternenpfahl, hüpft es beiseite */
function clear(c: Ctx, s: Rider, world: World, at: Parked, events: RideEvents) {
  for (const a of s.animals) if (at.cells.has(key(a.x, a.y))) hop(c, s, world, a, events);
}

/** Fällig und Erscheinen: Will die Welt es (`ready`), erscheint es `DUE` Takte später an seinem Halt `home` */
function due(c: Ctx, s: Rider, world: World, events: RideEvents) {
  if (!c.v.ready?.(s, world)) {
    s.rideDue = -1; // geht die Figur weg, beginnt es von vorn
    return;
  }
  if (s.rideDue < 0) s.rideDue = s.tick + DUE;
  if (s.tick < s.rideDue) return;
  const at = stopsOf(c.r).home;
  s.packs = withRide(s.packs, c.id, 'bereit');
  s.rideDue = s.tick + COME; // dann ist es herbeigetrabt
  events.push(ev(c, 'appear', at.seat, { from: trotFrom(c.r, world, at.seat), persist: true }));
  clear(c, s, world, at, events);
}

/** Erste Heimfahrt eines Fahrzeugs, das erst danach auf der Lichtung hält (Schlitten, `spec.out` `'fest'`; nie eine Schleife) */
const firstHome = (c: Ctx, s: Rider) => stageOf(s.packs, c.id) === 'bereit' && c.v.spec.out === 'fest';

/**
 * So viele Runden fährt eine Rundfahrt jetzt (`Ride.laps`): wie das Fahrzeug will (Zahlensteine), 1 bis `MAX_LAPS`,
 * immer zu Ende; leer bei einer Runde und bei Fahrzeugen ohne Schleife
 */
function lapsFor(c: Ctx, s: Rider, world: World): { laps?: number } {
  const laps = c.r.loop ? lapsIn(c.v.laps?.(s, world)) : 1;
  return laps > 1 ? { laps } : {};
}

/** Kommen nach dieser Runde noch welche? */
const moreLaps = (ride: Ride) => (ride.laps ?? 1) > 1;

/**
 * Rundfahrt: Ist die Runde um und kommen noch welche, geht es ohne Halt in die nächste (das letzte Feld der Strecke
 * ist wieder das erste); Ereignis `lap`
 */
function nextLap(c: Ctx, s: Rider, ride: Ride, len: number, events: RideEvents) {
  if (!moreLaps(ride) || ride.pos < len) return;
  ride.laps!--;
  ride.pos = 0;
  events.push(ev(c, 'lap', [s.player.x, s.player.y]));
}

/**
 * Einsteigen: Die Figur setzt sich, folgende Tiere setzen sich auf die Warteplätze des Halts; dort warten sie, bis die
 * Figur wieder nah ist (`bench`) oder schläft. Gefahren wird zum Halt gegenüber, außer das Fahrzeug will von hier weiter
 * (`Vehicle.onward`, der Zug nach dem Hau-ruck aus der Bucht in die Höhle): dann ab dessen Fortschritt, mit echtem Start
 * (`Ride.from`), die Figur schaut in die neue Fahrtrichtung
 */
function board(c: Ctx, s: Rider, world: World, at: Parked, events: RideEvents) {
  clear(c, s, world, at, events);
  const len = c.r.path.length - 1;
  const loop = !!c.r.loop; // eine Schleife fährt immer vorwärts herum, von ihrem einen Halt zu ihm zurück (`home`)
  const on = loop ? undefined : c.v.onward?.(s, world, at.end);
  const to: End = loop ? 'home' : (on?.to ?? (at.end === 'home' ? 'out' : 'home'));
  const pos = on ? Math.min(len, Math.max(0, on.pos)) : 0;
  // sein Fest (`Vehicle.feast`; sonst die erste Heimfahrt eines Fahrzeugs, das erst danach auf der Lichtung hält:
  // Schlitten); eine Schleife hat keins
  const feast = !loop && to === 'out' && (c.v.feast?.(s, world) ?? firstHome(c, s));
  s.ride = {
    id: c.id,
    phase: 'seated',
    at: s.tick,
    pos,
    speed: speedOf(c.v.spec, c.r, pos),
    to,
    feast,
    jingleAt: s.tick,
    greeted: [],
    ...(on && { from: { end: at.end, pos } }),
    ...lapsFor(c, s, world),
  };
  const [ax, ay] = on ? at.pull : at.seat; // weiter: weg vom Nachbarfeld der Strecke, sonst darauf zu
  const [bx, by] = on ? at.seat : at.pull;
  s.player = { x: at.seat[0], y: at.seat[1], dir: dirTo(bx - ax, by - ay) };
  const seats = c.r.seats[at.end];
  for (const id of s.followers) {
    const a = s.animals.find((t) => t.id === id)!;
    a.mode = 'wait';
    a.bench = true; // reiht sich erst wieder ein, wenn die Figur nah ist (`BENCH` in mitwachsen-border.ts)
    const free = (x: number, y: number) => !occupied(s, x, y, id);
    const spot =
      seats.find((p) => free(...p)) ?? freeNear(s, world, seats.at(-1) ?? at.seat, aside(c, world, at.seat), id);
    if (spot) [a.x, a.y] = spot;
    a.dir = dirTo(at.seat[0] - a.x, at.seat[1] - a.y); // schaut zum Fahrzeug
    events.push({ type: 'wait', id, species: a.species });
  }
  s.followers = [];
  events.push(ev(c, 'board', at.seat));
}

/**
 * Sanft angestoßen (ein gehaltener Pfeil zum Fahrzeug): Es tutet, die Tür geht einladend auf; höchstens alle
 * `JINGLE_EVERY` Takte. Fahrzeuge, die von selbst erscheinen (Schlitten), merken es sich in `rideDue` (danach kommt
 * `come` nie mehr), die anderen (Zug) in `nudged`
 */
function nudge(c: Ctx, s: Rider, at: Parked, events: RideEvents) {
  const last = c.v.ready ? s.rideDue : s.nudged?.id === c.id ? s.nudged.at : -1;
  if (last >= 0 && s.tick - last < JINGLE_EVERY) return;
  if (c.v.ready) s.rideDue = s.tick;
  else s.nudged = { id: c.id, at: s.tick };
  events.push(ev(c, 'nudge', at.seat));
}

/**
 * Fährt es noch leer herbei (`Rider.fetching`, `call`: der Korb des Seilzugs von der anderen Ebene)? Bis es im Bild
 * angekommen ist, steigt niemand ein (Antippen und Hineinlaufen stoßen es nur an), sonst spränge das Bild
 */
const fetching = (c: Ctx, s: Rider) => s.fetching?.id === c.id && s.tick < s.fetching.until;

/** Gerade aus ihm ausgestiegen (`RideSpec.tapCalm`, Glitzi #73): Antippen stupst nur an, ein neuer Pfeil steigt ein */
const calm = (c: Ctx, s: Rider) =>
  !!c.v.spec.tapCalm && s.alighted?.id === c.id && s.tick - s.alighted.at < c.v.spec.tapCalm;

/**
 * Am Halt, ohne Fahrt: Zugtier schnaubt, Sitz (beim Zug jeder Wagen) steigt ein (neuer Druck, Antippen; Antippen nicht
 * gleich nach dem Aussteigen, `calm`) oder stößt an, Laternenpfahl ist eine Wand (`bump` wie an jeder Wand)
 */
function atStop(c: Ctx, s: Rider, world: World, at: Parked, cmd: MoveCmd, events: RideEvents): boolean {
  const p = s.player;
  if (cmd.tap) {
    if (cheb(p.x, p.y, ...at.seat) > TAP_REACH) return true; // Laufen per Antippen gibt es nicht
    if (calm(c, s) || fetching(c, s)) nudge(c, s, at, events);
    else board(c, s, world, at, events);
    return true;
  }
  const [tx, ty] = [p.x + DIRS[cmd.dir][0], p.y + DIRS[cmd.dir][1]];
  if (!at.cells.has(key(tx, ty))) return false;
  p.dir = cmd.dir;
  const seat = at.board.has(key(tx, ty));
  if (!seat && tx === at.pull[0] && ty === at.pull[1]) events.push(ev(c, 'snort', at.pull));
  else if (!seat)
    events.push({ type: 'bump' }); // Laternenpfahl
  else if (cmd.fresh && !fetching(c, s)) board(c, s, world, at, events);
  else nudge(c, s, at, events);
  return true;
}

/**
 * Ein Spielgerät zwischen zwei Halten (`RideSpec.ferry`, Trage-Wölkchen): Steht die Figur höchstens `TAP_REACH` Felder
 * vom leeren Halt (und näher an ihm), schwebt es leer hinüber: In den Regeln steht es sofort dort (`docked`, so sitzt das
 * Kind nie auf der falschen Seite fest), das Bild lässt es herbeischweben (`appear` mit `from`). Halte übereinander (der
 * Seilzug) kommen zur Ebene der Figur; einsteigen geht dort erst, wenn er im Bild angekommen ist (`fetching`). Liefert,
 * wo es steht
 */
function call(c: Ctx, s: Rider, at: Parked, events: RideEvents): Parked {
  const there = stopsOf(c.r)[at.end === 'home' ? 'out' : 'home'];
  const { x, y } = s.player;
  const far = cheb(x, y, ...there.seat);
  // Halte übereinander (`RideRoute.deck`, der Seilzug): Es kommt zur Ebene, auf der die Figur ist
  const away = c.r.deck ? level(c, s, at.end) : far >= cheb(x, y, ...at.seat);
  if (far > TAP_REACH || away) return at;
  s.docked = { ...s.docked, [c.id]: there.end };
  // übereinander fährt das Bild ihn leer herbei wie eine Fahrt (`emptyTicks`): bis dahin steigt niemand ein (`fetching`)
  if (c.r.deck) s.fetching = { id: c.id, until: s.tick + emptyTicks(c.v.spec, c.r) + 1 };
  events.push(ev(c, 'appear', there.seat, { from: at.seat }));
  return there;
}

/**
 * Schläft das Fahrzeug, weil ihm ein Paket fehlt (Fahr-Engine, Ziel-Gegend; `Rider.dozing`, mitwachsen-preload.ts) oder
 * weil es selbst schläft (`Vehicle.asleep`: der Glutballon des Ereignisses am Abend)?
 */
const dozes = (c: Ctx, s: Rider) => !!s.dozing?.includes(c.id) || !!c.v.asleep?.(s);

/**
 * Am Halt, solange es schläft (ein Paket lädt noch): Hineinlaufen oder Antippen steigt nicht ein, es schnarcht nur leise
 * (`snore`, höchstens alle `JINGLE_EVERY` Takte), die Figur bleibt stehen wie an jedem Fahrzeug; nichts ist zu, es
 * wacht auf, sobald das Paket da ist
 */
function doze(c: Ctx, s: Rider, at: Parked, cmd: MoveCmd, events: RideEvents): boolean {
  const p = s.player;
  const [tx, ty] = [p.x + DIRS[cmd.dir][0], p.y + DIRS[cmd.dir][1]];
  const reach = cmd.tap ? cheb(p.x, p.y, ...at.seat) <= TAP_REACH : at.cells.has(key(tx, ty));
  if (!reach) return !!cmd.tap; // Laufen per Antippen gibt es nicht
  if (!cmd.tap) p.dir = cmd.dir;
  const last = s.snored?.id === c.id ? s.snored.at : -1; // eigene Drossel: `nudged` öffnet im Bild die Tür
  if (last < 0 || s.tick - last >= JINGLE_EVERY) {
    s.snored = { id: c.id, at: s.tick };
    events.push(ev(c, 'snore', at.seat));
  }
  return true;
}

/**
 * Ein Pfeil im Fahrzeug: in den ersten 2 s weg vom Fahrzeug wieder aussteigen (am echten Start-Halt, `Ride.from`: aus der
 * Bucht wieder in die Bucht; oben auf einer Ebene auf eines ihrer Felder, `RideRoute.deck`), sonst winken (gedrosselt
 * bimmeln)
 */
function inside(c: Ctx, s: Rider, world: World, cmd: MoveCmd, events: RideEvents) {
  const ride = s.ride!;
  const p = s.player;
  const [tx, ty] = [p.x + DIRS[cmd.dir][0], p.y + DIRS[cmd.dir][1]];
  const start = ride.from?.end ?? (ride.to === 'out' ? 'home' : 'out');
  const at = stopsOf(c.r)[start];
  const off = upper(c, start)
    ? !!deckOf(c)?.cells.has(key(tx, ty))
    : !at.cells.has(key(tx, ty)) && canStep(world, s.openGates, p.x, p.y, tx, ty) && !occupied(s, tx, ty);
  if (ride.phase === 'seated' && off && !cmd.tap) {
    delete s.ride;
    s.player = { x: tx, y: ty, dir: cmd.dir };
    events.push(ev(c, 'leave', [tx, ty]));
    return;
  }
  const ring = s.tick - ride.jingleAt >= JINGLE_EVERY;
  if (ring) ride.jingleAt = s.tick;
  events.push(ev(c, 'wave', [p.x, p.y], ring ? { ring: true } : {}));
}

/**
 * Tiere, die auf den nächsten Feldern der Fahrt stehen (Felder `from` bis `to` des Fortschritts); ein Fahrzeug mit
 * Wagen (Zug) schaut kurz vor dem Ziel auch auf die Felder, die seine Wagen dort belegen werden (hinter dem letzten Sitz)
 */
function ahead(c: Ctx, s: Rider, ride: Ride, from: number, to: number): Walker[] {
  const out: Walker[] = [];
  for (let i = from; i <= to; i++) {
    const [x, y] = cellOf(c.r, ride, i);
    out.push(...s.animals.filter((a) => a.x === x && a.y === y && !a.aloft)); // wer fliegt (Glitzi), hält nichts auf
  }
  const len = c.r.path.length - 1;
  if (c.r.cars && len - from < (c.r.ahead ?? AHEAD)) {
    const cells = stopsOf(c.r)[ride.to].cells;
    out.push(...s.animals.filter((a) => cells.has(key(a.x, a.y)) && !out.includes(a)));
  }
  return out;
}

/** Bis zu welchem Feld vor ihm frei sein muss (`RideRoute.ahead`, sonst 2: dort geht das Zugtier) */
const reachOf = (c: Ctx, ride: Ride) =>
  Math.min(c.r.path.length - 1, Math.floor(ride.pos + ride.speed + EPS) + (c.r.ahead ?? AHEAD));

/**
 * Tunnel voraus: Ist eines der Felder `from` bis `to` (Fortschritt des Sitzes) `WARN` Felder vor dem ersten Feld eines
 * Tunnels (`RideRoute.dark`)? Dann kündigt es ihn dort an (nie hinter `here`, dem Feld, auf dem es gerade ist), je
 * Einfahrt einmal
 */
function tunnelAhead(c: Ctx, ride: Ride, from: number, to: number, here = from): Point | undefined {
  const dark = c.r.dark;
  const len = c.r.path.length - 1;
  if (!dark?.size) return undefined;
  for (let i = Math.max(0, from); i <= to; i++) {
    if (i + WARN > len) break;
    const [a, b] = [cellOf(c.r, ride, i + WARN - 1), cellOf(c.r, ride, i + WARN)];
    if (dark.has(key(...b)) && !dark.has(key(...a))) return cellOf(c.r, ride, Math.max(i, here));
  }
  return undefined;
}

/**
 * Unterwegs am Weg: Auf der Festfahrt winken die Tiere, und das Fahrzeug selbst schaut, woran es gerade vorbeifährt
 * (`Vehicle.pass`: das Topfboot an der Tierinsel); `was` der Fortschritt vor diesem Takt
 */
function passBy(c: Ctx, s: Rider, world: World, was: number, events: RideEvents) {
  if (s.ride!.feast) cheer(c, s, world, events, false);
  c.v.pass?.(s, world, was, events);
}

/** Ein Takt unterwegs: hält vor Tieren, sonst ein Stück weiter; Tunnel, Wechsel der Gegend, Winken am Weg, Ankunft */
function go(c: Ctx, s: Rider, world: World, events: RideEvents) {
  const ride = s.ride!;
  const len = c.r.path.length - 1;
  nextLap(c, s, ride, len, events);
  ride.before = ride.was; // für das Bild: der Takt davor (`Ride.before`, die glatte Uhr läuft ihm nach)
  ride.was = ride.pos; // für das Bild: von hier gleitet es bis zum neuen Fortschritt (`Ride.was`)
  const i = Math.floor(ride.pos + EPS);
  const [block] = c.r.air ? [] : ahead(c, s, ride, i + 1, reachOf(c, ride)); // ein Flug hält nie vor Tieren darunter
  if (block) {
    ride.phase = 'stop';
    ride.at = s.tick;
    events.push(ev(c, 'stop', [block.x, block.y], { who: block.id }));
    return;
  }
  const cap = ride.stopover === 'ahead' ? c.v.hold?.(s, world, events) : undefined;
  if (ride.stopover === 'ahead' && cap === undefined) ride.stopover = 'done';
  // wartet am Halt unterwegs (Zug: Tok versenkt den Prellbock; der Traktor auf der Baumscheibe, #147 Aufgabe 9)
  if (cap !== undefined && ride.pos >= cap - EPS) return void (ride.held = ride.pos);
  const goal = Math.min(len, cap ?? len);
  // beginnt die Fahrt mitten auf der Strecke (`Ride.from`), schaut der erste Schritt auch auf die Felder bis zum Start:
  // Liegt der Tunnel schon näher als `WARN`, kommt das „Uh-uh“ gleich
  const first = ride.from !== undefined && ride.pos === ride.from.pos;
  const v = stepAt(c.r, ride, len) * holdRamp(ride.pos, cap, ride.held, c.r.ease); // sanft am Halt unterwegs
  const was = ride.pos;
  ride.pos = goal - ride.pos - v < EPS ? goal : ride.pos + v;
  const warn = tunnelAhead(c, ride, first ? i + 1 - WARN : i + 1, Math.floor(ride.pos + EPS), i);
  if (warn) events.push(ev(c, 'tunnel', warn));
  const [x, y] = cellOf(c.r, ride, ride.pos);
  const p = s.player;
  const realm = world.realm(p.x, p.y);
  if (x !== p.x || y !== p.y) s.player = { x, y, dir: dirTo(x - p.x, y - p.y) };
  if (world.realm(x, y) !== realm) events.push({ type: 'realm', to: world.realm(x, y) });
  passBy(c, s, world, was, events);
  if (ride.pos < len || moreLaps(ride)) return; // es kommen noch Runden: im nächsten Takt weiter
  ride.phase = 'arrive';
  ride.at = s.tick;
  events.push(ev(c, 'arrive', [x, y]));
}

/**
 * Festfahrt: Tiere der Welt und Schneemänner in der Nähe winken, jedes einmal; beim Losfahren (`start`) auch alle Tiere
 * der Welt, die zu Hause auf ihrer Wiese stehen (sie liegt weiter weg als `CHEER`, sie winken dem Fahrzeug nach)
 */
function cheer(c: Ctx, s: Rider, world: World, events: RideEvents, start: boolean) {
  const ride = s.ride!;
  const { x, y } = s.player;
  const own = world.realm(...c.r.stops.home);
  const near = s.animals.filter(
    (a) => a.realm === own && ((start && a.mode === 'home') || cheb(a.x, a.y, x, y) <= CHEER),
  );
  for (const f of [...near.map((a) => ({ who: a.id, x: a.x, y: a.y })), ...(c.v.fans?.(s, world) ?? [])]) {
    if (ride.greeted.includes(f.who)) continue;
    ride.greeted.push(f.who);
    events.push(ev(c, 'cheer', [f.x, f.y], { who: f.who }));
  }
}

/**
 * Am Ziel: Die Figur steigt neben dem Halt aus (nie auf eine Torplatte), wo das Fahrzeug es will (`Vehicle.exit`, der
 * Zug: auf den Bahnsteig an der Tür, nie unter das Dach), sonst auf das nächste freie Feld; das Fahrzeug bleibt dort
 * (`docked`), wann sie ausstieg, merkt `alighted` (im Bild geht die Tür auf). Nach der ersten Heimfahrt das Fest (Stufe `fest`, gespeichert); danach, was das Paket des Fahrzeugs noch
 * will (`landed`; ändert es dabei den Spielstand, wird gleich gespeichert)
 */
function alight(c: Ctx, s: Rider, world: World, events: RideEvents) {
  const ride = s.ride!;
  const seat = stopsOf(c.r)[ride.to].seat;
  const spot = upper(c, ride.to) ? deckSpot(c, s, world, seat) : groundSpot(c, s, world, seat, ride.to);
  if (!spot) return; // gleich noch einmal
  if (upper(c, ride.to)) s.deck = { ride: c.id, z: c.r.deck!.z }; // oben auf der Ebene (der Seilzug: auf der Krone)
  delete s.ride;
  s.docked = { ...s.docked, [c.id]: ride.to };
  s.alighted = { id: c.id, at: s.tick }; // im Bild steht die Tür kurz offen, die Figur hüpft hindurch
  s.player = { x: spot[0], y: spot[1], dir: dirTo(seat[0] - spot[0], seat[1] - spot[1]) };
  const off = ev(c, 'alight', spot);
  events.push(off);
  if (ride.feast) {
    s.packs = withRide(s.packs, c.id, 'fest');
    events.push(ev(c, 'feast', spot, { persist: true }));
  }
  const packs = s.packs;
  c.v.landed?.(s, world, ride.to, events);
  if (s.packs !== packs) off.persist = true; // was das Paket des Fahrzeugs dabei merkt (Zug: `gefahren`), gleich speichern
}

/** Wo die Figur am Halt `to` am Boden aussteigt: wo das Fahrzeug es will (`Vehicle.exit`), sonst das nächste freie Feld */
function groundSpot(c: Ctx, s: Rider, world: World, seat: Point, to: End): Point | undefined {
  const h = standHeight(world, s.openGates, ...seat) ?? 1;
  const ok = aside(c, world, seat);
  const near = (x: number, y: number) =>
    ok(x, y) && !world.cell(x, y).plate && Math.abs((standHeight(world, s.openGates, x, y) ?? h) - h) <= 1;
  const fits = ([x, y]: Point) => near(x, y) && standHeight(world, s.openGates, x, y) !== null && !occupied(s, x, y);
  return c.v.exit?.(s, world, to).find(fits) ?? freeNear(s, world, seat, near) ?? undefined;
}

/**
 * Wo die Figur oben auf der Ebene aussteigt (`RideRoute.deck`): das erste Feld aus `Vehicle.exit`, das auf der Ebene
 * liegt, sonst ein Nachbarfeld des Sitzes auf ihr. Unten stört dort nichts (Tiere, Wurzeln und Stamm liegen darunter)
 */
function deckSpot(c: Ctx, s: Rider, world: World, seat: Point): Point | undefined {
  const on = ([x, y]: Point) => !!c.r.deck?.cells.has(key(x, y));
  const around = Object.values(DIRS).map(([dx, dy]): Point => [seat[0] + dx, seat[1] + dy]);
  return (c.v.exit?.(s, world, 'out') ?? []).find(on) ?? around.find(on);
}

/**
 * Oben auf der Ebene des Fahrzeugs (`RideRoute.deck`, der Seilzug auf die Krone): Ein Pfeil in den Korb am Halt oben
 * steigt ein (oder stößt an), Antippen des Korbs ebenso (`atStop`); sonst geht die Figur nur über die Felder der Ebene,
 * am Rand bleibt sie stehen (`bump`, wie an jeder Wand: nichts fällt). Tiere, Klangsteine, Handgriffe und Betten darunter
 * zählen hier oben nicht, gesungen wird nicht; was oben auf einem Feld liegt, sagt das Fahrzeug (`Vehicle.tread`: die
 * Äpfel der Krone, #161 Aufgabe B4). Immer erledigt (true)
 */
function deckMove(c: Ctx, s: Rider, world: World, at: Parked | undefined, cmd: MoveCmd, events: RideEvents): boolean {
  const p = s.player;
  const [tx, ty] = [p.x + DIRS[cmd.dir][0], p.y + DIRS[cmd.dir][1]];
  if (at?.end === 'out' && (cmd.tap || at.cells.has(key(tx, ty)))) return atStop(c, s, world, at, cmd, events);
  if (cmd.tap) return true; // Laufen per Antippen gibt es nicht
  if (c.r.deck?.cells.has(key(tx, ty))) {
    s.player = { x: tx, y: ty, dir: cmd.dir };
    // ein Handgriff dort (Äpfel in den Korb, `Vehicle.tread`) klingt statt des Schritts
    if (!c.v.tread?.(s, world, tx, ty, events)) events.push({ type: 'step', climb: 0 });
  } else {
    p.dir = cmd.dir;
    events.push({ type: 'bump' });
  }
  return true;
}

/**
 * Abfahrt: Was das Paket des Fahrzeugs dabei will (`Vehicle.depart`; der Zug: Bau 2 beginnt). Sagt es einen Halt
 * unterwegs an, merkt die Fahrt ihn (`stopover`); ändert es den Spielstand, wird gleich gespeichert und die Strecke neu
 * gerechnet (der Zug fährt dann bis in die Grotte): Das Tempo passt sich an, damit die Fahrt in `ticks` bleibt (aus der
 * Restlänge ab dem Fortschritt, bei dem sie steht: aus der Bucht ab dem Prellbock)
 */
function depart(c: Ctx, s: Rider, world: World, go: RideEvent, events: RideEvents) {
  const ride = s.ride!;
  const packs = s.packs;
  if (c.v.depart?.(s, world, ride.to, events)) ride.stopover = 'ahead';
  if (s.packs === packs) return;
  go.persist = true;
  const r = c.v.route(world, s);
  if (r) ride.speed = speedOf(c.v.spec, r, ride.pos);
}

/**
 * Ein Takt ohne Fahrt (hält vor einem Tier, angekommen): die Stände fürs Bild rücken trotzdem nach (`Ride.was`,
 * `Ride.before`), wie bei einem Schritt der Länge 0. So holt die glatte Uhr, die einen halben Takt hinterherläuft
 * (glide-clock.ts), den letzten Schritt ohne Sprung auf und steht dann still, statt beim Halten zurückzuspringen
 */
function still(ride: Ride) {
  ride.before = ride.was;
  ride.was = ride.pos;
}

/** Ein Takt mit Fahrt: abfahren, fahren, halten und Tiere verscheuchen, ankommen und aussteigen */
function drive(c: Ctx, s: Rider, world: World, events: RideEvents) {
  const ride = s.ride!;
  const since = s.tick - ride.at;
  if (ride.phase === 'seated') {
    if (since < DEPART) return;
    ride.phase = 'go';
    ride.at = s.tick;
    // oben eingestiegen (Seilzug hinunter, Baumrutsche): Mit der Abfahrt ist sie nicht mehr oben
    if (upper(c, ride.to === 'home' ? 'out' : 'home')) delete s.deck;
    const go = ev(c, 'go', [s.player.x, s.player.y]);
    events.push(go);
    depart(c, s, world, go, events);
    if (!ride.feast) return;
    events.push(ev(c, 'farewell', [s.player.x, s.player.y])); // der Bote winkt zum Abschied (Pinguin)
    cheer(c, s, world, events, true); // die Tiere auf der Wiese winken mit
    return;
  }
  if (ride.phase === 'arrive') {
    still(ride);
    if (since >= ALIGHT) alight(c, s, world, events);
    return;
  }
  if (ride.phase === 'stop') {
    if (since < SHOO) return still(ride);
    const i = Math.floor(ride.pos + EPS);
    const block = ahead(c, s, ride, i + 1, reachOf(c, ride));
    if (!block.every((a) => hop(c, s, world, a, events))) return still(ride); // nie hindurch: gleich noch einmal
    ride.phase = 'go';
    ride.at = s.tick;
  }
  go(c, s, world, events);
}

/**
 * Oben auf der Ebene eines anderen Fahrzeugs, auf der der Halt dieses liegt (`RideRoute.atop`, die Baumrutsche am Rand
 * der Krone): Ein Pfeil auf seinen Sitz steigt ein (oder stößt an), Antippen genau dieses Fahrzeugs ebenso (`atStop`);
 * jeder andere Schritt und jedes andere Antippen gehört dem Fahrzeug der Ebene (false: Es geht dort weiter)
 */
function atopMove(c: Ctx, s: Rider, world: World, at: Parked | undefined, cmd: MoveCmd, events: RideEvents): boolean {
  if (!at || !upper(c, at.end)) return false;
  const [tx, ty] = [s.player.x + DIRS[cmd.dir][0], s.player.y + DIRS[cmd.dir][1]];
  if (cmd.tap ? cmd.ride !== c.id : !at.cells.has(key(tx, ty))) return false;
  return atStop(c, s, world, at, cmd, events);
}

/**
 * Der Halt liegt auf der anderen Ebene als die Figur (der Korb des Seilzugs oben, sie unten; er kommt gleich, `call`):
 * Antippen tut nichts, in sein Feld läuft sie nicht (sie bleibt stehen), sonst geht es weiter wie immer. Liegt der Halt
 * oben auf der Ebene eines anderen Fahrzeugs (`RideRoute.atop`, das Startbrett der Baumrutsche), antwortet er unten
 * sanft, ohne Fahrt: Antippen genau dieses Fahrzeugs und Hineinlaufen stupsen an (`nudge`, ein Hüpfer und ein Herz)
 */
function offLevel(c: Ctx, at: Parked, s: Rider, cmd: MoveCmd, events: RideEvents): boolean {
  const [tx, ty] = [s.player.x + DIRS[cmd.dir][0], s.player.y + DIRS[cmd.dir][1]];
  if (!cmd.tap && !at.cells.has(key(tx, ty))) return false;
  if (!cmd.tap) s.player.dir = cmd.dir;
  if (c.r.atop && (!cmd.tap || cmd.ride === c.id)) events.push(ev(c, 'nudge', [s.player.x, s.player.y]));
  else if (!cmd.tap) events.push({ type: 'bump' });
  return true;
}

/**
 * Zu Fuß am Boden, nicht angetippt: Das Fahrzeug antwortet selbst, wo sein Halt nicht ist (`Vehicle.foot`, die Rinne
 * und das Laubkissen der Baumrutsche); true: Es hat geantwortet, die Figur bleibt stehen und schaut hin
 */
function afoot(c: Ctx, s: Rider, world: World, cmd: MoveCmd, events: RideEvents): boolean {
  const done = !cmd.tap && !!c.v.foot?.(s, world, s.player.x + DIRS[cmd.dir][0], s.player.y + DIRS[cmd.dir][1], events);
  if (done) s.player.dir = cmd.dir;
  return done;
}

/** Regeln eines Fahrzeugs samt seiner Kennung (wem eine Fahrt oder ein Antippen gehört) */
export type One = RideRules & { id: RideId };

/** Regeln eines einzelnen Fahrzeugs (`v`: sein Eintrag, seine Strecke, wann es erscheint) */
export function rideRules(v: Vehicle): One {
  const id = v.spec.id;
  const ctx = (world: World, s: Pick<Rider, 'packs' | 'openGates'>): Ctx | undefined => {
    const r = v.route(world, s);
    return r && { v, id, r };
  };
  return {
    id,
    tick(s, world, events) {
      if (s.ride && s.ride.id !== id) return;
      const c = ctx(world, s);
      if (!c) return;
      if (s.ride) return drive(c, s, world, events);
      // noch nicht da (ein Fahrzeug nur bergab, ein Spielgerät zwischen zwei Halten und eine Rundfahrt mit `always`
      // sind immer da, ohne Stufe)
      if (!stageOf(s.packs, id) && !alwaysThere(v.spec)) return v.ready ? due(c, s, world, events) : undefined;
      const at = parked(v.spec, c.r, s, world);
      if (!at || s.sleeping) return; // nachts ist es still (auch `come` fällt dann aus)
      if (dozes(c, s)) {
        // es schläft, bis sein Paket da ist: schnarcht leise, wenn die Figur nah ist (kein `come`)
        const near = cheb(s.player.x, s.player.y, ...at.seat) <= RIDE_PRELOAD;
        if (near && s.tick % SNORE_EVERY === 0) events.push(ev(c, 'snore', at.seat));
        return void (!upper(c, at.end) && clear(c, s, world, at, events));
      }
      if (v.ready && s.tick === s.rideDue) events.push(ev(c, 'come', at.seat)); // herbeigetrabt: bimmelt, schnaubt, Herz
      const here = v.spec.ferry ? call(c, s, at, events) : at;
      if (!upper(c, here.end)) clear(c, s, world, here, events); // oben auf der Ebene steht unten niemand im Weg
    },
    move(s, world, cmd, events) {
      if (s.ride && s.ride.id !== id) return false;
      if (!s.ride && cmd.tap && cmd.ride && cmd.ride !== id) return false; // ein anderes Fahrzeug angetippt
      if (!s.ride && cmd.tap && cmd.who) return false; // ein Bote angetippt (Tok): kein Fahrzeug
      const c = ctx(world, s);
      if (!c) return false;
      if (s.ride) {
        inside(c, s, world, cmd, events);
        return true; // gelenkt wird nie
      }
      const at = parked(v.spec, c.r, s, world);
      if (s.deck) return onDeck(c, s) && (c.r.atop ? atopMove : deckMove)(c, s, world, at, cmd, events); // oben
      if (afoot(c, s, world, cmd, events)) return true; // zu Fuß am Boden (die Rinne der Baumrutsche)
      if (at && !level(c, s, at.end)) return offLevel(c, at, s, cmd, events);
      if (at) return dozes(c, s) ? doze(c, s, at, cmd, events) : atStop(c, s, world, at, cmd, events);
      return !!cmd.tap; // Antippen ohne Fahrzeug am Halt (Laternenpfahl von fern): nichts, nie laufen
    },
    blocks(s, world, a, x, y) {
      const stage = rankOf(v.spec, s.packs); // immer da (`alwaysThere`): ohne Stufe wie `bereit`
      const r = stage >= 0 && v.route(world, s);
      if (!r) return false;
      const at = stopsOf(r);
      const k = key(x, y);
      if (at.home.cells.has(k)) return true;
      // die Lichtung erst ab `spec.out` (Schlitten: nach der ersten Heimfahrt); die eigene Strecke als Feld immer;
      // eine Schleife hat keinen Halt dort (kein `spec.out`)
      if (v.spec.out && stage < rank(v.spec.out) && world.cell(x, y).ride !== id) return false;
      return at.out.cells.has(k) || (a.mode === 'wander' && !r.air && r.on.has(k));
    },
  };
}

/**
 * Die Fahr-Engine (`WorldRules.ride`): die Regeln aller Fahrzeuge der geladenen Pakete zusammen. Fährt die Figur,
 * gehören Takt und Pfeil dem Fahrzeug, in dem sie sitzt; sonst fragt sie die Fahrzeuge der Reihe nach (am Halt
 * einsteigen, anstoßen; ein Antippen nur das angetippte). Ein Tier meidet, was eines der Fahrzeuge sperrt
 */
export const rides: RideEngine = (vehicles) => {
  const all = vehicles.map(rideRules);
  return {
    tick(s, world, events) {
      const riding = s.ride?.id;
      for (const r of all) if (!riding || r.id === riding) r.tick(s, world, events);
    },
    move(s, world, cmd, events) {
      for (const r of all) if (r.move(s, world, cmd, events)) return true;
      return false;
    },
    blocks: (s, world, a, x, y) => all.some((r) => r.blocks(s, world, a, x, y)),
  };
};
