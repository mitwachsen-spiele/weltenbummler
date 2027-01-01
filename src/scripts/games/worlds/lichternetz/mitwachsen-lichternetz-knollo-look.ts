// Das Lichternetz von innen – Bild der Knollos (#255 X7c), gleich für 2D und 3D – rein, ohne DOM und Three.js. Hub-Seite
// „Pilzwelt öffnen“, Teil H, Wesen: „Knollos: runde, braune Knollen-Wesen. Sie dösen in ihren Kammern, rollen sich um,
// wenn Jonas vorbeigeht, und kichern.“ Eigene, runde, freundliche Form, kein Gold: eine runde, braune Knolle aus vier
// Lagen (unten und oben schmal), mit ein paar dunklen Knollen-Augen an der Seite, oben ein kleiner, heller Keim, vorn
// zwei geschlossene Augen und rosige Wangen. Sie liegt auf dem Moospolster ihrer Mulde.
// - Dösen: Sie atmet sacht (zwei Stufen, je Knollo versetzt, langsam; nur Bild).
// - Umrollen (Jonas geht vorbei, `near`): Sie kippt in `KNOLLO_ROLLEN` Takten über die Seite und liegt dann auf der
//   anderen Seite, der Keim zeigt zur Seite, der helle Bauch nach vorn. So bleibt sie bis zum Ende des Besuchs.
// - Kichern (Jonas läuft in die Mulde): Sie hüpft sanft, wackelt hin und her, blinzelt und lächelt.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht das Bild still (ein festes Bild je Zustand: schon umgerollt,
// beim Kichern mit Lächeln), der Ton bleibt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Zonen 2 und 3 (#255 X7c)“)

import type { Fine, Part } from '../../../../lib/games/front';
import type { BeingShown } from '../../mitwachsen-inside-wesen';
import { answerEyes, answerProgress, answerPulse } from '../../mitwachsen-inside-wesen-look';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { MULDE_POLSTER } from './mitwachsen-lichternetz-dinge';
import { LICHTERNETZ_ARTEN } from './mitwachsen-lichternetz-wesen';

/** Farben der Knollos: warmes Braun in zwei Tönen, ein heller Bauch, dunkle Knollen-Augen, ein heller Keim; kein Gold */
export const KNOLLO_COLORS = {
  skin: '#9a6c48',
  skinTop: '#b08258',
  belly: '#c8a47c',
  spot: '#6a4a32',
  sprout: '#cfe0a0',
  sproutTop: '#e2eebc',
  eye: '#2a1c22',
  cheek: '#d89a8a',
  smile: '#4a2a2a',
} as const;
const C = KNOLLO_COLORS;
const RINDE: Fine = { skin: 'rinde' };

/** Größe eines Knollos (Felder): so breit und tief, so hoch; er passt in seine Mulde */
export const KNOLLO_SIZE = { w: 0.6, h: 0.42 } as const;
/** So viele Takte (100 ms) rollt sich ein Knollo um: langsam, in drei Stufen */
export const KNOLLO_ROLLEN = 12;

/** Ein Quader im Modell um die Mitte: vorn, rechts, unten, Länge, Breite, Höhe */
const bx = (
  f: number,
  r: number,
  z: number,
  lf: number,
  wr: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
): Part => [f - lf / 2, r - wr / 2, z, lf, wr, h, color, top ?? color, undefined, fine];

/** Wie der Knollo liegt: dösend (`ruht`), mitten im Umrollen (`kippt`), auf der anderen Seite (`um`) */
export type KnolloLage = 'ruht' | 'kippt' | 'um';
/** Sein Gesicht: Augen zu (dösen), offen (beim Kichern), dazu das Lächeln */
export type KnolloGesicht = { readonly eyes: 'zu' | 'auf'; readonly smile: boolean };

/**
 * Die Teile eines Knollos: vier Lagen (unten und oben schmal, in der Mitte breit), auf der Seite ein, zwei dunkle
 * Knollen-Augen, oben ein kleiner Keim, vorn zwei Augen und zwei Wangen. `lage`: dösend aufrecht, gekippt (etwas
 * niedriger und breiter, der Keim schräg) oder umgerollt (der helle Bauch nach vorn, der Keim zur Seite); `breath` (0
 * oder 1): er atmet ein; `up`: so hoch hüpft er gerade; `wobble`: so weit wackelt er zur Seite
 */
