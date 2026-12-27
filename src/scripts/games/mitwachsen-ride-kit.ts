// Gemeinsames der Fahrzeuge – rein, für die Pakete (die Fahr-Engine in worlds/fahrt/ und das Bild jedes Fahrzeugs in
// seinem Paket: Schlitten in worlds/eis/, Zug in worlds/bahn/; nur sie importieren es, Regel `ride-kit-is-for-packs`,
// darum nicht im Kern): Zeiten der Fahrregeln, beide Halte einer Strecke (`stopsOf`), wo ein Fahrzeug steht, wenn es
// nicht fährt (`parked`), das Feld der Fahrt bei einem Fortschritt (`cellOf`) und von wo es herbeitrabt (`trotFrom`).
// Die Regeln selbst stehen in der Fahr-Engine (worlds/fahrt/mitwachsen-ride.ts), sie kennt kein einzelnes Fahrzeug.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Der Schlitten“ und „Tok und die Bahn“, Fahren)

import type { Point } from '../../data/games/mitwachsen';
import { alwaysThere, type RideId, type RideSpec } from '../../data/games/mitwachsen-rides';
import type { Ride } from './mitwachsen-pack-types';
import { rank, ridden, stageOf } from './mitwachsen-ride-save';
import type { End, RideRoute, Rider, Vehicle } from './mitwachsen-rider';
import type { Sight } from './mitwachsen-sight';
import type { World } from './mitwachsen-world';

export const DUE = 20; // so viele Takte, nachdem die Welt es will (`ready`), erscheint es (wie der Pinguin)
export const COME = 15; // so lange trabt es aus den Bäumen herbei, dann bimmelt und schnaubt es (`come`)
export const DEPART = 20; // nach dem Einsteigen geht es so viele Takte später los (2 s; so lange steigt ein Pfeil weg aus)
export const SHOO = 10; // so lange hält es vor einem Tier, dann hüpft das Tier beiseite
export const ALIGHT = 10; // so lange nach der Ankunft steigt die Figur von selbst aus
export const JINGLE_EVERY = 15; // höchstens so oft bimmelt bzw. tutet es (Anstoßen, Winken unterwegs)
export const TAP_REACH = 4; // Antippen wirkt bis zu so vielen Feldern (Schachbrett)
export const CHEER = 4; // auf der Festfahrt winken Tiere und Schneemänner bis so weit
export const SNORE_EVERY = 30; // ein schlafendes Fahrzeug (ein Paket fehlt noch) schnarcht so oft, wenn die Figur nah ist
/** „Gute Nacht, Fahrzeuge“: Ein Fahrzeug, dessen Halt höchstens so weit (Schachbrett) vom Lichtungsbett steht, ist in Sichtweite */
export const SIGHT = 20;
const EPS = 1e-6;

export const key = (x: number, y: number) => `${x},${y}`;
/**
 * Schlüssel eines Felds als Zahl (für Merker, die bei der Wegsuche sehr oft gefragt werden: Eine Zahl ist dort viel
 * schneller als `key`, #235 W10b), eindeutig für |x|, |y| < 32768
 */
export const slot = (x: number, y: number) => (x << 16) | (y & 0xffff);

/**
 * Fahrzeug am Halt: Ende der Strecke, Sitz, Zugtier (beim Zug das nächste Feld der Strecke) und alle Felder, die es
 * belegt (samt Laternenpfahl); `board`: die Felder, die zum Einsteigen da sind (Schlitten: der Sitz; Zug: jeder Wagen)
 */
export type Parked = {
  end: End;
  seat: Point;
  pull: Point;
  cells: ReadonlySet<string>;
  board: ReadonlySet<string>;
  /** Schleife mit Halten (`RideRoute.halts`, #217 Aufgabe 7): Fortschritt dieses Halts auf `path` (der erste: 0) */
  at?: number;
};

const halts = new WeakMap<RideRoute, Record<End, Parked>>();
const same = (a: readonly Point[], b: readonly Point[]) =>
  a.length === b.length && a.every((p, i) => key(...p) === key(...b[i]!));
