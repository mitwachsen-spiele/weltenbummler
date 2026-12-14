// Bild und Ton der Spielorte der Wolkenwelt (#26, mitwachsen-spielorte.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Trampolin: Tuch in Lavendel, ringsum ein Rand aus Wolkenbauschen (nur an den Seiten, an denen kein Feld des
// Trampolins anschließt); jeder Sprung „boing“ und ein Ton, der Folge nach C–D–E–G–A. Regenbogenrutsche: ihre Bahn ist
// Regenbogenboden (Kern), darauf seit #175 Aufgabe D5 eine Rinne als feines Modell längs ihres Bogens (fünf Bänder des
// Regenbogens zwischen zwei Wällen aus Wolke, `slideRinne`) und ein rosa Wolkenpolster mit Bauschen, oben neben dem
// Gipfel (bei reduzierter Bewegung springt es auf der Fahrt von Feld zu Feld, sonst gleitet es auf dem Bogen), unten am
// Südfuß ein weiches Landekissen; am Ende Glitzer. Glitzerbrunnen: Becken aus Wolke, darin Wasser, eine Säule und ein Stern obenauf (leuchtet weich), dazu kleine
// Sternchen in der Luft, die in 2D sanft auf und ab tanzen (nicht bei reduzierter Bewegung); Melodie aus fünf Tönen.
// Sternenteich: Wasser in Himmelblau mit Sternen darin (leuchten weich), Rand aus Wolke; je Feld ein Glockenton. Pusteblume:
// Stiel, Blätter, weißes Köpfchen; ein luftiges Hinauf. Rad des Pfaus (#71): neun Federn im Bogen in den Bändern des
// Regenbogens, je ein leuchtendes Auge in Hellgelb, hinter dem Pfau; es geht auf (bei reduzierter Bewegung gleich ganz)
// und wieder zu, dazu ein Rascheln und leise sein Akkord C–E–G. Kein Aktionsgold, kein Rot.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Spielorte)

import { BAND_TEXEL, bandTexels, type Strip } from '../../../../lib/games/band-fine';
import { bendFor } from '../../../../lib/games/bend';
import { heightUnder, poseOnBend } from '../../../../lib/games/bend-pose';
import type { Fine, Part } from '../../../../lib/games/front';
import { rollAt, type Roll } from '../../../../lib/games/track';
import { LOOK, figureParts } from '../../../../data/games/mitwachsen';
import { FIGURE_LEGS, dress } from '../../../../data/games/mitwachsen-fine';
import { WOLKEN_COLORS as C } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco, DrawRails } from '../../mitwachsen-view';
import type { RideRoute } from '../../mitwachsen-rider';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { FAN, SLIDE, SLIDE_SPEC, fanning, slideRoute } from './mitwachsen-spielorte';

const WOLKE: Fine = { skin: 'schnee' },
  TUCH: Fine = { skin: 'stoff' },
  GLANZ: Fine = { halo: true };

type Pair = readonly [string, string];
const q = (x: number, y: number, z: number, w: number, d: number, h: number, [s, t]: Pair, fine?: Fine): Box =>
  fine ? [x, y, z, w, d, h, s, t, undefined, fine] : [x, y, z, w, d, h, s, t];

/** Bausche am Rand eines Felds an den Seiten, an denen kein Nachbar mit `deco` anschließt (Rand eines Spielorts) */
function rim(world: World, c: Cell, x: number, y: number, z: number, high: number): Box[] {
  const open = (dx: number, dy: number) => world.cell(x + dx, y + dy).deco !== c.deco;
  const T = 0.18;
  return [
    ...(open(0, -1) ? [q(x, y, z, 1, T, high, C.cloud, WOLKE)] : []),
    ...(open(0, 1) ? [q(x, y + 1 - T, z, 1, T, high, C.cloud, WOLKE)] : []),
    ...(open(-1, 0) ? [q(x, y, z, T, 1, high, C.cloud, WOLKE)] : []),
    ...(open(1, 0) ? [q(x + 1 - T, y, z, T, 1, high, C.cloud, WOLKE)] : []),
  ];
}

