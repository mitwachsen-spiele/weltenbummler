// Das Glasbodenboot, die Rundfahrt der Wasserwelt (#235 W8, Konzept Teil B „Boote: die Runde mit dem Glasbodenboot“) –
// rein, ohne DOM: was die Fahr-Engine über das Boot wissen muss (`glasboot`, `WorldRules.more`). Ein weißes Boot mit
// gestreiftem Sonnendach fährt einmal rund um den Möwenfelsen im Osten der Insel (die Runde legt der Grundriss fest,
// mitwachsen-wasser-boot-place.ts), nie über die Brücke. Eine Schleife mit Halten wie die Dattelbahn der Wüste
// (`RideRoute.halts`, Fahrart „Schleife mit Halten“, worlds/fahrt/mitwachsen-ride-halts.ts): drei Halte an den Enden der
// Stege, der lange Steg am Pfahlhaus (der erste), der Inselsteg und der Buchtsteg unter dem Wasserfall; je ein Sitz auf
// dem Wasser gleich vor dem Ende (`WASSER.boot.halts`). Man steigt an jedem Halt ein (vom Steg hinein oder antippen), es
// hält an jedem anderen kurz, man steigt dort aus oder unterwegs per Antippen; es kommt leer zu dem Halt, an dem das Kind
// wartet. Ausgestiegen wird immer auf den Steg, nie ins Wasser (`exit`, `exitAt`: die Planken am Ende des Stegs, die
// nächsten zuerst; unterwegs per Antippen fährt es dazu bis zum nächsten Halt, denn im See gibt es keinen Platz).
// Gefahren wird auf dem gemeinsamen Bogen-Modul wie Dattelbahn und Topfboot: Tempo aus der Länge (`pace`, keine feste
// Dauer), im Bild gleichmäßig (`RideRoute.seen`, `paceOf`), sanft an jedem Halt. Es schwimmt (`RideRoute.air`): Die Figur
// steht in den Regeln auf dem Feld unter ihm, darunter ist Wasser, die Höhe kennt nur das Bild. Vom ersten Besuch an da
// (`RideSpec.always`), Glitzi sitzt oben auf dem Sonnendach (`RideSpec.perch`). Unterwegs trifft das Kind Seekuh und
// Delfin wie vom Ufer, wenn das Boot nah an einem vorbeikommt (`swimPass`, mitwachsen-wasser-schwimmer.ts). Das Fenster
// unter Wasser ist nur Bild (mitwachsen-wasser-boot-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Glasbodenboot)

import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { WASSER, type WasserSteg } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { SLOW_WIDTH, WIDE, rememberBend } from '../../../../lib/games/bend';
import { paceOf } from '../../../../lib/games/bend-stair';
import { key, loopOk } from '../../mitwachsen-ride-kit';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';
import { GLASBOOT, bootLaid } from './mitwachsen-wasser-boot-place';
import { STEGS } from './mitwachsen-wasser';
import { swimPass, wasserField } from './mitwachsen-wasser-schwimmer';

export { GLASBOOT } from './mitwachsen-wasser-boot-place';
/** Sein Eintrag in `RIDES` */
export const BOOT_SPEC = RIDES.find((r) => r.id === GLASBOOT)!;
/** Über so viele Felder fährt es mindestens sanft an und hält sanft (`RideRoute.ease`, wie die Dattelbahn) */
export const BOOT_EASE = 5;
/** So viele Warteplätze am Halt am langen Steg für folgende Tiere */
const WAIT = 8;
/** Die Halte in der Reihe der Runde: langer Steg (der erste), Inselsteg, Buchtsteg */
export const BOOT_HALTS = ['lang', 'insel', 'bucht'] as const satisfies readonly WasserSteg[];
export type BootHalt = (typeof BOOT_HALTS)[number];

/**
 * Ein Halt in dieser Welt: der Sitz auf dem Wasser vor dem Ende des Stegs (`seat`), die Planken dieses Stegs, die nächsten
 * zuerst (`planks`), und sein Fortschritt auf der Runde (`at`, der erste 0)
 */
export type BootStop = { halt: BootHalt; seat: Point; planks: Point[]; at: number };

/**
 * Felder neben dem Sitz `seat`, auf denen man steht (Ufer und Planken, nicht das Wasser), nicht auf der Runde, höchstens
 * drei weit, die nächsten zuerst: Warteplätze für folgende Tiere am ersten Halt
 */
function besideOf(world: World, [sx, sy]: Point, on: ReadonlySet<string>): Point[] {
  const out: { p: Point; d: number }[] = [];
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++) {
      const [x, y] = [sx + dx, sy + dy];
      const c = world.cell(x, y);
      if (
        (dx || dy) &&
        !on.has(key(x, y)) &&
        (c.deco === null || c.deco === 'steg') &&
        !c.garden &&
        world.realm(x, y) === 'wasser' &&
        standHeight(world, [], x, y) !== null
      )
        out.push({ p: [x, y], d: Math.hypot(dx, dy) });
    }
  return out.sort((a, b) => a.d - b.d).map((o) => o.p);
}

