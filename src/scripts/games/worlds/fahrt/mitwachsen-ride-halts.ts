// Schleife mit Halten (#217 Aufgabe 7, Konzept W7, für die Dattelbahn der Wüste) – rein, ohne DOM, Teil der Fahr-Engine
// im Paket der Fahrzeuge (mitwachsen-ride.ts). Eine Rundfahrt (`RideRoute.loop`) mit weiteren Halten auf ihrer Runde
// (`RideRoute.halts`): Sie steht an dem Halt, an dem sie zuletzt hielt (`Rider.stand`), und kommt leer zu dem, vor dem
// die Figur steht (`fetchTo`, wie die Trage-Wölkchen herbeischweben, nur auf der Runde und immer vorwärts). Man steigt an
// jedem Halt ein; unterwegs hält sie an jedem anderen Halt sanft (über `haltEase` Felder, wie zum Aussteigen per
// Antippen) und steht dort kurz (`HALT_HOLD`); Antippen oder ein Pfeil weg vom Fahrzeug steigt dort aus, sonst fährt sie
// sanft weiter. Kommt sie wieder an den Halt, an dem die Figur einstieg, endet die Fahrt dort wie bei jeder Rundfahrt;
// stieg sie an einem späteren Halt ein, fährt sie dazu einmal über das Ende der Runde (`Ride.wrap`). Aussteigen per
// Antippen unterwegs wie bei jeder Rundfahrt (mitwachsen-ride-off.ts), nur bis zum nächsten Halt: Kommt bis dahin kein
// Platz, steigt die Figur dort aus (`Ride.offNext`); leer fährt sie dann zum nächsten Halt und bleibt dort stehen.
// Ohne weitere Halte ändert sich nichts: Jede Funktion hier gibt dann den Wert von bisher zurück.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Schleife mit Halten“)

import { DIRS } from '../../../../lib/games/front';
import { holdRamp } from '../../../../lib/games/hold-ramp';
import { occupied } from '../../mitwachsen-free';
import type { Ride } from '../../mitwachsen-pack-types';
import { TAP_REACH, brakeOf, haltAt, haltsOf, key, offEase, type Parked } from '../../mitwachsen-ride-kit';
import type { MoveCmd, RideEvents, RideRoute, Rider } from '../../mitwachsen-rider';
import { canStep, type World } from '../../mitwachsen-world';
import { EPS, cheb, ev, still, type Ctx } from './mitwachsen-ride-core';
import { speedOf } from './mitwachsen-ride-pace';

/** So viele Takte (3 s) steht sie an einem Halt unterwegs, bevor sie sanft weiterfährt; so lange steigt man dort aus */
export const HALT_HOLD = 30;

/** Hat diese Strecke weitere Halte (eine Schleife mit Halten)? */
export const halted = (c: Pick<Ctx, 'r'>) => !!c.r.loop && !!c.r.halts?.length;

/** Liegt das Feld `k` ("x,y") auf einem weiteren Halt der Strecke `r`? Dort geht kein Tier hin */
export const onHalt = (r: RideRoute, k: string) => halted({ r }) && r.halts!.some((h) => haltAt(r, h).cells.has(k));

/**
 * Einsteigen an einer Schleife mit Halten: ab dem Halt `at`, an dem sie steht, einmal herum zu ihm zurück (`Ride.halt`),
 * mit dem Tempo der ganzen Runde, sanft an (`Ride.held`); an einem späteren Halt über das Ende der Runde (`Ride.wrap`), die
 * Stände fürs Bild schon dort (sonst gliche das Bild beim Losfahren einen Schritt von hinten an). Ohne Halte nichts
 */
export function boardAt(c: Ctx, at: Parked): Partial<Ride> {
  if (!halted(c)) return {};
  const halt = at.at ?? 0;
  const first = { pos: halt, speed: speedOf(c.v.spec, c.r, 0), halt, held: halt };
  return halt ? { ...first, wrap: true, was: halt, before: halt } : first;
}

/** Warteplätze der Folgenden am Halt `at`: an einem weiteren Halt keine eigenen (freie Felder daneben) */
export const seatsAt = (c: Ctx, at: Parked) => (at.at ? [] : c.r.seats[at.end]);

