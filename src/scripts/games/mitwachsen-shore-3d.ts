// Feine Flächen und runde Ufer in 3D (#96, Aufgabe 16 „Feinere Lava“): Baut die feine Fläche eines Bodens unter seinem
// Rand (`Sheet` aus dem 3D-Teil eines Welt-Pakets; Lava der Lava-Welt) als Gitter mit einer Farbe je Ecke statt einer
// Farbe je Feld, die runden Bögen aus Rand in seinen inneren Ecken (lib/games/shore.ts) und die Textur, mit der die
// Fläche fließt (`Flow`). Gehört zur 3D-Ansicht und wird nur mit ihr nachgeladen (Three.js).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { Color, DataTexture, LinearFilter, RGBAFormat, RepeatWrapping, SRGBColorSpace, UnsignedByteType } from 'three';
import { filletArc, filletCentre, type Fillet } from '../../lib/games/shore';
import type { Geo, Tile, V3 } from './mitwachsen-geo';
import type { Flow, Sheet } from './mitwachsen-view-3d';

/** So viele Stücke hat ein Bogen */
export const ARC_STEPS = 6;

const rgb = ([r, g, b]: readonly [number, number, number]) =>
  new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);

/**
 * Feine Fläche auf dem Feld (x, y): n × n Vierecke, Farben je Ecke aus dem Gitter, Texturkoordinaten aus der Lage in der
 * Welt (je `per` Felder einmal die Textur des Fließens)
 */
export function sheetQuads(geo: Geo, s: Sheet, x: number, y: number, per: number) {
  const { n, z } = s;
  const colors = s.colors.map(rgb);
  const at = (i: number, j: number) => colors[j * (n + 1) + i] ?? colors[0]!;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [u0, u1, v0, v1] = [x + i / n, x + (i + 1) / n, y + j / n, y + (j + 1) / n];
      // wie die Oberseite eines Bodens (mitwachsen-3d.ts, `terrain`): vorn links, vorn rechts, hinten rechts, hinten links
      geo.paint(
        [u0, z, v1],
        [u1, z, v1],
        [u1, z, v0],
        [u0, z, v0],
        [0, 1, 0],
        [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)],
        [u0 / per, v1 / per, u1 / per, v1 / per, u1 / per, v0 / per, u0 / per, v0 / per],
      );
    }
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Viereck a-b-c-d so herum, dass es von der Seite der Normale `n` aus gegen den Uhrzeigersinn läuft (sichtbar) */
export function facing(a: V3, b: V3, c: V3, d: V3, n: V3): [V3, V3, V3, V3] {
  return dot(cross(sub(b, a), sub(c, a)), n) >= 0 ? [a, b, c, d] : [b, a, d, c];
}

/**
 * Runder Bogen aus Rand in der Ecke `f`: oben eine Fläche auf Höhe `z1` (Kachel `top`), zur Fläche hin eine runde Wand
 * von `z0` bis `z1` (Kachel `side`), beide in der Farbe `color` wie der Rand daneben
 */
export function filletParts(g: Geo, f: Fillet, z0: number, z1: number, top: Tile, side: Tile, color: Color) {
  const arc = filletArc(f, ARC_STEPS);
  const [ox, oy] = filletCentre(f);
  const k: V3 = [f.k[0], z1, f.k[1]];
  const up: V3 = [0, 1, 0];
  for (let i = 0; i < arc.length - 1; i++) {
    const [ax, ay] = arc[i]!;
    const [bx, by] = arc[i + 1]!;
    const a: V3 = [ax, z1, ay];
    const b: V3 = [bx, z1, by];
    const [p, q, r, s] = facing(k, a, b, b, up);
    g.quad(p, q, r, s, up, top, color);
    // die Wand schaut zur Mitte des Bogens, also auf die Fläche
    const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
    const len = Math.hypot(ox - mx, oy - my) || 1;
    const n: V3 = [(ox - mx) / len, 0, (oy - my) / len];
    const wall = facing([ax, z0, ay], [bx, z0, by], [bx, z1, by], [ax, z1, ay], n);
    g.quad(...wall, n, side, color);
  }
}

/** Textur des Fließens: wiederholt sich, weich gefiltert (Grauwerte, keine Farbe: wie gebaut, ohne Farbraum) */
export function flowTexture(f: Flow): DataTexture {
  const t = new DataTexture(f.pixels, f.size, f.size, RGBAFormat, UnsignedByteType);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}
