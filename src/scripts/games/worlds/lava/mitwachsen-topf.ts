// Das Topfboot, die Rundfahrt der Lava-Welt (#125 Aufgabe 3, Topf A; bis dahin der Stapftopf aus #96 Aufgabe 7, der auf
// vier Beinen um den See stapfte) – rein, ohne DOM: was der Bau setzt (`placeTopf`: Steg am Vorderufer und drei
// Zahlensteine, vor der Suche, was man erreicht), was die Fahr-Engine über das Boot wissen muss (`topf`, `WorldRules.more`)
// und die Regeln zu Fuß (`topfBump`). Ein Kupfertopf ohne Beine schwimmt vor dem Steg auf der Lava; wer vom Steg
// hineinläuft oder ihn antippt, sitzt darin, und er gleitet einmal um die Insel des Kochtopfbergs und legt wieder am Steg
// an (`RideRoute.loop`). Er schwimmt (`RideRoute.air`): Die Figur steht in den Regeln auf dem Feld unter ihm, darunter
// ist Lava, die Höhe kennt nur das Bild. Er fährt mit der gemeinsamen Glättung wie der Glutballon (#125, „Fahrten wie Zug
// und Schlitten“): Die Runde ist eine glatte Ellipse (`roundPath`), die Felder folgen ihr (`cellsAlong`), er fährt sanft
// an und legt sanft an (`RideRoute.ease`), im Bild gleichmäßig (`RideRoute.seen`), und an jedem Höhepunkt wird er weich
// langsamer und wieder schneller (`RideRoute.slow`, Gleiten statt Stapfen). Er steht vom ersten Besuch der Lava-Welt an
// da (`RideSpec.always`, „Alles auf einmal“), seine Zahlensteine wählen die Runden (`Rider.laps`, nicht gespeichert).
// Unterwegs drei Höhepunkte mit den Ziffern 1 bis 3 (`marksOf`; Bild und Ton in mitwachsen-topf-look.ts): 1 an der
// Tierinsel, wo der Lavawal neben dem Boot auftaucht und pustet (fährt er dort vorbei, ist der Wal getroffen, `pass`;
// #137 Aufgabe 5, bis dahin saßen Glutschnecke und Glutklecks auf der Insel), 2 hinten eine große Blase im See, 3 der Kochtopfberg pustet zurück. Glitzi, der Begleiter, sitzt auf dem
// Deckelknauf (`RideSpec.perch`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Topfboot)

import { cellsAlong, roundPath, type Curve } from '../../../../lib/games/curve';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { LAVA } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { key } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import { lapsIn, type RideRoute, type Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import { SWIM_MARK, WAL, walCheerCell } from './mitwachsen-lava-schwimmer';
import { standHeight, type World } from '../../mitwachsen-world';

/** Kennung des Topfboots in `RIDES` (bis #125 der Stapftopf) */
export const TOPF = 'topf';
/** Sein Eintrag in `RIDES` */
export const TOPF_SPEC = RIDES.find((r) => r.id === TOPF)!;
/** So viele Warteplätze am Halt für folgende Tiere */
const SEATS = 8;

/**
 * Felder der Lava-Welt [quer, vom Tor weg] dieser Welt (gerechnet vom Bett im Dampftal, wie `wolkenField` der
 * Wolkenwelt); undefined ohne Lava-Welt
 */
export function lavaField(world: World): ((u: number, o: number) => Point) | undefined {
  const g = world.gates.get('lava');
  const bed = world.homes.lava?.bed;
  if (!g || !bed || world.realm(...bed) !== 'lava') return undefined;
  const across: Point = g.out[0] ? [0, 1] : [1, 0]; // wie das Raster des Gangs (mitwachsen-world.ts)
  const [bu, bo] = LAVA.bed;
  return (u, o) => [
    bed[0] + across[0] * (u - bu) + g.out[0] * (o - bo),
    bed[1] + across[1] * (u - bu) + g.out[1] * (o - bo),
  ];
}

/**
 * Begehbare Felder der Lava-Welt nah bei `p`, nicht auf `skip` und nicht auf dem Ring des Rundwegs (`Cell.lane`, dort
 * stünde ein wartendes Tier im Weg), die nächsten zuerst; auch für den Hebekran (mitwachsen-kran.ts)
 */
export function seatsNear(world: World, p: Point, skip: ReadonlySet<string>): Point[] {
  const out: Point[] = [];
  for (let d = 1; d <= 3 && out.length < SEATS; d++)
    for (let y = p[1] - d; y <= p[1] + d; y++)
      for (let x = p[0] - d; x <= p[0] + d; x++) {
        if (Math.max(Math.abs(x - p[0]), Math.abs(y - p[1])) !== d || skip.has(key(x, y))) continue;
        const c = world.cell(x, y);
        if (
          out.length < SEATS &&
          world.realm(x, y) === 'lava' &&
          !c.deco &&
          !c.lane &&
          standHeight(world, [], x, y) !== null
        )
          out.push([x, y]);
      }
  return out;
}

/** So viele Wegpunkte hat die Ellipse der Runde (gerundet mit `BEND` wird daraus eine glatte Runde) */
const POINTS = 16;
/** Halbmesser der Bögen an den Wegpunkten (Felder) */
export const BEND = 5;
/** Über so viele Felder fährt es sanft an und legt sanft an (`RideRoute.ease`) */
export const EASE = 6;

/** Der Bogen einer Runde und je Feld die Stelle darauf (`cellsAlong`); das Bild liest ihn (`topfBend`) */
export type Bend = { curve: Curve; arcs: readonly number[] };
const bends = new WeakMap<RideRoute, Bend>();
/** Der Bogen, dem die Runde `r` folgt (undefined: keine Runde des Topfboots) */
export const topfBend = (r: RideRoute): Bend | undefined => bends.get(r);

/**
 * Wegpunkte der Runde [quer, vom Tor weg]: eine Ellipse (`LAVA.topf.loop`) um die Mitte des Sees, vom vordersten Punkt
 * (gleich vor dem Steg) erst nach rechts, einmal herum und zurück zu ihm
 */
export function loopPoints(): [number, number][] {
  const [cu, co] = LAVA.lake.at;
  const { rx, ry } = LAVA.topf.loop;
  return Array.from({ length: POINTS + 1 }, (_, k) => {
    const a = -Math.PI / 2 + (2 * Math.PI * k) / POINTS;
    return [cu + rx * Math.cos(a), co + ry * Math.sin(a)];
  });
}

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Runde des Topfboots (je Welt einmal): vom Feld vor dem Steg einmal glatt um die Insel und zurück; jedes Feld darunter
 * ist Lava. Die Tiere warten neben dem Steg (nicht auf den Zahlensteinen, nicht auf dem Rundweg). Undefined ohne
 * Lava-Welt, ohne Steg oder wenn ein Feld der Runde keine Lava ist
 */
export function topfRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) routes.set(world, buildRoute(world));
  return routes.get(world) ?? undefined;
}

