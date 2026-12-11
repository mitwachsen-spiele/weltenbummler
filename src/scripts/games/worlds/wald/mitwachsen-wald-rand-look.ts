// Aussehen des Rands der Wald-Welt (#147 Aufgabe 2 „Rand“, Entwurf D „Rand: das Tannendickicht“), gleich für 2D und
// 3D: das Tannendickicht aus einfachen Quadern statt feiner Bäume (rund 700 Randfelder; je Stück der 3D-Ansicht in ein
// Gitter zusammengefasst wie alle Dinge). Tief im Dickicht nur ein Block bis unter die flache, dunkle Dachplatte (ein
// Quader je Feld); in der vordersten Reihe zur Welt hin fast schwarze Tannen in Stufen, deren Spitzen über die Platte
// ragen, an ihrem Fuß helle Moospolster und davor ein Schleier aus Nebel, je auf den Seiten, an denen man steht. So sieht
// man nichts dahinter. Dazu der Ringweg aus Laub und Sand: auf gut jedem dritten Feld ein Blatt (`leafDot`). Rein (ohne
// DOM und Three.js), Teil des Welt-Pakets der Wald-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, „Rand und Ringweg“)

import type { Fine } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import type { RegionId } from '../../../../data/games/mitwachsen';
import { WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell } from '../../mitwachsen-cell';
import { WALD_RING } from '../../mitwachsen-ground-2d';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { Ground } from '../../mitwachsen-view-3d';

const NADEL: Fine = { skin: 'nadel' };
const GLATT: Fine = {};

/** So hoch liegt die Dachplatte über dem Boden des Dickichts (Blöcke): überall gleich, eine flache Decke */
export const ROOF_H = 2.2;
/** So dick ist die Dachplatte (oben auf dem Block der tiefen Felder) */
export const ROOF_D = 0.25;

/** Seiten eines Felds: Norden (y − 1), Osten, Süden, Westen */
export const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
/** Welche der vier Seiten zur Welt hin offen sind (dort steht man) und ob die Ecken schräg offen sind */
export type Open = { sides: readonly boolean[]; corner: boolean };

/** Was `openOf` von der Welt braucht: Felder und die Welt, zu der ein Feld gehört */
export type RimWorld = { cell(x: number, y: number): Cell; realm(x: number, y: number): RegionId };

/**
 * Steht man auf dem Feld (x, y) der Wald-Welt (kein Dickicht, nicht fest, kein Wasser)? Felder außerhalb der Wald-Welt
 * zählen nie: Zur Landschaft draußen hin steht niemand, dort bleibt die äußere Reihe tiefes Dach ohne Tanne, Moos und
 * Nebel
 */
const free = (world: RimWorld, x: number, y: number) => {
  const c = world.cell(x, y);
  return !c.solid && c.deco !== 'dickicht' && c.ground !== 'water' && !c.gate && world.realm(x, y) === 'wald';
};

/** Offene Seiten des Dickichtfelds (x, y) in der Welt `world`: nur zu Feldern der Wald-Welt, auf denen man steht */
export function openOf(world: RimWorld, x: number, y: number): Open {
  const sides = SIDES.map(([dx, dy]) => free(world, x + dx, y + dy));
  const corner = [-1, 1].some((dx) => [-1, 1].some((dy) => free(world, x + dx, y + dy)));
  return { sides, corner };
}

/** Liegt das Feld in der vordersten Reihe (eine Seite oder eine Ecke zur Welt hin)? */
export const front = (o: Open) => o.corner || o.sides.some(Boolean);

/**
 * Tief im Dickicht: ein dunkler Block bis zur Dachplatte, oben die Platte (Seite und Oberseite in ihren Farben); von
 * oben ist nur das flache, dunkle Dach zu sehen
 */
function deepBoxes(c: Cell, x: number, y: number): Box[] {
  return [[x, y, c.h, 1, 1, ROOF_H + ROOF_D, C.roof[0], C.roof[1], undefined, GLATT]];
}

/**
 * Tanne in Stufen (fast schwarz), auf dunklen Nadeln am Boden; je Feld fest etwas anders hoch und versetzt. Die Spitze
 * ragt über die Dachplatte, so zeichnet sich vorn eine Reihe Tannenspitzen vor dem flachen Dach ab
 */
function firBoxes(c: Cell, x: number, y: number): Box[] {
  const n = hash(147, x, y, 2);
  const lift = (n % 4) * 0.1; // 0 … 0,3 höher
  const dx = (((n >>> 3) % 3) - 1) * 0.04;
  const dy = (((n >>> 5) % 3) - 1) * 0.04;
  const [side, top] = C.fir;
  const tier = (w: number, z: number, h: number): Box => [
    x + (1 - w) / 2 + dx,
    y + (1 - w) / 2 + dy,
    c.h + z,
    w,
    w,
    h,
    side,
    top,
    undefined,
    NADEL,
  ];
  return [
    [x, y, c.h, 1, 1, 0.08, C.needles, C.needles, undefined, GLATT],
    tier(0.9, 0.08, 0.85),
    tier(0.7, 0.93, 0.7 + lift / 2),
    tier(0.48, 1.63 + lift / 2, 0.6),
    tier(0.22, 2.23 + lift / 2, 0.3 + lift / 2),
  ];
}

