// Aussehen und Klang am Rodelberg (Issue 50), gleich für 2D und 3D (Haken `View2D.bodies` und `rideFx`,
// mitwachsen-ride-view.ts) – rein, ohne DOM und Three.js: der Rodelreifen oben auf dem Gipfel (bis zur ersten Abfahrt
// mit goldenem Griff), unterwegs auf der Bahn mit der Figur darin (er gleitet zwischen den Takten weiter; bei
// reduzierter Bewegung springt er von Feld zu Feld), danach wird er an den Gipfel zurückgezogen (`PULL` Takte, nur im
// Bild: In den Regeln steht er sofort wieder oben; bei reduzierter Bewegung gleich), dazu die Fahne auf dem Gipfel, die
// Stufen der Treppe und die Töne: sein Signal E6 → C6 → A5, hell und abwärts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Rodelberg“)

import { BAND_TEXEL, bandTexels, type Strip } from '../../../../lib/games/band-fine';
import { bendFor } from '../../../../lib/games/bend';
import { heightUnder, poseOnBend } from '../../../../lib/games/bend-pose';
import type { Dir } from '../../../../lib/games/front';
import { rollAt, type Roll } from '../../../../lib/games/track';
import { HILL_FLAG, TUBE_COLORS, tubeParts } from '../../../../data/games/worlds/eis/mitwachsen-tube-model';
import type { Cell } from '../../mitwachsen-cell';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { ridden } from '../../mitwachsen-ride-save';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawRails } from '../../mitwachsen-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { TUBE, hillOf } from './mitwachsen-hill';
import { TUBE_SPEC, tubeRoute } from './mitwachsen-tube';

/** Kennung des Körpers (`ride:` trifft das Antippen) */
export const TUBE_ID = `ride:${TUBE}`;
/** So viele Takte lang wird der Reifen nach dem Aussteigen im Bild an den Gipfel zurückgezogen (3 s) */
export const PULL = 30;

const MODELS = {
  leer: tubeParts({}),
  gold: tubeParts({ gold: true }),
  figur: tubeParts({ rider: true }),
} as const;

type Spot = { x: number; y: number; z: number; dir: Dir; yaw?: number };

/**
 * Punkt bei Fortschritt `p` auf der Bahn, genau auf ihrem Bogen (#175 Aufgabe D4: dem gemeinsamen Bogen-Modul,
 * `poseOnBend`), Höhe aus dem Boden darunter (`heightUnder`, weich über die Stufen des Bergs); mit der Figur (`riding`)
 * in Fahrtrichtung mit stufenlosem Kurs (nicht bei reduzierter Bewegung), sonst (oben, am Seil zurück) nach Süden. Ohne
 * Bogen (gibt es nicht) von Feld zu Feld
 */
function along(r: RideRoute, p: number, world: World, reduced: boolean, riding: boolean): Spot {
  const len = r.path.length - 1;
  const q = Math.max(0, Math.min(len, p));
  const h = (x: number, y: number) => world.cell(x, y).h;
  const b = bendFor(r);
  const pose: Roll & { yaw?: number } = b ? poseOnBend(b, q) : rollAt(r.path, q);
  const z = heightUnder(h, pose.x, pose.y);
  if (!riding) return { x: pose.x, y: pose.y, z, dir: 's' };
  return { x: pose.x, y: pose.y, z, dir: pose.dir, ...(!reduced && pose.yaw !== undefined && { yaw: pose.yaw }) };
}

/**
 * Körper am Rodelberg je Bild, solange die Figur in der Eis-Welt ist: die Fahne auf dem Feld hinter dem Gipfel und der
 * Reifen (oben, unterwegs mit der Figur oder auf dem Rückweg am Seil). Leer ohne Rodelberg
 */
export function tubeBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = tubeRoute(world);
  if (!r) return [];
  const [tx, ty] = r.stops.home;
  if (world.realm(state.player.x, state.player.y) !== world.realm(tx, ty)) return [];
  const len = r.path.length - 1;
  const ride = state.ride?.id === TUBE ? state.ride : undefined;
  const flag: RideBody = {
    id: 'rodel:fahne',
    key: 'rodel:fahne',
    x: tx,
    y: ty - 1,
    z: world.cell(tx, ty - 1).h,
    dir: 's',
    parts: HILL_FLAG,
  };
  let p = 0;
  if (ride) {
    p = ridePos(ride, at);
    if (at.reduced) p = Math.floor(ride.pos); // ohne Gleiten: von Feld zu Feld
  } else if (!at.reduced && state.alighted?.id === TUBE) {
    const since = state.tick + at.frac - state.alighted.at;
    if (since < PULL) p = len * (1 - since / PULL); // am Seil zurück an den Gipfel
  }
  const spot = along(r, p, world, at.reduced, !!ride);
  // goldener Griff bis zur ersten Abfahrt, nur solange das Kind einsteigen kann: nicht, solange die Fahr-Engine noch
  // lädt (`dozing`), nicht während einer Fahrt und nicht auf dem Rückweg am Seil
  const inviting = !ridden(state.packs, TUBE) && !state.ride && p === 0 && !state.dozing?.includes(TUBE);
  const kind = ride ? 'figur' : inviting ? 'gold' : 'leer';
  return [
    flag,
    {
      id: TUBE_ID,
      key: `${TUBE_ID}:${kind}`,
      ...spot,
      parts: MODELS[kind],
      ...(ride && { seat: true as const }),
    },
  ];
}

