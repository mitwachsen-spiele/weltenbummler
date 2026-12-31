// Was hinter dem Gang eines Tors liegt – rein und deterministisch: die Welt aus ihrem Paket (worlds/<welt>/) oder,
// wenn das Paket fehlt (noch nicht geladen, Laden gescheitert), eine Klippe am Ende des Gangs (am Eistor aus Eis, am
// Höhlentor aus Fels). Hinter einem Tor ohne Welt, das nie aufgeht, steht nichts: Der Gang endet in der Landschaft.
// Wo eine Welt liegen darf: hinter dem Felsring, fern der anderen Gänge und außerhalb der Hülle jeder Welt, die in
// `REGIONS` vor ihr steht (`hullOf`, ohne deren Paket berechnet). Teil von mitwachsen-world.ts, je Gegend einmal.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Welt-Pakete“)

import {
  keyOf,
  regionBehind,
  roomOf,
  type GateId,
  type Point,
  type RegionId,
  type Room,
} from '../../data/games/mitwachsen';
import { openStory, type StoryId } from '../../data/games/mitwachsen-stories';
import type { Cell, Ground } from './mitwachsen-cell';
import type { Aside, Beyond, Gang, InsideBuilt, Kessel, WorldPack } from './mitwachsen-pack-types';
import type { Portal, PortalId } from './mitwachsen-portal';
import { clearOf, gridOf, rimClear, rimOf, type Clear } from './mitwachsen-aside-search';

/**
 * Was hinter dem Tor liegt: die Welt aus dem Paket mit Portal und Klangstein, ohne Paket nur eine Klippe (ohne beide)
 * oder gar nichts (`built` false: Das Tor geht nie auf, die Welt baut hier nichts, die Gegend hat keine Felder)
 */
export type Behind = Omit<Kessel, 'stone' | 'portal'> & {
  portals: [PortalId, Portal][];
  stones: [StoryId, Point][];
  built: boolean;
  way?: InsideBuilt['way']; // nur eine Gegend in einer Gegend: der Weg durch ihre Tür (#234 P5)
  homeIn?: RegionId; // nur eine Gegend in einer Gegend ohne Bett drinnen (#255 K1): ihr Zuhause ist das dieser Gegend
};

const CLOSED = [3, 4, 5]; // Klippe am Ende des Gangs ohne Welt-Paket: Reihe für Reihe höher, wie die Kesselklippen
/** Boden der Klippe je Tor: am Eistor Eis, sonst Fels */
const CLIFF: Partial<Record<GateId, Ground>> = { eis: 'ice' };

/**
 * Die Welt hinter dem Gang des Tors `gate` in die Karte bauen (`map`, dort liegt schon der Gang). Mit Paket erzählt ihr
 * Klangstein die zweite Fassung der Geschichte des Tors (`openStory`, beim Eistor „Wenn das Tor offen ist“), dazu ihre
 * weiteren Klangsteine (`Kessel.more`, Grotte: `lichtgeister`). Ohne Paket
 * steht hinter dem Gang eines Tors, das aufgehen kann (`closable`: es hat einen Schlüssel), eine Klippe (am Eistor aus
 * Eis, sonst aus Fels, `CLIFF`), ebenso hinter einem, dessen Gegend eine Welt hat (`roomOf`: das Höhlentor; die
 * Wolkenwelt nur mit ihrem Schalter, ohne ihn baut auch ihr Paket nichts);
 * hinter einem anderen, das nie aufgeht, gar nichts. Die Welt hat dann keine Felder, keine Wohnorte und kein Portal;
 * ihr Bett liegt am Ende des Gangs (in der Klippe), nur damit jede Gegend ein Zuhause hat.
 */
