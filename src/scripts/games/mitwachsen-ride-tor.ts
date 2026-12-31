// Die Fahrt der Öffnung eines Bodenfahrzeugs von jedem Bett zu seinem Tor (#235 W10a, aus dem Sandsegler der Wüste
// gezogen, #217 Aufgabe 9) – rein, ohne DOM, für Pakete. Am Morgen der Öffnung steht das Fahrzeug neben dem Bett, in dem
// das Kind eingeschlafen ist, in jeder Welt mit Bett vor seiner (`beds`, `bedsBefore`: beim Segler Lichtung, Schneebett,
// Grottenbett, Kachelofen-Bett, Wolkenbett und Waldbett; `seatAt`: gleich neben dem Bett, höchstens `NEAR_BED` Felder,
// sonst die Regel des Traktors, `seatBeside` in mitwachsen-bedside.ts). Vom Wolkenbett kann es nicht los (über die
// Treppe der Wolkenwelt fährt kein Rad): Dort fliegt Glitzi das Kind zum Fuß der Treppe, und das Fahrzeug wartet dort
// (`footSeat`, mitwachsen-foot.ts). Es fährt auf dem Boden (`torRoad`: die Felder der Lichtung, des Gangs und seiner Welt
// wie das Pendel, dazu die Welt des Betts und ihr offenes Tor; über Wiese, Gleis und fremde Strecken nur, wo es sein
// muss) aus der Welt des Betts durch Gang und Tür ihres Tors hinaus (`wheelsOut`, über die günstigsten Felder,
// `treeFrom`), quer über die Lichtung und gerade auf seine Spur durch sein Tor neben der Torplatte (Fahrten der Öffnung
// fahren nie über eine Torplatte, auch nicht über die des eigenen Tors); `HOLD_GAP` Reihen vor der Platte hält es
// (`holdOf`: dort wartet das Ritual am Tor, beim Segler das Kamel an der trockenen Mulde), dann fährt es weiter durch
// das Tor, den Gang und seine Welt bis an seinen Halt (`halt`, den des Pendels). Niemand steigt um, nur hin
// (`RideRoute.oneway`), geschwungen und geglättet wie das Pendel (`bendOf`, `paced`, `sharpAt` in
// mitwachsen-ride-ground.ts), Tempo aus seinem Eintrag in `RIDES`, ohne feste Dauer.
// Was ein Fahrzeug davon unterscheidet, sagt sein Paket in `TorSpec` (sein Weg `groundOf`, sein Eintrag in `RIDES`, wie
// sanft es an- und abfährt); `torOf` baut daraus seine Fahrt, je Welt und Bett gemerkt. Pakete importieren einander
// nicht, darum liegt die Fahrt hier und nicht im Paket der Wüste: Der Sandsegler (worlds/sand/mitwachsen-segler-tor.ts)
// nutzt sie, das Muschelboot der Wasserwelt (#235 W10b) ebenso. Seit #235 W11 auch, was beide Fahrten der Öffnung am
// Bett teilen: die Hände werden frei (`handsFree`) und Glitzi führt zum Fahrzeug am Bett (`torSightOf`, `notDuring`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Sandsegler)

import { settleSlow } from '../../lib/games/bend-settle';
import { FRAMES, SLOW_WIDTH, boxOf, motionOf, rememberBend, type Bend } from '../../lib/games/bend';
import { holdRamp } from '../../lib/games/hold-ramp';
import { brake, dip, gait, ramp, speedFrom } from '../../lib/games/ramp';
import { gateOfRegion, realmsOfBed, type GateId, type Point, type RegionId } from '../../data/games/mitwachsen';
import { BESIDE } from './mitwachsen-bay';
import { bedsBefore, cushionAt, footSeat as footSeatOn, seatBeside } from './mitwachsen-bedside';
import { FLOWN, wheelsOut } from './mitwachsen-foot';
import { PLATE_ROW } from './mitwachsen-plate';
import { gateAt, paced, sharpAt, type Ground, type Road } from './mitwachsen-ride-ground';
import { key, parked, slot } from './mitwachsen-ride-kit';
import type { RideRoute, Rider, Vehicle } from './mitwachsen-rider';
import type { Sight } from './mitwachsen-sight';
import { standHeight, type GatePlace, type World } from './mitwachsen-world';

