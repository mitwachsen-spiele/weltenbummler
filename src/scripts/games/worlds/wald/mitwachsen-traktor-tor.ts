// Mit dem Traktor zum Spechtbaum (#147 Aufgabe 9 „Öffnung“, Entwurf B „Nacht und Morgen, von jedem Bett aus“) – rein,
// ohne DOM: die Fahrt der Öffnung. Ist der alte Specht fällig (`torOn`: fällig, Tor im Spechtbaum zu, sein Schlüssel im
// Spiel), steht morgens der Traktor mit dem Specht auf dem Kabinendach neben dem Bett, in dem das Kind eingeschlafen
// ist (`packs.wald.bett`), in jeder Welt mit Bett: Lichtung, Schneebett, Grottenbett, Kachelofen-Bett (`seatAt`: rechts
// neben dem Bett, ein Platz 3 × 3, wo er fährt, nie auf Glitzis Kissen). Vom Wolkenbett kann er nicht los (über die
// Treppe der Wolkenwelt fährt kein Rad, Entscheidung J 3 b): Dort fliegt Glitzi das Kind kurz zum Fuß der Treppe auf
// der Lichtung (Paket der Wolkenwelt, `spechtWaits`), und der Traktor wartet dort (`footSeat`). Er fährt auf dem Boden
// (`torRoad`: die Felder der Lichtung, des Gangs und der Wald-Welt wie das Pendel, dazu die Welt des Betts und ihr
// offenes Tor; über Wiese, Gleis und fremde Strecken nur, wo es sein muss) aus der Welt des Betts durch Gang und Tür
// ihres Tors hinaus (wie der Glutballon, `wayOut` in mitwachsen-way-out.ts, hier über die günstigsten Felder,
// `treeFrom`), quer über die Lichtung, gerade auf die Baumscheibe vor dem Tor im Spechtbaum (`APPROACH` Reihen davor
// beginnt das gerade Stück), hält dort (`holdOf`: Der Specht klopft das Tor auf, mitwachsen-ritual.ts; die Fahr-Engine
// wird davor weich langsamer und fährt danach weich wieder an) und fährt durch den Stamm und den Waldweg bis an seinen
// Halt am Waldbett. Niemand steigt um, nur hin (`RideRoute.oneway`), geschwungen und geglättet wie das Pendel (`bendOf`,
// `paced`, `sharpAt`), Tempo `pace` 0,8 wie Schlitten und Zug, ohne feste Dauer.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Öffnung)

