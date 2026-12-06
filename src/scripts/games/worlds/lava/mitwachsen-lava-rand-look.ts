// Aussehen von Rand und Wegen der Lava-Welt (#125 Aufgabe 2 „Krater mit See, Rand und Wegen“), gleich für 2D und 3D: die
// Dampfbank ganz außen am Rand (warmweiße, feste Dampfwolken auf dunklem Grund, je Feld etwas anders hoch, `bankBoxes`),
// die hohen Wegzeichen je Gegend (unten ein Sockel als Ding des Felds, darüber das hohe Zeichen als Körper, den das Bild
// auch über dem Nebel zeigt: `markBodies` mit `landmark`) und die stumme Glutpfütze im Hof des Betts mit ihrer kleinen
// Fontäne (`fountainBodies`: ab und zu hüpft ein Tropfen Honig hoch und fällt zurück, ohne Ton und ohne Licht auf dem
// Boden; bei reduzierter Bewegung nie). Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Lava-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Krater, Rand und Wege“)

import type { Fine, Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { LAVA, LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { fieldsOf, inLava } from './mitwachsen-lava-wetter';

const STEIN: Fine = {};
const WATTE: Fine = {};
/** Weicher Schein um die Spitze der höchsten Säule (wie die Laternen; der Boden leuchtet nie) */
const SCHEIN: Fine = { halo: true };

/**
 * Dampfbank auf dem Feld (x, y): ein breiter Bausch über dem ganzen Feld, darauf ein kleinerer und obenauf ein Wölkchen,
 * je Feld fest etwas anders hoch (1,2 bis 2 Blöcke): eine weiche, geschlossene Wand aus warmweißem Dampf, die sagt „hier
 * ist die Welt zu Ende“. Nie Grau, nie Rauch
 */
export function bankBoxes(x: number, y: number): Box[] {
  const n = hash(125, x, y, 11);
  const [side, top] = C.bank;
  const low = 0.7 + (n % 4) * 0.1;
  const mid = 0.35 + ((n >>> 3) % 3) * 0.1;
  const dx = ((n >>> 6) % 3) * 0.06;
  return [
    [x, y, 0, 1, 1, low, side, top, undefined, WATTE],
    [x + 0.1 + dx, y + 0.12, low, 0.72, 0.7, mid, side, top, undefined, WATTE],
    [x + 0.3 - dx, y + 0.3, low + mid, 0.4, 0.38, 0.2, top, top, undefined, WATTE],
  ];
}

/** Sockel eines Wegzeichens: breiter, flacher Basaltstein (darüber steht das hohe Zeichen als Körper, `markParts`) */
export function plinthBoxes(c: Cell, x: number, y: number): Box[] {
  return [[x + 0.14, y + 0.14, c.h, 0.72, 0.72, 0.22, C.basalt[0], C.basalt[1], undefined, STEIN]];
}

/** So hoch über dem Boden reicht ein Wegzeichen (Blöcke): man sieht es über die Dinge ringsum hinweg */
export const MARK_TALL = 3;

/**
 * Das hohe Zeichen über dem Sockel, je Art (`note`, die Stelle in `LAVA.marks`): 0 im Dampftal ein schlanker Dampfstein
 * aus Basalt mit einem weißen Wölkchen obenauf, 1 im Säulenfeld die höchste Basaltsäule mit einer Spitze in Vanille
 * (weicher Schein, keine Flamme), 2 im Farnhain ein großer Farn mit Wedeln in Oliv. Mitte des Felds bei (0, 0)
 */
export function markParts(note: number): readonly Part[] {
  const z = 0.22;
  if (note === 1) {
    const [side, top] = C.column;
    return [
      [-0.26, -0.22, z, 0.52, 0.44, MARK_TALL - 0.3, side, top, undefined, STEIN],
      [-0.22, -0.26, z, 0.44, 0.52, MARK_TALL - 0.3, side, top, undefined, STEIN],
      [-0.14, -0.14, z + MARK_TALL - 0.3, 0.28, 0.28, 0.24, C.tip, C.tip, undefined, SCHEIN],
    ];
  }
  if (note === 2) {
    const [stem, frond] = C.frond;
    return [
      [-0.08, -0.08, z, 0.16, 0.16, MARK_TALL - 0.8, stem, stem],
      [-0.5, -0.12, z + MARK_TALL - 1.1, 1, 0.24, 0.18, frond, frond],
      [-0.12, -0.5, z + MARK_TALL - 0.95, 0.24, 1, 0.18, frond, frond],
      [-0.34, -0.34, z + MARK_TALL - 0.8, 0.68, 0.68, 0.22, frond, frond],
      [-0.16, -0.16, z + MARK_TALL - 0.6, 0.32, 0.32, 0.3, frond, frond],
    ];
  }
  const [side, top] = C.basalt;
  const steam = C.steam.white;
  return [
    [-0.22, -0.22, z, 0.44, 0.44, MARK_TALL - 0.9, side, top, undefined, STEIN],
    [-0.16, -0.16, z + MARK_TALL - 0.9, 0.32, 0.32, 0.2, side, top, undefined, STEIN],
    [-0.34, -0.3, z + MARK_TALL - 0.6, 0.68, 0.6, 0.3, steam, steam],
    [-0.2, -0.18, z + MARK_TALL - 0.3, 0.4, 0.36, 0.22, steam, steam],
  ];
}

/** Dinge von Rand und Wegen für die Ansichten (Haken `drawDeco`): Dampfbank und der Sockel eines Wegzeichens */
export const randDeco: DrawDeco = (_world, c, x, y) =>
  c.deco === 'dampfbank' ? bankBoxes(x, y) : c.deco === 'wegzeichen' ? plinthBoxes(c, x, y) : null;

/**
 * Die hohen Wegzeichen als Körper (in der Lava-Welt): im Bild auch über dem Nebel gezeichnet (`landmark`), so findet das
 * Kind seine Richtung auch dort, wo es noch nicht war
 */
export function markBodies(state: State, world: World): RideBody[] {
  if (!inLava(world, state)) return [];
  return fieldsOf(world, LAVA.marks).flatMap(([x, y], i): RideBody[] => {
    const c = world.cell(x, y);
    if (c.deco !== 'wegzeichen') return [];
    const note = c.note ?? i;
    return [
      {
        id: `lava:wegzeichen:${i}`,
        key: `lava:wegzeichen:${note}`,
        x,
        y,
        z: c.h,
        dir: 's',
        parts: markParts(note),
        foot: 0,
        landmark: true,
      },
    ];
  });
}

/**
 * So oft hüpft die kleine Fontäne der Glutpfütze (ms), so lange dauert ein Hüpfer; je Runde hüpfen drei Tropfen
 * nacheinander, je `step` ms später (#125 Aufgabe 4, Fontänenhof: drei kleine Hüpfer statt einem)
 */
export const FOUNTAIN = { every: 7000, hop: 1400, step: 600 } as const;

/**
 * Höhe des Tropfens der kleinen Fontäne zur Zeit `now` (ms; 0 … 1, ein Bogen hinauf und zurück), null: gerade keiner.
 * Ruhig und selten, nie im Takt mit etwas anderem
 */
export function fountainLift(now: number): number | null {
  const t = ((now % FOUNTAIN.every) + FOUNTAIN.every) % FOUNTAIN.every;
  if (t >= FOUNTAIN.hop) return null;
  const p = t / FOUNTAIN.hop;
  return 4 * p * (1 - p);
}

/** Tropfen der Fontäne: ein Würfelchen Honig mit hellem Glanz obenauf, darunter ein kurzer Strahl (ohne Licht) */
const DROPS = new Map<number, readonly Part[]>();
export function dropParts(stage: number): readonly Part[] {
  let parts = DROPS.get(stage);
  if (!parts) {
    const z = 0.15 + stage * 0.12;
    const { yellow, glint, orange } = C.glut;
    DROPS.set(
      stage,
      (parts = [
        [-0.05, -0.05, 0, 0.1, 0.1, z, orange, yellow],
        [-0.09, -0.09, z, 0.18, 0.18, 0.16, yellow, glint],
      ]),
    );
  }
  return parts;
}

/** Wo die drei Tropfen in der Pfütze (2 × 2 Felder) aufsteigen, von ihrer Mitte aus */
export const PUDDLE_DROPS = [
  [-0.4, -0.3],
  [0.35, -0.2],
  [-0.05, 0.4],
] as const;

/** Höhen der drei Tropfen zur Zeit `now` (je 0 … 1 oder null), nacheinander je `FOUNTAIN.step` ms später */
export const puddleLifts = (now: number) => PUDDLE_DROPS.map((_, i) => fountainLift(now - i * FOUNTAIN.step));

/**
 * Die kleine Fontäne in der Glutpfütze am Kachelofen-Bett (#125 Aufgabe 2, Bett-Tor C; seit Aufgabe 4 drei kleine
 * Hüpfer nacheinander): stumm, ohne Licht auf dem Boden; bei reduzierter Bewegung, bei „Kamera bewegen: aus“ und nachts
 * im Schlaf nie
 */
export function fountainBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (at.reduced || at.calm || state.sleeping || !inLava(world, state)) return [];
  const bed = world.homes.lava?.bed;
  if (!bed) return [];
  const [[dx, dy] = [0, 0]] = LAVA.yard.puddle;
  const [x, y] = [bed[0] + dx + 0.5, bed[1] + dy + 0.5]; // Mitte der Pfütze (2 × 2 Felder)
  if (world.cell(Math.floor(x), Math.floor(y)).ground !== 'lava') return [];
  return puddleLifts(at.now).flatMap((lift, i): RideBody[] => {
    const [ox, oy] = PUDDLE_DROPS[i] ?? [0, 0];
    if (lift === null) return [];
    const stage = Math.round(lift * 3); // kleine Hüpfer: höchstens Stufe 3 von 4
    return [
      {
        id: `lava:fontaene:${i}`,
        key: `lava:fontaene:${stage}`,
        x: x + ox,
        y: y + oy,
        z: 0,
        dir: 's',
        parts: dropParts(stage),
        foot: 0,
      },
    ];
  });
}
