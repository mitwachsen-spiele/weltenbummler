// Die Eichelgondel, die Rundfahrt der Wald-Welt (#147 Aufgabe 6, Entwurf E „Rundfahrt: die Eichelgondel“) – rein, ohne
// DOM: was die Fahr-Engine über die Gondel wissen muss (`krone`, `WorldRules.more`), die Regeln zu Fuß (`gondelBump`)
// und das Hinführen. Eine große Eichel steht auf ihrer Station am Südfuß des Riesenbaums, am Boden (Station und
// Baumscheiben setzt der Bau, mitwachsen-gondel-place.ts). Wer hineinläuft oder sie antippt, sitzt darin; sie hebt sanft
// ab und fährt niedrig über die Wipfel einmal rund (`RideRoute.loop`): über den Biberdamm, im Bogen hinter der Krone
// des Riesenbaums herum, über die Blätterlichtung und zurück auf die Station. Gebaut wie der Glutballon auf fester Runde
// (Plan, Aufgabe 6): Sie fliegt (`RideRoute.air`, die Figur steht in den Regeln auf dem Feld unter ihr, die Höhe kennt
// nur das Bild), die Runde ist aus Bögen (`roundPath`), die Felder folgen ihr (`cellsAlong`), sie hebt sanft ab und setzt
// sanft auf (`RideRoute.ease`), im Bild gleichmäßig (`RideRoute.seen`), und an jedem der drei Höhepunkte wird sie weich
// langsamer (`RideRoute.slow`). Seil und Masten (#168 Aufgabe C2) sind Bild und feste Felder neben der Runde
// (mitwachsen-gondel-seil-look.ts, mitwachsen-gondel-place.ts). Vom ersten Besuch an da (`RideSpec.always`), die Baumscheiben
// wählen die Runden (`Rider.laps`, nicht gespeichert). Glitzi sitzt oben auf dem Eichelhut (`RideSpec.perch`).
// Treffen aus der Gondel (Entwurf A): Ein Tier, das die Gondel nah überfliegt (`PASS` Felder), ist getroffen, mit seiner
// Stimme und gleich gespeichert; an jedem Höhepunkt antworten die Tiere dort und hüpfen (1 Biber und Waschbär am Damm, 2
// die jungen Spechte vorn am Stamm, 3 Rehkitz und Frischling auf der Lichtung).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Eichelgondel)