export function behind(
  pack: WorldPack | undefined,
  seed: number,
  gang: Gang,
  beyond: Beyond,
  passage: (x: number, y: number) => Cell,
  map: Map<string, Cell>,
  gate: GateId,
  closable = !!keyOf(gate) || !!roomOf(regionBehind(gate)), // kann das Tor aufgehen, oder liegt dahinter eine Welt?
): Behind {
  if (pack?.build && (roomOf(regionBehind(gate)) || !regionBehind(gate)?.room)) {
    const { stone, portal, more = [], ...rest } = pack.build(seed, gang, beyond, passage, map);
    const story = openStory(gate);
    return {
      ...rest,
      portals: portal ? [portal] : [],
      stones: [...(story ? [[story, stone] as [StoryId, Point]] : []), ...more],
      built: true,
    };
  }
  const bed = gang.at(0, gang.end + CLOSED.length);
  const none = { bed, realm: new Set<string>(), spots: [], spawns: new Map<string, Point>(), portals: [], stones: [] };
  if (!closable) return { ...none, built: false };
  const span = gang.half + gang.wall;
  const ground = CLIFF[gate] ?? 'stone';
  CLOSED.forEach((h, i) => {
    for (let u = -span; u <= span; u++) {
      const [x, y] = gang.at(u, gang.end + 1 + i);
      map.set(`${x},${y}`, { h, ground, deco: 'rock', region: 'border', solid: true, biome: gate });
    }
  });
  return { ...none, built: true };
}

/** So viele Felder bleibt die Welt hinter einem Tor (samt Klippen) mindestens von den Ausgängen der anderen Gänge weg */
export const EXIT_GAP = 12;

/**
 * Wo eine Welt mit dem Platz `room` gerade hinter dem Gang liegt (wie der Gletscherkessel): t ihrer Mitte, so nah wie
 * möglich am Ende des Gangs, aber mit ihrer ganzen Hülle (Ellipse samt Abstand) in `beyond`. Geprüft wird die Hülle an
 * ihrem Rand: Die Lichtung samt Felsring ist eine Ellipse um die Mitte der Welt, die nie in der Hülle liegt; berührt sie
 * die Hülle, dann auch ihren Rand (ebenso die Kreise um die Ausgänge der anderen Gänge und die Hüllen anderer Welten).
 */
export function straightCentre(gang: Gang, beyond: Beyond, { rx, ry, gap }: Room): number {
  const [A, B] = [rx + gap, ry + gap];
  let centre = gang.end + ry;
  while (!hullClear(gang, 0, centre, A, B, beyond) && centre < gang.end + 400) centre++;
  return centre;
}

/** Liegt der Rand der Hülle A × B um die Mitte bei t = `c`, quer um `side` versetzt, ganz in `beyond`? */
function hullClear(gang: Gang, side: number, c: number, A: number, B: number, beyond: Beyond): boolean {
  // zuerst die vier Scheitel (sie gehören zum Rand): Meist liegt schon einer im Weg, das spart den ganzen Rand
  const tips = [gang.at(side - A, c), gang.at(side + A, c), gang.at(side, c - B), gang.at(side, c + B)];
  if (!tips.every(([x, y]) => beyond(x, y))) return false;
  for (let u = -A; u <= A; u++) {
    const h = Math.ceil(B * Math.sqrt(1 - (u / A) ** 2));
    if (!beyond(...gang.at(side + u, c - h)) || !beyond(...gang.at(side + u, c + h))) return false;
  }
  for (let v = -B; v <= B; v++) {
    const h = Math.ceil(A * Math.sqrt(1 - (v / B) ** 2));
    if (!beyond(...gang.at(side - h, c + v)) || !beyond(...gang.at(side + h, c + v))) return false;
  }
  return true;
}

/** Liegt (u, t) in der Hülle A × B um (side, c)? */
const inHull = (u: number, t: number, side: number, c: number, A: number, B: number) =>
  ((u - side) / A) ** 2 + ((t - c) / B) ** 2 < 1;

/**
 * Ab so vielen Feldern zwischen dem Ende des Gangs und dem Rand ihres Platzes rückt eine Welt, die es darf
 * (`Region.aside`), neben ihren Gang. Über Seeds 1–900 sind es gerade dahinter 0–7 Felder oder 109–178 (hinter der
 * Eis-Welt); dazwischen nichts
 */
export const LONG_STEG = 20;
/** So weit rückt eine Welt höchstens quer neben ihren Gang */
const MAX_SIDE = 80;

