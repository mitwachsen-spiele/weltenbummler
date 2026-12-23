// Aussteigen per Antippen (#168 Aufgabe C5, Wunsch des Sohnes) – rein, ohne DOM, Teil der Fahr-Engine im Paket der
// Fahrzeuge (mitwachsen-ride.ts). Tippt man während einer Rundfahrt (`RideRoute.loop`: Eichelgondel, Glitzerblase,
// Funkel, Schneeraupe, Topfboot) auf das Fahrzeug, bremst es sanft zum nächsten Feld der Runde, neben dem ein freies,
// begehbares Feld liegt, von dem man zu Fuß zu ihrem Halt zurückkommt (`Ride.off`; das Fahrzeug darf Felder
// ausschließen, `Vehicle.offAt`). Die Figur steigt dort aus, Glitzi kommt mit, und das Fahrzeug fährt leer seine Runde
// zu Ende (`Rider.empty`, `coast`) und steht danach wieder an seinem Halt, wo man wie immer einsteigt. Fahrten zwischen
// Welten (Zug, Traktor, Glutballon, Glitzis Flüge), Rutschen und Spielgeräte halten weiter nur an ihren Halten. Erst nach
// der Abfahrt (vorher steigt Antippen nie aus); mit der Tastatur: ein Pfeil, 1 s ohne Absetzen gehalten (`heldOff`). Ein
// fliegendes Fahrzeug setzt nie auf ein Tier: Dort, wo es aufsetzt, betritt keins das Feld (`landing`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Rundfahrten“, Aussteigen per Antippen)

import { holdRamp } from '../../../../lib/games/hold-ramp';
import { DIRS } from '../../../../lib/games/front';
import type { Point } from '../../../../data/games/mitwachsen';
import { dirTo, freeNear, occupied } from '../../mitwachsen-free';
import type { Ride } from '../../mitwachsen-pack-types';
import { JINGLE_EVERY, SHOO, brakeOf, cellOf, haltAt, key, stopsOf } from '../../mitwachsen-ride-kit';
import type { MoveCmd, RideEvents, RideRoute, Rider } from '../../mitwachsen-rider';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { EPS, ahead, ev, hop, reachOf, still, type Ctx } from './mitwachsen-ride-core';
import { stepAt } from './mitwachsen-ride-pace';
import { easeFor, haltAhead, halted, lastOf, moreLaps, nextHalt, standAfter, wrapOver } from './mitwachsen-ride-halts';

/** Die vier Nachbarfelder von (x, y) */
const around = (x: number, y: number): Point[] => Object.values(DIRS).map(([dx, dy]): Point => [x + dx, y + dy]);

/**
 * Felder der Gegend des Halts, von denen man zu Fuß zum Halt zurückkommt (Breitensuche rückwärts von seinen
 * Warteplätzen und den begehbaren Nachbarfeldern seines Sitzes, mit Stufen wie zu Fuß): Dort darf die Figur aussteigen,
 * nie auf einer Insel, von der sie nicht wegkäme. Je Antippen einmal gerechnet (die Brücken der Wolkenwelt ändern sich)
 */
export function backHome(c: Ctx, s: Rider, world: World): Set<string> {
  const at = stopsOf(c.r).home;
  const realm = world.realm(...at.seat);
  const ok = (x: number, y: number) => world.realm(x, y) === realm && standHeight(world, s.openGates, x, y) !== null;
  const queue = [...c.r.seats.home, ...around(...at.seat)].filter(([x, y]) => ok(x, y));
  const seen = new Set(queue.map(([x, y]) => key(x, y)));
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    for (const [nx, ny] of around(x, y)) {
      if (seen.has(key(nx, ny)) || world.realm(nx, ny) !== realm) continue;
      if (!canStep(world, s.openGates, nx, ny, x, y)) continue; // von dort hierher
      seen.add(key(nx, ny));
      queue.push([nx, ny]);
    }
  }
  return seen;
}

