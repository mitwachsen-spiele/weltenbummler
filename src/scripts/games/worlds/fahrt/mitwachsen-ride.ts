// Fahrregeln aller Fahrzeuge – rein, ohne DOM, allgemein: die Fahr-Engine im Paket der Fahrzeuge (`WorldRules.ride`).
// Sie kennt kein einzelnes Fahrzeug; was eines ausmacht (Eintrag in `RIDES`, Strecke, wann es erscheint), sagt das Paket
// seiner Welt (`WorldRules.vehicle`: der Schlitten aus der Eis-Welt, der Zug aus dem Paket der Bahn). Ein Fahrzeug
// pendelt auf seiner Strecke zwischen dem Halt in der Welt (`home`: im Kessel bzw. Bahnhof Fledermaus, bei Ausbau 1 der
// Prellbock in der Bucht) und dem Halt auf der Lichtung (`out`). Es erscheint, sobald die Welt es will (`ready`, dann
// gut 2 s; der Zug kommt mit Bau 1), und steht danach immer am Halt der Gegend, in der die Figur ist (`parked`); wo,
// wird nie gespeichert. Ein neuer Druck zum Fahrzeug oder Antippen steigt ein, ein gehaltener Pfeil stößt nur an; 2 s
// später geht es los, in diesen 2 s steigt ein Pfeil weg wieder aus. Gelenkt wird nie, jeder Druck unterwegs bekommt ein
// Winken. Tiere auf der Strecke voraus hüpfen beiseite, solange es noch weit genug weg ist (#210 J1, `clearAhead`): Es
// fährt ohne Halt weiter. Kann eines nicht beiseite, bremst es sanft davor, hält (freundlich tuten), nach 1 s hüpft es
// beiseite, und es fährt sanft wieder an; hindurch fährt es nie. Vor einem Tunnel kündigt es ihn an. Am Ziel steigt die Figur nach 1 s aus (wohin, darf das Fahrzeug vorschlagen: `Vehicle.exit`).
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
// Aussteigen per Antippen (#168 Aufgabe C5, Wunsch des Sohnes): Tippt man während einer Rundfahrt (`RideRoute.loop`:
// Eichelgondel, Glitzerblase, Funkel, Schneeraupe, Topfboot) auf das Fahrzeug, bremst es sanft zum nächsten Feld der Runde,
// neben dem ein freies, begehbares Feld liegt, von dem man zu Fuß zu ihrem Halt zurückkommt (`Ride.off`; das Fahrzeug darf
// Felder ausschließen, `Vehicle.offAt`), die Figur steigt dort aus, Glitzi kommt mit, und das Fahrzeug fährt leer seine
// Runde zu Ende (`Rider.empty`) und steht danach wieder an seinem Halt; mit der Tastatur ein Pfeil, 1 s gehalten. Fahrten
// zwischen Welten, Rutschen und Spielgeräte halten weiter nur an ihren Halten.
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
  offEase,
  parked,
  rankOf,
  runOf,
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
  type RideRules,
  type Rider,
  type Vehicle,
} from '../../mitwachsen-rider';
import { canStep, type World } from '../../mitwachsen-world';
import {
  EPS,
  WARN,
  ahead,
  aside,
  cheb,
  ev,
  groundSpot,
  hop,
  hopEarly,
  reachOf,
  still,
  wallOf,
  type Ctx,
} from './mitwachsen-ride-core';
import { clearLanding, coast, emptyMove, getOff, heldOff, landing, tapOff } from './mitwachsen-ride-off';
import * as halts from './mitwachsen-ride-halts'; // Schleife mit Halten (#217 Aufgabe 7)

export { WARN } from './mitwachsen-ride-core';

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
  // eine Schleife mit Halten fährt eine Runde, ohne Wahl (#217 Aufgabe 7)
  const laps = c.r.loop && !halts.halted(c) ? lapsIn(c.v.laps?.(s, world)) : 1;
  return laps > 1 ? { laps } : {};
}

