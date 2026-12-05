// Feine Flächen und runde Ufer in 3D (#96, Aufgabe 16 „Feinere Lava“): Baut die feine Fläche eines Bodens unter seinem
// Rand (`Sheet` aus dem 3D-Teil eines Welt-Pakets; Lava der Lava-Welt) als Gitter mit einer Farbe je Ecke statt einer
// Farbe je Feld, die runden Bögen aus Rand in seinen inneren Ecken (lib/games/shore.ts) und die Textur, mit der die
// Fläche fließt (`Flow`; Lava: der Honig selbst, die Farben je Ecke tönen ihn zum Ufer). Gehört zur 3D-Ansicht und wird nur mit ihr nachgeladen (Three.js).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“)

import { Color, DataTexture, LinearFilter, RGBAFormat, RepeatWrapping, SRGBColorSpace, UnsignedByteType } from 'three';
import { filletArc, filletCentre, type Fillet } from '../../lib/games/shore';
import { tileUV, type Geo, type Tile, type V3 } from './mitwachsen-geo';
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

/** Ecke eines Vierecks samt Texturkoordinaten */
type Corner = { p: V3; uv: readonly [number, number] };

/** Viereck aus vier Ecken mit eigenen Texturkoordinaten, so herum, dass es zur Normale `n` schaut (`facing`) */
function paintFacing(g: Geo, c: readonly [Corner, Corner, Corner, Corner], n: V3, color: Color) {
  const [a, b, cc, d] = c;
  const turned = facing(a.p, b.p, cc.p, d.p, n)[0] !== a.p;
  const [p, q, r, s] = turned ? [b, a, d, cc] : [a, b, cc, d];
  g.paint(p.p, q.p, r.p, s.p, n, [color], [...p.uv, ...q.uv, ...r.uv, ...s.uv]);
}

/**
 * Runder Bogen aus Rand in der Ecke `f`: oben eine Fläche auf Höhe `z1` (Kachel `top`), zur Fläche hin eine runde Wand
 * von `z0` bis `z1` (Kachel `side`), beide in der Farbe `color` wie der Rand daneben. Die Texturkoordinaten kommen aus
 * der Lage: oben wie auf der Oberseite eines Felds (das Muster läuft über das Eck weiter wie beim Nachbarn), an der
 * Wand entlang des Bogens und über die Höhe, je höchstens eine Kachel (nie die ganze Kachel auf jedes schmale Stück)
 */
export function filletParts(g: Geo, f: Fillet, z0: number, z1: number, top: Tile, side: Tile, color: Color) {
  const arc = filletArc(f, ARC_STEPS);
  const [ox, oy] = filletCentre(f);
  // das Feld, in dessen Eck der Bogen liegt (seine Mitte liegt darin)
  const [cx, cy] = [Math.floor(ox), Math.floor(oy)];
  const [tu0, tv0, tu1, tv1] = tileUV(top);
  // wie die Oberseite eines Bodens: u nach rechts, v von vorn (v0) nach hinten (v1)
  const topUv = (px: number, py: number): [number, number] => [
    tu0 + (px - cx) * (tu1 - tu0),
    tv0 + (cy + 1 - py) * (tv1 - tv0),
  ];
  const [su0, sv0, su1, sv1] = tileUV(side);
  const vTop = sv0 + Math.min(1, z1 - z0) * (sv1 - sv0);
  const k: Corner = { p: [f.k[0], z1, f.k[1]], uv: topUv(f.k[0], f.k[1]) };
  const up: V3 = [0, 1, 0];
  let along = 0; // Länge des Bogens bis hier, in Feldern (ganz knapp 0,8: bleibt in einer Kachel)
  for (let i = 0; i < arc.length - 1; i++) {
    const [ax, ay] = arc[i]!;
    const [bx, by] = arc[i + 1]!;
    const a: Corner = { p: [ax, z1, ay], uv: topUv(ax, ay) };
    const b: Corner = { p: [bx, z1, by], uv: topUv(bx, by) };
    paintFacing(g, [k, a, b, b], up, color);
    // die Wand schaut zur Mitte des Bogens, also auf die Fläche
    const [mx, my] = [(ax + bx) / 2, (ay + by) / 2];
    const len = Math.hypot(ox - mx, oy - my) || 1;
    const n: V3 = [(ox - mx) / len, 0, (oy - my) / len];
    const u = (t: number) => su0 + Math.min(1, t) * (su1 - su0);
    const ua = u(along);
    along += Math.hypot(bx - ax, by - ay);
    const ub = u(along);
    paintFacing(
      g,
      [
        { p: [ax, z0, ay], uv: [ua, sv0] },
        { p: [bx, z0, by], uv: [ub, sv0] },
        { p: [bx, z1, by], uv: [ub, vTop] },
        { p: [ax, z1, ay], uv: [ua, vTop] },
      ],
      n,
      color,
    );
  }
}

/** Textur des Fließens: ein farbiges Bild (sRGB, wie die Farben der Pakete), wiederholt sich, weich gefiltert */
export function flowTexture(f: Flow): DataTexture {
  const t = new DataTexture(f.pixels, f.size, f.size, RGBAFormat, UnsignedByteType);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearFilter;
  t.colorSpace = SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
