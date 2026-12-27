// Block-Lava in 2D (#125, Aufgabe 1): jedes Lavafeld als Kachel mit 8 × 8 Bildpunkten, scharf wie die Blöcke des
// Bodens, eine Stufe unter dem Saum. Bild, Ring, Atmen und Abkühlen rechnet mitwachsen-glut-block.ts. Gezeichnet wird mit
// Rechtecken statt Bildern: je Feld der Grund und die Flecken auf ganzen Bildpunkten des Geräts, gesammelt je Reihe und
// Farbe (`GlutRow`) und am Ende der Reihe gezeichnet, je Farbe einmal die Farbe gesetzt. Gemessen am Ufer (Plan
// „Nachbessern 1“, Canvas ohne Grafikkarte): ein Bild je Feld kostete zwischen den übrigen Flächen gut 5 ms je Bild,
// ein Pfad je Farbe noch mehr, Rechtecke je Farbe etwa 3 ms. Kein Muster und kein weicher Rand.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Block-Lava“)

import type { Projection } from '../../lib/games/front';
import { GLUT_FRAMES, breathOf, coolStep, frameOf, ringColors, ringOf, slotOf } from './mitwachsen-glut-block';
import { LAVA_TOP, surfaceOf, type World } from './mitwachsen-world';

/** Höhe der Lava: eine Stufe unter dem Saum (`LAVA_TOP`, daran schwimmt auch das Topfboot) */
export const GLUT_Z = LAVA_TOP;

/**
 * Höhe des Bodens vor einem Lavafeld (x, y + 1), wenn dort eine Platte über die Lava liegt (begehbarer Rundweg-Basalt
 * auf Höhe 0 in der Lava-Welt, wie die Platten zur Ofenklappe der Glutküche, #255 X4b) und sie tiefer liegt als die
 * Lava (`GLUT_Z`), sonst null. Nur diese Platten: Die Dampfbank (fest, ohne Rundweg) am Rand der Welt des Kindes und
 * alles andere davor bleibt, wie es war; ohne Schalter gibt es solche Platten nicht
 */
export function frontBelow(world: Pick<World, 'cell'>, x: number, y: number): number | null {
  const c = world.cell(x, y + 1);
  if (c.solid || !c.trail || c.h !== 0 || c.ground !== 'basalt' || c.biome !== 'lava') return null;
  const s = surfaceOf(c);
  return s !== null && s < GLUT_Z ? s : null;
}

/** Fleck einer Kachel: Spalte, Zeile, Länge (Bildpunkte in der Zeile), dunkel oder hell */
type Run = { i: number; j: number; n: number; light: boolean };
/** Flecken je Bild, nebeneinander gleiche zu einem Rechteck zusammengefasst */
export const RUNS: readonly (readonly Run[])[] = GLUT_FRAMES.map((grid) =>
  grid.flatMap((row, j) => {
    const out: Run[] = [];
    for (let i = 0; i < 8; i++) {
      const ch = row[i];
      if (ch === '.') continue;
      const last = out.at(-1);
      if (last && last.i + last.n === i && last.light === (ch === 'e')) last.n++;
      else out.push({ i, j, n: 1, light: ch === 'e' });
    }
    return out;
  }),
);

/** Was die Kachel vom Bild braucht: Zeit und reduzierte Bewegung */
export type GlutAt = { now: number; reduced: boolean };

/** Lava einer Reihe: Rechtecke je Farbe, bis die Reihe fertig ist (`flush`) */
export class GlutRow {
  /** Rechtecke je Farbe: erst der Grund aller Felder, dann die Flecken (so liegt nie ein Grund über einem Fleck) */
  private layers = [new Map<string, number[]>(), new Map<string, number[]>()] as const;

  /**
   * Lava auf dem Feld (x, y) vormerken: die Kachel in ihrem Takt, Ring und Atemzug, abgekühlt um `cool` (0 … 1,
   * Herdplatten-Nacht der Lava-Welt, sonst 0); `k`: Bildpunkte des Geräts je Punkt des Kontexts
   */
  add(P: Projection, world: Pick<World, 'cell'>, x: number, y: number, at: GlutAt, cool: number, k: number) {
    const ring = ringOf(world, x, y);
    const pal = ringColors(ring, breathOf(ring, at.now, at.reduced), coolStep(cool));
    const [ax, ay] = P(x, y, GLUT_Z);
    const [bx, by] = P(x + 1, y + 1, GLUT_Z);
    // Linien des Rasters auf ganzen Bildpunkten: scharfe Blöcke, keine Fuge zum Nachbarn
    const gx = (i: number) => Math.round((ax + ((bx - ax) * i) / 8) * k) / k;
    const gy = (j: number) => Math.round((ay + ((by - ay) * j) / 8) * k) / k;
    this.put(0, pal.base, gx(0), gy(0), gx(8), gy(8));
    // Vorderseite (#255 X4b): Liegt davor eine der Platten zur Ofenklappe der Glutküche (Höhe 0, unter der Lava), zeigt
    // die Lava dorthin ihre Kante; sonst schiene dort der Himmel durch. Nur vor diesen Platten (`frontBelow`), die es
    // ohne Schalter nicht gibt: Vor Dampfbank, Saum und Ufer ändert sich nichts
    const below = frontBelow(world, x, y);
    if (below !== null) {
      const [, fy] = P(x, y + 1, below);
      this.put(0, pal.dark, gx(0), gy(8), gx(8), Math.round(fy * k) / k);
    }
    for (const r of RUNS[frameOf(slotOf(x, y), at.now, at.reduced)]!)
      this.put(1, r.light ? pal.light : pal.dark, gx(r.i), gy(r.j), gx(r.i + r.n), gy(r.j + 1));
  }

  private put(layer: 0 | 1, color: string, x0: number, y0: number, x1: number, y1: number) {
    const map = this.layers[layer];
    let list = map.get(color);
    if (!list) map.set(color, (list = []));
    // schließt es genau rechts an das letzte Rechteck derselben Farbe an (gleiche Höhe), wird jenes nur breiter: Der
    // Grund eines Rings ist so je Lauf von Feldern ein Rechteck statt eines je Feld
    const n = list.length;
    if (n && list[n - 4]! + list[n - 2]! === x0 && list[n - 3] === y0 && list[n - 1] === y1 - y0) {
      list[n - 2] = x1 - list[n - 4]!;
      return;
    }
    list.push(x0, y0, x1 - x0, y1 - y0);
  }

  /** Die vorgemerkte Lava zeichnen: je Lage und Farbe einmal die Farbe setzen, erst der Grund, dann die Flecken */
  flush(ctx: CanvasRenderingContext2D) {
    for (const map of this.layers) {
      for (const [color, r] of map) {
        ctx.fillStyle = color;
        for (let i = 0; i < r.length; i += 4) ctx.fillRect(r[i]!, r[i + 1]!, r[i + 2]!, r[i + 3]!);
      }
      map.clear();
    }
  }
}
