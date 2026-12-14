// Aussehen und Klang des Schlittens der Eis-Welt, gleich für 2D und 3D (Haken `View2D.bodies`, `marks` und `rideFx`,
// mitwachsen-ride-view.ts) – rein, ohne DOM und Three.js. Körper: der Schlitten (mit goldenem Rahmen bis zur ersten
// Fahrt, danach mit Wimpel; am Abend mit Laterne; angestoßen kurz mit offenen Seitenwänden; während der Fahrt sitzt
// die Figur darin), das Schlittenrentier davor und der Laternenpfahl am Halt im Kessel. Wo sie stehen, folgt nur aus dem Zustand: am Halt der Gegend der Figur, beim
// Erscheinen trabt er aus den Tannen herbei, unterwegs gleitet er zwischen den Takten weiter (bei reduzierter Bewegung
// in ruhigen Sprüngen alle 3 Felder). Durch die Tür rückt er etwas zur Mitte, sonst führe er durch die Torflügel.
// Marken: die Schneespur im Kessel ab dem Erscheinen, auf der Lichtung ab der ersten Heimfahrt (auf ihr wächst sie mit),
// dazu der Schneefleck am Halt. Töne: Schellen-Bimmeln D6/A5 (`RIDES`), Abfahrt, Tuten, Schnauben, Fest. „Gute Nacht“
// (`sledGoodNight`): leise Schellen, dann ist die Laterne aus.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Schlitten“)

