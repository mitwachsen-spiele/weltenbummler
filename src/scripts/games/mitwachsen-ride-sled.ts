// Wo der Schlitten auf der Lichtung fährt und hält (#147 Aufgabe 7) – rein, ohne DOM, je Welt einmal: sein Weg von der
// Tür des Eistors über die Lichtung (`sledLichtung`: gerade Reihen ab der Tür, dann der günstigste Weg), sein Halt am
// Eis-Portal (`lichtungStop`) und seine Warteplätze (`sledSeats`). Eigene Datei (aus mitwachsen-sled-route.ts), weil ein
// späteres Fahrzeug (der Traktor der Wald-Welt) wissen muss, wo der Schlitten auf der Lichtung fährt, steht und wartet,
// die Pakete einander aber nicht importieren: Beide rechnen hier nach derselben Regel (wie die Stellplätze am
// Portalstein, mitwachsen-ride-stand.ts). Auf der Lichtung liegt die Strecke nie im Feld, nur hier. Nur Pakete und Tests
// importieren sie (Regel `ride-kit-is-for-packs`), so landet sie nie im Kern.
// Seit #175 Aufgabe D4 fährt der Schlitten auf dem gemeinsamen Bogen-Modul wie der Traktor: Auf der Lichtung geht die
// Wegsuche über die acht Nachbarn (`treeFrom`), die ganze Treppe wird zur geschwungenen Linie (`sledBend`, `bendStair`);
// durch die Tür bleibt sie gerade auf ihrer Spur, an den Halten läuft sie gerade an. Für die Regeln (und für den Traktor)
// zählen die Felder unter dem Bogen (`SledLane.path`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Schlitten“ und „Die Wald-Welt“, Traktor)

import { ROUND, ROUND_NARROW, boxOf, tightest, treeFrom, type Laid } from '../../lib/games/bend';
import { arriveStraight } from '../../lib/games/bend-arrive';
import { bendStair } from '../../lib/games/bend-stair';
import { rememberGrid } from '../../lib/games/grid-memo';
import { fromKey } from '../../lib/games/chunks';
import { DIRS } from '../../lib/games/front';
import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { RideId } from '../../data/games/mitwachsen-rides';
import { BESIDE, plateRow } from './mitwachsen-bay';
import type { Cell } from './mitwachsen-cell';
import { crossings } from './mitwachsen-border';
import { atHome } from './mitwachsen-meadow';
import { platformCells } from './mitwachsen-portal';
import { key } from './mitwachsen-ride-kit';
import { canStep, type GatePlace, type World } from './mitwachsen-world';
import { line } from './mitwachsen-worldpath';

/** Die vier Schritte (n, e, s, w) als [dx, dy] */
const ALL = Object.values(DIRS);

/**
 * Halt auf der Lichtung: höchstens so weit (Luftlinie) von der Mitte der Plattform des Eistor-Portals am Bett, je
 * Ausweichstufe. Näher als 3 geht nicht (Plattform samt Nachbarn und Kreis der Gegenstücke sind gesperrt, `costs`)
 */
export const STOP_STAGES = [{ r: 6 }, { r: 9 }, { r: 12 }] as const;
export type StopStage = 0 | 1 | 2;
/** So viele Reihen ab der Tür läuft die Strecke höchstens gerade in die Lichtung (solange es geht) */
export const STRAIGHT = 13;
/** So viele Reihen vor dem, was den Weg geradeaus versperrt, enden die geraden Reihen (#197 H1) */
export const TURN_ROOM = 3;
export const RIDE: RideId = 'schlitten';
/** Gehört ein Feld einem anderen Fahrzeug (Gleis der Höhlenbahn, `Cell.ride`) oder seinem Bahnsteig (`Cell.stop`)? */
const foreign = (c: Cell) => (!!c.ride && c.ride !== RIDE) || !!c.stop;
/** Feste Warteplätze je Halt */
export const RIDE_SEATS = 8;
const SEAT_REACH = 8; // so weit (Schachbrett) liegen sie höchstens vom Halt
const OPEN = ['eis'] as const;
/** Kosten eines Felds, über das die Strecke nur führt, wenn es nicht anders geht (lieber 30 Felder Umweg) */
export const TIGHT = 30;