/**
 * Lage einer Welt, die neben ihren Gang rücken darf (`Region.aside`, Umbau U4 #48): gerade dahinter (`straightCentre`),
 * solange sie dort höchstens `from` Felder (sonst `LONG_STEG`) hinter dem Ende des Gangs beginnt. Sonst die Lage mit dem kürzesten Steg
 * (Felder geradeaus plus quer, eine Ecke): ihre Hülle in `beyond` und fern dessen, was spätere Welten belegen (`taken`,
 * erst bei Bedarf gerechnet: die Grotte, wie sie ohne diese Lage liegt, so rückt sie nie), ebenso ihr Steg samt Wulst
 * (`turnOf`). `mouth`: so viele Reihen hinter dem Rand ihres Platzes beginnt ihr Boden. Ohne bessere Lage gerade dahinter.
 * `yields` (`Region.yields`, die Wald-Welt): Sie rückt auch, wenn ihre Hülle gerade dahinter in `taken` läge, und ihre
 * Lage sagt, ob sie samt Steg und Abstand fern von `taken` liegt (`Aside.clear`, #147). `rescue` (`Region.rescues`, die
 * Wasserwelt, #235 W1): Findet sie so keine Lage und berührte gerade dahinter eine frühere Welt (sonst `Aside.touches`) oder
 * ließe sie dort der Grotte keinen Platz (`fits` mit der Lage gerade dahinter falsch), rückt sie trotzdem (`rescueOf`)
 */
export function asideOf(
  gang: Gang,
  beyond: Beyond,
  room: Room,
  mouth: number,
  taken: () => Beyond,
  ring: Beyond, // ganz hinter dem Felsring (`beyondRing` in mitwachsen-world.ts)
  {
    from = LONG_STEG,
    yields = false,
    wayClear = false,
    rescue,
  }: {
    from?: number | undefined;
    yields?: boolean | undefined;
    wayClear?: boolean | undefined;
    rescue?: ((aside: Aside) => boolean) | undefined;
  } = {},
): Aside {
  const straight = straightCentre(gang, beyond, room);
  const long = straight - gang.end - room.ry;
  const plain: Aside = { centre: straight, side: 0, turn: gang.end };
  let other: Beyond | undefined;
  // je Feld einmal gefragt: Die Lagen überdecken sich fast ganz, und eine große Welt (die Lava-Welt seit Aufgabe 15 von
  // #96, Hülle 36 × 97) prüfte sonst Millionen Felder (bis 5,7 s in Seed 302)
  const near = remember(beyond);
  const free = remember((x, y) => !(other ??= taken())(x, y));
  // Eine Welt, die ausweicht (`Region.yields`), rückt auch, wenn sie gerade dahinter belegte, was spätere Welten ohne sie
  // belegen (die Grotte); dann sucht sie weiter als bis zur Länge des geraden Stegs (`YIELD_REACH`)
  const clash = yields && !plainFree(gang, straight, room, free);
  // `wayClear` (`Region.wayClear`, die Wüstenwelt, #217 Aufgabe 2): Ihr ganzes Land samt Steg und Abstand bleibt fern
  // der früheren Welten. Hinter dem Felsring zählt dafür `beyond` (dort fehlen die Hüllen der früheren Welten und die
  // Kreise um die anderen Ausgänge), davor der Felsring selbst. `straightCentre` prüft nur den Rand der Hülle: Führt die
  // Verlängerung des Gangs durch eine frühere Welt, sucht sie neben dem Gang weiter (`WAY_REACH`, `WAY_SIDE`)
  const early: Beyond | undefined = wayClear ? (x, y) => !ring(x, y) || near(x, y) : undefined;
  const blocked = !!early && !plainFree(gang, straight, room, early);
  if (long <= from && !clash && !blocked) return yields ? { ...plain, clear: true } : plain;
  const reach = blocked ? Math.max(long, WAY_REACH) : clash ? Math.max(long, YIELD_REACH) : long;
  const seek: Seek = { gang, room, mouth, ring, near, free, early, yields, narrow: blocked };
  const found = seekAside(seek, reach, blocked ? WAY_SIDE : MAX_SIDE) ?? rescueOf(seek, rescue, blocked, clash, plain);
  // ohne bessere Lage gerade dahinter; eine Welt, die ausweicht, dort fern der späteren nur, wenn ihre Hülle frei ist.
  // War schon der gerade Weg belegt (`blocked`), berührt ihr Land dort eine frühere Welt: gemeldet (`Aside.touches`),
  // damit ein Test es über alle Seeds findet (gemessen 0 von 900, #217 Aufgabe 2)
  const back = yields && !clash ? { ...plain, clear: true as const } : plain;
  return found ?? (blocked ? { ...back, touches: true } : back);
}

