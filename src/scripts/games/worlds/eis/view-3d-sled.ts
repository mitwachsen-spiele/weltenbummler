// Schneespur und Schneefleck des Schlittens in 3D, im 3D-Teil des Welt-Pakets der Eis-Welt: flache Plättchen knapp
// über dem Boden, alle in einem Mesh (wie die Fußspuren, view-3d-prints.ts). Welche es gibt, sagt mitwachsen-sled-look.ts
// (`sledMarks`, gleich wie in 2D); neu gebaut wird nur, wenn sich das ändert (der Schlitten erscheint, die erste
// Heimfahrt, die Spur wächst auf der Festfahrt) oder sich der Nebel über ihr lichtet: Im Nebel liegt keine Spur. Den
// Schlitten selbst, das Rentier und den Laternenpfahl zeichnet die 3D-Ansicht wie die Tiere (`View2D.bodies`). Nur Klassen
// von Three.js, die die 3D-Ansicht schon nutzt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Schlitten“)

import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshLambertMaterial } from 'three';
import type { Box } from '../../mitwachsen-view';
import type { Layer } from '../../mitwachsen-view-3d';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { sledMarks } from './mitwachsen-sled-look';
import { MARK_RAMP } from '../../../../lib/games/shade';
import { softCorners, softMask } from './view-3d-prints';

const LIFT = 0.01; // so weit über dem Boden (kein Flimmern)

/**
 * Mesh der Marken einer 3D-Ansicht (je Quader eine Fläche nach oben, in seiner Farbe oben, mit weichem Rand quer zur
 * Spur: `softCorners`); liest sie aus `marks`
 */
export function marksLayer(
  marks: (state: State, world: World) => readonly Box[] = sledMarks,
): Layer & { object: Mesh; drawn: () => number } {
  const mesh = new Mesh(
    new BufferGeometry(),
    new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, map: softMask() }),
  );
  mesh.frustumCulled = false; // eine Spur quer durch die Welt
  mesh.renderOrder = -1; // durchsichtig wie die Fußspuren: vor ihnen zeichnen, sonst deckt die Spur die Abdrücke zu
  mesh.receiveShadow = true;
  let last: readonly Box[] = [];
  let n = 0;
  const color = new Color();
  const update: Layer['update'] = (world, state, sc) => {
    const all = marks(state, world);
    const seen = all.filter((b) => sc.explored(Math.floor(b[0]), Math.floor(b[1])));
    if (all === last && seen.length === n) return; // nichts Neues (der Nebel lichtet sich nur)
    [last, n] = [all, seen.length];
    const quads = seen.flatMap(markQuads);
    const pos = new Float32Array(quads.length * 12);
    const rgb = new Float32Array(quads.length * 12);
    const up = new Float32Array(quads.length * 12);
    const uv = new Float32Array(quads.length * 8);
    const idx: number[] = [];
    quads.forEach((q, i) => {
      pos.set(q.pos, i * 12);
      uv.set(q.uv, i * 8);
      color.set(q.color);
      for (let k = 0; k < 4; k++) {
        rgb.set([color.r, color.g, color.b], i * 12 + k * 3);
        up[i * 12 + k * 3 + 1] = 1;
      }
      idx.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 2, 4 * i + 1, 4 * i + 3);
    });
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('normal', new BufferAttribute(up, 3));
    geo.setAttribute('color', new BufferAttribute(rgb, 3));
    geo.setAttribute('uv', new BufferAttribute(uv, 2));
    geo.setIndex(idx);
    mesh.geometry.dispose();
    mesh.geometry = geo;
  };
  return { object: mesh, update, drawn: () => n };
}

/**
 * Flächen einer Marke für das Mesh (je Fläche vier Ecken x, Höhe, y und Masken-Koordinaten wie `softCorners`): ein
 * Quader als eine weiche Fläche; ein glattes Band (#188 F2, die Kufenspur auf dem Bogen) je Stück eine Fläche, quer um
 * den Saum gewachsen und dort weich (längs hart, das Band läuft weiter)
 */
export function markQuads(b: Box): { pos: number[]; uv: number[]; color: string }[] {
  const [x, y, z, w, d, h, side, top, , , band] = b;
  const color = top ?? side;
  if (!band) {
    const c = softCorners(x, y, w, d, z + h + LIFT);
    return [{ ...c, color }];
  }
  const p = band.pts;
  const grow = MARK_RAMP / (2 * (1 - MARK_RAMP));
  const pairs = Array.from({ length: Math.floor(p.length / 6) }, (_, i) => {
    const [lx, ly, lz, rx, ry, rz] = p.slice(i * 6, i * 6 + 6) as [number, number, number, number, number, number];
    const [dx, dy] = [(rx - lx) * grow, (ry - ly) * grow];
    const up = (k: number) => z + k + band.h + LIFT;
    return [
      [x + lx - dx, up(lz), y + ly - dy],
      [x + rx + dx, up(rz), y + ry + dy],
    ] as const;
  });
  const out: { pos: number[]; uv: number[]; color: string }[] = [];
  for (let i = 0; i + 1 < pairs.length; i++) {
    let [[a, c], [b, e]] = [pairs[i]!, pairs[i + 1]!];
    let [ua, uc] = [0, 1];
    // nach oben zeigen: (b − a) × (c − a) mit y nach oben, sonst links und rechts tauschen
    if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) {
      [a, c, b, e] = [c, a, e, b];
      [ua, uc] = [1, 0];
    }
    out.push({ pos: [...a, ...b, ...c, ...e], uv: [ua, 0.5, ua, 0.5, uc, 0.5, uc, 0.5], color });
  }
  return out;
}

/** Mehrere Ebenen als eine: ein Objekt in der Szene, je Bild alle nachgeführt */
export function joined(...layers: readonly Layer[]): Layer {
  const object = new Group();
  for (const l of layers) object.add(l.object);
  return { object, update: (...a) => layers.forEach((l) => l.update(...a)) };
}
