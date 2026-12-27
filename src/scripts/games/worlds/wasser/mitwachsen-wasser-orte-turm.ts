// Der Leuchtturm der Wasserwelt als Körper (#235 W6, Regeln in mitwachsen-wasser-orte.ts), gleich für 2D und 3D – rein,
// ohne DOM und Three.js: auf seinem Sockel (Deko, mitwachsen-wasser-look.ts) ein weißer Schaft in Lagen mit Bändern in
// Meertürkis, Umgang mit Geländer, Laterne, Schieferdach; Wegzeichen (`landmark`, über dem Nebel), durchscheinend, wenn
// die Figur dicht hinter ihm steht. Die Lampe leuchtet am Abend warmweiß (wie die Laterne des Muschelboots), nie in
// Aktionsgold. Antwortet er, dreht sich ein Lichtstrahl einmal langsam um die Lampe, und eine Möwe gleitet herbei,
// landet auf dem Geländer und fliegt am Ende wieder auf. Still.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Orte)

import { WASSER_SPECIES } from '../../../../data/games/mitwachsen-wasser';
import { WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { WASSER_FINE_MODELS } from '../../../../data/games/worlds/wasser/mitwachsen-wasser-models';
import type { Dir, Part } from '../../../../lib/games/front';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { PLINTH } from './mitwachsen-wasser-look';
import type { Answer, Orte } from './mitwachsen-wasser-orte';
import { cube, ease, model, scaled, still } from './mitwachsen-wasser-orte-kit';

/* ---------- Leuchtturm ---------- */

/** Höhe des Umgangs über dem Sockel; Mitte der Lampe darüber */
export const GALLERY = 3.4;
export const LAMP_Z = GALLERY + 0.4;
/** Ab so viel Abend (`RideAt.evening`, 0 … 1) leuchtet die Lampe (wie die Laterne des Muschelboots) */
export const DUSK = 0.5;
/** Halbe Breite des Schafts unten; je Lage etwas schmaler */
const SHAFT = 0.8;
const TIERS = 5;
const TIER_H = (GALLERY - 0.3) / TIERS;

/** Der Leuchtturm ohne Lampe: Fuß, Schaft in Lagen mit Bändern, Tür und Fenster, Umgang mit Geländer, Laterne, Dach */
export function towerParts(): Part[] {
  const out: Part[] = [[-1.0, -1.0, 0, 2.0, 2.0, 0.3, C.sockel[0], C.sockel[1]]];
  for (let i = 0; i < TIERS; i++) {
    const hw = SHAFT - 0.05 * i;
    const [side, top] = i % 2 ? C.turmBand : C.turm;
    out.push([-hw, -hw, 0.3 + i * TIER_H, 2 * hw, 2 * hw, TIER_H, side, top]);
  }
  const top = SHAFT - 0.05 * (TIERS - 1); // halbe Breite der obersten Lage
  out.push(cube(-0.17, SHAFT, 0.3, 0.34, 0.012, 0.56, C.turmTuer)); // Tür zur Kamera
  out.push(cube(-0.08, SHAFT - 0.1, 1.5, 0.16, 0.012, 0.26, C.turmFenster)); // Fenster
  out.push(cube(-0.08, SHAFT - 0.15, 2.5, 0.16, 0.012, 0.26, C.turmFenster));
  const [us, ut] = C.umgang;
  const g = top + 0.3; // halbe Breite des Umgangs
  out.push([-g, -g, GALLERY, 2 * g, 2 * g, 0.1, us, ut]); // Umgang
  for (const [f, r] of [
    [-g, -g],
    [g - 0.06, -g],
    [-g, g - 0.06],
    [g - 0.06, g - 0.06],
  ] as const)
    out.push(cube(f, r, GALLERY + 0.1, 0.06, 0.06, 0.28, us)); // Pfosten des Geländers
  out.push(cube(-g, g - 0.05, GALLERY + 0.34, 2 * g, 0.05, 0.05, ut)); // Geländer vorn, hinten, links, rechts
  out.push(cube(-g, -g, GALLERY + 0.34, 2 * g, 0.05, 0.05, ut));
  out.push(cube(-g, -g, GALLERY + 0.34, 0.05, 2 * g, 0.05, ut));
  out.push(cube(g - 0.05, -g, GALLERY + 0.34, 0.05, 2 * g, 0.05, ut));
  const l = 0.42; // halbe Breite der Laterne
  for (const [f, r] of [
    [-l, -l],
    [l - 0.07, -l],
    [-l, l - 0.07],
    [l - 0.07, l - 0.07],
  ] as const)
    out.push(cube(f, r, GALLERY + 0.1, 0.07, 0.07, 0.62, us)); // Streben der Laterne
  const [gs, gt] = C.glas;
  out.push([-l + 0.02, -l, GALLERY + 0.1, 2 * l - 0.04, 0.02, 0.62, gs, gt]); // Glas hinten und an den Seiten
  out.push([-l, -l + 0.02, GALLERY + 0.1, 0.02, 2 * l - 0.04, 0.62, gs, gt]);
  out.push([l - 0.02, -l + 0.02, GALLERY + 0.1, 0.02, 2 * l - 0.04, 0.62, gs, gt]);
  const [ds, dt] = C.dach;
  out.push([-0.54, -0.54, GALLERY + 0.72, 1.08, 1.08, 0.12, ds, dt]); // Dach in Stufen
  out.push([-0.38, -0.38, GALLERY + 0.84, 0.76, 0.76, 0.12, ds, dt]);
  out.push([-0.22, -0.22, GALLERY + 0.96, 0.44, 0.44, 0.12, ds, dt]);
  out.push(cube(-0.06, -0.06, GALLERY + 1.08, 0.12, 0.12, 0.14, us)); // Spitze
  return out;
}

/**
 * Die Lampe in der Laterne: warmweiß und leuchtend, wenn sie an ist, sonst blass. An wirft sie Licht auf den Umgang
 * (ein heller Rand rings um die Laterne), so sieht man sie auch von oben, wo das Dach die Lampe verdeckt
 */
const lampParts = (on: boolean): Part[] => {
  const lamp: Part = [
    -0.2,
    -0.2,
    LAMP_Z - 0.2,
    0.4,
    0.4,
    0.4,
    on ? C.licht : C.lampeAus[0],
    on ? C.licht : C.lampeAus[1],
    undefined,
    on ? { halo: true } : {},
  ];
  if (!on) return [lamp];
  const [i, o] = [0.44, 0.72]; // innen an der Laterne, außen am Geländer
  const z = GALLERY + 0.1;
  return [
    lamp,
    cube(-o, -o, z, 2 * o, o - i, 0.012, C.licht),
    cube(-o, i, z, 2 * o, o - i, 0.012, C.licht),
    cube(-o, -i, z, o - i, 2 * i, 0.012, C.licht),
    cube(i, -i, z, o - i, 2 * i, 0.012, C.licht),
  ];
};

/** So viele Stellungen hat der Lichtstrahl in einer Runde */
export const BEAM_STEPS = 32;
/** Lichtwürfel des Strahls: so viele, so weit auseinander (Blöcke), der innerste so groß, jeder weitere kleiner */
export const BEAM_CUBES = 7;
const BEAM_GAP = 0.5;
const BEAM_SIZE = 0.3;
/**
 * Der Lichtstrahl in Stellung `i`: Lichtwürfel vom Glas aus weit über den Umgang hinaus nach außen, kleiner werdend,
 * warmweiß mit Leuchten (`halo`), so hebt er sich auch vom hellen Rand der Lampe ab; nie Aktionsgold
 */
const beamParts = (i: number): Part[] => {
  const a = (i / BEAM_STEPS) * Math.PI * 2;
  return Array.from({ length: BEAM_CUBES }, (_, k) => {
    const d = 0.6 + BEAM_GAP * k;
    const s = BEAM_SIZE - 0.025 * k;
    const [f, r] = [Math.cos(a) * d - s / 2, Math.sin(a) * d - s / 2];
    return [f, r, LAMP_Z - s / 2, s, s, s, C.licht, C.licht, undefined, { halo: true }];
  });
};

/** Die Möwe, die auf dem Geländer landet: das Modell der Art, verkleinert */
const gullParts = () => model('moewe', () => scaled(WASSER_FINE_MODELS.moewe, 0.55 * WASSER_SPECIES.moewe.scale));

/**
 * Wird der Leuchtturm durchscheinend? Nur wenn er im Bild vor der Figur steht: Sie ist hinter ihm (weiter oben im Bild,
 * höchstens `SHEER_ROWS` Reihen) und quer nicht weiter als zwei Felder
 */
export const SHEER_ROWS = 6;
export const towerSheer = (px: number, py: number, x: number, y: number) =>
  py < y && y - py <= SHEER_ROWS && Math.abs(px - x) <= 2;

/** Lage der Möwe während der Antwort (0 … 1): gleitet herbei, sitzt auf dem Geländer, fliegt am Ende auf */
export function gullAt(p: number): { dx: number; dy: number; dz: number } {
  const seat = { dx: 0.7, dy: 0.2, dz: GALLERY + 0.4 };
  const from = { dx: 2.6, dy: -1.2, dz: GALLERY + 2 };
  const off = { dx: -2.4, dy: -1.6, dz: GALLERY + 2.4 };
  const lerp = (a: typeof seat, b: typeof seat, t: number) => ({
    dx: a.dx + (b.dx - a.dx) * t,
    dy: a.dy + (b.dy - a.dy) * t,
    dz: a.dz + (b.dz - a.dz) * t,
  });
  if (p < 0.35) return lerp(from, seat, ease(p / 0.35));
  if (p < 0.86) return seat;
  return lerp(seat, off, ease((p - 0.86) / 0.14));
}

/** Leuchtturm, Lampe, Lichtstrahl und Möwe */
export function towerBodies(state: State, world: World, o: Orte, at: RideAt, answers: readonly Answer[]): RideBody[] {
  const [x, y] = o.tower;
  const z = world.cell(x, y).h + PLINTH;
  const sheer = towerSheer(state.player.x, state.player.y, x, y);
  const spot = { x, y, z, dir: 'e' as Dir, foot: 0, landmark: true as const, ...(sheer && { sheer: true as const }) };
  const a = answers.find((e) => e.what === 'leuchtturm');
  const dusk = (at.evening ?? 0) >= DUSK && at.lit;
  const on = dusk || !!a;
  const out: RideBody[] = [
    { id: 'wasser:leuchtturm', key: 'wasser:leuchtturm', ...spot, parts: model('turm', towerParts) },
    {
      id: 'wasser:lampe',
      key: `wasser:lampe:${+on}`,
      ...spot,
      parts: model(`lampe:${+on}`, () => lampParts(on)),
      ...(on && { glow: true as const }),
    },
  ];
  if (!a) return out;
  const p = a.p;
  if (p < 0.8) {
    const i = still(at) ? BEAM_STEPS / 4 : Math.floor((p / 0.8) * BEAM_STEPS) % BEAM_STEPS;
    out.push({
      id: 'wasser:strahl',
      key: `wasser:strahl:${i}`,
      ...spot,
      sheer: true,
      glow: true,
      parts: model(`strahl:${i}`, () => beamParts(i)),
    });
  }
  const g = gullAt(still(at) ? 0.5 : p);
  out.push({
    id: 'wasser:moewe',
    key: 'wasser:moewe',
    x: x + g.dx,
    y: y + g.dy,
    z: z + g.dz,
    dir: g.dz > GALLERY + 0.5 && p >= 0.86 ? 'n' : 'w',
    parts: gullParts(),
    foot: 0,
    aloft: true,
    landmark: true,
  });
  return out;
}
