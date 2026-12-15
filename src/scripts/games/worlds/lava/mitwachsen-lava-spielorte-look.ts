// Bild und Ton der Spielorte der Lava-Welt (#96, Aufgabe 10, mitwachsen-lava-spielorte.ts), gleich für 2D und 3D – rein,
// ohne DOM und Three.js. Zahlenstein: runder dunkler Basalt, die Ziffer gedämpft obenauf; steht die Figur darauf, schwebt
// die Ziffer groß und hell in Vanille über ihr (nie Orange). Säulenorgel: Die Säulen selbst sind Basaltgelände, obenauf
// ein heller Klangring; die Orgelpfeifen davor und dahinter ragen je eine halbe Stufe über ihre Säule, mit runder Kappe.
// Obsidianrutsche: eine dunkle Rinne mit Glanzstreifen in Vanille und Rand aus grauem Basalt, seit #175 Aufgabe D5 als feines
// Modell genau längs ihres Bogens (auch schräg über den Rand der Felder, der Boden bleibt aus Blöcken); darauf oben eine
// runde Moosmatte (mit der Figur gleitet sie auf dem Bogen hinab), unten ein weiches Mooskissen. Kullerglut: kleine runde warme Steine, der Kern glimmt gedämpft (nie
// offen); hineingelaufen kullert der Stein zwei Felder zur Seite und rollt später zurück (bei reduzierter Bewegung ohne
// Rollen). Steinmännchen: ein flacher Stein, darauf so viele runde graue Basaltkiesel, wie hineingelaufen wurde (bis
// drei, die Ziffer erscheint kurz). Töne tief und warm in der C-Pentatonik. Kein Aktionsgold, nichts Begehbares glüht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Spielorte)

import { bandSheets, type Strip } from '../../../../lib/games/band-fine';
import { bendFor } from '../../../../lib/games/bend';
import { heightUnder, poseOnBend } from '../../../../lib/games/bend-pose';
import type { Fine, Part } from '../../../../lib/games/front';
import { rollAt, type Roll } from '../../../../lib/games/track';
import { LOOK, figureParts } from '../../../../data/games/mitwachsen';
import { DIGITS } from '../../../../data/games/mitwachsen-digits';
import { FIGURE_LEGS, dress } from '../../../../data/games/mitwachsen-fine';
import { LAVA, LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { parked } from '../../mitwachsen-ride-kit';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import type { RideRoute } from '../../mitwachsen-rider';
import { ridePos } from '../../../../lib/games/glide-clock';
import type { State } from '../../mitwachsen-state';
import { sheetBox } from '../../mitwachsen-sheet';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { turmOf } from './mitwachsen-lava-save';
import {
  KULLER_BACK,
  KULLER_ROLL,
  OBSIDIAN,
  OBSIDIAN_SPEC,
  grownNow,
  obsidianRoute,
  rolled,
} from './mitwachsen-lava-spielorte';
import { fieldsOf } from './mitwachsen-lava-wetter';

const STEIN: Fine = {},
  GLANZ: Fine = { halo: true },
  MOOS: Fine = { skin: 'fell' };
type Pair = readonly [string, string];
const q = (x: number, y: number, z: number, w: number, d: number, h: number, [s, t]: Pair, fine?: Fine): Box =>
  fine ? [x, y, z, w, d, h, s, t, undefined, fine] : [x, y, z, w, d, h, s, t];
const PX = 0.08; // ein Pixel der Ziffer auf dem Zahlenstein

/* ---------- Dinge ---------- */

/** Zahlenstein: runder dunkler Basalt (zwei gekreuzte flache Quader), obenauf die Ziffer `note` gedämpft */
export function numBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const out: Box[] = [
    q(x + 0.14, y + 0.24, h, 0.72, 0.52, 0.06, C.numstone, STEIN),
    q(x + 0.24, y + 0.14, h, 0.52, 0.72, 0.06, C.numstone, STEIN),
  ];
  (DIGITS[c.note ?? 1] ?? []).forEach((line, row) =>
    [...line].forEach((ch, col) => {
      if (ch === '#')
        out.push(q(x + 0.38 + col * PX, y + 0.3 + row * PX, h + 0.06, PX, PX, 0.01, [C.numdim, C.numdim]));
    }),
  );
  return out;
}