/** Feld der Strecke vor und hinter der Tür des Tors `g`: t Reihen nach außen (0 die Tür, negativ in die Lichtung) */
export const trackAt = (g: Pick<GatePlace, 'mid' | 'out'>, t: number): Point => [
  g.mid[0] + g.out[0] * t + 2 * g.out[1],
  g.mid[1] + g.out[1] * t - 2 * g.out[0],
];

export const cheb = (a: Point, b: Point) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
export const grow = (points: readonly Point[], r: number) => {
  const out = new Set<string>();
  for (const [x, y] of points)
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) out.add(key(x + dx, y + dy));
  return out;
};

/** Teil der Strecke auf der Lichtung: gerade Reihen ab der Tür und von ihrem Ende aus alle erlaubten Wege */
export type Lichtung = { straight: Point[]; from: Map<string, string>; cost: (x: number, y: number) => number };

/**
 * Kosten eines Schritts auf ein Feld der Lichtung: nie (Infinity) auf Wasser, Wiese samt einem Feld, Kreis der
 * Gegenstücke, Plattformen, Klangsteine, Tröge samt Nachbarn, Torplatte und den Platz des Pinguins daneben (`BESIDE`),
 * den Durchgang des Eistors und Gleis und Bahnsteige eines anderen Fahrzeugs (`foreign`, die Höhlenbahn). Die Warteplätze an der Weltgrenze und die Felder direkt neben Plattformen und
 * Klangsteinen nur, wo es nicht anders geht (`TIGHT`): Sie liegen dicht an der Bucht, und ist dort der Weg geradeaus
 * versperrt (Teich, Fels, Busch), führt er manchmal nur über sie hinaus. Sonst 1.
 */
function costs(world: World, g: GatePlace) {
  const home = world.homes.lichtung;
  const crossing = crossings(world).find((c) => c.gate.id === g.id);
  const plates = [...world.portals.values()].flatMap((p) =>
    [p.gate, p.home].flatMap((c) => platformCells(c).map((f): Point => [f.x, f.y])),
  );
  const never = new Set([
    ...grow([...plates, ...world.stones.values()], 0),
    ...grow([home.food, home.water], 1),
    ...[-1, 0, 1, BESIDE].map((u) => key(...plateRow(g, u))),
    ...(crossing?.cells ?? []),
  ]);
  const tight = new Set([
    ...(crossing ? [...crossing.seats.values()].flat().map((p) => key(...p)) : []),
    ...grow([...plates, ...world.stones.values()], 1),
  ]);
  return (x: number, y: number) => {
    const c = world.cell(x, y);
    if (c.region !== 'lichtung' || world.realm(x, y) !== 'lichtung' || never.has(key(x, y)) || foreign(c))
      return Infinity;
    // Wiese (r 6) samt einem Feld und der Kreis der Gegenstücke (r 9, Plattformen 3 × 3)
    if (Math.hypot(x - home.bed[0], y - home.bed[1]) <= home.portalRing + 2 || c.ground === 'water') return Infinity;
    return tight.has(key(x, y)) ? TIGHT : 1;
  };
}

/** Liegt Wasser bis ein Feld (Schachbrett) um `p`? Der Halt hält zwei Felder Abstand zu Teichen */
const wet = (world: World, [x, y]: Point) =>
  [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => world.cell(x + dx, y + dy).ground === 'water'));

const lichtungCache = new WeakMap<World, Lichtung | null>();
/**
 * Gerade Reihen ab der Tür, so weit es geht (bis `STRAIGHT`, nur über Felder ohne Aufpreis), und von ihrem Ende aus
 * die günstigsten Wege (`costs`, bis 40.000 Felder; kehrt einer an den Rand der Tür zurück, kürzt `loopless` ihn)
 */
export function sledLichtung(world: World): Lichtung | null {
  if (lichtungCache.has(world)) return lichtungCache.get(world)!;
  const g = world.gates.get('eis');
  let out: Lichtung | null = null;
  if (g) {
    const cost = costs(world, g);
    const straight: Point[] = [];
    for (let t = -1; t >= -STRAIGHT; t--) {
      const p = trackAt(g, t);
      if (cost(...p) !== 1 || !both(world, ...(straight.at(-1) ?? trackAt(g, 0)), ...p)) break;
      straight.push(p);
    }
    // versperrt etwas den Weg geradeaus, enden die geraden Reihen `TURN_ROOM` davor: Dort hat der Bogen Platz zum
    // Abbiegen (#197 H1; vorher bog er erst direkt vor Teich oder Busch ab, eng wie ein Haken)
    if (straight.length < STRAIGHT) straight.splice(Math.max(1, straight.length - TURN_ROOM));
    const start = straight.at(-1);
    if (start) out = { straight, from: cheapest(world, start, cost), cost };
  }
  lichtungCache.set(world, out);
  return out;
}