/** So viele Reihen vor der Torplatte seines Tors hält es (die Fahrt der Öffnung fährt nie über eine Torplatte) */
export const HOLD_GAP = 2;
/** So viele Reihen vor dem Halt beginnt das gerade Stück auf seiner Spur durch das Tor höchstens */
export const APPROACH = 8;
/** So nah am Bett (Felder, Schachbrett) sucht es seinen Platz für den Morgen zuerst: Die Szene liegt gleich daneben */
export const NEAR_BED = 3;
/**
 * Reihe der Spur, auf der es vor seinem Tor hält: `HOLD_GAP` Reihen vor der Torplatte (0 ist die Tür, die Platte liegt
 * in Reihe −`PLATE_ROW`; wie das Ende der Spur des Pendels, `LANE_OUT` beim Segler). Steht dort neben der Platte etwas im
 * Weg (Seed 87 des Seglers: Felsen zu beiden Seiten vor der Platte), hält es eine Reihe näher (`HOLD_NEAR`)
 */
export const HOLD_ROW = -(PLATE_ROW + HOLD_GAP);
/** Die Reihe, auf der es hält, wenn `HOLD_ROW` nicht geht: eine Reihe vor der Torplatte, nie auf ihr */
export const HOLD_NEAR = HOLD_ROW + 1;
/**
 * Die Reihe, auf der es hält, wenn auch `HOLD_NEAR` auf keiner Seite geht (#235 W10b, Seed 9 des Muschelboots: ein Teich
 * zu beiden Seiten vor der Torplatte, man kommt nur von der Seite an das Tor): in der Reihe der Platte, neben ihr
 */
export const HOLD_BESIDE = HOLD_NEAR + 1;
/** So weit (Reihen vor der Tür) hält es mit `TorSpec.avoid` höchstens draußen auf seiner Spur */
export const HOLD_FAR = 14;

/**
 * Was es auf der Fahrt der Öffnung zur Not überfährt (Aufpreis `DETOUR`): Schilf und den Rand einer Plattform im Kreis
 * der Portale, wie der Traktor (in Seed 19 schließen Plattform und Torplatte die Bucht des Eistors fast)
 */
const PASS: ReadonlySet<string> = new Set(['reed', 'portalrim']);
/** Aufpreis (Zehntel je Feld) für Wiese, Gleis und Strecken anderer Fahrzeuge: nur, wo es nicht anders geht */
const DETOUR = 60;
/**
 * So viele Bilder (zu 50 ms) darf es mit `TorSpec.straight` höchstens langsamer als halbes Tempo in den Halt vor seinem
 * Tor kommen (`crawlOf`), wie der Bogen-Guard es am Halt unterwegs erlaubt (`MAX_HOLD` in test-bogen-guard.ts)
 */
export const HOLD_CRAWL = 84;
/** So weit (Schachbrett) um seinen Platz am Bett liegt keine Plattform im Kreis der Portale */
const PORTAL_GAP = 2;
/** Richtung des geraden Stücks am Halt in seiner Welt: zu dem Feld so weit den Weg entlang (wie das Pendel) */
const AIM = 6;

/** Wo es auf der Fahrt der Öffnung hält (Fortschritt: `HOLD_GAP` Reihen vor der Torplatte, auf seiner Spur) */
const holds = new WeakMap<RideRoute, number>();
/** Der Bogen jeder Fahrt der Öffnung (für `crawlOf`) */
const bendFor = new WeakMap<RideRoute, Bend>();
/** Fortschritt des Halts vor dem Tor auf der Fahrt der Öffnung `r` (undefined: keine solche Fahrt) */
export const holdOf = (r: RideRoute): number | undefined => holds.get(r);