/** Ein Feld des Trampolins: Tuch, Rand aus Wolkenbauschen an den offenen Seiten, in der Mitte ein heller Fleck */
export function trampolineBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  return [
    q(x, y, c.h, 1, 1, 0.06, C.canvas, TUCH),
    ...(c.note === 4 ? [q(x + 0.3, y + 0.3, c.h + 0.06, 0.4, 0.4, 0.01, [C.canvas[1], C.canvas[1]])] : []),
    ...rim(world, c, x, y, c.h, 0.2),
  ];
}

/** Glitzerbrunnen: Becken aus Wolke, Wasser, Säule, Stern obenauf; Sternchen in der Luft (in 2D tanzen sie sanft) */
export function fountainBoxes(c: Cell, x: number, y: number, now = 0, reduced = true): Box[] {
  const h = c.h;
  const bob = (i: number) => (reduced ? 0 : Math.sin(now / 400 + i * 2.1) * 0.06);
  return [
    q(x + 0.08, y + 0.08, h, 0.84, 0.84, 0.24, C.cloud, WOLKE),
    q(x + 0.18, y + 0.18, h + 0.24, 0.64, 0.64, 0.02, C.pond),
    q(x + 0.42, y + 0.42, h + 0.24, 0.16, 0.16, 0.36, C.cloud, WOLKE),
    q(x + 0.36, y + 0.46, h + 0.62, 0.28, 0.08, 0.08, C.star, GLANZ),
    q(x + 0.46, y + 0.36, h + 0.62, 0.08, 0.28, 0.08, C.star, GLANZ),
    ...[
      [0.2, 0.3, 0.75],
      [0.7, 0.25, 0.85],
      [0.3, 0.72, 0.95],
      [0.72, 0.68, 0.7],
    ].map(([sx, sy, sz], i) => q(x + sx!, y + sy!, h + sz! + bob(i), 0.06, 0.06, 0.06, C.star, GLANZ)),
  ];
}

/** Ein Feld des Sternenteichs: Wasser in Himmelblau, zwei Sterne darin, Rand aus Wolke an den offenen Seiten */
export function pondBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const n = c.note ?? 0;
  const [ax, ay] = [0.25 + (n % 2) * 0.3, 0.3 + (n >> 1) * 0.25];
  return [
    q(x, y, c.h, 1, 1, 0.04, C.pond),
    q(x + ax, y + ay, c.h + 0.04, 0.07, 0.07, 0.01, C.star, GLANZ),
    q(x + 0.9 - ax, y + 0.95 - ay, c.h + 0.04, 0.05, 0.05, 0.01, C.star, GLANZ),
    ...rim(world, c, x, y, c.h, 0.14),
  ];
}

/** Pusteblume: zwei Blätter, Stiel, weißes Köpfchen */
export function dandelionBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  return [
    q(x + 0.32, y + 0.44, h, 0.36, 0.12, 0.03, C.stem),
    q(x + 0.47, y + 0.47, h, 0.06, 0.06, 0.34, C.stem),
    q(x + 0.37, y + 0.37, h + 0.34, 0.26, 0.26, 0.22, C.fluff, WOLKE),
    q(x + 0.47, y + 0.47, h + 0.4, 0.06, 0.06, 0.06, [C.glitter, C.glitter]),
  ];
}

/** Die Dinge der Spielorte für die Ansichten */
export const playDeco: DrawDeco = (world, c, x, y, at) => {
  if (c.deco === 'trampoline') return trampolineBoxes(world, c, x, y);
  if (c.deco === 'fountain') return fountainBoxes(c, x, y, at.now, at.reduced);
  if (c.deco === 'starpond') return pondBoxes(world, c, x, y);
  return dandelionBoxes(c, x, y);
};

/** Kennung des Wolkenpolsters der Rutsche (`ride:` trifft das Antippen) */
export const SLIDE_ID = `ride:${SLIDE}`;

const PINK = '#f7b3c2',
  PINK_TOP = '#fbd0da';
