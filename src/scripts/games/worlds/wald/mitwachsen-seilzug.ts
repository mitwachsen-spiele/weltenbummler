// Der Seilzug am Riesenbaum der Wald-Welt (#161 Aufgabe B3, Wunsch des Sohnes vom 12.12.2026: „auf den Baum gezogen
// werden und oben drauf herumlaufen“) – rein, ohne DOM: seine Strecke, die begehbare Krone und was die Fahr-Engine über
// ihn wissen muss (`seilzug`, `WorldRules.more`). Vor der Mitte der Vorderseite des Stamms (vorn im Bild, wo keine
// Spechte sitzen und kein Ast trägt) hängt ein Weidenkorb am Seil; darüber hat das Blätterdach ein Loch (`shaftOf`), und
// oben auf der Krone steht neben dem Loch ein Galgen mit Rolle (Bild in mitwachsen-wald-baum-look.ts). Ein Spielgerät
// zwischen zwei Halten übereinander wie der Hebekran (`RideSpec.ferry`): unten am Fuß des Stamms (`home`) und oben im
// Loch (`out`), dasselbe Feld, 3,6 Blöcke höher (`RideRoute.deck`, die Höhe kennt nur das Bild). Wer unten in den Korb
// läuft oder ihn antippt, wird sanft hinaufgezogen und steigt oben auf die flache Krone aus; dort geht er nur über ihre
// Felder (`crownWalk`: alle Felder unter dem Dach, ohne das Loch und den Pfosten des Galgens), am Rand bleibt er
// freundlich stehen, nichts fällt; Tiere und Wurzeln darunter stören nicht. Zurück in den Korb, und es geht ebenso sanft
// hinunter. Der Korb kommt von selbst zur Ebene, auf der das Kind ist, sobald es nah am Loch steht. Gemeinsame Glättung
// wie Hebekran und Gondel: Die Strecke zählt die Höhe als Weg (`RideRoute.seen`), sanft anziehen und absetzen
// (`RideRoute.ease`), Tempo wie Schlitten und Zug, keine feste Dauer. Vom ersten Besuch an da; Glitzi sitzt auf dem
// Korbrand (`RideSpec.perch`), oben auf der Krone fliegt er neben dem Kind (worlds/wolken/mitwachsen-drache.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Seilzug und begehbare Krone)

import { liftBend, rememberBend } from '../../../../lib/games/bend';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { key } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { Deck, RideRoute, Vehicle } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';
import { crownCells, riesenCentre, shaftOf } from './mitwachsen-wald-baum-look';
import { pickApples } from './mitwachsen-wald-aepfel';

export { shaftOf, type Shaft } from './mitwachsen-wald-baum-look';

/** Kennung des Seilzugs in `RIDES` */
export const SEILZUG = 'seilzug';
/** Sein Eintrag in `RIDES` */
export const SEILZUG_SPEC = RIDES.find((r) => r.id === SEILZUG)!;
/** So viele Schritte hat die Strecke (dasselbe Feld, die Höhe kennt nur das Bild); die Höhe verteilt sich gleich darauf */
export const STEPS = 8;
/** Über so viele Schritte zieht er sanft an und setzt sanft ab: die halbe Strecke, sie ist kurz */
export const EASE = STEPS / 2;
/** So viele Warteplätze am Fuß für folgende Tiere */
const SEATS = 8;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Richtung vom Tor in den Wald, ohne Tor wie gerade hinter ihm */
const outOf = (world: World) => world.gates.get('wald')?.out ?? ([0, -1] as const);

/** Darf hier unten ein Tier warten oder die Figur aussteigen? Begehbarer Boden ohne Ding, in der Wald-Welt */
const plain = (world: World, x: number, y: number) => {
  const c = world.cell(x, y);
  return world.realm(x, y) === 'wald' && !c.deco && !c.solid && !c.perch && standHeight(world, [], x, y) !== null;
};

const walks = new WeakMap<World, Deck | null>();
/**
 * Die begehbare Krone (`Deck`): die ebene Oberseite des Blätterdachs (`WALD.tree.crown.top` über dem Hügel) und ihre
 * Felder, auf denen man oben geht: jedes Feld unter dem Dach außer dem Loch des Seilzugs und dem Pfosten des Galgens.
 * Je Welt einmal; null ohne Seilzug
 */
