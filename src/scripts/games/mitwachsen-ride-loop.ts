// Eine Rundfahrt mit Halten einer Welt (#235 W8, aus der Dattelbahn der Wüste gezogen, #217 Aufgabe 8) – rein, ohne DOM,
// für Pakete: aus der gelegten Runde (`Laid`, vom Paket gelegt) und den Sitzen der Halte die Strecke für die Fahr-Engine
// (`haltLoop`: Schleife mit Halten, `RideRoute.halts`, Tempo aus dem Bogen, `paceOf`, keine feste Dauer, sanft an
// jedem Halt über `ease`), je Welt einmal (`perWorld`); die Felder um einen Sitz, auf denen man wartet oder aussteigt
// (`nearby`); im Ton die Glocke am Halt nur, wenn das Kind dort zu Fuß wartet (`haltBell`), und was die Ansicht zu
// einem Ereignis einer Rundfahrt zeigt (`loopFx`). Was ein Fahrzeug davon unterscheidet (welche Felder die Runde tragen,
// was ein Halt außer seinem Sitz hat, wer daneben wartet, sein Signal), sagt sein Paket. Pakete importieren einander
// nicht, darum liegt das hier: die Dattelbahn der Wüste (worlds/sand/mitwachsen-dattelbahn.ts) und das Glasbodenboot
// der Wasserwelt (worlds/wasser/mitwachsen-wasser-boot.ts) fahren darauf.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Schleife mit Halten“, „Die Wüstenwelt“, Dattelbahn, und „Die
// Wasserwelt“, Glasbodenboot)

import type { Point } from '../../data/games/mitwachsen';
import { SLOW_WIDTH, WIDE, rememberBend, type Laid } from '../../lib/games/bend';
import { paceOf } from '../../lib/games/bend-stair';
import type { Cell } from './mitwachsen-cell';
import type { RideEvent } from './mitwachsen-pack-types';
import { TAP_REACH, key, loopOk } from './mitwachsen-ride-kit';
import type { RideFx } from './mitwachsen-ride-view';
import type { RideRoute } from './mitwachsen-rider';
import type { State } from './mitwachsen-state';
import { standHeight, type World } from './mitwachsen-world';
import type { Scored } from './sfx';

/** So viele Warteplätze am ersten Halt für folgende Tiere */
export const LOOP_WAIT = 8;

/**
 * Felder höchstens `reach` weit um den Sitz `seat` (Schachbrett), auf denen man steht, nicht auf der Runde (`on`) und
 * nach dem Paket passend (`fits`, mit der Höhe zum Stehen `z`), die nächsten zuerst: Warteplätze und Aussteigen
 */
export function nearby(
  world: World,
  [sx, sy]: Point,
  on: ReadonlySet<string>,
  reach: number,
  fits: (c: Cell, x: number, y: number, z: number) => boolean,
): Point[] {
  const out: { p: Point; d: number }[] = [];
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) {
      const [x, y] = [sx + dx, sy + dy];
      if ((!dx && !dy) || on.has(key(x, y))) continue;
      const z = standHeight(world, [], x, y);
      if (z !== null && fits(world.cell(x, y), x, y, z)) out.push({ p: [x, y], d: Math.hypot(dx, dy) });
    }
  return out.sort((a, b) => a.d - b.d).map((o) => o.p);
}

/** Ein Halt der Runde: welcher (`halt`), sein Sitz auf der Runde (`seat`) und sein Fortschritt auf ihr (`at`, der erste 0) */
export type LoopStop<H extends string> = { halt: H; seat: Point; at: number };

/** Was ein Paket über seine Rundfahrt mit Halten sagt */
export type HaltLoopSpec<H extends string, X extends object> = {
  /** die gelegte Runde: `path` beginnt und endet am Sitz des ersten Halts */
  laid: Laid;
  /** trägt dieses Feld die Runde (Gleis, freies Wasser …)? Sonst gibt es keine */
  fits: (p: Point) => boolean;
  /** die Halte, der erste zuerst */
  halts: readonly H[];
  /** der Sitz des Halts `halt` in dieser Welt */
  seatOf: (halt: H) => Point;
  /** was der Halt außer seinem Sitz hat (Bohle, Planken …); undefined: Den Halt gibt es nicht, dann keine Runde */
  more: (halt: H, seat: Point) => X | undefined;
  /** die Warteplätze am ersten Halt um `home` (höchstens `LOOP_WAIT` davon) */
  wait: (home: Point, on: ReadonlySet<string>) => Point[];
  /** so weit fahren Teile vor und hinter dem Sitz (`paceOf`) */
  hitch: number;
  /** über so viele Felder sanft an und ab (`RideRoute.ease`) */
  ease: number;
  /** belegt am Halt nur seinen Sitz (`RideRoute.solo`) */
  solo?: boolean;
  /** schwimmt oder fliegt: die Höhe kennt nur das Bild (`RideRoute.air`) */
  air?: boolean;
};