/** Stufe der Treppe (`'hillstep'`): ein Brett aus Holz (Maserung) quer über dem Feld, zwei Fugen */
export const stepBoxes = (c: Cell, x: number, y: number): Box[] => [
  [x + 0.05, y + 0.06, c.h, 0.9, 0.88, 0.05, ...TUBE_COLORS.step, undefined, { skin: 'holz' }],
  [x + 0.34, y + 0.06, c.h + 0.05, 0.03, 0.88, 0.006, TUBE_COLORS.seam, TUBE_COLORS.seam],
  [x + 0.64, y + 0.06, c.h + 0.05, 0.03, 0.88, 0.006, TUBE_COLORS.seam, TUBE_COLORS.seam],
];
/**
 * Die Bahn quer zur Mitte des Bogens (#175 Aufgabe D4): eine Rinne aus blankem Eis (Streifen 0), beiderseits ein
 * niedriger Wall aus Schnee (Streifen 1)
 */
export const RINNE: readonly Strip[] = [
  { from: -0.32, to: 0.32, kind: 0 },
  { from: -0.44, to: -0.32, kind: 1 },
  { from: 0.32, to: 0.44, kind: 1 },
];
/** Höhe von Eis und Wall über dem Schnee */
const RINNE_H = [0.02, 0.07] as const;

const rinnes = new WeakMap<object, Map<string, Box[]>>();
/**
 * Die Rinne je Feld der Bahn (`Cell.ride` `'rodel'`, als "x,y"): Quader im Raster von einem Achtel Feld genau längs des
 * Bogens (`bandTexels`), über den Rand eines Felds nur auf Schnee gleicher Höhe ohne etwas darauf (an den Stufen des
 * Bergs endet sie kürzer, auf jedem Feld der Bahn liegt sie auf seiner Höhe); je Strecke einmal. Ohne Bogen leer
 */
export function rinneOf(world: World): Map<string, Box[]> {
  const r = tubeRoute(world);
  const hill = hillOf(world);
  if (!r || !hill) return new Map();
  let out = rinnes.get(r);
  if (out) return out;
  out = new Map();
  const b = bendFor(r);
  if (b) {
    const h = (x: number, y: number) => world.cell(x, y).h;
    const clip = (x: number, y: number, own: readonly [number, number]) => {
      const c = world.cell(x, y);
      return !c.solid && !c.deco && c.h === h(...own);
    };
    bandTexels(b.curve, RINNE, hill.run, clip).forEach((list, i) => {
      const [x, y] = hill.run[i]!;
      out.set(
        `${x},${y}`,
        list.map(([col, row, w, d, kind]): Box => {
          const [side, top] = kind ? TUBE_COLORS.bank : TUBE_COLORS.run;
          const t = BAND_TEXEL;
          return [x + col * t, y + row * t, h(x, y), w * t, d * t, RINNE_H[kind ? 1 : 0], side, top];
        }),
      );
    });
  }
  rinnes.set(r, out);
  return out;
}

/** Rinne auf einem Feld der Bahn (`DrawRails`, 2D und 3D): ihre Quader längs des Bogens, sonst null */
export const rinneRails: DrawRails = (c, x, y, _at, world) =>
  c.ride === TUBE && world ? (rinneOf(world).get(`${x},${y}`) ?? null) : null;

const [E6, C6, A5] = TUBE_SPEC.signal as readonly [number, number, number];
/** Sein Signal E6 → C6 → A5, weich, ab `at` s */
const signal = (at = 0, gain = 0.05): Scored[] =>
  [E6, C6, A5].map((f, i): Scored => [f, 0.14, 'triangle', gain, 1, at + i * 0.13]);

/** Töne zu einem Ereignis des Rodelreifens */
export function tubeScores(e: RideEvent): Scored[] {
  switch (e.what) {
    case 'nudge':
      return signal();
    case 'board': // hineingesetzt: zwei Töne hinauf, gleich geht es los
      return [
        [A5, 0.1, 'sine', 0.05, 1, 0],
        [C6, 0.16, 'sine', 0.05, 1, 0.1],
      ];
    case 'go': // los: das Signal und ein langer Ton, der mit der Abfahrt hinabgleitet
      return [...signal(), [E6, 1.2, 'sine', 0.035, 0.55, 0.4]];
    case 'wave':
      return e.ring ? signal(0, 0.04) : [[C6, 0.08, 'sine', 0.03, 1, 0]];
    case 'stop':
      return [...signal(), ...signal(0.5)];
    case 'arrive': // weich in den Schnee
      return [
        [196, 0.22, 'triangle', 0.06, 0.7, 0],
        [A5, 0.2, 'sine', 0.04, 1, 0.08],
      ];
    case 'leave':
      return [[A5, 0.1, 'sine', 0.05, 0.8, 0]];
    case 'alight':
      return [
        [C6, 0.12, 'triangle', 0.06, 1, 0],
        [E6, 0.24, 'triangle', 0.06, 1, 0.1],
      ];
    default:
      return [];
  }
}

/** Schnee, der am Ziel aufstiebt */
const SNOW = ['#ffffff', '#e8f0f7', '#d5e4f0'] as const;

/** Was die Ansicht zu einem Ereignis des Rodelreifens zeigt (ein anderes Fahrzeug: undefined) */
export function tubeFx(e: RideEvent): RideFx | undefined {
  if (e.id !== TUBE) return undefined;
  const score = tubeScores(e);
  switch (e.what) {
    case 'arrive':
      return { score, burst: SNOW };
    case 'alight':
      return { score, who: 'player', heart: true };
    case 'wave':
      return { score, who: 'player' };
    case 'shoo':
      return { score, who: e.who };
    default:
      return { score };
  }
}