/**
 * Hält eine Schleife (`RideRoute.loop`) ihre Form? `path` beginnt und endet am Sitz ihres einen Halts, beide Halte sind
 * dieses Feld (`stops.home` gleich `stops.out`) und beide Enden haben dieselben Warteplätze. Eine Pendelstrecke ist
 * immer in Ordnung. `stopsOf` bricht sonst ab: Die Figur käme am Ende der Runde auf einem anderen Feld an als dem Sitz
 */
export function loopOk(r: Pick<RideRoute, 'path' | 'stops' | 'seats' | 'loop' | 'halts'>): boolean {
  if (!r.loop) return !r.halts?.length;
  const [first, last] = [r.path[0], r.path.at(-1)];
  return (
    !!first &&
    !!last &&
    r.path.length > 2 &&
    same([first, first, first], [last, r.stops.home, r.stops.out]) &&
    same(r.seats.home, r.seats.out) &&
    haltsOk(r.halts ?? [], r.path.length - 1)
  );
}

/**
 * So weit (Felder längs der Runde) liegen zwei Halte einer Schleife mit Halten (`RideRoute.halts`) mindestens
 * auseinander, auch der letzte vom ersten (über das Ende der Runde): Dazwischen kommt sie sanft auf Tempo und bremst
 * wieder (#217 Aufgabe 7)
 */
export const HALT_APART = 8;

/**
 * Halte einer Schleife mit Halten (`RideRoute.halts`): ganze Fortschritte, aufsteigend, je mindestens `HALT_APART`
 * Felder auseinander und vom ersten Halt (0 bzw. `len`); ohne weitere Halte immer in Ordnung
 */
function haltsOk(halts: readonly number[], len: number): boolean {
  return halts.every(
    (h, i) => Number.isInteger(h) && h - (i ? halts[i - 1]! : 0) >= HALT_APART && len - h >= HALT_APART,
  );
}

/**
 * Die Halte einer Schleife der Reihe nach als Fortschritt auf `path`: der erste (`stops.home`) bei 0, dann die weiteren
 * (`RideRoute.halts`); eine Schleife ohne weitere Halte und ein Pendel haben nur [0]
 */
export const haltsOf = (r: Pick<RideRoute, 'halts'>): readonly number[] => [0, ...(r.halts ?? [])];

const haltMemo = new WeakMap<RideRoute, Map<number, Parked>>();
/**
 * Der Halt einer Schleife mit Halten bei Fortschritt `at` (einer aus `haltsOf`): bei 0 der erste (`stopsOf`, ohne
 * `Parked.at`), sonst Sitz
 * auf dem Feld `path[at]`, Zugtier auf dem nächsten (ohne bei `solo`), ohne feste Felder und ohne eigene Warteplätze
 * (Folgende warten auf freien Feldern daneben)
 */
export function haltAt(r: RideRoute, at: number): Parked {
  if (!at) return stopsOf(r).home;
  let m = haltMemo.get(r);
  if (!m) haltMemo.set(r, (m = new Map<number, Parked>()));
  let p = m.get(at);
  if (!p) {
    const seat = r.path[at]!;
    const pull = r.path[at + 1] ?? seat;
    const cells = new Set([seat, ...(r.solo ? [] : [pull])].map((q) => key(...q)));
    p = { end: 'home', seat, pull, cells, board: new Set([key(...seat)]), at };
    m.set(at, p);
  }
  return p;
}

/**
 * Wo eine Schleife mit Halten steht, wenn sie nicht fährt (`Rider.stand`, nicht gespeichert): Fortschritt ihres Halts,
 * ohne Eintrag am ersten (0). Auch das Bild zeichnet sie dort
 */
export const standOf = (s: Pick<Rider, 'stand'>, id: RideId): number => s.stand?.[id] ?? 0;
/**
 * Beide Halte einer Strecke: am Halt `home` der Sitz auf dem ersten Feld, auf der Lichtung auf dem letzten, das Zugtier
 * davor, dazu die festen Felder des Halts (`shed`, `shedOut`); ein Fahrzeug mit Wagen belegt dort die Felder seiner Wagen (`RideRoute.cars`). Eine Schleife
 * (`RideRoute.loop`) hat nur einen Halt: Beide Enden sind derselbe (`end` `'home'`, Sitz auf dem ersten Feld, Zugtier
 * auf dem zweiten)
 */
