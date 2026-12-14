// Glitzis gerader Weg aus Gletschertal und Grotte (#52, Umbau U8, docs/games/wolkenwelt.md, Plan Teil C „Schritt G2“) –
// rein, ohne DOM: Als Begleiter fliegt er von dort bis auf sein Kissen am Wolkenbett, gerade über die Felsen bis an die
// Tür des Wolkentors (`legOf`), dann durch den Gang, aber nur, wenn jedes Feld dieses geraden Stücks erkundet ist, zu
// einer offenen Gegend gehört (nie Land hinter einem geschlossenen Tor) und keine Torplatte ist (`glides`). Sonst fliegt
// er wie heute durch die Tür seiner Welt, vor die Bucht des Wolkentors und durch den Gang (mitwachsen-flight.ts). Der
// Nebel gehört der Ansicht; die Regeln sehen ihn nur in `HeraldRules.step` (`explored`): Dort entscheidet Glitzi,
// solange er nicht fliegt (`decide` in mitwachsen-drache.ts), und die Strecke liest die Entscheidung (`glides`). Im
// Flug bleibt sie stehen, so wechselt die Strecke nie unterwegs. Über Erkundetem lichtet sich im Flug kein Nebel
// (`liftAt` in mitwachsen-fog.ts): Der gerade Weg deckt nichts auf. Seit #175 D6 fliegt er auf dem Bogen und damit
// auch über Felder neben der Treppe: Geprüft wird jedes Feld unter dem Bogen bis zur Tür (`legOf`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi fliegt)

import { SWING, flightPath, wrap } from '../../../../lib/games/flight';
import { REGIONS, type GateId, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { gateAt, sideOf } from '../../mitwachsen-way-out';
import { GATE_HALF, type GatePlace, type World } from '../../mitwachsen-world';
import type { RideRoute } from '../../mitwachsen-rider';
import { HOVER, airRoute } from './mitwachsen-air-route';
import { glide } from './mitwachsen-glide';

// Bausteine des Wegs hinaus (Felder am Tor, Seite neben der Platte) liegen seit #96 Aufgabe 14 im Kern für die Pakete
// (mitwachsen-way-out.ts), denn auch der Glutballon der Lava-Welt fliegt so aus jeder Welt hinaus
export { add, gateAt, perp, sideOf } from '../../mitwachsen-way-out';

/** Gletschertal und Grotte: die Betten, von denen er gerade über die Felsen fliegen kann */
export const AFAR: readonly RegionId[] = ['eis', 'hoehle'];

/**
 * Das gerade Stück vom Kissen `from` am Bett von Gletschertal oder Grotte bis an die Tür des Wolkentors (auf der Seite
 * der Landung): seine Felder, ob eins davon eine Torplatte ist, und die Tore, hinter denen seine Felder liegen (offen
 * müssen sie alle sein); null ohne Wolkentor oder Platz neben der Platte. Seit #175 D6 fliegt er auf dem Bogen
 * (`route`, über Tür und Gang bis aufs Kissen `to` am Wolkenbett): Die Felder sind die der Treppe bis zur Tür und dazu
 * jedes Feld unter dem Bogen bis zur Tür (`end`: Stelle in `route.path`, an der er in die Öffnung des Tors kommt,
 * `inMouth`), denn über genau diese fliegt er, und
 * nur über Geprüftem lichtet er keinen Nebel. `route` ist null, wo der Bogen nicht geht (dann fliegt er nie gerade)
 */
export type Leg = {
  cells: readonly Point[];
  plate: boolean;
  gates: ReadonlySet<GateId>;
  door: Point;
  u: number;
  route: RideRoute | null;
  end: number;
};

const legs = new WeakMap<World, Map<RegionId, Leg | null>>();

export function legOf(world: World, bett: RegionId, from: Point | null, to: Point | null): Leg | null {
  let all = legs.get(world);
  if (!all) legs.set(world, (all = new Map<RegionId, Leg | null>()));
  if (!all.has(bett)) all.set(bett, buildLeg(world, bett, from, to));
  return all.get(bett) ?? null;
}

function buildLeg(world: World, bett: RegionId, from: Point | null, to: Point | null): Leg | null {
  const w = world.gates.get('wolken');
  const u = w && sideOf(world, w);
  if (!w || !from || u === null || u === undefined) return null;
  const door = gateAt(w, 0, u);
  const bent = to && airRoute(world, [from, door, gateAt(w, w.deep, u), to], bett === 'eis' ? 0 : HOVER, true);
  // mit einer Kehre an der Tür, die schärfer dreht, als das Bild erlaubt (Bett jenseits des Tors, er müsste fast
  // umkehren, etwa Seed 4 und 5 eis), fliegt er nicht gerade, sondern wie sonst durch die Tür seiner Welt
  const route = bent && !kinked(bent) ? bent : null;
  // bis zur Tür: das erste Feld unter dem Bogen in der Öffnung des Tors (Reihe der Tür oder tiefer, quer höchstens
  // `GATE_HALF`); dahinter fliegt er durch den Gang (seine Wände sind Fels, `airFaults` lässt ihn nicht hinaus)
  const end = route ? route.path.findIndex((p) => inMouth(w, p)) : -1;
  const seen = new Set<string>();
  const cells = [...flightPath([from, door]), ...(route ? route.path.slice(0, end + 1) : [])].filter(([x, y]) => {
    const k = `${x},${y}`;
    return !seen.has(k) && !!seen.add(k);
  });
  const gates = new Set<GateId>();
  for (const [x, y] of cells) {
    const c = world.cell(x, y);
    const g = c.biome ?? REGIONS.find((r) => r.id === c.region)?.behind;
    if (g) gates.add(g);
  }
  return { cells, plate: cells.some(([x, y]) => !!world.cell(x, y).plate), gates, door, u, route: route || null, end };
}

/**
 * Springt der Kurs im Bild irgendwo um mehr als `SWING / 4` je Viertelfeld (dieselbe Grenze wie das glatte Bild der
 * Flieger, mitwachsen-glide.test.ts)?
 */
function kinked(r: RideRoute): boolean {
  const len = r.path.length - 1;
  let prev = glide(r, { to: 'out' }, 0).yaw ?? 0;
  for (let p = 0.25; p <= len; p += 0.25) {
    const yaw = glide(r, { to: 'out' }, p).yaw ?? prev;
    if (Math.abs(wrap(yaw - prev)) > SWING / 4) return true;
    prev = yaw;
  }
  return false;
}

/** Liegt das Feld in der Öffnung des Tors `g` (ab der Reihe der Tür bis zum Ende des Gangs, quer höchstens `GATE_HALF`)? */
export function inMouth(g: GatePlace, [x, y]: Point): boolean {
  const [dx, dy] = [x - g.mid[0], y - g.mid[1]];
  const t = dx * g.out[0] + dy * g.out[1];
  return t >= 0 && t <= g.deep && Math.abs(-dx * g.out[1] + dy * g.out[0]) <= GATE_HALF;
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