/** Das Wolkenpolster (vorn ist +x): ein rosa Kissen mit Bauschen hinten und an den Seiten; `seated`: die Figur darauf */
const cushion = (seated: boolean): Part[] => [
  ...dress(
    [
      [-0.34, -0.3, 0, 0.68, 0.6, 0.12, PINK, PINK_TOP],
      [-0.36, -0.26, 0.12, 0.12, 0.52, 0.14, C.cloud[0], C.cloud[1]], // Lehne
      [-0.24, -0.34, 0.06, 0.48, 0.08, 0.1, C.cloud[0], C.cloud[1]], // Seiten
      [-0.24, 0.26, 0.06, 0.48, 0.08, 0.1, C.cloud[0], C.cloud[1]],
    ],
    { [PINK]: TUCH, [C.cloud[0]]: WOLKE },
  ),
  ...(seated
    ? figureParts(LOOK)
        .slice(FIGURE_LEGS)
        .map(([f, r, z, ...rest]): Part => [f - 0.02, r, z - 0.1, ...rest])
    : []),
];
/** Landekissen am Südfuß: flach und weich */
const PAD: readonly Part[] = dress(
  [
    [-0.42, -0.4, 0, 0.84, 0.8, 0.1, C.cloud[0], C.cloud[1]],
    [-0.3, -0.3, 0.1, 0.6, 0.6, 0.05, PINK, PINK_TOP],
  ],
  { [C.cloud[0]]: WOLKE, [PINK]: TUCH },
);
const MODELS = { leer: cushion(false), figur: cushion(true) } as const;

/**
 * Punkt bei Fortschritt `p` auf der Bahn, genau auf ihrem Bogen (#175 Aufgabe D5: dem gemeinsamen Bogen-Modul,
 * `poseOnBend`), Höhe aus dem Boden darunter (`heightUnder`, weich über die Ringe des Bergs); mit der Figur (`riding`)
 * in Fahrtrichtung mit stufenlosem Kurs (nicht bei reduzierter Bewegung), sonst nach Süden. Ohne Bogen (gibt es nicht)
 * von Feld zu Feld
 */
function along(r: RideRoute, p: number, world: World, reduced: boolean, riding: boolean) {
  const q = Math.max(0, Math.min(r.path.length - 1, p));
  const b = bendFor(r);
  const pose: Roll & { yaw?: number } = b ? poseOnBend(b, q) : rollAt(r.path, q);
  const z = heightUnder((x, y) => world.cell(x, y).h, pose.x, pose.y);
  if (!riding) return { x: pose.x, y: pose.y, z, dir: 's' as const };
  return { x: pose.x, y: pose.y, z, dir: pose.dir, ...(!reduced && pose.yaw !== undefined && { yaw: pose.yaw }) };
}

/**
 * Die Rinne der Regenbogenrutsche quer zur Mitte ihres Bogens (#175 Aufgabe D5): längs fünf schmale Bänder in den
 * Farben des Regenbogens (Streifen 0 bis 4) und beiderseits ein niedriger Wall aus Wolke (Streifen 5)
 */
export const SLIDE_RINNE: readonly Strip[] = [
  ...[0, 1, 2, 3, 4].map((k): Strip => ({ from: -0.3 + k * 0.12, to: -0.18 + k * 0.12, kind: k })),
  { from: -0.44, to: -0.3, kind: 5 },
  { from: 0.3, to: 0.44, kind: 5 },
];
/** Höhe der Bänder und des Walls über dem Boden */
const RINNE_H = { band: 0.02, bank: 0.08 } as const;

const rinnes = new WeakMap<object, Map<string, Box[]>>();
/**
 * Die Rinne je Feld der Bahn (als "x,y"): Quader im Raster von einem Achtel Feld genau längs des Bogens (`bandTexels`),
 * über den Rand eines Felds nur auf blanke Wolke gleicher Höhe (sonst endet sie dort kürzer); je Strecke einmal. Ohne
 * Bogen leer
 */
export function slideRinne(world: World): Map<string, Box[]> {
  const r = slideRoute(world);
  if (!r) return new Map();
  let out = rinnes.get(r);
  if (out) return out;
  out = new Map();
  const b = bendFor(r);
  if (b) {
    const h = (x: number, y: number) => world.cell(x, y).h;
    const clip = (x: number, y: number, own: readonly [number, number]) => {
      const c = world.cell(x, y);
      return !c.solid && !c.deco && (c.ground === 'cloud' || r.on.has(`${x},${y}`)) && c.h === h(...own);
    };
    bandTexels(b.curve, SLIDE_RINNE, r.path, clip).forEach((list, i) => {
      const [x, y] = r.path[i]!;
      out.set(
        `${x},${y}`,
        list.map(([col, row, w, d, kind]) => {
          const t = BAND_TEXEL;
          const band = RAINBOW_SOFT[kind];
          return kind < 5 && band
            ? q(x + col * t, y + row * t, h(x, y), w * t, d * t, RINNE_H.band, [band, band])
            : q(x + col * t, y + row * t, h(x, y), w * t, d * t, RINNE_H.bank, C.cloud, WOLKE);
        }),
      );
    });
  }
  rinnes.set(r, out);
  return out;
}