/** Darf die Figur auf (x, y) aussteigen? Zurück zum Halt (`home`), nicht auf Strecke (außer im Flug), Halt, Platte, Portal */
function offOk(c: Ctx, world: World, home: ReadonlySet<string>) {
  const halt = stopsOf(c.r).home.cells;
  return (x: number, y: number) => {
    const k = key(x, y);
    const cell = world.cell(x, y);
    return home.has(k) && !halt.has(k) && (!!c.r.air || !c.r.on.has(k)) && !cell.plate && !cell.portal;
  };
}

/** Freie Felder ohne die Figur (sie sitzt noch im Fahrzeug, auf dem Feld unter ihm) */
const crowd = (s: Rider) => ({ ...s, sleeping: true });

/** Felder um (x, y) bis `reach` (Schachbrett), die nächsten zuerst, das Feld selbst vorn */
function ringsOf(x: number, y: number, reach: number): Point[] {
  const out: Point[] = [[x, y]];
  for (let d = 1; d <= reach; d++)
    for (let v = y - d; v <= y + d; v++)
      for (let u = x - d; u <= x + d; u++) if (Math.max(Math.abs(u - x), Math.abs(v - y)) === d) out.push([u, v]);
  return out;
}

/**
 * Wo die Figur am Feld `i` der Runde aussteigt: am Boden auf einem Nachbarfeld neben der Strecke; im Flug auf dem Feld
 * darunter oder einem bis `Vehicle.offReach` Felder daneben (die nächsten zuerst; die Glitzerblase schwebt dorthin);
 * frei, neben einem Feld der Strecke auf festem Boden höchstens eine Stufe und zu Fuß von dort erreichbar. Undefined:
 * hier nicht
 */
function offSpotAt(
  c: Ctx,
  s: Rider,
  world: World,
  i: number,
  ok: (x: number, y: number) => boolean,
): Point | undefined {
  const [x, y] = c.r.path[i]!;
  const h = standHeight(world, s.openGates, x, y);
  const spots = c.r.air ? ringsOf(x, y, c.v.offReach ?? 1) : around(x, y);
  return spots.find(([sx, sy]) => {
    if (!ok(sx, sy) || occupied(crowd(s), sx, sy)) return false;
    const near = Math.abs(sx - x) + Math.abs(sy - y) === 1;
    if (h === null || !near) return h === null || (sx === x && sy === y); // über Lava, Wasser, Himmel: ans Ufer, an den Rand
    return canStep(world, s.openGates, x, y, sx, sy) && canStep(world, s.openGates, sx, sy, x, y);
  });
}

/**
 * Der Halt zum Aussteigen per Antippen: das erste Feld der laufenden Runde mindestens `brakeOf` Felder voraus (so bremst
 * es sanft), an dem das Fahrzeug halten darf (`Vehicle.offAt`) und ein Feld zum Aussteigen hat (`offSpotAt`); vor dem
 * Halt der Runde; bei einer Schleife mit Halten vor ihrem nächsten Halt (#217 Aufgabe 7). Undefined: keins mehr in
 * dieser Runde, dann fährt es sie zu Ende
 */
export function offFind(c: Ctx, s: Rider, world: World, ride: Ride): Ride['off'] {
  const len = c.r.path.length - 1;
  const d = brakeOf(c.r, ride.speed);
  const ok = offOk(c, world, backHome(c, s, world));
  const end = nextHalt(c, ride, len) ?? lastOf(ride, len);
  for (let i = Math.ceil(ride.pos + d - EPS); i < end; i++) {
    if (c.v.offAt && !c.v.offAt(s, world, i)) continue;
    // im Flug setzt es auf dem Feld unter der Runde auf: nie auf ein Tier (Glitzi in der Luft stört nicht)
    if (c.r.air && occupied(crowd(s), ...c.r.path[i]!)) continue;
    const spot = offSpotAt(c, s, world, i, ok);
    if (!spot) continue;
    // schwebt es zum Aussteigen hinüber (`offReach`), bremst es über mindestens doppelt so viele Felder: weich zur Seite
    const [x, y] = c.r.path[i]!;
    const far = Math.max(d, 2 * Math.max(Math.abs(spot[0] - x), Math.abs(spot[1] - y)));
    if (i >= ride.pos + far - EPS) return { at: i, spot, d: far };
  }
  return undefined;
}