/**
 * Lage einer Welt, die sonst keine findet (`Region.rescues`, die Wasserwelt, #235 W1; gemessen in W0: Seeds 209, 745 und
 * 851 berührten gerade dahinter Wüste oder Eis-Welt, in 660 blieb der Grotte kein Platz): fern nur der früheren Welten
 * (nicht der Grotte), ihr Steg darf schmal sein, die kürzeste Lage neben dem Gang, in der die Grotte noch Platz hat
 * (`fits`, nur für Lagen gefragt, die sonst passen). Nur, wenn sie gerade dahinter eine frühere Welt berührte
 * (`blocked`) oder der Grotte dort keinen Platz ließe (`clash` und `fits` mit der Lage gerade dahinter, `plain`, falsch).
 * Ohne `Aside.clear`: Die Grotte meidet dann ihr Land und rückt (`roomOf` in mitwachsen-world.ts). Wich sie der Grotte
 * nur nicht aus (nicht `blocked`), rückt sie mindestens um ihre eigene
 * Breite samt Abstand: So bleibt ihr Platz gerade hinter dem Gang frei, und die Suche fragt die Grotte nicht für jede
 * Lage gleich daneben, wo sie den Weg der Grotte ebenso versperrte (660: je Frage bis 2 s)
 */
function rescueOf(
  seek: Seek,
  fits: ((aside: Aside) => boolean) | undefined,
  blocked: boolean,
  clash: boolean,
  plain: Aside,
): Aside | undefined {
  if (!fits || !(blocked || (clash && !fits(plain)))) return undefined;
  const least = blocked ? 1 : seek.room.rx + seek.room.gap;
  const open: Seek = { ...seek, free: () => true, narrow: true };
  for (let cost = 1; cost < WAY_REACH; cost++)
    for (let s = least; s <= Math.min(cost, MAX_SIDE); s++)
      for (const side of [s, -s]) {
        const found = asideAt(open, side, seek.gang.end + seek.room.ry + cost - s);
        if (!found) continue;
        // ohne `clear`: Die Grotte meidet ihr Land
        const aside: Aside = { centre: found.centre, side, turn: found.turn, ...(found.narrow && { narrow: true }) };
        if (fits(aside)) return aside;
      }
  return undefined;
}

/**
 * Was die Suche einer Welt neben ihrem Gang braucht (`asideOf`): Gang, Platz, Reihen bis zum Boden (`mouth`), den
 * Felsring, wo sie liegen darf (`near`), was die späteren belegen (`free` heißt frei davon), mit `Region.wayClear` fern
 * der früheren (`early`), ob sie ausweicht (`yields`) und ob ihr Steg schmal sein darf (`narrow`)
 */
type Seek = {
  gang: Gang;
  room: Room;
  mouth: number;
  ring: Beyond;
  near: Beyond;
  free: Beyond;
  early: Beyond | undefined;
  yields: boolean;
  narrow: boolean;
};

/** Die Lage mit dem kürzesten Steg (Felder geradeaus plus quer, bis `reach`, höchstens `wide` quer), sonst undefined */
function seekAside(seek: Seek, reach: number, wide: number): Aside | undefined {
  for (let cost = 1; cost < reach; cost++)
    for (let s = 1; s <= Math.min(cost, wide); s++)
      for (const side of [s, -s]) {
        const found = asideAt(seek, side, seek.gang.end + seek.room.ry + cost - s);
        if (found) return found;
      }
  return undefined;
}

/**
 * Passt die Welt mit ihrer Mitte bei t = `centre`, quer um `side`? Ihre Hülle in `near` und fern dessen, was spätere
 * Welten belegen (mit `early` auch fern der früheren), ebenso ihr Steg samt Wulst (`turnOf`). Bei einer Welt, die
 * ausweicht, auch ihr Steg samt Abstand (`movedLand`, `Aside.clear`): Die Grotte bleibt, wo sie ohne sie liegt; darf er
 * schmal sein (`narrow`) und passt er nur so, ohne Abstand (`Aside.narrow`)
 */