/**
 * Die Strecke einer Rundfahrt mit Halten für die Fahr-Engine: vom Sitz am ersten Halt einmal herum zurück dorthin, mit
 * den weiteren Halten (`RideRoute.halts`), Tempo aus dem Bogen (`paceOf`); dazu die Halte der Reihe der Runde nach.
 * Null, wenn ein Feld die Runde nicht trägt, ein Halt fehlt oder nicht auf der Runde liegt oder die Schleife ihre Form
 * nicht hält (`loopOk`)
 */
export function haltLoop<H extends string, X extends object>(
  spec: HaltLoopSpec<H, X>,
): { r: RideRoute; stops: (LoopStop<H> & X)[] } | null {
  const { laid, halts, ease } = spec;
  const { path } = laid;
  const home = path[0];
  if (!home || path.length < 3 || !path.every(spec.fits)) return null;
  const same = (p: Point, q: Point) => p[0] === q[0] && p[1] === q[1];
  const stops: (LoopStop<H> & X)[] = [];
  for (const [n, halt] of halts.entries()) {
    const seat = spec.seatOf(halt);
    const at = n === 0 ? (same(seat, home) ? 0 : -1) : path.findIndex((p, k) => k > 0 && same(p, seat));
    const more = at < 0 ? undefined : spec.more(halt, seat);
    if (!more) return null;
    stops.push({ ...more, halt, seat, at });
  }
  stops.sort((a, b) => a.at - b.at);
  const on = new Set(path.map((p) => key(...p)));
  const seats = spec.wait(home, on).slice(0, LOOP_WAIT);
  const r: RideRoute = {
    path,
    stops: { home, out: home },
    shed: [],
    seats: { home: seats, out: seats },
    on,
    ...(spec.solo && { solo: true }),
    loop: true,
    ...(spec.air && { air: true }),
    halts: stops.slice(1).map((s) => s.at),
    ease,
    ...paceOf(laid, spec.hitch, WIDE, SLOW_WIDTH, ease),
  };
  if (!loopOk(r)) return null;
  return { r: rememberBend(r, { curve: laid.curve, arcs: laid.arcs }), stops };
}

/** Je Welt einmal gebaut (`build`, null: gibt es dort nicht) */
export function perWorld<T extends object>(build: (world: World) => T | null): (world: World) => T | undefined {
  const memo = new WeakMap<World, T | null>();
  return (world) => {
    if (!memo.has(world)) memo.set(world, build(world));
    return memo.get(world) ?? undefined;
  };
}

/**
 * Die Glocke `bell` am Halt (`halt`): nur, wenn das Fahrzeug leer an dem Halt ankommt, an dem das Kind zu Fuß wartet
 * (höchstens `TAP_REACH` Felder vom Sitz); am Halt unterwegs mit dem Kind und leer an einem anderen Halt still
 */
export function haltBell(e: RideEvent, state: Pick<State, 'ride' | 'player'> | undefined, bell: readonly Scored[]) {
  const near =
    !!state && !state.ride && Math.max(Math.abs(state.player.x - e.x), Math.abs(state.player.y - e.y)) <= TAP_REACH;
  return near ? [...bell] : [];
}

/**
 * Was die Ansicht zu einem Ereignis einer Rundfahrt `id` zeigt (ein anderes Fahrzeug: undefined): die Töne aus `scores`,
 * beim Aussteigen ein Herz über der Figur, beim Winken die Figur, beim Beiseitehüpfen das Tier, beim Schnarchen Zzz
 */
export function loopFx(
  id: string,
  scores: (e: RideEvent, state?: Pick<State, 'ride' | 'player'>) => Scored[],
): (e: RideEvent, state?: Pick<State, 'ride' | 'player'>) => RideFx | undefined {
  return (e, state) => {
    if (e.id !== id) return undefined;
    const score = scores(e, state);
    switch (e.what) {
      case 'alight':
        return { score, who: 'player', heart: true };
      case 'wave':
        return { score, who: 'player' };
      case 'shoo':
        return { score, who: e.who };
      case 'snore':
        return { score, zzz: true };
      default:
        return { score };
    }
  };
}
