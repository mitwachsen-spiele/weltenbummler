// Stellplatz eines Fahrzeugs am Portalstein seiner Welt auf der Lichtung, das sein Feld nicht in die Lichtung legt (der
// Glutballon auf seinem Basaltkreis, #96 Aufgabe 6; Spec „Weltpfade und Stellplätze am Portalstein“: Stein, Fahrzeug und
// Pfad in einer Linie) – rein, für die Pakete. Eigene Datei, weil ein späteres Fahrzeug (der Traktor der Wald-Welt, #147
// Aufgabe 7) wissen muss, wo diese Plätze liegen, die Pakete einander aber nicht importieren: Beide rechnen hier nach
// derselben Regel. Nur Pakete und Tests importieren sie (Regel `ride-kit-is-for-packs`), so landet sie nie im Kern.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Glutballon, und „Die Wald-Welt“, Traktor)

import type { GateId, Point } from '../../data/games/mitwachsen';
import { platformCells } from './mitwachsen-portal';
import { key } from './mitwachsen-ride-kit';
import { line } from './mitwachsen-worldpath';
import { standHeight, type World } from './mitwachsen-world';

/** Halt auf der Lichtung: höchstens so weit (Luftlinie) vom Portalstein seiner Welt (sonst doppelt so weit) */
export const STOP_REACH = 12;
/** So viele Felder ringsum (Schachbrett) ist ein Stellplatz breit: 3 × 3 */
export const CIRCLE = 1;
/** Welten, deren Fahrzeug so auf der Lichtung steht: die Lava-Welt (Glutballon) */
export const STANDS: readonly GateId[] = ['lava'];

/** Die Felder eines Stellplatzes um `at` (3 × 3) */
export const circleOf = ([x, y]: Point): Point[] => {
  const out: Point[] = [];
  for (let dy = -CIRCLE; dy <= CIRCLE; dy++) for (let dx = -CIRCLE; dx <= CIRCLE; dx++) out.push([x + dx, y + dy]);
  return out;
};

/**
 * Darf auf (x, y) ein Stellplatz liegen? Begehbar auf der Lichtung, nichts darauf (Ding, Plattform, Torplatte, Gleis,
 * Halt oder Strecke eines anderen Fahrzeugs, Klangstein samt Nachbarn), kein Wasser daneben, nicht auf der Wiese oder im
 * Kreis der Portalsteine (`portalRing` + 2 ums Bett)
 */
function free(world: World, busy: ReadonlySet<string>, [x, y]: Point): boolean {
  const home = world.homes.lichtung;
  if (Math.hypot(x - home.bed[0], y - home.bed[1]) <= home.portalRing + 2) return false;
  return circleOf([x, y]).every(([cx, cy]) => {
    const c = world.cell(cx, cy);
    return (
      c.region === 'lichtung' &&
      world.realm(cx, cy) === 'lichtung' &&
      standHeight(world, [], cx, cy) !== null &&
      !c.deco &&
      !c.portal &&
      !c.plate &&
      !c.ride &&
      !c.rail &&
      !c.stop &&
      !c.lane &&
      !c.garden &&
      !busy.has(key(cx, cy)) &&
      [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => world.cell(cx + dx, cy + dy).ground !== 'water'))
    );
  });
}

/** Das nächste Feld um `at` (Luftlinie höchstens `reach`), das `ok` ist; bei Gleichstand nach x, dann y */
export function nearest([hx, hy]: Point, reach: number, ok: (p: Point) => boolean): Point | null {
  const near: { p: Point; d: number }[] = [];
  for (let dy = -reach; dy <= reach; dy++)
    for (let dx = -reach; dx <= reach; dx++) near.push({ p: [hx + dx, hy + dy], d: Math.hypot(dx, dy) });
  near.sort((a, b) => a.d - b.d || a.p[0] - b.p[0] || a.p[1] - b.p[1]);
  return near.find(({ p, d }) => d <= reach && ok(p))?.p ?? null;
}

const stands = new WeakMap<World, Map<GateId, Point | null>>();

/**
 * Stellplatz am Portalstein der Welt `gate` (je Welt und Tor einmal): zuerst auf der Linie des Weltpfads vom Portalstein
 * zum Tor bis `STOP_REACH` weit das nächste freie Feld am Stein (Stein, Fahrzeug und Pfad in einer Reihe); ist dort
 * nichts frei, so nah wie möglich am Stein, höchstens `STOP_REACH` weit, sonst doppelt so weit. Undefined ohne Portal
 * oder Platz
 */
export function portalStand(world: World, gate: GateId): Point | undefined {
  let all = stands.get(world);
  if (!all) stands.set(world, (all = new Map<GateId, Point | null>()));
  if (!all.has(gate)) all.set(gate, findStand(world, gate));
  return all.get(gate) ?? undefined;
}

function findStand(world: World, gate: GateId): Point | null {
  const portal = world.portals.get(gate);
  if (!portal) return null;
  const plates = [...world.portals.values()].flatMap((p) =>
    [p.gate, p.home].flatMap((c) => platformCells(c).map((f) => key(f.x, f.y))),
  );
  const stones = [...world.stones.values()].flatMap((p) => circleOf(p).map((q) => key(...q)));
  const busy = new Set([...plates, ...stones]);
  const ok = (p: Point) => free(world, busy, p);
  const [hx, hy] = portal.home;
  const far = ([x, y]: Point) => Math.hypot(x - hx, y - hy);
  const row = line(portal.home, portal.gate).filter((p) => far(p) <= STOP_REACH);
  return row.find(ok) ?? nearest(portal.home, STOP_REACH, ok) ?? nearest(portal.home, 2 * STOP_REACH, ok);
}