function asideAt(seek: Seek, side: number, centre: number): Aside | undefined {
  const { gang, room, mouth, free, early, yields, narrow } = seek;
  const [A, B] = [room.rx + room.gap, room.ry + room.gap];
  if (!rimClear(rimOf(A, B), side, centre, gridFor(seek))) return undefined;
  // erst der Steg, dann die ganze Fläche: Die Antwort ist dieselbe (alles nur Fragen), aber der Steg ist schnell geprüft
  // und scheitert oft, wo die Fläche frei ist (#217 Aufgabe 14: in Seed 96 mit der Wüste 5208 von 30189 Lagen; die Lage
  // der Grotte dort brauchte 8,5 s, so 2 s)
  const turn = turnOf(gang, side, centre, room, mouth, clearFor(seek));
  if (turn === undefined || !areaFree(gang, side, centre, A, B, free)) return undefined;
  if (early && !areaFree(gang, side, centre, A, B, early)) return undefined;
  const aside = { centre, side, turn };
  if (!yields) return aside;
  const away: Beyond = early ? (x, y) => free(x, y) && early(x, y) : free;
  const last = centre - room.ry + mouth;
  if (stegFree(gang, aside, last, room.gap, away)) return { ...aside, clear: true };
  // ist schon die Verlängerung des Gangs belegt, darf der Steg schmal sein: nur Boden und Wulst fern der anderen
  if (narrow && stegFree(gang, aside, last, 0, away)) return { ...aside, clear: true, narrow: true };
  return undefined;
}

/** Je Suche (`Seek`) einmal: `near` als Tabelle im Raster des Gangs (`gridOf`) */
const grids = new WeakMap<Seek, (u: number, t: number) => boolean>();
function gridFor(seek: Seek): (u: number, t: number) => boolean {
  let g = grids.get(seek);
  if (!g) grids.set(seek, (g = gridOf(seek.gang, seek.near)));
  return g;
}

/** Liegt der Steg einer gerückten Welt samt Abstand (wie in `movedLand`) hinter dem Ende des Gangs ganz in `free`? */
function stegFree(gang: Gang, aside: Aside, mouth: number, gap: number, free: Beyond): boolean {
  const near = 1 + gap;
  for (const [u, t] of stegOf(gang, aside, mouth))
    for (let du = -near; du <= near; du++)
      for (let dt = -near; dt <= near; dt++) if (t + dt > gang.end && !free(...gang.at(u + du, t + dt))) return false;
  return true;
}

/**
 * So weit (Felder Steg geradeaus plus quer) sucht eine Welt, die ausweicht (`Region.yields`), eine Lage neben ihrem
 * Gang, wenn sie gerade dahinter belegte, was spätere Welten ohne sie belegen; findet sie keine, bleibt sie gerade dahinter
 */
const YIELD_REACH = 120;
/**
 * So weit (Felder Steg geradeaus plus quer) und so weit quer sucht eine Welt mit `wayClear` (die Wüstenwelt, #217
 * Aufgabe 2), wenn schon die Lage gerade hinter dem Gang samt Verlängerung des Gangs eine frühere Welt berührt
 */
const WAY_REACH = 400;
const WAY_SIDE = 60;

/** Liegt die Hülle gerade hinter dem Gang (`hullOf` um `centre`: Fläche samt Abstand und der Steg bis dorthin) in `free`? */
function plainFree(gang: Gang, centre: number, room: Room, free: Beyond): boolean {
  const [A, B, side] = [room.rx + room.gap, room.ry + room.gap, gang.half + gang.wall + room.gap];
  for (let t = gang.end + 1; t < centre; t++)
    for (let u = -side; u <= side; u++) if (!free(...gang.at(u, t))) return false;
  return areaFree(gang, 0, centre, A, B, free);
}

/** `f` mit Gedächtnis: jedes Feld wird nur einmal gefragt */
function remember(f: Beyond): Beyond {
  const seen = new Map<number, boolean>();
  return (x, y) => {
    const k = (x + 32768) * 65536 + (y + 32768); // Zahl statt Text: schneller (Felder liegen weit unter ±32768)
    let v = seen.get(k);
    if (v === undefined) seen.set(k, (v = f(x, y)));
    return v;
  };
}

/**
 * Je `free` das Feld (Lage am Gang `gang`), an dem `areaFree` zuletzt scheiterte. Die Lagen der Suche (`seekAside`)
 * liegen dicht an dicht, meist scheitert die nächste am selben Feld: zuerst gefragt, ist die Antwort gleich, nur früher.
 * Seit die Wüste an ist (#217 Aufgabe 14): Lage der Grotte in Seeds 149, 255 und 271 je gut 1 s, so 0,1 bis 0,4 s
 */