/** Rinne auf einem Feld der Bahn (`DrawRails`, 2D und 3D; die Felder mit Regenbogenboden): ihre Quader, sonst null */
export const slideRails: DrawRails = (c, x, y, _at, world) =>
  c.ground === 'rainbow' && c.note === undefined && world ? (slideRinne(world).get(`${x},${y}`) ?? null) : null;

/**
 * Körper der Rutsche je Bild, solange die Figur in der Wolkenwelt ist: das Landekissen am Südfuß und das Wolkenpolster
 * (oben neben dem Gipfel oder unterwegs mit der Figur). Leer ohne Rutsche
 */
export function slideBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const r = slideRoute(world);
  if (!r || world.realm(state.player.x, state.player.y) !== 'wolken') return [];
  const [ex, ey] = r.stops.out;
  const pad: RideBody = {
    id: 'rutsche:kissen',
    key: 'rutsche:kissen',
    x: ex,
    y: ey,
    z: world.cell(ex, ey).h,
    dir: 's',
    parts: PAD,
    foot: 0,
  };
  const ride = state.ride?.id === SLIDE ? state.ride : undefined;
  if (!ride && !parked(SLIDE_SPEC, r, state, world)) return [pad];
  let p = 0;
  if (ride) {
    p = ridePos(ride, at);
    if (at.reduced) p = Math.floor(ride.pos); // ohne Gleiten: von Feld zu Feld
  }
  const spot = along(r, p, world, at.reduced, !!ride);
  const kind = ride ? 'figur' : 'leer';
  return [
    pad,
    {
      id: SLIDE_ID,
      key: `${SLIDE_ID}:${kind}`,
      ...spot,
      z: spot.z + 0.02,
      parts: MODELS[kind],
      ...(ride && { seat: true as const }),
    },
  ];
}

const [G6, E6, C6] = SLIDE_SPEC.signal as readonly [number, number, number];
/** Ihr Signal G6 → E6 → C6, weich, ab `at` s */
const signal = (at = 0, gain = 0.045): Scored[] =>
  [G6, E6, C6].map((f, i): Scored => [f, 0.14, 'sine', gain, 1, at + i * 0.12]);
/** Glitzer am Ziel der Rutsche */
const GLITTER = ['#ffe9a8', '#fff6c2', '#f6c1d1', '#a9d8f5'] as const;

/** Bild und Ton zu einem Ereignis der Rutsche (ein anderes Fahrzeug: undefined) */
export function slideFx(e: RideEvent): RideFx | undefined {
  if (e.id !== SLIDE) return undefined;
  switch (e.what) {
    case 'board':
      return {
        score: [
          [C6, 0.1, 'sine', 0.05, 1, 0],
          [E6, 0.16, 'sine', 0.05, 1, 0.1],
        ],
        who: 'player',
      };
    case 'go': // los: ihr Signal und ein langer Ton, der mit der Spirale hinabgleitet
      return { score: [...signal(), [G6, 1.6, 'sine', 0.03, 0.5, 0.4]] };
    case 'wave':
      return { score: e.ring ? signal(0, 0.035) : [[E6, 0.08, 'sine', 0.03, 1, 0]], who: 'player' };
    case 'arrive': // weich ins Landekissen, Glitzer
      return { score: [[262, 0.2, 'triangle', 0.05, 0.8, 0], ...signal(0.12, 0.03)], burst: GLITTER };
    case 'alight':
      return {
        score: [
          [C6, 0.12, 'triangle', 0.05, 1, 0],
          [G6, 0.22, 'triangle', 0.05, 1, 0.1],
        ],
        who: 'player',
        heart: true,
      };
    case 'shoo':
      return { score: signal(), who: e.who };
    default:
      return { score: e.what === 'nudge' || e.what === 'stop' ? signal() : [] };
  }
}

