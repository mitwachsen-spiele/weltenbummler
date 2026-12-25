// Die Dünenrutsche auf der großen Düne der Wüstenwelt (#217 Aufgabe 6, Plan docs/games/wuestenwelt.md, Entwurf Teil C
// „Rutsche“, Skizze 6) – rein, ohne DOM: ihre Strecke, ihre Form in der Höhe und was die Fahr-Engine über sie wissen
// muss (`duenenrutsche`, `WorldRules.more`). Vom ersten Besuch an da: Auf der Rückseite der großen Düne führt eine
// Treppe aus Sandsteinplatten hinauf, oben auf dem Gipfel liegt auf einer Sandsteinplatte eine runde Palmblatt-Schale.
// Wer auf sie geht oder sie antippt, setzt sich hinein (Glitzi neben das Kind, `RideSpec.perch`) und gleitet in zwei
// weiten Bögen durch eine geriffelte Sandrinne ohne Mittellinie hinab ins Sandkissen; dort steigt es aus, und die Schale
// liegt wieder oben. Nur bergab (`RideSpec.slide`, wie Rodelreifen, Obsidian- und Baumrutsche); in den ersten 2 s steigt
// ein Pfeil weg wieder aus. Aussteigen unterwegs per Antippen gibt es nicht: Rutschen halten nur an ihren Halten (wie alle
// Rutschen, #168 Aufgabe C5). Gemeinsame Glättung wie die Baumrutsche: Die Strecke zählt die Länge der Rinne samt Höhe als
// Weg (`RideRoute.seen`), sanft an- und auslaufen (`RideRoute.ease`), Tempo wie die Baumrutsche, keine feste Dauer. Die
// Höhe kennt nur das Bild (`slideZ`); die Bahn sind die Felder unter dem gemeinsamen Bogen (`slideLaid`), die Schale
// gleitet genau auf ihm. Unten antwortet sie still: gegen die Rinne ein Hüpfer und ein Herz, auf dem Sandkissen stiebt Sand.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Dünenrutsche)