function buildRoute(world: World): RideRoute | null {
  const at = lavaField(world);
  const steg = at?.(...LAVA.topf.halt);
  if (!at || !steg || world.cell(...steg).deco !== 'potstop') return null;
  const curve = roundPath(
    loopPoints().map(([u, o]) => at(u, o)),
    BEND,
  );
  const { path, arcs } = cellsAlong(curve);
  const seat = path[0]!;
  if (Math.abs(seat[0] - steg[0]) + Math.abs(seat[1] - steg[1]) !== 1) return null; // gleich vor dem Steg
  if (path.some(([x, y]) => world.cell(x, y).ground !== 'lava')) return null;
  const on = new Set(path.map((p) => key(...p)));
  const seats = seatsNear(world, steg, new Set([...on, ...stonesIn(world).map((p) => key(...p))]));
  const r: RideRoute = {
    path,
    stops: { home: seat, out: seat },
    shed: [],
    seats: { home: seats, out: seats },
    on,
    solo: true,
    loop: true,
    air: true, // schwimmt: Die Figur steht in den Regeln auf der Lava darunter, die Höhe kennt nur das Bild
    ease: EASE,
    seen: arcs,
    slow: { at: marksAt(path, at), width: LAVA.topf.slow },
  };
  bends.set(r, { curve, arcs });
  return r;
}

/** Die Zahlensteine einer Welt in der Reihe 1 bis 3 (leer ohne Lava-Welt oder ohne Topfboot) */
export function stonesIn(world: World): Point[] {
  const at = lavaField(world);
  return at ? LAVA.topf.stones.map(([u, o]) => at(u, o)).filter((p) => world.cell(...p).deco === 'potstone') : [];
}

/**
 * Die drei Höhepunkte als Fortschritt auf der Runde (Stelle in `path`, aufsteigend): je das Feld der Runde am nächsten
 * bei `LAVA.topf.marks` (1 an der Tierinsel, 2 hinten an der Blase, 3 am Kochtopfberg), ohne Anfang und Ende am Steg
 */
function marksAt(path: readonly Point[], at: (u: number, o: number) => Point): number[] {
  return LAVA.topf.marks.map(([u, o]) => {
    const [x, y] = at(u, o);
    let best = 1;
    for (let i = 1; i < path.length - 1; i++) {
      const [px, py] = path[i]!;
      const [bx, by] = path[best]!;
      if (Math.hypot(px - x, py - y) < Math.hypot(bx - x, by - y)) best = i;
    }
    return best;
  });
}

