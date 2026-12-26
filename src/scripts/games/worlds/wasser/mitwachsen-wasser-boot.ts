// Das Glasbodenboot, die Rundfahrt der Wasserwelt (#235 W8, Konzept Teil B „Boote: die Runde mit dem Glasbodenboot“) –
// rein, ohne DOM: was die Fahr-Engine über das Boot wissen muss (`glasboot`, `WorldRules.more`). Ein weißes Boot mit
// gestreiftem Sonnendach fährt einmal rund um den Möwenfelsen im Osten der Insel (die Runde legt der Grundriss fest,
// mitwachsen-wasser-boot-place.ts), nie über die Brücke. Eine Schleife mit Halten wie die Dattelbahn der Wüste
// (`RideRoute.halts`, Fahrart „Schleife mit Halten“, worlds/fahrt/mitwachsen-ride-halts.ts): drei Halte an den Enden der
// Stege, der lange Steg am Pfahlhaus (der erste), der Inselsteg und der Buchtsteg unter dem Wasserfall, gebaut wie
// sie (mitwachsen-ride-loop.ts); je ein Sitz auf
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
import { haltLoop, nearby, perWorld, type LoopStop } from '../../mitwachsen-ride-loop';
import { withRiddenAlways } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import { GLASBOOT, bootLaid } from './mitwachsen-wasser-boot-place';
import { STEGS } from './mitwachsen-wasser';
import { swimPass, wasserField } from './mitwachsen-wasser-schwimmer';

export { GLASBOOT } from './mitwachsen-wasser-boot-place';
/** Sein Eintrag in `RIDES` */
export const BOOT_SPEC = RIDES.find((r) => r.id === GLASBOOT)!;
/** Über so viele Felder fährt es mindestens sanft an und hält sanft (`RideRoute.ease`, wie die Dattelbahn) */
export const BOOT_EASE = 5;
/** Die Halte in der Reihe der Runde: langer Steg (der erste), Inselsteg, Buchtsteg */
export const BOOT_HALTS = ['lang', 'insel', 'bucht'] as const satisfies readonly WasserSteg[];
export type BootHalt = (typeof BOOT_HALTS)[number];

/**
 * Ein Halt in dieser Welt: der Sitz auf dem Wasser vor dem Ende des Stegs (`seat`), die Planken dieses Stegs, die nächsten
 * zuerst (`planks`), und sein Fortschritt auf der Runde (`at`, der erste 0)
 */
export type BootStop = LoopStop<BootHalt> & { planks: Point[] };

/**
 * Felder neben dem Sitz `seat`, auf denen man steht (Ufer und Planken, nicht das Wasser), nicht auf der Runde, höchstens
 * drei weit, die nächsten zuerst: Warteplätze für folgende Tiere am ersten Halt
 */
const besideOf = (world: World, seat: Point, on: ReadonlySet<string>): Point[] =>
  nearby(
    world,
    seat,
    on,
    3,
    (c, x, y) => (c.deco === null || c.deco === 'steg') && !c.garden && world.realm(x, y) === 'wasser',
  );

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

/** Ist das Feld freies Wasser des Sees der Wasserwelt (kein Seegras, kein Fels, keine Planke)? */
export const openWater = (world: World, [x, y]: Point) => {
  const c = world.cell(x, y);
  return c.ground === 'water' && !c.deco && !c.solid && world.realm(x, y) === 'wasser';
};

/**
 * Die Runde des Glasbodenboots (je Welt einmal, gemeinsame Rundfahrt mit Halten wie die Dattelbahn,
 * mitwachsen-ride-loop.ts): vom Sitz am langen Steg einmal um den Möwenfelsen zurück dorthin, mit den weiteren Halten am
 * Inselsteg und am Buchtsteg (`halts`). Null ohne Wasserwelt oder wenn ein Feld der Runde kein freies Wasser ist (dann
 * gibt es kein Boot; die Tests prüfen, dass es in jeder Lage fährt)
 */
const built = perWorld((world) => {
  const at = wasserField(world);
  if (!at) return null;
  return haltLoop({
    laid: bootLaid(at),
    fits: (p) => openWater(world, p),
    halts: BOOT_HALTS,
    seatOf: (halt) => at(...WASSER.boot.halts[halt]),
    more: (halt, seat) => {
      const planks = planksOf(world, at, halt, seat);
      return planks.length ? { planks } : undefined;
    },
    wait: (home, on) => besideOf(world, home, on),
    hitch: 0,
    ease: BOOT_EASE,
    solo: true, // ein Boot, kein Zugtier: Am Halt belegt es nur seinen Sitz
    air: true, // schwimmt: Die Figur steht in den Regeln auf dem Wasser darunter, die Höhe kennt nur das Bild
  });
});

/** Die Runde des Glasbodenboots in dieser Welt; undefined ohne Wasserwelt oder Boot */
export function bootRoute(world: World): RideRoute | undefined {
  return built(world)?.r;
}

/** Die drei Halte des Boots in dieser Welt (Reihe der Runde); leer ohne Boot */
export const bootStops = (world: World): readonly BootStop[] => built(world)?.stops ?? [];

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
