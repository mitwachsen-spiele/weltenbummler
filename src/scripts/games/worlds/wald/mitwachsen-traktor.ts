// Der Traktor, das Pendel der Wald-Welt (#147 Aufgabe 7, Entwurf B „Das Fahrzeug zur Lichtung: der Traktor“) – rein,
// ohne DOM: seine Halte, seine Strecke und was die Fahr-Engine über ihn wissen muss (`traktor`, `WorldRules.vehicle` aus
// dem Welt-Paket der Wald-Welt). Ein kleiner grüner Traktor mit niedrigem Anhänger pendelt zwischen seinem Halt am
// Waldbett (`home`, `haltSpots`: im Kreis der Portale ums Waldbett, außerhalb der Wiese, nicht auf dem Waldweg, mit
// Raum ringsum; unter den nächsten am Futtertrog und denen mit dem kürzesten Weg der mit den weitesten Kurven) und dem
// Halt am Portalstein des Waldes auf der Lichtung (`out`, `traktorStop`: wie der Glutballon zuerst auf der Linie vom
// Portalstein zum Tor, „Stein, Fahrzeug und Pfad in einer Linie“, außerhalb des Kreises der Portalsteine, weg vom
// Basaltkreis des Glutballons). Daneben steht ein Strohballen (`RideRoute.shedOut`, fest wie eine Wand: der „Hofplatz“).
// Er fährt auf dem Boden (nicht `air`): vom Halt am Waldbett über den Waldweg, gerade durch das Tor im Spechtbaum neben
// der Baumscheibe vorbei (`lanesOf`) und den Weltpfad entlang; wie er den Weg über die Felder findet, glättet und wo er
// langsamer fährt, steht in mitwachsen-traktor-weg.ts. So fährt er geschwungen wie Glutballon und Gondel, sanft an- und
// abfahrend (`RideRoute.ease`), so schnell wie Schlitten und Zug (`pace` 0,8 in `RIDES`), in engen Kurven langsamer, hin
// wie zurück (`RideRoute.both`), ohne feste Dauer. Vom ersten Besuch an steht er an beiden Halten (`RideSpec.always`),
// sobald das Tor im Spechtbaum offen ist; Glitzi sitzt vorn auf der Bordwand (`RideSpec.perch`). Nach der ersten Fahrt
// merkt der Spielstand `gefahren` (`withRiddenAlways`): Die goldene Bordwand lockt nicht mehr, und im Futtertrog am
// Waldbett liegen Beeren aus dem Korb (Bild: mitwachsen-traktor-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Traktor)

import type { Curve } from '../../../../lib/games/curve';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { BESIDE } from '../../mitwachsen-bay';
import { PLATE_ROW } from '../../mitwachsen-plate';
import { platformCells } from '../../mitwachsen-portal';
import { key } from '../../mitwachsen-ride-kit';
import { CIRCLE, STANDS, STOP_REACH, nearest, portalStand } from '../../mitwachsen-ride-stand';
export { STOP_REACH };
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import { line } from '../../mitwachsen-worldpath';
import type { GatePlace, World } from '../../mitwachsen-world';
import {
  AROUND,
  BOX,
  GATE,
  SLOW_WIDTH,
  WIDE,
  bendOf,
  boxOf,
  drivable,
  heightAt,
  padOf,
  paced,
  sharpAt,
  steps,
  tightest,
  treeFrom,
} from './mitwachsen-traktor-weg';

/** Seine Kennung */
export const TRAKTOR: RideId = 'traktor';
/** Sein Eintrag in `RIDES` */
export const TRAKTOR_SPEC = RIDES.find((r) => r.id === TRAKTOR)!;
/** Über so viele Felder fährt er sanft an und hält sanft (`RideRoute.ease`) */
export const EASE = 8;
/** Halt am Waldbett: so weit (Luftlinie) vom Bett, im Kreis der Portale und außerhalb der Wiese */
export const HALT_RING = { from: 8.5, to: 11.5 } as const;
/** Feste Warteplätze je Halt für folgende Tiere, höchstens so weit (Schachbrett) vom Sitz */
export const SEATS = 8;
const SEAT_REACH = 6;

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));

/** Der Bogen einer Strecke und je Feld die Stelle darauf (`cellsAlong`); das Bild liest ihn (`traktorBend`) */
export type Bend = { curve: Curve; arcs: readonly number[] };
const bends = new WeakMap<RideRoute, Bend>();
/** Der Bogen, dem die Strecke `r` folgt (undefined: keine Strecke des Traktors) */
export const traktorBend = (r: RideRoute): Bend | undefined => bends.get(r);

