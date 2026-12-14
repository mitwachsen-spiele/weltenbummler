// Spielorte der Lava-Welt (#96, Aufgabe 10 des Plans docs/games/lavawelt.md, Entwurf Teil G „Feine Dinge“) – rein, ohne
// DOM. Alles vom ersten Besuch an, alles Sehenswürdigkeiten, zu denen Glitzi führt (Entscheidung 1 „Alles auf einmal“):
// - Zahlenpfad: neun runde, dunkle Zahlensteine 1 bis 9 von der Bucht ins Dampftal (`lavanum`, flach, begehbar). Betritt
//   die Figur einen, leuchtet seine Ziffer hell in Vanille, ein Ton höher mit der Zahl (Ereignis `lavanum`). Eine falsche
//   Reihenfolge gibt es nicht, nichts wird gespeichert.
// - Säulenorgel im Säulenfeld: fünf Basaltsäulen als Treppe 1, 2, 3, 2, 1 (`lavaorgan`, je eine Stufe, man hüpft
//   hinauf), jede klingt tief und warm beim Betreten (`organ`). Davor und dahinter stehen feste Orgelpfeifen
//   (`lavapipe`): So trennt nie mehr als eine Stufe zwei begehbare Felder, man kommt nur über die Enden auf die Treppe.
// - Obsidianrutsche vom obersten Terrassenrand hinab bis an den Rand des Dampftals (`obsidian`, `RideSpec.slide` wie
//   Rodelreifen und Regenbogenrutsche): ein Spielgerät, keine Rundfahrt; ihre Bahn ist flacher Obsidian, nie bergauf.
//   Seit #175 Aufgabe D5 auf dem gemeinsamen Bogen-Modul: geschwungen statt Feld für Feld, eine Rinne längs des Bogens.
// - Kullerglut: kleine runde warme Steine in zwei Grüppchen im Säulenfeld (`kullerglut`, begehbar). Läuft die Figur
//   hinein, kullert der Stein zwei Felder zur Seite und summt (`kuller`), nach `KULLER_BACK` Takten rollt er still
//   zurück; nur das Bild bewegt ihn, die Karte bleibt. Keiner führt.
// - Steinmännchen auf der obersten Terrasse und Platz für zwei weitere Türme (`cairn`, fest): Jedes Hineinlaufen setzt
//   einen runden Basaltstein obendrauf, bis zu drei (`packs.lava.turm`, gleich gespeichert); die Ziffer erscheint kurz.
// Gesetzt im Bau vor der Suche, was man erreicht (dort wohnt kein Tier; mitwachsen-lava-spielorte-place.ts). Bild und
// Ton: mitwachsen-lava-spielorte-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Spielorte)

