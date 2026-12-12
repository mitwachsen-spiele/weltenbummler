// Sichtbarkeit des Riesenbaums in der normalen Kamera (#161 Aufgabe B1, ohne Zoom): Wie viel des Blätterdachs liegt im
// Bild, wenn die Figur auf dem Ringweg (südlich, nördlich, östlich, westlich des Stamms), am Rand des Hügels oder am
// Waldbett steht? Gemessen mit der Kamera des Spiels, wie sie in jeder Welt ist: 2D wie mitwachsen-render.ts (Mitte die
// Figur, Zoom aus der Breite wie larmic-mitwachsen.ts), 3D wie mitwachsen-3d.ts (`camPose` in Ruhe, 34° Blickwinkel,
// Abstandsfaktor im Hochformat). Ein Feld des Dachs zählt als im Bild, wenn die Mitte seiner Oberseite im Bild liegt.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { tryLive } from '../../../../data/games/mitwachsen-live';
import { WALD } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { projection } from '../../../../lib/games/front';
import { CAM_REST, camPose } from '../../mitwachsen-camera';
import { WALD_PACK, worldOf } from '../../test-worlds';
import type { World } from '../../mitwachsen-world';
import { crownDeck, riesenCentre } from './mitwachsen-wald-baum-look';

beforeAll(() => tryLive('wald'));
afterAll(() => tryLive('wald', false));

/** Fenster: Tablet quer (wie Jonas), Handy hoch, Rechner */
const SCREENS = { tablet: [1180, 820], phone: [390, 844], desktop: [1440, 900] } as const;
type Screen = keyof typeof SCREENS;

/** Zoom der 2D-Ansicht aus der Breite (wie `resize` in larmic-mitwachsen.ts) */
const zoomOf = (w: number) => Math.min(1.25, Math.max(0.5, w / (18 * 64)));

/** Anteil der Felder des Dachs, deren Oberseite (Mitte) in 2D im Bild liegt, mit der Figur auf (px, py) */
function share2d(world: World, px: number, py: number, screen: Screen): number {
  const deck = crownDeck(world)!;
  const [w, h] = SCREENS[screen];
  const z = zoomOf(w);
  const P = projection(px + 0.5, py + 0.5, w / 2, h / 2 + 30 * z, z);
  let n = 0;
  for (const [x, y] of deck.cells) {
    const [sx, sy] = P(x + 0.5, y + 0.5, deck.z);
    if (sx >= 0 && sx <= w && sy >= 0 && sy <= h) n++;
  }
  return n / deck.cells.length;
}

/** Anteil der Felder des Dachs, deren Oberseite (Mitte) in 3D im Bild liegt (Kamera in Ruhe, Figur auf px, py) */
function share3d(world: World, px: number, py: number, screen: Screen): number {
  const deck = crownDeck(world)!;
  const [w, h] = SCREENS[screen];
  const aspect = w / h;
  const k = Math.min(1.8, Math.max(1, 0.95 / aspect));
  const { eye, look } = camPose([px + 0.5, world.cell(px, py).h, py + 0.5], CAM_REST, k, [0, 0]);
  const f = norm(sub(look, eye));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const t = Math.tan((34 * Math.PI) / 360);
  let n = 0;
  for (const [x, y] of deck.cells) {
    const d = sub([x + 0.5, deck.z, y + 0.5], eye);
    const cz = dot(d, f);
    if (cz <= 0.5) continue;
    const nx = dot(d, r) / (cz * t * aspect);
    const ny = dot(d, u) / (cz * t);
    if (Math.abs(nx) <= 1 && Math.abs(ny) <= 1) n++;
  }
  return n / deck.cells.length;
}

type V = readonly [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Feld `d` Felder von der Mitte des Stamms in Richtung (dx, dy) (Bild: Süden +y) */
const at = (c: readonly [number, number, number], dx: number, dy: number, d: number) =>
  [Math.floor(c[0] + dx * d), Math.floor(c[1] + dy * d)] as const;

/** So weit (Felder von der Mitte des Stamms) in Richtung (dx, dy) liegt mindestens `min` des Dachs im Bild, höchstens 25 */
function seenFrom(world: World, dx: number, dy: number, screen: Screen, view: '2d' | '3d', min: number): number {
  const c = riesenCentre(world)!;
  for (let d = 25; d >= 0; d--) {
    const [x, y] = at(c, dx, dy, d);
    if ((view === '2d' ? share2d : share3d)(world, x, y, screen) >= min) return d;
  }
  return -1;
}

const SIDES = [
  ['süd', 0, 1],
  ['nord', 0, -1],
  ['ost', 1, 0],
  ['west', -1, 0],
] as const;
type Side = (typeof SIDES)[number][0];

/**
 * Gemessen (r 9,6, Unterseite 2,5, Oberseite 3,6; Seeds 1, 2, 3, 7, 42, je das Minimum): Bis so weit von der Mitte des
 * Stamms (Felder) liegt in jeder Richtung mindestens ein Zehntel des Dachs im Bild. Süden heißt: Die Figur steht im
 * Bild unter dem Baum. Der Ringweg liegt 18,5 bis 21,5 Felder von der Mitte, das Waldbett 28 bis 32: Von dort sieht man
 * das Dach nur in 2D von Norden (und auf dem Handy von Süden), in 3D nirgends; Frage an den Vater in #161
 */
const FROM: Record<'2d' | '3d', Record<Screen, Record<Side, number>>> = {
  '2d': {
    tablet: { süd: 8, nord: 18, ost: 15, west: 13 },
    phone: { süd: 18, nord: 25, ost: 12, west: 11 },
    desktop: { süd: 7, nord: 17, ost: 15, west: 13 },
  },
  '3d': {
    tablet: { süd: 7, nord: 11, ost: 11, west: 10 },
    phone: { süd: 12, nord: 14, ost: 10, west: 9 },
    desktop: { süd: 7, nord: 11, ost: 11, west: 10 },
  },
};

describe('Riesenbaum in der normalen Kamera (#161 Aufgabe B1, kein Zoom)', () => {
  it.each([1, 2, 3, 7, 42])(
    'Seed %i: ein Zehntel des Dachs im Bild bis zu den gemessenen Abständen, unter der Krone ein Drittel (2D und 3D)',
    (seed) => {
      const w = worldOf(seed, [WALD_PACK]);
      const c = riesenCentre(w)!;
      const bad: string[] = [];
      const cases = (['2d', '3d'] as const).flatMap((view) =>
        (Object.keys(SCREENS) as Screen[]).flatMap((s) => SIDES.map((side) => [view, s, side] as const)),
      );
      for (const [view, s, [side, dx, dy]] of cases) {
        const d = seenFrom(w, dx, dy, s, view, 0.1);
        if (d < FROM[view][s][side]) bad.push(`${view} ${s} ${side}: erst ab ${d}`);
        for (let near = 0; near <= 3; near++) {
          const [x, y] = at(c, dx, dy, near);
          const part = (view === '2d' ? share2d : share3d)(w, x, y, s);
          if (part < 0.3) bad.push(`${view} ${s} ${side} ${near}: nur ${part.toFixed(2)}`);
        }
      }
      expect(bad).toEqual([]);
      // der Ringweg liegt dort, wo die Messung oben endet
      expect(WALD.ring.r - WALD.ring.wide / 2).toBe(18.5);
    },
  );
});
