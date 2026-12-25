// Der glatte Hang der weichen Dünen im Inneren der Wüstenwelt (#217 Review B, mitwachsen-sand-duene.ts) – rein, ohne
// DOM und Three.js, gleich für 2D und 3D. Gebaut wie der Hang der Sandberge am Rand (mitwachsen-sand-hang.ts): ein Raster
// aus halben Feldern (3 × 3 Punkte je Feld, `touching`, `heightIn`), jeder Punkt das Mittel der Felder auf dem Hang
// (`Cell.swell`), die er berührt; die Mitte eines Felds liegt so genau auf seiner Höhe `h` (dort steht die Figur, und von
// Mitte zu Mitte gleitet sie längs des Hangs). Felder, die nicht zum Hang gehören (Weg, Gleis, Treppe, Dinge, Wasser),
// deckt er nie zu: Punkte an ihnen liegen höchstens so hoch wie ihr Boden; an der Rinne der Dünenrutsche so hoch wie ihr
// Boden längs des Bogens (`slideZ`), so ist sie in den runden Hügel gegraben. Nie unter dem Fuß der Säulen (`swell`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Weiche Dünen)

import type { World } from '../../mitwachsen-world';
import { heightIn, key, touching } from './mitwachsen-sand-hang';
import { slideCells, slideZ } from './mitwachsen-sand-rutsche';

const slideCache = new WeakMap<World, Map<string, number>>();

/** Höhe der Rinne der Rutsche (Boden der Rinne längs des Bogens) je Feld ihrer Bahn als "x,y", je Welt einmal */
function slideHeights(world: World): Map<string, number> {
  let got = slideCache.get(world);
  if (!got) {
    got = new Map();
    slideCells(world).forEach(([x, y], i) => got!.set(key(x, y), slideZ(world, i)));
    slideCache.set(world, got);
  }
  return got;
}

/**
 * Was ein Feld zum Hang beiträgt: auf dem Hang (`swell`) seine Höhe und der Fuß seiner Säule; sonst (Weg, Gleis,
 * Treppe, Dinge, Rinne der Rutsche) die Höhe, über die der Hang nie steigt (Wasser: 0, die Rinne: ihr Boden)
 */
function pinOf(world: World, x: number, y: number): { soft: boolean; h: number; base: number } {
  const c = world.cell(x, y);
  if (c.swell !== undefined) return { soft: true, h: c.h, base: c.swell };
  if (c.ground === 'water') return { soft: false, h: 0, base: 0 };
  const rinne = c.deco === 'duenenrutsche' ? slideHeights(world).get(key(x, y)) : undefined;
  return { soft: false, h: Math.max(c.h, rinne ?? c.h), base: c.h };
}

const vertexCache = new WeakMap<World, Map<string, number | undefined>>();

/**
 * Höhe des weichen Hangs am Punkt (X / 2, Y / 2) (halbe Felder): das Mittel der Felder auf dem Hang, die er berührt,
 * höchstens so hoch wie der Boden eines Felds daneben, das nicht zum Hang gehört, nie unter dem Fuß der Säule eines Felds
 * auf dem Hang; undefined, wo er kein Feld auf dem Hang berührt. Je Welt einmal gerechnet
 */
export function swellVertex(world: World, X: number, Y: number): number | undefined {
  let byPoint = vertexCache.get(world);
  if (!byPoint) vertexCache.set(world, (byPoint = new Map<string, number | undefined>()));
  const k = key(X, Y);
  if (byPoint.has(k)) return byPoint.get(k);
  let [sum, n, bound, base] = [0, 0, Infinity, -Infinity];
  for (const [fx, fy] of touching(X, Y)) {
    const p = pinOf(world, fx, fy);
    if (p.soft) {
      sum += p.h;
      n++;
      base = Math.max(base, p.base);
    } else bound = Math.min(bound, p.h);
  }
  const out = n ? Math.max(base, Math.min(sum / n, bound)) : undefined;
  byPoint.set(k, out);
  return out;
}

/**
 * Der weiche Hang eines Felds mit `swell` bei (x, y): Höhen der 3 × 3 Punkte (je halbes Feld, Reihe für Reihe von hinten
 * nach vorn, in jeder Reihe von links nach rechts), wie `duneSurface` am Rand; die Mitte ist `h`
 */
export function swellSurface(world: World, x: number, y: number): number[] {
  const h = world.cell(x, y).h;
  return [0, 1, 2].flatMap((j) => [0, 1, 2].map((i) => swellVertex(world, 2 * x + i, 2 * y + j) ?? h));
}

/** Höhe des weichen Hangs an der Stelle (u, v) des Felds (x, y) (0 … 1), bilinear wie am Rand (`heightIn`) */
export const swellAt = (world: World, x: number, y: number, u: number, v: number) =>
  heightIn(swellSurface(world, x, y), u, v);
