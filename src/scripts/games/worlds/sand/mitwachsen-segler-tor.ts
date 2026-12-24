// Mit dem Sandsegler zum Sandsteinbogen (#217 Aufgabe 9, vorbereitet für die Öffnung in Aufgabe 10) – rein, ohne DOM:
// der Weg der Fahrt der Öffnung von jedem Bett. Am Morgen der Öffnung steht der Sandsegler neben dem Bett, in dem das
// Kind eingeschlafen ist, in jeder Welt mit Bett vor der Wüste (`BEDS`, `bedsBefore('sand')`: Lichtung, Schneebett,
// Grottenbett, Kachelofen-Bett, Wolkenbett und Waldbett; `seatAt`: gleich neben dem Bett, höchstens 3 Felder, sonst die
// Regel des Traktors, `seatBeside` in mitwachsen-bedside.ts). Vom Wolkenbett kann er nicht los (über die Treppe der Wolkenwelt fährt kein Rad): Dort fliegt
// Glitzi das Kind zum Fuß der Treppe, und der Segler wartet dort (`footSeat`, mitwachsen-foot.ts). Er fährt auf dem
// Boden (`torRoad`: die Felder der Lichtung, des Gangs und der Wüste wie das Pendel, dazu die Welt des Betts und ihr
// offenes Tor; über Wiese, Gleis und fremde Strecken nur, wo es sein muss) aus der Welt des Betts durch Gang und Tür
// ihres Tors hinaus (`wheelsOut`, über die günstigsten Felder, `treeFrom`), quer über die Lichtung und gerade auf seine
// Spur durch den Sandsteinbogen neben der Torplatte (Fahrten der Öffnung fahren nie über eine Torplatte, auch nicht über
// die des Sandtors); `HOLD_GAP` Reihen vor der Platte hält er (`holdOf`: dort wartet in Aufgabe 10 das Kamel an der
// trockenen Mulde), dann fährt er weiter durch den Bogen, den Gang und die Sandspur bis an seinen Halt in der Oase.
// Niemand steigt um, nur hin (`RideRoute.oneway`), geschwungen und geglättet wie das Pendel (`bendOf`, `paced`,
// `sharpAt`), Tempo `pace` 0,8 wie Schlitten und Zug, ohne feste Dauer. Wann diese Fahrt gilt (Erdmännchen, Sandrose,
// Spielstand), baut Aufgabe 10; hier steht nur der Weg, geprüft von jedem Bett über die Seeds (Test „Wegsuche von jedem
// Bett“) und im Bogen-Guard.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import { settleSlow } from '../../../../lib/games/bend-settle';
import { AROUND, SLOW_WIDTH, boxOf, rememberBend } from '../../../../lib/games/bend';
import { speedFrom } from '../../../../lib/games/ramp';
import { gateOfRegion, realmsOfBed, type GateId, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { BESIDE } from '../../mitwachsen-bay';
import { bedsBefore, cushionAt, footSeat as footSeatOn, seatBeside } from '../../mitwachsen-bedside';
import { FLOWN, wheelsOut } from '../../mitwachsen-foot';
import { PLATE_ROW } from '../../mitwachsen-plate';
import { key } from '../../mitwachsen-ride-kit';
import type { RideRoute } from '../../mitwachsen-rider';
import { standHeight, type GatePlace, type World } from '../../mitwachsen-world';
import { EASE, SEGLER_SPEC, gateAt, stubOf } from './mitwachsen-segler';
import { BOX, GATE, SOFT, bendOf, paced, sharpAt, steps, treeFrom, type Road } from './mitwachsen-segler-weg';

/** Betten, an denen er am Morgen der Öffnung wartet: die aller Welten vor der Wüste (`bedsBefore`), dazu das Waldbett */
export const BEDS: readonly RegionId[] = bedsBefore('sand');
/** So viele Reihen vor der Torplatte des Sandtors hält er (die Fahrt der Öffnung fährt nie über eine Torplatte) */
export const HOLD_GAP = 2;
/** So viele Reihen vor dem Halt beginnt das gerade Stück auf seiner Spur durch den Bogen höchstens */
export const APPROACH = 8;
/**
 * Was er auf der Fahrt der Öffnung zur Not überfährt (Aufpreis `DETOUR`): Schilf und den Rand einer Plattform im Kreis
 * der Portale, wie der Traktor (in Seed 19 schließen Plattform und Torplatte die Bucht des Eistors fast)
 */
const PASS: ReadonlySet<string> = new Set(['reed', 'portalrim']);
/** Aufpreis (Zehntel je Feld) für Wiese, Gleis und Strecken anderer Fahrzeuge: nur, wo es nicht anders geht */
const DETOUR = 60;

const roadsOf = new WeakMap<World, Map<RegionId, Road>>();

/**
 * Wo er auf der Fahrt der Öffnung vom Bett `bett` fährt (je Welt und Bett einmal): auf der Lichtung, im Gang des Sandtors
 * und in der Wüste, dazu in der Welt des Betts (nicht in der Wolkenwelt: Von dort fliegt Glitzi), begehbar mit dem
 * offenen Tor dieser Welt und dem Sandtor (die Düne liegt im Weg, bis das Kamel trinkt; die Fahrt hält davor). Nie auf
 * eine Torplatte, kein Unterstand, kein Halt einer Bahn, nichts darauf außer flacher Zierde (zur Not Schilf und
 * Plattformrand, `PASS`). Wiese, Gleis, Plattformen, Schilf und Strecken anderer Fahrzeuge kosten `DETOUR`
 */
export function torRoad(world: World, bett: RegionId): Road {
  let all = roadsOf.get(world);
  if (!all) roadsOf.set(world, (all = new Map<RegionId, Road>()));
  let road = all.get(bett);
  if (road) return road;
  const gate = gateOfRegion(bett); // aus der Pyramide (#234 P3) durch die Wüste
  const own = gate && bett !== FLOWN;
  const realms = new Set<RegionId>(['lichtung', 'sand', ...(own ? realmsOfBed(bett) : [])]);
  const open: GateId[] = [GATE, ...(own ? [gate] : [])];
  const memo = new Map<string, boolean>();
  const drive = (x: number, y: number): boolean => {
    if (!realms.has(world.realm(x, y))) return false;
    const c = world.cell(x, y) as ReturnType<World['cell']> | undefined; // weit draußen gibt es kein Feld
    if (!c || (c.gate && !open.includes(c.gate))) return false;
    if (standHeight(world, open, x, y) === null) return false;
    if (c.plate || c.roof || c.stop) return false;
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

/** So nah am Bett (Felder, Schachbrett) sucht er seinen Platz für den Morgen zuerst: Die Szene liegt gleich daneben */
export const NEAR_BED = 3;
/** So weit (Schachbrett) um seinen Platz liegt keine Plattform im Kreis der Portale */
const PORTAL_GAP = 2;

const near = new WeakMap<World, Map<RegionId, Point | null>>();

/**
 * Sein Platz am Bett der Gegend `bett` für den Morgen der Öffnung (je Welt und Bett einmal): Der Hügel, die Erdmännchen
 * und der Segler sollen gleich neben genau diesem Bett stehen (Entwurf „Wie kommen wir hin? Das Öffnen“, kein langer Weg
 * am Morgen). Darum eine eigene Wahl, nicht die des Traktors (`seatBeside` bleibt, wie sie ist: sonst rückte der Traktor
 * der Wald-Welt): ein Platz 3 × 3, wo er fährt (`torRoad`), höchstens `NEAR_BED` vom Bett, ganz auf der Höhe des
 * Betts (keine Stufe), ohne Platz zum Aufwachen, Bett oder Glitzis Kissen darin, kein Gleis, keine fremde Strecke, keine
 * Plattform der Portale bis `PORTAL_GAP` daneben; am liebsten vor dem Bett zur Kamera hin (Süden), dann der nächste. Die
 * Wiese am Bett ist dabei erlaubt (anders als beim Traktor): Sie reicht an jedem Bett 6 Felder weit, sonst stünde er nie
 * näher als 6 bis 7 Felder, und er steht dort nur einen Morgen lang. Gibt es keinen, die Regel des Traktors
 * (`seatBeside`, bis 7 Felder). Am Wolkenbett der Platz am Fuß der Treppe (`footSeat`). Null ohne Platz
 */
export function seatAt(world: World, bett: RegionId): Point | null {
  if (!BEDS.includes(bett) || !world.homes[bett]) return null;
  if (bett === FLOWN) return footSeat(world);
  let all = near.get(world);
  if (!all) near.set(world, (all = new Map<RegionId, Point | null>()));
  if (!all.has(bett)) all.set(bett, nearBed(world, bett));
  return all.get(bett) ?? seatBeside(world, bett, BEDS, (b) => torRoad(world, b));
}

/** Der Platz gleich am Bett (`seatAt`), null, wenn es dort keinen gibt */
function nearBed(world: World, bett: RegionId): Point | null {
  const road = torRoad(world, bett);
  const { bed, wake } = world.homes[bett];
  const level = world.cell(...bed).h;
  const cushion = cushionAt(world, bett);
  const busy = new Set([bed, ...wake, ...(cushion ? [cushion] : [])].map((p) => key(...p)));
  const clear = (p: Point) => {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const [x, y] = [p[0] + dx, p[1] + dy];
        if (busy.has(key(x, y)) || !road.ok(x, y) || road.h(x, y) !== level || world.realm(x, y) !== bett) return false;
        const c = world.cell(x, y);
        if (c.rail || c.ride || c.lane) return false;
      }
    for (let dy = -PORTAL_GAP; dy <= PORTAL_GAP; dy++)
      for (let dx = -PORTAL_GAP; dx <= PORTAL_GAP; dx++) {
        const c = world.cell(p[0] + dx, p[1] + dy);
        if (c.portal || c.deco === 'portal' || c.deco === 'portalrim') return false;
      }
    return true;
  };
  const out: Point[] = [];
  for (let dy = -NEAR_BED; dy <= NEAR_BED; dy++)
    for (let dx = -NEAR_BED; dx <= NEAR_BED; dx++) {
      const p: Point = [bed[0] + dx, bed[1] + dy];
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= 2 && clear(p)) out.push(p);
    }
  const rank = (p: Point) => (p[1] > bed[1] ? 0 : 100) + Math.hypot(p[0] - bed[0], p[1] - bed[1]);
  return out.sort((a, b) => rank(a) - rank(b) || a[0] - b[0] || a[1] - b[1])[0] ?? null;
}

/** Sein Platz am Fuß der Treppe (Sonderfall Wolkenbett, `footSeat` in mitwachsen-bedside.ts). Null ohne Platz */
export const footSeat = (world: World): Point | null => footSeatOn(world, (b) => torRoad(world, b));

/** Wo er auf der Fahrt der Öffnung hält (Fortschritt: `HOLD_GAP` Reihen vor der Torplatte, auf seiner Spur) */
const holds = new WeakMap<RideRoute, number>();
/** Fortschritt des Halts vor dem Sandtor auf der Fahrt der Öffnung `r` (undefined: keine solche Fahrt) */
export const holdOf = (r: RideRoute): number | undefined => holds.get(r);

const tors = new WeakMap<World, Map<RegionId, RideRoute | null>>();

/**
 * Die Fahrt der Öffnung vom Bett `bett` (je Welt und Bett einmal): vom Platz am Bett (`seatAt`) bis an seinen Halt in
 * der Oase (`halt`, der Halt des Pendels), mit Halt vor dem Sandtor (`holdOf`). Undefined ohne Platz, Tor, Halt oder Weg
 */
export function seglerTor(world: World, bett: RegionId, halt: Point | undefined): RideRoute | undefined {
  let all = tors.get(world);
  if (!all) tors.set(world, (all = new Map<RegionId, RideRoute | null>()));
  if (!all.has(bett)) all.set(bett, halt ? build(world, bett, halt) : null);
  return all.get(bett) ?? undefined;
}

/**
 * Reihe der Spur, auf der er vor dem Sandtor hält: `HOLD_GAP` Reihen vor der Torplatte (0 ist die Tür, die Platte liegt
 * in Reihe −`PLATE_ROW`; wie das Ende der Spur des Pendels, `LANE_OUT`). Steht dort neben der Platte etwas im Weg (Seed
 * 87: Felsen zu beiden Seiten vor der Platte), hält er eine Reihe näher (`HOLD_NEAR`)
 */
export const HOLD_ROW = -(PLATE_ROW + HOLD_GAP);
/** Die Reihe, auf der er hält, wenn `HOLD_ROW` nicht geht: eine Reihe vor der Torplatte, nie auf ihr */
export const HOLD_NEAR = HOLD_ROW + 1;

/**
 * Seine Spuren durch den Sandsteinbogen für die Fahrt der Öffnung, je Seite der Torplatte eine, von der Lichtung in den
 * Gang: gerade neben der Platte vorbei (quer `BESIDE`), von `APPROACH` Reihen vor dem Halt (liegt dort etwas im Weg,
 * näher, mindestens am Halt) bis so tief in den Gang wie es geht (höchstens bis zur Mündung); dazu der Index des Halts.
 * Der Halt liegt in `HOLD_ROW`, wo das auf keiner Seite geht, in `HOLD_NEAR`
 */
function lanesIn(world: World, road: Road, g: GatePlace): { cells: Point[]; hold: number }[] {
  for (const row of [HOLD_ROW, HOLD_NEAR]) {
    const out = [BESIDE, -BESIDE].flatMap((u) => laneAt(world, road, g, row, u) ?? []);
    if (out.length) return out;
  }
  return [];
}

/** Die Spur quer `u` mit dem Halt in Reihe `row`: das längste gerade Stück davor bis `APPROACH`, sonst undefined */
function laneAt(world: World, road: Road, g: GatePlace, row: number, u: number) {
  for (let a = APPROACH; a >= 0; a--) {
    const cells: Point[] = [];
    for (let t = row - a; t <= g.deep - 1; t++) {
      const p = gateAt(g, t, u);
      if (cells.length ? !steps(world, cells.at(-1)!, p, road) : !road.ok(...p)) break;
      cells.push(p);
    }
    if (cells.length >= a + 1 - row + 1) return { cells, hold: a }; // an der Platte vorbei in den Gang
  }
  return undefined;
}

function build(world: World, bett: RegionId, halt: Point): RideRoute | null {
  const g = world.gates.get(GATE);
  const seat = seatAt(world, bett);
  const out = wheelsOut(world, bett);
  if (!g || !seat || !out) return null;
  const road = torRoad(world, bett);
  let best: RideRoute | null = null;
  let straight = -1; // so lang ist das gerade Stück vor dem Halt auf der Spur von `best`
  for (const lane of lanesIn(world, road, g)) {
    const a = lane.cells[0]!;
    for (const stub of stubsOf(world, road, seat, out[0] ?? a)) {
      const r = viaStub(world, halt, road, lane, out, stub);
      // die kürzere Fahrt; bei gleicher Länge die Spur mit dem längeren geraden Stück vor dem Halt (Seed 16 vom
      // Kachelofen-Bett: beide 223 Felder, auf der kurzen Spur kam er aus dem Bogen davor langsam an den Halt)
      if (
        r &&
        (!best || r.path.length < best.path.length || (r.path.length === best.path.length && lane.hold > straight))
      )
        [best, straight] = [r, lane.hold];
      if (r) break;
    }
  }
  return best;
}

/** So viele Felder fährt er am Bett gerade an */
const STUB = 3;
/** Richtung des geraden Stücks am Halt in der Oase: zu dem Feld so weit den Weg entlang (wie das Pendel) */
const AIM = 6;

/**
 * Gerade Stücke am Platz `at`, vom Platz weg (der Platz zuerst): je eins in jeder der acht Richtungen, in der `STUB`
 * Felder befahrbar sind, die der Richtung zu `toward` nächste zuerst; ohne eins nur der Platz
 */
function stubsOf(world: World, road: Road, at: Point, toward: Point): Point[][] {
  const aim = Math.atan2(toward[1] - at[1], toward[0] - at[0]);
  const turn = ([dx, dy]: readonly [number, number]) =>
    Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aim), Math.cos(Math.atan2(dy, dx) - aim)));
  const out: Point[][] = [];
  for (const d of [...AROUND].sort((x, y) => turn(x) - turn(y))) {
    const cells: Point[] = [at];
    for (let i = 1; i <= STUB; i++) cells.push([at[0] + d[0] * i, at[1] + d[1] * i]);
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

/** Die Fahrt der Öffnung vom Platz am Bett über das gerade Stück `stub` und die Spur `lane` (null, wenn es so nicht geht) */
function viaStub(
  world: World,
  halt: Point,
  road: Road,
  lane: { cells: Point[]; hold: number },
  out: Point[],
  stub: Point[],
): RideRoute | null {
  const straight = lane.cells;
  const [a, b] = [straight[0]!, straight.at(-1)!];
  const from = stub.at(-1)!;
  // nie über das gerade Stück hinweg, außer auf ihm selbst
  const taken = new Set([...straight, ...stub].map((p) => key(...p)));
  const off = (keep: Point): Road => ({
    ...road,
    ok: (x, y) => road.ok(x, y) && (!taken.has(key(x, y)) || key(x, y) === key(...keep)),
  });
  const [toA, fromB] = [off(a), off(b)];
  // aus der Welt des Betts durch ihr Tor (die Felder des Wegs hinaus halten die Suche im Rechteck) zur Spur am Sandtor
  const start: Road = { ...toA, ok: (x, y) => toA.ok(x, y) || key(x, y) === key(...from) };
  const reach = (pad: number) => treeFrom(world, from, boxOf([from, a, ...out], pad), a, start).to(a);
  const near = reach(BOX);
  const first = near.length ? near : reach(2 * BOX); // ein langer Gang um die Ecke (die Grotte): weiter suchen
  // im Gang weiter bis an den Halt in der Oase (der Gang kann lang sein, die Wüste neben ihm liegen); dort zuletzt gerade
  // hinein wie das Pendel (`stubOf`), so kommt er nicht aus einem Bogen langsam an
  const sand = treeFrom(world, b, boxOf([b, halt], BOX), undefined, fromB);
  const toHalt = sand.to(halt);
  if (!first.length || !toHalt.length) return null;
  const haltStub = stubOf(world, halt, toHalt[Math.max(0, toHalt.length - 1 - AIM)]!, fromB);
  const second = [...sand.to(haltStub.at(-1)!), ...haltStub.slice(0, -1).reverse()];
  if (second.length < 2) return null;
  const grid = [...stub, ...first.slice(1), ...straight.slice(1), ...second.slice(1)];
  if (new Set(grid.map((p) => key(...p))).size !== grid.length) return null; // er kreuzt seinen eigenen Weg nie
  const at = stub.length - 1 + first.length - 1 + lane.hold; // Index des Halts in `grid`
  // der Halt: das Feld der Spur in der Reihe `HOLD_ROW`, auf dem Bogen. Zuerst frei geglättet (die Spur ist gerade, so
  // bleibt der Bogen dort weit); liegt der Halt dann nicht auf ihm, schmal um den Halt (`pin`)
  const holdCell = grid[at]!;
  const on = (b: { path: readonly Point[] } | undefined) =>
    b ? b.path.findIndex((p) => key(...p) === key(...holdCell)) : -1;
  let bend = bendOf(world, grid, road);
  if (on(bend) < 0) bend = bendOf(world, grid, road, at);
  const hold = on(bend);
  if (!bend || hold < 0 || world.cell(...holdCell).plate) return null;
  const { curve, path, arcs } = bend;
  const slow = sharpAt(curve, arcs);
  const seen = paced(curve, arcs, slow, EASE);
  const r: RideRoute = {
    path,
    stops: { home: stub[0]!, out: halt },
    shed: [],
    seats: { home: [], out: [] },
    on: new Set(path.map((p) => key(...p))),
    ease: EASE,
    even: true, // bremst gleichmäßig wie das Pendel (#217 Aufgabe 1)
    seen,
    // an den engsten Bögen (aus der Grotte, durch enge Gänge) so langsam, dass er sich je Bild höchstens um `TURN` dreht:
    // Bild für Bild abgetastet (`settleSlow`, wie der Traktor), mit dem Tempo der Fahr-Engine auf dieser Strecke
    ...(slow.length && {
      slow: {
        width: SLOW_WIDTH,
        ...settleSlow(curve, arcs, slow, {
          speed: speedFrom(SEGLER_SPEC, path.length - 1, seen),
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