/** Günstigste Wege von `start` (Vorgänger je Feld, "x,y"), Schritte in beiden Richtungen begehbar */
function cheapest(world: World, start: Point, cost: (x: number, y: number) => number): Map<string, string> {
  const from = new Map<string, string>([[key(...start), '']]);
  const dist = new Map<string, number>([[key(...start), 0]]);
  const buckets: Point[][] = [[start]];
  for (let d = 0; d < buckets.length && dist.size < 40_000; d++)
    for (const [x, y] of buckets[d] ?? []) {
      if (dist.get(key(x, y)) !== d) continue;
      for (const [dx, dy] of ALL) {
        const [nx, ny] = [x + dx, y + dy];
        const nd = d + cost(nx, ny);
        if (nd >= (dist.get(key(nx, ny)) ?? Infinity) || !both(world, x, y, nx, ny)) continue;
        dist.set(key(nx, ny), nd);
        from.set(key(nx, ny), key(x, y));
        (buckets[nd] ??= []).push([nx, ny]);
      }
    }
  return from;
}

/** Geht der Schritt in beiden Richtungen? */
export const both = (world: World, x: number, y: number, tx: number, ty: number) =>
  canStep(world, [...OPEN], x, y, tx, ty) && canStep(world, [...OPEN], tx, ty, x, y);

/** Liegt (x, y) auf dem Fußweg vom Bett der Lichtung zum Eistor (bis zwei Felder neben der Linie)? */
export function onFootpath(world: World, g: Pick<GatePlace, 'mid'>, [x, y]: Point): boolean {
  const bed = world.homes.lichtung.bed;
  const [ax, ay] = [g.mid[0] - bed[0], g.mid[1] - bed[1]];
  const [dx, dy] = [x - bed[0], y - bed[1]];
  const len = Math.hypot(ax, ay);
  const along = (dx * ax + dy * ay) / len;
  return along >= 0 && along <= len && Math.abs(dx * ay - dy * ax) / len <= 2;
}

/** Linie des Weltpfads vom Portalstein am Bett zur Plattform am Tor: je Feld ("x,y") seine Stelle ab dem Stein */
const pathRow = (p: { home: Point; gate: Point }) => new Map(line(p.home, p.gate).map((q, i) => [key(...q), i]));

/**
 * Halt des Fahrzeugs auf der Lichtung: neben der Plattform des Eistor-Portals am Bett (dort, wo das Kind das Portal
 * kennt), auf einem erreichbaren Feld ohne Aufpreis (`costs`), zwei Felder weg von Teichen, im Wunschbereich
 * (`STOP_STAGES[0]`). Zuerst auf der Linie des Weltpfads vom Portalstein zum Tor (`pathRow`), das nächste Feld am Stein:
 * Stein, Schlitten und Pfad liegen in einer Reihe (Weltpfade, Schritt 4). Ist dort nichts frei (Teich), so nah wie
 * möglich an der Plattform, dann nicht auf dem Fußweg (`onFootpath`), bei Gleichstand auf der Seite der Strecke. Gibt es dort keins, weicht er Stufe für Stufe aus (`stage`). undefined ohne Eistor, Portal oder Platz.
 */
export function lichtungStop(world: World): { at: Point; stage: StopStage } | undefined {
  const part = sledLichtung(world);
  const g = world.gates.get('eis');
  const portal = world.portals.get('eis');
  if (!part || !g || !portal) return undefined;
  const plate = portal.home;
  const row = pathRow(portal);
  const bed = world.homes.lichtung.bed;
  const axis = Math.atan2(g.mid[1] - bed[1], g.mid[0] - bed[0]);
  const end = part.straight.at(-1)!;
  const sideOf = (p: Point) => Math.sign(Math.sin(Math.atan2(p[1] - bed[1], p[0] - bed[0]) - axis));
  const side = sideOf(trackAt(g, -STRAIGHT)) || 1;
  for (let stage = 0; stage < STOP_STAGES.length; stage++) {
    const { r } = STOP_STAGES[stage]!;
    const found: { at: Point; rank: number[] }[] = [];
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const at: Point = [plate[0] + x, plate[1] + y];
        const d = Math.hypot(x, y);
        if (d > r || !part.from.has(key(...at))) continue;
        if ((at[0] === end[0] && at[1] === end[1]) || wet(world, at)) continue;
        if (part.cost(...at) !== 1) continue;
        // auf der Linie zuerst (das nächste Feld am Stein), sonst so nah wie möglich, nie sonst auf dem Fußweg
        const i = row.get(key(...at)) ?? (onFootpath(world, g, at) ? -1 : Infinity);
        if (i < 0) continue;
        found.push({ at, rank: [i, Math.round(d * 2), sideOf(at) === side ? 0 : 1, x, y] });
      }
    found.sort((a, b) => {
      for (let i = 0; i < a.rank.length; i++) if (a.rank[i] !== b.rank[i]) return a.rank[i]! - b.rank[i]!;
      return 0;
    });
    if (found[0]) return { at: found[0].at, stage: stage as StopStage };
  }
  return undefined;
}