const blockers = new WeakMap<Beyond, { gang: Gang; u: number; t: number }>();

/** Liegt die ganze Fläche der Hülle (nicht nur ihr Rand) in `free`? Spätere Welten haben schmale Gänge */
function areaFree(gang: Gang, side: number, c: number, A: number, B: number, free: Beyond): boolean {
  const inArea = (u: number, v: number) =>
    Math.abs(u) <= A && Math.abs(v) <= Math.floor(B * Math.sqrt(1 - (u / A) ** 2));
  const last = blockers.get(free);
  if (last?.gang === gang && inArea(last.u - side, last.t - c) && !free(...gang.at(last.u, last.t))) return false;
  for (let u = -A; u <= A; u++) {
    const h = Math.floor(B * Math.sqrt(1 - (u / A) ** 2));
    for (let v = -h; v <= h; v++)
      if (!free(...gang.at(side + u, c + v))) {
        blockers.set(free, { gang, u: side + u, t: c + v });
        return false;
      }
  }
  return true;
}

/**
 * Reihe der Ecke des Stegs einer gerückten Welt (Mitte bei t = `centre`, quer um `side`): so spät wie möglich, das
 * Querstück endet vor der Mündung; Boden und Wulst ringsum (ein Feld, auch schräg) liegen in der Hülle oder in `free`.
 * Neben dem Ende des Gangs (bis zu seiner letzten Reihe) ist der Felsring die Wand, wo er noch steht; wo er schon endet,
 * steht auch dort Wulst. Undefined, wenn keine passt
 */
function turnOf(gang: Gang, side: number, centre: number, room: Room, mouth: number, clear: Clear): number | undefined {
  const [A, B, h] = [room.rx + room.gap, room.ry + room.gap, gang.half];
  const last = centre - room.ry + mouth;
  const ok = (u: number, t: number) => inHull(u, t, side, centre, A, B) || clear.ok(u, t);
  // je Feld einmal gerechnet: Die Stege der Ecken überdecken sich fast ganz (sonst bis 3 s für eine große Welt). Was
  // ohne die Hülle schon passt (`clear.around`), passt auch mit ihr: Das weiß die Suche schon für jede Lage
  const seen = new Map<number, boolean>();
  const around = (u: number, t: number) => {
    if (clear.around(u, t)) return true;
    const k = (u + 32768) * 65536 + (t + 32768);
    let v = seen.get(k);
    if (v === undefined) seen.set(k, (v = [-1, 0, 1].every((du) => [-1, 0, 1].every((dt) => ok(u + du, t + dt)))));
    return v;
  };
  // Das letzte Stück in die Welt (quer um `side`, ab der Reihe hinter der Ecke) wird mit jeder früheren Ecke nur länger:
  // Passt eine seiner Reihen nicht, passt auch keine frühere Ecke
  const rowOk = (t: number) => {
    for (let u = side - h; u <= side + h; u++) if (!around(u, t)) return false;
    return true;
  };
  // Das Stück geradeaus (Reihen hinter dem Ende des Gangs bis vor die Ecke) wird mit jeder späteren Ecke nur länger: Es
  // passt bis vor die erste Reihe, die nicht passt (`straight`). So prüft jede Ecke nur noch ihr Querstück, derselbe Boden
  // wie `stegOf` (#217 Aufgabe 2: Eine Welt mit `wayClear` sucht weit, sonst Minuten)
  // Reihen vor der Hülle (auch schräg nicht an ihr) passen wie ohne sie: so weit fragt die Suche (`clear.straight`)
  const before = Math.min(last, centre - B - 1);
  let straight = clear.straight(before);
  while (straight <= last && [...Array(2 * h + 1).keys()].every((i) => around(i - h, straight))) straight++;
  // Eine Ecke passt nur, wenn ihr Querstück vor `straight` endet; dahinter muss jede Reihe des letzten Stücks passen.
  // Passt eine vor der Hülle nicht, passt keine Ecke (dieselbe Antwort wie die Schleife unten, nur ohne sie)
  if (clear.stops(side, straight + 2 * h + 1, before)) return undefined;
  const [lo, hi] = [Math.min(0, side), Math.max(0, side)];
  const crossOk = (turn: number) => {
    for (let t = turn - h; t <= turn + h; t++) for (let u = lo - h; u <= hi + h; u++) if (!around(u, t)) return false;
    return true;
  };
  for (let turn = last - 1 - h; turn >= gang.end + 1 + h; turn--) {
    if (!rowOk(turn + h + 1)) return undefined;
    if (turn - h - 1 < straight && crossOk(turn)) return turn;
  }
  return undefined;
}