export function stopsOf(r: RideRoute): Record<End, Parked> {
  let out = halts.get(r);
  if (!out) {
    if (!loopOk(r)) throw new Error('Schleife muss am Sitz ihres einen Halts beginnen und enden');
    const park = (end: End, seat: Point, pull: Point, more: readonly Point[] = []): Parked => {
      const cars = r.cars?.[end];
      const cells = new Set([seat, ...(r.solo ? [] : [pull]), ...(cars ?? []), ...more].map((p) => key(...p)));
      return { end, seat, pull, cells, board: cars ? new Set(cars.map((p) => key(...p))) : new Set([key(...seat)]) };
    };
    const [first, second] = [r.path[0]!, r.path[1] ?? r.path[0]!];
    const home = park('home', first, second, r.shed);
    out = { home, out: r.loop ? home : park('out', r.path.at(-1)!, r.path.at(-2) ?? first, r.shedOut) };
    halts.set(r, out);
  }
  return out;
}

/**
 * Wo das Fahrzeug steht, wenn es nicht fährt: am Halt der Gegend, in der die Figur ist, ab `bereit` (auf der Lichtung
 * erst ab der Stufe `spec.out`: der Schlitten nach der ersten Heimfahrt); liegen beide Halte in ihrer Gegend (der Zug
 * bei Ausbau 1), an dem, an dem es zuletzt ankam (`docked`, sonst auf der Lichtung). Undefined, solange es noch nicht da
 * ist, selbst unterwegs oder in einer anderen Gegend; fährt die Figur mit einem anderen Fahrzeug, steht es weiter da.
 * Ein Pendel mit `RideSpec.always` (der Glutballon) zählt ohne Stufe wie `bereit` (`rankOf`): vom ersten Besuch an an
 * beiden Halten.
 * Eine Schleife (`RideRoute.loop`) steht immer an ihrem einen Halt, wenn die Figur in dessen Gegend ist (mit
 * `RideSpec.always`, Schneeraupe und Glitzerblase, vom ersten Besuch an, ohne Stufe); ebenso ein Fahrzeug nur bergab (`RideSpec.slide`, der Rodelreifen): immer oben an `home`, vom ersten Besuch an; eine Strecke nur
 * hin (`RideRoute.oneway`, Glitzis erster Flug) nur am Start `home`; ein Spielgerät zwischen zwei Halten derselben Welt
 * (`RideSpec.ferry`, Trage-Wölkchen) immer, an dem Halt, an dem es zuletzt ankam (`docked`, sonst `home`)
 */
/**
 * Wo ein Fahrzeug steht, das seine Welt nie verlässt (Schleife, nur bergab, nur hin, Spielgerät): an `home`; ein
 * Spielgerät zwischen zwei Halten derselben Welt an dem, an dem es zuletzt ankam
 */
/**
 * Rang der Stufe eines Fahrzeugs (`rank`); eins, das immer da ist (`alwaysThere`: nur bergab, Spielgerät, `always`),
 * zählt ohne Stufe wie `bereit`: So steht ein Pendel mit `always` (der Glutballon) vom ersten Besuch an an beiden Halten
 */
export const rankOf = (spec: Pick<RideSpec, 'id' | 'slide' | 'ferry' | 'always'>, packs: Rider['packs']): number =>
  Math.max(rank(stageOf(packs, spec.id)), alwaysThere(spec) ? rank('bereit') : -1);

const alone = (
  spec: Pick<RideSpec, 'id' | 'ferry'>,
  s: Pick<Rider, 'docked' | 'stand'>,
  at: Record<End, Parked>,
  r: RideRoute,
) =>
  // eine Schleife mit Halten (#217 Aufgabe 7) an dem Halt, an dem sie zuletzt hielt
  r.loop && r.halts?.length ? haltAt(r, standOf(s, spec.id)) : spec.ferry ? at[s.docked?.[spec.id] ?? 'home'] : at.home;

