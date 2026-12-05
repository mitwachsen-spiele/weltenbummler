// Aussehen der Fülle am Boden der Lava-Welt (Aufgabe 18 „Rand sichtbar, Boden lebendig“, #96), gleich für 2D und 3D –
// rein, ohne DOM und Three.js. Fest neben den Wegen: Glutblumen (Kelche in Bernstein und Honig mit weichem Schein, nie
// Rot, keine Flamme), Bernsteinsteine (dunkler runder Basalt, darin ein Bernstein, der von innen sanft leuchtet) und
// Dampflöcher (heller Steinring mit dunklem Loch; ab und zu steigt ein kleines weißes Wölkchen, `ventBodies`: nicht bei
// reduzierter Bewegung, `calm` oder in der Nacht). Flach und begehbar, ohne Leuchten (Regel „nichts Begehbares glüht“):
// Farn in Oliv, Grasbüschel in warmem Gelb, Moospolster mit Honigtupfen, Basaltkiesel. Alles rund, ohne Zacken. Das
// Leuchten (`halo`) ist am Tag leise und am Abend und in der Nacht kräftiger (mitwachsen-halo.ts). Teil des Welt-Pakets
// der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Fülle am Boden)

import type { Fine, Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { lavaPlan } from './mitwachsen-lava';
import { inLava, lavaField } from './mitwachsen-lava-wetter';

const K = C.fill;
const STEIN: Fine = {};
const BLATT: Fine = { skin: 'blatt' };
/** Kelche und Bernstein leuchten weich (kompakt, `halo`) */
const SCHEIN: Fine = { halo: true };

/** Plätze der Kelche einer Glutblume im Feld [x, y, Höhe des Kelchs] */
const CUPS = [
  [0.32, 0.46, 0.4],
  [0.62, 0.38, 0.5],
  [0.5, 0.66, 0.32],
] as const;

/** Glutblumen: ein Blattbüschel, darüber zwei oder drei Kelche (`note`) in Bernstein mit hellem Herz */
export function bloomBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const out: Box[] = [
    [x + 0.2, y + 0.28, h, 0.6, 0.48, 0.12, K.stem[0], K.stem[1], undefined, BLATT],
    [x + 0.3, y + 0.36, h + 0.12, 0.4, 0.32, 0.08, K.stem[0], K.stem[1], undefined, BLATT],
  ];
  for (const [cx, cy, up] of CUPS.slice(0, 2 + ((c.note ?? 0) % 2))) {
    out.push([x + cx - 0.02, y + cy - 0.02, h + 0.12, 0.04, 0.04, up - 0.12, K.stem[0], K.stem[1], undefined, BLATT]);
    out.push([x + cx - 0.1, y + cy - 0.1, h + up, 0.2, 0.2, 0.12, K.cup[0], K.cup[1], undefined, SCHEIN]);
    out.push([x + cx - 0.04, y + cy - 0.04, h + up + 0.12, 0.08, 0.08, 0.02, K.heart, K.heart]);
  }
  return out;
}

/** Bernsteinstein: flacher runder Basalt, oben eingelassen ein runder Bernstein, der von innen sanft leuchtet */
export function amberBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [side, top] = C.knob;
  const lean = ((c.note ?? 0) - 1) * 0.06; // je Stein etwas versetzt
  return [
    [x + 0.18, y + 0.22, h, 0.64, 0.56, 0.16, C.shade, side, undefined, STEIN],
    [x + 0.24, y + 0.28, h + 0.16, 0.52, 0.44, 0.12, side, top, undefined, STEIN],
    [x + 0.36 + lean, y + 0.36, h + 0.28, 0.28, 0.24, 0.14, K.amber[0], K.amber[1], undefined, SCHEIN],
  ];
}

/** Dampfloch: heller, runder Steinring, in der Mitte ein dunkles Loch (der Dampf steigt als Körper, `ventBodies`) */
export function ventBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [side, top] = K.vent;
  return [
    [x + 0.16, y + 0.16, h, 0.68, 0.68, 0.14, side, top, undefined, STEIN],
    [x + 0.24, y + 0.24, h + 0.14, 0.52, 0.52, 0.08, side, top, undefined, STEIN],
    [x + 0.38, y + 0.38, h + 0.22, 0.24, 0.24, 0.01, K.hole, K.hole],
  ];
}

/** Farn (`note` 0): fünf runde Wedel in Oliv; Grasbüschel (`note` 1): sieben Halme in warmem Gelb. Flach, begehbar */
export function fernBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  if (c.note === 1) {
    const [side, top] = K.grass;
    return [0.3, 0.38, 0.46, 0.54, 0.62, 0.42, 0.58].map((dx, i): Box => {
      const dy = 0.4 + (i % 3) * 0.08;
      return [x + dx - 0.02, y + dy, h, 0.04, 0.04, 0.12 + (i % 2) * 0.06, side, top, 'sway'];
    });
  }
  const [side, top] = K.fern;
  return [
    [x + 0.34, y + 0.34, h, 0.32, 0.32, 0.08, side, top, undefined, BLATT],
    [x + 0.14, y + 0.42, h, 0.24, 0.14, 0.05, side, top, undefined, BLATT],
    [x + 0.62, y + 0.42, h, 0.24, 0.14, 0.05, side, top, undefined, BLATT],
    [x + 0.42, y + 0.14, h, 0.14, 0.24, 0.05, side, top, undefined, BLATT],
    [x + 0.42, y + 0.62, h, 0.14, 0.24, 0.05, side, top, undefined, BLATT],
  ];
}