import { cellsAlong, roundPath, type Curve } from '../../../../lib/games/curve';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { WaldSpeciesId } from '../../../../data/games/mitwachsen-wald';
import type { Cell } from '../../mitwachsen-cell';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { key } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import { lapsIn, type RideRoute, type Rider, type Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import { standHeight, type World } from '../../mitwachsen-world';
import { decoCells } from './mitwachsen-wald-orte';
import { RIESEN_HULL, riesenCentre } from './mitwachsen-wald-baum-look';

/** Kennung der Eichelgondel in `RIDES` */
export const KRONE = 'krone';
/** Ihr Eintrag in `RIDES` */
export const KRONE_SPEC = RIDES.find((r) => r.id === KRONE)!;
/** So viele Warteplätze an der Station für folgende Tiere */
const SEATS = 8;
/** Halbmesser der Bögen an den Wegpunkten (Felder) */
export const BEND = 6;
/** Über so viele Felder hebt sie sanft ab und setzt sanft auf (`RideRoute.ease`) */
export const EASE = 8;
/** So nah (Felder, Schachbrett) am Feld unter der Gondel ist ein Tier überflogen: getroffen */
export const PASS = 1;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/**
 * Felder der Wald-Welt [quer, vom Riesenbaum weg] dieser Welt, gerechnet von der Station (wie `lavaField` vom Bett der
 * Lava-Welt: quer und vom Tor weg wie das Raster des Gangs, mitwachsen-world.ts); undefined ohne Wald-Welt oder Station
 */
export function waldField(world: World): ((u: number, v: number) => Point) | undefined {
  const g = world.gates.get('wald');
  const halt = decoCells(world, 'gondelhalt')[0];
  if (!g || !halt) return undefined;
  const across: Point = g.out[0] ? [0, 1] : [1, 0];
  const [su, sv] = WALD.station.at;
  return (u, v) => [
    halt[0] + across[0] * (u - su) + g.out[0] * (v - sv),
    halt[1] + across[1] * (u - su) + g.out[1] * (v - sv),
  ];
}

/** Der Bogen der Runde und je Feld die Stelle darauf (`cellsAlong`); das Bild liest ihn (`kroneBend`) */
export type Bend = { curve: Curve; arcs: readonly number[] };
const bends = new WeakMap<RideRoute, Bend>();
/** Der Bogen, dem die Runde `r` folgt (undefined: keine Runde der Eichelgondel) */
export const kroneBend = (r: RideRoute): Bend | undefined => bends.get(r);

/** Darf ein folgendes Tier hier an der Station warten? Begehbar, frei, in der Wald-Welt */
const seatable = (world: World, c: Cell, x: number, y: number) =>
  world.realm(x, y) === 'wald' && !c.deco && !c.solid && standHeight(world, [], x, y) !== null;

/**
 * Begehbare Felder der Wald-Welt nah bei der Station `p`, nicht auf `skip` (Runde, Baumscheiben), die nächsten zuerst:
 * dort warten folgende Tiere, dort steigt die Figur aus
 */
function seatsNear(world: World, p: Point, skip: ReadonlySet<string>): Point[] {
  const out: Point[] = [];
  for (let d = 1; d <= 3 && out.length < SEATS; d++)
    for (let y = p[1] - d; y <= p[1] + d; y++)
      for (let x = p[0] - d; x <= p[0] + d; x++)
        if (
          out.length < SEATS &&
          cheb([x, y], p) === d &&
          !skip.has(key(x, y)) &&
          seatable(world, world.cell(x, y), x, y)
        )
          out.push([x, y]);
  return out;
}

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Runde der Eichelgondel (je Welt einmal): von der Station einmal über die Wipfel und zurück auf die Station. Die Tiere
 * warten neben der Station (nicht auf den Baumscheiben, nicht unter der Runde). Undefined ohne Wald-Welt oder Station
 */
export function kroneRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) routes.set(world, buildRoute(world));
  return routes.get(world) ?? undefined;
}

function buildRoute(world: World): RideRoute | null {
  const at = waldField(world);
  if (!at) return null;
  const curve = roundPath(
    WALD.gondel.loop.map(([u, v]) => at(u, v)),
    BEND,
  );
  const { path, arcs } = cellsAlong(curve);
  const halt = path[0]!;
  if (world.cell(...halt).deco !== 'gondelhalt') return null;
  const on = new Set(path.map((p) => key(...p)));
  const seats = seatsNear(world, halt, new Set([...on, ...stonesIn(world).map((p) => key(...p))]));
  const r: RideRoute = {
    path,
    stops: { home: halt, out: halt },
    shed: [],
    seats: { home: seats, out: seats },
    on,
    solo: true,
    loop: true,
    air: true, // fliegt: Die Figur steht in den Regeln auf dem Feld darunter, die Höhe kennt nur das Bild
    ease: EASE,
    seen: arcs,
    slow: { at: marksAt(path, at), width: WALD.gondel.slow },
  };
  bends.set(r, { curve, arcs });
  return r;
}

/**
 * Die drei Höhepunkte als Fortschritt auf der Runde (Stelle in `path`, aufsteigend): je das Feld der Runde am nächsten
 * bei `WALD.gondel.marks` (1 Biberdamm, 2 Riesenkrone, 3 Blätterlichtung), ohne Anfang und Ende an der Station
 */
function marksAt(path: readonly Point[], at: (u: number, v: number) => Point): number[] {
  return WALD.gondel.marks.map(({ at: [u, v] }) => {
    const [x, y] = at(u, v);
    let best = 1;
    for (let i = 1; i < path.length - 1; i++) {
      const [px, py] = path[i]!;
      const [bx, by] = path[best]!;
      if (Math.hypot(px - x, py - y) < Math.hypot(bx - x, by - y)) best = i;
    }
    return best;
  });
}

