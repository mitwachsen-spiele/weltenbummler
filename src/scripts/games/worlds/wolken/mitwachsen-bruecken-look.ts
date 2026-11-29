// Bild und Ton der Brückenschalter und Regenbogenbrücken (#34, mitwachsen-bruecken.ts), gleich für 2D und 3D – rein, ohne
// DOM und Three.js. Schalter: ein kleiner Regenbogen-Kristall (sechs Scheiben in den Bändern von `RAINBOW_SOFT`, kein
// Rot) auf einem Wolkensockel; solange seine Brücke aus ist, ist der Kristall blass und der Sockel trägt einen goldenen
// Rand (Aktionsgold: hier kannst du etwas tun), danach leuchtet er bunt mit einem weichen Glanz in Vanille. Blasse
// Brücke: ein heller Schleier über jedem Feld in der blassen Farbe seines Bands (über den Haken `rails`, in 3D bei jeder
// angeschalteten Brücke neu gebaut, `bridgeStamp`). Geht sie an, läuft der Regenbogen Band für Band über sie: Körper
// decken die noch blassen Felder zu, an der Front glitzert es (`sweepBodies`; bei reduzierter Bewegung gleich ganz an).
// Töne in der C-Pentatonik: die Tonleiter beim Anschalten, je Farbstreifen ein Glockenton.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Brückenschalter)

import type { Fine, Part } from '../../../../lib/games/front';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { SADDLE_GOLD } from '../../../../data/games/worlds/wolken/mitwachsen-drache-model';
import { WOLKEN_COLORS as C } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco, DrawRails } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { reachedAt, spansOf, sweepsOf, SWEEP } from './mitwachsen-bruecken';
import { litOf } from './mitwachsen-wolken-save';

const WOLKE: Fine = { skin: 'schnee' },
  KRISTALL: Fine = { skin: 'eisblock' },
  GLANZ: Fine = { halo: true };