import { REGIONS, keyInPlay, type GateId, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { PLATE_ROW } from '../../mitwachsen-plate';
import { cushionAt } from '../../mitwachsen-bedside';
import type { Ride } from '../../mitwachsen-pack-types';
import { key, parked } from '../../mitwachsen-ride-kit';
import type { RideRoute, Rider, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import { SPECHT_GATE, spechtBett, spechtOf } from '../../mitwachsen-specht-save';
import { wayOut } from '../../mitwachsen-way-out';
import { standHeight, type GatePlace, type World } from '../../mitwachsen-world';
import { settleSlow } from '../../../../lib/games/bend-settle';
import { speedFrom } from '../../../../lib/games/ramp';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import {
  AROUND,
  BOX,
  GATE,
  SLOW_WIDTH,
  SOFT,
  bendOf,
  boxOf,
  paced,
  rememberBend,
  sharpAt,
  steps,
  treeFrom,
  type Road,
} from './mitwachsen-traktor-weg';

/** Seine Kennung (wie `TRAKTOR` in mitwachsen-traktor.ts; hier ohne den Import, sonst importierten sich beide) */
const TRAKTOR = 'traktor';
/** Sein Eintrag in `RIDES` (Dauer `ticks` und Tempo `pace`, daraus sein Tempo auf einer Strecke wie in der Fahr-Engine) */
const SPEC = RIDES.find((r) => r.id === TRAKTOR);
/** Betten, an denen er morgens wartet (am Wolkenbett: am Fuß der Treppe auf der Lichtung, `footSeat`) */
export const BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle', 'lava', 'wolken'];
/** Platz neben dem Bett, relativ zum Bett: rechts daneben, ein Feld nach vorn (wie der Glutballon, #96 Aufgabe 14) */
export const SEAT: Point = [3, 1];
/** So weit (Schachbrett) vom Bett sucht er seinen Platz höchstens (Raum für Traktor und Anhänger, 3 × 3) */
export const SEAT_REACH = 7;
/** So viele Reihen vor der Baumscheibe beginnt das gerade Stück auf sie höchstens (dann hält der Anhänger auf ihr) */
export const APPROACH = 6;
/** So viele Reihen hinter der Tür endet das gerade Stück durch den Stamm */
export const THROUGH = 3;
/** Über so viele Felder fährt er sanft an, hält sanft auf der Baumscheibe und am Waldbett (wie das Pendel) */
export const EASE = 8;
/** Am Fuß der Treppe: so viele Reihen weiter auf der Lichtung als Glitzis Landeplatz steht er (Platz zum Absteigen) */
export const FOOT_BACK = 4;
/**
 * Was er auf der Fahrt der Öffnung zur Not überfährt (Aufpreis `DETOUR`): Schilf und den Rand einer Plattform im Kreis
 * der Portale; so kommt er auch dort aus der Bucht eines Tors, wo Plattform und Torplatte sie fast schließen (Seed 19)
 */
const PASS: ReadonlySet<string> = new Set(['reed', 'portalrim']);
/** So viele Felder fährt er am Bett gerade an */
const STUB = 3;
/** Aufpreis (Zehntel je Feld) für Wiese, Gleis und Strecken anderer Fahrzeuge: nur, wo es nicht anders geht */
const DETOUR = 60;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
const add = (p: Point, d: Point, k: number): Point => [p[0] + d[0] * k, p[1] + d[1] * k];
/** Feld des Tors `g` bei Reihe `t` (0: Tür, positiv in den Gang, negativ zur Lichtung) und quer `u` (wie `plateRow`) */
const gateAt = (g: Pick<GatePlace, 'mid' | 'out'>, t: number, u: number): Point => [
  g.mid[0] + g.out[0] * t - g.out[1] * u,
  g.mid[1] + g.out[1] * t + g.out[0] * u,
];

type Tor = Pick<Rider, 'packs' | 'openGates'> & { ride?: Ride };

/**
 * Gilt das Ereignis? Der alte Specht ist fällig, sein Schlüssel im Spiel (nur mit dem Schalter, nach der Lava-Welt) und
 * das Tor im Spechtbaum zu; oder es ging gerade auf, während das Kind noch im Traktor sitzt (die Fahrt der Öffnung
 * fährt dann durch den Stamm bis ans Waldbett zu Ende)
 */
export function torOn(s: Tor): boolean {
  if (spechtOf(s.packs)?.stage !== 'faellig' || !keyInPlay(SPECHT_GATE, s.openGates)) return false;
  return !s.openGates.includes(SPECHT_GATE) || s.ride?.id === TRAKTOR;
}

/** Schläft der Traktor mit dem Specht seit dem Abend (wartet bis zum nächsten Spieltag)? */
export const torAsleep = (s: Tor): boolean => torOn(s) && !!spechtOf(s.packs)?.schlaeft;

/** Das Bett, an dem er wartet bzw. von dem er losfuhr: das, in dem das Kind zuletzt einschlief (`packs.wald.bett`) */
export const torBed = (s: Pick<Rider, 'packs'>): RegionId | undefined => {
  const bett = spechtBett(s.packs);
  return bett && BEDS.includes(bett) ? bett : undefined;
};

const roadsOf = new WeakMap<World, Map<RegionId, Road>>();

/**
 * Wo er auf der Fahrt der Öffnung vom Bett `bett` fährt (je Welt und Bett einmal): auf der Lichtung, im Gang des Waldes
 * und in der Wald-Welt, dazu in der Welt des Betts (nicht in der Wolkenwelt: Von dort fliegt Glitzi), begehbar mit dem
 * offenen Tor dieser Welt und dem Tor im Spechtbaum (die Tür steht im Weg, bis der Specht sie aufklopft; die Fahrt
 * hält davor). Nie auf eine andere Torplatte, kein Unterstand, kein Halt einer Bahn, nichts darauf außer flacher Zierde
 * (zur Not Schilf und Plattformrand, `PASS`); über die Baumscheibe ja (dort hält er). Wiese, Gleis, Plattformen,
 * Schilf und Strecken anderer Fahrzeuge kosten `DETOUR`
 */
export function torRoad(world: World, bett: RegionId): Road {
  let all = roadsOf.get(world);
  if (!all) roadsOf.set(world, (all = new Map<RegionId, Road>()));
  let road = all.get(bett);
  if (road) return road;
  const gate = REGIONS.find((r) => r.id === bett)?.behind;
  const realms = new Set<RegionId>(['lichtung', 'wald', ...(gate && bett !== 'wolken' ? [bett] : [])]);
  const open: GateId[] = [GATE, ...(gate && bett !== 'wolken' ? [gate] : [])];
  const memo = new Map<string, boolean>();
  const drive = (x: number, y: number): boolean => {
    if (!realms.has(world.realm(x, y))) return false;
    const c = world.cell(x, y) as ReturnType<World['cell']> | undefined; // weit draußen gibt es kein Feld
    if (!c || (c.gate && !open.includes(c.gate))) return false;
    if (standHeight(world, open, x, y) === null) return false;
    if ((c.plate && c.plate !== GATE) || c.roof || c.stop) return false;
    return !c.deco || SOFT.has(c.deco) || PASS.has(c.deco) || !!c.gate;
  };
  road = {
    ok(x, y) {
      const k = key(x, y);
      let ok = memo.get(k);
      if (ok === undefined) memo.set(k, (ok = drive(x, y)));
      return ok;
    },
    h: (x, y) => standHeight(world, open, x, y) ?? world.cell(x, y).h,
    extra(x, y) {
      const c = world.cell(x, y);
      return c.garden || c.rail || c.ride || c.lane || c.portal || (c.deco && PASS.has(c.deco)) ? DETOUR : 0;
    },
  };
  all.set(bett, road);
  return road;
}

/** Ein Platz für ihn (3 × 3): alles befahrbar, eben bis auf eine Stufe, keine Wiese, kein Gleis, keine fremde Strecke */
function padOk(world: World, road: Road, p: Point): boolean {
  const h = road.h(...p);
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const [x, y] = [p[0] + dx, p[1] + dy];
      const c = world.cell(x, y);
      if (!road.ok(x, y) || Math.abs(road.h(x, y) - h) > 1 || c.garden || c.rail || c.ride || c.lane) return false;
    }
  return true;
}

/**
 * Sein Platz am Bett der Gegend `bett` (je Welt und Bett gleich): das freie Feld am nächsten bei `SEAT` neben dem Bett,
 * höchstens `SEAT_REACH` vom Bett in derselben Gegend, mit Platz 3 × 3 (`padOk`), nie auf Glitzis Kissen, einem Platz
 * zum Aufwachen oder dem Bett. Am Wolkenbett der Platz am Fuß der Treppe (`footSeat`). Null ohne Platz
 */
export function seatAt(world: World, bett: RegionId): Point | null {
  if (!BEDS.includes(bett) || !world.homes[bett]) return null;
  if (bett === 'wolken') return footSeat(world);
  const road = torRoad(world, bett);
  const { bed, wake } = world.homes[bett];
  const cushion = cushionAt(world, bett);
  const near = (p: Point) => !!cushion && cheb(p, cushion) <= 1;
  const waking = new Set(wake.map((p) => key(...p)));
  const want = add(bed, SEAT, 1);
  const out: Point[] = [];
  for (let dy = -SEAT_REACH; dy <= SEAT_REACH; dy++)
    for (let dx = -SEAT_REACH; dx <= SEAT_REACH; dx++) {
      const p: Point = [bed[0] + dx, bed[1] + dy];
      if (cheb(p, bed) < 2 || world.realm(...p) !== bett || waking.has(key(...p)) || near(p)) continue;
      if (padOk(world, road, p)) out.push(p);
    }
  const d = (p: Point) => Math.hypot(p[0] - want[0], p[1] - want[1]);
  return out.sort((a, b) => d(a) - d(b) || a[0] - b[0] || a[1] - b[1])[0] ?? null;
}

/**
 * Der Fuß der Treppe der Wolkenwelt auf der Lichtung: wo Glitzi das Kind vom Wolkenbett absetzt (das Ende des Wegs
 * hinaus, `wayOut`, `OUT` Reihen vor der Platte des Wolkentors neben ihr); null ohne Wolkentor
 */
export function footOf(world: World): Point | null {
  return wayOut(world, 'wolken')?.at(-1) ?? null;
}

/**
 * Sein Platz am Fuß der Treppe (Sonderfall Wolkenbett): `FOOT_BACK` Reihen weiter auf der Lichtung als Glitzis
 * Landeplatz, sonst das nächste Feld mit Platz 3 × 3, nie näher als drei Felder an Glitzis Landeplatz. Null ohne Platz
 */
export function footSeat(world: World): Point | null {
  const foot = footOf(world);
  const g = world.gates.get('wolken');
  if (!foot || !g) return null;
  const road = torRoad(world, 'wolken');
  const want = add(foot, g.out, -FOOT_BACK);
  const out: Point[] = [];
  for (let dy = -SEAT_REACH; dy <= SEAT_REACH; dy++)
    for (let dx = -SEAT_REACH; dx <= SEAT_REACH; dx++) {
      const p: Point = [want[0] + dx, want[1] + dy];
      if (world.realm(...p) !== 'lichtung' || cheb(p, foot) < 3) continue;
      if (padOk(world, road, p)) out.push(p);
    }
  const d = (p: Point) => Math.hypot(p[0] - want[0], p[1] - want[1]);
  return out.sort((a, b) => d(a) - d(b) || a[0] - b[0] || a[1] - b[1])[0] ?? null;
}

/**
 * Gerade Stücke am Platz `at`, vom Platz weg (der Platz zuerst): je eins in jeder der acht Richtungen, in der `STUB`
 * Felder befahrbar sind, die der Richtung zu `toward` nächste zuerst (sie nimmt er, `build`); ohne eins nur der Platz
 */
function stubsOf(world: World, road: Road, at: Point, toward: Point): Point[][] {
  const aim = Math.atan2(toward[1] - at[1], toward[0] - at[0]);
  const turn = ([dx, dy]: readonly [number, number]) =>
    Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aim), Math.cos(Math.atan2(dy, dx) - aim)));
  const out: Point[][] = [];
  for (const d of [...AROUND].sort((a, b) => turn(a) - turn(b))) {
    const cells: Point[] = [at];
    for (let i = 1; i <= STUB; i++) cells.push(add(at, d, i));
    const ok = cells.every(
      (p, i) =>
        !i ||
        (steps(world, cells[i - 1]!, p, road) &&
          (!d[0] ||
            !d[1] ||
            (steps(world, cells[i - 1]!, [p[0], cells[i - 1]![1]], road) &&
              steps(world, cells[i - 1]!, [cells[i - 1]![0], p[1]], road)))),
    );
    if (ok) out.push(cells);
  }
  return out.length ? out : [[at]];
}