/** Je Suche (`Seek`) einmal: was für ihren Steg ohne Hülle gilt (`clearOf`) */
const clears = new WeakMap<Seek, Clear>();
function clearFor(seek: Seek): Clear {
  let c = clears.get(seek);
  if (!c) {
    const { gang, near, free, ring } = seek;
    clears.set(seek, (c = clearOf(gang, (x, y) => near(x, y) && free(x, y), ring)));
  }
  return c;
}

/**
 * Boden des Stegs vom Ende des Gangs bis zur Mündung (Reihe `mouth`) als (u, t) im Raster des Gangs, so breit wie der
 * Gang: gerade (`side` 0) oder geradeaus bis zur Ecke (`turn`), quer bis vor die gerückte Welt, wieder geradeaus
 */
export function stegOf(gang: Pick<Gang, 'end' | 'half'>, { side, turn }: Aside, mouth: number): Point[] {
  const h = gang.half;
  const out: Point[] = [];
  const leg = (u0: number, u1: number, t0: number, t1: number) => {
    for (let t = t0; t <= t1; t++) for (let u = u0; u <= u1; u++) out.push([u, t]);
  };
  if (!side) {
    leg(-h, h, gang.end + 1, mouth);
    return out;
  }
  const [lo, hi] = [Math.min(0, side), Math.max(0, side)];
  leg(-h, h, gang.end + 1, turn - h - 1); // geradeaus bis vor die Ecke
  leg(lo - h, hi + h, turn - h, turn + h); // quer
  leg(side - h, side + h, turn + h + 1, mouth); // in die Welt
  return out;
}

/** Lage (u, t) eines Felds im Raster des Gangs (umgekehrt zu `gang.at`) */
export function gangCoords(gang: Pick<Gang, 'at'>, [x, y]: Point): Point {
  return coordsOf(gang)(x, y);
}

/**
 * `gangCoords` für viele Felder desselben Gangs: die Achsen des Rasters einmal gefragt statt je Feld (`hullOf` und
 * `movedLand` werden je Lage der Welten tausendfach gefragt, #351)
 */
function coordsOf(gang: Pick<Gang, 'at'>): (x: number, y: number) => Point {
  const [ox, oy] = gang.at(0, 0);
  const [ax, ay] = gang.at(1, 0);
  const [tx, ty] = gang.at(0, 1);
  const [aX, aY, tX, tY] = [ax - ox, ay - oy, tx - ox, ty - oy];
  return (x, y) => [(x - ox) * aX + (y - oy) * aY, (x - ox) * tX + (y - oy) * tY];
}

/** Schlüssel eines Felds (u, t) als Zahl statt Text: schneller (wie `remember`; Lagen liegen weit unter ±32768) */
const cellKey = (u: number, t: number) => (u + 32768) * 65536 + (t + 32768);

/**
 * Hülle einer Welt, die gerade hinter ihrem Gang liegt (`straightCentre`, Mitte bei t = `centre`): ihre Ellipse samt
 * Abstand und die Verlängerung ihres Gangs bis dorthin (samt Wänden und Abstand). Eine spätere Welt bleibt draußen.
 */
export function hullOf(gang: Gang, centre: number, { rx, ry, gap }: Room): Beyond {
  const [A, B, side] = [rx + gap, ry + gap, gang.half + gang.wall + gap];
  const coords = coordsOf(gang);
  return (x, y) => {
    const [u, t] = coords(x, y);
    return (u / A) ** 2 + ((t - centre) / B) ** 2 < 1 || (Math.abs(u) <= side && t > gang.end && t < centre);
  };
}