/** Ist p ein Platz für einen Halt: 3 × 3 befahrbar, eben bis auf eine Stufe, kein Wasser daneben? */
function padFree(world: World, p: Point): boolean {
  const h = heightAt(world, ...p);
  return padOf(p).every(
    ([x, y]) =>
      drivable(world, x, y) &&
      Math.abs(heightAt(world, x, y) - h) <= 1 &&
      [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => world.cell(x + dx, y + dy).ground !== 'water')),
  );
}

/** Ringsum zwei Felder Platz (5 × 5 befahrbar): Dort schwenkt er am Halt ohne Enge herum */
const roomy = (world: World, [x, y]: Point) => {
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (!drivable(world, x + dx, y + dy)) return false;
  return true;
};

const others = new WeakMap<World, Set<string>>();
/**
 * Liegt p auf oder neben dem Stellplatz eines anderen Fahrzeugs am Portalstein (`portalStand`, `STANDS`: der Glutballon
 * auf seinem Basaltkreis, ein Feld Abstand)? Dort stehen Halt, Strohballen und Warteplätze des Traktors nicht
 */
function otherStands(world: World, [x, y]: Point): boolean {
  let near = others.get(world);
  if (!near) {
    near = new Set();
    for (const gate of STANDS) {
      const at = gate === GATE ? undefined : portalStand(world, gate);
      if (!at) continue;
      for (let dy = -CIRCLE - 1; dy <= CIRCLE + 1; dy++)
        for (let dx = -CIRCLE - 1; dx <= CIRCLE + 1; dx++) near.add(key(at[0] + dx, at[1] + dy));
    }
    others.set(world, near);
  }
  return near.has(key(x, y));
}

const stops = new WeakMap<World, Point | null>();

/**
 * Halt auf der Lichtung (je Welt einmal) am Portalstein des Waldes, wie der Glutballon am Portalstein der Lava (Stein,
 * Fahrzeug und Pfad in einer Linie): zuerst auf der Linie vom Portalstein zum Tor bis `STOP_REACH` weit das erste
 * freie Feld, sonst so nah wie möglich am Stein, höchstens `STOP_REACH` weit, sonst doppelt so weit. Frei: ein Platz
 * 3 × 3 auf der Lichtung (Sitz, Traktor, Strohballen), außerhalb der Wiese und des Kreises der Portalsteine
 * (`portalRing` + 2 ums Bett), keine Plattform. Undefined ohne Tor, Portal oder Platz
 */
export function traktorStop(world: World): Point | undefined {
  if (!stops.has(world)) stops.set(world, findStop(world));
  return stops.get(world) ?? undefined;
}

function findStop(world: World): Point | null {
  const portal = world.portals.get(GATE);
  if (!portal || !world.gates.has(GATE)) return null;
  const home = world.homes.lichtung;
  const plates = new Set(
    [...world.portals.values()].flatMap((p) =>
      [p.gate, p.home].flatMap((c) => platformCells(c).map((f) => key(f.x, f.y))),
    ),
  );
  const ok = (p: Point) =>
    Math.hypot(p[0] - home.bed[0], p[1] - home.bed[1]) > home.portalRing + 2 &&
    padOf(p).every((q) => world.realm(...q) === 'lichtung' && !plates.has(key(...q)) && !otherStands(world, q)) &&
    padFree(world, p);
  const [hx, hy] = portal.home;
  const row = line(portal.home, portal.gate).filter(([x, y]) => Math.hypot(x - hx, y - hy) <= STOP_REACH);
  return row.find(ok) ?? nearest(portal.home, STOP_REACH, ok) ?? nearest(portal.home, 2 * STOP_REACH, ok);
}

/**
 * Plätze für den Halt am Waldbett (je Welt einmal), die besten zuerst: im Kreis der Portale ums Waldbett (`HALT_RING`
 * Felder vom Bett), ein Platz 3 × 3 in der Wald-Welt, nicht auf dem Waldweg (dort läuft das Kind vom Gang zum Bett und
 * stiege sonst beim Vorbeigehen ein), dem Futtertrog so nah wie möglich (dorthin kippt er die Beeren); bei Gleichstand
 * nach x, dann y
 */