import { bendFor } from '../../../../lib/games/bend';
import { BAND_TEXEL, bandTexels, type BandBox, type Strip } from '../../../../lib/games/band-fine';
import { heightUnder, poseOnBend } from '../../../../lib/games/bend-pose';
import type { Dir, Part } from '../../../../lib/games/front';
import { SOFT, rollAt } from '../../../../lib/games/track';
import { REINDEER, postParts, sledParts } from '../../../../data/games/worlds/eis/mitwachsen-sled-models';
import { dirTo } from '../../mitwachsen-free';
import type { Ride, RideEvent } from '../../mitwachsen-pack-types';
import type { GoodNight, RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import { standHeight, type GatePlace, type World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { COME, bedSight, parked, trotFrom } from '../../mitwachsen-ride-kit';
import { stageOf } from '../../mitwachsen-ride-save';
import { SLED } from './mitwachsen-sled';
import { SLED_HITCH, sledRoute, type Route } from './mitwachsen-sled-route';

/** Kennung der Körper (`ride:` trifft das Antippen) */
export const SLED_ID = `ride:${SLED.id}`;
/** Bei reduzierter Bewegung rückt der Schlitten in Sprüngen so vieler Felder vor */
export const JUMP = 3;
/** So viele Takte nach dem Anstoßen (und nach dem Herbeitraben) stehen die Seitenwände einladend offen (1 s) */
export const OPEN_TICKS = 10;
/** In der Tür rückt der Körper so weit zur Mitte (quer, in Feldern von der Mitte; die Spur liegt bei 2) */
export const DOOR_U = 1.4;
const TRACK_SNOW = ['#b7cde0', '#c9dcec'] as const; // festgefahrene Spur im Schnee
const TRACK_GRASS = ['#dfe9f2', '#f2f7fb'] as const; // Schneespur auf dem Gras der Lichtung
const PATCH = ['#e8f0f7', '#f6f9fc'] as const; // Schneefleck am Halt auf der Lichtung
const FLAKES = ['#ffffff', '#dfe9f2', '#bfe6f5'] as const;
const NONE: readonly Box[] = []; // immer dasselbe: Die 3D-Ansicht baut nur bei einer neuen Liste neu

type Spot = { x: number; y: number; z: number; dir: Dir; yaw?: number };

const memo = new Map<string, Part[]>();
/** Teile einer Variante, je Schlüssel einmal (die 3D-Ansicht baut jede Form nur einmal) */
const model = (key: string, make: () => Part[]) => memo.get(key) ?? (memo.set(key, make()), memo.get(key)!);

/** Höhe, auf der etwas auf dem Feld (x, y) steht */
const heightAt = (state: State, world: World) => (x: number, y: number) =>
  standHeight(world, state.openGates, x, y) ?? world.cell(x, y).h;

/**
 * Schlitten und Rentier bei Fortschritt `p` der Fahrt zum Ende `ride.to`, genau auf dem Bogen der Strecke (#175 Aufgabe
 * D4: dem gemeinsamen Bogen-Modul, `poseOnBend`): der Schlitten dort, das Rentier `SLED_HITCH` Felder voraus (über das
 * Ende hinaus geradeaus weiter: dort läuft es aus, wenn der Schlitten ankommt), Kurs stufenlos (nicht bei reduzierter
 * Bewegung), Blick in 2D mit Hysterese, Höhe aus dem Boden darunter (`heightUnder`, weich über Stufen). Ohne Bogen (gibt es nicht) glatt durch die Felder wie früher (`rollAt`)
 */
function along(r: Route, ride: Pick<Ride, 'to'>, p: number, h: (x: number, y: number) => number, reduced: boolean) {
  const back = ride.to !== 'out';
  const b = bendFor(r);
  const spot = (ahead: number): Spot => {
    if (!b) {
      const roll = rollAt(r.path, p + ahead, { back, width: SOFT, reduced });
      const z = heightUnder(h, roll.x, roll.y);
      return { x: roll.x, y: roll.y, z, dir: roll.dir, ...(roll.yaw !== undefined && { yaw: roll.yaw }) };
    }
    const q = poseOnBend(b, p, back, ahead);
    return { x: q.x, y: q.y, z: heightUnder(h, q.x, q.y), dir: q.dir, ...(!reduced && { yaw: q.yaw }) };
  };
  return [spot(0), spot(SLED_HITCH)] as const;
}

/** In der Tür (und in der Reihe davor und den ersten Gangreihen) zur Mitte hin rücken: nicht durch die Torflügel */
export function narrow(s: Spot, g: Pick<GatePlace, 'mid' | 'out'> | undefined): Spot {
  if (!g) return s;
  const [ox, oy] = g.out;
  const [px, py] = [s.x - g.mid[0], s.y - g.mid[1]];
  const t = px * ox + py * oy; // Reihen nach außen (in den Gang)
  const u = px * oy - py * ox; // quer, die Spur liegt bei +2
  const w = Math.max(0, Math.min(1, t + 2, 4 - t));
  if (!w || Math.abs(Math.abs(u) - 2) > 0.5) return s;
  const d = (Math.sign(u) * DOOR_U - u) * w;
  return { ...s, x: s.x + oy * d, y: s.y - ox * d };
}

/** Schlitten und Zugtier während der Fahrt: zwischen den Takten weiter (`frac`), bei reduzierter Bewegung in Sprüngen */
function riding(r: Route, ride: Ride, at: RideAt, h: (x: number, y: number) => number): readonly [Spot, Spot] {
  const len = r.path.length - 1;
  let p = ridePos(ride, at);
  if (at.reduced && p < len) p = Math.floor(p / JUMP) * JUMP;
  return along(r, ride, p, h, at.reduced);
}

/**
 * Schlitten und Zugtier am Halt, so wie sie gleich losfahren (am Halt im Kessel zur Strecke hin, auf der Lichtung zurück
 * zur Strecke: `along` am Anfang der nächsten Fahrt); gerade erschienen, traben sie aus den Tannen herbei (nicht bei
 * reduzierter Bewegung)
 */
function standing(r: Route, state: State, world: World, at: RideAt, h: (x: number, y: number) => number) {
  const stop = parked(SLED, r, state, world);
  if (!stop) return undefined;
  const { seat } = stop;
  const left = stop.end === 'home' && !at.reduced ? Math.max(0, state.rideDue - state.tick - at.frac) / COME : 0;
  const [fx, fy] = trotFrom(r, world, seat);
  const off = left > 0 ? [(fx - seat[0]) * left, (fy - seat[1]) * left] : [0, 0];
  const pair = along(r, { to: stop.end === 'home' ? 'out' : 'home' }, 0, h, at.reduced);
  return pair.map((p) => ({ ...p, x: p.x + off[0]!, y: p.y + off[1]! })) as unknown as readonly [Spot, Spot];
}

/** Der Laternenpfahl auf seinem Feld am Halt im Kessel, der Arm mit der Laterne zur Strecke */
function post(r: Route, h: (x: number, y: number) => number, lit: boolean): RideBody {
  const [hx, hy] = r.stops.home;
  const [bx, by] = r.path[1]!;
  const [x, y] = r.shed[0]!;
  return {
    id: `${SLED_ID}:laterne`,
    key: `${SLED_ID}:laterne${lit ? ':licht' : ''}`,
    x,
    y,
    z: h(hx, hy),
    dir: dirTo(bx - hx, by - hy),
    parts: model(`laterne${lit}`, () => postParts(lit)),
  };
}

/**
 * Die Fahrt des Schlittens, sonst undefined: Fährt die Figur mit einem anderen Fahrzeug (dem Zug), steht der Schlitten
 * an seinem Halt, ohne Figur, ohne Rahmen, und keine Spur wächst mit
 */
const sledRide = (state: Pick<State, 'ride'>) => (state.ride?.id === SLED.id ? state.ride : undefined);

/**
 * Körper des Schlittens je Bild: Laternenpfahl (sobald der Schlitten da ist), Schlitten und Zugtier am Halt der Gegend der Figur oder
 * unterwegs; leer, solange er noch nicht erschienen ist oder die Welt keine Strecke hat. Nur seine eigene Fahrt bewegt
 * ihn und setzt die Figur hinein (`sledRide`)
 */
export function sledBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = sledRoute(world);
  const stage = r && stageOf(state.packs, SLED.id);
  if (!r || !stage) return [];
  const h = heightAt(state, world);
  const out = [post(r, h, at.lit)];
  const ride = sledRide(state);
  const pair = ride ? riding(r, ride, at, h) : standing(r, state, world, at, h);
  if (!pair) return out;
  const g = world.gates.get(SLED.gate);
  const [seat, pull] = pair.map((s) => narrow(s, g)) as [Spot, Spot];
  const since = state.tick - state.rideDue; // `rideDue`: Takt des Herbeitrabens bzw. des letzten Anstoßens
  const open = !state.ride && state.rideDue >= 0 && since >= 0 && since < OPEN_TICKS;
  // schläft er (die Fahr-Engine fehlt noch, Vorladen), kein goldener Rahmen: Einsteigen geht dann nicht; ebenso nicht,
  // solange die Figur in einem anderen Fahrzeug sitzt
  const dozing = !!state.dozing?.includes(SLED.id);
  const look = {
    frame: stage === 'bereit' && !dozing && (!state.ride || !!ride),
    pennant: stage === 'fest',
    lamp: at.lit && !at.asleep?.includes(SLED.id), // nach „Gute Nacht“ ist die Laterne aus
    seated: !!ride,
    open,
  };
  const key = `${SLED_ID}:${+look.frame}${+look.pennant}${+look.lamp}${+look.seated}${+look.open}`;
  out.push(
    { id: SLED_ID, key, ...seat, parts: model(key, () => sledParts(look)), ...(ride && { seat: true as const }) },
    { id: `${SLED_ID}:rentier`, key: `${SLED_ID}:rentier`, ...pull, parts: REINDEER },
  );
  return out;
}

/** Kufen der Schneespur quer zur Mittellinie (Felder links negativ): je eine Spur von gut einem Texel, wie bisher */
export const RUNNERS: readonly Strip[] = [
  { from: -0.24, to: -0.12, kind: 0 },
  { from: 0.12, to: 0.24, kind: 0 },
];

const spurs = new WeakMap<object, BandBox[][]>();
/**
 * Kufenspur je Feld der Strecke (#175 Aufgabe D4): zwei Kufen genau längs des Bogens (`bandTexels`, im Raster von einem
 * Achtel Feld, auch schräg und über den Rand eines Felds, dort auf dessen Höhe), je Strecke einmal; ohne Bogen (gibt es
 * nicht) leer
 */
export function spurOf(r: Route, world: World): BandBox[][] {
  let out = spurs.get(r);
  if (!out) {
    const b = bendFor(r);
    const h = (x: number, y: number) => world.cell(x, y).h;
    out = b ? bandTexels(b.curve, RUNNERS, r.path, undefined, h) : r.path.map(() => []);
    spurs.set(r, out);
  }
  return out;
}

const marked = new WeakMap<World, { key: string; boxes: readonly Box[] }>();

/**
 * Flache Marken am Boden: die Schneespur im Kessel und im Gang (bis vor die Tür), sobald der Schlitten erschienen ist;
 * durch Tür und Bucht über die Lichtung erst ab der ersten Heimfahrt (während der Festfahrt wächst sie bis zum
 * Schlitten), dazu dann der Schneefleck am Halt auf der Lichtung. Je Welt und Stand einmal berechnet
 */
export function sledMarks(state: State, world: World): readonly Box[] {
  const r = sledRoute(world);
  const stage = r && stageOf(state.packs, SLED.id);
  if (!r || !stage) return NONE;
  const ride = sledRide(state); // die Laternenfahrt des Zugs lässt die Schneespur, wie sie ist
  const reach = ride?.feast ? Math.floor(ride.pos) : stage === 'fest' ? r.path.length : -1;
  const key = `${stage}:${reach}`;
  const last = marked.get(world);
  if (last?.key === key) return last.boxes;
  const boxes: Box[] = [];
  if (stage === 'fest') {
    const [sx, sy] = r.stops.out;
    for (let y = sy - 1; y <= sy + 1; y++)
      for (let x = sx - 1; x <= sx + 1; x++) {
        const c = world.cell(x, y);
        if (!c.solid && c.ground !== 'water') boxes.push([x + 0.04, y + 0.04, c.h, 0.92, 0.92, 0.008, ...PATCH]);
      }
  }
  const door = doorOf(r, world);
  const spur = spurOf(r, world);
  r.path.forEach(([x, y], i) => {
    if (i >= door && i > reach) return;
    const c = world.cell(x, y);
    const [side, top] = c.ground === 'snow' ? TRACK_SNOW : TRACK_GRASS;
    for (const [col, row, w, d, , dz = 0] of spur[i] ?? [])
      boxes.push([
        x + col * BAND_TEXEL,
        y + row * BAND_TEXEL,
        c.h + dz,
        w * BAND_TEXEL,
        d * BAND_TEXEL,
        0.014,
        side,
        top,
      ]);
  });
  marked.set(world, { key, boxes });
  return boxes;
}

/** Index der Tür des Eistors auf der Strecke (davor Kessel und Gang); ohne Tor die Länge */
function doorOf(r: Route, world: World): number {
  const i = r.path.findIndex(([x, y]) => world.cell(x, y).region === 'border' || !!world.cell(x, y).gate);
  return i < 0 ? r.path.length : i;
}

const [HI, LO] = SLED.signal as readonly [number, number]; // D6, A5
const C_RUN = [1046.5, 1174.66, 1318.51, 1567.98]; // C6 D6 E6 G6: Abfahrt
const FEAST = [...C_RUN, 1760, 2093]; // … A6 C7: Fest

/** Schellen: `n` Schläge D6/A5 im Wechsel, schnell (60 ms), über Verzögerungen (höchstens ein Ton sofort) */
export const jingle = (n = 6, gain = 0.05, at = 0): Scored[] =>
  Array.from({ length: n }, (_, i): Scored => [i % 2 ? LO : HI, 0.07, 'sine', gain, 1, at + i * 0.06]);
/** Zweimal weiches Tuten (A5) */
const toot = (at = 0): Scored[] => [
  [LO, 0.16, 'triangle', 0.07, 0.98, at],
  [LO, 0.22, 'triangle', 0.07, 0.98, at + 0.26],
];
/** Kurzes, tiefes Schnauben des Rentiers */
const snort = (at = 0): Scored[] => [
  [110, 0.14, 'sawtooth', 0.03, 0.6, at],
  [98, 0.18, 'triangle', 0.07, 0.7, at + 0.05],
];
const run = (notes: readonly number[], len: number): Scored[] =>
  notes.map((f, i): Scored => [f, i === notes.length - 1 ? len * 2 : len, 'triangle', 0.06, 1, i * 0.1]);

/** Töne zu einem Ereignis des Schlittens */
export function rideScores(e: RideEvent): Scored[] {
  switch (e.what) {
    case 'appear': // von fern aus den Tannen
      return jingle(6, 0.02);
    case 'come':
      return [...jingle(), ...snort(0.45)];
    case 'snort':
      return snort();
    case 'nudge': // die Tür geht einladend auf, er tutet
    case 'stop': // vor einem Tier: freundlich
      return toot();
    case 'board': // Abfahrtston
      return run(C_RUN, 0.12);
    case 'leave':
      return [[784, 0.1, 'sine', 0.05, 0.8, 0]];
    case 'go':
    case 'arrive':
      return jingle();
    case 'wave': // gedrosselt bimmeln, sonst ein leiser Ton: Jeder Druck hört etwas (auch ohne Hüpfer)
      return e.ring ? jingle(4) : [[HI, 0.08, 'sine', 0.03, 1, 0]];
    case 'alight':
      return run([1567.98, 2093], 0.12);
    case 'feast':
      return run(FEAST, 0.14);
    default: // Tier hüpft beiseite, winkt am Weg, der Pinguin winkt: das zeigt das Bild
      return [];
  }
}

/**
 * Was die Ansicht zu einem Ereignis zeigt: Töne, wer hüpft und ein Herz bekommt (die Figur beim Herbeitraben, Schnauben,
 * Aussteigen und Fest; das Tier, das beiseite hüpft oder winkt; der Pinguin beim Abschied), Schneeflocken beim Fest
 * und an winkenden Schneemännern
 */
export function rideFx(e: RideEvent, state: State): RideFx {
  const score = rideScores(e);
  switch (e.what) {
    case 'come':
    case 'snort':
    case 'alight':
      return { score, who: 'player', heart: true };
    case 'feast':
      return { score, who: 'player', heart: true, burst: FLAKES };
    case 'wave':
      return { score, who: 'player' };
    case 'shoo':
      return { score, who: e.who };
    case 'cheer':
      return e.who?.startsWith('schneemann:') ? { score, burst: FLAKES } : { score, who: e.who, heart: true };
    case 'farewell':
      return { score, who: state.animals.find((a) => a.species === 'pinguin')?.id, heart: true };
    default:
      return { score };
  }
}

/** Leises Gute-Nacht des Schlittens: viermal ganz leise Schellen, dann ein weiches A5 */
export const SLED_NIGHT: readonly Scored[] = [...jingle(4, 0.02), [LO, 0.3, 'sine', 0.02, 1, 0.3]];

/**
 * „Gute Nacht, Fahrzeuge“ (`View2D.goodNight`): Schläft die Figur im Bett der Lichtung und steht der Schlitten auf
 * seinem Platz in Sichtweite (`bedSight`), bimmelt er leise gute Nacht, danach ist seine Laterne aus
 */
export function sledGoodNight(state: State, world: World): GoodNight | undefined {
  const r = sledRoute(world);
  if (!r || state.dozing?.includes(SLED.id)) return undefined;
  return bedSight(SLED, r, state, world) ? { id: SLED.id, score: SLED_NIGHT } : undefined;
}