/** Der Halt, an dem die Figur einer Schleife mit Halten einstieg (für das Aussteigen vor der Abfahrt); sonst undefined */
export const startOf = (c: Ctx, ride: Ride) => (ride.halt === undefined ? undefined : haltAt(c.r, ride.halt));

/** Sanft an- und abfahren: mit Halten über `haltEase`, sonst über das `ease` der Strecke */
export const easeFor = (c: Ctx, ride: Ride) => (ride.halt === undefined ? c.r.ease : haltEase(c, ride));

/** Ein Halt als Stelle auf der Runde: der erste (0) liegt am Ende der Runde (`len`), wo sie ihn wieder erreicht */
const ahead = (h: number, len: number) => h || len;
/** Eine Stelle auf der Runde als Halt: das Ende der Runde ist der erste Halt (0) */
export const haltOf = (q: number, len: number) => (q >= len - EPS ? 0 : q);

/** Kommen nach dieser Runde noch welche (gewählte Runden; bei einer Schleife mit Halten: über das Ende der Runde)? */
export const moreLaps = (ride: Pick<Ride, 'laps' | 'wrap'>) => (ride.laps ?? 1) > 1 || !!ride.wrap;

/**
 * Bis wohin die Fahrt in dieser Runde höchstens geht: das Ende der Runde, in der letzten Runde einer Schleife mit Halten
 * der Halt des Einsteigens (`Ride.halt`; der erste liegt am Ende). Ohne Halte immer `len`
 */
export const lastOf = (ride: Pick<Ride, 'laps' | 'wrap' | 'halt'>, len: number) =>
  moreLaps(ride) ? len : ahead(ride.halt ?? 0, len);

/**
 * Über so viele Felder bremst sie sanft an einen Halt unterwegs und fährt dort wieder an: so weit wie zum Aussteigen per
 * Antippen (`offEase` der `brakeOf` Felder, #187 E1), bei 8 Feldern je s gut 9 Felder, von vollem Tempo gut 3 s
 */
export const haltEase = (c: Ctx, ride: Pick<Ride, 'speed'>) => offEase(brakeOf(c.r, ride.speed));

/** Der nächste Halt voraus, bis zu dem sie fährt (`nextHalt`), außer sie hält schon zum Aussteigen per Antippen */
export const capOf = (c: Ctx, ride: Ride, len: number) => (ride.off ? undefined : nextHalt(c, ride, len));

/**
 * Sanft in den Halt des Einsteigens (`lastOf`) in der letzten Runde einer Schleife mit Halten, auch am Ende der Runde
 * wie an einem Halt unterwegs (`holdRamp` über `ease`); sonst 1
 */
export const endRamp = (c: Ctx, ride: Ride, len: number, ease: number) =>
  ride.halt === undefined || moreLaps(ride) ? 1 : holdRamp(ride.pos, lastOf(ride, len), undefined, ease, c.r.even);

/**
 * Am Halt unterwegs `halt` (`capOf`) angekommen? Dann steht sie dort (`haltHere`; angetippt ohne Platz davor kommt sie
 * an, die Figur steigt hier aus: Ereignis `arrive`). true: Der Takt ist damit erledigt
 */
export function reached(c: Ctx, s: Rider, ride: Ride, halt: number | undefined, events: RideEvents): boolean {
  if (halt === undefined || ride.pos < halt - EPS) return false;
  haltHere(c, s, ride, halt, events);
  if (ride.phase === 'arrive') events.push(ev(c, 'arrive', [s.player.x, s.player.y]));
  return true;
}

/**
 * Der nächste Halt voraus, an dem sie hält (Stelle auf der Runde), in dieser Runde bis `lastOf`: nicht der Halt des
 * Einsteigens (dort endet die Fahrt) und nicht der, von dem sie gerade weiterfährt (`Ride.left`). Undefined: keiner mehr
 * (oder keine Schleife mit Halten)
 */