/** Eine Farbe zu `t` (0 … 1) in Weiß gemischt */
const pale = (hex: string, t: number) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `#${c
    .map((v) =>
      Math.round(v + (255 - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};
/** Blasse Bänder: Schleier der Brücke (Seite, oben) und der Kristall des Schalters, solange aus */
export const PALE = RAINBOW_SOFT.map((c) => [pale(c, 0.55), pale(c, 0.68)] as const);
/** Glanz an der Spitze des angeschalteten Kristalls und an der Front des laufenden Regenbogens (weich, kein Gold) */
export const SHINE = '#fff6c2';
/** Höhe des Schleiers über dem Boden der Brücke */
const VEIL = 0.03;

/**
 * Brückenschalter (`rainbowswitch`): Wolkensockel, darauf der Kristall aus sechs Scheiben (unten Violett, oben Rosa);
 * `lit`: seine Brücke ist an (bunt, Glanz), sonst blass mit goldenem Rand am Sockel
 */
export function switchBoxes(c: Cell, x: number, y: number, lit: boolean): Box[] {
  const h = c.h;
  const out: Box[] = [
    [x + 0.16, y + 0.24, h, 0.68, 0.56, 0.2, ...C.cloud, undefined, WOLKE],
    [x + 0.24, y + 0.3, h + 0.2, 0.52, 0.44, 0.08, ...C.cloud, undefined, WOLKE],
  ];
  const slab = 0.07;
  [...RAINBOW_SOFT].reverse().forEach((color, i) => {
    const band = RAINBOW_SOFT.length - 1 - i;
    const [side, top] = lit ? [color, color] : PALE[band]!;
    const w = 0.26 - Math.abs(i - 2.5) * 0.02; // in der Mitte am breitesten: ein Kristall
    out.push([x + 0.5 - w / 2, y + 0.42, h + 0.28 + i * slab, w, 0.16, slab, side, top, undefined, KRISTALL]);
  });
  const tip = h + 0.28 + RAINBOW_SOFT.length * slab;
  if (lit) out.push([x + 0.45, y + 0.46, tip, 0.1, 0.08, 0.08, SHINE, SHINE, undefined, GLANZ]);
  else {
    const g = [SADDLE_GOLD, SADDLE_GOLD] as const; // Rand oben am Sockel: hier kannst du etwas tun
    out.push(
      [x + 0.14, y + 0.78, h + 0.17, 0.72, 0.04, 0.05, ...g],
      [x + 0.14, y + 0.22, h + 0.17, 0.72, 0.04, 0.05, ...g],
      [x + 0.14, y + 0.26, h + 0.17, 0.04, 0.52, 0.05, ...g],
      [x + 0.82, y + 0.26, h + 0.17, 0.04, 0.52, 0.05, ...g],
    );
  }
  return out;
}

/** Schalter für die Ansichten: an oder aus nach dem Spielstand (`at.packs`) */
export const switchDeco: DrawDeco = (_world, c, x, y, at) =>
  switchBoxes(c, x, y, c.note !== undefined && litOf(at.packs).has(c.note));

/** Der Schleier eines Felds im Band `band` (Körper: um die Mitte, sonst ab der Ecke des Felds) */
const veilPart = (band: number): Part => {
  const [side, top] = PALE[band] ?? PALE[0]!;
  return [-0.5, -0.5, 0, 1, 1, VEIL, side, top];
};

/** Blasse Brücke: über jedem Feld einer Brücke, deren Schalter aus ist, der Schleier in der blassen Farbe seines Bands */
export const veilBoxes: DrawRails = (c, x, y, at) => {
  const band = c.ground === 'rainbow' ? (RAINBOW_SOFT as readonly string[]).indexOf(c.color ?? '') : -1;
  if (band < 0 || c.note === undefined || litOf(at.packs).has(c.note)) return null;
  const [side, top] = PALE[band]!;
  return [[x, y, c.h, 1, 1, VEIL, side, top]];
};

/** Was am Spielstand die Stücke der 3D-Ansicht ändert: welche Brücken an sind (Schleier fort, Rand fort) */
export const bridgeStamp = (packs: Readonly<Record<string, unknown>>): string =>
  `bruecken:${[...litOf(packs)].join('')}`;

const VEILS = RAINBOW_SOFT.map((_, b) => [veilPart(b)]);
const SPARK: Part[] = [[-0.08, -0.08, 0.08, 0.16, 0.16, 0.16, SHINE, SHINE, undefined, GLANZ]];
/** So viele Takte glitzert die Front des Regenbogens auf einem Feld */
const FRONT = 1.5;

/**
 * Der Regenbogen läuft über eine Brücke, die gerade angeht (`sweepsOf`): Felder, die er noch nicht erreicht hat, bleiben
 * blass (Körper über dem Boden, denn der Schleier der Stücke ist schon fort), an der Front glitzert es. Bei reduzierter
 * Bewegung nichts: Die Brücke ist gleich ganz an
 */
export function sweepBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const running = sweepsOf(world, state.packs, state.tick);
  if (at.reduced || !running.size) return [];
  const out: RideBody[] = [];
  const all = spansOf(world);
  for (const [n, from] of running) {
    const since = state.tick - from + at.frac;
    for (const sp of all[n] ?? []) {
      const left = reachedAt(sp) - since;
      const id = `wolken:bruecke:${sp.x},${sp.y}`;
      const where = { x: sp.x, y: sp.y, z: sp.h, dir: 's' as const, foot: 0 };
      if (left > 0) out.push({ ...where, id, key: `wolken:schleier:${sp.band}`, parts: VEILS[sp.band]! });
      else if (left > -FRONT) out.push({ ...where, id, key: 'wolken:glanz', parts: SPARK });
    }
  }
  return out;
}

/** Töne der Bänder 0 … 5: C5 D5 E5 G5 A5 C6 */
const BELLS = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
/** Die Brücke geht an: die Tonleiter hinauf, ein Ton je Band, so schnell wie der Regenbogen; am Ende ein heller Klang */
export const scaleScore = (): Scored[] => [
  ...BELLS.map((f, i): Scored => [f, 0.22, 'sine', 0.06, 1, (i * SWEEP.band) / 10]),
  [BELLS[5]! * 2, 0.4, 'sine', 0.03, 1, ((BELLS.length - 1) * SWEEP.band + SWEEP.run) / 10],
];
/** Ein Farbstreifen klingt beim Betreten: sein Glockenton, weich, mit leisem Oberton */
export const stripeScore = (band: number): Scored[] => {
  const f = BELLS[Math.max(0, Math.min(BELLS.length - 1, band))]!;
  return [
    [f, 0.16, 'sine', 0.045, 1, 0],
    [f * 2, 0.2, 'sine', 0.015, 1, 0.02],
  ];
};