/** C-Pentatonik C5 D5 E5 G5 A5: die Sprünge auf dem Trampolin der Reihe nach, die Töne des Teichs */
const PENTA = [523.25, 587.33, 659.25, 783.99, 880];
/** Ein Sprung auf dem Trampolin: „boing“ (ein Ton, der hinaufgleitet) und der Ton der Folge */
export const bounceScore = (n: number): Scored[] => [
  [196, 0.18, 'sine', 0.05, 1.8, 0],
  [PENTA[Math.max(0, Math.min(4, n))]!, 0.18, 'triangle', 0.045, 1, 0.06],
];
/** Der Glitzerbrunnen sprudelt: eine kleine Melodie aus fünf Tönen, mit Glöckchen darüber */
export const FOUNTAIN: readonly Scored[] = [659.25, 783.99, 880, 783.99, 1046.5].flatMap((f, i): Scored[] => [
  [f, 0.16, 'triangle', 0.045, 1, i * 0.15],
  [f * 2, 0.1, 'sine', 0.012, 1, i * 0.15 + 0.03],
]);
/** Der Sternenteich klingt: ein Glockenton der Pentatonik je Feld, mit leisem Nachklang */
export const pondScore = (n: number): Scored[] => {
  const f = PENTA[Math.max(0, Math.min(3, n))]!;
  return [
    [f, 0.3, 'sine', 0.05, 1, 0],
    [f * 2, 0.4, 'sine', 0.015, 1, 0.05],
  ];
};
/** Die Schirmchen der Pusteblume fliegen: ein luftiges Hinauf */
export const DANDELION: readonly Scored[] = [
  [1046.5, 0.2, 'sine', 0.02, 1.5, 0],
  [1318.51, 0.24, 'sine', 0.015, 1.4, 0.08],
];

/** Rad des Pfaus, zu `g` (0 … 1) offen: neun Federn im Bogen hinter ihm (vorn ist +x), je ein Auge vorn darauf */
const wheel = (g: number): Part[] =>
  [0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap((i): Part[] => {
    const r = (i - 4) * 0.16 * g;
    const h = (0.45 + 0.6 * Math.cos(((i - 4) / 5) * (Math.PI / 2))) * (0.5 + 0.5 * g);
    return [
      [-0.34, r - 0.075, 0.14, 0.03, 0.15, h, RAINBOW_SOFT[i % 6]!],
      [-0.31, r - 0.04, 0.04 + h, 0.02, 0.08, 0.08, '#fff6c2', null, undefined, GLANZ],
    ];
  });
const WHEELS = [wheel(0.5), wheel(1)];

/**
 * Das offene Rad je Bild hinter jedem Pfau, der es gerade zeigt (`fanning`), zur Kamera hin: erst halb, dann ganz, zum
 * Schluss halb
 */
export function fanBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const f = fanning(state);
  if (!f) return [];
  const t = f.since + at.frac;
  const half = !at.reduced && (t < 2 || t > FAN.show - 2);
  return state.animals
    .filter((a) => f.ids.includes(a.id))
    .map((a) => ({
      id: `pfau:rad:${a.id}`,
      key: `pfau:rad:${+half}`,
      x: a.x,
      y: a.y,
      z: world.cell(a.x, a.y).h,
      dir: 's' as const, // immer zur Kamera: das Rad von vorn, auch wenn er der Figur nachschaut
      parts: WHEELS[+!half]!,
      foot: 0,
    }));
}

/** Das Rad geht auf: Rascheln, dann leise der Akkord des Pfaus C–E–G */
export const FAN_SCORE: readonly Scored[] = [
  [330, 0.3, 'triangle', 0.025, 1.6, 0],
  ...[523.25, 659.25, 783.99].map((f, i): Scored => [f, 0.6, 'sine', 0.025, 1, 0.2 + i * 0.05]),
];
/** Zu welchem Sprung das Rad zuletzt aufging (je Mal einmal der Ton) */
let heard: object | undefined;
/** Ton, wenn ein Rad aufgeht (über `View2D.ambient`, je Mal einmal) */
export function fanAmbient(state: State): readonly Scored[] {
  const f = fanning(state);
  if (!f || f.at === heard) return [];
  heard = f.at;
  return FAN_SCORE;
}