export function nextHalt(c: Ctx, ride: Ride, len: number): number | undefined {
  if (ride.halt === undefined || !halted(c)) return undefined;
  const last = lastOf(ride, len);
  let best: number | undefined;
  for (const h of haltsOf(c.r)) {
    const q = ahead(h, len);
    if (q === ahead(ride.halt, len) || q > last + EPS || q < ride.pos - EPS) continue;
    if (ride.left !== undefined && Math.abs(ride.left - q) < EPS && ride.pos >= q - EPS) continue;
    if (best === undefined || q < best) best = q;
  }
  return best;
}

/**
 * Über das Ende der Runde (`Ride.wrap`): weiter ab 0, ohne Ereignis (es ist keine neue Runde, nur der erste Halt liegt
 * dort); stand sie dort, fährt sie von 0 aus sanft an. Die Stände fürs Bild rücken mit (`Ride.was`, `Ride.before`): So
 * gleitet das Bild ohne Halt weiter, statt einen halben Takt an der Stelle 0 zu stehen
 */
export function wrapOver(ride: Ride, len: number) {
  const back = ride.pos;
  ride.pos = 0;
  if (ride.was !== undefined) ride.was -= back;
  if (ride.before !== undefined) ride.before -= back;
  delete ride.wrap;
  if (ride.held !== undefined && ride.held >= len - EPS) ride.held = 0;
  if (ride.left !== undefined && ride.left >= len - EPS) ride.left = 0;
}

/** Am Halt unterwegs bei `q` angekommen: Sie steht (`Ride.stay`); mit `Ride.offNext` steigt die Figur hier aus */
function haltHere(c: Ctx, s: Rider, ride: Ride, q: number, events: RideEvents) {
  ride.stay = { at: q, since: s.tick };
  events.push(ev(c, 'halt', [s.player.x, s.player.y]));
  if (!ride.offNext) return;
  ride.phase = 'arrive';
  ride.at = s.tick;
}

/**
 * Ein Takt am Halt unterwegs: Sie steht (die Stände fürs Bild rücken nach, `still`); nach `HALT_HOLD` Takten fährt sie
 * sanft weiter (`Ride.held`, `Ride.left`), Ereignis `onward`. true: Sie steht noch (false auch ohne Halt)
 */
export function staying(c: Ctx, s: Rider, ride: Ride, events: RideEvents): boolean {
  const st = ride.stay;
  if (!st) return false;
  if (s.tick - st.since < HALT_HOLD) {
    still(ride);
    return true;
  }
  delete ride.stay;
  ride.left = st.at;
  ride.held = ride.pos;
  events.push(ev(c, 'onward', [s.player.x, s.player.y]));
  return false;
}

/**
 * Am Halt unterwegs (`Ride.stay`): Antippen des Fahrzeugs steigt gleich aus (`alight` am Halt), ein Pfeil weg vom
 * Fahrzeug auf ein freies Feld daneben ebenso (wie in den ersten 2 s nach dem Einsteigen, `leave`). Sonst nichts (false:
 * winken wie unterwegs)
 */
export function stayMove(
  c: Ctx,
  s: Rider,
  world: World,
  cmd: MoveCmd,
  events: RideEvents,
  alight: (c: Ctx, s: Rider, world: World, events: RideEvents) => void,
): boolean {
  const ride = s.ride!;
  const st = ride.stay;
  if (!st || ride.phase === 'arrive') return false; // nur am Halt unterwegs
  const len = c.r.path.length - 1;
  const at = haltAt(c.r, haltOf(st.at, len));
  if (cmd.tap) {
    if (cmd.ride !== c.id) return false;
    ride.phase = 'arrive'; // gelingt das Aussteigen nicht gleich (kein Feld frei), im nächsten Takt wieder
    ride.at = s.tick;
    alight(c, s, world, events);
    return true;
  }
  const p = s.player;
  const [tx, ty] = [p.x + DIRS[cmd.dir][0], p.y + DIRS[cmd.dir][1]];
  const off =
    !at.cells.has(key(tx, ty)) &&
    !c.r.on.has(key(tx, ty)) &&
    canStep(world, s.openGates, p.x, p.y, tx, ty) &&
    !occupied(s, tx, ty);
  if (!off) return false;
  delete s.ride;
  s.player = { x: tx, y: ty, dir: cmd.dir };
  s.stand = { ...s.stand, [c.id]: haltOf(st.at, len) };
  events.push(ev(c, 'leave', [tx, ty]));
  return true;
}