/**
 * Rundfahrt: Ist die Runde um und kommen noch welche, geht es ohne Halt in die nächste (das letzte Feld der Strecke
 * ist wieder das erste); Ereignis `lap`. Eine Schleife mit Halten, die an einem späteren Halt einstieg, fährt so über das
 * Ende der Runde weiter (`wrapOver`, ohne Ereignis)
 */
function nextLap(c: Ctx, s: Rider, ride: Ride, len: number, events: RideEvents) {
  if (!halts.moreLaps(ride) || ride.pos < len) return;
  if (ride.wrap) return halts.wrapOver(ride, len);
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
    ...halts.boardAt(c, at), // mit Halten: ab dem Halt, an dem sie steht, einmal herum zu ihm zurück
  };
  const [ax, ay] = on ? at.pull : at.seat; // weiter: weg vom Nachbarfeld der Strecke, sonst darauf zu
  const [bx, by] = on ? at.seat : at.pull;
  s.player = { x: at.seat[0], y: at.seat[1], dir: dirTo(bx - ax, by - ay) };
  const seats = halts.seatsAt(c, at); // an einem weiteren Halt warten Folgende auf freien Feldern daneben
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
 * Seilzug) kommen zur Ebene der Figur; einsteigen geht dort erst, wenn er im Bild angekommen ist (`fetching`, ebenso beim
 * Schirmchenflug mit `RideRoute.fetch`). Liefert,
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
  // übereinander (und weit auseinander, `RideRoute.fetch`) fährt das Bild es leer herbei wie eine Fahrt (`emptyTicks`):
  // bis dahin steigt niemand ein (`fetching`)
  if (c.r.deck || c.r.fetch) s.fetching = { id: c.id, until: s.tick + emptyTicks(c.v.spec, c.r) + 1 };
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
  // Rundfahrt: aussteigen per Antippen des Fahrzeugs oder mit einem lange gehaltenen Pfeil (#168 Aufgabe C5)
  // am Halt unterwegs einer Schleife mit Halten: Antippen oder ein Pfeil weg vom Fahrzeug steigt dort aus (#217 A7)
  if (halts.stayMove(c, s, world, cmd, events, alight)) return;
  if (c.r.loop && (cmd.tap ? cmd.ride === c.id && tapOff(c, s, world, events) : heldOff(c, s, world, cmd, events)))
    return;
  const [tx, ty] = [p.x + DIRS[cmd.dir][0], p.y + DIRS[cmd.dir][1]];
  const start = ride.from?.end ?? (ride.to === 'out' ? 'home' : 'out');
  const at = halts.startOf(c, ride) ?? stopsOf(c.r)[start];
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

/**
 * Bis wohin es höchstens fährt: zum Halt zum Aussteigen per Antippen (`Ride.off`), sonst, solange der Halt unterwegs
 * aussteht, bis dorthin (`Vehicle.hold`; ist er gemacht, `stopover` `'done'`), sonst bis zum nächsten Halt einer
 * Schleife mit Halten (`halt`); undefined: bis zum Ende
 */
function capOf(c: Ctx, s: Rider, world: World, ride: Ride, events: RideEvents, halt?: number): number | undefined {
  const held = ride.stopover === 'ahead' ? c.v.hold?.(s, world, events) : undefined;
  if (ride.stopover === 'ahead' && held === undefined) ride.stopover = 'done';
  return ride.off?.at ?? held ?? halt;
}

/**
 * Über so viele Felder kommt es sanft an einen Halt unterwegs: zum Aussteigen per Antippen die letzten zwei Drittel von
 * `off.d` (`offEase`, #187 E1), sonst sein `ease`
 */
const easeOf = (c: Ctx, ride: Ride) => (ride.off ? offEase(ride.off.d) : halts.easeFor(c, ride));

/**
 * Über so viele Felder bremst und fährt es sanft vor einem Tier, das nicht beiseite kann, und danach wieder an (#210
 * J1): sein sanftes An- und Abfahren (`easeOf`), ohne eigenes `STOP_EASE`
 */
export const STOP_EASE = 3;
const stopEase = (c: Ctx, ride: Ride) => easeOf(c, ride) ?? STOP_EASE;