/**
 * Feste Warteplätze an einem Halt: Wohnplätze der Gegend (erreichbar, nicht auf der Wiese, nicht an Durchgängen und
 * Plattformen) bis `SEAT_REACH` vom Halt, nicht an der Strecke oder am freien Platz hinter dem Halt (`keep`), nicht am Klangstein, nicht
 * an der Weltgrenze und nicht auf Gleis oder Bahnsteig eines anderen Fahrzeugs; der nächste zuerst
 */
export function sledSeats(world: World, realm: RegionId, at: Point, keep: ReadonlySet<string>): Point[] {
  const crossing = crossings(world).flatMap((c) => [...c.cells, ...[...c.seats.values()].flat().map((p) => key(...p))]);
  const busy = new Set([...crossing, ...grow([...world.stones.values()], 1)]);
  return world
    .spotsOf(realm)
    .filter(
      (p) =>
        cheb(p, at) <= SEAT_REACH &&
        !keep.has(key(...p)) &&
        !busy.has(key(...p)) &&
        !foreign(world.cell(...p)) &&
        atHome(world, { kind: 'region', region: realm }, ...p),
    )
    .sort(
      (a, b) =>
        cheb(a, at) - cheb(b, at) ||
        Math.hypot(a[0] - at[0], a[1] - at[1]) - Math.hypot(b[0] - at[0], b[1] - at[1]) ||
        a[0] - b[0] ||
        a[1] - b[1],
    )
    .slice(0, RIDE_SEATS);
}

/**
 * Die ganze Strecke des Schlittens (`path`, die Felder unter dem Bogen vom Halt im Kessel bis zum Halt auf der Lichtung),
 * die Treppe darunter (`stair`, Feld für Feld, auf der Lichtung auch schräg), der Bogen (`bend`; fehlt er, was es nicht
 * gibt, ist `path` die Treppe) und sein Halt dort
 */
export type SledLane = {
  path: readonly Point[];
  stair: readonly Point[];
  bend?: Laid;
  stop: { at: Point; stage: StopStage };
};

const lanes = new WeakMap<World, SledLane | null>();
/**
 * Die Strecke des Schlittens Feld für Feld (je Welt einmal): im Kessel und im Gang über die Felder mit `ride`
 * (`kesselPart`), durch die Tür, die geraden Reihen und den günstigsten Weg auf der Lichtung zum Halt (`lichtungStop`),
 * ohne Schleifen. Undefined ohne Paket der Eis-Welt (keine Felder mit `ride`), Eistor, Halt oder Weg
 */
export function sledLane(world: World): SledLane | undefined {
  if (!lanes.has(world)) lanes.set(world, laneOf(world));
  return lanes.get(world) ?? undefined;
}

function laneOf(world: World): SledLane | null {
  const g = world.gates.get('eis');
  const part = sledLichtung(world);
  const stop = lichtungStop(world);
  if (!g || !part || !stop) return null;
  const inner = kesselPart(world, g);
  if (!inner || inner.length < 2) return null;
  const home = inner[0]!;
  const [bx, by] = inner[1]!;
  // der freie Platz hinter dem Halt im Kessel (3 × 2 Felder, wie `yardOf` in worlds/eis/mitwachsen-sled-ground.ts)
  const [dx, dy] = [home[0] - bx, home[1] - by];
  const yard: Point[] = [];
  for (let a = 1; a <= 2; a++)
    for (let b = -1; b <= 1; b++) yard.push([home[0] + dx * a - dy * b, home[1] + dy * a + dx * b]);
  const best = widest(world, part, stop.at, [...inner, trackAt(g, 0)], yard);
  if (!best) return null;
  const { stair, bend } = best;
  return { path: bend?.path ?? fourWay(world, stair), stair, ...(bend && { bend }), stop };
}