/** Moospolster am Fuß der Tanne an der offenen Seite `i` (`SIDES`): ein heller, flacher Saum, je Feld etwas anders lang */
function mossBox(c: Cell, x: number, y: number, i: number): Box {
  const n = hash(147, x, y, 3 + i);
  const len = 0.7 + (n % 3) * 0.1;
  const off = (1 - len) / 2;
  const d = 0.16;
  const z = c.h + 0.08;
  const h = 0.14;
  const m = C.mossSeam;
  if (i === 0) return [x + off, y, z, len, d, h, m, m, undefined, GLATT];
  if (i === 2) return [x + off, y + 1 - d, z, len, d, h, m, m, undefined, GLATT];
  if (i === 1) return [x + 1 - d, y + off, z, d, len, h, m, m, undefined, GLATT];
  return [x, y + off, z, d, len, h, m, m, undefined, GLATT];
}

/**
 * Nebelschleier vor der Tanne an der offenen Seite `i`: ein dünnes, helles Band auf halber Höhe, nur auf gut jedem
 * zweiten Feld und je Feld etwas anders lang und hoch (Schwaden statt einer Linie)
 */
function mistBox(c: Cell, x: number, y: number, i: number): Box | null {
  const n = hash(147, x, y, 9 + i);
  if (n % 5 < 2) return null;
  const len = 0.6 + ((n >>> 3) % 4) * 0.1;
  const off = ((n >>> 6) % 3) * ((1 - len) / 2);
  const z = c.h + 0.75 + ((n >>> 8) % 3) * 0.15;
  const d = 0.06;
  const h = 0.16;
  const m = C.mist;
  if (i === 0) return [x + off, y, z, len, d, h, m, m, undefined, GLATT];
  if (i === 2) return [x + off, y + 1 - d, z, len, d, h, m, m, undefined, GLATT];
  if (i === 1) return [x + 1 - d, y + off, z, d, len, h, m, m, undefined, GLATT];
  return [x, y + off, z, d, len, h, m, m, undefined, GLATT];
}

/**
 * Quader eines Felds des Tannendickichts bei (x, y) mit den offenen Seiten `open`: tief im Dickicht ein Block bis unter
 * die Dachplatte; in der vordersten Reihe die Tanne, an jeder offenen Seite Moospolster und Nebelschleier. Alles bleibt
 * im eigenen Feld
 */
export function thicketBoxes(c: Cell, x: number, y: number, open: Open): Box[] {
  if (!front(open)) return deepBoxes(c, x, y);
  const out = firBoxes(c, x, y);
  open.sides.forEach((on, i) => {
    if (!on) return;
    out.push(mossBox(c, x, y, i));
    const mist = mistBox(c, x, y, i);
    if (mist) out.push(mist);
  });
  return out;
}

/** Das Tannendickicht für die Ansichten (Haken `drawDeco`): fragt die Welt nach den offenen Seiten */
export const thicketDeco: DrawDeco = (world, c, x, y) =>
  c.deco === 'dickicht' ? thicketBoxes(c, x, y, openOf(world, x, y)) : null;

/** Größe eines Blatts auf dem Ringweg (Anteil eines Felds) */
export const LEAF = 1 / 8;

/**
 * Blatt auf dem Ringweg bei (x, y): auf gut jedem dritten Feld, fest je Feld, Lage [quer, nach vorn] als Anteil eines
 * Felds und Farbe (Gold oder Ocker, nie Rot); sonst null
 */
export function leafDot(x: number, y: number): { at: readonly [number, number]; color: string } | null {
  const n = hash(147, x, y, 5);
  if (n % 3) return null;
  const at = [(1 + ((n >>> 4) % 5)) * LEAF, (1 + ((n >>> 8) % 6)) * LEAF] as const;
  return { at, color: WALD_RING.leaf[(n >>> 12) % 2]! };
}

/** Blatt eines Felds des Ringwegs in 2D als flacher Quader obenauf, sonst null */
export function leafBox(c: Cell, x: number, y: number): Box | null {
  const dot = c.trail ? leafDot(x, y) : null;
  if (!dot) return null;
  return [x + dot.at[0], y + dot.at[1], c.h, LEAF * 2, LEAF, 0.02, dot.color, dot.color];
}

/** Ringweg in 3D: Laub und Sand in den Farben der 2D-Ansicht (`WALD_RING`), fein gekörnt, das Blatt wie in 2D */
export function ringOf(x: number, y: number): Ground {
  const dot = leafDot(x, y);
  const ground: Ground = { tiles: ['fur', 'fur', 'fur'], top: WALD_RING.top, side: WALD_RING.side };
  return dot ? { ...ground, inlay: { color: dot.color, rect: [dot.at[0], dot.at[1], LEAF * 2, LEAF] } } : ground;
}

/**
 * Luft der Wald-Welt in 3D: ein heller, grünlich blasser Himmel und Nebel in weichem Salbei über dem Unerkundeten und
 * in der Ferne, so verschwimmt das Dickicht nach hinten im Waldnebel statt im Blau der Lichtung
 */
export const WALD_AIR = { realm: 'wald', sky: '#d4e9ea', mist: '#d6e3d2' } as const;