import { rememberBend } from '../../../../lib/games/bend';
import { paceOf } from '../../../../lib/games/bend-stair';
import type { Point } from '../../../../data/games/mitwachsen';
import { RIDES } from '../../../../data/games/mitwachsen-rides';
import { LAVA, LAVA_COLORS as C, type Spot } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { key } from '../../mitwachsen-ride-kit';
import { stageOf, withRide } from '../../mitwachsen-ride-save';
import type { RideRoute, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import { standHeight, type World } from '../../mitwachsen-world';
import { CAIRN_TOP, turmOf, withTurm } from './mitwachsen-lava-save';
import { fieldsOf, lavaField } from './mitwachsen-lava-wetter';
import { slideLaid } from './mitwachsen-lava-spielorte-place';

/** Kennung der Obsidianrutsche in `RIDES` */
export const OBSIDIAN = 'obsidian';
/** Ihr Eintrag in `RIDES` */
export const OBSIDIAN_SPEC = RIDES.find((r) => r.id === OBSIDIAN)!;
/** Eine Kullerglut rollt so viele Felder zur Seite */
export const KULLER_ROLL = 2;
/** So viele Takte (8 s) nach dem Hineinlaufen rollt sie still zurück an ihren Platz */
export const KULLER_BACK = 80;

/** Wann und wohin eine Kullerglut zuletzt gekullert ist, je Feld "x,y" (nur Bild und Ton, nicht gespeichert) */
const rolls = new Map<string, { tick: number; dx: number; dy: number }>();
/** Vergessen, wohin die Kullerglut gekullert ist (für Tests) */
export const forgetKuller = () => rolls.clear();
/** Wohin die Kullerglut auf (x, y) gerade gekullert ist und seit wie vielen Takten; undefined: sie liegt an ihrem Platz */
export function rolled(x: number, y: number, tick: number): { dx: number; dy: number; since: number } | undefined {
  const r = rolls.get(key(x, y));
  if (!r || tick < r.tick || tick - r.tick >= KULLER_BACK) return undefined;
  return { dx: r.dx, dy: r.dy, since: tick - r.tick };
}

/**
 * Die Seite, zu der eine Kullerglut auf (x, y) rollt, wenn die Figur von `from` hineinläuft: quer zur Laufrichtung, auf
 * die Seite, auf der die nächsten `KULLER_ROLL` Felder begehbar sind (sonst die andere, sonst geradeaus weiter); [0, 0]
 * wenn nirgends Platz ist (dann bleibt sie und summt nur)
 */
export function rollSide(
  from: { x: number; y: number },
  x: number,
  y: number,
  cell: (x: number, y: number) => Cell,
): readonly [number, number] {
  const [mx, my] = [Math.sign(x - from.x), Math.sign(y - from.y)];
  const roomy = ([dx, dy]: readonly [number, number]) =>
    Array.from({ length: KULLER_ROLL }, (_, k) => cell(x + dx * (k + 1), y + dy * (k + 1))).every(
      (c) => !c.solid && c.ground !== 'lava' && c.ground !== 'water',
    );
  const sides: (readonly [number, number])[] = [
    [-my, mx],
    [my, -mx],
    [mx, my],
  ];
  return sides.find(roomy) ?? [0, 0];
}

/** Das zuletzt gewachsene Steinmännchen: Feld, Stufe und Takt (nur Bild: die Ziffer erscheint kurz; nicht gespeichert) */
let grown: { x: number; y: number; stage: number; tick: number } | undefined;
/** Das zuletzt gewachsene Steinmännchen, wenn es höchstens `CAIRN_SHOW` Takte her ist */
export const grownNow = (tick: number) =>
  grown && tick >= grown.tick && tick - grown.tick < CAIRN_SHOW ? grown : undefined;
/** So lange (Takte, 1,5 s) steht die Ziffer über einem gewachsenen Steinmännchen */
export const CAIRN_SHOW = 15;

/**
 * Die Figur läuft auf einen Zahlenstein (`lavanum`), eine Säule der Orgel (`organ`) oder in eine Kullerglut (`kuller`,
 * sie rollt beiseite): Es klingt, sie läuft weiter. Sie läuft in ein Steinmännchen: Es bekommt einen Stein obendrauf
 * (`cairn`, gleich gespeichert), ist es voll, klackt es nur; sie bleibt stehen
 */
export const playBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (c.deco === 'cairn') {
    const n = c.note ?? 0;
    const was = turmOf(s.packs, n);
    if (was < CAIRN_TOP) {
      s.packs = withTurm(s.packs, n, was + 1);
      grown = { x, y, stage: was + 1, tick: s.tick };
    }
    events.push({
      type: 'cairn',
      x,
      y,
      n,
      stage: Math.min(CAIRN_TOP, was + 1),
      ...(was >= CAIRN_TOP && { full: true }),
    });
    return true;
  }
  if (!walks) return false;
  if (c.deco === 'lavanum') events.push({ type: 'lavanum', x, y, n: c.note ?? 1 });
  if (c.deco === 'lavaorgan') events.push({ type: 'organ', x, y, n: c.note ?? 0 });
  return false;
};

/** Kullerglut: Die Figur läuft hinein, sie rollt zwei Felder zur Seite (nur im Bild) und summt; die Figur läuft weiter */
export const kullerBump: WorldRules['bump'] = (s, c, x, y, events, { walks, cell }) => {
  if (!walks || c.deco !== 'kullerglut' || rolled(x, y, s.tick)) return false;
  const [dx, dy] = rollSide(s.player, x, y, cell);
  rolls.set(key(x, y), { tick: s.tick, dx, dy });
  events.push({ type: 'kuller', x, y, dx, dy });
  return false;
};

/** So weit (Felder längs des Bogens) dreht die Matte vor ihrer Mitte in einen Bogen */
export const SLIDE_HITCH = 0.3;
/** Bögen mindestens so weit (Halbmesser, Felder) gleitet sie ohne Langsamer an engen Stellen (wie der Rodelreifen) */
export const SLIDE_WIDE = 1.8;
/**
 * Vor und hinter einem engen Bogen wird sie über so viele Felder weich langsamer und wieder schneller: die Bahn ist kurz
 * und überall gebogen, mit der Breite der langen Fahrten (`SLOW_WIDTH` 5) kröche sie fast den ganzen Weg
 */
export const SLIDE_WIDTH = 2;
/** Über so viele Felder kommt sie oben sanft in Fahrt und läuft unten sanft aus (`RideRoute.ease`) */
export const SLIDE_EASE = 2;

const routes = new WeakMap<World, RideRoute | null>();
/**
 * Strecke der Obsidianrutsche (je Welt einmal): seit #175 Aufgabe D5 die Felder unter dem Bogen ihrer Bahn vom obersten
 * Terrassenrand bis an den Rand des Dampftals (`slideLaid`, der Bau hat genau dort den Obsidian gelegt), auf dem
 * gemeinsamen Bogen-Modul, in Bögen langsamer, sanft an und ab; die Tiere warten unten. Undefined ohne Lava-Welt oder
 * wenn ein Feld unter dem Bogen kein Obsidian ist
 */