/** Säule der Orgel: das Gelände ist die Säule, obenauf ein heller Klangring und ein runder Deckel */
export function organBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const ring: Pair = [C.ring, C.ring];
  return [
    q(x + 0.1, y + 0.1, h, 0.8, 0.08, 0.04, ring),
    q(x + 0.1, y + 0.82, h, 0.8, 0.08, 0.04, ring),
    q(x + 0.1, y + 0.18, h, 0.08, 0.64, 0.04, ring),
    q(x + 0.82, y + 0.18, h, 0.08, 0.64, 0.04, ring),
  ];
}

/** Stufen der Treppe über dem Sand je Säule (aus `LAVA.play.organ.steps`) */
const UP = LAVA.play.organ.steps;

/** Orgelpfeife neben der Säule `note`: runde Basaltsäule, eine halbe Stufe höher als ihre Säule, mit heller Kappe */
export function pipeBoxes(c: Cell, x: number, y: number): Box[] {
  const tall = (UP[c.note ?? 0] ?? 1) + 0.5;
  return [
    q(x + 0.2, y + 0.12, c.h, 0.6, 0.76, tall, C.column, STEIN),
    q(x + 0.12, y + 0.2, c.h, 0.76, 0.6, tall, C.column, STEIN),
    q(x + 0.26, y + 0.26, c.h + tall, 0.48, 0.48, 0.06, [C.ring, C.ring]),
  ];
}

/**
 * Die Rinne der Obsidianrutsche quer zur Mitte ihres Bogens (#175 Aufgabe D5): blanker Obsidian (Streifen 0), darin ein
 * schmaler Glanzstreifen in Vanille (Streifen 2), beiderseits ein niedriger Rand aus grauen Basaltkieseln (Streifen 1, `pebble`)
 */
export const OBSIDIAN_RINNE: readonly Strip[] = [
  { from: -0.34, to: 0.34, kind: 0 },
  { from: -0.12, to: -0.03, kind: 2 },
  { from: -0.46, to: -0.34, kind: 1 },
  { from: 0.34, to: 0.46, kind: 1 },
];
/** Höhe von Obsidian, Rand und Glanz über dem Boden */
const RINNE_H = [0.04, 0.09, 0.045] as const;
const RINNE_FINE: readonly (Fine | undefined)[] = [{ skin: 'eisblock' }, STEIN, undefined];

const rinnes = new WeakMap<object, Map<string, Box[]>>();
/**
 * Die Rinne je Feld der Bahn (als "x,y"): glatte Bänder genau längs des Bogens (`bandSheets`, seit #188 F2 ohne Raster),
 * über den Rand eines Felds nur auf freien Boden gleicher Höhe (sonst endet sie dort kürzer); je Strecke einmal. Ohne
 * Bogen leer
 */
export function obsidianRinne(world: World): Map<string, Box[]> {
  const r = obsidianRoute(world);
  if (!r) return new Map();
  let out = rinnes.get(r);
  if (out) return out;
  out = new Map();
  const b = bendFor(r);
  if (b) {
    const h = (x: number, y: number) => world.cell(x, y).h;
    const clip = (x: number, y: number, own: readonly [number, number]) => {
      const c = world.cell(x, y);
      return !c.solid && (!c.deco || c.deco === 'obsidian') && c.ground !== 'lava' && c.h === h(...own);
    };
    bandSheets(b.curve, OBSIDIAN_RINNE, r.path, clip).forEach((list, i) => {
      const [x, y] = r.path[i]!;
      out.set(
        `${x},${y}`,
        list.map(({ kind, pts, caps }) => {
          const [side, top] = kind === 2 ? ([C.gloss, C.gloss] as const) : kind === 1 ? C.pebble : C.obsidian;
          return sheetBox(x, y, h(x, y), { pts, caps }, RINNE_H[kind] ?? 0.04, side, top, undefined, RINNE_FINE[kind]);
        }),
      );
    });
  }
  rinnes.set(r, out);
  return out;
}

/** Bahn der Obsidianrutsche auf einem Feld unter ihrem Bogen: ihr Stück der Rinne (leer ohne Strecke) */
export function obsidianBoxes(world: World, _c: Cell, x: number, y: number): Box[] {
  return obsidianRinne(world).get(`${x},${y}`) ?? [];
}