/** Die drei Höhepunkte als Fortschritt auf der Runde (aufsteigend); leer ohne Gondel */
export const marksOf = (world: World): readonly number[] => kroneRoute(world)?.slow?.at ?? [];

/** Die Stellen der drei Höhepunkte in der Welt (Feld bei `WALD.gondel.marks`); leer ohne Wald-Welt */
export function markSpots(world: World): Point[] {
  const at = waldField(world);
  return at ? WALD.gondel.marks.map(({ at: [u, v] }) => at(u, v)) : [];
}

/** Die Baumscheiben einer Welt in der Reihe 1 bis 3 (leer ohne Wald-Welt oder ohne Gondel) */
export function stonesIn(world: World): Point[] {
  const at = waldField(world);
  return at ? WALD.gondel.stones.map(([u, v]) => at(u, v)).filter((p) => world.cell(...p).deco === 'gondelzahl') : [];
}

/** Ist das Tier eines, das man aus der Gondel treffen kann? Kein Bote, kein Mitfahrer, nichts in der Luft */
const meetable = (a: Rider['animals'][number]) => a.mode !== 'herald' && !a.aboard && !a.aloft && !a.buddy;

/**
 * Ein Tier antwortet der Gondel (`cheer`, es hüpft; im Bild mit Herz und Stimme, mitwachsen-gondel-look.ts). War es
 * noch nicht getroffen, ist es das jetzt, gleich gespeichert (`persist`); den Klang des ersten Treffens (`first`)
 * höchstens einmal je Takt (`rang`), so bleibt es leise
 */
function answer(
  s: Rider,
  a: Rider['animals'][number],
  events: Parameters<NonNullable<Vehicle['pass']>>[3],
  rang: { v: boolean },
) {
  const fresh = !s.met.includes(a.id);
  if (fresh) s.met = [...s.met, a.id].sort();
  const first = fresh && !rang.v;
  rang.v ||= fresh;
  events.push({
    type: 'ride',
    what: 'cheer',
    id: KRONE,
    x: a.x,
    y: a.y,
    who: a.id,
    ...(fresh && { persist: true as const }),
    ...(first && { first: true as const }),
  });
}

/** Wer antwortet am Höhepunkt `i`: Tiere der Arten dort im Umkreis (`WALD.gondel.marks`), die nächsten zuerst */
export function answerersAt(s: Pick<Rider, 'animals'>, world: World, i: number): Rider['animals'] {
  const mark = WALD.gondel.marks[i];
  const spot = markSpots(world)[i];
  if (!mark || !spot) return [];
  const kinds: readonly string[] = mark.who;
  return s.animals
    .filter((a) => meetable(a) && kinds.includes(a.species) && Math.hypot(a.x - spot[0], a.y - spot[1]) <= mark.r)
    .sort((a, b) => Math.hypot(a.x - spot[0], a.y - spot[1]) - Math.hypot(b.x - spot[0], b.y - spot[1]));
}

/**
 * Unterwegs (`Vehicle.pass`, je Takt): Jedes Tier, das die Gondel in diesem Takt nah überfliegt (`PASS` Felder um die
 * Felder unter ihr), ist getroffen; an einem Höhepunkt antworten die Tiere dort und hüpfen, getroffen oder nicht (so
 * sieht das Kind sie jede Runde). Schon getroffene Tiere unterwegs bleiben still. Wird es unterwegs Bettzeit
 * (`State.late`, Aufgabe 8, Entwurf E „Ins Bett“), fährt sie nur die laufende Runde zu Ende und hält an der Station
 */
