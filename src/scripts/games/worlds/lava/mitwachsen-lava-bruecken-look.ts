// Bild und Ton der Brückenschalter der Lava-Welt (Aufgabe 4, #96; Regeln in mitwachsen-lava-bruecken.ts), gleich für 2D
// und 3D – rein, ohne DOM und Three.js. Glutstein: runder Basalt, oben die Glut wie Honig; solange seine Brücke aus ist,
// glimmt sie gedämpft und der Sockel trägt einen Rand in Aktionsgold (hier kannst du etwas tun), danach leuchtet sie
// hell mit weichem Schein. Laternen: oben auf jedem Knubbel des Geländers, blass oder an (Quader aus
// mitwachsen-lava-look.ts); die Platten der Brücke bleiben immer dunkel. Gehen die Laternen an, laufen sie vom
// Brückenkopf zum anderen Ende: Körper decken die noch nicht erreichten mit einer blassen Kappe zu, an der Front blitzt
// ein kleiner Schein in Vanille (`lanternBodies`; bei reduzierter Bewegung gleich alle an). In 3D baut die Ansicht die
// Stücke neu, sobald eine Brücke angeht (`lavaBridgeStamp`).
// Töne in der C-Pentatonik, tief und warm: eine kleine Tonleiter beim Anschalten, je Platte ein Ton des Steinxylophons.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Brücken)

import type { Fine, Part } from '../../../../lib/games/front';
import { LAVA_COLORS as C } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { RUN, lavaLitOf, lavaSpansOf, lavaSweepsOf, lightsAt } from './mitwachsen-lava-bruecken';
import { LANTERN, knobBoxes } from './mitwachsen-lava-look';

const STEIN: Fine = {},
  SCHEIN: Fine = { halo: true };

/**
 * Glutstein (`lavaswitch`) auf dem Feld (x, y): breiter Basaltsockel, runder Bauch, oben die Glut; `lit`: seine Brücke
 * ist an (Glut hell, weicher Schein), sonst gedämpft mit goldenem Rand am Sockel
 */
export function switchBoxes(c: Cell, x: number, y: number, lit: boolean): Box[] {
  const h = c.h;
  const [side, top] = C.knob;
  const [es, et] = lit ? C.ember.awake : C.ember.sleep;
  const out: Box[] = [
    [x + 0.16, y + 0.18, h, 0.68, 0.64, 0.2, C.shade, side, undefined, STEIN],
    [x + 0.22, y + 0.24, h + 0.2, 0.56, 0.52, 0.16, side, top, undefined, STEIN],
    [x + 0.32, y + 0.34, h + 0.36, 0.36, 0.32, 0.1, es, et, undefined, lit ? SCHEIN : STEIN],
  ];
  if (!lit) {
    const g = [C.gold, C.gold] as const; // Rand oben am Sockel: hier kannst du etwas tun
    out.push(
      [x + 0.14, y + 0.8, h + 0.17, 0.72, 0.04, 0.05, ...g],
      [x + 0.14, y + 0.16, h + 0.17, 0.72, 0.04, 0.05, ...g],
      [x + 0.14, y + 0.2, h + 0.17, 0.04, 0.6, 0.05, ...g],
      [x + 0.82, y + 0.2, h + 0.17, 0.04, 0.6, 0.05, ...g],
    );
  }
  return out;
}

/** Ist die Brücke dieses Felds (`note`) nach dem Spielstand an? */
const litHere = (c: Pick<Cell, 'note'>, packs: Readonly<Record<string, unknown>>) =>
  c.note !== undefined && lavaLitOf(packs).has(c.note);

/** Glutstein und Knubbel für die Ansichten: an oder aus nach dem Spielstand (`at.packs`) */
export const bridgeDeco: DrawDeco = (_world, c, x, y, at) => {
  if (c.deco === 'lavaswitch') return switchBoxes(c, x, y, litHere(c, at.packs));
  return c.deco === 'lavaknob' ? knobBoxes(c, x, y, litHere(c, at.packs)) : null;
};

/** Was am Spielstand die Stücke der 3D-Ansicht ändert: welche Brücken an sind (Laternen an, Rand fort) */
export const lavaBridgeStamp = (packs: Readonly<Record<string, unknown>>): string =>
  `lavabruecken:${[...lavaLitOf(packs)].join('')}`;

/** Blasse Kappe über einer Laterne, die gleich angeht (Körper um die Mitte des Felds; schließt die Laterne ganz ein) */
const CAP_W = LANTERN.w + 0.04;
const CAP: Part[] = [
  [-CAP_W / 2, -CAP_W / 2, LANTERN.z - 0.01, CAP_W, CAP_W, LANTERN.h + 0.02, ...C.lantern.off, undefined, STEIN],
];
/** Schein in Vanille an der Front: die Laterne geht eben an */
const FLASH: Part[] = [
  [-0.09, -0.09, LANTERN.z + LANTERN.h + 0.06, 0.18, 0.18, 0.12, C.lantern.on[1], C.lantern.on[1], undefined, SCHEIN],
];
/** So viele Takte blitzt der Schein über einer Laterne, die eben angeht */
const FRONT = 2;

/**
 * Die Laternen einer Brücke gehen nacheinander an (`lavaSweepsOf`): Wen der Lauf noch nicht erreicht hat, deckt eine
 * blasse Kappe zu (die Stücke zeigen schon alle an), über der eben angegangenen blitzt ein Schein. Bei reduzierter
 * Bewegung nichts: gleich alle an
 */
export function lanternBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  const running = lavaSweepsOf(world, state.packs, state.tick);
  if (at.reduced || !running.size) return [];
  const out: RideBody[] = [];
  const all = lavaSpansOf(world);
  for (const [n, from] of running) {
    const since = state.tick - from + at.frac;
    for (const k of all[n]?.knobs ?? []) {
      const left = lightsAt(k) - since;
      const where = { id: `lava:laterne:${k.x},${k.y}`, x: k.x, y: k.y, z: k.h, dir: 's' as const, foot: 0 };
      if (left > 0) out.push({ ...where, key: 'lava:kappe', parts: CAP });
      else if (left > -FRONT) out.push({ ...where, key: 'lava:schein', parts: FLASH });
    }
  }
  return out;
}

/** Töne des Steinxylophons (C-Pentatonik, tief und warm): C4 D4 E4 G4 A4 */
export const XYLO = [261.63, 293.66, 329.63, 392, 440];
/** Die Laternen gehen an: die Tonleiter hinauf, so schnell wie der Lauf, am Ende ein warmer Klang (C3 und G3) */
export const glowScore = (): Scored[] => [
  ...XYLO.map((f, i): Scored => [f, 0.2, 'triangle', 0.05, 1, (i * RUN) / (XYLO.length - 1) / 10]),
  [130.81, 0.6, 'sine', 0.05, 1, RUN / 10 + 0.1],
  [196, 0.6, 'sine', 0.035, 1, RUN / 10 + 0.1],
];
/** Eine Platte klingt beim Betreten: kurzer, warmer Schlag wie Stein, darunter leise die Oktave tiefer */
export const xyloScore = (n: number): Scored[] => {
  const f = XYLO[Math.max(0, Math.min(XYLO.length - 1, n))]!;
  return [
    [f, 0.14, 'triangle', 0.05, 1, 0],
    [f / 2, 0.18, 'sine', 0.025, 1, 0.01],
  ];
};