export function haltSpots(world: World, room = true): Point[] {
  const home = world.homes.wald;
  if (!home || world.realm(...home.bed) !== 'wald') return [];
  const [bx, by] = home.bed;
  const [fx, fy] = home.food;
  const out: { p: Point; d: number }[] = [];
  const r = Math.ceil(HALT_RING.to);
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy);
      const p: Point = [bx + dx, by + dy];
      if (d < HALT_RING.from || d > HALT_RING.to) continue;
      if (world.cell(...p).ground === 'path' || !padOf(p).every((q) => world.realm(...q) === 'wald')) continue;
      if (padFree(world, p) && (!room || roomy(world, p))) out.push({ p, d: Math.hypot(p[0] - fx, p[1] - fy) });
    }
  out.sort((a, b) => a.d - b.d || a.p[0] - b.p[0] || a.p[1] - b.p[1]);
  return out.map((o) => o.p);
}

/** So viele Plätze am Waldbett versucht er (die Hälfte nah am Trog, die Hälfte mit kurzem Weg), den mit den weitesten Kurven nimmt er */
const TRIES = 8;
/** Ein Feld näher am Futtertrog (dorthin fliegen die Beeren) ist ihm so viel wert wie so viele Felder kürzerer Weg */
const TROUGH = 2;
/** Ist die engste Kurve enger als so viel (Halbmesser, Felder), versucht er auch Plätze mit weniger Raum ringsum */
const SNUG = 1.5;

/** Wohin der Strohballen am Halt `stop` kommt: neben den Sitz, quer zur Strecke (dann ein anderes Feld des Platzes), nicht auf ihr, lieber nicht auf dem Weltpfad */
function baleAt(world: World, stop: Point, prev: Point, on: ReadonlySet<string>): Point | undefined {
  const [dx, dy] = [Math.sign(prev[0] - stop[0]), Math.sign(prev[1] - stop[1])];
  const sides: Point[] = [[stop[0] - dy, stop[1] + dx], [stop[0] + dy, stop[1] - dx], ...padOf(stop)];
  const fits = sides.filter((p) => cheb(p, stop) === 1 && !on.has(key(...p)) && cheb(p, prev) > 1);
  return fits.find((p) => world.cell(...p).way !== GATE) ?? fits[0];
}

/** Feste Warteplätze an einem Halt: Wohnplätze der Gegend bis `SEAT_REACH` vom Sitz, nicht auf `keep`; die nächsten zuerst */
function seatsAt(world: World, realm: 'wald' | 'lichtung', at: Point, keep: ReadonlySet<string>): Point[] {
  const near = (reach: number) =>
    world
      .spotsOf(realm)
      .filter((p) => cheb(p, at) <= reach && cheb(p, at) > 1 && !keep.has(key(...p)) && !otherStands(world, p))
      .sort((a, b) => cheb(a, at) - cheb(b, at) || a[0] - b[0] || a[1] - b[1])
      .slice(0, SEATS);
  const first = near(SEAT_REACH);
  return first.length >= SEATS / 2 ? first : near(2 * SEAT_REACH); // am Weltpfad wohnt oft niemand: weiter suchen
}

/** So viele Reihen hinter der Tür beginnt seine Spur durchs Tor höchstens: am Ende des Gangs, wie beim Glutballon */
export const LANE_IN = 40;
/** So viele Reihen vor der Torplatte endet sie (höchstens, auf der Lichtung) */
export const LANE_OUT = 2;

/** Feld des Tors `g` bei Reihe `t` (0: Tür, positiv in den Gang, negativ zur Lichtung) und quer `u` (wie `plateRow`) */
const gateAt = (g: Pick<GatePlace, 'mid' | 'out'>, t: number, u: number): Point => [
  g.mid[0] + g.out[0] * t - g.out[1] * u,
  g.mid[1] + g.out[1] * t + g.out[0] * u,
];

/**
 * Seine Spuren durchs Tor im Spechtbaum, vom Gang zur Lichtung, je Seite der Baumscheibe eine: gerade neben ihr vorbei
 * (quer `BESIDE`, wie der Glutballon und der Schlitten; über die Torplatte fährt er nie, sie sänke ein), vom Ende des
 * Gangs (`LANE_IN`) bis `LANE_OUT` Reihen vor der Platte. Gerade gefahren, so muss er an der Platte nicht ausweichen.
 * Geht es nicht so tief im Gang (eine Stufe, ein Ding), beginnt sie weiter vorn; vor der Platte endet sie früher, wo
 * etwas im Weg ist, mindestens eine Reihe vor ihr. Welche Seite er nimmt, entscheidet der Bau (`build`: die, hinter der
 * er auf der Lichtung weiter schwingt)
 */
