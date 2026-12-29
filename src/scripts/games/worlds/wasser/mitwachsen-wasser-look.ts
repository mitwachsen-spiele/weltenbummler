// Aussehen der Dinge der Wasserwelt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). W1
// (Grundriss, #235): nur Platzhalter, damit man den Grundriss sieht: die Stege und die Plankenbrücke als Bretter quer
// zur Laufrichtung knapp über dem Wasser. Seit W6 auf den Fußfeldern des Leuchtturms sein Sockel aus hellem Stein (den
// Turm selbst zeichnet mitwachsen-wasser-orte-bild.ts als Körper, so sieht man ihn von weitem).
// Strand, Wiese und Wasser zeichnet der Kern wie überall (Atlas); das Riff am Rand seit W2 in
// mitwachsen-wasser-riff-look.ts. Jedes Ding bleibt in seinem Feld; nichts ist golden (Gold nur für Aktion). Rein (ohne
// DOM und Three.js), Teil des Welt-Pakets der Wasserwelt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“)

import type { Fine } from '../../../../lib/games/front';
import { GAME_COLORS } from '../../../../data/games/mitwachsen';
import { ARCH, ARCH_EDGE, RUN_X, WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { WATER_TOP } from '../../mitwachsen-world';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';

const STEIN: Fine = {};

/**
 * Planken eines Stegs oder der Brücke: zwei flache Bretter mit Fuge auf der Höhe des Landes (das Feld ist begehbar), quer
 * zur Laufrichtung: Läuft man längs x (`RUN_X` in `note`), liegen sie längs y
 */
function plankBoxes(c: Cell, x: number, y: number): Box[] {
  return (c.note ?? 0) & ARCH ? [archWater(x, y), ...archCover(c, x, y)] : boards(c, x, y);
}

/** Die zwei Bretter auf einem Feld der Planken */
function boards(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.planks;
  if ((c.note ?? 0) & RUN_X)
    return [
      [x + 0.04, y, c.h, 0.44, 1, 0.08, side, top, undefined, STEIN],
      [x + 0.52, y, c.h, 0.44, 1, 0.08, side, top, undefined, STEIN],
    ];
  return [
    [x, y + 0.04, c.h, 1, 0.44, 0.08, side, top, undefined, STEIN],
    [x, y + 0.52, c.h, 1, 0.44, 0.08, side, top, undefined, STEIN],
  ];
}

/**
 * Dicke des Bogens der Brücke unter den Planken (#336 R3a). Dünn genug, dass der Kopf des Kinds im Tretboot darunter
 * Luft hat (Test in mitwachsen-tretboot.test.ts)
 */
export const ARCH_DECK = 0.1;
/** Dicke der Stufe aus Holz an den Enden des Bogens: so dünn, dass das Kind im Boot sie nie streift (Test) */
export const ARCH_RISER = 0.02;

/** Unter dem Bogen der Plankenbrücke (#336 R3a): das Wasser bis zur Wasserlinie (das Feld hat keine Säule) */
const archWater = (x: number, y: number): Box => [x, y, 0, 1, 1, WATER_TOP, GAME_COLORS.water, GAME_COLORS.water];

/**
 * Der Bogen der Plankenbrücke (#336 R3a, `ARCH` in `note`) über dem Wasser: eine Stufe höher als die Brücke, darunter
 * Wasser (das Feld hat keine Säule, `swell` 0), so fährt das Tretboot hindurch. Eine dünne Platte aus Holz, darauf die
 * Bretter wie überall; an den Enden zur tieferen Brücke (`ARCH_EDGE`) die Stufe als Wand aus Holz von den tieferen
 * Planken bis unter die Platte, so liest sich der Bogen als Buckel der Brücke, nicht als Lücke. In 2D zeichnet das
 * Tretboot diese Quader noch einmal über sich, wenn es darunter ist (`RideBody.cover`)
 */
export function archCover(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.planks;
  const z0 = c.h - 1 + 0.08; // Oberkante der tieferen Planken
  const h = c.h - ARCH_DECK - z0;
  const t = ARCH_RISER;
  const note = c.note ?? 0;
  const out: Box[] = [[x, y, c.h - ARCH_DECK, 1, 1, ARCH_DECK, side, side, undefined, STEIN]];
  if (note & ARCH_EDGE.n) out.push([x, y, z0, 1, t, h, side, top, undefined, STEIN]);
  if (note & ARCH_EDGE.s) out.push([x, y + 1 - t, z0, 1, t, h, side, top, undefined, STEIN]);
  if (note & ARCH_EDGE.w) out.push([x, y, z0, t, 1, h, side, top, undefined, STEIN]);
  if (note & ARCH_EDGE.e) out.push([x + 1 - t, y, z0, t, 1, h, side, top, undefined, STEIN]);
  return [...out, ...boards(c, x, y)];
}

/** Höhe des Sockels des Leuchtturms über dem Land (dort steht der Turm, mitwachsen-wasser-orte-bild.ts) */
export const PLINTH = 0.3;

/** Fußfeld des Leuchtturms (W6): ein Sockel aus hellem Stein in zwei Lagen, die obere etwas eingerückt */
function towerBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.sockel;
  return [
    [x, y, c.h, 1, 1, PLINTH - 0.1, side, top, undefined, STEIN],
    [x + 0.04, y + 0.04, c.h + PLINTH - 0.1, 0.92, 0.92, 0.1, side, top, undefined, STEIN],
  ];
}

const LOOKS: Partial<Record<Deco, (c: Cell, x: number, y: number) => Box[]>> = {
  steg: plankBoxes,
  planke: plankBoxes,
  leuchtturm: towerBoxes,
};

/** Die Deko-Arten, die nur die Wasserwelt zeichnet */
export const WASSER_DECOS = Object.keys(LOOKS) as Deco[];

/** Dinge der Wasserwelt je Deko-Art, sonst null */
export function wasserBoxes(c: Cell, x: number, y: number): readonly Box[] | null {
  return (c.deco && LOOKS[c.deco]?.(c, x, y)) || null;
}