/**
 * Der Halt, an dem die Figur aussteigt: am Halt unterwegs dieser (`Ride.stay`), sonst der des Einsteigens (`Ride.halt`).
 * Undefined ohne Halte. Wohin das Fahrzeug die Figur am liebsten aussteigen lässt (`Vehicle.exit`), gilt nur am ersten
 * (`Parked.at` fehlt)
 */
export function alightAt(c: Ctx, ride: Ride): Parked | undefined {
  const h = ride.stay ? haltOf(ride.stay.at, c.r.path.length - 1) : ride.halt;
  return h === undefined ? undefined : haltAt(c.r, h);
}

/**
 * Eine leere Fahrt einer Schleife mit Halten (`Rider.empty` mit `Ride.halt`) ist angekommen oder endet gleich (`now`:
 * nachts, ohne Strecke): Sie steht danach an dem Halt, zu dem sie fuhr (`Rider.stand`). Ohne Halte nichts
 */
export function standAfter(s: Rider, e: Ride, now: boolean) {
  if (e.halt !== undefined && (now || e.phase === 'arrive')) s.stand = { ...s.stand, [e.id]: e.halt };
}

/** Ausgestiegen am Halt `at` einer Schleife mit Halten: Sie bleibt dort stehen (`Rider.stand`); ohne Halt nichts */
export function standAt(c: Ctx, s: Rider, at: Parked | undefined) {
  if (at) s.stand = { ...s.stand, [c.id]: at.at ?? 0 };
}

/**
 * Der nächste Halt voraus ab `pos` (Fortschritt), jeder Halt zählt: Dorthin fährt sie leer, nachdem die Figur per
 * Antippen unterwegs ausstieg, und bleibt dort stehen. Der erste liegt am Ende der Runde, es gibt also immer einen
 */
export function haltAhead(c: Ctx, pos: number): number {
  const len = c.r.path.length - 1;
  return haltOf(
    Math.min(
      ...haltsOf(c.r)
        .map((h) => ahead(h, len))
        .filter((q) => q >= pos - EPS),
    ),
    len,
  );
}

/**
 * Am Halt `at` steht sie, die Figur ist nah an einem anderen Halt (höchstens `TAP_REACH` Felder vom Sitz und näher als
 * an `at`): Sie fährt leer dorthin (`Rider.empty` mit `Ride.halt`, immer vorwärts, über das Ende der Runde mit
 * `Ride.wrap`) und bleibt dort stehen (`coast` in mitwachsen-ride-off.ts); bis sie dort ist, steigt niemand ein. Nie,
 * solange ein Fahrzeug leer fährt (`Rider.empty` hat nur einen Platz: sonst spränge ein anderes, das gerade leer seine
 * Runde zu Ende fährt, an seinen Halt zurück), die Figur fährt oder es Bettzeit ist (`Rider.late`: dann fährt nichts
 * mehr los, wie die Eichelgondel abends nur ihre Runde zu Ende fährt)
 */
export function fetchTo(c: Ctx, s: Rider, at: Parked) {
  if (!halted(c) || s.empty || s.ride || s.late) return;
  const p = s.player;
  const from = at.at ?? 0;
  let best: Parked | undefined;
  for (const h of haltsOf(c.r)) {
    const there = haltAt(c.r, h);
    const d = cheb(p.x, p.y, ...there.seat);
    if (h === from || d > TAP_REACH || d >= cheb(p.x, p.y, ...at.seat)) continue;
    if (!best || d < cheb(p.x, p.y, ...best.seat)) best = there;
  }
  if (!best) return;
  const to = best.at ?? 0;
  s.empty = {
    id: c.id,
    phase: 'go',
    at: s.tick,
    pos: from,
    speed: speedOf(c.v.spec, c.r, 0),
    to: 'home',
    feast: false,
    jingleAt: s.tick,
    greeted: [],
    halt: to,
    held: from,
    was: from,
    before: from,
    ...(to && to <= from && { wrap: true as const }),
  };
}