export function obsidianRoute(world: World): RideRoute | undefined {
  if (!routes.has(world)) routes.set(world, buildObsidian(world));
  return routes.get(world) ?? undefined;
}

function buildObsidian(world: World): RideRoute | null {
  const at = lavaField(world);
  const laid = at ? slideLaid(at, (x, y) => world.cell(x, y).h) : undefined;
  const path = laid?.path ?? [];
  const ok =
    !!laid &&
    path.length > 1 &&
    path.every((p) => world.realm(...p) === 'lava' && world.cell(...p).deco === 'obsidian');
  if (!ok) return null;
  const cells = new Set(path.map((p) => key(...p)));
  const foot = seatsAt(world, path.at(-1)!, cells);
  const r: RideRoute = {
    path,
    stops: { home: path[0]!, out: path.at(-1)! },
    shed: [],
    seats: { home: foot, out: foot },
    on: cells,
    solo: true,
    ...paceOf(laid, SLIDE_HITCH, SLIDE_WIDE, SLIDE_WIDTH, SLIDE_EASE, OBSIDIAN_SPEC.pace! / 2),
    ease: SLIDE_EASE,
  };
  return rememberBend(r, { curve: laid.curve, arcs: laid.arcs });
}

/** Warteplätze am Fuß der Rutsche: begehbare Felder der Lava-Welt bis 3 Felder weit, nicht auf der Bahn, höchstens 8 */
function seatsAt(world: World, [px, py]: Point, on: ReadonlySet<string>): Point[] {
  const out: Point[] = [];
  for (let d = 1; d <= 3; d++)
    for (let y = py - d; y <= py + d; y++)
      for (let x = px - d; x <= px + d; x++) {
        if (Math.max(Math.abs(x - px), Math.abs(y - py)) !== d || on.has(key(x, y)) || out.length >= 8) continue;
        if (world.realm(x, y) === 'lava' && standHeight(world, [], x, y) !== null && !world.cell(x, y).deco)
          out.push([x, y]);
      }
  return out;
}

/** Die Obsidianrutsche für die Fahr-Engine (`pack.rules.more`): nach der ersten Fahrt gemerkt (`offen`, gespeichert) */
export const obsidian: Vehicle = {
  spec: OBSIDIAN_SPEC,
  route: (world, s) => (s.openGates.includes(OBSIDIAN_SPEC.gate) ? obsidianRoute(world) : undefined),
  landed(s) {
    if (!stageOf(s.packs, OBSIDIAN)) s.packs = withRide(s.packs, OBSIDIAN, 'offen');
  },
};

/** Felder einer Liste von Lagen, auf denen das Ding `deco` steht */
const placed = (world: World, list: readonly Spot[], deco: Cell['deco']): Point[] =>
  fieldsOf(world, list).filter((p) => world.cell(...p).deco === deco);

/**
 * Sehenswürdigkeiten, zu denen Glitzi führt (zum nächsten vom Bett aus): der Zahlenpfad (Stein 1), die Säulenorgel (die
 * erste Säule), die Kullerglut (die erste), das Steinmännchen (das erste, das noch nicht voll ist). Die Rutsche lockt
 * über ihren Halt (`haltSight`, index.ts). Gefunden mit ihrem ersten Ereignis (`SIGHT_OF`); kein Gold
 */
export const PLAY_SIGHTS: readonly Sight[] = [
  {
    id: 'lava:zahlenpfad',
    cells: (world) => placed(world, LAVA.play.numpath, 'lavanum').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'lavanum', x, y, n: 1 }),
    color: C.numlit,
  },
  {
    id: 'lava:orgel',
    cells: (world) => placed(world, [LAVA.play.organ.at], 'lavaorgan'),
    call: (_, [x, y]) => ({ type: 'organ', x, y, n: 0 }),
    color: C.ring,
  },
  {
    id: 'lava:kullerglut',
    cells: (world) => placed(world, LAVA.play.kuller, 'kullerglut').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'kuller', x, y, dx: 0, dy: 0 }),
    color: C.core,
  },
  {
    id: 'lava:steinmaennchen',
    cells: (world, s) =>
      placed(world, LAVA.play.cairns, 'cairn')
        .filter((p) => turmOf(s.packs, world.cell(...p).note ?? 0) < CAIRN_TOP)
        .slice(0, 1),
    call: (world, [x, y]) => ({ type: 'cairn', x, y, n: world.cell(x, y).note ?? 0, stage: 1 }),
    color: C.pebble[1],
  },
];