export function knolloParts(lage: KnolloLage, face: KnolloGesicht, breath = 0, up = 0, wobble = 0): Part[] {
  const { w, h: h0 } = KNOLLO_SIZE;
  const flat = lage === 'ruht' ? 1 : lage === 'kippt' ? 0.86 : 0.8;
  const wide = lage === 'ruht' ? 1 : lage === 'kippt' ? 1.08 : 1.12;
  const h = h0 * flat * (1 + breath * 0.05);
  const W = w * wide;
  const r = wobble;
  const z = MULDE_POLSTER + up;
  const out: Part[] = [
    bx(0, r, z, W * 0.7, W * 0.66, h * 0.16, C.skin, C.skinTop, RINDE),
    bx(0, r, z + h * 0.16, W, W * 0.92, h * 0.5, C.skin, C.skinTop, RINDE),
    bx(0, r, z + h * 0.66, W * 0.8, W * 0.74, h * 0.2, C.skin, C.skinTop, RINDE),
    bx(0, r, z + h * 0.86, W * 0.5, W * 0.46, h * 0.14, C.skin, C.skinTop, RINDE),
  ];
  // der helle Bauch: umgerollt liegt er vorn, sonst unten am Boden verborgen
  if (lage !== 'ruht') out.push(bx(W / 2 - 0.02, r, z + h * 0.22, 0.04, W * 0.6, h * 0.4, C.belly));
  // Knollen-Augen an der Seite (dunkle Tupfen)
  out.push(bx(-W * 0.15, r + (W * 0.92) / 2, z + h * 0.45, 0.07, 0.02, 0.06, C.spot));
  out.push(bx(W * 0.2, r - (W * 0.92) / 2, z + h * 0.3, 0.06, 0.02, 0.05, C.spot));
  // der Keim: aufrecht oben, gekippt schräg, umgerollt zur Seite
  const top = z + h;
  if (lage === 'ruht') {
    out.push(bx(-0.04, r, top, 0.05, 0.05, 0.1, C.sprout, C.sproutTop));
    out.push(bx(-0.04, r + 0.04, top + 0.08, 0.05, 0.08, 0.03, C.sprout, C.sproutTop));
  } else if (lage === 'kippt') {
    out.push(bx(-0.04, r + 0.08, top - 0.03, 0.05, 0.05, 0.08, C.sprout, C.sproutTop));
    out.push(bx(-0.04, r + 0.14, top + 0.02, 0.05, 0.08, 0.03, C.sprout, C.sproutTop));
  } else {
    out.push(bx(-0.04, r + (W * 0.92) / 2 + 0.05, z + h * 0.6, 0.05, 0.1, 0.05, C.sprout, C.sproutTop));
    out.push(bx(-0.04, r + (W * 0.92) / 2 + 0.11, z + h * 0.66, 0.05, 0.05, 0.05, C.sprout, C.sproutTop));
  }
  // das Gesicht vorn: zwei Augen (zu: Striche, auf: Punkte), zwei Wangen, beim Kichern ein Lächeln
  const ez = z + h * (lage === 'um' ? 0.7 : 0.58);
  const fx = W / 2;
  for (const side of [-1, 1]) {
    const er = r + side * W * 0.16;
    if (face.eyes === 'zu') out.push([fx - 0.01, er - 0.04, ez, 0.02, 0.08, 0.02, C.eye, C.eye, 'f']);
    else out.push([fx - 0.01, er - 0.035, ez - 0.02, 0.02, 0.07, 0.06, C.eye, C.eye, 'f']);
    out.push([fx - 0.01, r + side * W * 0.27 - 0.04, ez - 0.08, 0.02, 0.08, 0.04, C.cheek, C.cheek, 'f']);
  }
  if (face.smile) {
    out.push([fx - 0.01, r - 0.06, ez - 0.14, 0.02, 0.12, 0.02, C.smile, C.smile, 'f']);
    out.push([fx - 0.01, r - 0.09, ez - 0.12, 0.02, 0.03, 0.02, C.smile, C.smile, 'f']);
    out.push([fx - 0.01, r + 0.06, ez - 0.12, 0.02, 0.03, 0.02, C.smile, C.smile, 'f']);
  }
  return out;
}

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;

/** Wie ein Knollo gerade liegt: nach dem Vorbeigehen erst gekippt, dann umgerollt (still: gleich umgerollt) */
export function knolloLage(b: Pick<BeingShown, 'near'>, state: Pick<State, 'tick'>, at: RideAt): KnolloLage {
  if (b.near === undefined) return 'ruht';
  if (still(at)) return 'um';
  const t = state.tick - b.near + at.frac;
  return t < KNOLLO_ROLLEN / 3 ? 'ruht' : t < KNOLLO_ROLLEN ? 'kippt' : 'um';
}

/**
 * Ein Knollo im Bild: döst und atmet in seiner Mulde, rollt sich um, wenn Jonas vorbeigeht, kichert, wenn Jonas in die
 * Mulde läuft (hüpft, wackelt, blinzelt, lächelt)
 */
export function knolloBody(b: BeingShown, world: World, state: State, at: RideAt): RideBody {
  const quiet = still(at);
  const lage = knolloLage(b, state, at);
  const p = answerProgress(b, LICHTERNETZ_ARTEN.knollo.answer, state, at);
  const pulse = answerPulse(p, quiet);
  const eyes = p !== undefined ? answerEyes(p, quiet) : 'zu';
  const smile = p !== undefined;
  const wobble = p === undefined || quiet ? 0 : (Math.round(p * 8) % 2 ? 1 : -1) * 0.04 * pulse;
  const breath =
    quiet || p !== undefined || lage === 'kippt' ? 0 : Math.sin(at.now / 2600 + b.x * 1.7 + b.y) > 0.3 ? 1 : 0;
  const up = pulse * 0.12;
  return {
    id: `innen:${b.plan.id}`,
    key: `innen:knollo:${lage}:${eyes}:${smile}:${breath}:${up.toFixed(2)}:${wobble.toFixed(2)}`,
    x: b.x,
    y: b.y,
    z: world.cell(b.x, b.y).h,
    dir: b.plan.dir,
    parts: knolloParts(lage, { eyes, smile }, breath, up, wobble),
    landmark: true, // drinnen gibt es keinen Nebel: Wesen sind immer zu sehen
    foot: 0, // er liegt auf dem Polster der Mulde
  };
}