/** Was ein Fahrzeug der Öffnung von einem anderen unterscheidet (sein Paket sagt es) */
export type TorSpec = {
  /** Sein Weg (`groundOf` in mitwachsen-ride-ground.ts): Tor, Welt, Zierde, Breite, Suchrahmen */
  readonly ground: Ground;
  /** Sein Eintrag in `RIDES` (Fahrzeiten und Tempo `pace` für die Fahr-Engine, `speedFrom`) */
  readonly spec: { readonly ticks: readonly [number, number]; readonly pace?: number };
  /** Über so viele Felder fährt es sanft an und hält sanft (`RideRoute.ease`; gleichmäßig gebremst, `RideRoute.even`) */
  readonly ease: number;
  /**
   * Nachbesserung für enge Kurven vor dem Halt am Tor (#235 W10b, das Muschelboot: vor dem Muscheltor liegen oft Teiche,
   * dort bog es eng in den Halt und kroch hinein): so viele Felder gerade vor dem Halt sucht es auf jeder Reihe
   * (`HOLD_ROW`, `HOLD_NEAR`, `HOLD_BESIDE`) und Seite und nimmt die Spur, die davon am meisten hat, dann die kürzere
   * Fahrt. Ohne: die erste Reihe, auf der eine Spur geht, und dort die kürzere Fahrt (der Segler, wie bisher)
   */
  readonly straight?: number;
  /**
   * Wo es vor seinem Tor nicht hält (#235 W11, das Muschelboot: im Schatten des Muscheltors, `shaded` in
   * mitwachsen-gate-shade.ts; dort wartet das Kind mit den Ottern, das Bild muss es zeigen). Liegt
   * das Feld des Halts einer Reihe darin, hält es auf derselben Spur weiter draußen, in der ersten Reihe davor, die nicht
   * darin liegt (höchstens `HOLD_FAR` Reihen vor der Tür). Geht so keine Spur, die Reihen wie ohne, und es hält auf dem
   * Weg dorthin am letzten Feld davor, das nicht darin liegt (`backOf`, höchstens `HOLD_BACK` Felder davor)
   */
  readonly avoid?: (g: GatePlace, p: Point) => boolean;
  /**
   * Nur mit `straight` (#298 PZ11 Review, Schnirkel: vor dem Pilztor liegen oft Teiche und Moosstufen, dann geht auf
   * keiner Spur ein gerades Stück, und sie bog in den Halt und kroch hinein): Kriecht es auf jeder Spur in den Halt
   * (`HOLD_CRAWL`), hält es zur Not bis zu so viele Felder früher auf seinem Weg, vor dem letzten Bogen (das kürzeste
   * Stück, mit dem es nicht mehr kriecht; sonst das, mit dem es am wenigsten kriecht). Ohne: wie bisher
   */
  readonly back?: number;
  /**
   * Erst Bögen enger als so viele Felder (Halbmesser) fahren mit dem weichen Langsamer (`sharpAt`); weitere hält das
   * Tempo je Feld (`paced`) unter der Drehung je Bild. Ohne: `WIDE` (Segler und Muschelboot, wie bisher). Schnirkel
   * (#352 F1): wie ihr Pendel
   */
  readonly sharp?: number;
};

/** Die Fahrt der Öffnung eines Fahrzeugs (`torOf`): alles je Welt und Bett gemerkt */
export type Tor = {
  /** Betten, an denen es am Morgen der Öffnung wartet: die aller Welten vor seiner in `BED_ORDER` (`bedsBefore`; steht seine Welt dort nicht, alle) */
  readonly beds: readonly RegionId[];
  /**
   * Wo es auf der Fahrt der Öffnung vom Bett `bett` fährt (je Welt und Bett einmal): auf der Lichtung, im Gang seines
   * Tors und in seiner Welt, dazu in der Welt des Betts (nicht in der Wolkenwelt: Von dort fliegt Glitzi), begehbar mit
   * dem offenen Tor dieser Welt und seinem (die Fahrt hält davor). Nie auf eine Torplatte, kein Unterstand, kein Halt
   * einer Bahn, nichts darauf außer flacher Zierde (zur Not Schilf und Plattformrand, `PASS`). Wiese, Gleis,
   * Plattformen, Schilf und Strecken anderer Fahrzeuge kosten `DETOUR`
   */
  readonly torRoad: (world: World, bett: RegionId) => Road;
  /**
   * Sein Platz am Bett der Gegend `bett` für den Morgen der Öffnung (je Welt und Bett einmal): Boten und Fahrzeug sollen
   * gleich neben genau diesem Bett stehen (kein langer Weg am Morgen). Darum eine eigene Wahl, nicht die des Traktors
   * (`seatBeside` bleibt, wie sie ist: sonst rückte der Traktor der Wald-Welt): ein Platz 3 × 3, wo es fährt
   * (`torRoad`), höchstens `NEAR_BED` vom Bett, ganz auf der Höhe des Betts (keine Stufe), ohne Platz zum Aufwachen,
   * Bett oder Glitzis Kissen darin, kein Gleis, keine fremde Strecke, keine Plattform der Portale bis `PORTAL_GAP`
   * daneben; am liebsten vor dem Bett zur Kamera hin (Süden), dann der nächste. Die Wiese am Bett ist dabei erlaubt
   * (anders als beim Traktor): Sie reicht an jedem Bett 6 Felder weit, sonst stünde es nie näher als 6 bis 7 Felder, und
   * es steht dort nur einen Morgen lang. Gibt es keinen, die Regel des Traktors (`seatBeside`, bis 7 Felder). Am
   * Wolkenbett der Platz am Fuß der Treppe (`footSeat`). Null ohne Platz
   */
  readonly seatAt: (world: World, bett: RegionId) => Point | null;
  /** Sein Platz am Fuß der Treppe (Sonderfall Wolkenbett, `footSeat` in mitwachsen-bedside.ts). Null ohne Platz */
  readonly footSeat: (world: World) => Point | null;
  /**
   * Die Fahrt der Öffnung vom Bett `bett` (je Welt und Bett einmal): vom Platz am Bett (`seatAt`) bis an seinen Halt in
   * seiner Welt (`halt`, der Halt des Pendels), mit Halt vor seinem Tor (`holdOf`). Undefined ohne Platz, Tor, Halt oder
   * Weg
   */
  readonly route: (world: World, bett: RegionId, halt: Point | undefined) => RideRoute | undefined;
};