/** Die drei Höhepunkte als Fortschritt auf der Runde (aufsteigend); leer ohne Topfboot */
export const marksOf = (world: World): readonly number[] => topfRoute(world)?.slow?.at ?? [];

/** Die Tierinsel einer Welt (undefined ohne Lava-Welt oder ohne Insel) */
export function isletIn(world: World): Point | undefined {
  const p = lavaField(world)?.(...LAVA.topf.islet);
  return p && world.cell(...p).deco === 'potisle' ? p : undefined;
}

/** Wer am ersten Höhepunkt neben dem Boot auftaucht (#137 Aufgabe 5: der Lavawal; bis dahin Glutschnecke und Glutklecks) */
export const ISLE_FOLK = [WAL] as const;

/**
 * Am ersten Höhepunkt fährt das Boot langsam an der Tierinsel vorbei: Der Lavawal, der ein Stück vor ihm herschwimmt,
 * taucht auf und pustet seine Feuerfontäne (`cheer`; im Bild, ein Herz steigt über ihm auf, `walCheerCell`), und war er
 * noch nicht getroffen, ist er es jetzt (zu Fuß nur vom Ufer, wenn er vorbeischwimmt: `walShore`) – mit dem Klang des ersten Treffens und
 * gleich gespeichert (`persist`), auch mitten in einer späteren Fahrt. Höchstens einmal je Vorbeifahrt der Klang des
 * ersten Treffens (`first`). Kein Ereignis `sing`: Er ist kein Tier, das umherläuft (`LAVA_SWIMMERS`)
 */
const pass: NonNullable<Vehicle['pass']> = (s, world, from, events) => {
  const ride = s.ride;
  const isle = isletIn(world);
  const m = marksOf(world)[0];
  if (!ride || !isle || m === undefined || !(from < m && m <= ride.pos)) return;
  const [x, y] = walCheerCell(world) ?? isle;
  let rang = false; // der Klang des ersten Treffens: höchstens einmal je Vorbeifahrt
  for (const who of ISLE_FOLK) {
    const fresh = !s.met.includes(who);
    if (fresh) s.met = [...s.met, who].sort();
    const first = fresh && !rang;
    rang ||= fresh;
    events.push({
      type: 'ride',
      what: 'cheer',
      id: TOPF,
      x,
      y,
      who,
      ...(fresh && { persist: true as const }),
      ...(first && { first: true as const }),
    });
  }
};

/**
 * Das Topfboot für die Fahr-Engine: Eintrag, Runde, aussteigen neben dem Steg, Runden der Zahlensteine, an der Tierinsel
 * vorbei (`pass`)
 */
export const topf: Vehicle = {
  spec: TOPF_SPEC,
  route: topfRoute,
  exit: (_, world) => topfRoute(world)?.seats.home ?? [],
  landed(s) {
    s.packs = withRiddenAlways(s.packs, TOPF);
  },
  laps: (s) => lapsIn(s.laps?.[TOPF]),
  pass,
};

/**
 * Bei jedem Schritt (`WorldRules.bump`, nie ein Halt): auf einem Zahlenstein so viele Runden (Ereignis `potstone`,
 * nicht gespeichert), vom ersten Besuch an
 */
export const topfBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (!walks) return false;
  if (c.deco === 'potstone' && c.note) {
    s.laps = { ...s.laps, [TOPF]: c.note };
    events.push({ type: 'potstone', x, y, n: c.note });
  }
  return false;
};

/**
 * Begegnung mit dem Lavawal (#137 Aufgabe 5): Sicher getroffen wird er vom Topfboot aus (vom Ufer nur, wenn er gerade vorbeischwimmt), also führt Glitzi zum Boot vor dem Steg,
 * bis der Wal getroffen ist; er zeigt sich, statt zu rufen (höchstens ein leiser Ruf je Spieltag mit seiner Stimme)
 */
export const WAL_SIGHT: Sight = {
  id: 'lava:lavawal',
  cells: (world) => {
    const r = topfRoute(world);
    return r ? [r.stops.home] : [];
  },
  once: true,
  done: (s) => s.met.includes(WAL),
  call: (_, [x, y]) => ({ type: 'meet', x, y, voice: 'lavawal' }),
  color: SWIM_MARK,
  marks: () => [],
};

/**
 * Sehenswürdigkeit Zahlensteine: Sie locken vom ersten Besuch an (#96, „Alles auf einmal“), bis das Kind auf einen
 * getreten ist (der Ruf sind seine Töne). Der Halt lockt über `haltSight` (index.ts); kein `first`, kein Gold
 */
export const STONES_SIGHT: Sight = {
  id: 'lava:zahlensteine',
  cells: stonesIn,
  call: (world, [x, y]) => ({ type: 'potstone', x, y, n: world.cell(x, y).note ?? 1 }),
  color: TOPF_SPEC.color,
};