/** Steinmännchen mit `stage` Steinen (0 … 3): ein flacher Stein, darauf runde graue Kiesel, jeder kleiner */
export function cairnBoxes(c: Cell, x: number, y: number, stage: number): Box[] {
  const out: Box[] = [q(x + 0.1, y + 0.1, c.h, 0.8, 0.8, 0.1, C.basalt, STEIN)];
  let z = c.h + 0.1;
  for (let k = 0; k < stage; k++) {
    const w = 0.56 - k * 0.12;
    const h = 0.24 - k * 0.03;
    const o = (1 - w) / 2;
    out.push(q(x + o + 0.06, y + o, z, w - 0.12, w, h, C.pebble, STEIN));
    out.push(q(x + o, y + o + 0.06, z + 0.03, w, w - 0.12, h - 0.06, C.pebble, STEIN));
    z += h;
  }
  return out;
}

/** Dinge der Spielorte je Deko-Art, sonst null (Kullerglut zeichnen die Körper, sie kullert) */
export const playDeco: DrawDeco = (_world, c, x, y, at) => {
  if (c.deco === 'lavanum') return numBoxes(c, x, y);
  if (c.deco === 'lavaorgan') return organBoxes(c, x, y);
  if (c.deco === 'lavapipe') return pipeBoxes(c, x, y);
  if (c.deco === 'obsidian') return obsidianBoxes(_world, c, x, y);
  if (c.deco === 'cairn') return cairnBoxes(c, x, y, turmOf(at.packs, c.note ?? 0));
  return c.deco === 'kullerglut' ? [] : null;
};

/** Was am Spielstand die Stücke der 3D-Ansicht ändert: wie hoch die Steinmännchen sind */
export const cairnStamp = (packs: Readonly<Record<string, unknown>>): string =>
  `turm:${LAVA.play.cairns.map((_, n) => turmOf(packs, n)).join('')}`;

/* ---------- Körper ---------- */

const BIG = 0.12;
/** Die Ziffer `n` groß über der Figur, hell in Vanille, leuchtet weich (Zahlenstein, Steinmännchen) */
const digitParts = (n: number, lift: number): Part[] =>
  dress(
    (DIGITS[n] ?? []).flatMap((line, row) =>
      [...line].flatMap((ch, col): Part[] =>
        ch === '#' ? [[0, (1 - col) * BIG - BIG / 2, lift - (row + 1) * BIG, BIG, BIG, BIG, C.numlit, C.numlit]] : [],
      ),
    ),
    { [C.numlit]: GLANZ },
  );
const BADGES = new Map<string, Part[]>();
/** Die Ziffer `n` groß und hell in Vanille, `lift` Felder über dem Boden (auch Pünktchens Zählen zur guten Nacht) */
export const digitBadge = (n: number, lift: number): Part[] => {
  const k = `${n}:${lift}`;
  let parts = BADGES.get(k);
  if (!parts) BADGES.set(k, (parts = digitParts(n, lift)));
  return parts;
};

/** Kullerglut: runder warmer Stein, oben ein gedämpft glimmender Kern (kein `halo`: Begehbares glüht nie offen) */
const KULLER: readonly Part[] = [
  [-0.18, -0.13, 0, 0.36, 0.26, 0.24, C.kuller[0], C.kuller[1]],
  [-0.13, -0.18, 0, 0.26, 0.36, 0.24, C.kuller[0], C.kuller[1]],
  [-0.07, -0.07, 0.24, 0.14, 0.14, 0.02, C.core, C.core],
];
/** So viele Takte rollt sie hin, so viele zurück */
const ROLL = 6;

/** Wie weit eine Kullerglut gerade von ihrem Platz weg ist (0 … `KULLER_ROLL` Felder) */
export function rollOffset(since: number, reduced: boolean): number {
  if (reduced) return KULLER_ROLL;
  const back = KULLER_BACK - since;
  const k = Math.min(1, since / ROLL, back / ROLL);
  return KULLER_ROLL * Math.max(0, k) * (2 - Math.max(0, k)); // weich ein- und ausrollen
}

/** Kullerglut im Säulenfeld: an ihrem Platz oder gerade zur Seite gekullert */
function kullerBodies(state: State, world: World, at: RideAt): RideBody[] {
  return fieldsOf(world, LAVA.play.kuller)
    .filter((p) => world.cell(...p).deco === 'kullerglut')
    .map(([x, y], i): RideBody => {
      const r = rolled(x, y, state.tick);
      const d = r ? rollOffset(r.since + at.frac, at.reduced) : 0;
      return {
        id: `lava:kuller:${i}`,
        key: 'lava:kuller',
        x: x + (r?.dx ?? 0) * d,
        y: y + (r?.dy ?? 0) * d,
        z: world.cell(x, y).h,
        dir: 's',
        parts: KULLER,
        foot: 0.2,
      };
    });
}