/** Was die Fahrt der Öffnung eines Fahrzeugs (`torOf`) je Welt und Bett merkt, samt seiner Angabe */
type Memo = TorSpec & {
  readonly gate: GateId;
  readonly beds: readonly RegionId[];
  readonly roads: WeakMap<World, Map<RegionId, Road>>;
  readonly near: WeakMap<World, Map<RegionId, Point | null>>;
  readonly tors: WeakMap<World, Map<RegionId, RideRoute | null>>;
};

/** Die Fahrt der Öffnung nach `spec` (einmal je Fahrzeug anlegen: Sie merkt sich alles je Welt und Bett) */
export function torOf(spec: TorSpec): Tor {
  const m: Memo = {
    ...spec,
    gate: spec.ground.gate,
    beds: bedsBefore(spec.ground.region),
    roads: new WeakMap(),
    near: new WeakMap(),
    tors: new WeakMap(),
  };
  return {
    beds: m.beds,
    torRoad: (world, bett) => torRoadIn(m, world, bett),
    seatAt: (world, bett) => seatIn(m, world, bett),
    footSeat: (world) => footSeatIn(m, world),
    route: (world, bett, halt) => routeIn(m, world, bett, halt),
  };
}

function torRoadIn(m: Memo, world: World, bett: RegionId): Road {
  let all = m.roads.get(world);
  if (!all) m.roads.set(world, (all = new Map<RegionId, Road>()));
  let road = all.get(bett);
  if (road) return road;
  const gate = gateOfRegion(bett); // aus der Pyramide (#234 P3) durch die Wüste
  const own = gate && bett !== FLOWN;
  const realms = new Set<RegionId>([...m.ground.realms, ...(own ? realmsOfBed(bett) : [])]);
  const open: GateId[] = [m.gate, ...(own ? [gate] : [])];
  const memo = new Map<number, boolean>();
  const drive = (x: number, y: number): boolean => {
    if (!realms.has(world.realm(x, y))) return false;
    const c = world.cell(x, y) as ReturnType<World['cell']> | undefined; // weit draußen gibt es kein Feld
    if (!c || (c.gate && !open.includes(c.gate))) return false;
    if (standHeight(world, open, x, y) === null) return false;
    if (c.plate || c.roof || c.stop) return false;
    return !c.deco || m.ground.soft.has(c.deco) || PASS.has(c.deco) || !!c.gate;
  };
  road = {
    ok(x, y) {
      const k = slot(x, y);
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

function seatIn(m: Memo, world: World, bett: RegionId): Point | null {
  if (!m.beds.includes(bett) || !world.homes[bett]) return null;
  if (bett === FLOWN) return footSeatIn(m, world);
  let all = m.near.get(world);
  if (!all) m.near.set(world, (all = new Map<RegionId, Point | null>()));
  if (!all.has(bett)) all.set(bett, nearBed(m, world, bett));
  return all.get(bett) ?? seatBeside(world, bett, m.beds, (b) => torRoadIn(m, world, b));
}

/** Der Platz gleich am Bett (`seatAt`), null, wenn es dort keinen gibt */
function nearBed(m: Memo, world: World, bett: RegionId): Point | null {
  const road = torRoadIn(m, world, bett);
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

const footSeatIn = (m: Memo, world: World): Point | null => footSeatOn(world, (b) => torRoadIn(m, world, b));

function routeIn(m: Memo, world: World, bett: RegionId, halt: Point | undefined): RideRoute | undefined {
  let all = m.tors.get(world);
  if (!all) m.tors.set(world, (all = new Map<RegionId, RideRoute | null>()));
  if (!all.has(bett)) all.set(bett, halt ? build(m, world, bett, halt) : null);
  return all.get(bett) ?? undefined;
}

/**
 * Seine Spuren durch sein Tor für die Fahrt der Öffnung, je Seite der Torplatte eine, von der Lichtung in den Gang:
 * gerade neben der Platte vorbei (quer `BESIDE`), von `APPROACH` Reihen vor dem Halt (liegt dort etwas im Weg, näher,
 * mindestens am Halt) bis so tief in den Gang wie es geht (höchstens bis zur Mündung); dazu der Index des Halts. Der
 * Halt liegt in `HOLD_ROW`, wo das auf keiner Seite geht, in `HOLD_NEAR`, sonst neben der Platte (`HOLD_BESIDE`); mit
 * `TorSpec.avoid` nicht dort, wo es nicht halten soll, sondern weiter draußen
 */
function lanesIn(m: Memo, world: World, road: Road, g: GatePlace): { cells: Point[]; hold: number }[] {
  const avoid = m.avoid;
  if (avoid) {
    // mit `avoid`: je Reihe und Seite dort, sonst eine Reihe weiter draußen, bis das Feld nicht darin liegt
    const away = (row: number, u: number) => {
      let t = row;
      while (avoid(g, gateAt(g, t, u)) && t > -HOLD_FAR) t--;
      return avoid(g, gateAt(g, t, u)) ? undefined : t;
    };
    const out = lanesBy(m, world, road, g, away);
    if (out.length) return out;
  }
  return lanesBy(m, world, road, g, (row) => row);
}

/** Die Spuren mit dem Halt in Reihe `rowOf(row, u)` (undefined: keine) je Reihe von `lanesIn` und Seite, jede einmal */
function lanesBy(
  m: Memo,
  world: World,
  road: Road,
  g: GatePlace,
  rowOf: (row: number, u: number) => number | undefined,
): { cells: Point[]; hold: number }[] {
  const seen = new Set<string>();
  const at = (row: number) =>
    [BESIDE, -BESIDE].flatMap((u) => {
      const t = rowOf(row, u);
      if (t === undefined || seen.has(`${t},${u}`)) return [];
      seen.add(`${t},${u}`);
      return laneAt(m, world, road, g, t, u) ?? [];
    });
  const rows = [HOLD_ROW, HOLD_NEAR, HOLD_BESIDE];
  if (m.straight !== undefined) return rows.flatMap(at);
  for (const row of rows) {
    const out = at(row);
    if (out.length) return out;
  }
  return [];
}

/** Die Spur quer `u` mit dem Halt in Reihe `row`: das längste gerade Stück davor bis `APPROACH`, sonst undefined */
function laneAt(m: Memo, world: World, road: Road, g: GatePlace, row: number, u: number) {
  for (let a = APPROACH; a >= 0; a--) {
    const cells: Point[] = [];
    for (let t = row - a; t <= g.deep - 1; t++) {
      const p = gateAt(g, t, u);
      if (cells.length ? !m.ground.steps(world, cells.at(-1)!, p, road) : !road.ok(...p)) break;
      cells.push(p);
    }
    if (cells.length >= a + 1 - row + 1) return { cells, hold: a }; // an der Platte vorbei in den Gang
  }
  return undefined;
}

function build(m: Memo, world: World, bett: RegionId, halt: Point): RideRoute | null {
  const g = world.gates.get(m.gate);
  const seat = seatIn(m, world, bett);
  const out = wheelsOut(world, bett);
  if (!g || !seat || !out) return null;
  const road = torRoadIn(m, world, bett);
  let best: RideRoute | null = null;
  let straight = -1; // so lang ist das gerade Stück vor dem Halt auf der Spur von `best`
  let slow = 0; // so viele Bilder kriecht `best` in den Halt über `HOLD_CRAWL` hinaus (`crawlOf`, nur mit `straight`)
  // mit `TorSpec.straight` zählt zuerst, dass es nicht in den Halt kriecht, dann das gerade Stück vor dem Halt (bis
  // dorthin), dann die Länge
  const enough = (n: number) => (m.straight === undefined ? 0 : Math.min(n, m.straight));
  // die Spuren mit dem längeren geraden Stück zuerst (stabil: bei Gleichstand wie bisher), dann fallen die übrigen
  // meist ohne Wegsuche weg: Kriecht `best` nicht, schlägt eine Spur mit kürzerem geraden Stück es nie (Bauzeit im
  // Browser, #235 W10b; die Wahl bleibt dieselbe)
  const lanes = lanesIn(m, world, road, g).sort((p, q) => enough(q.hold) - enough(p.hold));
  for (const lane of lanes) {
    if (best && slow === 0 && enough(lane.hold) < enough(straight)) continue;
    const a = lane.cells[0]!;
    for (const stub of m.ground.stubsOf(world, seat, out[0] ?? a, road)) {
      const r = viaStub(m, world, g, halt, road, lane, out, stub);
      if (!r) continue;
      const over = m.straight === undefined ? 0 : Math.max(0, crawlOf(m, r) - HOLD_CRAWL);
      // die kürzere Fahrt; bei gleicher Länge die Spur mit dem längeren geraden Stück vor dem Halt (Seed 16 des
      // Seglers vom Kachelofen-Bett: beide 223 Felder, auf der kurzen Spur kam er aus dem Bogen davor langsam an)
      const more = enough(lane.hold) - enough(straight);
      if (
        !best ||
        over < slow ||
        (over === slow &&
          (more > 0 ||
            (more === 0 &&
              (r.path.length < best.path.length || (r.path.length === best.path.length && lane.hold > straight)))))
      )
        [best, straight, slow] = [r, lane.hold, over];
      break;
    }
  }
  return earlier({ m, world, g, halt, road, out, seat }, lanes, slow, best);
}

type Lane = { cells: Point[]; hold: number };
/** Was die Fahrt der Öffnung von einem Bett ausmacht: Angabe, Welt, Tor, Halt, Weg, Weg hinaus, Platz am Bett */
type Leg = { m: Memo; world: World; g: GatePlace; halt: Point; road: Road; out: Point[]; seat: Point };

/**
 * Mit `TorSpec.back`, wenn es auf jeder Spur in den Halt kriecht (`crawl` Bilder zu viel, `best` die beste Fahrt
 * bisher): der Halt bis zu `back` Felder früher auf dem Weg, das kürzeste Stück zuerst; die erste Fahrt, die nicht mehr
 * kriecht, sonst die, die am wenigsten kriecht (keine kriecht weniger: `best`)
 */
function earlier(c: Leg, lanes: readonly Lane[], crawl: number, usual: RideRoute | null): RideRoute | null {
  const { m, world, g, halt, road, out, seat } = c;
  let [best, slow] = [usual, crawl];
  for (let shift = 1; shift <= (m.back ?? 0) && slow > 0; shift++)
    for (const lane of lanes) {
      const stub = m.ground.stubsOf(world, seat, out[0] ?? lane.cells[0]!, road)[0];
      const r = stub && viaStub(m, world, g, halt, road, lane, out, stub, shift);
      const over = r ? Math.max(0, crawlOf(m, r) - HOLD_CRAWL) : Infinity;
      if (r && over < slow) [best, slow] = [r, over];
      if (slow === 0) break;
    }
  return best;
}

/**
 * So viele Bilder (zu 50 ms) kommt es auf der Fahrt der Öffnung `r` langsamer als halbes Tempo in den Halt vor seinem
 * Tor (`holdOf`), Kurven mitgezählt: gerechnet wie die Fahr-Engine fährt (`stepAt` in worlds/fahrt/mitwachsen-ride-pace.ts:
 * Tempo, sanft an und ab, im Bild gleichmäßig, enge Stellen, sanft an den Halt, `holdRamp`) und gemessen wie der
 * Bogen-Guard (`motionOf`, `settle` am Halt). Für `TorSpec.straight` (#235 W10b, Seed 29 des Muschelboots vom Wolkenbett:
 * nach einem engen Bogen kurz vor dem Halt kroch es 114 Bilder hinein)
 */
function crawlOf(m: Memo, r: RideRoute): number {
  const [hold, b] = [holds.get(r), bendFor.get(r)];
  if (hold === undefined || !b) return 0;
  const len = r.path.length - 1;
  const speed = speedFrom(m.spec, len, r.seen);
  const frames = [0];
  let [pos, cap, held, at] = [0, hold as number | undefined, undefined as number | undefined, frames.length - 1];
  for (let n = 0; pos < len && n < 20_000; n++) {
    const goal = Math.min(len, cap ?? len);
    const low = r.slow ? dip(pos, r.slow.at, r.slow.width, r.slow.low) : 1;
    const step = gait(r.seen, pos);
    const eased = ramp(pos, len, r.ease, r.even);
    const v =
      speed *
      Math.min(step * brake(eased, low), Math.max(1, step) * brake(eased * holdRamp(pos, cap, held, r.ease), low));
    const next = goal - pos - v < 1e-6 ? goal : pos + v;
    for (let k = 1; k <= FRAMES; k++) frames.push(pos + ((next - pos) * k) / FRAMES);
    pos = next;
    if (cap !== undefined && next >= cap - 1e-6) [at, held, cap] = [frames.length - 1, cap, undefined];
  }
  return motionOf(b, frames, false, at).settle;
}

/** So viele Felder vor dem Halt auf der Spur sucht es mit `TorSpec.avoid` höchstens nach einem anderen Halt (`backOf`) */
export const HOLD_BACK = 8;

/**
 * Der Halt auf `grid` mit `TorSpec.avoid` (#235 W11): Liegt das Feld des Halts `at` dort, wo es nicht halten soll (vor
 * dem Muscheltor ein Teich, der Halt weiter draußen auf der Spur geht nicht, `lanesIn`), hält es auf dem Weg dorthin am
 * letzten Feld davor, das nicht darin liegt: höchstens `HOLD_BACK` Felder davor, nicht auf dem geraden Stück am Bett
 * (ab `from`), in derselben Gegend, auf keiner Torplatte. Sonst bleibt der Halt, wo er ist
 */
function backOf(m: Memo, world: World, g: GatePlace, grid: readonly Point[], at: number, from: number): number {
  const avoid = m.avoid;
  const cell = grid[at];
  if (!avoid || !cell || !avoid(g, cell)) return at;
  const realm = world.realm(...cell);
  for (let i = at - 1; i >= Math.max(from, at - HOLD_BACK); i--) {
    const p = grid[i]!;
    if (world.realm(...p) !== realm || world.cell(...p).plate) return at;
    if (!avoid(g, p)) return i;
  }
  return at;
}

/** Die Fahrt der Öffnung vom Platz am Bett über das gerade Stück `stub` und die Spur `lane` (null, wenn es so nicht geht) */
function viaStub(
  m: Memo,
  world: World,
  g: GatePlace,
  halt: Point,
  road: Road,
  lane: { cells: Point[]; hold: number },
  out: Point[],
  stub: Point[],
  shift = 0,
): RideRoute | null {
  const straight = lane.cells;
  const [a, b] = [straight[0]!, straight.at(-1)!];
  const from = stub.at(-1)!;
  // nie über das gerade Stück hinweg, außer auf ihm selbst
  const taken = new Set([...straight, ...stub].map((p) => slot(...p)));
  const off = (keep: Point): Road => {
    const kept = slot(...keep);
    return { ...road, ok: (x, y) => road.ok(x, y) && (!taken.has(slot(x, y)) || slot(x, y) === kept) };
  };
  const [toA, fromB] = [off(a), off(b)];
  // aus der Welt des Betts durch ihr Tor (die Felder des Wegs hinaus halten die Suche im Rechteck) zur Spur am Tor
  const at0 = slot(...from);
  const start: Road = { ...toA, ok: (x, y) => toA.ok(x, y) || slot(x, y) === at0 };
  const reach = (pad: number) => m.ground.treeFrom(world, from, boxOf([from, a, ...out], pad), a, start).to(a);
  const near = reach(m.ground.box);
  const first = near.length ? near : reach(2 * m.ground.box); // ein langer Gang um die Ecke (die Grotte): weiter suchen
  // im Gang weiter bis an den Halt in seiner Welt (der Gang kann lang sein, die Welt neben ihm liegen); dort zuletzt
  // gerade hinein wie das Pendel (`stubOf`), so kommt es nicht aus einem Bogen langsam an
  const inner = m.ground.treeFrom(world, b, boxOf([b, halt], m.ground.box), undefined, fromB);
  const toHalt = inner.to(halt);
  if (!first.length || !toHalt.length) return null;
  const haltStub = m.ground.stubOf(world, halt, toHalt[Math.max(0, toHalt.length - 1 - AIM)]!, fromB);
  const second = [...inner.to(haltStub.at(-1)!), ...haltStub.slice(0, -1).reverse()];
  if (second.length < 2) return null;
  const grid = [...stub, ...first.slice(1), ...straight.slice(1), ...second.slice(1)];
  if (new Set(grid.map((p) => key(...p))).size !== grid.length) return null; // es kreuzt seinen eigenen Weg nie
  // Index des Halts in `grid`; mit `TorSpec.avoid` zur Not ein Stück davor (`backOf`)
  const usual = backOf(m, world, g, grid, stub.length - 1 + first.length - 1 + lane.hold, stub.length);
  // mit `shift` (`TorSpec.back`) so viele Felder früher, noch in derselben Gegend, auf keiner Torplatte, nicht am Bett
  const at = usual - shift;
  const [p0, p1] = [grid[usual]!, grid[at]];
  if (!p1 || at <= stub.length || world.realm(...p1) !== world.realm(...p0) || world.cell(...p1).plate) return null;
  // der Halt: das Feld der Spur in der Reihe `HOLD_ROW`, auf dem Bogen. Zuerst frei geglättet (die Spur ist gerade, so
  // bleibt der Bogen dort weit); liegt der Halt dann nicht auf ihm, schmal um den Halt (`pin`)
  const holdCell = grid[at]!;
  const on = (b: { path: readonly Point[] } | undefined) =>
    b ? b.path.findIndex((p) => key(...p) === key(...holdCell)) : -1;
  let bend = m.ground.bendOf(world, grid, road);
  if (on(bend) < 0) bend = m.ground.bendOf(world, grid, road, at);
  const hold = on(bend);
  if (!bend || hold < 0 || world.cell(...holdCell).plate) return null;
  const { curve, path, arcs } = bend;
  const slow = sharpAt(curve, arcs, m.sharp);
  const seen = paced(curve, arcs, slow, m.ease);
  const r: RideRoute = {
    path,
    stops: { home: stub[0]!, out: halt },
    shed: [],
    seats: { home: [], out: [] },
    on: new Set(path.map((p) => key(...p))),
    ease: m.ease,
    even: true, // bremst gleichmäßig wie das Pendel (#217 Aufgabe 1)
    seen,
    // an den engsten Bögen (aus der Grotte, durch enge Gänge) so langsam, dass es sich je Bild höchstens um `TURN`
    // dreht: Bild für Bild abgetastet (`settleSlow`, wie der Traktor), mit dem Tempo der Fahr-Engine auf dieser Strecke
    ...(slow.length && {
      slow: {
        width: SLOW_WIDTH,
        ...settleSlow(curve, arcs, slow, {
          speed: speedFrom(m.spec, path.length - 1, seen),
          ease: m.ease,
          seen,
          width: SLOW_WIDTH,
        }),
      },
    }),
    oneway: true,
  };
  rememberBend(r, { curve, arcs });
  bendFor.set(r, { curve, arcs });
  holds.set(r, hold);
  return r;
}

/** Was die Figur tragen kann (wie `State`): Auf der Fahrt der Öffnung legt sie es ins Fahrzeug, die Hände werden frei */
export type Hands = {
  basket?: boolean;
  shrooms?: boolean;
  apples?: boolean;
  bucket?: boolean;
  fish?: boolean;
  fruit?: unknown;
};

/**
 * Die Hände frei (#217 Aufgabe 10, seit #235 W11 hier, für Sandsegler und Muschelboot): Korb, Pilze, Äpfel, Eimer, Netz
 * und Früchte liegen jetzt im Fahrzeug (nicht gespeichert, wie das Tragen)
 */
export function handsFree(s: Hands) {
  if (s.basket) s.basket = false;
  if (s.shrooms) s.shrooms = false;
  if (s.bucket) s.bucket = false;
  if (s.fish) s.fish = false;
  delete s.apples;
  delete s.fruit;
}

/** Wann ein Fahrzeug der Öffnung am Bett lockt: Ereignis an (`on`), es schläft (`asleep`), sein Tor (`gate`) */
export type TorEvent = {
  /** Kennung der Sehenswürdigkeit (`sand:segler-tor`, `wasser:muschelboot-tor`) */
  id: string;
  gate: GateId;
  on(s: Pick<Rider, 'packs' | 'openGates'> & { ride?: Rider['ride'] }): boolean;
  asleep(s: Pick<Rider, 'packs' | 'openGates'> & { ride?: Rider['ride'] }): boolean;
};

/**
 * Glitzi (der Funkelfreund, wenn sie nicht da ist) führt zum Fahrzeug `v` am Bett, solange das Ereignis gilt, es wach
 * dort steht und die Figur nicht von selbst hingeht; Vorrang vor allem anderen in der Gegend: Es ist der nächste Schritt.
 * Der Ruf ist sein Anstoß-Ton. Kein Zeichen auf der Karte (wie der Traktor). Aus dem Sandsegler gezogen (#217
 * Aufgabe 10), seit #235 W11 auch für das Muschelboot
 */
export function torSightOf(v: Vehicle, e: TorEvent): Sight {
  const id = v.spec.id;
  return {
    id: e.id,
    cells: (world, s) => {
      if (!e.on(s) || e.asleep(s) || s.openGates.includes(e.gate)) return [];
      const r = v.route(world, s);
      const at = r && !s.dozing?.includes(id) && parked(v.spec, r, s, world);
      return at ? [at.seat] : [];
    },
    done: (s) => !e.on(s),
    call: (_, [x, y]) => ({ type: 'ride', what: 'nudge', id, x, y }),
    color: v.spec.color,
    marks: () => [],
    first: true,
  };
}

/** Die Sehenswürdigkeit `sight` lockt nicht, solange das Ereignis gilt (der Halt des Pendels: Erst kommt `torSightOf`) */
export const notDuring = (sight: Sight, on: TorEvent['on']): Sight => ({
  ...sight,
  cells: (world, s) => (on(s) ? [] : sight.cells(world, s)),
});