/**
 * Die geraden Reihen auf der Lichtung so weit, wie der Bogen am weitesten bleibt (#197 H1): zuerst alle, ist er dann
 * enger als `ROUND`, auch kürzer (je `TRIM` Reihen weniger); je Länge zuerst mit geradem Anlauf auf den Halt `to`
 * (`arriveWay`), dann ohne. Der weiteste zählt: So biegt er dort ab, wo Platz ist; nach `TRIES` Bögen genügt
 * `ROUND_NARROW`. `before`: die Treppe im Kessel und im Gang bis zur Tür. Undefined ohne Weg
 */
function widest(world: World, part: Lichtung, to: Point, before: readonly Point[], yard: readonly Point[]) {
  let best: { stair: Point[]; bend?: Laid; radius: number } | undefined;
  let tries = 0;
  const laid = new Set<string>();
  const memo = waysMemo(world, part);
  const enough = () => !!best && (best.radius >= ROUND || (tries >= TRIES && best.radius >= ROUND_NARROW));
  for (let n = part.straight.length; n >= 1; n -= TRIM) {
    // reicht der Bogen schon, die Wege der nächsten Länge gar nicht erst suchen (sie kosten beim Laden der Welt)
    if (enough()) return best;
    const straight = part.straight.slice(0, n);
    const start = straight.at(-1)!;
    // mit geradem Anlauf und ohne; sind beide Wege gleich, nur einmal (der Bogen kostet beim Laden der Welt)
    const ways = [arriveWay(world, part, to, start, memo), lichtungWay(part, to, start, memo)];
    const same = (a: readonly Point[], b: readonly Point[]) =>
      a.length === b.length && a.every((p, i) => key(...p) === key(...b[i]!));
    for (const way of same(ways[0]!, ways[1]!) ? ways.slice(1) : ways) {
      if (enough()) return best;
      if (!way.length) continue;
      const stair = loopless([...before, ...straight, ...way.slice(1)]);
      // dieselbe Treppe gibt denselben Bogen: nur einmal legen
      const id = stair.map((p) => key(...p)).join(' ');
      if (laid.has(id)) continue;
      laid.add(id);
      tries++;
      const bend = sledBend(world, stair, yard);
      const radius = bend ? tightest(bend.curve) : 0;
      if (!best || radius > best.radius) best = { stair, ...(bend && { bend }), radius };
    }
  }
  return best;
}

/** So viele gerade Reihen weniger je Versuch, wenn der Bogen enger als `ROUND` bleibt (`widest`) */
const TRIM = 2;
/**
 * Nach so vielen Bögen reicht `ROUND_NARROW` (`widest`), je Bogen 0,2 bis 0,3 s beim Laden: seit der Prüfung nach #197
 * H1 drei statt sechs (Strecke über Seeds 1–300 höchstens etwa 1,3 statt 2,1 s; docs/games/waldwelt.md)
 */
const TRIES = 3;
/** So viele Felder läuft der Weg auf der Lichtung gerade auf den Halt zu, wo Platz ist (#197 H1, `arriveWay`) */
export const ARRIVE = 3;
/** So viele Felder vor dem Halt zählen für die Richtung, aus der der Weg kommt (`arriveWay`) */
const ARRIVE_LOOK = 6;

/**
 * Weg auf der Lichtung von `start` zum Halt `to` (`lichtungWay`), auf den letzten `ARRIVE` Feldern gerade (auch schräg),
 * aus der Richtung, aus der er ohnehin kommt (`arriveStraight`; vorher bog er oft erst auf dem letzten Feld in den Halt,
 * eng wie ein Haken): Felder ohne Aufpreis, je Schritt begehbar; leer, wenn es so nicht geht
 */
const arriveWay = (world: World, part: Lichtung, to: Point, start: Point, memo: WaysMemo): Point[] =>
  arriveStraight(
    (goal) => lichtungWay(part, goal, start, memo),
    to,
    ARRIVE,
    ARRIVE_LOOK,
    (a, b) => part.cost(...b) === 1 && (!a || both(world, ...a, ...b)),
  );

