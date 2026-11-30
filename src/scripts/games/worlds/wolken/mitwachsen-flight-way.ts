// Glitzis gerader Weg aus Gletschertal und Grotte (#52, Umbau U8, docs/games/wolkenwelt.md, Plan Teil C „Schritt G2“) –
// rein, ohne DOM: Als Begleiter fliegt er von dort bis auf sein Kissen am Wolkenbett, gerade über die Felsen bis an die
// Tür des Wolkentors (`legOf`), dann durch den Gang, aber nur, wenn jedes Feld dieses geraden Stücks erkundet ist, zu
// einer offenen Gegend gehört (nie Land hinter einem geschlossenen Tor) und keine Torplatte ist (`glides`). Sonst fliegt
// er wie heute durch die Tür seiner Welt, vor die Bucht des Wolkentors und durch den Gang (mitwachsen-flight.ts). Der
// Nebel gehört der Ansicht; die Regeln sehen ihn nur in `HeraldRules.step` (`explored`): Dort entscheidet Glitzi,
// solange er nicht fliegt (`decide` in mitwachsen-drache.ts), und die Strecke liest die Entscheidung (`glides`). Im
// Flug bleibt sie stehen, so wechselt die Strecke nie unterwegs. Über Erkundetem lichtet sich im Flug kein Nebel
// (`liftAt` in mitwachsen-fog.ts): Der gerade Weg deckt nichts auf.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi fliegt)

import { flightPath } from '../../../../lib/games/flight';
import { REGIONS, type GateId, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { BESIDE, plateRow } from '../../mitwachsen-bay';
import { standHeight, type GatePlace, type World } from '../../mitwachsen-world';

export const add = (p: Point, d: Point, k: number): Point => [p[0] + d[0] * k, p[1] + d[1] * k];
/** quer zum Tor (wie `plateRow`: u wächst nach [−out.y, out.x]) */
export const perp = (g: Pick<GatePlace, 'out'>): Point => [-g.out[1], g.out[0]];
/** Feld des Tors `g` bei Reihe `t` (0: Tür, positiv in den Gang, negativ zur Lichtung) und quer `u` */
export const gateAt = (g: Pick<GatePlace, 'mid' | 'out'>, t: number, u: number): Point =>
  add(add(g.mid, g.out, t), perp(g), u);
const stands = (world: World, [x, y]: Point) => standHeight(world, [], x, y) !== null && !world.cell(x, y).plate;

/** Seite neben der Torplatte, auf der er landet (`BESIDE`, sonst die andere); null, wenn keine begehbar ist */
export function sideOf(world: World, g: GatePlace): number | null {
  return [BESIDE, -BESIDE].find((u) => stands(world, plateRow(g, u))) ?? null;
}

/** Gletschertal und Grotte: die Betten, von denen er gerade über die Felsen fliegen kann */
export const AFAR: readonly RegionId[] = ['eis', 'hoehle'];

/**
 * Das gerade Stück vom Kissen `from` am Bett von Gletschertal oder Grotte bis an die Tür des Wolkentors (auf der Seite
 * der Landung): seine Felder, ob eins davon eine Torplatte ist, und die Tore, hinter denen seine Felder liegen (offen
 * müssen sie alle sein); null ohne Wolkentor oder Platz neben der Platte
 */
export type Leg = { cells: readonly Point[]; plate: boolean; gates: ReadonlySet<GateId>; door: Point; u: number };

const legs = new WeakMap<World, Map<RegionId, Leg | null>>();

export function legOf(world: World, bett: RegionId, from: Point | null): Leg | null {
  let all = legs.get(world);
  if (!all) legs.set(world, (all = new Map<RegionId, Leg | null>()));
  if (!all.has(bett)) {
    const w = world.gates.get('wolken');
    const u = w && sideOf(world, w);
    let leg: Leg | null = null;
    if (w && from && u !== null && u !== undefined) {
      const door = gateAt(w, 0, u);
      const cells = flightPath([from, door]);
      const gates = new Set<GateId>();
      for (const [x, y] of cells) {
        const c = world.cell(x, y);
        const g = c.biome ?? REGIONS.find((r) => r.id === c.region)?.behind;
        if (g) gates.add(g);
      }
      leg = { cells, plate: cells.some(([x, y]) => !!world.cell(x, y).plate), gates, door, u };
    }
    all.set(bett, leg);
  }
  return all.get(bett) ?? null;
}

/** Geht der gerade Weg? Nie über eine Torplatte, nur über offene Gegenden und erkundete Felder */
export const clear = (
  leg: Leg | null,
  gates: readonly GateId[],
  explored: (x: number, y: number) => boolean,
): leg is Leg =>
  !!leg && !leg.plate && [...leg.gates].every((g) => gates.includes(g)) && leg.cells.every(([x, y]) => explored(x, y));

const chosen = new WeakMap<World, Partial<Record<RegionId, boolean>>>();
/** Entscheidung merken (`decide` in mitwachsen-drache.ts, nur solange er nicht fliegt) */
export const choose = (world: World, bett: RegionId, straight: boolean) => {
  let c = chosen.get(world);
  if (!c) chosen.set(world, (c = {}));
  c[bett] = straight;
};
/** Fliegt er von `bett` gerade über die Felsen? Ohne Entscheidung nicht (dann wie heute durch die Tür seiner Welt) */
export const glides = (world: World, bett: RegionId): boolean => !!chosen.get(world)?.[bett];