/** Steht die Figur auf einem Zahlenstein, schwebt seine Ziffer groß über ihr; über einem gewachsenen Steinmännchen kurz die Stufe */
function digitBodies(state: State, world: World): RideBody[] {
  const out: RideBody[] = [];
  const { x, y } = state.player;
  const c = world.cell(x, y);
  if (c.deco === 'lavanum' && c.note && !state.ride && !state.sleeping)
    out.push({
      id: 'lava:ziffer',
      key: `lava:ziffer:${c.note}`,
      x,
      y,
      z: c.h,
      dir: 's',
      parts: digitBadge(c.note, 2.55),
      foot: 0,
    });
  const g = grownNow(state.tick);
  if (g)
    out.push({
      id: 'lava:turm',
      key: `lava:turm:${g.stage}`,
      x: g.x,
      y: g.y,
      z: world.cell(g.x, g.y).h,
      dir: 's',
      parts: digitBadge(g.stage, 1.8),
      foot: 0,
    });
  return out;
}

/** Runde Moosmatte der Rutsche in Bernstein mit hellem Rand; mit der Figur darauf (sitzend) */
const mat = (seated: boolean): Part[] => [
  ...dress(
    [
      [-0.36, -0.28, 0, 0.72, 0.56, 0.08, C.stalk[0], C.stalk[1]],
      [-0.28, -0.36, 0, 0.56, 0.72, 0.08, C.stalk[0], C.stalk[1]],
      [-0.2, -0.2, 0.08, 0.4, 0.4, 0.02, C.pumpkin[0], C.pumpkin[1]],
    ],
    { [C.stalk[0]]: MOOS },
  ),
  ...(seated
    ? figureParts(LOOK)
        .slice(FIGURE_LEGS)
        .map(([f, r, z, ...rest]): Part => [f - 0.02, r, z - 0.12, ...rest])
    : []),
];
const MATS = { leer: mat(false), figur: mat(true) } as const;
/** Glitzi sitzt auf der Matte neben der Figur (#96: `RideSpec.perch`, `RideBody.spare`): verkleinert, rechts von ihr */
export const MAT_SPARE = { f: -0.12, r: 0.3, z: 0.1, scale: 0.28 } as const;
/** Mooskissen am Fuß der Rutsche: flach und weich */
const PAD: readonly Part[] = dress(
  [
    [-0.42, -0.4, 0, 0.84, 0.8, 0.1, C.stalk[0], C.stalk[1]],
    [-0.3, -0.3, 0.1, 0.6, 0.6, 0.04, C.soil[0], C.soil[1]],
  ],
  { [C.stalk[0]]: MOOS },
);

/**
 * Punkt bei Fortschritt `p` auf der Bahn, genau auf ihrem Bogen (#175 Aufgabe D5: dem gemeinsamen Bogen-Modul,
 * `poseOnBend`), Höhe aus dem Boden darunter (`heightUnder`, weich über die Stufen der Terrassen); mit der Figur
 * (`riding`) in Fahrtrichtung mit stufenlosem Kurs (nicht bei reduzierter Bewegung), sonst nach Süden. Ohne Bogen (gibt
 * es nicht) von Feld zu Feld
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
 * Die Rutsche: Mooskissen unten, die Matte oben am Halt oder unterwegs mit der Figur und Glitzis Platz neben ihr
 * (`spare`, fährt er mit), nur in der Lava-Welt
 */
function slideBodies(state: State, world: World, at: RideAt): RideBody[] {
  const r = obsidianRoute(world);
  if (!r || world.realm(state.player.x, state.player.y) !== 'lava') return [];
  const [ex, ey] = r.stops.out;
  const pad: RideBody = {
    id: 'obsidian:kissen',
    key: 'obsidian:kissen',
    x: ex,
    y: ey,
    z: world.cell(ex, ey).h + 0.04,
    dir: 's',
    parts: PAD,
    foot: 0,
  };
  const ride = state.ride?.id === OBSIDIAN ? state.ride : undefined;
  if (!ride && !parked(OBSIDIAN_SPEC, r, state, world)) return [pad];
  let p = 0;
  if (ride) {
    p = ridePos(ride, at);
    if (at.reduced) p = Math.floor(ride.pos);
  }
  const spot = along(r, p, world, at.reduced, !!ride);
  const kind = ride ? 'figur' : 'leer';
  return [
    pad,
    {
      id: 'ride:obsidian',
      key: `ride:obsidian:${kind}`,
      ...spot,
      z: spot.z + 0.05,
      parts: MATS[kind],
      ...(ride && { seat: true as const, ...(state.animals.some((a) => a.aboard) && { spare: MAT_SPARE }) }),
    },
  ];
}