/** Die Treppe Feld für Feld je ein Schritt in x oder y: schräge Schritte über das Nachbarfeld, das begehbar ist */
function fourWay(world: World, stair: readonly Point[]): Point[] {
  const out: Point[] = [];
  stair.forEach((p, i) => {
    const q = stair[i - 1];
    if (q && q[0] !== p[0] && q[1] !== p[1]) out.push(both(world, ...q, p[0], q[1]) ? [p[0], q[1]] : [q[0], p[1]]);
    out.push(p);
  });
  return out;
}

/** So weit (Felder) um Anfang und Ende sucht der Weg über die Lichtung höchstens */
const WAY_PAD = 30;
/** Aufpreis (Zehntel eines Felds) je Nachbarfeld, auf das er nicht darf: lieber in der Mitte, so wird der Bogen weit */
const CLEAR = 4;

/** Aufpreis je Feld zwei Felder weiter, auf das der Weg nicht oder nur mit Aufpreis darf (#197 H1: mehr Platz für den Bogen) */
const CLEAR_FAR = 2;

/**
 * Aufpreis für (x, y) nach der Enge ringsum: `CLEAR` je Nachbarn, den der Weg nicht betreten darf (Wasser, Wiese,
 * Hindernis, nicht begehbar), `CLEAR_FAR` je Feld zwei weiter, das er nicht oder nur mit Aufpreis betritt
 */
function cramped(world: World, part: Lichtung, x: number, y: number): number {
  let n = 0;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      if (!dx && !dy) continue;
      if (Math.max(Math.abs(dx), Math.abs(dy)) === 2) {
        if (part.cost(x + dx, y + dy) !== 1) n += CLEAR_FAR;
      } else if (part.cost(x + dx, y + dy) === Infinity || !both(world, x, y, x + dx, y + dy)) n += CLEAR;
    }
  return n;
}

/**
 * Weg auf der Lichtung vom Ende der geraden Reihen zum Halt `to` über die acht Nachbarn (`treeFrom` im Bogen-Modul,
 * schräg nur ohne Ecke zu schneiden; Kosten wie die Wegsuche `costs`, in Zehnteln, dazu `CLEAR` je Nachbarfeld, auf das
 * er nicht darf), ab `start` (dem Ende der geraden Reihen, `laneOf`): Schräg über freies Feld liegt die Treppe schon
 * fast gerade und in der Mitte, so wird der Bogen weit. Findet es keinen (gibt es nicht), der Weg über die vier Nachbarn
 * vom Ende aller geraden Reihen (von anderswo keiner)
 */
function lichtungWay(part: Lichtung, to: Point, start: Point, memo: WaysMemo): Point[] {
  const id = `${key(...start)}>${key(...to)}`;
  if (!memo.ways.has(id)) memo.ways.set(id, searchWay(part, to, start, memo));
  return memo.ways.get(id)!;
}

/**
 * Was die Wegsuchen auf der Lichtung beim Legen einer Strecke (`widest`) teilen: Kosten und Schritte je Feld
 * (`rememberGrid`), schon gesuchte Wege ("Start>Ziel")
 */
type WaysMemo = ReturnType<typeof waysMemo>;
/**
 * Neu je Strecke (`widest`): Kosten (wie `costs`, in Zehnteln, dazu `cramped`) und Schritte hängen nur an der Welt,
 * nicht an Start und Ziel der Suche. Bis dahin rechnete jede der bis zu zwanzig Suchen sie neu, das kostete beim Laden
 * der Welt mehr als alle Bögen (#197 H1, Pipeline: Teil 2 der Unit-Tests lief in seine Frist). Nur für eine Strecke, so
 * sieht sie die Welt, wie sie dann ist
 */
const waysMemo = (world: World, part: Lichtung) => ({
  grid: rememberGrid({
    step: (a, b) => part.cost(...b) < Infinity && part.cost(...a) < Infinity && both(world, ...a, ...b),
    cost: (x, y) => part.cost(x, y) * 10 + cramped(world, part, x, y),
  }),
  ways: new Map<string, Point[]>(),
});

/** Der Weg von `start` zu `to` wie `lichtungWay`, neu gesucht (Kosten und Schritte aus `memo`) */
function searchWay(part: Lichtung, to: Point, start: Point, memo: WaysMemo): Point[] {
  const way = treeFrom(start, boxOf([start, to], WAY_PAD), memo.grid, to).to(to);
  if (way.length) return way;
  // die Wege über die vier Nachbarn gehen vom Ende aller geraden Reihen aus
  const end = part.straight.at(-1)!;
  if (start[0] !== end[0] || start[1] !== end[1]) return [];
  const out: Point[] = [];
  for (let k = key(...to); k; k = part.from.get(k) ?? '') out.unshift(fromKey(k));
  return out;
}