/** Wo er auf der Fahrt der Öffnung hält (Fortschritt: das Feld der Baumscheibe, auf dem der Anhänger steht) */
const holds = new WeakMap<RideRoute, number>();
/** Fortschritt des Halts auf der Baumscheibe auf der Fahrt der Öffnung `r` (undefined: keine solche Fahrt) */
export const holdOf = (r: RideRoute): number | undefined => holds.get(r);

const tors = new WeakMap<World, Map<RegionId, RideRoute | null>>();

/**
 * Die Fahrt der Öffnung vom Bett `bett` (je Welt und Bett einmal): vom Platz am Bett (`seatAt`) bis an seinen Halt am
 * Waldbett (`halt`, der Halt des Pendels), über die Baumscheibe (dort hält er, `holdOf`). Undefined ohne Platz, Tor,
 * Halt oder Weg
 */
export function torRoute(world: World, bett: RegionId, halt: Point | undefined): RideRoute | undefined {
  let all = tors.get(world);
  if (!all) tors.set(world, (all = new Map<RegionId, RideRoute | null>()));
  if (!all.has(bett)) all.set(bett, halt ? build(world, bett, halt) : null);
  return all.get(bett) ?? undefined;
}

/**
 * Das gerade Stück über die Mitte der Baumscheibe: von `APPROACH` Reihen vor ihr (liegt dort etwas im Weg, ein Teich
 * vor dem Tor, ein Baum: näher, mindestens eine Reihe) bis `THROUGH` Reihen hinter die Tür; null, wenn es nicht geht
 */