export function lanesOf(world: World, g: GatePlace): Point[][] {
  const out: Point[][] = [];
  for (const u of [BESIDE, -BESIDE])
    for (let a = Math.min(LANE_IN, g.deep - 1); a >= 1; a--) {
      // von Reihe `a` im Gang bis eine Reihe vor die Platte muss alles gehen, weiter bis `LANE_OUT` Reihen, wenn es geht
      const cells: Point[] = [];
      for (let t = a; t >= -(PLATE_ROW + LANE_OUT); t--) {
        const p = gateAt(g, t, u);
        if (cells.length ? !steps(world, cells.at(-1)!, p) : !drivable(world, ...p)) break;
        cells.push(p);
      }
      if (cells.length < a + PLATE_ROW + 2) continue; // nicht an der Platte vorbei: weniger tief in den Gang
      out.push(cells);
      break;
    }
  return out;
}

/** So viele Felder fährt er an jedem Halt gerade an und ab */
export const STUB = 3;
/** Richtung des geraden Stücks: zu dem Feld so weit den Weg entlang */
const AIM = 6;

/**
 * Gerades Stück am Halt `at`, vom Halt weg (der Halt zuerst): in der der Richtung zu `toward` nächsten der acht
 * Richtungen, in der `STUB` Felder befahrbar sind; sonst nur der Halt
 */
function stubOf(world: World, at: Point, toward: Point): Point[] {
  const aim = Math.atan2(toward[1] - at[1], toward[0] - at[0]);
  const turn = ([dx, dy]: readonly [number, number]) =>
    Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - aim), Math.cos(Math.atan2(dy, dx) - aim)));
  for (const d of [...AROUND].sort((a, b) => turn(a) - turn(b))) {
    const cells: Point[] = [at];
    for (let i = 1; i <= STUB; i++) cells.push([at[0] + d[0] * i, at[1] + d[1] * i]);
    const ok = cells.every(
      (p, i) =>
        !i ||
        (steps(world, cells[i - 1]!, p) &&
          (!d[0] ||
            !d[1] ||
            (steps(world, cells[i - 1]!, [p[0], cells[i - 1]![1]]) &&
              steps(world, cells[i - 1]!, [cells[i - 1]![0], p[1]])))),
    );
    if (ok) return cells;
  }
  return [at];
}

const routes = new WeakMap<World, RideRoute | null>();

/**
 * Die Strecke des Traktors in dieser Welt (je Welt einmal): vom Halt am Waldbett (`home`) über den Waldweg, durch Gang
 * und Tor im Spechtbaum neben der Baumscheibe vorbei und den Weltpfad entlang zum Halt am Portalstein auf der Lichtung
 * (`out`). Undefined ohne gebaute Wald-Welt, Tor, Halt oder Weg
 */
export function traktorRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) routes.set(world, build(world));
  return routes.get(world) ?? undefined;
}