/** So viele Felder vor und hinter der Tür des Eistors bleibt der Bogen genau auf der Spur (gerade durch die Torflügel) */
export const DOOR_STRAIGHT = 1;

/**
 * Felder im Kessel, über die der Bogen nie führt (je Welt einmal, wie die Strecke selbst, `forbidden` in
 * worlds/eis/mitwachsen-sled-ground.ts): Wohnplätze und Wohnorte der Eis-Tiere, Plattformen samt zwei Feldern, Wiese,
 * Klangstein, Fischkisten und Eiszapfen samt einem Feld
 */
const shutSets = new WeakMap<World, Set<string>>();
function kesselShut(world: World, stair: readonly Point[]): Set<string> {
  let s = shutSets.get(world);
  if (s) return s;
  s = new Set([
    ...world.spotsOf('eis').map((p) => key(...p)),
    ...[...world.spawns].filter(([id]) => id.startsWith('eis:')).map(([, p]) => key(...p)),
    ...grow([...world.stones.values()], 1),
  ]);
  // rings um die Treppe im Kessel (der Bogen bleibt in ihrer Nähe), drei Felder weiter
  const inner = stair.filter((p) => world.realm(...p) === 'eis');
  const [x0, x1, y0, y1] = inner.length ? boxOf(inner, 3 + 2) : [0, -1, 0, -1];
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const c = world.cell(x, y);
      const reach = c.portal
        ? 2
        : c.garden || c.deco === 'klangstein' || c.deco === 'fishcrate' || c.deco === 'icicle'
          ? 1
          : -1;
      for (const k of reach >= 0 ? grow([[x, y]], reach) : []) s.add(k);
    }
  shutSets.set(world, s);
  return s;
}

/** Ist das Feld in der Eis-Welt frei für den Bogen: Schnee des Kessels, nichts darauf, keine Spur und kein Halt anderer */
function snowFree(world: World, stair: readonly Point[], x: number, y: number): boolean {
  const c = world.cell(x, y);
  return (
    c.region === 'eis' &&
    world.realm(x, y) === 'eis' &&
    c.ground === 'snow' &&
    !c.solid &&
    !c.deco &&
    !c.slide &&
    !c.portal &&
    !c.garden &&
    !c.stop &&
    (!c.ride || c.ride === RIDE) &&
    !kesselShut(world, stair).has(key(x, y))
  );
}

/** So weit (Schachbrett) von der Tür darf der Bogen über Felder mit Aufpreis (`TIGHT`): beim Weg aus der Bucht hinaus */
export const BAY = 10;
/** Liegt die Rutschspur höchstens ein Feld neben (x, y)? Dort fährt der Schlitten nie (`SLIDE_GAP` im Kessel) */
const slideNear = (world: World, x: number, y: number) =>
  [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => !!world.cell(x + dx, y + dy).slide));

/**
 * Die Treppe der Schneespur `stair` (vom Halt im Kessel bis zum Halt auf der Lichtung) auf dem Bogen (#175 D4): fest
 * bleibt die Tür des Eistors samt `DOOR_STRAIGHT` Feldern davor und dahinter; an den Halten läuft die Linie gespiegelt
 * gerade an (`bendLine`) und darf gleich biegen. Über Felder neben der Treppe nur auf freien Boden, nie bis ein Feld an
 * die Rutschspur: im Gang neben die Spur (keine Wand), im Kessel auf freien Schnee (nicht auf den Platz hinter dem Halt
 * `yard`, keine Wohnplätze), auf der Lichtung auf Felder ohne Aufpreis (mit Aufpreis nur bis `BAY` von der Tür oder
 * über Ecken, die die Treppe selbst schneidet, `cornersOf`), je Schritt in beiden Richtungen begehbar (`both`)
 */