export function crownWalk(world: World): Deck | null {
  if (walks.has(world)) return walks.get(world)!;
  const s = shaftOf(world);
  const c = riesenCentre(world);
  let out: Deck | null = null;
  if (s && c) {
    const skip = new Set([key(...s.at), key(...s.post)]);
    const cells = crownCells(outOf(world))
      .map(([x, y]) => key(c[0] + x, c[1] + y))
      .filter((k) => !skip.has(k));
    out = { z: c[2] + WALD.tree.crown.top, cells: new Set(cells) };
  }
  walks.set(world, out);
  return out;
}

/** Felder neben dem Loch, auf die die Figur oben aussteigt: vom Stamm weg zuerst, dann zu den Seiten */
export function topExits(world: World): Point[] {
  const s = shaftOf(world);
  const deck = crownWalk(world);
  if (!s || !deck) return [];
  const [x, y] = s.at;
  return (
    [
      [x, y + 1],
      [x - 1, y],
      [x + 1, y],
    ] as Point[]
  ).filter((p) => deck.cells.has(key(...p)));
}

/** Begehbare Felder unten nah am Halt, die nächsten zuerst (vom Stamm weg vor den Seiten): Warteplätze und Aussteigen */
export function footSeats(world: World): Point[] {
  const s = shaftOf(world);
  if (!s) return [];
  const out: Point[] = [];
  for (let d = 1; d <= 3 && out.length < SEATS; d++)
    for (let dy = d; dy >= -d; dy--)
      for (const dx of [0, ...Array.from({ length: d }, (_, i) => [i + 1, -i - 1]).flat()]) {
        const p: Point = [s.at[0] + dx, s.at[1] + dy];
        if (out.length < SEATS && cheb(p, s.at) === d && plain(world, ...p)) out.push(p);
      }
  return out;
}

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke des Seilzugs (je Welt einmal): `STEPS` + 1 Mal das Feld des Lochs, von unten (`home`) nach oben (`out`); die
 * Höhe kennt nur das Bild (`liftOf`), gezählt wird sie als Weg (`seen`: gleichmäßig 0 bis 3,6). Oben die begehbare
 * Krone (`deck`). Undefined ohne Wald-Welt oder Riesenbaum
 */
export function seilzugRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) routes.set(world, buildRoute(world));
  return routes.get(world) ?? undefined;
}

function buildRoute(world: World): RideRoute | null {
  const s = shaftOf(world);
  const deck = crownWalk(world);
  if (!s || !deck || !topExits(world).length) return null;
  const rise = deck.z - s.floor;
  const seats = footSeats(world);
  // auf dem gemeinsamen Bogen-Modul (#175 D1): ein stiller Punkt am Loch, nur die Höhe ändert sich (`liftBend`)
  return rememberBend<RideRoute>(
    {
      path: Array.from({ length: STEPS + 1 }, () => s.at),
      stops: { home: s.at, out: s.at },
      shed: [],
      seats: { home: seats, out: seats }, // folgende Tiere warten unten (oben ist nur die Figur)
      on: new Set([key(...s.at)]),
      solo: true,
      air: true, // schwebt: Die Figur steht in den Regeln auf dem Feld, die Höhe kennt nur das Bild
      ease: EASE,
      seen: Array.from({ length: STEPS + 1 }, (_, i) => (rise * i) / STEPS),
      deck,
    },
    liftBend(s.at, STEPS, rise),
  );
}

/** Höhe des Korbbodens über dem Boden am Fuß bei Fortschritt `p` einer Fahrt nach `to` (hinunter rückwärts) */
export function liftOf(world: World, p: number, to: 'home' | 'out'): number {
  const s = shaftOf(world);
  const deck = crownWalk(world);
  if (!s || !deck) return 0;
  const q = Math.max(0, Math.min(STEPS, to === 'out' ? p : STEPS - p));
  return ((deck.z - s.floor) * q) / STEPS;
}

/**
 * Der Seilzug für die Fahr-Engine: Eintrag, Strecke, oben aussteigen neben dem Loch, unten vom Stamm weg; oben auf der
 * Krone kommen die Äpfel eines Nests in den Korb, wenn die Figur darauf geht (`tread`, #161 Aufgabe B4)
 */
export const seilzug: Vehicle = {
  spec: SEILZUG_SPEC,
  route: seilzugRoute,
  exit: (_, world, end) => (end === 'out' ? topExits(world) : footSeats(world)),
  tread: pickApples,
  landed(s) {
    s.packs = withRiddenAlways(s.packs, SEILZUG);
  },
};