import { rememberBend, type Laid } from '../../../../lib/games/bend';
import { arcAt } from '../../../../lib/games/curve';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { key } from '../../mitwachsen-ride-kit';
import { stageOf, withRide } from '../../mitwachsen-ride-save';
import type { RideEvents, RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';
import { CUSHION, SLAB, profileAt, slideLaid } from './mitwachsen-sand-rutsche-place';

/** Kennung der Dünenrutsche in `RIDES` */
export const DUENENRUTSCHE = 'duenenrutsche';
/** Ihr Eintrag in `RIDES` */
export const DUENEN_SPEC = RIDES.find((r) => r.id === DUENENRUTSCHE)!;
/**
 * Über so viele Felder läuft sie sanft an und aus, mit derselben Glättung wie alle Rutschen (`ramp`). Bis zum Review der
 * Wüste (#217) wie die Baumrutsche 3,5 Felder, ein gutes Viertel der Bahn: Im Spiel stand die Schale nach 2,8 s noch fast
 * am Start und war erst nach gut 6 s unten. Seit dem Review 2 Felder: Sie kommt schneller in Schwung
 */
export const EASE = 2;
/**
 * So viele Takte nach dem Einsteigen geht es los (`RideRoute.depart`; sonst 2 s wie alle Fahrzeuge): 1 s, so lange
 * steigt ein Pfeil weg auch wieder aus. Mit `EASE` ist die Schale gut 4,5 s nach dem Einsteigen unten (Plan: 4,5 s)
 */
export const DEPART_SLIDE = 10;
/** So viele Warteplätze am Fuß für folgende Tiere */
const SEATS = 8;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/**
 * Lagen der Wüste [quer, nach Norden] in Feldern dieser Welt (wie der Bau sie legt, `placeSand`: Raster des Gangs, vom
 * Zeltbett aus); undefined ohne Wüste
 */
export function sandField(world: World): ((u: number, v: number) => Point) | undefined {
  const g = world.gates.get('sand');
  const bed = world.homes.sand?.bed;
  if (!g || !bed || world.realm(...bed) !== 'sand') return undefined;
  const across: Point = g.out[0] ? [0, 1] : [1, 0]; // wie das Raster des Gangs (mitwachsen-world.ts)
  const [bu, bv] = SAND.bed;
  return (u, v) => [
    bed[0] + across[0] * (u - bu) + g.out[0] * (v - bv),
    bed[1] + across[1] * (u - bu) + g.out[1] * (v - bv),
  ];
}

/** Die Bahn in dieser Welt auf dem Bogen: Felder unter ihm, oben zuerst; leer ohne Wüste oder Rutsche */
type Slide = { path: readonly Point[]; laid?: Laid };
const slides = new WeakMap<World, Slide>();
function slideOf(world: World): Slide {
  let out = slides.get(world);
  if (out) return out;
  const at = sandField(world);
  const laid = at ? slideLaid(at) : undefined;
  const path = laid?.path ?? [];
  const last = path.length - 1;
  const ok =
    path.length > 2 &&
    path.every((p, i) => {
      const c = world.cell(...p);
      return (
        world.realm(...p) === 'sand' &&
        (i < last ? c.deco === 'duenenrutsche' && c.note === i : c.deco === 'duenenkissen')
      );
    });
  slides.set(world, (out = ok && laid ? { path, laid } : { path: [] }));
  return out;
}

/** Die Felder der Bahn in dieser Welt (unter ihrem Bogen), oben zuerst; leer ohne Wüste oder wenn der Bau sie nicht setzen konnte */
export const slideCells = (world: World): readonly Point[] => slideOf(world).path;

/** Der Bogen der Bahn mit der Stelle je Feld (`arcs`); undefined ohne Rutsche */
export const slideBend = (world: World): Pick<Laid, 'curve' | 'arcs'> | undefined => slideOf(world).laid;

/**
 * Höhe der Rinne (Oberseite, Blöcke wie `Cell.h`) an der Stelle `s` längs ihres Bogens (0 am Startplatz bis zur Länge
 * des Bogens am Sandkissen): oben auf der Platte des Startplatzes, unten auf dem Kissen, dazwischen wie eine Düne
 * geschwungen (`profileAt`). 0 ohne Rutsche
 */
export function slideZAt(world: World, s: number): number {
  const { path, laid } = slideOf(world);
  if (!laid) return 0;
  const top = world.cell(...path[0]!).h + SLAB;
  const foot = world.cell(...path.at(-1)!).h + CUSHION;
  return profileAt(top, foot, laid.curve.length, s);
}

/**
 * Höhe der Rinne bei Fortschritt `p` einer Fahrt (0 am Startplatz bis zur Zahl der Felder am Sandkissen, Stelle auf dem
 * Bogen aus `arcs`); 0 ohne Rutsche
 */
export function slideZ(world: World, p: number): number {
  const laid = slideOf(world).laid;
  return laid ? slideZAt(world, arcAt(laid.arcs, Math.max(0, Math.min(laid.arcs.length - 1, p)))) : 0;
}

/** Sichtbare Länge der Rinne bis zu jedem Feld der Bahn (längs des Bogens samt Höhe, fein aufsummiert; am Start 0) */
function seenOf(world: World, laid: Pick<Laid, 'arcs'>): number[] {
  const out = [0];
  const STEPS = 16;
  let acc = 0;
  for (let i = 0; i < laid.arcs.length - 1; i++) {
    const [a, b] = [laid.arcs[i]!, laid.arcs[i + 1]!];
    for (let k = 0; k < STEPS; k++) {
      const [s, t] = [a + ((b - a) * k) / STEPS, a + ((b - a) * (k + 1)) / STEPS];
      acc += Math.hypot(t - s, slideZAt(world, t) - slideZAt(world, s));
    }
    out.push(acc);
  }
  return out;
}

/** Begehbare Felder am Fuß, nah am Sandkissen, nicht auf der Bahn, gerade weiter zuerst: Aussteigen und Warteplätze */
export function footSeats(world: World): Point[] {
  const path = slideCells(world);
  if (path.length < 2) return [];
  const end = path.at(-1)!;
  const before = path.at(-2)!;
  const [dx, dy] = [end[0] - before[0], end[1] - before[1]];
  const on = new Set(path.map((p) => key(...p)));
  const ok = (p: Point) => {
    const c = world.cell(...p);
    return (
      !on.has(key(...p)) &&
      world.realm(...p) === 'sand' &&
      !c.deco &&
      !c.solid &&
      Math.abs((standHeight(world, [], ...p) ?? 99) - world.cell(...end).h) <= 1
    );
  };
  // gerade weiter, dann zu den Seiten des Kissens, dann alles bis 3 Felder weit
  const first: Point[] = [
    [end[0] + dx, end[1] + dy],
    [end[0] - dy, end[1] + dx],
    [end[0] + dy, end[1] - dx],
  ];
  const out = first.filter(ok);
  for (let d = 1; d <= 3 && out.length < SEATS; d++)
    for (let y = end[1] - d; y <= end[1] + d; y++)
      for (let x = end[0] - d; x <= end[0] + d; x++) {
        const p: Point = [x, y];
        if (out.length < SEATS && cheb(p, end) === d && ok(p) && !out.some((q) => key(...q) === key(...p))) out.push(p);
      }
  return out;
}

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke der Dünenrutsche (je Welt einmal): vom Startplatz (`home`, oben auf dem Gipfel) bis auf das Sandkissen
 * (`out`); die Höhe kennt nur das Bild (`slideZ`), gezählt wird die Rinne samt Höhe als Weg (`seen`). Undefined ohne
 * Wüste oder Rutsche
 */
export function duenenRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) routes.set(world, buildRoute(world));
  return routes.get(world) ?? undefined;
}