/** Die Planken des Stegs `halt` in dieser Welt, die dem Sitz `seat` nächsten zuerst (Reihe der Karte bei Gleichstand) */
function planksOf(world: World, at: (u: number, v: number) => Point, halt: BootHalt, [sx, sy]: Point): Point[] {
  const { x0, y0, x1, y1 } = WASSER.stegs[halt];
  const n = STEGS.indexOf(halt);
  const out: Point[] = [];
  for (let v = y0; v <= y1; v++)
    for (let u = x0; u <= x1; u++) {
      const p = at(u, v);
      const c = world.cell(...p);
      if (c.deco === 'steg' && ((c.note ?? 0) & 3) === n) out.push(p);
    }
  const d = ([x, y]: Point) => Math.hypot(x - sx, y - sy);
  return out.sort((a, b) => d(a) - d(b) || a[1] - b[1] || a[0] - b[0]);
}

const routes = new WeakMap<World, { r: RideRoute; stops: BootStop[] } | null>();

/**
 * Die Runde des Glasbodenboots (je Welt einmal): vom Sitz am langen Steg einmal um den Möwenfelsen zurück dorthin, mit
 * den weiteren Halten am Inselsteg und am Buchtsteg (`halts`). Undefined ohne Wasserwelt oder wenn ein Feld der Runde
 * kein freies Wasser ist (dann gibt es kein Boot; die Tests prüfen, dass es in jeder Lage fährt)
 */
export function bootRoute(world: World): RideRoute | undefined {
  return built(world)?.r;
}

/** Die drei Halte des Boots in dieser Welt (Reihe der Runde); leer ohne Boot */
export const bootStops = (world: World): readonly BootStop[] => built(world)?.stops ?? [];

function built(world: World) {
  if (!routes.has(world)) routes.set(world, build(world));
  return routes.get(world) ?? undefined;
}

/** Ist das Feld freies Wasser des Sees der Wasserwelt (kein Seegras, kein Fels, keine Planke)? */
export const openWater = (world: World, [x, y]: Point) => {
  const c = world.cell(x, y);
  return c.ground === 'water' && !c.deco && !c.solid && world.realm(x, y) === 'wasser';
};

function build(world: World): { r: RideRoute; stops: BootStop[] } | null {
  const at = wasserField(world);
  if (!at) return null;
  const laid = bootLaid(at);
  const { path } = laid;
  if (path.length < 3 || !path.every((p) => openWater(world, p))) return null;
  const stops = BOOT_HALTS.map((halt): BootStop | undefined => {
    const seat = at(...WASSER.boot.halts[halt]);
    const i = halt === 'lang' ? 0 : path.findIndex((p, k) => k > 0 && p[0] === seat[0] && p[1] === seat[1]);
    const planks = planksOf(world, at, halt, seat);
    return i < 0 || !planks.length ? undefined : { halt, seat, planks, at: i };
  });
  const first = stops[0];
  if (stops.some((s) => !s) || !first || first.seat[0] !== path[0]![0] || first.seat[1] !== path[0]![1]) return null;
  const all = (stops as BootStop[]).slice().sort((a, b) => a.at - b.at);
  const on = new Set(path.map((p) => key(...p)));
  const home = path[0]!;
  const seats = besideOf(world, home, on).slice(0, WAIT);
  const r: RideRoute = {
    path,
    stops: { home, out: home },
    shed: [],
    seats: { home: seats, out: seats },
    on,
    solo: true, // ein Boot, kein Zugtier: Am Halt belegt es nur seinen Sitz
    loop: true,
    air: true, // schwimmt: Die Figur steht in den Regeln auf dem Wasser darunter, die Höhe kennt nur das Bild
    halts: all.slice(1).map((s) => s.at),
    ease: BOOT_EASE,
    ...paceOf(laid, 0, WIDE, SLOW_WIDTH, BOOT_EASE),
  };
  if (!loopOk(r)) return null;
  return { r: rememberBend(r, { curve: laid.curve, arcs: laid.arcs }), stops: all };
}

/**
 * Wo die Figur am Halt bei Fortschritt `at` aussteigt (0: am langen Steg): auf die Planken am Ende des Stegs, die nächsten
 * zuerst; nie ins Wasser
 */
function exit(world: World, at: number): Point[] {
  return bootStops(world).find((s) => s.at === at)?.planks ?? [];
}

/** Wo das Boot gerade ist (sein Feld auf der Runde), für das Treffen der Schwimmer vom Boot */
const where = (s: { ride?: { id: string; pos: number } }, world: World): Point | undefined => {
  const r = bootRoute(world);
  const ride = s.ride;
  if (!r || !ride || ride.id !== GLASBOOT) return undefined;
  return r.path[Math.round(ride.pos) % (r.path.length - 1)];
};

/**
 * Das Glasbodenboot für die Fahr-Engine: Eintrag, Runde mit drei Halten, aussteigen an jedem Halt auf die Planken des
 * Stegs, nach der ersten Fahrt gemerkt (wie jede Rundfahrt mit `always`), Schwimmer treffen im Vorbeifahren (`pass`)
 */
export const glasboot: Vehicle = {
  spec: BOOT_SPEC,
  route: bootRoute,
  exit: (_, world) => exit(world, 0),
  exitAt: (_, world, at) => exit(world, at),
  landed(s) {
    s.packs = withRiddenAlways(s.packs, GLASBOOT);
  },
  pass: swimPass(where),
};