function straightOf(world: World, road: Road, g: GatePlace): Point[] | null {
  for (let a = APPROACH; a >= 1; a--) {
    const cells: Point[] = [];
    for (let t = -(PLATE_ROW + a); t <= Math.min(THROUGH, g.deep - 1); t++) cells.push(gateAt(g, t, 0));
    if (cells.every((p, i) => road.ok(...p) && (!i || steps(world, cells[i - 1]!, p, road)))) return cells;
  }
  return null;
}

function build(world: World, bett: RegionId, halt: Point): RideRoute | null {
  const g = world.gates.get(GATE);
  const seat = seatAt(world, bett);
  const out = bett === 'wolken' ? [] : wayOut(world, bett);
  if (!g || !seat || !out) return null;
  const road = torRoad(world, bett);
  const straight = straightOf(world, road, g);
  if (!straight) return null;
  const a = straight[0]!;
  // das gerade Stück am Platz zum ersten Wegpunkt hin; #199: Lag der Platz in einem engen Gang der Höhle und führte
  // dieses Stück in eine Sackgasse (zurück ging es nur über das Stück selbst, 1 Welt von 600), keine Fahrt der Öffnung
  // vom Höhlenbett. Dann die anderen Richtungen (nur dort; wo die erste geht, bleibt sie)
  for (const stub of stubsOf(world, road, seat, out[0] ?? a)) {
    const r = viaStub(world, halt, g, road, straight, out, stub);
    if (r) return r;
  }
  return null;
}