/** Moospolster: zwei runde Polster in Oliv (`note` 1: drei), obenauf kleine Tupfen in Honig (leuchten nicht) */
export function mossBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [side, top] = K.moss;
  const pads = [
    [0.18, 0.3, 0.36],
    [0.5, 0.48, 0.3],
    [0.3, 0.62, 0.24],
  ] as const;
  return pads.slice(0, 2 + ((c.note ?? 0) % 2)).flatMap(([px, py, s]): Box[] => [
    [x + px, y + py, h, s, s * 0.8, 0.06, side, top, undefined, BLATT],
    [x + px + s * 0.4, y + py + s * 0.3, h + 0.06, 0.05, 0.05, 0.01, K.dot, K.dot],
  ]);
}

/** Basaltkiesel: ein runder Kiesel (`note` 1: drei kleine), flach */
export function pebbleBoxes(c: Cell, x: number, y: number): Box[] {
  const h = c.h;
  const [side, top] = C.pebble;
  if (c.note === 1)
    return [
      [x + 0.22, y + 0.5, h, 0.16, 0.12, 0.06, side, top, undefined, STEIN],
      [x + 0.5, y + 0.36, h, 0.14, 0.12, 0.05, side, top, undefined, STEIN],
      [x + 0.6, y + 0.62, h, 0.18, 0.14, 0.07, side, top, undefined, STEIN],
    ];
  return [[x + 0.36, y + 0.4, h, 0.28, 0.22, 0.09, side, top, undefined, STEIN]];
}

/** Die Fülle je Deko-Art, sonst null */
export function fillBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  switch (c.deco) {
    case 'glutblume':
      return bloomBoxes(c, x, y);
    case 'bernstein':
      return amberBoxes(c, x, y);
    case 'dampfloch':
      return ventBoxes(c, x, y);
    case 'lavafarn':
      return fernBoxes(c, x, y);
    case 'lavamoos':
      return mossBoxes(c, x, y);
    case 'lavakiesel':
      return pebbleBoxes(c, x, y);
    default:
      return null;
  }
}

/** Für die Ansichten (Haken `drawDeco`) */
export const fillDeco: DrawDeco = (_world, c, x, y) => fillBoxes(c, x, y);

/* ---------- Dampf über den Dampflöchern ---------- */

/** Takt eines Wölkchens: alle `period` ms eins, es steigt `puff` ms lang */
export const VENT = { period: 6400, puff: 2400 } as const;

/** Wie weit das Wölkchen am Dampfloch (x, y) gerade ist (0 … 1), null: gerade keins; je Loch versetzt */
export function ventPuff(x: number, y: number, now: number): number | null {
  const phase = (now + (hash(96, x, y, 18) % VENT.period)) % VENT.period;
  return phase < VENT.puff ? phase / VENT.puff : null;
}

/** Kleines rundes weißes Wölkchen in Stufe `s` (1 … 3): zwei Polster, jede Stufe größer */
const PUFFS = new Map<number, readonly Part[]>();
export function puffParts(s: number): readonly Part[] {
  let parts = PUFFS.get(s);
  if (!parts) {
    const r = 0.1 + 0.05 * s;
    const { white, shade } = C.steam;
    parts = [
      [-r, -r * 0.8, 0, 2 * r, 1.6 * r, 0.6 * r, shade, white],
      [-r * 0.6, -r * 0.6, r * 0.6, 1.2 * r, 1.2 * r, 0.5 * r, white, white],
    ];
    PUFFS.set(s, parts);
  }
  return parts;
}

/** Die Dampflöcher dieser Welt (je Welt einmal gesucht) */
const vents = new WeakMap<World, readonly Point[]>();
export function ventsOf(world: World): readonly Point[] {
  let out = vents.get(world);
  if (!out) {
    const at = lavaField(world);
    out = at
      ? [...lavaPlan().values()].map((c) => at(c.u, c.o)).filter((p) => world.cell(...p).deco === 'dampfloch')
      : [];
    vents.set(world, out);
  }
  return out;
}

/**
 * Wölkchen über den Dampflöchern: steigen und wachsen; nicht bei reduzierter Bewegung, `calm` und in der Nacht (dann
 * schläft die Lava-Welt), nur solange die Figur in der Lava-Welt ist
 */
export function ventBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (at.reduced || at.calm || (at.night ?? 0) > 0.5 || !inLava(world, state)) return [];
  const out: RideBody[] = [];
  for (const [x, y] of ventsOf(world)) {
    const p = ventPuff(x, y, at.now);
    if (p === null) continue;
    const stage = Math.min(3, 1 + Math.floor(p * 3));
    out.push({
      id: `lava:dampf:${x},${y}`,
      key: `lava:dampf:${stage}`,
      x,
      y,
      z: world.cell(x, y).h + 0.3 + 0.9 * p,
      dir: 's',
      parts: puffParts(stage),
      foot: 0,
    });
  }
  return out;
}