export function parked(
  spec: Pick<RideSpec, 'id' | 'out' | 'slide' | 'ferry' | 'always'>,
  r: RideRoute,
  s: Pick<Rider, 'packs' | 'ride' | 'player' | 'docked' | 'empty' | 'stand'>,
  world: World,
): Parked | undefined {
  const stage = rankOf(spec, s.packs);
  // fährt es (mit der Figur oder leer nach dem Aussteigen per Antippen, `Rider.empty`), steht es an keinem Halt
  if (s.ride?.id === spec.id || s.empty?.id === spec.id || stage < rank('bereit')) return undefined;
  const at = stopsOf(r);
  const realm = world.realm(s.player.x, s.player.y);
  const home = realm === world.realm(...at.home.seat);
  // nur bergab: immer oben, ohne Eintrag im Spielstand; nur hin (Glitzis erster Flug): nur am Start
  if (r.loop || spec.slide || r.oneway || spec.ferry) return home ? alone(spec, s, at, r) : undefined;
  const out = !!spec.out && stage >= rank(spec.out) && realm === world.realm(...at.out.seat);
  if (home && out) return at[s.docked?.[spec.id] ?? 'out'];
  return home ? at.home : out ? at.out : undefined;
}

/**
 * Aussteigen per Antippen (#168 Aufgabe C5): So viele Takte seines Tempos (`Ride.speed`) liegt der Halt unterwegs
 * (`Ride.off`) mindestens voraus, mindestens ihr sanftes Anfahren (`RideRoute.ease`); über so viele Felder sinkt ein
 * fliegendes Fahrzeug zum Boden und steigt danach leer wieder auf. Bei 8 Feldern je s (Gondel, Funkel, Topfboot) sind
 * das gut 19 Felder (bis #187 E1 18 Takte, gut 14 Felder)
 */
export const BRAKE = 24;
/** Über so viele Felder kommt eine Rundfahrt mit Tempo `speed` (Felder je Takt) zum Halt zum Aussteigen per Antippen */
export const brakeOf = (r: Pick<RideRoute, 'ease'>, speed: number): number => Math.max(r.ease ?? 0, speed * BRAKE);
/**
 * Gebremst wird davon nur über die zweite Hälfte, 12 Takte (`offEase`, #187 E1): Weich von vollem Tempo bis `CRAWL`
 * (`holdRamp`) dauert 2,5-mal so lange wie mit vollem Tempo, also 3 s. Vorher bremste es über alle 18 Takte, 4,5 s,
 * davon 3,2 s langsamer als halbes Tempo (Schneeraupe bis 77 Bilder zu 50 ms), statt der gemeinten knapp 3 s. Vom
 * Antippen bis zum Stehen jetzt 4,2 s statt 4,5 s. Sinken und Steigen bleiben über die ganzen `brakeOf` Felder: Über nur
 * 12 Takte sänke die Gondel am Seil zu steil (je Bild bis 0,32 statt 0,21 Blöcke, Grenze 0,22 im Test)
 */
export const OFF_EASE = 1 / 2;
/** Über so viele Felder bremst es vor dem Halt zum Aussteigen per Antippen (`Ride.off.d`, `holdRamp`) */
export const offEase = (d: number): number => d * OFF_EASE;

/**
 * Fährt das Fahrzeug `id` gerade: mit der Figur (`Rider.ride`, `rider`) oder leer seine Runde zu Ende, nachdem sie per
 * Antippen ausstieg (`Rider.empty`, #168 Aufgabe C5)? Das Bild zeichnet beides auf der Runde, die Figur nur im ersten
 */
export function runOf(s: Pick<Rider, 'ride' | 'empty'>, id: RideId): { ride: Ride; rider: boolean } | undefined {
  if (s.ride?.id === id) return { ride: s.ride, rider: true };
  return s.empty?.id === id ? { ride: s.empty, rider: false } : undefined;
}

/**
 * Wie tief ein fliegendes Fahrzeug zum Aussteigen per Antippen gesunken ist, bei Fortschritt `p` im Bild: 0 auf seiner
 * Höhe, 1 am Halt unterwegs (`Ride.off`), weich (wie `smoothstep`) über die `d` Felder davor und danach. Ohne Halt 0
 */
export function offDip(ride: Pick<Ride, 'off'>, p: number): number {
  const o = ride.off;
  if (!o) return 0;
  const t = 1 - Math.abs(p - o.at) / o.d;
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
}