/** Körper der Spielorte je Bild: Kullerglut, Ziffern, Rutsche */
export function playBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  return [...kullerBodies(state, world, at), ...digitBodies(state, world), ...slideBodies(state, world, at)];
}

/* ---------- Töne ---------- */

/** Tonleiter des Zahlenpfads 1 bis 9: C4 D4 E4 G4 A4 C5 D5 E5 G5 (warm, aufwärts) */
const LADDER = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];
/** Ein Zahlenstein klingt: ein warmer Ton seiner Zahl, darüber leise die Oktave */
export const numScore = (n: number): Scored[] => {
  const f = LADDER[Math.max(0, Math.min(LADDER.length - 1, n - 1))]!;
  return [
    [f, 0.22, 'triangle', 0.05, 1, 0],
    [f * 2, 0.16, 'sine', 0.015, 1, 0.04],
  ];
};
/** Töne der Säulenorgel: tief und warm C3 D3 E3 G3 A3 */
const ORGAN = [130.81, 146.83, 164.81, 196, 220];
export const organScore = (n: number): Scored[] => {
  const f = ORGAN[Math.max(0, Math.min(ORGAN.length - 1, n))]!;
  return [
    [f, 0.7, 'sine', 0.08, 1, 0],
    [f * 2, 0.5, 'sine', 0.02, 1, 0.02],
  ];
};
/** Kullerglut: kurzes Klack, dann ein leises Summen */
export const KULLER_SCORE: readonly Scored[] = [
  [392, 0.05, 'triangle', 0.04, 0.9, 0],
  [220, 0.5, 'sine', 0.03, 1.06, 0.08],
  [330, 0.4, 'sine', 0.012, 1, 0.12],
];
/** Steinmännchen: Klack; wächst es, dazu ein Ton der Stufe (C4 E4 G4) */
export const cairnScore = (stage: number, full = false): Scored[] => [
  [196, 0.06, 'triangle', 0.07, 0.9, 0],
  ...(full
    ? []
    : [[[261.63, 329.63, 392][Math.max(0, Math.min(2, stage - 1))]!, 0.25, 'sine', 0.05, 1, 0.08] as Scored]),
];

const [E6, D6, A5] = OBSIDIAN_SPEC.signal as readonly [number, number, number];
const signal = (at = 0, gain = 0.045): Scored[] =>
  [E6, D6, A5].map((f, i): Scored => [f, 0.14, 'sine', gain, 1, at + i * 0.12]);
/** Glitzer am Fuß der Rutsche: Weiß, Vanille, Honig (wie überall in der Lava-Welt) */
const GLITTER = ['#ffffff', '#fff3c4', '#ffd34d'] as const;

/** Bild und Ton zu einem Ereignis der Obsidianrutsche (ein anderes Fahrzeug: undefined) */
export function obsidianFx(e: RideEvent): RideFx | undefined {
  if (e.id !== OBSIDIAN) return undefined;
  switch (e.what) {
    case 'board':
      return {
        score: [
          [A5, 0.1, 'sine', 0.05, 1, 0],
          [D6, 0.16, 'sine', 0.05, 1, 0.1],
        ],
        who: 'player',
      };
    case 'go':
      return { score: [...signal(), [E6, 1.6, 'sine', 0.03, 0.5, 0.4]] };
    case 'wave':
      return { score: e.ring ? signal(0, 0.035) : [[D6, 0.08, 'sine', 0.03, 1, 0]], who: 'player' };
    case 'arrive':
      return { score: [[262, 0.2, 'triangle', 0.05, 0.8, 0], ...signal(0.12, 0.03)], burst: GLITTER };
    case 'alight':
      return {
        score: [
          [A5, 0.12, 'triangle', 0.05, 1, 0],
          [E6, 0.22, 'triangle', 0.05, 1, 0.1],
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