const pass: NonNullable<Vehicle['pass']> = (s, world, from, events) => {
  const ride = s.ride;
  const r = kroneRoute(world);
  if (!ride || !r) return;
  if (s.late) delete ride.laps; // Bettzeit (Aufgabe 8): nur noch diese Runde zurück zur Station, dann hält sie
  const rang = { v: false };
  const done = new Set<string>();
  marksOf(world).forEach((m, i) => {
    if (!(from < m && m <= ride.pos)) return;
    for (const a of answerersAt(s, world, i)) {
      done.add(a.id);
      answer(s, a, events, rang);
    }
  });
  const len = r.path.length - 1;
  const cells = r.path.slice(Math.max(0, Math.floor(from)), Math.min(len, Math.floor(ride.pos)) + 1);
  for (const a of s.animals)
    if (!done.has(a.id) && meetable(a) && !s.met.includes(a.id) && cells.some((p) => cheb(p, [a.x, a.y]) <= PASS))
      answer(s, a, events, rang);
};

/**
 * Die Eichelgondel für die Fahr-Engine: Eintrag, Runde, aussteigen neben der Station, Runden der Baumscheiben, Treffen
 * im Vorbeifahren (`pass`)
 */
export const krone: Vehicle = {
  spec: KRONE_SPEC,
  route: kroneRoute,
  exit: (_, world) => kroneRoute(world)?.seats.home ?? [],
  landed(s) {
    s.packs = withRiddenAlways(s.packs, KRONE);
  },
  laps: (s) => (s.late ? 1 : lapsIn(s.laps?.[KRONE])), // zur Bettzeit nur eine Runde (Aufgabe 8)
  pass,
  offAt: (_, world, i) => {
    const p = kroneRoute(world)?.path[i];
    return !!p && landable(world, p);
  },
};

/** So viele Felder um das Feld, auf dem sie zum Aussteigen per Antippen aufsetzt, steht kein Baum (#168 Aufgabe C5) */
export const CLEAR = 2;

/**
 * Darf die Gondel zum Aussteigen per Antippen (#168 Aufgabe C5) auf das Feld `p` unter ihr hinab? Fester Boden ohne
 * Wasser; darauf und rundherum nichts (kein Mast, kein Busch, kein Stein), im Umkreis von `CLEAR` Feldern kein Baum
 * (sie sinkt an ihrem Bügel senkrecht hinab und streift keine Krone) und nicht unter der Krone des Riesenbaums
 */
export function landable(world: World, [x, y]: Point): boolean {
  const c = world.cell(x, y);
  if (c.ground === 'water' || standHeight(world, [], x, y) === null) return false;
  const tree = riesenCentre(world);
  if (tree && cheb([x, y], [tree[0], tree[1]]) <= RIESEN_HULL.x[1] + CLEAR) return false;
  for (let dy = -CLEAR; dy <= CLEAR; dy++)
    for (let dx = -CLEAR; dx <= CLEAR; dx++) {
      const deco = world.cell(x + dx, y + dy).deco;
      if (deco && (deco === 'tree' || deco === 'riesenstamm' || cheb([dx, dy], [0, 0]) <= 1)) return false;
    }
  return true;
}

/**
 * Bei jedem Schritt (`WorldRules.bump`, nie ein Halt): auf einer Baumscheibe so viele Runden (Ereignis `gondelzahl`,
 * nicht gespeichert), vom ersten Besuch an
 */
export const gondelBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (!walks) return false;
  if (c.deco === 'gondelzahl' && c.note) {
    s.laps = { ...s.laps, [KRONE]: c.note };
    events.push({ type: 'gondelzahl', x, y, n: c.note });
  }
  return false;
};

/**
 * Sehenswürdigkeit Baumscheiben: Sie locken vom ersten Besuch an, bis das Kind auf eine getreten ist (der Ruf sind ihre
 * Töne). Die Station lockt über `haltSight` (index.ts); kein `first`, kein Gold
 */
export const STONES_SIGHT: Sight = {
  id: 'wald:gondelzahlen',
  cells: stonesIn,
  call: (world, [x, y]) => ({ type: 'gondelzahl', x, y, n: world.cell(x, y).note ?? 1 }),
  color: KRONE_SPEC.color,
};

/** Arten, die an einem Höhepunkt antworten (für Tests und Bild) */
export const MARK_SPECIES: readonly (readonly WaldSpeciesId[])[] = WALD.gondel.marks.map((m) => m.who);