/**
 * Bis zu welchem Feld (Fortschritt) es nach Tieren auf der Strecke schaut (#210 J1): über die Felder, die frei sein
 * müssen (`reachOf`), hinaus so weit, wie es zum sanften Bremsen braucht (`stopEase`), und noch ein Takt
 */
const lookOf = (c: Ctx, ride: Ride) =>
  Math.min(c.r.path.length - 1, reachOf(c, ride) + Math.ceil(stopEase(c, ride) + ride.speed + EPS));

/** Am Halt zum Aussteigen per Antippen angekommen? */
const atOff = (ride: Ride) => !!ride.off && ride.pos >= ride.off.at - EPS;

/**
 * Tiere auf der Strecke voraus (ab dem Feld nach `i`, bis `lookOf`) hüpfen früh beiseite (#210 J1, `hopEarly`). Was
 * bleibt: `block`, eines direkt vor ihm (es hält), sonst `wall`, bis wohin es vor einem weiter vorn sanft bremst
 */
function clearAhead(c: Ctx, s: Rider, world: World, ride: Ride, i: number, events: RideEvents) {
  const look = lookOf(c, ride);
  for (const a of ahead(c, s, ride, i + 1, look)) hopEarly(c, s, world, ride, a, events);
  const reach = reachOf(c, ride);
  const [block] = ahead(c, s, ride, i + 1, reach);
  return { block, wall: block ? undefined : wallOf(c, s, ride, reach + 1, look) };
}