function buildRoute(world: World): RideRoute | null {
  const { path, laid } = slideOf(world);
  if (!laid) return null;
  const seats = footSeats(world);
  const r: RideRoute = {
    path,
    stops: { home: path[0]!, out: path.at(-1)! },
    shed: [],
    seats: { home: seats, out: seats }, // oben ist nur die Figur; folgende Tiere warten unten am Kissen
    on: new Set(path.map((p) => key(...p))),
    solo: true,
    ease: EASE,
    depart: DEPART_SLIDE,
    seen: seenOf(world, laid),
  };
  return rememberBend(r, { curve: laid.curve, arcs: laid.arcs });
}

/** Die Dünenrutsche für die Fahr-Engine (`pack.rules.more`): nach der ersten Fahrt gemerkt (`offen`, gespeichert) */
export const duenenrutsche: Vehicle = {
  spec: DUENEN_SPEC,
  route: duenenRoute,
  exit: (_, world, end) => (end === 'out' ? footSeats(world) : []),
  landed(s) {
    if (!stageOf(s.packs, DUENENRUTSCHE)) s.packs = withRide(s.packs, DUENENRUTSCHE, 'offen');
  },
  foot: duenenFoot,
};

/**
 * Unten antwortet sie sanft, ohne Fahrt (`Vehicle.foot`): Wer gegen die Rinne läuft, stupst sie an (`nudge`: ein Hüpfer
 * und ein Herz, still) und bleibt stehen; wer auf das Sandkissen tritt, lässt Sand stieben (`arrive` wie beim Aufsetzen
 * der Schale, still) und geht weiter. Den Startplatz beantwortet die Fahr-Engine (dort ist ihr Halt)
 */
export function duenenFoot(s: Pick<Rider, 'animals'>, world: World, x: number, y: number, events: RideEvents) {
  const path = slideCells(world);
  const i = path.findIndex((p) => p[0] === x && p[1] === y);
  if (i < 1) return false;
  if (i < path.length - 1) {
    events.push({ type: 'ride', what: 'nudge', id: DUENENRUTSCHE, x, y });
    return true;
  }
  // auf dem Kissen steht ein Tier: Dann gilt die Begegnung, kein Sand
  if (!s.animals.some((a) => a.x === x && a.y === y && !a.aloft))
    events.push({ type: 'ride', what: 'arrive', id: DUENENRUTSCHE, x, y });
  return false;
}