function build(world: World): RideRoute | null {
  const g = world.gates.get(GATE);
  const out = traktorStop(world);
  const bed = world.homes.wald?.bed;
  if (!g || !out || !bed) return null;
  // Lichtung: von der Spur zum Halt am Portalstein, das gerade Stück dort in die Richtung, aus der der Weg kommt; von
  // den beiden Spuren die, hinter der er weiter schwingt (vor manchem Tor liegen Felsen oder ein Teich)
  let pick: { lane: Point[]; tail: Point[]; outStub: Point[]; radius: number } | undefined;
  for (const lane of lanesOf(world, g)) {
    const lichtung = treeFrom(world, lane.at(-1)!, boxOf([lane.at(-1)!, out], BOX));
    const toOut = lichtung.to(out);
    if (!toOut.length) continue;
    const outStub = stubOf(world, out, toOut[Math.max(0, toOut.length - 1 - AIM)]!);
    const tail = lichtung.to(outStub.at(-1)!);
    const part = tail.length
      ? bendOf(world, [...lane.slice(-AIM), ...tail.slice(1), ...outStub.slice(0, -1).reverse()])
      : undefined;
    const radius = part ? tightest(part.curve) : -1;
    if (part && (!pick || radius > pick.radius)) pick = { lane, tail, outStub, radius };
  }
  if (!pick) return null;
  const { lane, tail, outStub } = pick;
  // Wald: von der Spur zu den Plätzen am Waldbett, die mit dem kürzesten Weg und nah am Futtertrog zuerst
  const wald = treeFrom(world, lane[0]!, boxOf([lane[0]!, bed], Math.ceil(HALT_RING.to) + BOX));
  const food = world.homes.wald.food;
  const rank = (p: Point) => wald.cost(p) + TROUGH * 10 * Math.hypot(p[0] - food[0], p[1] - food[1]);
  const spots = haltSpots(world).filter((p) => wald.cost(p) < Infinity);
  // die nächsten am Trog und die mit dem kürzesten Weg (am Trog wird es manchmal eng zwischen Wiese und Dickicht)
  const near = [...spots].sort((a, b) => rank(a) - rank(b)).slice(0, TRIES / 2);
  const short = [...spots].sort((a, b) => wald.cost(a) - wald.cost(b)).slice(0, TRIES / 2);
  const homes = [...new Map([...near, ...short].map((p) => [key(...p), p])).values()];
  const chosen = { best: null as RideRoute | null, wide: -1 };
  const attempt = (home: Point) => {
    const fromHome = wald.to(home).reverse();
    const homeStub = stubOf(world, home, fromHome[Math.min(fromHome.length - 1, AIM)]!);
    const head = wald.to(homeStub.at(-1)!).reverse();
    if (!head.length) return;
    const grid = [...homeStub, ...head.slice(1), ...lane.slice(1), ...tail.slice(1), ...outStub.slice(0, -1).reverse()];
    const bend = bendOf(world, grid);
    const r = bend && routeOf(world, home, out, bend);
    if (!r) return;
    const radius = tightest(bend.curve);
    if (radius > chosen.wide + 0.25) [chosen.best, chosen.wide] = [r, radius]; // ein späterer Platz nur, wenn er deutlich weiter fährt
  };
  for (const home of homes) if (chosen.wide < WIDE) attempt(home);
  // bleibt es eng (der Platz zwischen Wiese und Dickicht), auch Plätze mit weniger Raum ringsum, die mit kurzem Weg zuerst
  if (chosen.wide < SNUG) {
    const tried = new Set(homes.map((p) => key(...p)));
    const more = haltSpots(world, false).filter((p) => !tried.has(key(...p)) && wald.cost(p) < Infinity);
    for (const home of more.sort((a, b) => wald.cost(a) - wald.cost(b)).slice(0, TRIES / 2)) attempt(home);
  }
  return chosen.best;
}

/** Die Strecke aus dem Bogen `bend` zwischen den Halten `home` und `out` (undefined ohne Platz für den Strohballen) */
function routeOf(
  world: World,
  home: Point,
  out: Point,
  { curve, path, arcs }: { curve: Curve; path: Point[]; arcs: number[] },
): RideRoute | undefined {
  const on = new Set(path.map((p) => key(...p)));
  const bale = baleAt(world, out, path.at(-2)!, on);
  if (!bale) return undefined;
  const keep = new Set([...padOf(home), ...padOf(out), ...path].map((p) => key(...p)));
  const slow = sharpAt(curve, arcs);
  const seen = paced(curve, arcs, slow);
  const r: RideRoute = {
    path,
    stops: { home, out },
    shed: [],
    shedOut: [bale],
    seats: { home: seatsAt(world, 'wald', home, keep), out: seatsAt(world, 'lichtung', out, keep) },
    on,
    ease: EASE,
    seen, // Dauer und Tempo je Feld aus dem Bogen: im Bild gleichmäßig, in engen Kurven langsamer (`paced`)
    ...(slow.length && { slow: { at: slow, width: SLOW_WIDTH } }),
    both: true, // langsam in jeder engen Kurve, hin wie zurück
  };
  bends.set(r, { curve, arcs });
  return r;
}

/**
 * Der Traktor für die Fahr-Engine (`pack.rules.vehicle`): Strecke nur bei offenem Tor im Spechtbaum, vom ersten Besuch
 * an da (`always`), nach der ersten Fahrt gemerkt (`gefahren`, `withRiddenAlways`)
 */
export const traktor: Vehicle = {
  spec: TRAKTOR_SPEC,
  route: (world, s) => (s.openGates.includes(GATE) ? traktorRoute(world) : undefined),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, TRAKTOR);
  },
};