/**
 * Antippen des eigenen Fahrzeugs während einer Rundfahrt (nach der Abfahrt): Es sucht den Halt zum Aussteigen
 * (`offFind`), und die Figur winkt mit Bimmeln (gehört); kommt in dieser Runde keiner mehr, fährt es nur diese Runde zu
 * Ende (weitere gewählte Runden fallen weg). Vor der Abfahrt, beim Ankommen und mit schon gesuchtem Halt wie jeder Druck
 * (false): Vor der Abfahrt steigt Antippen nie aus, sonst stiege ein Kind, das doppelt tippt (ungeduldig, der Finger
 * federt), gleich nach dem Einsteigen wieder aus
 */
export function tapOff(c: Ctx, s: Rider, world: World, events: RideEvents): boolean {
  const ride = s.ride!;
  if (ride.phase === 'seated' || ride.phase === 'arrive' || ride.off || ride.offNext) return false;
  delete ride.laps;
  delete ride.push;
  const off = offFind(c, s, world, ride);
  if (off) ride.off = off;
  else if (halted(c)) ride.offNext = true; // Schleife mit Halten: dann am nächsten Halt aussteigen (#217 Aufgabe 7)
  ride.jingleAt = s.tick;
  events.push(ev(c, 'wave', [s.player.x, s.player.y], { ring: true }));
  return true;
}

/** So viele Takte (1 s) hält man einen Pfeil während einer Rundfahrt, bis es zum Aussteigen hält (Tastatur, `heldOff`) */
export const HOLD_OFF = 10;

/**
 * Aussteigen per Tastatur (wie Antippen, `tapOff`): Ein Pfeil, ohne Absetzen mindestens `HOLD_OFF` Takte gehalten,
 * während die Rundfahrt läuft. Ein neuer Druck (`MoveCmd.fresh`) oder ein anderer Pfeil fängt neu an (`Ride.push`), so
 * steigt ein Kind, das viel drückt, nicht aus Versehen aus; vor der Abfahrt bleibt es beim Pfeil weg vom Fahrzeug. Sonst
 * wie jeder Druck (false: winken)
 */
export function heldOff(c: Ctx, s: Rider, world: World, cmd: MoveCmd, events: RideEvents): boolean {
  const ride = s.ride!;
  if (cmd.tap || ride.phase === 'seated') return false;
  const push = ride.push;
  if (cmd.fresh || !push || push.dir !== cmd.dir) {
    ride.push = { dir: cmd.dir, at: s.tick };
    return false;
  }
  return s.tick - push.at >= HOLD_OFF && tapOff(c, s, world, events);
}

/**
 * Das Feld, auf dem ein fliegendes Fahrzeug (`RideRoute.air`) zum Aussteigen per Antippen aufsetzt (das Feld der Runde
 * am Halt `Ride.off`), solange es dorthin sinkt, dort steht oder leer wieder aufsteigt (`off.d` Felder davor und danach);
 * dann betritt es kein Tier. Undefined: am Boden, ohne Halt, sonst
 */
export function landing(r: Pick<RideRoute, 'air' | 'path'>, ride: Pick<Ride, 'off' | 'pos'>): Point | undefined {
  const o = ride.off;
  if (!r.air || !o || Math.abs(ride.pos - o.at) >= o.d) return undefined;
  return r.path[o.at];
}