/**
 * Feld der Fahrt bei Fortschritt `pos` (zum Halt auf der Lichtung vorwärts auf `path`, heim rückwärts; auf einer
 * Schleife, `RideRoute.loop`, immer vorwärts)
 */
export const cellOf = (r: Pick<RideRoute, 'path' | 'loop'>, ride: Pick<Ride, 'to'>, pos: number): Point => {
  const i = Math.floor(pos + EPS);
  return r.path[r.loop || ride.to === 'out' ? i : r.path.length - 1 - i]!;
};

const cheb = (ax: number, ay: number, bx: number, by: number) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));

/**
 * Feld in den Bäumen, aus dem es herbeitrabt: ein Baum 6 bis 8 Felder vom Halt `seat`, sonst ein Stück die Strecke
 * hinauf (auch für die Ansicht: Dort beginnt das Herbeitraben im Bild)
 */
export function trotFrom(r: Pick<RideRoute, 'path'>, world: World, [sx, sy]: Point): Point {
  let best: Point | undefined;
  for (let d = 6; d <= 8 && !best; d++)
    for (let y = sy - d; y <= sy + d && !best; y++)
      for (let x = sx - d; x <= sx + d && !best; x++)
        if (cheb(x, y, sx, sy) === d && world.cell(x, y).deco === 'tree') best = [x, y];
  return best ?? r.path[Math.min(8, r.path.length - 1)]!;
}

/**
 * „Gute Nacht, Fahrzeuge“ (Konzept „Reisewege“): Schläft die Figur im Bett der Lichtung und steht das Fahrzeug an seinem
 * Halt in Sichtweite (`SIGHT` Felder vom Bett, der Zug an Bahnhof Bär, der Schlitten auf seinem Platz), wo es steht;
 * sonst undefined (wach, in einem anderen Bett, unterwegs, zu weit weg oder noch nicht da). Eine Schleife
 * (`RideRoute.loop`, die Grubenbahn) sagt nie „Gute Nacht“: Sie wohnt in ihrer Welt, nicht an der Lichtung
 */
export function bedSight(
  spec: Pick<RideSpec, 'id' | 'out' | 'slide' | 'ferry' | 'always'>,
  r: RideRoute,
  s: Pick<Rider, 'packs' | 'ride' | 'player' | 'docked' | 'sleeping' | 'empty'>,
  world: World,
): Parked | undefined {
  const [bx, by] = world.homes.lichtung.bed;
  if (r.loop || !s.sleeping || s.player.x !== bx || s.player.y !== by) return undefined;
  const at = parked(spec, r, s, world);
  return at && cheb(...at.seat, bx, by) <= SIGHT ? at : undefined;
}

/**
 * Sehenswürdigkeit Halt eines Fahrzeugs (`WorldPack.sights`, mitwachsen-sight.ts; jedes Paket mit Fahrzeug trägt sie ein): Es lockt sein Sitz, solange es in der Gegend der Figur am Halt steht, wach ist und die Figur
 * noch nie gefahren hat (so lange hat seine Tür den goldenen Rahmen); liegt der Halt oben auf einer Ebene
 * (`RideRoute.atop`), nur, solange die Figur dort oben ist. Der Ruf ist sein Anstoß-Ton
 */
export function haltSight(v: Vehicle): Sight {
  const id = v.spec.id;
  return {
    id: `halt:${id}`,
    cells: (world, s) => {
      const r = v.route(world, s);
      // ein Halt oben auf der Ebene eines anderen Fahrzeugs (`RideRoute.atop`, die Matte der Baumrutsche auf der Krone)
      // lockt nur von dort oben: Unten antwortet er nicht, dorthin führt das Fahrzeug der Ebene (der Korb des Seilzugs)
      if (r?.atop && s.deck?.ride !== r.atop.ride) return [];
      const at = r && !s.dozing?.includes(id) && parked(v.spec, r, s, world);
      return at ? [at.seat] : [];
    },
    done: (s) => ridden(s.packs, id),
    call: (_, [x, y]) => ({ type: 'ride', what: 'nudge', id, x, y }),
    color: v.spec.color,
  };
}
