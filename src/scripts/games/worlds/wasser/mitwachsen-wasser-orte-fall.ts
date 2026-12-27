// Wasserfall und Fischschwarm der Wasserwelt als Körper (#235 W6, Regeln in mitwachsen-wasser-orte.ts), gleich für 2D
// und 3D – rein, ohne DOM und Three.js:
// - Der Wasserfall an der Klippe: eine Felskante, über die Wasser fließt, und davor der Vorhang aus fallendem Wasser
//   (Streifen in zwei Blautönen; helle Streifen gleiten hinab), am Fuß Gischt. Steht die Figur davor oder dahinter,
//   teilt sich der Vorhang um sie (die Streifen bei ihr fehlen); in der Nische dahinter wird es heller: ein warmweißer
//   Schein am Boden und langsam steigende Lichtpünktchen; Vorhang und Felskante werden dann durchscheinend.
// - Der Fischschwarm am Ende des langen Stegs: fünf kleine Fische springen nacheinander in einem Bogen über die Planken
//   (abwechselnd hin und her) und platschen mit ein paar Tropfen zurück.
// Bei reduzierter Bewegung steht das Bild still.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Orte)

import { WASSER, WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { WASSER_ANIMAL_COLORS as A } from '../../../../data/games/worlds/wasser/mitwachsen-wasser-models';
import { DIRS, RIGHT, type Dir, type Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { dirTo } from '../../mitwachsen-free';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { WATER_TOP, type World } from '../../mitwachsen-world';
import type { Answer, Orte } from './mitwachsen-wasser-orte';
import { arc, cube, model, still } from './mitwachsen-wasser-orte-kit';

/* ---------- Wasserfall ---------- */

/** So nah (Felder) muss die Figur sein, damit der Wasserfall gezeichnet wird */
export const FALL_SEEN = 26;
/** Streifen je Feld des Vorhangs; so viele Stellungen haben die hellen Streifen auf dem Weg hinab */
export const STRIPS = 4;
export const STREAK_STEPS = 10;
/** Der Vorhang teilt sich, wo die Figur steht (quer höchstens so weit von der Mitte eines Streifens) */
export const PART = 0.4;

/** Ein Streifen des Vorhangs (Rückseite an der Kante der Nische, `f` 0,44 … 0,56) mit einem hellen Streifen auf Höhe `s` */
function stripParts(k: number, bottom: number, top: number, s: number | null): Part[] {
  const r = -0.5 + (k + 0.5) / STRIPS;
  const w = 1 / STRIPS;
  const [side, face] = k % 2 ? C.fallHell : C.fall;
  const out: Part[] = [[0.44, r - w / 2, bottom, 0.12, w, top - bottom, side, face]];
  if (s !== null) out.push(cube(0.56, r - w * 0.4, bottom + (top - bottom - 0.5) * s, 0.02, w * 0.8, 0.5, C.gischt));
  return out;
}

/** Felskante über der Nische, darauf das fließende Wasser bis zum Vorhang */
const ledgeParts = (top: number): Part[] => [
  [-0.5, -0.5, top - 0.32, 1.06, 1, 0.3, C.riff[0], C.riff[1]],
  [-0.5, -0.5, top - 0.02, 1.06, 1, 0.03, C.fall[0], C.fall[1]],
];

/** Gischt am Fuß des Vorhangs: drei weiße Flocken, im Wechsel etwas größer */
const foamParts = (big: boolean): Part[] =>
  [-0.32, 0, 0.3].map((r, i) => {
    const s = (big ? 0.2 : 0.15) + 0.03 * (i % 2);
    return cube(0.5 + 0.04 * i, r - s / 2, 0, s, s, 0.03, C.gischt);
  });

/** Der Wasserfall: Felskante, Vorhang (geteilt, wo die Figur steht), Gischt; in der Nische der helle Schein */
export function fallBodies(state: State, world: World, o: Orte, at: RideAt): RideBody[] {
  const { x: px, y: py } = state.player;
  if (Math.hypot(px - o.fall[0], py - o.fall[1]) > FALL_SEEN) return [];
  const dir = dirTo(o.out[0], o.out[1]);
  const [fx, fy] = DIRS[dir];
  const [rx, ry] = RIGHT[dir];
  const top = WASSER.floor + WASSER.orte.fall.top;
  const behind = o.niche.some(([a, b]) => a === px && b === py);
  const calm = still(at);
  const out: RideBody[] = [];
  o.curtain.forEach(([cx, cy], i) => {
    const c = world.cell(cx, cy);
    const bottom = c.ground === 'water' ? WATER_TOP : c.h;
    const pf = (px - cx) * fx + (py - cy) * fy; // wie weit die Figur vor (> 0) oder hinter der Mitte dieses Felds steht
    const pr = (px - cx) * rx + (py - cy) * ry;
    const near = pf >= -0.5 && pf <= 1.5;
    const spot = { x: cx, y: cy, z: 0, dir, foot: 0 };
    out.push({
      id: `wasser:fallkante:${i}`,
      key: `wasser:fallkante:${+behind}`,
      ...spot,
      parts: model('fallkante', () => ledgeParts(top)),
      fixed: true,
      ...(behind && { sheer: true as const }),
    });
    for (let k = 0; k < STRIPS; k++) {
      const r = -0.5 + (k + 0.5) / STRIPS;
      if (near && Math.abs(pr - r) < PART) continue; // der Vorhang teilt sich um die Figur
      const phase = (hash(235, cx, cy, k) % 100) / 100;
      const s = calm ? null : Math.floor(((at.now / 900 + phase) % 1) * STREAK_STEPS);
      const fall = s === null ? null : 1 - s / (STREAK_STEPS - 1);
      out.push({
        id: `wasser:vorhang:${i}:${k}`,
        key: `wasser:vorhang:${bottom}:${k}:${s}`,
        ...spot,
        parts: model(`vorhang:${bottom}:${k}:${s}`, () => stripParts(k, bottom, top, fall)),
        // durchscheinend nur, wenn die Figur dahinter steht: dann sieht man sie und den hellen Schein
        ...(behind && { sheer: true as const, veil: true as const }),
      });
    }
    const big = !calm && Math.floor(at.now / 450 + i) % 2 === 0;
    out.push({
      id: `wasser:gischt:${i}`,
      key: `wasser:gischt:${+big}`,
      ...spot,
      z: bottom + 0.01,
      parts: model(`gischt:${+big}`, () => foamParts(big)),
    });
  });
  if (behind) out.push(...brightBodies(world, o, at));
  return out;
}

/** Hinter dem Vorhang wird es heller: ein warmweißer Schein am Boden der Nische und langsam steigende Lichtpünktchen */
function brightBodies(world: World, o: Orte, at: RideAt): RideBody[] {
  const out: RideBody[] = [];
  o.niche.forEach(([x, y], i) => {
    const z = world.cell(x, y).h;
    out.push({
      id: `wasser:hell:${i}`,
      key: 'wasser:hell',
      x,
      y,
      z: z + 0.012,
      dir: 's',
      parts: model('hell', () => [cube(-0.46, -0.46, 0, 0.92, 0.92, 0.01, C.hell)]),
      sheer: true,
      foot: 0,
    });
    for (let k = 0; k < 3; k++) {
      const p = still(at) ? (k + 1) / 4 : (at.now / 2600 + k / 3 + i * 0.17) % 1;
      out.push({
        id: `wasser:punkt:${i}:${k}`,
        key: 'wasser:punkt',
        x: x + ((hash(i, k) % 60) - 30) / 100,
        y: y + ((hash(k, i) % 40) - 20) / 100,
        z: z + 0.3 + 1.8 * p,
        dir: 's',
        parts: model('punkt', () => [cube(-0.05, -0.05, 0, 0.1, 0.1, 0.1, C.licht)]),
        glow: true,
        foot: 0,
      });
    }
  });
  return out;
}

/* ---------- Fischschwarm ---------- */

/** So viele Fische springen; so lange (Anteil der Antwort) dauert ein Sprung, so viel später springt der nächste */
export const FISH = 5;
export const JUMP_P = 0.4;
export const FISH_GAP = 0.12;
/** Höhe des Bogens über dem Wasser (Blöcke): über den Planken (Land + 0,08) */
export const FISH_UP = 1.2;
/** Wo die Fische die Planken queren: nach Norden vom Ende des Stegs, je Fisch */
const FISH_ROWS = [0.1, 0.6, 1.0, 0.3, 0.8] as const;

/** Ein kleiner Fisch: silbriger Leib, dunklere Schwanzflosse, ein Auge an jeder Seite */
const fishParts = (): Part[] => [
  [-0.2, -0.08, -0.08, 0.4, 0.16, 0.16, '#a9c4d2', '#d3e3ea'],
  [-0.34, -0.11, -0.05, 0.14, 0.22, 0.1, '#5f86ab', '#7a9fc2'],
  cube(0.02, -0.03, 0.08, 0.12, 0.06, 0.04, '#5f86ab'), // Rückenflosse
  cube(0.1, -0.085, 0.0, 0.04, 0.01, 0.04, A.eye),
  cube(0.1, 0.075, 0.0, 0.04, 0.01, 0.04, A.eye),
];

/** Lage eines Fischs `i` bei Fortschritt `p` der Antwort: Feld (auch dazwischen), Höhe, Richtung; null: im Wasser */
export function fishAt(o: Orte, i: number, p: number): { x: number; y: number; z: number; dir: Dir; q: number } | null {
  const q = (p - i * FISH_GAP) / JUMP_P;
  if (q < 0 || q > 1) return null;
  const { x0, x1, y0 } = WASSER.orte.end;
  const v = y0 + FISH_ROWS[i % FISH_ROWS.length]!;
  const [ua, ub] = i % 2 ? [x1 + 1.3, x0 - 1.3] : [x0 - 1.3, x1 + 1.3];
  const a = o.lin(ua, v);
  const b = o.lin(ub, v);
  return {
    x: a[0] + (b[0] - a[0]) * q,
    y: a[1] + (b[1] - a[1]) * q,
    z: WATER_TOP - 0.05 + FISH_UP * arc(q),
    dir: dirTo(b[0] - a[0], b[1] - a[1]),
    q,
  };
}

/** Der Fischschwarm springt über das Ende des langen Stegs; Tropfen, wo ein Fisch eintaucht */
export function fishBodies(o: Orte, at: RideAt, a: Answer): RideBody[] {
  const out: RideBody[] = [];
  const p = still(at) ? 0.25 : a.p;
  for (let i = 0; i < FISH; i++) {
    const f = fishAt(o, i, still(at) ? i * FISH_GAP + JUMP_P / 2 : p);
    if (!f) continue;
    out.push({
      id: `wasser:fisch:${i}`,
      key: 'wasser:fisch',
      x: f.x,
      y: f.y,
      z: f.z,
      dir: f.dir,
      parts: model('fisch', fishParts),
      foot: 0,
      aloft: true,
    });
    if (still(at) || (f.q > 0.12 && f.q < 0.88)) continue;
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + i;
      const r = 0.18 + 0.2 * (f.q < 0.5 ? f.q : 1 - f.q);
      out.push({
        id: `wasser:tropfen:${i}:${k}`,
        key: 'wasser:tropfen',
        x: f.x + Math.cos(ang) * r,
        y: f.y + Math.sin(ang) * r * 0.8,
        z: WATER_TOP + 0.02,
        dir: 's',
        parts: model('tropfen', () => [cube(-0.03, -0.03, 0, 0.06, 0.06, 0.06, C.gischt)]),
        foot: 0,
      });
    }
  }
  return out;
}