/**
 * Sinkt ein fliegendes Fahrzeug zum Aussteigen hinab und steht doch ein Tier auf dem Feld, auf dem es aufsetzt (es kam
 * vor dem Sinken dorthin), hüpft es beiseite (`hop`, wie vor einem Fahrzeug am Boden): nie setzt es auf ein Tier
 */
export function clearLanding(c: Ctx, s: Rider, world: World, ride: Ride, events: RideEvents) {
  const at = landing(c.r, ride);
  if (!at) return;
  for (const a of s.animals) if (!a.aloft && a.x === at[0] && a.y === at[1]) hop(c, s, world, a, events);
}

/**
 * Am Halt zum Aussteigen per Antippen: Die Figur steigt auf das gesuchte Feld aus (ist es inzwischen besetzt, auf das
 * nächste freie, von dem sie zum Halt zurückkommt), Glitzi kommt mit (wartete er am Halt, wie bei Funkels Runde durch den
 * Tunnel, fliegt er ihr nach), und das Fahrzeug fährt leer seine Runde zu Ende (`Rider.empty`, sanft wieder an). Die
 * Fahrt zählt wie am Halt (`Vehicle.landed`: gefahren, gleich gespeichert)
 */
export function getOff(c: Ctx, s: Rider, world: World, events: RideEvents) {
  const ride = s.ride!;
  const off = ride.off!;
  const ok = offOk(c, world, backHome(c, s, world));
  const free = ok(...off.spot) && !occupied(crowd(s), ...off.spot);
  const spot = free ? off.spot : freeNear(crowd(s), world, off.spot, ok);
  if (!spot) return; // gleich noch einmal
  const [vx, vy] = cellOf(c.r, ride, ride.pos);
  const realm = world.realm(s.player.x, s.player.y);
  delete s.ride;
  const empty: Ride = { ...ride, phase: 'go', at: s.tick, held: ride.pos, feast: false, greeted: [] };
  delete empty.laps; // nur diese Runde zu Ende
  delete empty.stopover;
  // Schleife mit Halten (#217 Aufgabe 7): leer bis zum nächsten Halt, dort bleibt sie stehen
  if (halted(c)) {
    for (const k of ['wrap', 'stay', 'left', 'offNext'] as const) delete empty[k];
    empty.halt = haltAhead(c, ride.pos);
  }
  s.empty = empty;
  s.alighted = { id: c.id, at: s.tick };
  const look = spot[0] === vx && spot[1] === vy ? s.player.dir : dirTo(vx - spot[0], vy - spot[1]);
  s.player = { x: spot[0], y: spot[1], dir: look };
  for (const a of s.animals) if (a.buddy) delete a.bench; // Glitzi kommt mit, auch wenn er am Halt wartete
  const out = ev(c, 'alight', spot);
  events.push(out);
  if (world.realm(...spot) !== realm) events.push({ type: 'realm', to: world.realm(...spot) });
  const packs = s.packs;
  c.v.landed?.(s, world, 'home', events); // die Fahrt zählt wie am Halt (der goldene Rand ist weg)
  if (s.packs !== packs) out.persist = true;
}

/** Steht die Figur auf einem der Felder `from` bis `to` (Fortschritt) der leeren Fahrt? */
const playerAhead = (c: Ctx, s: Rider, e: Ride, from: number, to: number) => {
  for (let i = from; i <= to; i++) {
    const [x, y] = cellOf(c.r, e, i);
    if (s.player.x === x && s.player.y === y) return true;
  }
  return false;
};

/**
 * Ein Takt leer (`Rider.empty`): weiter wie mit der Figur (Tempo, sanft wieder an ab dem Halt zum Aussteigen), am Boden
 * nie durch die Figur oder ein Tier hindurch (es wartet; ein Tier hüpft nach `SHOO` Takten beiseite); am Ende der Runde
 * steht es noch einen Takt still (das Bild holt auf) und dann wieder an seinem Halt
 */
