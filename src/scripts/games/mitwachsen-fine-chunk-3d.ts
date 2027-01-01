// Feine Dinge beim Bau eines Stücks der 3D-Welt (Entwurf „Feine Grafik“): Quader der Dinge (Deko, Bäume, Gleis, Dinge
// der Welt-Pakete) kommen in eigene Geometrien mit Feinheit, getrennt vom Gelände; Laub bleibt vor der Figur
// durchsichtig, winzige Teile werfen keinen Schatten (Schattenpass in Software-WebGL). Dazu der weiche Schatten am
// Boden neben höheren Blöcken als Faktoren der Ecken (die Kacheln des Bodens bleiben). Gehört zur 3D-Ansicht.
// Spezifikation: docs/specs/mitwachsen.md (Feinheit)

import type { Fine, HaloAt } from '../../lib/games/front';
import { cornerShade } from '../../lib/games/shade';
import { Geo, topCorners } from './mitwachsen-geo';
import type { Cell } from './mitwachsen-cell';
import type { Box } from './mitwachsen-view';

/** Teile, die in einer Richtung dünner sind, werfen keinen Schatten (Nieten, Glanz, Blütenblätter) */
export const TINY = 0.05;

/** Schmalere Quader (Felder, in x oder y) zählen nicht als Oberseite eines Dings (`ThingTops`): Pfosten, Masten, Seile */
export const THING_MIN = 0.18;

/**
 * Oberseiten der Dinge eines Stücks (#210 J2): Je Feld die Grundflächen der Quader, die dort stehen (Blöcke, Steine,
 * Büsche, Beete, Betten, Tröge, Stämme, Laub), mit ihrer Oberkante. Darauf liegt der gemalte Schatten eines Dings in der
 * Luft, nicht auf dem Boden darunter (dort verdeckte ihn das Ding). Ohne Schmales (`THING_MIN`), Gräser und Bögen
 */
export class ThingTops {
  private readonly cells = new Map<string, number[]>(); // je Feld x0, y0, x1, y1, Oberkante hintereinander

  add(b: Box) {
    const [x, y, z, w, d, h, , , kind, , band] = b;
    if (band || kind === 'sway' || Math.min(w, d) < THING_MIN || h <= 0) return;
    for (let fy = Math.floor(y); fy < y + d; fy++)
      for (let fx = Math.floor(x); fx < x + w; fx++) {
        const k = `${fx},${fy}`;
        const list = this.cells.get(k);
        if (list) list.push(x, y, x + w, y + d, z + h);
        else this.cells.set(k, [x, y, x + w, y + d, z + h]);
      }
  }

  /** Höchste Oberkante eines Dings an der Stelle (x, y), nicht über `below`; null, wo dort nichts steht */
  at(x: number, y: number, below = Infinity): number | null {
    const list = this.cells.get(`${Math.floor(x)},${Math.floor(y)}`);
    let top: number | null = null;
    if (list)
      for (let i = 0; i < list.length; i += 5)
        if (x >= list[i]! && y >= list[i + 1]! && x <= list[i + 2]! && y <= list[i + 3]!) {
          const t = list[i + 4]!;
          if (t <= below && (top === null || t > top)) top = t;
        }
    return top;
  }
}

/**
 * Geometrien der feinen Dinge eines Stücks: fest, Laub (durchsichtig vor der Figur), winzig (ohne Schattenwurf); dazu die
 * Oberseiten der Dinge (`ThingTops`, für die gemalten Schatten)
 */
export type FineSinks = {
  readonly solid: Geo;
  readonly see: Geo;
  readonly seeFlat: Geo; // Laub ohne Schattenwurf (`Fine.noShadow`)
  readonly tiny: Geo;
  readonly tops: ThingTops;
};
export const fineSinks = (): FineSinks => ({
  solid: new Geo(),
  see: new Geo(),
  seeFlat: new Geo(),
  tiny: new Geo(),
  tops: new ThingTops(),
});