/** Die Fahrt der Öffnung vom Platz am Bett über das gerade Stück `stub` (null, wenn sie so nicht geht) */
function viaStub(
  world: World,
  halt: Point,
  g: GatePlace,
  road: Road,
  straight: Point[],
  out: Point[],
  stub: Point[],
): RideRoute | null {
  const [a, b] = [straight[0]!, straight.at(-1)!];
  const seat = stub[0]!;
  const mid = gateAt(g, -PLATE_ROW, 0);
  const from = stub.at(-1)!;
  // nie über das gerade Stück, die Baumscheibe oder die Tür hinweg, außer auf dem geraden Stück selbst
  const taken = new Set([...straight, ...stub].map((p) => key(...p)));
  for (let t = -PLATE_ROW; t <= 0; t++) for (let u = -1; u <= 1; u++) taken.add(key(...gateAt(g, t, u)));
  const off = (keep: Point): Road => ({
    ...road,
    ok: (x, y) => road.ok(x, y) && (!taken.has(key(x, y)) || key(x, y) === key(...keep)),
  });
  const [toA, fromB] = [off(a), off(b)];
  // aus der Welt des Betts durch ihr Tor (die Felder der Wegpunkte hinaus halten die Suche im Rechteck) zur Baumscheibe
  const start: Road = { ...toA, ok: (x, y) => toA.ok(x, y) || key(x, y) === key(...from) };
  const reach = (pad: number) => treeFrom(world, from, boxOf([from, a, ...out], pad), a, start).to(a);
  const near = reach(BOX);
  const first = near.length ? near : reach(2 * BOX); // ein langer Gang um die Ecke (die Grotte): weiter suchen
  const second = treeFrom(world, b, boxOf([b, halt], BOX), halt, fromB).to(halt);
  if (!first.length || !second.length) return null;
  const grid = [...stub, ...first.slice(1), ...straight.slice(1), ...second.slice(1)];
  if (new Set(grid.map((p) => key(...p))).size !== grid.length) return null; // er kreuzt seinen eigenen Weg nie
  const bend = bendOf(
    world,
    grid,
    road,
    grid.findIndex((p) => key(...p) === key(...mid)),
  );
  if (!bend) return null;
  const { curve, path, arcs } = bend;
  // der Halt: das Feld der Baumscheibe, das ihrer Mitte am nächsten liegt
  const plate = path.flatMap((p, i) => (world.cell(...p).plate === GATE ? [i] : []));
  if (!plate.length) return null;
  const hold = plate.reduce((best, i) => (cheb(path[i]!, mid) < cheb(path[best]!, mid) ? i : best), plate[0]!);
  const slow = sharpAt(curve, arcs);
  const seen = paced(curve, arcs, slow, EASE);
  const r: RideRoute = {
    path,
    stops: { home: seat, out: halt },
    shed: [],
    seats: { home: [], out: [] },
    on: new Set(path.map((p) => key(...p))),
    ease: EASE,
    seen, // Dauer und Tempo je Feld aus dem Bogen, in engen Kurven langsamer
    // an den engsten Bögen (aus der Grotte, durch den Stamm) so langsam, dass er sich je Bild höchstens um `TURN` dreht:
    // Bild für Bild abgetastet (`settleSlow`, #175 D7), mit dem Tempo, das die Fahr-Engine auf dieser Strecke nimmt
    // (`speedFrom`, dieselbe Rechnung wie `speedOf`; die Fahrt der Öffnung beginnt immer am Bett)
    ...(slow.length &&
      SPEC && {
        slow: {
          width: SLOW_WIDTH,
          ...settleSlow(curve, arcs, slow, {
            speed: speedFrom(SPEC, path.length - 1, seen),
            ease: EASE,
            seen,
            width: SLOW_WIDTH,
          }),
        },
      }),
    oneway: true,
  };
  rememberBend(r, { curve, arcs });
  holds.set(r, hold);
  return r;
}