/** Ein Takt unterwegs: hält vor Tieren, sonst ein Stück weiter; Tunnel, Wechsel der Gegend, Winken am Weg, Ankunft */
function go(c: Ctx, s: Rider, world: World, events: RideEvents) {
  const ride = s.ride!;
  const len = c.r.path.length - 1;
  if (halts.staying(c, s, ride, events)) return; // steht am Halt unterwegs (Schleife mit Halten)
  nextLap(c, s, ride, len, events);
  if (ride.off) clearLanding(c, s, world, ride, events); // ein fliegendes setzt nie auf ein Tier
  ride.before = ride.was; // für das Bild: der Takt davor (`Ride.before`, die glatte Uhr läuft ihm nach)
  ride.was = ride.pos; // für das Bild: von hier gleitet es bis zum neuen Fortschritt (`Ride.was`)
  const i = Math.floor(ride.pos + EPS);
  const { block, wall } = c.r.air ? {} : clearAhead(c, s, world, ride, i, events); // ein Flug hält nie vor Tieren darunter
  if (block) {
    ride.phase = 'stop';
    ride.at = s.tick;
    events.push(ev(c, 'stop', [block.x, block.y], { who: block.id }));
    return;
  }
  const halt = halts.capOf(c, ride, len); // der nächste Halt unterwegs einer Schleife mit Halten (#217 Aufgabe 7)
  const cap = capOf(c, s, world, ride, events, halt);
  // wartet am Halt unterwegs (Zug: Tok versenkt den Prellbock; der Traktor auf der Baumscheibe, #147 Aufgabe 9)
  if (!ride.off && cap !== undefined && ride.pos >= cap - EPS) return void (ride.held = ride.pos);
  const last = halts.lastOf(ride, len); // mit Halten: in der letzten Runde der Halt des Einsteigens
  const goal = Math.min(last, cap ?? last);
  // beginnt die Fahrt mitten auf der Strecke (`Ride.from`), schaut der erste Schritt auch auf die Felder bis zum Start:
  // Liegt der Tunnel schon näher als `WARN`, kommt das „Uh-uh“ gleich
  const first = ride.from !== undefined && ride.pos === ride.from.pos;
  // sanft am Halt unterwegs, vor einem Tier, das nicht beiseite kann, und danach wieder an (`held`)
  const e = stopEase(c, ride);
  const soft = Math.min(
    holdRamp(ride.pos, cap, ride.held, e, c.r.even),
    holdRamp(ride.pos, wall, undefined, e, c.r.even),
    halts.endRamp(c, ride, len, e), // mit Halten: auch sanft in den Halt des Einsteigens; ohne Halte 1
  );
  const v = stepAt(c.r, ride, len, soft, ride.halt === undefined); // mit Halten: sanft nur über `soft`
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
  if (halts.reached(c, s, ride, halt, events)) return; // am Halt unterwegs angekommen: Sie steht dort
  // es kommen noch Runden: im nächsten Takt weiter (außer am Halt zum Aussteigen per Antippen)
  if (!atOff(ride) && (ride.pos < last || halts.moreLaps(ride))) return;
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
  // Schleife mit Halten (#217 Aufgabe 7): am Halt unterwegs oder an dem des Einsteigens, sie bleibt dort stehen
  const halt = halts.alightAt(c, ride);
  const seat = halt?.seat ?? stopsOf(c.r)[ride.to].seat;
  const spot = upper(c, ride.to) ? deckSpot(c, s, world, seat) : groundSpot(c, s, world, seat, ride.to, halt?.at);
  if (!spot) return; // gleich noch einmal
  halts.standAt(c, s, halt);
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

/** Ein Takt mit Fahrt: abfahren, fahren, halten und Tiere verscheuchen, ankommen und aussteigen */
function drive(c: Ctx, s: Rider, world: World, events: RideEvents) {
  const ride = s.ride!;
  const since = s.tick - ride.at;
  if (ride.phase === 'seated') {
    if (since < (c.r.depart ?? DEPART)) return; // eine Rutsche auch früher (`RideRoute.depart`)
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
    if (ride.off) clearLanding(c, s, world, ride, events); // ein fliegendes setzt nie auf ein Tier
    if (since >= ALIGHT) (ride.off ? getOff : alight)(c, s, world, events);
    return;
  }
  if (ride.phase === 'stop') {
    if (since < SHOO) return still(ride);
    const i = Math.floor(ride.pos + EPS);
    const block = ahead(c, s, ride, i + 1, reachOf(c, ride));
    if (!block.every((a) => hop(c, s, world, a, events))) return still(ride); // nie hindurch: gleich noch einmal
    ride.phase = 'go';
    ride.at = s.tick;
    ride.held = ride.pos; // fährt sanft wieder an (`holdRamp`, #210 J1), nicht gleich mit vollem Tempo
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

/**
 * Gehört der Befehl einem anderen? Die Figur fährt mit einem anderen Fahrzeug, oder angetippt ist ein anderes oder ein
 * Bote (Tok)
 */
const foreign = (s: Rider, cmd: MoveCmd, id: RideId) =>
  s.ride ? s.ride.id !== id : !!cmd.tap && ((!!cmd.ride && cmd.ride !== id) || !!cmd.who);

/** Fährt es gerade leer seine Runde zu Ende (`Rider.empty`), ohne die Figur? */
const coasting = (s: Rider, id: RideId) => !s.ride && s.empty?.id === id;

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
      if (s.empty?.id === id) return coast(ctx(world, s), s, world, events); // leer seine Runde zu Ende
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
      halts.fetchTo(c, s, at); // Schleife mit Halten: leer zum Halt, vor dem die Figur steht (#217 Aufgabe 7)
    },
    move(s, world, cmd, events) {
      if (foreign(s, cmd, id)) return false;
      const c = ctx(world, s);
      if (!c) return false;
      if (coasting(s, id)) return emptyMove(c, s, cmd, events); // fährt leer: nur anstupsen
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
      if (halts.onHalt(r, k)) return true; // die weiteren Halte einer Schleife mit Halten (#217 Aufgabe 7)
      // wo ein fliegendes Fahrzeug zum Aussteigen per Antippen aufsetzt, dort steht und wieder aufsteigt (#168 C5)
      const run = runOf(s, id);
      const down = run && !a.aloft && landing(r, run.ride);
      if (down && down[0] === x && down[1] === y) return true;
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
      for (const r of all) if (!riding || r.id === riding || s.empty?.id === r.id) r.tick(s, world, events);
    },
    move(s, world, cmd, events) {
      for (const r of all) if (r.move(s, world, cmd, events)) return true;
      return false;
    },
    blocks: (s, world, a, x, y) => all.some((r) => r.blocks(s, world, a, x, y)),
  };
};