/**
 * Wohin ein Quader eines Dings gehört: Laub, winzig oder fest; `into` erzwingt eine Geometrie (Kristall: leuchtet).
 * Gelände aus Säulen (`Fine.plain`, die Sandberge der Wüste) wirft wie Winziges keinen echten Schatten: Die Sonne steht
 * vorn, sein Schatten fiele nur auf die Säulen dahinter, und die Schattenkarte kostete am Rand ein Zehntel der Bildrate
 */
export function sinkOf(s: FineSinks, b: Box): Geo {
  const [, , , w, d, h, , , kind, fine, band] = b;
  if (kind === 'see') return fine?.noShadow ? s.seeFlat : s.see;
  // ein Band ist so dick wie `h`, mit ebenem Boden (`Ribbon.base`, der Keil unter einer Rutsche) so hoch wie sein Quader
  const thick = band && band.base === undefined ? band.h : h;
  return fine?.plain || Math.min(w, d, thick) < TINY ? s.tiny : s.solid;
}

/** Ein Quader eines Dings (x, y nach vorn, z Höhe wie `Box`) fein in die Geometrie `g` */
export function fineBox(g: Geo, b: Box, fine: Fine = b[9] ?? {}) {
  const [x, y, z, w, d, h, side, top, , , band] = b;
  if (band)
    g.ribbon(x, y, z, band, side, top, fine); // glattes Feinteil auf dem Bogen (#188 F2)
  else g.box(x, z, y, w, h, d, side, top, 'white', undefined, fine);
}

/** Ein Quader eines Dings in seine Geometrie (`sinkOf`, `solid` statt der festen) und in die Oberseiten (`ThingTops`) */
export function fineThing(s: FineSinks, b: Box, solid?: Geo) {
  s.tops.add(b);
  fineBox(b[8] === 'see' || !solid ? sinkOf(s, b) : solid, b);
}

/** Alle Quader eines Dings in ihre Geometrien; `solid` statt der festen Geometrie (Kristalle leuchten aus sich selbst) */
export function fineBoxes(s: FineSinks, boxes: readonly Box[], solid?: Geo) {
  for (const b of boxes) fineThing(s, b, solid);
}

/** Leuchten aller Geometrien eines Stücks mit Kennung (Stück und Stelle: gleich, bis es neu gebaut wird) */
export function chunkHalos(key: string, geos: readonly Geo[]): (HaloAt & { id: string })[] {
  return geos.flatMap((g) => g.halos).map((h, i) => ({ ...h, id: `${key}:${i}` }));
}

/** Höhe einer Bodenoberseite für den weichen Schatten; null, wo kein Boden ist (Wasser, Lava, Himmel) */
export const groundHeight = (c: Pick<Cell, 'ground' | 'h'>): number | null =>
  c.ground === 'water' || c.ground === 'lava' || c.ground === 'sky' ? null : c.h;

/**
 * Höhen der Böden eines Stücks samt Rand (ein Feld ringsum), einmal je Stück gelesen: Die Ecken jedes Felds fragen
 * neun Nachbarn, das wären sonst neunmal so viele Abfragen der Welt. Außerhalb des Rands fragt es die Welt
 */
export function heightGrid(
  cell: (x: number, y: number) => Pick<Cell, 'ground' | 'h'>,
  x0: number,
  y0: number,
  n: number,
) {
  const size = n + 2;
  const grid = new Float32Array(size * size);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) grid[j * size + i] = groundHeight(cell(x0 - 1 + i, y0 - 1 + j)) ?? Number.NaN;
  return (x: number, y: number): number | null => {
    const i = x - x0 + 1,
      j = y - y0 + 1;
    const v = i >= 0 && j >= 0 && i < size && j < size ? grid[j * size + i]! : groundHeight(cell(x, y));
    return v === null || Number.isNaN(v) ? null : v;
  };
}

/**
 * Faktoren der vier Ecken der Oberseite von (x, y) in der Reihenfolge, in der `terrain` sie legt (vorn links, vorn
 * rechts, hinten rechts, hinten links): dunkler, wo ein höherer Block daneben steht (`cornerShade`)
 */
export const groundCorners = (heightAt: (x: number, y: number) => number | null, x: number, y: number) =>
  topCorners(cornerShade(heightAt, x, y));