export function coast(c: Ctx | undefined, s: Rider, world: World, events: RideEvents) {
  const e = s.empty!;
  standAfter(s, e, !c || s.sleeping); // eine Schleife mit Halten steht danach am Halt, zu dem sie leer fuhr
  if (!c || s.sleeping) return void delete s.empty; // nachts oder ohne Strecke gleich wieder am Halt
  const len = c.r.path.length - 1;
  still(e);
  if (e.phase === 'arrive') return void delete s.empty;
  if (e.wrap && e.pos >= len - EPS) wrapOver(e, len); // über das Ende der Runde zum Halt, vor dem die Figur steht
  if (!c.r.air) {
    const i = Math.floor(e.pos + EPS);
    const reach = reachOf(c, e);
    const block = ahead(c, s, e, i + 1, reach);
    if (block.length || playerAhead(c, s, e, i + 1, reach)) {
      if (e.phase !== 'stop') [e.phase, e.at] = ['stop', s.tick];
      else if (s.tick - e.at >= SHOO) block.forEach((a) => hop(c, s, world, a, events));
      return;
    }
    e.phase = 'go';
  }
  e.was = e.pos; // für das Bild (wie `go`): von hier gleitet es zum neuen Fortschritt
  // eine Schleife mit Halten ist leer an ihrem Halt angekommen (herbeigeholt oder nach dem Aussteigen unterwegs): Ereignis
  // `halt` an seinem Sitz, ohne Ton in der Engine (die Dattelbahn läutet, wenn das Kind dort wartet, #217 Aufgabe 8)
  if (roll(c, e, len) && e.halt !== undefined) events.push(ev(c, 'halt', haltAt(c.r, e.halt).seat));
}

/**
 * Ein Schritt leer (`coast`): Tempo, sanft wieder an ab dem Halt zum Aussteigen; am Ende der Runde angekommen. Eine
 * Schleife mit Halten (#217 Aufgabe 7) fährt bis zu dem Halt, an dem sie stehen bleibt (`Ride.halt`, `lastOf`), sanft in
 * ihn hinein, und von dort, wo sie stand, sanft an. true: angekommen
 */
function roll(c: Ctx, e: Ride, len: number): boolean {
  const last = lastOf(e, len);
  const ease = e.off?.d ?? easeFor(c, e);
  const cap = e.halt !== undefined && !moreLaps(e) ? last : undefined;
  const v = stepAt(c.r, e, len, holdRamp(e.pos, cap, e.held, ease), e.halt === undefined);
  e.pos = last - e.pos - v < EPS ? last : e.pos + v;
  if (e.pos < last || moreLaps(e)) return false;
  e.phase = 'arrive';
  return true;
}

/**
 * Zu Fuß, während es leer fährt: Antippen stupst es nur an (eingestiegen wird erst wieder an seinem Halt); am Boden
 * läuft die Figur nicht hinein (sie bleibt stehen, es stupst). Sonst nichts (false)
 */
export function emptyMove(c: Ctx, s: Rider, cmd: MoveCmd, events: RideEvents): boolean {
  const e = s.empty!;
  const p = s.player;
  const [tx, ty] = [p.x + DIRS[cmd.dir][0], p.y + DIRS[cmd.dir][1]];
  const i = Math.floor(e.pos + EPS);
  const len = c.r.path.length - 1;
  const body = [i - 1, i, i + 1].filter((j) => j >= 0 && j <= len).map((j) => cellOf(c.r, e, j));
  const hit = cmd.tap ? cmd.ride === c.id : !c.r.air && body.some(([x, y]) => x === tx && y === ty);
  if (!hit) return false;
  if (!cmd.tap) p.dir = cmd.dir;
  const last = s.nudged?.id === c.id ? s.nudged.at : -1;
  if (last < 0 || s.tick - last >= JINGLE_EVERY) {
    s.nudged = { id: c.id, at: s.tick };
    events.push(ev(c, 'nudge', cellOf(c.r, e, e.pos)));
  }
  return true;
}