/**
 * Land der Welt hinter dem Tor `gate` (ihr Platz `Region.room`), wenn sie gerade hinter ihrem Gang liegt, wie es auch
 * ohne ihr Paket feststeht: ihre Hülle (`hullOf` um `straightCentre` in `beyond`, wie spätere Welten sie freihalten;
 * darin liegen alle ihre Felder, Test). Rückt sie neben den Gang (`aside`, Umbau U4 #48), gehört auch ihre Hülle dort
 * samt Steg und Abstand dazu: So weiß der Spielstand auch ohne ihr Paket, dass eine Position dort zu ihr gehört, und
 * eine auf dem alten Steg oder an der alten Stelle bleibt bei ihr (dort liegt keine andere Welt). Erst beim ersten
 * Fragen berechnet. Keines ohne Welt und bei einer, deren Gang biegen darf (`bend`: Sie steht zuletzt, ihr Land ist,
 * was die anderen freilassen)
 */
export function landOf(
  gang: Gang,
  gate: GateId,
  beyond: () => Beyond,
  aside: () => Aside | undefined = () => undefined,
): Beyond | undefined {
  const region = regionBehind(gate);
  const room = roomOf(region);
  if (!room || room.bend) return undefined;
  let hull: Beyond | undefined;
  let moved: Beyond | null | undefined;
  return (x, y) => {
    const there = moved === undefined ? (moved = movedLand(gang, aside(), room, region?.aside ?? 0)) : moved;
    // Eine Welt, die ausweicht (`Region.yields`), gibt die Lage gerade hinter dem Gang frei, wenn sie rückt: Dort liegt
    // vielleicht die Grotte, wie sie ohne sie liegt
    if (there && region?.yields) return there(x, y);
    return (hull ??= hullOf(gang, straightCentre(gang, beyond(), room), room))(x, y) || !!there?.(x, y);
  };
}

/** Land einer gerückten Welt (`Aside` mit `side`): ihre Hülle dort und ihr Steg samt Wulst und Abstand; sonst null */
function movedLand(gang: Gang, aside: Aside | undefined, room: Room, mouth: number): Beyond | null {
  if (!aside?.side) return null;
  const { side, centre } = aside;
  const [A, B, near] = [room.rx + room.gap, room.ry + room.gap, 1 + (aside.narrow ? 0 : room.gap)];
  const steg = new Set<number>();
  for (const [u, t] of stegOf(gang, aside, centre - room.ry + mouth))
    for (let du = -near; du <= near; du++)
      for (let dt = -near; dt <= near; dt++) if (t + dt > gang.end) steg.add(cellKey(u + du, t + dt));
  const coords = coordsOf(gang);
  return (x, y) => {
    const [u, t] = coords(x, y);
    return inHull(u, t, side, centre, A, B) || steg.has(cellKey(u, t));
  };
}

/**
 * Wo die Welt hinter dem Tor `own` liegen darf (`Beyond` für ihr Paket): ganz hinter dem Felsring (`beyond`) und
 * mindestens `EXIT_GAP` Felder von jedem Ausgang der anderen Gänge (`gangs` ohne `own`: ihre erste Reihe ganz hinter
 * dem Felsring, `end`, in der Breite von Tor und Türmen, `span` Felder zu jeder Seite)
 */
export function roomBehind(
  beyond: Beyond,
  span: number,
  gangs: readonly (Pick<Gang, 'at' | 'end'> & { id: GateId })[],
  own: GateId,
): Beyond {
  // je Ausgang sein Rahmen samt Abstand: Ein Feld außerhalb liegt weit genug von jedem seiner Felder, ohne sie zu fragen
  // (dieselbe Antwort, nur schneller; die Lage der Welten fragt tausendfach, #351)
  const exits = gangs
    .filter((g) => g.id !== own)
    .map((g) => {
      const cells = Array.from({ length: 2 * span + 1 }, (_, k) => g.at(k - span, g.end));
      const [xs, ys] = [cells.map(([x]) => x), cells.map(([, y]) => y)];
      const box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map(
        (v, i) => v + (i % 2 ? EXIT_GAP : -EXIT_GAP),
      ) as [number, number, number, number];
      return { cells, box };
    });
  const far = (x: number, y: number) =>
    exits.every(
      ({ cells, box: [x0, x1, y0, y1] }) =>
        x < x0 ||
        x > x1 ||
        y < y0 ||
        y > y1 ||
        cells.every(([ex, ey]) => (x - ex) ** 2 + (y - ey) ** 2 >= EXIT_GAP ** 2),
    );
  return (x, y) => beyond(x, y) && far(x, y);
}