/**
 * Glitzi (der Funkelfreund, wenn er nicht da ist) führt zum Traktor am Bett, solange das Ereignis gilt, der Traktor wach
 * dort steht und die Figur nicht von selbst hingeht; Vorrang vor allem anderen in der Gegend: Er ist der nächste Schritt.
 * Am Wolkenbett nicht (dort ist Glitzi selbst das Fahrzeug). Der Ruf ist sein Anstoß-Ton. Kein Zeichen auf der Karte
 */
export function torSight(v: Vehicle): Sight {
  const id = v.spec.id;
  return {
    id: 'wald:traktor-tor',
    cells: (world, s) => {
      if (!torOn(s) || torAsleep(s) || s.openGates.includes(SPECHT_GATE)) return [];
      const r = v.route(world, s);
      const at = r && !s.dozing?.includes(id) && parked(v.spec, r, s, world);
      return at ? [at.seat] : [];
    },
    done: (s) => !torOn(s),
    call: (_, [x, y]) => ({ type: 'ride', what: 'nudge', id, x, y }),
    color: v.spec.color,
    marks: () => [],
    first: true,
  };
}

/** Die Sehenswürdigkeit `sight` lockt nicht, solange das Ereignis gilt (der Halt des Pendels: Erst kommt `torSight`) */
export const notDuringTor = (sight: Sight): Sight => ({
  ...sight,
  cells: (world, s) => (torOn(s) ? [] : sight.cells(world, s)),
});