export function sledBend(world: World, stair: readonly Point[], yard: readonly Point[]): Laid | undefined {
  const part = sledLichtung(world);
  const door = stair.findIndex((p) => world.cell(...p).region === 'border' || !!world.cell(...p).gate);
  const posts = new Set(yard.map((p) => key(...p)));
  const corners = cornersOf(world, stair);
  return bendStair(stair, {
    fixed: (i) => door >= 0 && Math.abs(i - door) <= DOOR_STRAIGHT,
    free: (x, y) => {
      if (posts.has(key(x, y)) || slideNear(world, x, y)) return false;
      const c = world.cell(x, y);
      if (c.region === 'wild') return !c.solid && !c.deco && !c.gate && !c.plate && !c.portal;
      if (world.realm(x, y) !== 'lichtung') return snowFree(world, stair, x, y);
      const cost = part?.cost(x, y) ?? Infinity;
      return (
        c.region === 'lichtung' &&
        (cost === 1 ||
          (cost < Infinity && ((door >= 0 && cheb([x, y], stair[door]!) <= BAY) || corners.has(key(x, y)))))
      );
    },
    step: (a, b) => both(world, ...a, ...b),
  });
}

/**
 * Die Ecken, die die Treppe `stair` mit einem schrägen Schritt selbst schneidet (#197 H1): Über sie darf der Bogen auch
 * mit Aufpreis (`costs`), etwa wo die Treppe schräg an einer Plattform vorbeigeht (vorher scheiterte in Seed 154 dort
 * der ganze Bogen und lag mit Ecken von 0,35 auf der Treppe). Nie über einen Warteplatz am Rand der Welt
 */
function cornersOf(world: World, stair: readonly Point[]): ReadonlySet<string> {
  const seats = new Set(crossings(world).flatMap((c) => [...c.seats.values()].flat().map((p) => key(...p))));
  const out = new Set<string>();
  stair.forEach(([x, y], i) => {
    const next = stair[i + 1];
    if (!next || next[0] === x || next[1] === y) return;
    for (const k of [key(next[0], y), key(x, next[1])]) if (!seats.has(k)) out.add(k);
  });
  return out;
}

/**
 * Wo der Schlitten auf der Lichtung fährt, hält und wartet, für ein anderes Fahrzeug, das dort seinen Platz sucht (der
 * Traktor, #147 Aufgabe 7): alle Felder seiner Strecke (`path`), die Felder seines Halts dort (`halt`: Sitz und das Feld
 * davor, wie `stopsOf`) und seine Warteplätze dort (`seats`, dieselben wie in seiner Strecke: Der freie Platz hinter dem
 * Halt im Kessel, den er dort auch meidet, liegt weit weg von jedem Wohnplatz der Lichtung). Undefined ohne Schlitten
 */
export function sledOnLichtung(
  world: World,
): { path: readonly Point[]; halt: readonly Point[]; seats: Point[] } | undefined {
  const lane = sledLane(world);
  if (!lane) return undefined;
  const { path, stop } = lane;
  const halt = [stop.at, path.at(-2) ?? stop.at];
  return { path, halt, seats: sledSeats(world, 'lichtung', stop.at, grow(path, 1)) };
}

/** Schleifen herausnehmen: Kehrt der Weg auf ein Feld zurück (aus der Bucht zurück an den Rand der Tür), fällt sie weg */
function loopless(path: readonly Point[]): Point[] {
  const out: Point[] = [];
  const at = new Map<string, number>();
  for (const p of path) {
    const i = at.get(key(...p));
    if (i !== undefined) for (const q of out.splice(i + 1)) at.delete(key(...q));
    else {
      at.set(key(...p), out.length);
      out.push(p);
    }
  }
  return out;
}

/**
 * Strecke im Kessel und im Gang, vom Halt im Kessel bis zum ersten Feld hinter der Tür: Breitensuche über die Felder
 * mit `ride` ab dem Gang; der Halt ist das Feld am Ende
 */
function kesselPart(world: World, g: GatePlace): Point[] | undefined {
  const start = trackAt(g, 1);
  if (world.cell(...start).ride !== RIDE) return undefined;
  const from = new Map<string, string>([[key(...start), '']]);
  const queue: Point[] = [start];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    for (const [dx, dy] of ALL) {
      const k = key(x + dx, y + dy);
      if (from.has(k) || world.cell(x + dx, y + dy).ride !== RIDE || !both(world, x, y, x + dx, y + dy)) continue;
      from.set(k, key(x, y));
      queue.push([x + dx, y + dy]);
    }
  }
  const path: Point[] = [];
  for (let k = key(...queue.at(-1)!); k; k = from.get(k) ?? '') path.push(fromKey(k));
  return path;
}
